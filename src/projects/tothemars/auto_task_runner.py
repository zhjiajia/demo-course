#!/usr/bin/env python3
"""
Script-F 自动化任务推进器
通过 claude CLI 定期推进 script-f 的实现任务。
失败自动重试，全部完成后自动退出。

用法：
  python auto_task_runner.py              # 默认每 10 分钟
  python auto_task_runner.py --interval 5 # 每 5 分钟
  python auto_task_runner.py --dry-run    # 只打印任务，不执行
  python auto_task_runner.py --resume     # 从上次中断处继续
"""

from __future__ import annotations

import json
import subprocess
import time
import sys
import argparse
import signal
from pathlib import Path
from datetime import datetime

# ──────────────────────────────────────────────
#  配置
# ──────────────────────────────────────────────

TASKS_STATE_FILE = Path(__file__).parent / "task_state.json"
PROJECT_DIR = Path(__file__).parent  # tothemars/
REPO_ROOT = PROJECT_DIR.parent.parent.parent  # demo-hub/
SCREENSHOTS_DIR = Path(__file__).parent / "screenshots"
MAX_RETRIES = 3
RETRY_BACKOFF = [30, 60, 120]  # 重试间隔（秒）
DEV_SERVER_PORT = 4173
DEV_SERVER_HOST = "127.0.0.1"

# ──────────────────────────────────────────────
#  任务定义
# ──────────────────────────────────────────────

TASKS = [
    # ── 阶段 1：f-1 核心骨架 ──
    {
        "id": "s1_scaffold",
        "stage": 1,
        "name": "创建 script-f-1 目录与 fullpage 框架",
        "verify_route": "/tothemars/script-f-1",
        "verify_selectors": [".section", ".sf1"],
        "prompt": (
            "在 src/projects/tothemars/ 下创建 script-f-1 目录。"
            "参考 test1/index.tsx 和 script-e-1/ 的结构，创建：\n"
            "1. script-f-1/index.tsx - fullpage.js 主组件，包含 KP 导航圆点（右上角 7 个圆点，KP1~KP7）\n"
            "2. script-f-1/meta.ts - 元数据文件\n"
            "3. script-f-1/script-f-1.css - 样式文件，暖色大地色系\n"
            "先搭框架，sections 用占位内容。导航圆点要能点击跳转、高亮当前 KP。"
            "参考 test1 的步进机制（wheel 事件逐步显示内容）。"
            "暖色 SVG 绘本风格，延续 e-1 的视觉风格。"
        ),
    },
    {
        "id": "s1_kp1_story",
        "stage": 1,
        "name": "实现 KP1 故事页（8页）",
        "prompt": (
            "在 script-f-1/index.tsx 中实现 KP1（什么是智能）的 8 个故事页面。"
            "参考 res/01新剧本.md 中 KP1 的内容：\n"
            "页1: 蓝核首次通电，黑屏→微光→'系统自检中...'\n"
            "页2: 自检结果，面板显示4个模块全部离线\n"
            "页3: 引入石头类比 + 感知，用 SVG 动画\n"
            "页4: 理解，ThoughtBubble 动画\n"
            "页5: 学习，FlashbackTrip 碎片亮起\n"
            "页6: 决策，DetourArrow 碎片亮起\n"
            "页7: 智能循环总结，CycleDiagram 四节点逐步构建\n"
            "每页用 motion/react 做入场动画，步进显示内容。"
            "暖色 SVG 绘本风（衬线体，居中大字，淡入+弹簧位移过渡）。"
        ),
    },
    {
        "id": "s1_kp1_game",
        "stage": 1,
        "name": "实现 KP1 游戏页 + 结果页",
        "prompt": (
            "在 script-f-1 中实现 KP1 的游戏页和结果页。\n"
            "游戏页：6条蓝核旧日志卡片拖拽到 感知/理解/学习/决策 四个模块槽位。"
            "参考 test1/index.tsx 中的 DragGame 组件，但扩充为 6 张卡片。"
            "卡片数据参考 01新剧本.md。风格为暖色卡片拖拽。\n"
            "游戏页滚动锁定机制：未完成时 return false 阻止翻页。\n"
            "结果页：蓝核智能模块从'离线'→'初始化中'，蓝核说出第一句完整的话。"
            "用 motion/react 动画。"
        ),
    },
    {
        "id": "s1_register",
        "stage": 1,
        "name": "注册 script-f-1 到项目路由",
        "verify_route": "/tothemars/script-f-1",
        "verify_selectors": [".section", "#fullpage", "[class*='sf1']"],
        "prompt": (
            "将 script-f-1 注册到项目系统中，使其可以通过路由访问：\n"
            "1. 检查 src/projects/registry.ts 和 tothemars/meta.ts，按已有模式注册 script-f-1\n"
            "2. 确保 script-f-1 在页面上可以正常导航和显示\n"
            "3. 运行 npm run build 验证编译通过（如果失败则修复错误）"
        ),
    },

    # ── 阶段 2：f-1 全量内容 ──
    {
        "id": "s2_kp2",
        "stage": 2,
        "name": "实现 KP2 — 什么是AI",
        "prompt": (
            "在 script-f-1 中添加 KP2（什么是AI）的全部页面。参考 01新剧本.md：\n"
            "页1: 蓝核问'我...是什么？我算是有智能的吗？'\n"
            "页2: 讲解 AI = 人造的智能，举例刷脸/语音助手/推荐/自动驾驶\n"
            "页3: AI vs 人类思考方式对比\n"
            "游戏页: 三选一投票，蓝核根据选择做出反应\n"
            "结果页: 蓝核确认身份'原来...我是AI'\n"
            "保持暖色绘本风格，每页有步进动画。"
        ),
    },
    {
        "id": "s2_kp3",
        "stage": 2,
        "name": "实现 KP3 — AI vs 自动化",
        "prompt": (
            "在 script-f-1 中添加 KP3（AI vs 自动化）的全部页面。参考 01新剧本.md：\n"
            "页1: 实验室废墟场景，散落大量设备\n"
            "页2: 讲解'自动≠智能'，红绿灯对比\n"
            "页3: 规则驱动 vs 数据驱动\n"
            "游戏页: 点选场景中的设备，区分AI/非AI，找对一个蓝核面板多亮一个节点\n"
            "结果页: 蓝核外围设备接入，面板多亮几个节点\n"
            "保持暖色绘本风格。"
        ),
    },
    {
        "id": "s2_kp4",
        "stage": 2,
        "name": "实现 KP4 — 感知（占位游戏）",
        "prompt": (
            "在 script-f-1 中添加 KP4（感知）的全部页面。参考 01新剧本.md：\n"
            "页1: 蓝核还是'瞎的'，感知模块需要修复\n"
            "页2: AI看到的不是画面，而是数字和坐标\n"
            "页3: 视觉/听觉/动作感知分类\n"
            "游戏页: 先用占位组件（显示'摄像头感知游戏 - 待实现'），游戏完成按钮\n"
            "结果页: 蓝核'我...看到你了。但你在我眼里，是一组坐标点。'"
        ),
    },
    {
        "id": "s2_kp5",
        "stage": 2,
        "name": "实现 KP5 — 模式识别（占位游戏）",
        "prompt": (
            "在 script-f-1 中添加 KP5（模式识别）的全部页面。参考 01新剧本.md：\n"
            "页1: 蓝核能看到但认不出任何东西\n"
            "页2: 讲模式识别——从样本中学特征\n"
            "页3: 类比：学认字\n"
            "游戏页: 先用占位组件（显示'Quick Draw 游戏 - 待实现'），游戏完成按钮\n"
            "结果页: '我好像...越来越能认出东西了！'"
        ),
    },
    {
        "id": "s2_kp6",
        "stage": 2,
        "name": "实现 KP6 — 分类（占位游戏）",
        "prompt": (
            "在 script-f-1 中添加 KP6（分类）的全部页面。参考 01新剧本.md：\n"
            "页1: 火星基地废料处理中心堆满物资\n"
            "页2: 讲分类流程：收集数据→训练→规律→自动分类\n"
            "页3: 置信度概念\n"
            "游戏页: 先用占位组件（显示'废料分类训练师 - 待实现'），游戏完成按钮\n"
            "结果页: 蓝核基础分类能力启用"
        ),
    },
    {
        "id": "s2_kp7",
        "stage": 2,
        "name": "实现 KP7 — 从数据学习（无游戏）",
        "prompt": (
            "在 script-f-1 中添加 KP7（从数据学习）的全部页面。参考 01新剧本.md：\n"
            "页1: 蓝核'为什么我还是这么笨？'\n"
            "页2: 数据是AI的教材，传统程序 vs AI 对比\n"
            "页3: 数据要'多'且'好'\n"
            "页4: 蓝核'我明白了...我需要更多的数据...但至少，我已经醒了。' + Lesson 2 预告\n"
            "KP7 没有游戏页，纯叙事。这是 Lesson 1 的收尾。"
        ),
    },

    # ── 阶段 3：f-2 和 f-3 ──
    {
        "id": "s3_f2",
        "stage": 3,
        "name": "创建 script-f-2（科技系统风）",
        "prompt": (
            "基于 script-f-1 的内容结构，创建 script-f-2 目录，替换为科技系统风：\n"
            "- 深蓝/青色，终端界面感\n"
            "- Canvas/CSS 粒子+光效插画\n"
            "- 蓝核呈现为系统面板/终端界面\n"
            "- 等宽体，左对齐，终端风排版\n"
            "- 扫描线/故障效果过渡动画\n"
            "- 游戏改为连线配对（接线修复）风格\n"
            "复用 f-1 的叙事内容和页面结构，只替换视觉风格和交互方式。"
            "注册到路由系统。"
        ),
    },
    {
        "id": "s3_f3",
        "stage": 3,
        "name": "创建 script-f-3（极简动画风）",
        "prompt": (
            "基于 script-f-1 的内容结构，创建 script-f-3 目录，替换为极简动画风：\n"
            "- 白底，大留白，单色点缀\n"
            "- 几何形状 + spring物理插画\n"
            "- 蓝核呈现为抽象圆点，呼吸动画\n"
            "- 无衬线，极大字号排版\n"
            "- 极简淡入淡出过渡动画\n"
            "- 游戏改为逐条点选判断风格\n"
            "复用 f-1 的叙事内容和页面结构，只替换视觉风格和交互方式。"
            "注册到路由系统。"
        ),
    },

    # ── 阶段 4：高级游戏 ──
    {
        "id": "s4_kp4_mediapipe",
        "stage": 4,
        "name": "KP4 高级游戏：MediaPipe 摄像头骨骼检测",
        "prompt": (
            "替换 script-f-1 中 KP4 的占位游戏为真实的 MediaPipe 摄像头骨骼检测游戏：\n"
            "1. 打开摄像头，用 MediaPipe Pose 显示骨骼关键点\n"
            "2. 学生看到自己的骨骼关键点叠加在视频上\n"
            "3. 蓝核实时反应：'我...看到你了。你在我眼里，是一组坐标点。'\n"
            "4. 做一些互动：比如让学生挥手，蓝核识别到动作\n"
            "需要安装 @mediapipe/pose 或类似库。注意处理摄像头权限和错误。"
        ),
    },
    {
        "id": "s4_kp5_quickdraw",
        "stage": 4,
        "name": "KP5 高级游戏：Quick Draw 画画猜猜",
        "prompt": (
            "替换 script-f-1 中 KP5 的占位游戏为 Quick Draw 画画猜猜：\n"
            "1. Canvas 画板，学生画简单图形\n"
            "2. 蓝核尝试猜画的是什么\n"
            "3. 前几轮蓝核猜得离谱，后面越来越准（模拟学习过程）\n"
            "4. 可以用简单的图像分类模型（TensorFlow.js）或预设的匹配逻辑\n"
            "5. 蓝核反应：'我好像...越来越能认出东西了！'"
        ),
    },
    {
        "id": "s4_kp6_sorting",
        "stage": 4,
        "name": "KP6 高级游戏：废料分类训练师",
        "prompt": (
            "替换 script-f-1 中 KP6 的占位游戏为废料分类训练师：\n"
            "1. 火星废料场景，物品从传送带上出现\n"
            "2. 学生将物品拖入'可回收'或'危险废料'类别\n"
            "3. 这不是学生在分类，而是学生在'训练蓝核'——每次正确分类，蓝核的准确率提升\n"
            "4. 显示蓝核的置信度变化\n"
            "5. 训练足够多后，蓝核能自动分类新物品"
        ),
    },
]

# ──────────────────────────────────────────────
#  状态管理
# ──────────────────────────────────────────────


def load_state() -> dict:
    if TASKS_STATE_FILE.exists():
        return json.loads(TASKS_STATE_FILE.read_text(encoding="utf-8"))
    return {
        "tasks": {t["id"]: {"status": "pending", "attempts": 0, "last_error": None} for t in TASKS},
        "started_at": datetime.now().isoformat(),
        "last_run": None,
    }


def save_state(state: dict):
    state["last_run"] = datetime.now().isoformat()
    TASKS_STATE_FILE.write_text(json.dumps(state, ensure_ascii=False, indent=2), encoding="utf-8")


def get_next_task(state: dict) -> dict | None:
    for task in TASKS:
        ts = state["tasks"][task["id"]]
        if ts["status"] != "completed":
            return task
    return None


def all_done(state: dict) -> bool:
    return all(ts["status"] == "completed" for ts in state["tasks"].values())


# ──────────────────────────────────────────────
#  Claude CLI 调用
# ──────────────────────────────────────────────


def run_claude(prompt: str, timeout_minutes: int = 30) -> tuple[bool, str]:
    """调用 claude CLI，返回 (成功与否, 输出内容)"""
    full_prompt = (
        f"你正在 {PROJECT_DIR} 目录下开发 script-f 系列页面。\n"
        f"项目使用 React + TypeScript + fullpage.js + motion/react。\n"
        f"参考文件：res/01新剧本.md（剧本）、res/script-f设计建议.md（设计文档）、test1/（技术验证）。\n\n"
        f"当前任务：\n{prompt}\n\n"
        f"要求：\n"
        f"- 直接创建/修改文件来完成任务\n"
        f"- 确保代码可编译（TypeScript 无错误）\n"
        f"- 完成后简要说明做了什么\n"
        f"- 如果遇到写入失败，请重试\n"
    )

    cmd = [
        "claude",
        "--print",      # 非交互模式，输出结果后退出
        "--allowedTools", "Bash", "Edit", "Write", "Read", "Glob", "Grep", "Agent",
        "-p", full_prompt,
    ]

    try:
        log(f"  执行 claude CLI（超时 {timeout_minutes} 分钟）...")
        result = subprocess.run(
            cmd,
            cwd=str(PROJECT_DIR),
            capture_output=True,
            text=True,
            timeout=timeout_minutes * 60,
        )

        output = result.stdout + result.stderr

        if result.returncode == 0:
            return True, output
        else:
            return False, f"退出码 {result.returncode}: {output[-2000:]}"

    except subprocess.TimeoutExpired:
        return False, "执行超时"
    except FileNotFoundError:
        return False, "找不到 claude 命令，请确认已安装并在 PATH 中"
    except Exception as e:
        return False, f"异常: {type(e).__name__}: {e}"


# ──────────────────────────────────────────────
#  日志
# ──────────────────────────────────────────────

LOG_FILE = Path(__file__).parent / "task_runner.log"


def log(msg: str):
    ts = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    line = f"[{ts}] {msg}"
    print(line)
    with open(LOG_FILE, "a", encoding="utf-8") as f:
        f.write(line + "\n")


# ──────────────────────────────────────────────
#  Playwright 浏览器验证
# ──────────────────────────────────────────────

dev_server_proc = None


def ensure_dev_server() -> bool:
    """确保 dev server 正在运行，返回是否成功"""
    global dev_server_proc

    # 先检查是否已经有服务在监听
    import socket
    sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    try:
        sock.settimeout(2)
        sock.connect((DEV_SERVER_HOST, DEV_SERVER_PORT))
        sock.close()
        return True
    except (ConnectionRefusedError, socket.timeout, OSError):
        pass

    # 启动 dev server
    log("  启动 dev server...")
    try:
        dev_server_proc = subprocess.Popen(
            ["npm", "run", "dev", "--", "--host", DEV_SERVER_HOST, "--port", str(DEV_SERVER_PORT)],
            cwd=str(REPO_ROOT),
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
        )
        # 等待服务就绪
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
    except Exception as e:
        log(f"  Dev server 启动失败: {e}")
        return False


def stop_dev_server():
    """停止 dev server"""
    global dev_server_proc
    if dev_server_proc:
        dev_server_proc.terminate()
        try:
            dev_server_proc.wait(timeout=5)
        except subprocess.TimeoutExpired:
            dev_server_proc.kill()
        dev_server_proc = None
        log("  Dev server 已停止")


def verify_with_playwright(task: dict) -> dict | None:
    """
    用 Playwright 验证任务结果。
    返回验证报告 dict，如果不需要验证则返回 None。
    """
    route = task.get("verify_route")
    if not route:
        return None

    selectors = task.get("verify_selectors", [])

    if not ensure_dev_server():
        log("  跳过浏览器验证（dev server 不可用）")
        return None

    SCREENSHOTS_DIR.mkdir(exist_ok=True)
    screenshot_path = SCREENSHOTS_DIR / f"{task['id']}_{datetime.now().strftime('%H%M%S')}.png"

    # 生成 Node.js 验证脚本
    selectors_js = json.dumps(selectors)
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
    const canvases = await page.$$eval('canvas', els => els.map(c => ({{
      width: c.clientWidth, height: c.clientHeight
    }})));

    await page.screenshot({{ path: '{screenshot_path}', fullPage: false }});

    const report = {{
      url: page.url(),
      title: await page.title(),
      sectionCount,
      canvases,
      selectors: found,
      consoleErrors: errors,
      consoleLogs: logs.slice(-20),
      screenshot: '{screenshot_path}',
    }};

    console.log(JSON.stringify(report));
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
        output = result.stdout.strip()
        if output:
            report = json.loads(output)
            return report
        else:
            log(f"  Playwright 无输出。stderr: {result.stderr[:300]}")
            return {"error": result.stderr[:500]}
    except subprocess.TimeoutExpired:
        return {"error": "Playwright 验证超时"}
    except json.JSONDecodeError:
        return {"error": f"JSON 解析失败: {result.stdout[:300]}"}
    except FileNotFoundError:
        log("  node 不在 PATH 中，跳过浏览器验证")
        return None
    except Exception as e:
        return {"error": str(e)}


def log_verification_report(report: dict, task: dict):
    """打印验证报告摘要"""
    if not report:
        return

    if "error" in report:
        log(f"  浏览器验证失败: {report['error']}")
        return

    log(f"  浏览器验证结果:")
    log(f"    URL: {report.get('url', '?')}")
    log(f"    Sections: {report.get('sectionCount', 0)}")

    for sel, info in report.get("selectors", {}).items():
        if info.get("exists"):
            log(f"    {sel}: {info['width']}x{info['height']}")
        else:
            log(f"    {sel}: 未找到 ⚠")

    errors = report.get("consoleErrors", [])
    if errors:
        log(f"    Console 错误 ({len(errors)}):")
        for err in errors[:5]:
            log(f"      {err[:150]}")

    screenshot = report.get("screenshot", "")
    if screenshot:
        log(f"    截图: {screenshot}")


# ──────────────────────────────────────────────
#  主循环
# ──────────────────────────────────────────────

running = True


def signal_handler(sig, frame):
    global running
    log("收到中断信号，等待当前任务完成后退出...")
    running = False


def run_next_task(state: dict, skip_verify: bool = False) -> bool:
    """执行下一个待办任务，返回是否应继续运行"""
    task = get_next_task(state)
    if task is None:
        log("所有任务已完成！")
        return False

    task_state = state["tasks"][task["id"]]
    task_state["status"] = "in_progress"
    save_state(state)

    log(f"━━━ 阶段 {task['stage']} | {task['name']} ━━━")

    for attempt in range(MAX_RETRIES):
        task_state["attempts"] += 1

        if attempt > 0:
            wait = RETRY_BACKOFF[min(attempt - 1, len(RETRY_BACKOFF) - 1)]
            log(f"  第 {attempt + 1}/{MAX_RETRIES} 次重试，等待 {wait} 秒...")
            time.sleep(wait)

        success, output = run_claude(task["prompt"])

        if success:
            task_state["status"] = "completed"
            task_state["last_error"] = None
            save_state(state)
            log(f"  ✓ 完成: {task['name']}")

            # 输出摘要（取最后 500 字符）
            summary = output.strip()[-500:] if output.strip() else "(无输出)"
            log(f"  摘要: {summary[:200]}...")

            # Playwright 浏览器验证
            if not skip_verify:
                report = verify_with_playwright(task)
                if report:
                    log_verification_report(report, task)
                    # 如果有严重问题（console 错误或关键选择器不存在），尝试自动修复
                    errors = report.get("consoleErrors", [])
                    missing = [s for s, v in report.get("selectors", {}).items() if not v.get("exists")]
                    if errors or missing:
                        log(f"  浏览器验证发现问题，调用 claude 自动修复...")
                        fix_prompt = (
                            f"刚完成的任务 '{task['name']}' 浏览器验证发现问题：\n"
                        )
                        if errors:
                            fix_prompt += f"Console 错误: {json.dumps(errors[:5], ensure_ascii=False)}\n"
                        if missing:
                            fix_prompt += f"未找到的 DOM 选择器: {missing}\n"
                        if report.get("screenshot"):
                            fix_prompt += f"截图已保存到: {report['screenshot']}\n"
                        fix_prompt += "\n请检查相关文件并修复这些问题。"
                        fix_ok, fix_output = run_claude(fix_prompt)
                        if fix_ok:
                            log("  ✓ 自动修复已执行")
                        else:
                            log(f"  ✗ 自动修复失败: {fix_output[:200]}")

            return True
        else:
            task_state["last_error"] = output[:500]
            save_state(state)
            log(f"  ✗ 失败 (第 {attempt + 1} 次): {output[:200]}")

    # 所有重试都失败
    task_state["status"] = "failed"
    save_state(state)
    log(f"  ✗✗ 任务失败（已重试 {MAX_RETRIES} 次）: {task['name']}")
    log(f"  跳过此任务，继续下一个...")
    return True


def print_status(state: dict):
    """打印当前任务状态摘要"""
    counts = {"pending": 0, "in_progress": 0, "completed": 0, "failed": 0}
    for ts in state["tasks"].values():
        counts[ts["status"]] = counts.get(ts["status"], 0) + 1
    total = len(state["tasks"])
    log(
        f"任务状态: {counts['completed']}/{total} 完成, "
        f"{counts['failed']} 失败, "
        f"{counts['pending']} 待办"
    )


def main():
    parser = argparse.ArgumentParser(description="Script-F 自动化任务推进器")
    parser.add_argument("--interval", type=int, default=10, help="任务间隔（分钟），默认 10")
    parser.add_argument("--dry-run", action="store_true", help="只打印任务列表，不执行")
    parser.add_argument("--resume", action="store_true", help="从上次中断处继续")
    parser.add_argument("--reset", action="store_true", help="重置所有任务状态")
    parser.add_argument("--status", action="store_true", help="只查看当前状态")
    parser.add_argument("--no-verify", action="store_true", help="跳过 Playwright 浏览器验证")
    parser.add_argument("--verify-only", type=str, help="只对指定任务 ID 执行浏览器验证")
    args = parser.parse_args()

    signal.signal(signal.SIGINT, signal_handler)
    signal.signal(signal.SIGTERM, signal_handler)

    # 加载或初始化状态
    if args.reset and TASKS_STATE_FILE.exists():
        TASKS_STATE_FILE.unlink()
        log("已重置任务状态")

    state = load_state()

    # 确保新增的任务也被追踪
    for task in TASKS:
        if task["id"] not in state["tasks"]:
            state["tasks"][task["id"]] = {"status": "pending", "attempts": 0, "last_error": None}
    save_state(state)

    # --status: 只显示状态
    if args.status:
        print_status(state)
        for task in TASKS:
            ts = state["tasks"][task["id"]]
            icon = {"pending": "○", "in_progress": "◐", "completed": "●", "failed": "✗"}[ts["status"]]
            print(f"  {icon} [{ts['status']:12s}] 阶段{task['stage']}: {task['name']}")
        return

    # --dry-run: 只打印任务
    if args.dry_run:
        log("=== Dry Run: 任务列表 ===")
        for task in TASKS:
            ts = state["tasks"][task["id"]]
            print(f"  [{ts['status']:12s}] 阶段{task['stage']}: {task['name']}")
        return

    # --verify-only: 只验证指定任务
    if args.verify_only:
        task = next((t for t in TASKS if t["id"] == args.verify_only), None)
        if not task:
            print(f"未找到任务 ID: {args.verify_only}")
            print(f"可用 ID: {', '.join(t['id'] for t in TASKS)}")
            return
        if not task.get("verify_route"):
            print(f"任务 {task['id']} 没有配置浏览器验证路由")
            return
        report = verify_with_playwright(task)
        if report:
            log_verification_report(report, task)
            print(json.dumps(report, ensure_ascii=False, indent=2))
        stop_dev_server()
        return

    log("=" * 50)
    log("Script-F 自动化任务推进器 启动")
    log(f"间隔: {args.interval} 分钟 | 最大重试: {MAX_RETRIES} 次")
    log("=" * 50)
    print_status(state)

    while running:
        if all_done(state):
            log("🎉 全部任务已完成！自动退出。")
            break

        task_continues = run_next_task(state, skip_verify=args.no_verify)
        if not task_continues:
            break

        print_status(state)

        if not all_done(state) and running:
            log(f"等待 {args.interval} 分钟后执行下一个任务...")
            # 分段等待，以便响应中断信号
            for _ in range(args.interval * 6):
                if not running:
                    break
                time.sleep(10)

    log("任务推进器已退出。")
    print_status(state)
    stop_dev_server()


if __name__ == "__main__":
    main()
