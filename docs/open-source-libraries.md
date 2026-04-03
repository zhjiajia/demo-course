# 沉浸式前端开源库调研

本页基于 2026-04-02 查阅的官方文档与官方仓库整理，目标不是列出一切选项，而是为 `demo-hub` 选出最适合“滚动叙事 + 舞台表达”的第一梯队。

## 先给结论

当前仓库最适合的起步组合是：

- `Lenis`：负责滚动质感、滚动节奏和统一滚动控制。
- `Motion`：负责分幕进场、滚动联动、渐变过渡和元素状态切换。

只有当我们确认需要“精确编排的时间线”时，再补 `Theatre.js`。

只有当我们确认需要“真正的空间舞台”时，再补 `React Three Fiber`。

如果想引入设计师可直接交付的轻量动效，再补 `dotLottie`。

## 选择标准

- 必须是明确可用的开源项目，优先看官方仓库与官方文档。
- 必须适合 React 项目，而不是只在原生 JS 场景里舒服。
- 必须服务“主线叙事”，而不是为了炫技把页面变成插件堆叠。
- 必须允许 demo 自己掌控风格，而不是反过来绑架 demo 的结构。

## 候选一：Lenis

适合做什么：

- 统一滚动速度、惯性和滚动手感。
- 让分幕切换、吸附段落、固定监视器这类结构更稳定。
- 作为后续 `Motion` 或 `React Three Fiber` 的滚动输入层。

为什么适合这个仓库：

- 官方仓库直接提供 `lenis` 与 `lenis/react` 包，接入 React 比较自然。
- 文档明确强调它是为“原生滚动”服务的滚动库，这一点比强接管页面布局的老式方案更适合我们现在的结构。

要注意的地方：

- `Lenis` 更像滚动底盘，不负责内容编排。
- 如果叙事结构本身还没立住，单独引入它不会自动让页面更生动。

官方链接：

- [官网](https://lenis.darkroom.engineering/)
- [GitHub](https://github.com/darkroomengineering/lenis)

## 候选二：Motion

适合做什么：

- 首屏标题、卡片、分幕的渐入渐出。
- `useScroll` 驱动的进度条、透明度、位移、缩放。
- `whileInView` 驱动的分段出现与焦点切换。

为什么适合这个仓库：

- 官方文档直接覆盖了 scroll animation、scroll-linked animation 和 in-view animation，这正好对应我们现在的舞台监视器与分幕结构。
- 它对 React 的心智负担小，适合先把 `frist-demo/demo-1` 从“原生滚动版”升级成“更有导演感”的版本。

要注意的地方：

- `Motion` 很适合 2D 叙事页面，但它不是时间线导演台。
- 如果后面要做“镜头、物件、音轨、关键帧”这类精确编排，单靠它会开始吃力。

官方链接：

- [官方文档](https://motion.dev/docs/react-scroll-animations)
- [GitHub](https://github.com/motiondivision/motion)

## 候选三：Theatre.js

适合做什么：

- 把复杂舞台动作拆成可编排的 sequence。
- 让“这一幕什么时候亮起、什么时候退场、多个元素如何联动”变成明确时间线。
- 当我们需要更像导演台而不是单纯滚动联动时，它会很有价值。

为什么适合这个仓库：

- 这个项目的核心隐喻本来就是“导演调度演员”，而 `Theatre.js` 天然适合把调度变成可编辑对象与序列。
- 官方文档已经覆盖 sequence、sheet 和 object 的编排模型，很符合“剧场”叙事。

要注意的地方：

- 它的工作流更重，不建议在第一轮就引入。
- 官方仓库展示的是带许可证区分的多包结构，接入前要先确认我们实际会使用到哪些包。

官方链接：

- [官方文档](https://www.theatrejs.com/docs/latest)
- [GitHub](https://github.com/theatre-js/theatre)

## 候选四：React Three Fiber

适合做什么：

- 让整个页面真的拥有“舞台空间”，而不是只有平面滚动。
- 做镜头推拉、空间层次、灯光、粒子、漂浮物件等效果。
- 与 DOM 内容并存，形成“观众看字幕，舞台在背后演”的结构。

为什么适合这个仓库：

- 官方文档把它定义为 Three.js 的 React renderer，生态成熟，适合我们之后做独立沉浸 demo。
- 如果未来某个项目真的要把“剧院”做成空间化表达，它会比纯 CSS 动效更有上限。

要注意的地方：

- 官方文档也明确提醒，需要同时熟悉 React 和 Three.js。
- 对当前 `frist-demo/demo-1` 来说，它不是第一步，而是第二阶段甚至第三阶段。

官方链接：

- [官方文档](https://r3f.docs.pmnd.rs/getting-started/introduction)
- [GitHub](https://github.com/pmndrs/react-three-fiber)

## 候选五：r3f-scroll-rig

适合做什么：

- 把 DOM 滚动和 R3F 场景同步起来。
- 做“文字在前景叙事，3D 场景随滚动改变镜头或状态”的混合舞台。

为什么适合这个仓库：

- 如果后面我们走到 `Lenis + Motion + R3F`，这个库会成为衔接层。

要注意的地方：

- 这是建立在 `React Three Fiber` 之上的进阶工具。
- 对当前 `frist-demo/demo-1` 来说，它太早了，不建议第一轮就上。

官方链接：

- [GitHub](https://github.com/14islands/r3f-scroll-rig)

## 候选六：dotLottie

适合做什么：

- 引入设计师直接交付的循环动效、提示动画、氛围动画。
- 在不引入完整 WebGL 场景的前提下，提高舞台的“活性”。

为什么适合这个仓库：

- 如果某一幕需要一个“会呼吸的视觉符号”而不是完整 3D 场景，`dotLottie` 的成本更低。
- 官方生态同时提供播放器和 React 包，适合作为局部增强层。

要注意的地方：

- 它更适合承载“已设计好的动画资产”，不适合承担复杂交互逻辑。
- 它应该是配角，而不是主叙事引擎。

官方链接：

- [官方文档](https://developers.lottiefiles.com/docs/dotlottie-player/dotlottie-web/)
- [GitHub](https://github.com/LottieFiles/dotlottie-web)

## 推荐引入顺序

1. `Motion`
2. `Lenis`
3. `dotLottie`
4. `Theatre.js`
5. `React Three Fiber`
6. `r3f-scroll-rig`

这样排的原因很简单：

- `Motion` 最快把当前页面从“静态区块”升级为“分幕表演”。
- `Lenis` 负责把滚动体验打磨成更像舞台推进，而不是浏览长文。
- `dotLottie` 可以低成本补气氛。
- `Theatre.js` 和 `React Three Fiber` 都更强，但也更重，应该在叙事站稳后再上。

## 对 `demo-hub` 的建议

第一阶段：

- 在 `frist-demo/demo-1` 里先引入 `Motion`，把首屏、监视器、分幕卡片的进退场做出来。
- 保持当前 CSS 舞台结构不变，只增强节奏与焦点。

第二阶段：

- 引入 `Lenis`，把滚动手感与滚动驱动统一起来。
- 把监视器状态、分幕激活和滚动进度交给更稳定的滚动底盘。

第三阶段：

- 如果我们发现“滚动联动”已经不够表达导演感，再评估 `Theatre.js`。
- 如果我们想让舞台真正空间化，再评估 `React Three Fiber` 与 `r3f-scroll-rig`。

## 这轮调研用到的官方来源

- [Lenis 官网](https://lenis.darkroom.engineering/)
- [Lenis GitHub](https://github.com/darkroomengineering/lenis)
- [Motion React Scroll Animations](https://motion.dev/docs/react-scroll-animations)
- [Motion GitHub](https://github.com/motiondivision/motion)
- [Theatre.js 文档](https://www.theatrejs.com/docs/latest)
- [Theatre.js GitHub](https://github.com/theatre-js/theatre)
- [React Three Fiber 文档](https://r3f.docs.pmnd.rs/getting-started/introduction)
- [React Three Fiber GitHub](https://github.com/pmndrs/react-three-fiber)
- [r3f-scroll-rig GitHub](https://github.com/14islands/r3f-scroll-rig)
- [dotLottie Web 文档](https://developers.lottiefiles.com/docs/dotlottie-player/dotlottie-web/)
- [dotLottie Web GitHub](https://github.com/LottieFiles/dotlottie-web)
