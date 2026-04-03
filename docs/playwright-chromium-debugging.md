# Playwright + Chromium 前端运行时调试法

这是一套非常适合 `demo-hub` 的前端调试方法。

它的核心价值不是“自动化测试”，而是：

- 让我们直接看到真实浏览器里的 DOM、console、canvas、尺寸和截图。
- 避免在“到底有没有挂载”“到底有没有报错”“canvas 是不是 0 高度”这种问题上靠猜。
- 特别适合排查 `canvas`、粒子系统、滚动舞台、动画容器、第三方前端库集成失败这类问题。

## 什么时候该用

下面这些情况，非常值得直接上 Playwright + Chromium：

- 页面没有报编译错误，但运行时效果不出现。
- DOM 看起来应该有内容，但肉眼看不到。
- `canvas`、WebGL、粒子、图表、视频这类“渲染型内容”失效。
- 某个 React 组件理论上应该挂载，但不确定它到底有没有出现在真实页面里。
- 需要同时拿到：
  - 浏览器 console
  - 页面异常
  - 真实 DOM 结构
  - 元素尺寸
  - 截图

## 这套方法的基本步骤

1. 启动本地开发服务器。
2. 用 Playwright 打开真实页面路由。
3. 采集 console 和 `pageerror`。
4. 在页面内读取关键节点：
   - 容器是否存在
   - `canvas` 是否生成
   - `clientWidth` / `clientHeight` 是否正常
   - 目标节点的 `innerHTML` 或 `outerHTML`
5. 截一张图，确认“有渲染但太淡”还是“根本没挂载”。

## 一次性安装方式

如果只是临时调试，不想把调试依赖写进项目声明，可以这样：

```bash
npm install playwright --no-save
npx playwright install chromium
```

这里有两个概念：

- `playwright` 是 npm 包。
- `chromium` 是 Playwright 下载到本机缓存里的浏览器二进制。

运行时通常这样用：

```js
const { chromium } = require('playwright')

const browser = await chromium.launch({ headless: true })
```

## 最小可复用模板

先启动 dev server：

```bash
npm run dev -- --host 127.0.0.1 --port 4173
```

然后用下面这个脚本直接检查某个页面：

```bash
node <<'EOF'
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
  const logs = [];

  page.on('console', (msg) => logs.push(`console:${msg.type()}:${msg.text()}`));
  page.on('pageerror', (err) => logs.push(`pageerror:${err.message}`));

  await page.goto('http://127.0.0.1:4173/your-route', { waitUntil: 'networkidle' });
  await page.waitForTimeout(2000);

  const info = await page.evaluate(() => {
    const target = document.querySelector('.your-target');
    const canvases = Array.from(document.querySelectorAll('canvas')).map((canvas) => ({
      width: canvas.width,
      height: canvas.height,
      clientWidth: canvas.clientWidth,
      clientHeight: canvas.clientHeight,
    }));

    return {
      href: location.href,
      target: target
        ? {
            width: target.clientWidth,
            height: target.clientHeight,
            outer: target.outerHTML.slice(0, 400),
          }
        : null,
      canvases,
      totalCanvases: document.querySelectorAll('canvas').length,
    };
  });

  console.log(JSON.stringify({ logs, info }, null, 2));

  await page.screenshot({
    path: '/absolute/path/to/debug-screenshot.png',
    fullPage: true,
  });

  await browser.close();
})();
EOF
```

## 这次调试里它帮我们发现了什么

这次 `e-2-tsParticles` 的问题，最开始表面现象是：

- 页面里“看不到任何粒子”
- 但代码看起来已经写了 `tsParticles`
- 构建也通过了

真正用 Playwright 抓现场之后，立刻能区分两种情况：

### 第一阶段：不是“画了但看不见”，而是“根本没挂载”

我们先抓到了这些信息：

- `.se2t__canvas-shell` 存在，尺寸正常。
- 页面里没有 `.se2t__particles`。
- 页面里也没有任何 `canvas`。

这说明问题不在“颜色太暗”或者“粒子太淡”，而在：

- React 包装层没有把目标宿主节点真正挂进页面。

这一步非常关键，因为它直接把排查范围从“粒子配置”缩小到了“挂载链路”。

### 第二阶段：改成 imperative API 后，确认 canvas 真的出现了

把 `@tsparticles/react` 包装层改成直接调用：

```ts
tsParticles.load({ element, options })
```

之后再抓一次现场，我们看到：

- `.se2t__particles` 出现了
- 里面有真实的 `<canvas>`
- 尺寸是正数，比如 `758 x 473`
- 截图里也能看到粒子点

这就证明问题已经从“没挂载”变成“已成功渲染”。

## 这套方法最适合的项目类型

它尤其适合下面这些项目：

- 单页交互 demo
- 强依赖第三方前端库的页面
- 粒子系统、滚动舞台、全屏叙事页面
- 视觉效果比业务逻辑更重要的项目
- 有很多“看起来代码没错，但页面就是不对”的情况

## 经验总结

- 不要一开始就怀疑颜色、透明度、层级，先确认节点是否真的挂载。
- 不要只看 React 代码，要看真实浏览器里的最终 DOM。
- 对 `canvas` 类问题，尺寸信息特别重要，`0 x 0` 和 `758 x 473` 是完全不同的两类问题。
- 截图非常有价值，因为“粒子太淡”和“完全空白”在控制台里不一定能区分。
- 当第三方 React 包装层不稳定时，直接退回底层 imperative API，常常是更稳的路。

## 推荐做法

以后只要遇到下面这类话：

- “页面里啥都没有”
- “我明明挂了组件”
- “canvas 还是空白”
- “为什么构建通过但页面不对”

优先考虑直接开这一套调试，而不是继续盲改样式或配置。
