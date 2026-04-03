# 说明
- [`docs/README.md`](./docs/README.md)：项目指导总览
- 下面只是基础工程指引

# Demo Hub

`demo-hub` 是一个基于 React + Vite 的统一宿主，用来承载多个彼此独立的 demo、排练厅与子路由演出。

这个项目想解决的事情很简单：

- 只维护一套开发服务、一套依赖图和一套基础工程能力。
- 让每个顶层排练厅拥有自己的路由，例如 `/frist-demo`、`/room2-技术可行性尝试`。
- 允许一个排练厅继续容纳子 demo，例如 `/frist-demo/demo-1`。
- 让每个 demo 尽可能保持自包含，应该完整接管自己的舞台。
- 只在后续demo高度成熟时才打算独立拆分为单独项目。


## 技术栈

- React 19
- Vite 8
- TypeScript
- React Router 7

## 目录约定

所有 demo 都放在 `src/projects` 下，顶层排练厅也可以继续容纳自己的子 demo：

```text
src/projects/
  frist-demo/
    meta.ts
    index.tsx
    demo-1/
      meta.ts
      index.tsx
  room2-技术可行性尝试/
    meta.ts
    index.tsx
    script-a/
      meta.ts
      index.tsx
```

顶层文件夹通常包含：

- `meta.ts`：首页卡片与顶层路由的元信息
- `index.tsx`：顶层路由自己的入口组件

如果一个排练厅下面还有子 demo，那么每个子目录也会各自拥有：

- `meta.ts`：子路由自己的标题、摘要、状态和标签
- `index.tsx`：子路由自己的入口组件

所有路由默认都直接上台，不再区分“默认模式”和“沉浸模式”。

全局唯一保留的外部入口，是左上角的圆形舞台图标。它负责承载路由切换和必要的外部信息，并且只在 hover 或点击后展开。

路由默认由文件夹名生成，因此：

- `src/projects/frist-demo` 会映射为 `/frist-demo`
- `src/projects/frist-demo/demo-1` 会映射为 `/frist-demo/demo-1`
- `src/projects/room2-技术可行性尝试/script-a` 会映射为 `/room2-技术可行性尝试/script-a`

## 新增一个顶层 demo

创建 `src/projects/<slug>/meta.ts`：

```tsx
import type { DemoMeta } from '../types'

export const meta: DemoMeta = {
  title: '新的排练厅',
  description: '展示在首页卡片上的简短介绍。',
  summary: '展示在详情页或顶层路由中的完整摘要。',
  status: 'draft',
  tags: ['实验', '草稿'],
}
```

创建 `src/projects/<slug>/index.tsx`：

```tsx
export default function NewDemo() {
  return <div>这里放你的 demo 内容。</div>
}
```

不需要手动注册路由。宿主会自动发现新的顶层文件夹。

## 新增一个子 demo

如果你想让某个排练厅继续容纳 `demo-2`、`demo-3` 这样的演员版本，再创建：

```tsx
// src/projects/<hall>/<demo-slug>/meta.ts
import type { DemoMeta } from '../../types'

export const meta: DemoMeta = {
  title: 'Demo 2',
  description: '排练厅中的另一个演员版本。',
  summary: '这个版本会挂在对应排练厅之下。',
  status: 'draft',
  tags: ['variant'],
}
```

```tsx
// src/projects/<hall>/<demo-slug>/index.tsx
export default function ChildDemo() {
  return <div>这里放子 demo 的内容。</div>
}
```

这样它就会出现在类似 `/frist-demo/demo-2` 的路由上。

## 约束原则

- 把每个 demo 文件夹当作独立作品来维护。
- 不要从一个 demo 直接导入另一个 demo。
- 如果某些能力真的稳定复用，再有意识地抽到很薄的共享层。
- 只有当一个 demo 已经证明了自己的生产价值，再考虑把它拆成独立仓库。
