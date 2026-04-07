#!/usr/bin/env python3
"""
Script-F 多提供商任务推进器

目标：
1. 优先使用 Codex CLI 推进任务
2. 当某个服务出现瞬时故障时，自动切换到备用提供商
3. 将“CLI 成功返回”和“任务真实完成”区分开，避免误报 completed

默认行为：
  python3 codex_task_runner.py

常用示例：
  python3 codex_task_runner.py --providers codex
  python3 codex_task_runner.py --providers codex,claude
  python3 codex_task_runner.py --status
  python3 codex_task_runner.py --dry-run
  python3 codex_task_runner.py --verify-only s1_register
"""

from __future__ import annotations

import argparse
import copy
import json
import signal
import socket
import subprocess
import tempfile
import time
from datetime import datetime
from pathlib import Path
from typing import Any

from auto_task_runner import (
    DEV_SERVER_HOST,
    DEV_SERVER_PORT,
    PROJECT_DIR,
    REPO_ROOT,
    SCREENSHOTS_DIR,
    TASKS as BASE_TASKS,
)

STATE_FILE = Path(__file__).parent / "task_state_codex.json"
LOG_FILE = Path(__file__).parent / "task_runner_codex.log"
MAX_RETRIES = 3
RETRY_BACKOFF = [30, 60, 120]
DEFAULT_TIMEOUT_MINUTES = 30

# 对现有任务定义做少量修正，让验证更接近“真实完成”。
TASK_OVERRIDES: dict[str, dict[str, Any]] = {
    "s1_register": {
        "verify_selectors": [".section", "#sf1-fullpage", "[class*='sf1']"],
    },
    "s3_f2": {
        "verify_files": ["script-f-2/index.tsx"],
    },
    "s3_f3": {
        "verify_files": ["script-f-3/index.tsx"],
    },
    "s4_kp6_sorting": {
        "forbid_file_snippets": [
            {
                "path": "script-f-1/index.tsx",
                "snippet": "废料分类训练师 - 待实现",
            }
        ],
    },
}

PROVIDER_COOLDOWN_SECONDS = {
    "service_unavailable": 15 * 60,
    "network": 10 * 60,
    "auth": 30 * 60,
    "timeout": 10 * 60,
}

running = True
dev_server_proc: subprocess.Popen[str] | None = None
provider_cooldowns: dict[str, float] = {}


def log(message: str):
    ts = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    line = f"[{ts}] {message}"
    print(line)
    with open(LOG_FILE, "a", encoding="utf-8") as f:
        f.write(line + "\n")


def signal_handler(_sig, _frame):
    global running
    log("收到中断信号，等待当前任务完成后退出...")
    running = False


def merged_tasks() -> list[dict[str, Any]]:
    tasks: list[dict[str, Any]] = []
    for task in BASE_TASKS:
        merged = copy.deepcopy(task)
        merged.update(TASK_OVERRIDES.get(task["id"], {}))
        tasks.append(merged)
    return tasks


TASKS = merged_tasks()
TASKS_BY_ID = {task["id"]: task for task in TASKS}


def initial_task_state() -> dict[str, Any]:
    return {
        "tasks": {
            task["id"]: {
                "status": "pending",
                "attempt_rounds": 0,
                "provider_calls": 0,
                "last_error": None,
                "last_provider": None,
                "last_attempted_at": None,
                "last_completed_at": None,
                "history": [],
            }
            for task in TASKS
        },
        "started_at": datetime.now().isoformat(),
        "last_state_update_at": None,
        "last_success_at": None,
        "providers": [],
    }


def load_state() -> dict[str, Any]:
    if STATE_FILE.exists():
        return json.loads(STATE_FILE.read_text(encoding="utf-8"))
    return initial_task_state()


def save_state(state: dict[str, Any]):
    state["last_state_update_at"] = datetime.now().isoformat()
    STATE_FILE.write_text(json.dumps(state, ensure_ascii=False, indent=2), encoding="utf-8")


def ensure_state_shape(state: dict[str, Any], providers: list[str]):
    if "tasks" not in state:
        state.update(initial_task_state())
    for task in TASKS:
        state["tasks"].setdefault(
            task["id"],
            {
                "status": "pending",
                "attempt_rounds": 0,
                "provider_calls": 0,
                "last_error": None,
                "last_provider": None,
                "last_attempted_at": None,
                "last_completed_at": None,
                "history": [],
            },
        )
    state["providers"] = providers
    save_state(state)


def all_done(state: dict[str, Any]) -> bool:
    return all(state["tasks"][task["id"]]["status"] == "completed" for task in TASKS)


def get_next_task(state: dict[str, Any]) -> dict[str, Any] | None:
    for task in TASKS:
        if state["tasks"][task["id"]]["status"] != "completed":
            return task
    return None


def print_status(state: dict[str, Any]):
    counts = {"pending": 0, "in_progress": 0, "completed": 0, "failed": 0}
    for task_state in state["tasks"].values():
        counts[task_state["status"]] = counts.get(task_state["status"], 0) + 1
    total = len(TASKS)
    log(
        f"任务状态: {counts['completed']}/{total} 完成, "
        f"{counts['failed']} 失败, {counts['pending']} 待办"
    )


def full_prompt(task_prompt: str) -> str:
    return (
        f"你正在 {PROJECT_DIR} 目录下开发 script-f 系列页面。\n"
        f"项目使用 React + TypeScript + fullpage.js + motion/react。\n"
        f"参考文件：res/01新剧本.md（剧本）、res/script-f设计建议.md（设计文档）、test1/（技术验证）。\n\n"
        f"当前任务：\n{task_prompt}\n\n"
        f"要求：\n"
        f"- 直接创建/修改文件来完成任务\n"
        f"- 完成前先自行检查相关文件是否真的存在、是否已接入路由、是否仍保留“待实现”等占位文案\n"
        f"- 如果你没有真正完成，就不要声称完成；明确写出剩余问题\n"
        f"- 完成后用简短清单总结修改内容和验证结果\n"
    )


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


def mark_provider_cooldown(provider: str, category: str):
    seconds = PROVIDER_COOLDOWN_SECONDS.get(category, 5 * 60)
    provider_cooldowns[provider] = time.time() + seconds
    log(f"  提供商 {provider} 进入冷却 {seconds // 60} 分钟（原因: {category}）")


def get_available_providers(providers: list[str]) -> list[str]:
    ready = [provider for provider in providers if provider_ready(provider)]
    if ready:
        return ready

    if not providers:
        return []

    soonest = min(provider_cooldowns.get(provider, time.time()) for provider in providers)
    wait_seconds = max(1, int(soonest - time.time()))
    log(f"  所有提供商都在冷却中，等待 {wait_seconds} 秒后再试...")
    time.sleep(wait_seconds)
    return [provider for provider in providers if provider_ready(provider)]


def run_claude(prompt: str, timeout_minutes: int) -> dict[str, Any]:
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

    try:
        result = subprocess.run(
            cmd,
            cwd=str(PROJECT_DIR),
            capture_output=True,
            text=True,
            timeout=timeout_minutes * 60,
        )
    except subprocess.TimeoutExpired:
        return {
            "success": False,
            "output": "执行超时",
            "provider": "claude",
        }
    except FileNotFoundError:
        return {
            "success": False,
            "output": "找不到 claude 命令，请确认已安装并在 PATH 中",
            "provider": "claude",
        }
    except Exception as exc:
        return {
            "success": False,
            "output": f"异常: {type(exc).__name__}: {exc}",
            "provider": "claude",
        }

    combined = (result.stdout or "") + (result.stderr or "")
    return {
        "success": result.returncode == 0,
        "output": combined if combined.strip() else f"退出码 {result.returncode}",
        "provider": "claude",
    }


def run_codex(prompt: str, timeout_minutes: int, model: str | None) -> dict[str, Any]:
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
        str(PROJECT_DIR),
        "-s",
        "workspace-write",
        "-o",
        str(output_path),
        "-",
    ]

    if model:
        cmd[2:2] = ["-m", model]

    try:
        result = subprocess.run(
            cmd,
            cwd=str(PROJECT_DIR),
            input=prompt,
            capture_output=True,
            text=True,
            timeout=timeout_minutes * 60,
        )
    except subprocess.TimeoutExpired:
        return {
            "success": False,
            "output": "执行超时",
            "provider": "codex",
        }
    except FileNotFoundError:
        return {
            "success": False,
            "output": "找不到 codex 命令，请确认已安装并在 PATH 中",
            "provider": "codex",
        }
    except Exception as exc:
        return {
            "success": False,
            "output": f"异常: {type(exc).__name__}: {exc}",
            "provider": "codex",
        }
    finally:
        pass

    last_message = ""
    if output_path.exists():
        last_message = output_path.read_text(encoding="utf-8").strip()
        output_path.unlink(missing_ok=True)

    combined_parts = []
    if last_message:
        combined_parts.append(last_message)
    if result.stdout.strip():
        combined_parts.append(f"[stdout]\n{result.stdout.strip()}")
    if result.stderr.strip():
        combined_parts.append(f"[stderr]\n{result.stderr.strip()}")
    combined = "\n\n".join(combined_parts)

    return {
        "success": result.returncode == 0,
        "output": combined if combined.strip() else f"退出码 {result.returncode}",
        "provider": "codex",
    }


def run_provider(provider: str, prompt: str, timeout_minutes: int, model: str | None) -> dict[str, Any]:
    if provider == "codex":
        return run_codex(prompt, timeout_minutes, model)
    if provider == "claude":
        return run_claude(prompt, timeout_minutes)
    return {
        "success": False,
        "output": f"未知提供商: {provider}",
        "provider": provider,
    }


def ensure_dev_server() -> bool:
    global dev_server_proc

    sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    try:
        sock.settimeout(2)
        sock.connect((DEV_SERVER_HOST, DEV_SERVER_PORT))
        sock.close()
        return True
    except (ConnectionRefusedError, socket.timeout, OSError):
        pass

    log("  启动 dev server...")
    try:
        dev_server_proc = subprocess.Popen(
            ["npm", "run", "dev", "--", "--host", DEV_SERVER_HOST, "--port", str(DEV_SERVER_PORT)],
            cwd=str(REPO_ROOT),
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
        )
        for _ in range(30):
            time.sleep(1)
            try:
                sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
                sock.settimeout(2)
                sock.connect((DEV_SERVER_HOST, DEV_SERVER_PORT))
                sock.close()
                log(f"  Dev server 就绪: http://{DEV_SERVER_HOST}:{DEV_SERVER_PORT}")
                return True
            except (ConnectionRefusedError, socket.timeout, OSError):
                continue
        log("  Dev server 启动超时")
        return False
    except Exception as exc:
        log(f"  Dev server 启动失败: {exc}")
        return False


def stop_dev_server():
    global dev_server_proc
    if dev_server_proc:
        dev_server_proc.terminate()
        try:
            dev_server_proc.wait(timeout=5)
        except subprocess.TimeoutExpired:
            dev_server_proc.kill()
        dev_server_proc = None
        log("  Dev server 已停止")


def verify_with_playwright(task: dict[str, Any]) -> dict[str, Any] | None:
    route = task.get("verify_route")
    if not route:
        return None

    selectors = task.get("verify_selectors", [])
    if not ensure_dev_server():
        return {"error": "dev server 不可用"}

    SCREENSHOTS_DIR.mkdir(exist_ok=True)
    screenshot_path = SCREENSHOTS_DIR / f"{task['id']}_{datetime.now().strftime('%H%M%S')}.png"
    selectors_js = json.dumps(selectors, ensure_ascii=False)
    verify_script = f"""
const {{ chromium }} = require('playwright');
(async () => {{
  let browser;
  try {{
    browser = await chromium.launch({{ headless: true }});
    const page = await browser.newPage({{ viewport: {{ width: 1440, height: 960 }} }});
    const logs = [];
    const errors = [];

    page.on('console', (msg) => logs.push(msg.type() + ': ' + msg.text()));
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('http://{DEV_SERVER_HOST}:{DEV_SERVER_PORT}{route}', {{ waitUntil: 'networkidle', timeout: 15000 }});
    await page.waitForTimeout(2000);

    const selectors = {selectors_js};
    const found = {{}};
    for (const sel of selectors) {{
      const el = await page.$(sel);
      if (el) {{
        const box = await el.boundingBox();
        found[sel] = {{ exists: true, width: box?.width || 0, height: box?.height || 0 }};
      }} else {{
        found[sel] = {{ exists: false }};
      }}
    }}

    const sectionCount = await page.$$eval('.section', els => els.length);
    await page.screenshot({{ path: '{screenshot_path}', fullPage: false }});

    console.log(JSON.stringify({{
      url: page.url(),
      sectionCount,
      selectors: found,
      consoleErrors: errors,
      consoleLogs: logs.slice(-20),
      screenshot: '{screenshot_path}',
    }}));
  }} catch (e) {{
    console.log(JSON.stringify({{ error: e.message }}));
  }} finally {{
    if (browser) await browser.close();
  }}
}})();
"""

    try:
        result = subprocess.run(
            ["node", "-e", verify_script],
            cwd=str(REPO_ROOT),
            capture_output=True,
            text=True,
            timeout=60,
        )
    except subprocess.TimeoutExpired:
        return {"error": "Playwright 验证超时"}
    except FileNotFoundError:
        return {"error": "node 不在 PATH 中"}
    except Exception as exc:
        return {"error": str(exc)}

    stdout = result.stdout.strip()
    if not stdout:
        return {"error": result.stderr[:500] or "Playwright 无输出"}

    try:
        return json.loads(stdout)
    except json.JSONDecodeError:
        return {"error": f"JSON 解析失败: {stdout[:300]}"}


def verify_files(task: dict[str, Any]) -> list[str]:
    issues: list[str] = []
    for rel_path in task.get("verify_files", []):
        file_path = PROJECT_DIR / rel_path
        if not file_path.exists():
            issues.append(f"缺少文件: {file_path}")
    return issues


def verify_forbidden_snippets(task: dict[str, Any]) -> list[str]:
    issues: list[str] = []
    for item in task.get("forbid_file_snippets", []):
        file_path = PROJECT_DIR / item["path"]
        snippet = item["snippet"]
        if not file_path.exists():
            issues.append(f"缺少校验文件: {file_path}")
            continue
        content = file_path.read_text(encoding="utf-8")
        if snippet in content:
            issues.append(f"文件仍包含占位片段: {file_path} -> {snippet}")
    return issues


def verify_task(task: dict[str, Any], skip_playwright: bool) -> tuple[bool, list[str], dict[str, Any] | None]:
    issues: list[str] = []
    report = None

    issues.extend(verify_files(task))
    issues.extend(verify_forbidden_snippets(task))

    if not skip_playwright and task.get("verify_route"):
        report = verify_with_playwright(task)
        if report is None:
            pass
        elif "error" in report:
            issues.append(f"浏览器验证失败: {report['error']}")
        else:
            missing = [sel for sel, info in report.get("selectors", {}).items() if not info.get("exists")]
            if missing:
                issues.append(f"浏览器验证缺少关键选择器: {missing}")
            if report.get("consoleErrors"):
                issues.append(f"浏览器控制台报错: {report['consoleErrors'][:3]}")

    return len(issues) == 0, issues, report


def log_verification_report(report: dict[str, Any] | None):
    if not report:
        return
    if "error" in report:
        log(f"  浏览器验证失败: {report['error']}")
        return
    log("  浏览器验证结果:")
    log(f"    URL: {report.get('url', '?')}")
    log(f"    Sections: {report.get('sectionCount', 0)}")
    for sel, info in report.get("selectors", {}).items():
        if info.get("exists"):
            log(f"    {sel}: {info['width']}x{info['height']}")
        else:
            log(f"    {sel}: 未找到")
    if report.get("consoleErrors"):
        log(f"    Console 错误: {report['consoleErrors'][:3]}")
    if report.get("screenshot"):
        log(f"    截图: {report['screenshot']}")


def append_history(task_state: dict[str, Any], provider: str, success: bool, output: str):
    task_state["history"].append(
        {
            "at": datetime.now().isoformat(),
            "provider": provider,
            "success": success,
            "summary": output[-500:],
        }
    )
    task_state["history"] = task_state["history"][-20:]


def run_next_task(
    state: dict[str, Any],
    providers: list[str],
    timeout_minutes: int,
    codex_model: str | None,
    skip_verify: bool,
) -> bool:
    task = get_next_task(state)
    if task is None:
        log("所有任务已完成！")
        return False

    task_state = state["tasks"][task["id"]]
    task_state["status"] = "in_progress"
    save_state(state)

    log(f"━━━ 阶段 {task['stage']} | {task['name']} ━━━")
    repair_prompt_suffix = ""

    for attempt_round in range(MAX_RETRIES):
        task_state["attempt_rounds"] += 1
        task_state["last_attempted_at"] = datetime.now().isoformat()
        save_state(state)

        available = get_available_providers(providers)
        if not available:
            task_state["last_error"] = "没有可用提供商"
            task_state["status"] = "failed"
            save_state(state)
            return True

        if attempt_round > 0:
            wait_seconds = RETRY_BACKOFF[min(attempt_round - 1, len(RETRY_BACKOFF) - 1)]
            log(f"  第 {attempt_round + 1}/{MAX_RETRIES} 轮重试，等待 {wait_seconds} 秒...")
            time.sleep(wait_seconds)

        base_prompt = full_prompt(task["prompt"])
        if repair_prompt_suffix:
            base_prompt += f"\n\n上次自动验证失败，请优先修复这些问题：\n{repair_prompt_suffix}\n"

        for provider in available:
            log(f"  使用 {provider} 执行任务（超时 {timeout_minutes} 分钟）...")
            task_state["provider_calls"] += 1
            task_state["last_provider"] = provider
            save_state(state)

            result = run_provider(provider, base_prompt, timeout_minutes, codex_model)
            output = result["output"]
            success = bool(result["success"])
            append_history(task_state, provider, success, output)
            save_state(state)

            if success:
                log(f"  ✓ {provider} 返回成功")
                ok, issues, report = verify_task(task, skip_playwright=skip_verify)
                log_verification_report(report)
                if ok:
                    task_state["status"] = "completed"
                    task_state["last_error"] = None
                    task_state["last_completed_at"] = datetime.now().isoformat()
                    state["last_success_at"] = datetime.now().isoformat()
                    save_state(state)
                    summary = output.strip()[-500:] if output.strip() else "(无输出)"
                    log(f"  ✓ 完成: {task['name']}")
                    log(f"  摘要: {summary[:200]}...")
                    return True

                repair_prompt_suffix = "\n".join(f"- {issue}" for issue in issues)
                task_state["last_error"] = f"验证失败: {' | '.join(issues)}"
                save_state(state)
                log("  返回成功，但自动验证未通过：")
                for issue in issues:
                    log(f"    - {issue}")
                break

            category = classify_provider_error(output)
            task_state["last_error"] = output[:500]
            save_state(state)
            log(f"  ✗ {provider} 失败: {output[:200]}")
            if category:
                mark_provider_cooldown(provider, category)
                continue

            break

    task_state["status"] = "failed"
    save_state(state)
    log(f"  ✗✗ 任务失败（已重试 {MAX_RETRIES} 轮）: {task['name']}")
    log("  跳过此任务，继续下一个...")
    return True


def verify_only(task_id: str):
    task = TASKS_BY_ID.get(task_id)
    if not task:
        print(f"未找到任务 ID: {task_id}")
        print(f"可用 ID: {', '.join(task['id'] for task in TASKS)}")
        return

    ok, issues, report = verify_task(task, skip_playwright=False)
    log_verification_report(report)
    print(json.dumps({"ok": ok, "issues": issues, "report": report}, ensure_ascii=False, indent=2))
    stop_dev_server()


def parse_providers(raw: str) -> list[str]:
    providers = [part.strip() for part in raw.split(",") if part.strip()]
    valid = {"codex", "claude"}
    invalid = [provider for provider in providers if provider not in valid]
    if invalid:
        raise ValueError(f"不支持的 provider: {invalid}")
    if not providers:
        raise ValueError("至少需要一个 provider")
    return providers


def main():
    parser = argparse.ArgumentParser(description="Script-F Codex/Claude 多提供商任务推进器")
    parser.add_argument("--interval", type=int, default=10, help="任务间隔（分钟），默认 10")
    parser.add_argument("--providers", type=str, default="codex,claude", help="提供商顺序，默认 codex,claude")
    parser.add_argument("--codex-model", type=str, default=None, help="可选：指定 codex 模型")
    parser.add_argument("--timeout", type=int, default=DEFAULT_TIMEOUT_MINUTES, help="单次执行超时（分钟）")
    parser.add_argument("--dry-run", action="store_true", help="只打印任务列表，不执行")
    parser.add_argument("--reset", action="store_true", help="重置任务状态")
    parser.add_argument("--status", action="store_true", help="只查看当前状态")
    parser.add_argument("--no-verify", action="store_true", help="跳过自动验证")
    parser.add_argument("--verify-only", type=str, help="只对指定任务 ID 执行验证")
    args = parser.parse_args()

    providers = parse_providers(args.providers)

    signal.signal(signal.SIGINT, signal_handler)
    signal.signal(signal.SIGTERM, signal_handler)

    if args.reset and STATE_FILE.exists():
        STATE_FILE.unlink()
        log("已重置 Codex runner 状态")

    state = load_state()
    ensure_state_shape(state, providers)

    if args.verify_only:
        verify_only(args.verify_only)
        return

    if args.status:
        print_status(state)
        for task in TASKS:
            task_state = state["tasks"][task["id"]]
            icon = {"pending": "○", "in_progress": "◐", "completed": "●", "failed": "✗"}[task_state["status"]]
            print(
                f"  {icon} [{task_state['status']:12s}] 阶段{task['stage']}: {task['name']} "
                f"(provider={task_state['last_provider'] or '-'})"
            )
        return

    if args.dry_run:
        log("=== Dry Run: 任务列表 ===")
        for task in TASKS:
            task_state = state["tasks"][task["id"]]
            print(f"  [{task_state['status']:12s}] 阶段{task['stage']}: {task['name']}")
        return

    log("=" * 50)
    log("Script-F 多提供商任务推进器 启动")
    log(f"Providers: {providers} | 间隔: {args.interval} 分钟 | 最大重试: {MAX_RETRIES} 轮")
    log("=" * 50)
    print_status(state)

    while running:
        if all_done(state):
            log("🎉 全部任务已完成！自动退出。")
            break

        should_continue = run_next_task(
            state,
            providers=providers,
            timeout_minutes=args.timeout,
            codex_model=args.codex_model,
            skip_verify=args.no_verify,
        )
        if not should_continue:
            break

        print_status(state)

        if not all_done(state) and running:
            log(f"等待 {args.interval} 分钟后执行下一个任务...")
            for _ in range(args.interval * 6):
                if not running:
                    break
                time.sleep(10)

    log("任务推进器已退出。")
    print_status(state)
    stop_dev_server()


if __name__ == "__main__":
    main()
