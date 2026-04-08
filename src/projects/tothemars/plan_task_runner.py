#!/usr/bin/env python3
"""
Markdown 计划驱动的通用任务推进器

设计目标：
1. 从 `plan.md` 解析任务，而不是把任务硬编码在脚本里
2. 支持“实施者 provider”与“审核者 provider”分离，优先互审
3. 当某个服务不可用时，自动切换到备用 provider
4. 只有实施成功 + 本地验证通过 + 审核通过，才会把任务标记完成

支持的 provider：
- codex
- claude

计划文件格式（最小要求）：
    ## 阶段 1
    - [ ] 实现某个任务
      这里可以写任务备注
      runner.context: docs/architecture.md
      runner.verify: npm run build

用法示例：
    python3 plan_task_runner.py \\
      --plan src/projects/tothemars/plan_runner_example.md \\
      --workspace /Users/eeo/codehome/demo-hub \\
      --implementers codex,claude \\
      --reviewers claude,codex \\
      --verify-cmd "npm run build"

    python3 plan_task_runner.py \\
      --workspace /Users/eeo/codehome/demo-hub \\
      --self-test

    python3 plan_task_runner.py \\
      --plan docs/plan.md \\
      --probe-providers
"""

from __future__ import annotations

import argparse
import json
import os
import re
import shlex
import signal
import subprocess
import tempfile
import time
from dataclasses import dataclass, field
from datetime import datetime
from pathlib import Path
from typing import Any


HEADING_RE = re.compile(r"^(#{1,6})\s+(.*\S)\s*$")
CHECKBOX_RE = re.compile(r"^(\s*[-*])\s+\[([ xX])\]\s+(.*\S)\s*$")
COMMAND_TEMPLATE_RE = re.compile(r"(?<!\{)\{([a-zA-Z_][a-zA-Z0-9_]*)\}(?!\})")

DEFAULT_TIMEOUT_MINUTES = 30
MAX_RETRIES = 3
RETRY_BACKOFF = [30, 60, 120]
MAX_CONTEXT_CHARS = 12000
DEFAULT_PROVIDER_PROBE_TIMEOUT_SECONDS = 15
DEFAULT_PROVIDER_PROBE_TTL_SECONDS = 300
PROBE_SENTINEL = "PLAN_RUNNER_PROBE_OK"

PROVIDER_COOLDOWN_SECONDS = {
    "service_unavailable": 15 * 60,
    "network": 10 * 60,
    "auth": 30 * 60,
    "timeout": 10 * 60,
}

running = True
provider_cooldowns: dict[str, float] = {}
provider_probe_cache: dict[str, dict[str, Any]] = {}
current_lock_path: Path | None = None
event_sequence = 0
current_run_id: str | None = None


@dataclass
class PlanTask:
    id: str
    title: str
    checked: bool
    line_no: int
    bullet_prefix: str
    section_path: list[str]
    notes: list[str] = field(default_factory=list)
    verify_cmds: list[str] = field(default_factory=list)
    context_files: list[str] = field(default_factory=list)


SELF_TEST_PLAN_TEMPLATE = """# Tool Test Plan

这个计划专门用于验证 `plan_task_runner.py` 是否能在一个独立目录中完成：
- 解析 markdown 任务
- 调用实施者 provider 修改文件
- 调用审核者 provider 复核结果
- 执行本地验证命令
- 自动把完成任务从 `- [ ]` 更新为 `- [x]`

## Stage 1

- [ ] 创建 README 测试文件
  在 `{test_dir}/README.md` 中创建一个简短说明文件。
  文件必须包含以下三行文字：
  `# Tool Test Workspace`
  `Purpose: validate the generic plan runner.`
  `Status: placeholder`
  runner.context: {runner_path}
  runner.verify: test -f {test_dir}/README.md
  runner.verify: grep -Fxq '# Tool Test Workspace' {test_dir}/README.md
  runner.verify: grep -Fxq 'Purpose: validate the generic plan runner.' {test_dir}/README.md
  runner.verify: grep -Fxq 'Status: placeholder' {test_dir}/README.md

- [ ] 将 README 从 placeholder 更新为 verified，并创建产物文件
  修改 `{test_dir}/README.md`，把 `Status: placeholder` 替换成 `Status: verified`。
  另外创建 `{test_dir}/artifact.txt`，内容必须正好是：
  `artifact: runner-reviewed`
  runner.context: {test_dir}/README.md
  runner.verify: grep -Fxq 'Status: verified' {test_dir}/README.md
  runner.verify: test -f {test_dir}/artifact.txt
  runner.verify: grep -Fxq 'artifact: runner-reviewed' {test_dir}/artifact.txt
"""


def signal_handler(_sig, _frame):
    global running
    running = False


def slugify(text: str) -> str:
    value = text.strip().lower()
    value = re.sub(r"[^\w\u4e00-\u9fff]+", "-", value)
    value = value.strip("-")
    return value or "task"


def parse_plan(plan_path: Path) -> list[PlanTask]:
    lines = plan_path.read_text(encoding="utf-8").splitlines()
    section_stack: list[str] = []
    raw_tasks: list[dict[str, Any]] = []
    index = 0

    while index < len(lines):
        line = lines[index]
        heading_match = HEADING_RE.match(line)
        if heading_match:
            level = len(heading_match.group(1))
            title = heading_match.group(2).strip()
            section_stack = section_stack[: level - 1]
            section_stack.append(title)
            index += 1
            continue

        task_match = CHECKBOX_RE.match(line)
        if not task_match:
            index += 1
            continue

        bullet_prefix = task_match.group(1)
        checked = task_match.group(2).lower() == "x"
        title = task_match.group(3).strip()
        detail_lines: list[str] = []
        cursor = index + 1

        while cursor < len(lines):
            next_line = lines[cursor]
            if HEADING_RE.match(next_line) or CHECKBOX_RE.match(next_line):
                break
            if next_line.strip() and not next_line.startswith(" ") and not next_line.startswith("\t"):
                break
            detail_lines.append(next_line)
            cursor += 1

        notes: list[str] = []
        verify_cmds: list[str] = []
        context_files: list[str] = []
        for detail in detail_lines:
            stripped = detail.strip()
            if not stripped:
                continue
            if stripped.startswith("runner.verify:"):
                verify_cmds.append(stripped.split(":", 1)[1].strip())
            elif stripped.startswith("runner.context:"):
                context_files.append(stripped.split(":", 1)[1].strip())
            else:
                notes.append(stripped)

        raw_tasks.append(
            {
                "title": title,
                "checked": checked,
                "line_no": index + 1,
                "bullet_prefix": bullet_prefix,
                "section_path": section_stack.copy(),
                "notes": notes,
                "verify_cmds": verify_cmds,
                "context_files": context_files,
            }
        )
        index = cursor

    seen: dict[str, int] = {}
    tasks: list[PlanTask] = []
    for item in raw_tasks:
        base = slugify(" / ".join([*item["section_path"], item["title"]]))
        seen[base] = seen.get(base, 0) + 1
        suffix = f"-{seen[base]}" if seen[base] > 1 else ""
        tasks.append(
            PlanTask(
                id=f"{base}{suffix}",
                title=item["title"],
                checked=item["checked"],
                line_no=item["line_no"],
                bullet_prefix=item["bullet_prefix"],
                section_path=item["section_path"],
                notes=item["notes"],
                verify_cmds=item["verify_cmds"],
                context_files=item["context_files"],
            )
        )

    return tasks


def plan_snapshot(tasks: list[PlanTask]) -> str:
    lines: list[str] = []
    current_section = None
    for task in tasks:
        section = " / ".join(task.section_path) if task.section_path else "(root)"
        if section != current_section:
            current_section = section
            lines.append(f"## {section}")
        mark = "x" if task.checked else " "
        lines.append(f"- [{mark}] {task.title}  (id={task.id})")
    return "\n".join(lines)


def find_next_pending_task(tasks: list[PlanTask]) -> PlanTask | None:
    for task in tasks:
        if not task.checked:
            return task
    return None


def mark_task_complete_in_plan(plan_path: Path, task_id: str):
    tasks = parse_plan(plan_path)
    task = next((item for item in tasks if item.id == task_id), None)
    if task is None:
        raise RuntimeError(f"未在计划文件中找到任务: {task_id}")

    lines = plan_path.read_text(encoding="utf-8").splitlines()
    original = lines[task.line_no - 1]
    updated = re.sub(r"\[ \]", "[x]", original, count=1)
    if original == updated:
        updated = re.sub(r"\[[xX]\]", "[x]", original, count=1)
    lines[task.line_no - 1] = updated
    plan_path.write_text("\n".join(lines) + "\n", encoding="utf-8")


def workspace_relative_path(workspace: Path, target: Path) -> str:
    resolved_workspace = workspace.resolve()
    resolved_target = target.resolve()
    try:
        relative = resolved_target.relative_to(resolved_workspace)
    except ValueError as exc:
        raise SystemExit(f"路径必须位于 workspace 内: {resolved_target}") from exc
    return relative.as_posix()


def build_self_test_plan(workspace: Path, self_test_dir: Path) -> str:
    test_dir = workspace_relative_path(workspace, self_test_dir)
    runner_path = workspace_relative_path(workspace, Path(__file__))
    return SELF_TEST_PLAN_TEMPLATE.format(test_dir=test_dir, runner_path=runner_path)


def prepare_self_test_workspace(workspace: Path, self_test_dir: Path, reset: bool) -> Path:
    resolved_workspace = workspace.resolve()
    resolved_dir = self_test_dir.resolve()
    try:
        resolved_dir.relative_to(resolved_workspace)
    except ValueError as exc:
        raise SystemExit(f"--self-test 目录必须位于 workspace 内: {resolved_dir}") from exc

    resolved_dir.mkdir(parents=True, exist_ok=True)
    plan_path = resolved_dir / "plan.md"
    if reset or not plan_path.exists():
        plan_path.write_text(build_self_test_plan(resolved_workspace, resolved_dir), encoding="utf-8")

    if reset:
        cleanup_paths = [
            resolved_dir / "README.md",
            resolved_dir / "artifact.txt",
            state_path_for_plan(plan_path),
            log_path_for_plan(plan_path),
            event_path_for_plan(plan_path),
            lock_path_for_plan(plan_path),
        ]
        for candidate in cleanup_paths:
            candidate.unlink(missing_ok=True)
    return plan_path


def state_path_for_plan(plan_path: Path) -> Path:
    return plan_path.parent / f".{plan_path.stem}.plan-runner.state.json"


def log_path_for_plan(plan_path: Path) -> Path:
    return plan_path.parent / f".{plan_path.stem}.plan-runner.log"


def event_path_for_plan(plan_path: Path) -> Path:
    return plan_path.parent / f".{plan_path.stem}.plan-runner.events.jsonl"


def lock_path_for_plan(plan_path: Path) -> Path:
    return plan_path.parent / f".{plan_path.stem}.plan-runner.lock"


def load_state(plan_path: Path) -> dict[str, Any]:
    state_path = state_path_for_plan(plan_path)
    if state_path.exists():
        return json.loads(state_path.read_text(encoding="utf-8"))
    return {
        "plan": str(plan_path),
        "started_at": datetime.now().isoformat(),
        "last_state_update_at": None,
        "last_success_at": None,
        "tasks": {},
        "providers": {},
    }


def save_state(plan_path: Path, state: dict[str, Any]):
    state["last_state_update_at"] = datetime.now().isoformat()
    state_path_for_plan(plan_path).write_text(json.dumps(state, ensure_ascii=False, indent=2), encoding="utf-8")


def emit_event(plan_path: Path, event_type: str, **payload: Any):
    global current_run_id, event_sequence
    if current_run_id is None:
        current_run_id = f"{os.getpid()}-{int(time.time() * 1000)}"
    event_sequence += 1
    entry = {
        "run_id": current_run_id,
        "seq": event_sequence,
        "at": datetime.now().isoformat(),
        "event": event_type,
        "plan": str(plan_path),
        "payload": payload,
    }
    with open(event_path_for_plan(plan_path), "a", encoding="utf-8") as f:
        f.write(json.dumps(entry, ensure_ascii=False) + "\n")


def ensure_state_shape(plan_path: Path, state: dict[str, Any], tasks: list[PlanTask]):
    state.setdefault("providers", {})
    for task in tasks:
        entry = state["tasks"].setdefault(
            task.id,
            {
                "status": "completed" if task.checked else "pending",
                "attempt_rounds": 0,
                "implementer_calls": 0,
                "reviewer_calls": 0,
                "last_error": None,
                "last_implementer": None,
                "last_reviewer": None,
                "last_review_mode": None,
                "last_review_mode_label": None,
                "last_attempted_at": None,
                "last_completed_at": None,
                "history": [],
            },
        )
        entry.setdefault("last_review_mode", None)
        entry.setdefault("last_review_mode_label", None)
        if task.checked:
            entry["status"] = "completed"
    save_state(plan_path, state)


def ensure_provider_state_shape(state: dict[str, Any], providers: list[str]):
    provider_entries = state.setdefault("providers", {})
    for provider in providers:
        entry = provider_entries.setdefault(
            provider,
            {
                "last_probe_at": None,
                "last_probe_ok": None,
                "last_probe_category": None,
                "last_probe_summary": None,
                "cooldown_until": None,
                "last_selected_at": None,
            },
        )
        entry.setdefault("last_probe_at", None)
        entry.setdefault("last_probe_ok", None)
        entry.setdefault("last_probe_category", None)
        entry.setdefault("last_probe_summary", None)
        entry.setdefault("cooldown_until", None)
        entry.setdefault("last_selected_at", None)


def log(plan_path: Path, message: str):
    ts = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    line = f"[{ts}] {message}"
    print(line)
    with open(log_path_for_plan(plan_path), "a", encoding="utf-8") as f:
        f.write(line + "\n")


def ordered_unique(values: list[str]) -> list[str]:
    seen: set[str] = set()
    ordered: list[str] = []
    for value in values:
        if value in seen:
            continue
        seen.add(value)
        ordered.append(value)
    return ordered


def pid_is_alive(pid: int) -> bool:
    try:
        os.kill(pid, 0)
    except ProcessLookupError:
        return False
    except PermissionError:
        return True
    else:
        return True


def acquire_lock(plan_path: Path):
    global current_lock_path
    lock_path = lock_path_for_plan(plan_path)
    if lock_path.exists():
        try:
            payload = json.loads(lock_path.read_text(encoding="utf-8"))
        except json.JSONDecodeError:
            payload = {}
        pid = payload.get("pid")
        if isinstance(pid, int) and pid_is_alive(pid):
            raise SystemExit(f"已有 runner 正在运行此计划: pid={pid}, lock={lock_path}")
        lock_path.unlink(missing_ok=True)

    payload = {
        "pid": os.getpid(),
        "plan": str(plan_path),
        "started_at": datetime.now().isoformat(),
    }
    lock_path.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    current_lock_path = lock_path


def release_lock():
    global current_lock_path
    if current_lock_path:
        current_lock_path.unlink(missing_ok=True)
        current_lock_path = None


def print_status(plan_path: Path, state: dict[str, Any], tasks: list[PlanTask]):
    counts = {"pending": 0, "in_progress": 0, "completed": 0, "failed": 0}
    for task in tasks:
        task_state = state["tasks"].setdefault(task.id, {"status": "completed" if task.checked else "pending"})
        if task.checked:
            task_state["status"] = "completed"
        counts[task_state["status"]] = counts.get(task_state["status"], 0) + 1
    total = len(tasks)
    log(plan_path, f"任务状态: {counts['completed']}/{total} 完成, {counts['failed']} 失败, {counts['pending']} 待办")


def sync_provider_runtime_to_state(state: dict[str, Any], provider: str):
    ensure_provider_state_shape(state, [provider])
    entry = state["providers"][provider]
    cooldown_until = provider_cooldowns.get(provider)
    if cooldown_until and cooldown_until > time.time():
        entry["cooldown_until"] = datetime.fromtimestamp(cooldown_until).isoformat()
    else:
        entry["cooldown_until"] = None


def provider_status_text(state: dict[str, Any], provider: str) -> str:
    ensure_provider_state_shape(state, [provider])
    entry = state["providers"][provider]
    probe_ok = entry.get("last_probe_ok")
    category = entry.get("last_probe_category")
    cooldown_until = entry.get("cooldown_until")
    summary = entry.get("last_probe_summary")
    parts = [provider]
    if probe_ok is True:
        parts.append("健康")
    elif probe_ok is False:
        label = f"异常:{category}" if category else "异常"
        parts.append(label)
    else:
        parts.append("未探测")
    if cooldown_until:
        parts.append(f"冷却至 {cooldown_until}")
    if summary:
        parts.append(f"摘要: {summary}")
    return " | ".join(parts)


def print_provider_status(state: dict[str, Any], providers: list[str]):
    for provider in ordered_unique(providers):
        print(f"  [provider] {provider_status_text(state, provider)}")


def restore_provider_runtime_from_state(state: dict[str, Any], providers: list[str]):
    ensure_provider_state_shape(state, providers)
    now = time.time()
    for provider in providers:
        entry = state["providers"][provider]
        cooldown_until = entry.get("cooldown_until")
        if cooldown_until:
            try:
                cooldown_ts = datetime.fromisoformat(cooldown_until).timestamp()
            except ValueError:
                cooldown_ts = None
            if cooldown_ts and cooldown_ts > now:
                provider_cooldowns[provider] = cooldown_ts
            else:
                provider_cooldowns.pop(provider, None)

        last_probe_at = entry.get("last_probe_at")
        if not last_probe_at or entry.get("last_probe_ok") is None:
            continue
        try:
            checked_at = datetime.fromisoformat(last_probe_at).timestamp()
        except ValueError:
            continue
        provider_probe_cache[provider] = {
            "checked_at": checked_at,
            "ok": entry.get("last_probe_ok"),
            "category": entry.get("last_probe_category"),
            "summary": entry.get("last_probe_summary") or "",
        }


def classify_provider_error(output: str) -> str | None:
    lower = output.lower()
    if any(token in lower for token in ["503", "overloaded", "no available channel", "service unavailable"]):
        return "service_unavailable"
    if any(token in lower for token in ["unable to connect", "enotfound", "econn", "network", "dns"]):
        return "network"
    if any(token in lower for token in ["403", "failed to authenticate", "disabled", "unauthorized", "forbidden"]):
        return "auth"
    if "超时" in output or "timeout" in lower or "timed out" in lower:
        return "timeout"
    return None


def provider_ready(provider: str) -> bool:
    cooldown_until = provider_cooldowns.get(provider)
    if cooldown_until and time.time() < cooldown_until:
        return False
    return True


def mark_provider_cooldown(plan_path: Path, state: dict[str, Any], provider: str, category: str):
    seconds = PROVIDER_COOLDOWN_SECONDS.get(category, 5 * 60)
    provider_cooldowns[provider] = time.time() + seconds
    sync_provider_runtime_to_state(state, provider)
    save_state(plan_path, state)
    emit_event(
        plan_path,
        "provider_cooldown_started",
        provider=provider,
        category=category,
        cooldown_seconds=seconds,
        cooldown_until=state["providers"][provider]["cooldown_until"],
    )
    log(plan_path, f"  提供商 {provider} 进入冷却 {seconds // 60} 分钟（原因: {category}）")


def sleep_with_interrupt(seconds: int) -> bool:
    deadline = time.time() + max(0, seconds)
    while running and time.time() < deadline:
        time.sleep(min(1, max(0, deadline - time.time())))
    return running


def provider_probe_prompt() -> str:
    return (
        "你正在执行 provider 健康探测。\n"
        "不要修改任何文件，不要调用多余工具，只输出一行：\n"
        f"{PROBE_SENTINEL}\n"
    )


def record_provider_probe(
    plan_path: Path,
    state: dict[str, Any],
    provider: str,
    ok: bool,
    category: str | None,
    summary: str,
):
    checked_at = time.time()
    provider_probe_cache[provider] = {
        "checked_at": checked_at,
        "ok": ok,
        "category": category,
        "summary": summary,
    }
    ensure_provider_state_shape(state, [provider])
    entry = state["providers"][provider]
    entry["last_probe_at"] = datetime.fromtimestamp(checked_at).isoformat()
    entry["last_probe_ok"] = ok
    entry["last_probe_category"] = category
    entry["last_probe_summary"] = summary
    sync_provider_runtime_to_state(state, provider)
    save_state(plan_path, state)


def cached_provider_probe(provider: str, ttl_seconds: int) -> dict[str, Any] | None:
    probe = provider_probe_cache.get(provider)
    if not probe:
        return None
    if time.time() - probe["checked_at"] > ttl_seconds:
        return None
    return probe


def probe_provider(
    workspace: Path,
    plan_path: Path,
    state: dict[str, Any],
    provider: str,
    model: str | None,
    timeout_seconds: int,
    ttl_seconds: int,
    force: bool = False,
) -> dict[str, Any]:
    cached = None if force else cached_provider_probe(provider, ttl_seconds)
    if cached is not None:
        emit_event(
            plan_path,
            "provider_probe_cache_hit",
            provider=provider,
            ok=cached.get("ok"),
            category=cached.get("category"),
            summary=cached.get("summary"),
        )
        return cached

    emit_event(
        plan_path,
        "provider_probe_started",
        provider=provider,
        timeout_seconds=timeout_seconds,
        ttl_seconds=ttl_seconds,
        forced=force,
    )
    log(plan_path, f"  探测提供商 {provider} 可用性...")
    result = run_provider(
        provider=provider,
        workspace=workspace,
        prompt=provider_probe_prompt(),
        timeout_minutes=timeout_seconds / 60.0,
        model=model,
        read_only=True,
    )
    output = (result.get("output") or "").strip()
    ok = bool(result["success"]) and PROBE_SENTINEL in output
    category = None if ok else classify_provider_error(output)
    compact_output = re.sub(r"\s+", " ", output).strip()
    summary = compact_output[:160] if compact_output else ("OK" if ok else "无输出")
    record_provider_probe(plan_path, state, provider, ok=ok, category=category, summary=summary)
    emit_event(
        plan_path,
        "provider_probe_result",
        provider=provider,
        ok=ok,
        category=category,
        summary=summary,
    )
    if ok:
        log(plan_path, f"  提供商 {provider} 探测通过")
    else:
        log(plan_path, f"  提供商 {provider} 探测失败: {summary[:120]}")
        if category:
            mark_provider_cooldown(plan_path, state, provider, category)
    return provider_probe_cache[provider]


def next_provider_retry_at(preferred: list[str], probe_ttl_seconds: int) -> float | None:
    candidates: list[float] = []
    now = time.time()
    for provider in preferred:
        cooldown_until = provider_cooldowns.get(provider)
        if cooldown_until and cooldown_until > now:
            candidates.append(cooldown_until)
            continue
        probe = provider_probe_cache.get(provider)
        if probe and not probe.get("ok"):
            retry_at = probe["checked_at"] + probe_ttl_seconds
            if retry_at > now:
                candidates.append(retry_at)
    return min(candidates) if candidates else None


def available_providers(
    preferred: list[str],
    *,
    workspace: Path,
    plan_path: Path,
    state: dict[str, Any],
    model: str | None,
    probe_enabled: bool,
    probe_ttl_seconds: int,
    probe_timeout_seconds: int,
) -> list[str]:
    ready = [provider for provider in preferred if provider_ready(provider)]
    for provider in preferred:
        sync_provider_runtime_to_state(state, provider)
    save_state(plan_path, state)
    if ready:
        if not probe_enabled:
            emit_event(plan_path, "provider_candidates_ready", providers=ready, probe_enabled=False)
            return ready
        healthy: list[str] = []
        for provider in ready:
            probe = probe_provider(
                workspace=workspace,
                plan_path=plan_path,
                state=state,
                provider=provider,
                model=model,
                timeout_seconds=probe_timeout_seconds,
                ttl_seconds=probe_ttl_seconds,
            )
            if probe.get("ok"):
                healthy.append(provider)
        if healthy:
            emit_event(plan_path, "provider_candidates_ready", providers=healthy, probe_enabled=True)
            return healthy

    if not preferred:
        return []

    soonest = next_provider_retry_at(preferred, probe_ttl_seconds)
    if soonest is None:
        emit_event(plan_path, "provider_candidates_unavailable", providers=preferred)
        return []
    wait_seconds = max(1, int(soonest - time.time()))
    emit_event(plan_path, "provider_retry_wait", providers=preferred, wait_seconds=wait_seconds)
    log(plan_path, f"  当前无可用 provider，等待 {wait_seconds} 秒后重试...")
    if not sleep_with_interrupt(wait_seconds):
        return []
    return available_providers(
        preferred,
        workspace=workspace,
        plan_path=plan_path,
        state=state,
        model=model,
        probe_enabled=probe_enabled,
        probe_ttl_seconds=probe_ttl_seconds,
        probe_timeout_seconds=probe_timeout_seconds,
    )


def run_process(
    cmd: list[str],
    cwd: Path,
    timeout_minutes: int,
    input_text: str | None = None,
) -> dict[str, Any]:
    try:
        proc = subprocess.Popen(
            cmd,
            cwd=str(cwd),
            stdin=subprocess.PIPE if input_text is not None else None,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            start_new_session=True,
        )
    except FileNotFoundError as exc:
        return {
            "spawn_ok": False,
            "timed_out": False,
            "returncode": None,
            "stdout": "",
            "stderr": str(exc),
        }
    except Exception as exc:
        return {
            "spawn_ok": False,
            "timed_out": False,
            "returncode": None,
            "stdout": "",
            "stderr": f"{type(exc).__name__}: {exc}",
        }

    try:
        stdout, stderr = proc.communicate(input=input_text, timeout=timeout_minutes * 60)
        return {
            "spawn_ok": True,
            "timed_out": False,
            "returncode": proc.returncode,
            "stdout": stdout or "",
            "stderr": stderr or "",
        }
    except subprocess.TimeoutExpired:
        try:
            os.killpg(proc.pid, signal.SIGTERM)
        except ProcessLookupError:
            pass

        try:
            stdout, stderr = proc.communicate(timeout=5)
        except subprocess.TimeoutExpired:
            try:
                os.killpg(proc.pid, signal.SIGKILL)
            except ProcessLookupError:
                pass
            stdout, stderr = proc.communicate()

        return {
            "spawn_ok": True,
            "timed_out": True,
            "returncode": proc.returncode,
            "stdout": stdout or "",
            "stderr": stderr or "",
        }


def run_codex(
    workspace: Path,
    prompt: str,
    timeout_minutes: int,
    model: str | None,
    read_only: bool,
) -> dict[str, Any]:
    with tempfile.NamedTemporaryFile("w+", encoding="utf-8", delete=False) as output_file:
        output_path = Path(output_file.name)

    cmd = [
        "codex",
        "exec",
        "--ephemeral",
        "--skip-git-repo-check",
        "--color",
        "never",
        "-C",
        str(workspace),
        "-s",
        "read-only" if read_only else "workspace-write",
        "-o",
        str(output_path),
        "-",
    ]
    if model:
        cmd[2:2] = ["-m", model]

    result = run_process(cmd, cwd=workspace, timeout_minutes=timeout_minutes, input_text=prompt)
    if not result["spawn_ok"]:
        return {"success": False, "output": f"无法启动 codex: {result['stderr']}", "provider": "codex"}
    if result["timed_out"]:
        return {"success": False, "output": "执行超时", "provider": "codex"}

    last_message = ""
    if output_path.exists():
        last_message = output_path.read_text(encoding="utf-8").strip()
        output_path.unlink(missing_ok=True)

    parts: list[str] = []
    if last_message:
        parts.append(last_message)
    if result["stdout"].strip():
        parts.append(f"[stdout]\n{result['stdout'].strip()}")
    if result["stderr"].strip():
        parts.append(f"[stderr]\n{result['stderr'].strip()}")
    output = "\n\n".join(parts).strip()
    return {
        "success": result["returncode"] == 0,
        "output": output or f"退出码 {result['returncode']}",
        "provider": "codex",
    }


def run_claude(workspace: Path, prompt: str, timeout_minutes: float, read_only: bool) -> dict[str, Any]:
    allowed_tools = ["Read", "Glob", "Grep"] if read_only else ["Bash", "Edit", "Write", "Read", "Glob", "Grep", "Agent"]
    cmd = [
        "claude",
        "--print",
        "--allowedTools",
        *allowed_tools,
        "-p",
        prompt,
    ]
    result = run_process(cmd, cwd=workspace, timeout_minutes=timeout_minutes)
    if not result["spawn_ok"]:
        return {"success": False, "output": f"无法启动 claude: {result['stderr']}", "provider": "claude"}
    if result["timed_out"]:
        return {"success": False, "output": "执行超时", "provider": "claude"}

    output = (result["stdout"] + result["stderr"]).strip()
    return {
        "success": result["returncode"] == 0,
        "output": output or f"退出码 {result['returncode']}",
        "provider": "claude",
    }


def run_provider(
    provider: str,
    workspace: Path,
    prompt: str,
    timeout_minutes: float,
    model: str | None,
    read_only: bool,
) -> dict[str, Any]:
    if provider == "codex":
        return run_codex(workspace, prompt, timeout_minutes, model=model, read_only=read_only)
    if provider == "claude":
        return run_claude(workspace, prompt, timeout_minutes=timeout_minutes, read_only=read_only)
    return {"success": False, "output": f"未知 provider: {provider}", "provider": provider}


def read_context_files(workspace: Path, paths: list[str], max_chars: int) -> str:
    chunks: list[str] = []
    seen: set[str] = set()
    for raw in paths:
        if not raw:
            continue
        candidate = Path(raw)
        if not candidate.is_absolute():
            candidate = workspace / raw
        normalized = str(candidate.resolve()) if candidate.exists() else str(candidate)
        if normalized in seen:
            continue
        seen.add(normalized)
        if not candidate.exists():
            chunks.append(f"=== {candidate} ===\n[文件不存在]\n")
            continue
        try:
            content = candidate.read_text(encoding="utf-8")
        except UnicodeDecodeError:
            chunks.append(f"=== {candidate} ===\n[二进制或非 UTF-8 文件，已跳过]\n")
            continue
        if len(content) > max_chars:
            content = content[:max_chars] + "\n...[truncated]..."
        chunks.append(f"=== {candidate} ===\n{content}\n")
    return "\n".join(chunks).strip()


def render_command(template: str, variables: dict[str, str]) -> str:
    def replace(match: re.Match[str]) -> str:
        key = match.group(1)
        return variables.get(key, match.group(0))

    return COMMAND_TEMPLATE_RE.sub(replace, template)


def run_shell_command(command: str, cwd: Path, timeout_minutes: int) -> dict[str, Any]:
    try:
        result = subprocess.run(
            ["/bin/zsh", "-lc", command],
            cwd=str(cwd),
            capture_output=True,
            text=True,
            timeout=timeout_minutes * 60,
        )
    except subprocess.TimeoutExpired:
        return {"success": False, "exit_code": None, "stdout": "", "stderr": "命令执行超时", "command": command}
    except Exception as exc:
        return {"success": False, "exit_code": None, "stdout": "", "stderr": str(exc), "command": command}

    return {
        "success": result.returncode == 0,
        "exit_code": result.returncode,
        "stdout": result.stdout,
        "stderr": result.stderr,
        "command": command,
    }


def run_verify_commands(
    workspace: Path,
    plan_path: Path,
    task: PlanTask,
    global_verify_cmds: list[str],
    timeout_minutes: int,
) -> list[dict[str, Any]]:
    variables = {
        "workspace": str(workspace),
        "workspace_q": shlex.quote(str(workspace)),
        "plan": str(plan_path),
        "plan_q": shlex.quote(str(plan_path)),
        "task_id": task.id,
        "task_title": task.title,
        "task_title_q": shlex.quote(task.title),
    }
    results: list[dict[str, Any]] = []
    commands = [*global_verify_cmds, *task.verify_cmds]
    for template in commands:
        command = render_command(template, variables)
        results.append(run_shell_command(command, cwd=workspace, timeout_minutes=timeout_minutes))
    return results


def verify_results_ok(results: list[dict[str, Any]]) -> tuple[bool, list[str]]:
    issues: list[str] = []
    for item in results:
        if item["success"]:
            continue
        stderr_tail = (item.get("stderr") or "").strip()[-400:]
        stdout_tail = (item.get("stdout") or "").strip()[-400:]
        detail = stderr_tail or stdout_tail or "无输出"
        issues.append(f"{item['command']} -> {detail}")
    return len(issues) == 0, issues


def summarize_verify_results(results: list[dict[str, Any]]) -> str:
    if not results:
        return "无本地验证命令。"
    lines: list[str] = []
    for item in results:
        status = "PASS" if item["success"] else "FAIL"
        tail = ((item.get("stderr") or "") + (item.get("stdout") or "")).strip()[-300:]
        lines.append(f"- [{status}] {item['command']}")
        if tail:
            lines.append(f"  输出尾部: {tail}")
    return "\n".join(lines)


def build_task_prompt(
    workspace: Path,
    plan_path: Path,
    task: PlanTask,
    tasks: list[PlanTask],
    context_blob: str,
    repair_notes: str,
) -> str:
    section_text = " / ".join(task.section_path) if task.section_path else "(root)"
    notes = "\n".join(f"- {note}" for note in task.notes) or "- 无补充备注"
    prompt = [
        f"你正在工作区 {workspace} 中执行计划文件 {plan_path} 里的一个任务。",
        "你的角色是任务实施者，需要直接修改文件来完成任务。",
        "",
        f"当前章节: {section_text}",
        f"任务 ID: {task.id}",
        f"任务标题: {task.title}",
        "任务备注:",
        notes,
        "",
        "计划快照:",
        plan_snapshot(tasks),
    ]
    if repair_notes:
        prompt.extend(["", "上轮失败/回退原因：", repair_notes])
    if context_blob:
        prompt.extend(["", "上下文文件:", context_blob])
    prompt.extend(
        [
            "",
            "要求：",
            "- 直接修改工作区文件完成任务",
            "- 如果任务没有真正完成，不要声称完成",
            "- 完成后按以下格式回复：",
            "TASK_STATUS: DONE 或 BLOCKED",
            "SUMMARY:",
            "- 简述你做了什么",
            "FILES:",
            "- 列出你改动过的文件",
            "RISKS:",
            "- 剩余风险或已知未完成点，没有就写 None",
        ]
    )
    return "\n".join(prompt)


def build_review_prompt(
    workspace: Path,
    plan_path: Path,
    task: PlanTask,
    tasks: list[PlanTask],
    implementer_provider: str,
    reviewer_provider: str,
    review_mode_label: str,
    implementer_output: str,
    verify_summary: str,
    context_blob: str,
) -> str:
    section_text = " / ".join(task.section_path) if task.section_path else "(root)"
    notes = "\n".join(f"- {note}" for note in task.notes) or "- 无补充备注"
    prompt = [
        f"你正在审查工作区 {workspace} 中一个由 {implementer_provider} 刚完成的任务。",
        "你的角色是任务审核者，不要修改任何文件，只检查是否真的完成。",
        "",
        f"计划文件: {plan_path}",
        f"当前章节: {section_text}",
        f"任务 ID: {task.id}",
        f"任务标题: {task.title}",
        "任务备注:",
        notes,
        "",
        "计划快照:",
        plan_snapshot(tasks),
        "",
        f"审核者 provider: {reviewer_provider}",
        f"复核模式: {review_mode_label}",
        "",
        "实施者自述:",
        implementer_output[-4000:] if implementer_output else "(无输出)",
        "",
        "本地验证结果:",
        verify_summary,
    ]
    if context_blob:
        prompt.extend(["", "上下文文件:", context_blob])
    if reviewer_provider == implementer_provider:
        prompt.extend(
            [
                "",
                "注意：这次属于降级复核，实施者和审核者来自同一个 provider。",
                "请更保守地检查实际结果，不要因为实施者自述看起来合理就直接通过。",
            ]
        )
    prompt.extend(
        [
            "",
            "请你自行检查相关文件，判断任务是否真正完成。",
            "必须用以下格式回复，第一行必须严格一致：",
            "RESULT: PASS 或 RESULT: FAIL",
            "SUMMARY: 一句话总结",
            "REASONS:",
            "- 说明你为什么这样判断",
            "FOLLOW_UP:",
            "- 如果失败，给出最关键的修复建议；如果通过，写 None",
        ]
    )
    return "\n".join(prompt)


def parse_review_result(output: str) -> tuple[bool, str]:
    match = re.search(r"^RESULT:\s*(PASS|FAIL)\s*$", output, flags=re.IGNORECASE | re.MULTILINE)
    if not match:
        return False, "审核输出缺少 RESULT: PASS/FAIL"
    return match.group(1).upper() == "PASS", output


def review_mode(implementer: str, reviewer: str) -> str:
    if reviewer != implementer:
        return "cross"
    return "degraded"


def review_mode_label(mode: str) -> str:
    if mode == "cross":
        return "交叉复核"
    if mode == "degraded":
        return "降级复核"
    return "未知复核"


def append_history(
    task_state: dict[str, Any],
    kind: str,
    provider: str,
    success: bool,
    summary: str,
    extra: dict[str, Any] | None = None,
):
    entry = {
        "at": datetime.now().isoformat(),
        "kind": kind,
        "provider": provider,
        "success": success,
        "summary": summary[-500:],
    }
    if extra:
        entry.update(extra)
    task_state["history"].append(entry)
    task_state["history"] = task_state["history"][-30:]


def review_provider_order(implementer: str, reviewers: list[str], implementers: list[str]) -> list[str]:
    ordered: list[str] = []
    for provider in reviewers:
        if provider != implementer and provider not in ordered:
            ordered.append(provider)
    for provider in reviewers:
        if provider not in ordered:
            ordered.append(provider)
    for provider in implementers:
        if provider not in ordered:
            ordered.append(provider)
    if implementer not in ordered:
        ordered.append(implementer)
    return ordered


def interrupted_result(plan_path: Path, state: dict[str, Any], task_state: dict[str, Any]) -> tuple[bool, str]:
    task_state["status"] = "pending"
    save_state(plan_path, state)
    emit_event(
        plan_path,
        "task_interrupted",
        task_id=next((task_id for task_id, item in state["tasks"].items() if item is task_state), None),
        status=task_state["status"],
    )
    return False, "收到中断信号，任务保持未完成"


def run_impl_and_review(
    workspace: Path,
    plan_path: Path,
    state: dict[str, Any],
    task: PlanTask,
    all_tasks: list[PlanTask],
    implementers: list[str],
    reviewers: list[str],
    global_context_files: list[str],
    global_verify_cmds: list[str],
    timeout_minutes: int,
    codex_model: str | None,
    provider_probe_enabled: bool,
    provider_probe_ttl_seconds: int,
    provider_probe_timeout_seconds: int,
) -> tuple[bool, str]:
    task_state = state["tasks"][task.id]
    repair_notes = ""
    context_blob = read_context_files(workspace, [*global_context_files, *task.context_files], MAX_CONTEXT_CHARS)

    for attempt_round in range(MAX_RETRIES):
        if not running:
            return interrupted_result(plan_path, state, task_state)
        task_state["attempt_rounds"] += 1
        task_state["last_attempted_at"] = datetime.now().isoformat()
        save_state(plan_path, state)
        emit_event(
            plan_path,
            "task_attempt_started",
            task_id=task.id,
            task_title=task.title,
            attempt_round=attempt_round + 1,
            max_retries=MAX_RETRIES,
        )

        if attempt_round > 0:
            wait_seconds = RETRY_BACKOFF[min(attempt_round - 1, len(RETRY_BACKOFF) - 1)]
            log(plan_path, f"  第 {attempt_round + 1}/{MAX_RETRIES} 轮重试，等待 {wait_seconds} 秒...")
            emit_event(plan_path, "task_retry_wait", task_id=task.id, wait_seconds=wait_seconds, attempt_round=attempt_round + 1)
            if not sleep_with_interrupt(wait_seconds):
                return interrupted_result(plan_path, state, task_state)

        task_prompt = build_task_prompt(
            workspace=workspace,
            plan_path=plan_path,
            task=task,
            tasks=all_tasks,
            context_blob=context_blob,
            repair_notes=repair_notes,
        )

        implementer_candidates = available_providers(
            implementers,
            workspace=workspace,
            plan_path=plan_path,
            state=state,
            model=codex_model,
            probe_enabled=provider_probe_enabled,
            probe_ttl_seconds=provider_probe_ttl_seconds,
            probe_timeout_seconds=provider_probe_timeout_seconds,
        )
        if not implementer_candidates and not running:
            return interrupted_result(plan_path, state, task_state)
        if not implementer_candidates:
            repair_notes = "当前没有健康的实施者 provider 可用"
            task_state["last_error"] = repair_notes
            save_state(plan_path, state)
            emit_event(plan_path, "task_no_implementer_available", task_id=task.id, providers=implementers)
            continue

        for implementer in implementer_candidates:
            if not running:
                return interrupted_result(plan_path, state, task_state)
            log(plan_path, f"  使用实施者 {implementer} 执行任务...")
            task_state["implementer_calls"] += 1
            task_state["last_implementer"] = implementer
            ensure_provider_state_shape(state, [implementer])
            state["providers"][implementer]["last_selected_at"] = datetime.now().isoformat()
            save_state(plan_path, state)
            emit_event(
                plan_path,
                "task_implement_started",
                task_id=task.id,
                task_title=task.title,
                provider=implementer,
                attempt_round=attempt_round + 1,
            )

            impl_result = run_provider(
                provider=implementer,
                workspace=workspace,
                prompt=task_prompt,
                timeout_minutes=timeout_minutes,
                model=codex_model,
                read_only=False,
            )
            impl_output = impl_result["output"]
            impl_success = bool(impl_result["success"])
            append_history(task_state, "implement", implementer, impl_success, impl_output)
            save_state(plan_path, state)
            emit_event(
                plan_path,
                "task_implement_result",
                task_id=task.id,
                provider=implementer,
                success=impl_success,
                category=None if impl_success else classify_provider_error(impl_output),
                summary=re.sub(r"\s+", " ", impl_output).strip()[:240],
            )

            if not impl_success:
                log(plan_path, f"  ✗ 实施者 {implementer} 失败: {impl_output[:200]}")
                category = classify_provider_error(impl_output)
                if category:
                    mark_provider_cooldown(plan_path, state, implementer, category)
                    continue
                repair_notes = impl_output[-1200:]
                break

            log(plan_path, f"  ✓ 实施者 {implementer} 返回成功")

            verify_results = run_verify_commands(
                workspace=workspace,
                plan_path=plan_path,
                task=task,
                global_verify_cmds=global_verify_cmds,
                timeout_minutes=timeout_minutes,
            )
            verify_ok, verify_issues = verify_results_ok(verify_results)
            verify_summary = summarize_verify_results(verify_results)
            emit_event(
                plan_path,
                "task_verify_result",
                task_id=task.id,
                success=verify_ok,
                issues=verify_issues,
                checks=[
                    {
                        "command": item["command"],
                        "success": item["success"],
                        "exit_code": item.get("exit_code"),
                    }
                    for item in verify_results
                ],
            )
            if not verify_ok:
                log(plan_path, "  本地验证未通过：")
                for issue in verify_issues:
                    log(plan_path, f"    - {issue}")
                repair_notes = "本地验证失败：\n" + "\n".join(f"- {issue}" for issue in verify_issues)
                task_state["last_error"] = repair_notes
                save_state(plan_path, state)
                break

            review_candidates = review_provider_order(implementer, reviewers, implementers)
            reviewer_candidates = available_providers(
                review_candidates,
                workspace=workspace,
                plan_path=plan_path,
                state=state,
                model=codex_model,
                probe_enabled=provider_probe_enabled,
                probe_ttl_seconds=provider_probe_ttl_seconds,
                probe_timeout_seconds=provider_probe_timeout_seconds,
            )
            if not reviewer_candidates and not running:
                return interrupted_result(plan_path, state, task_state)
            if not reviewer_candidates:
                repair_notes = "当前没有健康的审核者 provider 可用"
                task_state["last_error"] = repair_notes
                save_state(plan_path, state)
                emit_event(plan_path, "task_no_reviewer_available", task_id=task.id, providers=review_candidates)
                break

            for reviewer in reviewer_candidates:
                if not running:
                    return interrupted_result(plan_path, state, task_state)
                current_review_mode = review_mode(implementer, reviewer)
                current_review_mode_label = review_mode_label(current_review_mode)
                review_prompt = build_review_prompt(
                    workspace=workspace,
                    plan_path=plan_path,
                    task=task,
                    tasks=all_tasks,
                    implementer_provider=implementer,
                    reviewer_provider=reviewer,
                    review_mode_label=current_review_mode_label,
                    implementer_output=impl_output,
                    verify_summary=verify_summary,
                    context_blob=context_blob,
                )

                log(plan_path, f"  使用审核者 {reviewer} 复核任务... [{current_review_mode_label}]")
                task_state["reviewer_calls"] += 1
                task_state["last_reviewer"] = reviewer
                task_state["last_review_mode"] = current_review_mode
                task_state["last_review_mode_label"] = current_review_mode_label
                ensure_provider_state_shape(state, [reviewer])
                state["providers"][reviewer]["last_selected_at"] = datetime.now().isoformat()
                save_state(plan_path, state)
                emit_event(
                    plan_path,
                    "task_review_started",
                    task_id=task.id,
                    task_title=task.title,
                    provider=reviewer,
                    review_mode=current_review_mode,
                    review_mode_label=current_review_mode_label,
                )

                review_result = run_provider(
                    provider=reviewer,
                    workspace=workspace,
                    prompt=review_prompt,
                    timeout_minutes=timeout_minutes,
                    model=codex_model,
                    read_only=True,
                )
                review_output = review_result["output"]
                review_success = bool(review_result["success"])
                append_history(
                    task_state,
                    "review",
                    reviewer,
                    review_success,
                    review_output,
                    extra={
                        "review_mode": current_review_mode,
                        "review_mode_label": current_review_mode_label,
                    },
                )
                save_state(plan_path, state)
                emit_event(
                    plan_path,
                    "task_review_result",
                    task_id=task.id,
                    provider=reviewer,
                    success=review_success,
                    review_mode=current_review_mode,
                    review_mode_label=current_review_mode_label,
                    category=None if review_success else classify_provider_error(review_output),
                    summary=re.sub(r"\s+", " ", review_output).strip()[:240],
                )

                if not review_success:
                    log(plan_path, f"  ✗ 审核者 {reviewer} 失败: {review_output[:200]}")
                    category = classify_provider_error(review_output)
                    if category:
                        mark_provider_cooldown(plan_path, state, reviewer, category)
                        continue
                    repair_notes = review_output[-1200:]
                    break

                passed, review_summary = parse_review_result(review_output)
                if passed:
                    task_state["status"] = "completed"
                    task_state["last_error"] = None
                    task_state["last_completed_at"] = datetime.now().isoformat()
                    state["last_success_at"] = datetime.now().isoformat()
                    save_state(plan_path, state)
                    mark_task_complete_in_plan(plan_path, task.id)
                    emit_event(
                        plan_path,
                        "task_completed",
                        task_id=task.id,
                        task_title=task.title,
                        reviewer=reviewer,
                        review_mode=current_review_mode,
                        review_mode_label=current_review_mode_label,
                    )
                    log(plan_path, f"  ✓ 任务通过{current_review_mode_label}: {task.title}")
                    return True, f"REVIEW_MODE: {current_review_mode_label}\n{review_summary}"

                repair_notes = "审核失败：\n" + review_summary[-1500:]
                task_state["last_error"] = repair_notes
                save_state(plan_path, state)
                emit_event(
                    plan_path,
                    "task_review_rejected",
                    task_id=task.id,
                    provider=reviewer,
                    review_mode=current_review_mode,
                    review_mode_label=current_review_mode_label,
                    summary=re.sub(r"\s+", " ", review_summary).strip()[:240],
                )
                log(plan_path, "  审核未通过，准备下一轮修复")
                break

            if repair_notes:
                break

    if not running:
        return interrupted_result(plan_path, state, task_state)
    task_state["status"] = "failed"
    save_state(plan_path, state)
    emit_event(
        plan_path,
        "task_failed",
        task_id=task.id,
        task_title=task.title,
        error=task_state.get("last_error") or "任务失败",
    )
    return False, task_state.get("last_error") or "任务失败"


def parse_csv_list(raw: str) -> list[str]:
    values = [item.strip() for item in raw.split(",") if item.strip()]
    valid = {"codex", "claude"}
    invalid = [item for item in values if item not in valid]
    if invalid:
        raise ValueError(f"不支持的 provider: {invalid}")
    return values


def main():
    parser = argparse.ArgumentParser(description="Markdown 计划驱动的通用任务推进器")
    parser.add_argument("--plan", help="计划文件路径，例如 docs/plan.md")
    parser.add_argument("--workspace", default=".", help="工作区根目录，默认当前目录")
    parser.add_argument("--implementers", default="codex,claude", help="实施者 provider 顺序")
    parser.add_argument("--reviewers", default="claude,codex", help="审核者 provider 顺序")
    parser.add_argument("--codex-model", default=None, help="可选：指定 codex 模型")
    parser.add_argument("--verify-cmd", action="append", default=[], help="全局本地验证命令，可重复")
    parser.add_argument("--context-file", action="append", default=[], help="全局上下文文件，可重复")
    parser.add_argument("--timeout", type=int, default=DEFAULT_TIMEOUT_MINUTES, help="单次执行超时（分钟）")
    parser.add_argument("--interval", type=int, default=10, help="任务间隔（分钟）")
    parser.add_argument("--status", action="store_true", help="查看状态")
    parser.add_argument("--dry-run", action="store_true", help="只列任务，不执行")
    parser.add_argument("--probe-providers", action="store_true", help="探测当前 provider 可用性并输出结果")
    parser.add_argument("--skip-provider-probe", action="store_true", help="跳过运行前的轻量 provider 健康探测")
    parser.add_argument(
        "--provider-probe-timeout-seconds",
        type=int,
        default=DEFAULT_PROVIDER_PROBE_TIMEOUT_SECONDS,
        help="单次 provider 健康探测超时（秒）",
    )
    parser.add_argument(
        "--provider-probe-ttl-seconds",
        type=int,
        default=DEFAULT_PROVIDER_PROBE_TTL_SECONDS,
        help="provider 健康探测缓存有效期（秒）",
    )
    parser.add_argument("--reset-state", action="store_true", help="重置 state 文件")
    parser.add_argument("--continue-on-fail", action="store_true", help="某任务失败后继续下一个任务")
    parser.add_argument(
        "--self-test",
        nargs="?",
        const="src/projects/tool-test",
        help="生成并运行内置自检计划；可选指定目录，默认 src/projects/tool-test",
    )
    parser.add_argument("--self-test-setup-only", action="store_true", help="只生成并重置内置自检计划，不执行任务")
    args = parser.parse_args()

    signal.signal(signal.SIGINT, signal_handler)
    signal.signal(signal.SIGTERM, signal_handler)

    workspace = Path(args.workspace).resolve()
    if args.plan and args.self_test:
        parser.error("--plan 和 --self-test 不能同时使用")
    if args.self_test_setup_only and not args.self_test:
        parser.error("--self-test-setup-only 需要和 --self-test 一起使用")

    plan_path: Path | None = None
    if args.self_test:
        self_test_dir = Path(args.self_test)
        if not self_test_dir.is_absolute():
            self_test_dir = (workspace / self_test_dir).resolve()
        self_test_reset = args.self_test_setup_only or args.reset_state or (not args.status and not args.dry_run)
        plan_path = prepare_self_test_workspace(workspace, self_test_dir, reset=self_test_reset)
        if self_test_reset:
            print(f"已生成并重置自检计划: {plan_path}")
        else:
            print(f"已准备自检计划: {plan_path}")
        if args.self_test_setup_only:
            return
    elif args.plan:
        plan_path = Path(args.plan)
        if not plan_path.is_absolute():
            plan_path = (workspace / plan_path).resolve()
    else:
        parser.error("必须提供 --plan 或 --self-test")

    if not plan_path.exists():
        raise SystemExit(f"计划文件不存在: {plan_path}")

    implementers = parse_csv_list(args.implementers)
    reviewers = parse_csv_list(args.reviewers)
    all_providers = ordered_unique([*implementers, *reviewers])

    if args.provider_probe_timeout_seconds <= 0:
        parser.error("--provider-probe-timeout-seconds 必须大于 0")
    if args.provider_probe_ttl_seconds <= 0:
        parser.error("--provider-probe-ttl-seconds 必须大于 0")

    if args.reset_state:
        state_file = state_path_for_plan(plan_path)
        if state_file.exists():
            state_file.unlink()

    acquire_lock(plan_path)
    try:
        state = load_state(plan_path)
        tasks = parse_plan(plan_path)
        ensure_state_shape(plan_path, state, tasks)
        ensure_provider_state_shape(state, all_providers)
        restore_provider_runtime_from_state(state, all_providers)
        save_state(plan_path, state)
        emit_event(
            plan_path,
            "runner_started",
            workspace=str(workspace),
            implementers=implementers,
            reviewers=reviewers,
            mode="probe" if args.probe_providers else "status" if args.status else "dry_run" if args.dry_run else "run",
            provider_probe_enabled=not args.skip_provider_probe,
        )

        if args.probe_providers:
            log(plan_path, "=== Provider 健康探测 ===")
            for provider in all_providers:
                probe_provider(
                    workspace=workspace,
                    plan_path=plan_path,
                    state=state,
                    provider=provider,
                    model=args.codex_model,
                    timeout_seconds=args.provider_probe_timeout_seconds,
                    ttl_seconds=args.provider_probe_ttl_seconds,
                    force=True,
                )
            print_provider_status(state, all_providers)
            emit_event(plan_path, "runner_finished", result="probe_only")
            return

        if args.dry_run:
            log(plan_path, "=== Dry Run: 任务列表 ===")
            for task in tasks:
                mark = "x" if task.checked else " "
                print(f"  - [{mark}] {task.title} ({task.id})")
            print_provider_status(state, all_providers)
            emit_event(plan_path, "runner_finished", result="dry_run")
            return

        if args.status:
            print_status(plan_path, state, tasks)
            for task in tasks:
                task_state = state["tasks"][task.id]
                review_suffix = ""
                if task_state.get("last_review_mode_label"):
                    review_suffix = f" [{task_state['last_review_mode_label']}]"
                print(
                    f"  [{task_state['status']:12s}] {task.id} :: {' / '.join(task.section_path) or '(root)'} :: {task.title}{review_suffix}"
                )
            print_provider_status(state, all_providers)
            emit_event(plan_path, "runner_finished", result="status")
            return

        log(plan_path, "=" * 50)
        log(plan_path, "Markdown 计划驱动任务推进器 启动")
        log(plan_path, f"Plan: {plan_path}")
        log(plan_path, f"Workspace: {workspace}")
        log(plan_path, f"Implementers: {implementers}")
        log(plan_path, f"Reviewers: {reviewers}")
        log(plan_path, f"Provider Probe: {'off' if args.skip_provider_probe else 'on'}")
        log(plan_path, "=" * 50)

        while running:
            tasks = parse_plan(plan_path)
            ensure_state_shape(plan_path, state, tasks)
            next_task = find_next_pending_task(tasks)
            if next_task is None:
                log(plan_path, "🎉 计划中的任务都已勾选完成。")
                emit_event(plan_path, "runner_finished", result="completed_all")
                break

            task_state = state["tasks"][next_task.id]
            task_state["status"] = "in_progress"
            save_state(plan_path, state)
            emit_event(
                plan_path,
                "task_started",
                task_id=next_task.id,
                task_title=next_task.title,
                section_path=next_task.section_path,
            )
            log(plan_path, f"━━━ 执行任务 | {next_task.id} | {next_task.title} ━━━")

            ok, summary = run_impl_and_review(
                workspace=workspace,
                plan_path=plan_path,
                state=state,
                task=next_task,
                all_tasks=tasks,
                implementers=implementers,
                reviewers=reviewers,
                global_context_files=args.context_file,
                global_verify_cmds=args.verify_cmd,
                timeout_minutes=args.timeout,
                codex_model=args.codex_model,
                provider_probe_enabled=not args.skip_provider_probe,
                provider_probe_ttl_seconds=args.provider_probe_ttl_seconds,
                provider_probe_timeout_seconds=args.provider_probe_timeout_seconds,
            )
            if ok:
                review_label = state["tasks"][next_task.id].get("last_review_mode_label") or "复核"
                log(plan_path, f"  完成摘要（{review_label}）: {summary[:200]}")
            else:
                if not running and "收到中断信号" in summary:
                    log(plan_path, f"  任务中断: {summary}")
                    emit_event(plan_path, "runner_interrupted", summary=summary)
                    break
                log(plan_path, f"  任务失败: {summary[:300]}")
                if not args.continue_on_fail:
                    emit_event(plan_path, "runner_finished", result="failed_fast", summary=summary[:300])
                    break

            print_status(plan_path, state, parse_plan(plan_path))

            if running:
                tasks = parse_plan(plan_path)
                if find_next_pending_task(tasks) is None:
                    emit_event(plan_path, "runner_finished", result="completed_all")
                    break
                log(plan_path, f"等待 {args.interval} 分钟后继续...")
                for _ in range(args.interval * 6):
                    if not running:
                        break
                    if not sleep_with_interrupt(10):
                        break
    finally:
        release_lock()

if __name__ == "__main__":
    main()
