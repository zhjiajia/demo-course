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

DEFAULT_TIMEOUT_MINUTES = 30
MAX_RETRIES = 3
RETRY_BACKOFF = [30, 60, 120]
MAX_CONTEXT_CHARS = 12000

PROVIDER_COOLDOWN_SECONDS = {
    "service_unavailable": 15 * 60,
    "network": 10 * 60,
    "auth": 30 * 60,
    "timeout": 10 * 60,
}

running = True
provider_cooldowns: dict[str, float] = {}
current_lock_path: Path | None = None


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


def state_path_for_plan(plan_path: Path) -> Path:
    return plan_path.parent / f".{plan_path.stem}.plan-runner.state.json"


def log_path_for_plan(plan_path: Path) -> Path:
    return plan_path.parent / f".{plan_path.stem}.plan-runner.log"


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
    }


def save_state(plan_path: Path, state: dict[str, Any]):
    state["last_state_update_at"] = datetime.now().isoformat()
    state_path_for_plan(plan_path).write_text(json.dumps(state, ensure_ascii=False, indent=2), encoding="utf-8")


def ensure_state_shape(plan_path: Path, state: dict[str, Any], tasks: list[PlanTask]):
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
                "last_attempted_at": None,
                "last_completed_at": None,
                "history": [],
            },
        )
        if task.checked:
            entry["status"] = "completed"
    save_state(plan_path, state)


def log(plan_path: Path, message: str):
    ts = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    line = f"[{ts}] {message}"
    print(line)
    with open(log_path_for_plan(plan_path), "a", encoding="utf-8") as f:
        f.write(line + "\n")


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


def mark_provider_cooldown(plan_path: Path, provider: str, category: str):
    seconds = PROVIDER_COOLDOWN_SECONDS.get(category, 5 * 60)
    provider_cooldowns[provider] = time.time() + seconds
    log(plan_path, f"  提供商 {provider} 进入冷却 {seconds // 60} 分钟（原因: {category}）")


def available_providers(preferred: list[str]) -> list[str]:
    ready = [provider for provider in preferred if provider_ready(provider)]
    if ready:
        return ready

    if not preferred:
        return []

    soonest = min(provider_cooldowns.get(provider, time.time()) for provider in preferred)
    wait_seconds = max(1, int(soonest - time.time()))
    time.sleep(wait_seconds)
    return [provider for provider in preferred if provider_ready(provider)]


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


def run_claude(workspace: Path, prompt: str, timeout_minutes: int) -> dict[str, Any]:
    cmd = [
        "claude",
        "--print",
        "--allowedTools",
        "Bash",
        "Edit",
        "Write",
        "Read",
        "Glob",
        "Grep",
        "Agent",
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
    timeout_minutes: int,
    model: str | None,
    read_only: bool,
) -> dict[str, Any]:
    if provider == "codex":
        return run_codex(workspace, prompt, timeout_minutes, model=model, read_only=read_only)
    if provider == "claude":
        return run_claude(workspace, prompt, timeout_minutes=timeout_minutes)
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
    return template.format(**variables)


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
        "实施者自述:",
        implementer_output[-4000:] if implementer_output else "(无输出)",
        "",
        "本地验证结果:",
        verify_summary,
    ]
    if context_blob:
        prompt.extend(["", "上下文文件:", context_blob])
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


def append_history(task_state: dict[str, Any], kind: str, provider: str, success: bool, summary: str):
    task_state["history"].append(
        {
            "at": datetime.now().isoformat(),
            "kind": kind,
            "provider": provider,
            "success": success,
            "summary": summary[-500:],
        }
    )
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
) -> tuple[bool, str]:
    task_state = state["tasks"][task.id]
    repair_notes = ""
    context_blob = read_context_files(workspace, [*global_context_files, *task.context_files], MAX_CONTEXT_CHARS)

    for attempt_round in range(MAX_RETRIES):
        task_state["attempt_rounds"] += 1
        task_state["last_attempted_at"] = datetime.now().isoformat()
        save_state(plan_path, state)

        if attempt_round > 0:
            wait_seconds = RETRY_BACKOFF[min(attempt_round - 1, len(RETRY_BACKOFF) - 1)]
            log(plan_path, f"  第 {attempt_round + 1}/{MAX_RETRIES} 轮重试，等待 {wait_seconds} 秒...")
            time.sleep(wait_seconds)

        task_prompt = build_task_prompt(
            workspace=workspace,
            plan_path=plan_path,
            task=task,
            tasks=all_tasks,
            context_blob=context_blob,
            repair_notes=repair_notes,
        )

        for implementer in available_providers(implementers):
            log(plan_path, f"  使用实施者 {implementer} 执行任务...")
            task_state["implementer_calls"] += 1
            task_state["last_implementer"] = implementer
            save_state(plan_path, state)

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

            if not impl_success:
                log(plan_path, f"  ✗ 实施者 {implementer} 失败: {impl_output[:200]}")
                category = classify_provider_error(impl_output)
                if category:
                    mark_provider_cooldown(plan_path, implementer, category)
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
            if not verify_ok:
                log(plan_path, "  本地验证未通过：")
                for issue in verify_issues:
                    log(plan_path, f"    - {issue}")
                repair_notes = "本地验证失败：\n" + "\n".join(f"- {issue}" for issue in verify_issues)
                task_state["last_error"] = repair_notes
                save_state(plan_path, state)
                break

            review_prompt = build_review_prompt(
                workspace=workspace,
                plan_path=plan_path,
                task=task,
                tasks=all_tasks,
                implementer_provider=implementer,
                implementer_output=impl_output,
                verify_summary=verify_summary,
                context_blob=context_blob,
            )

            review_candidates = review_provider_order(implementer, reviewers, implementers)
            for reviewer in available_providers(review_candidates):
                log(plan_path, f"  使用审核者 {reviewer} 复核任务...")
                task_state["reviewer_calls"] += 1
                task_state["last_reviewer"] = reviewer
                save_state(plan_path, state)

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
                append_history(task_state, "review", reviewer, review_success, review_output)
                save_state(plan_path, state)

                if not review_success:
                    log(plan_path, f"  ✗ 审核者 {reviewer} 失败: {review_output[:200]}")
                    category = classify_provider_error(review_output)
                    if category:
                        mark_provider_cooldown(plan_path, reviewer, category)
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
                    log(plan_path, f"  ✓ 任务通过复核: {task.title}")
                    return True, review_summary

                repair_notes = "审核失败：\n" + review_summary[-1500:]
                task_state["last_error"] = repair_notes
                save_state(plan_path, state)
                log(plan_path, "  审核未通过，准备下一轮修复")
                break

            if repair_notes:
                break

    task_state["status"] = "failed"
    save_state(plan_path, state)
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
    parser.add_argument("--plan", required=True, help="计划文件路径，例如 docs/plan.md")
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
    parser.add_argument("--reset-state", action="store_true", help="重置 state 文件")
    parser.add_argument("--continue-on-fail", action="store_true", help="某任务失败后继续下一个任务")
    args = parser.parse_args()

    signal.signal(signal.SIGINT, signal_handler)
    signal.signal(signal.SIGTERM, signal_handler)

    workspace = Path(args.workspace).resolve()
    plan_path = Path(args.plan)
    if not plan_path.is_absolute():
        plan_path = (workspace / plan_path).resolve()
    if not plan_path.exists():
        raise SystemExit(f"计划文件不存在: {plan_path}")

    implementers = parse_csv_list(args.implementers)
    reviewers = parse_csv_list(args.reviewers)

    if args.reset_state:
        state_file = state_path_for_plan(plan_path)
        if state_file.exists():
            state_file.unlink()

    acquire_lock(plan_path)
    try:
        state = load_state(plan_path)
        tasks = parse_plan(plan_path)
        ensure_state_shape(plan_path, state, tasks)

        if args.dry_run:
            log(plan_path, "=== Dry Run: 任务列表 ===")
            for task in tasks:
                mark = "x" if task.checked else " "
                print(f"  - [{mark}] {task.title} ({task.id})")
            return

        if args.status:
            print_status(plan_path, state, tasks)
            for task in tasks:
                task_state = state["tasks"][task.id]
                print(
                    f"  [{task_state['status']:12s}] {task.id} :: {' / '.join(task.section_path) or '(root)'} :: {task.title}"
                )
            return

        log(plan_path, "=" * 50)
        log(plan_path, "Markdown 计划驱动任务推进器 启动")
        log(plan_path, f"Plan: {plan_path}")
        log(plan_path, f"Workspace: {workspace}")
        log(plan_path, f"Implementers: {implementers}")
        log(plan_path, f"Reviewers: {reviewers}")
        log(plan_path, "=" * 50)

        while running:
            tasks = parse_plan(plan_path)
            ensure_state_shape(plan_path, state, tasks)
            next_task = find_next_pending_task(tasks)
            if next_task is None:
                log(plan_path, "🎉 计划中的任务都已勾选完成。")
                break

            task_state = state["tasks"][next_task.id]
            task_state["status"] = "in_progress"
            save_state(plan_path, state)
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
            )
            if ok:
                log(plan_path, f"  完成摘要: {summary[:200]}")
            else:
                log(plan_path, f"  任务失败: {summary[:300]}")
                if not args.continue_on_fail:
                    break

            print_status(plan_path, state, parse_plan(plan_path))

            if running:
                tasks = parse_plan(plan_path)
                if find_next_pending_task(tasks) is None:
                    break
                log(plan_path, f"等待 {args.interval} 分钟后继续...")
                for _ in range(args.interval * 6):
                    if not running:
                        break
                    time.sleep(10)
    finally:
        release_lock()

if __name__ == "__main__":
    main()
