# Script-E-2 & E-3 完整实现方案

> 本文档包含 e-2（Canvas 粒子科技风）和 e-3（极简几何 Motion 风）的全部文件代码。
> meta.ts 已创建完毕，以下仅需创建剩余文件。

---

## 共享说明

三个版本共享同一套核心机制（从 script-e 继承）：

- **fullpage.js** 整屏翻页（`licenseKey: 'gplv3-license'`）
- **Wheel 事件** 离散步进（400ms 节流）
- **CenteredContent** 弹簧居中
- **StepDots** 底部进度点 / **Indicator** 右侧导航
- **AnimatePresence** 入场退场
- 7 个场景页对应知识点 1 的 slide 1.1-1.7

---

# 一、Script-E-2：Canvas 粒子科技风

## 文件结构

```
script-e-2/
  meta.ts                     ✅ 已创建
  index.tsx                   ← 主组件
  script-e-2.css              ← 样式
  canvas/
    types.ts                  ← 接口定义
    Particle.ts               ← 粒子类
    ParticleCanvas.tsx         ← Canvas React 组件
    scenes/
      introScene.ts           ← 1.1 粒子聚成问号
      stoneScene.ts           ← 1.2 路径+人+石头
      perceptionScene.ts      ← 1.3 眼形+光线
      understandScene.ts      ← 1.4 神经网络
      learningScene.ts        ← 1.5 碰撞散射
      decisionScene.ts        ← 1.6 流场绕行
      cycleScene.ts           ← 1.7 四簇轨道
```

---

## canvas/types.ts

```typescript
import type { Particle } from './Particle'

export interface SceneController {
  /** 初始化粒子目标位置 */
  init(particles: Particle[], width: number, height: number): void
  /** 步骤变化时更新粒子目标 */
  setStep(step: number, particles: Particle[], width: number, height: number): void
  /** 每帧额外绘制（连线等），粒子本身由 ParticleCanvas 统一绘制 */
  drawExtra(ctx: CanvasRenderingContext2D, particles: Particle[]): void
  /** 粒子数量 */
  particleCount: number
}
```

---

## canvas/Particle.ts

```typescript
export class Particle {
  x: number
  y: number
  targetX: number
  targetY: number
  vx = 0
  vy = 0
  radius: number
  color: string
  alpha: number

  constructor(x: number, y: number, radius = 2.5, color = '#4fc3f7') {
    this.x = x
    this.y = y
    this.targetX = x
    this.targetY = y
    this.radius = radius
    this.color = color
    this.alpha = 1
  }

  setTarget(x: number, y: number) {
    this.targetX = x
    this.targetY = y
  }

  update() {
    const ease = 0.05
    const noise = 0.3
    this.vx = (this.targetX - this.x) * ease + (Math.random() - 0.5) * noise
    this.vy = (this.targetY - this.y) * ease + (Math.random() - 0.5) * noise
    this.x += this.vx
    this.y += this.vy
  }

  draw(ctx: CanvasRenderingContext2D) {
    ctx.beginPath()
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2)
    ctx.fillStyle = this.color
    ctx.globalAlpha = this.alpha
    ctx.fill()
    ctx.globalAlpha = 1
  }
}
```

---

## canvas/ParticleCanvas.tsx

```tsx
import { useRef, useEffect, useCallback } from 'react'
import { Particle } from './Particle'
import type { SceneController } from './types'

interface Props {
  step: number
  sceneFactory: () => SceneController
  active: boolean
}

export default function ParticleCanvas({ step, sceneFactory, active }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const ctrlRef = useRef<SceneController | null>(null)
  const particlesRef = useRef<Particle[]>([])
  const rafRef = useRef(0)

  const init = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const dpr = window.devicePixelRatio || 1
    const rect = canvas.getBoundingClientRect()
    canvas.width = rect.width * dpr
    canvas.height = rect.height * dpr

    const ctrl = sceneFactory()
    ctrlRef.current = ctrl

    // 创建粒子
    const particles: Particle[] = []
    for (let i = 0; i < ctrl.particleCount; i++) {
      particles.push(
        new Particle(
          Math.random() * rect.width,
          Math.random() * rect.height,
        )
      )
    }
    particlesRef.current = particles

    ctrl.init(particles, rect.width, rect.height)
    ctrl.setStep(step, particles, rect.width, rect.height)
  }, [sceneFactory, step])

  // 初始化
  useEffect(() => {
    init()

    const onResize = () => init()
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [init])

  // step 变化
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !ctrlRef.current) return
    const rect = canvas.getBoundingClientRect()
    ctrlRef.current.setStep(step, particlesRef.current, rect.width, rect.height)
  }, [step])

  // 动画循环
  useEffect(() => {
    if (!active) return

    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = window.devicePixelRatio || 1

    function loop() {
      const w = canvas!.width / dpr
      const h = canvas!.height / dpr

      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx!.clearRect(0, 0, w, h)

      const particles = particlesRef.current
      for (const p of particles) {
        p.update()
        p.draw(ctx!)
      }

      ctrlRef.current?.drawExtra(ctx!, particles)

      rafRef.current = requestAnimationFrame(loop)
    }

    rafRef.current = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(rafRef.current)
  }, [active])

  return (
    <canvas
      ref={canvasRef}
      className="se2__canvas"
    />
  )
}
```

---

## 场景控制器示例 — canvas/scenes/introScene.ts

```typescript
import { Particle } from '../Particle'
import type { SceneController } from '../types'

/** 生成 "?" 形状的目标点 */
function questionMarkPoints(cx: number, cy: number, count: number): [number, number][] {
  const points: [number, number][] = []
  // 弧线部分
  const arcCount = Math.floor(count * 0.7)
  for (let i = 0; i < arcCount; i++) {
    const t = (i / arcCount) * Math.PI * 1.5 - Math.PI * 0.5
    const r = 40
    points.push([cx + Math.cos(t) * r, cy - 30 + Math.sin(t) * r])
  }
  // 竖线部分
  const lineCount = Math.floor(count * 0.2)
  for (let i = 0; i < lineCount; i++) {
    points.push([cx, cy + 10 + (i / lineCount) * 20])
  }
  // 点
  const dotCount = count - arcCount - lineCount
  for (let i = 0; i < dotCount; i++) {
    const angle = (i / dotCount) * Math.PI * 2
    points.push([cx + Math.cos(angle) * 3, cy + 45 + Math.sin(angle) * 3])
  }
  return points
}

export function createIntroScene(): SceneController {
  return {
    particleCount: 200,

    init(particles, width, height) {
      // 随机分布
      for (const p of particles) {
        p.x = Math.random() * width
        p.y = Math.random() * height
        p.setTarget(p.x, p.y)
        p.color = '#4fc3f7'
        p.alpha = 0.6
      }
    },

    setStep(step, particles, width, height) {
      const cx = width / 2
      const cy = height / 2

      if (step <= 0) {
        // 随机散布
        for (const p of particles) {
          p.setTarget(Math.random() * width, Math.random() * height)
          p.alpha = 0.3
        }
      } else if (step === 1) {
        // 聚成 "?"
        const pts = questionMarkPoints(cx, cy, particles.length)
        particles.forEach((p, i) => {
          const [tx, ty] = pts[i % pts.length]
          p.setTarget(tx, ty)
          p.alpha = 0.9
          p.color = '#4fc3f7'
        })
      } else if (step === 2) {
        // 左半: 脑（椭圆），右半: 机器人（矩形）
        const half = Math.floor(particles.length / 2)
        for (let i = 0; i < half; i++) {
          const angle = (i / half) * Math.PI * 2
          const rx = 50, ry = 40
          particles[i].setTarget(cx - 80 + Math.cos(angle) * rx, cy + Math.sin(angle) * ry)
          particles[i].color = '#4fc3f7'
        }
        for (let i = half; i < particles.length; i++) {
          const j = i - half
          const cols = 8
          const row = Math.floor(j / cols)
          const col = j % cols
          particles[i].setTarget(cx + 40 + col * 10, cy - 40 + row * 10)
          particles[i].color = '#00e5ff'
        }
      } else {
        // 脉冲——轻微扩散
        for (const p of particles) {
          p.setTarget(
            p.targetX + (Math.random() - 0.5) * 8,
            p.targetY + (Math.random() - 0.5) * 8,
          )
        }
      }
    },

    drawExtra() {
      // 无额外绘制
    },
  }
}
```

---

## 其余6个场景控制器（要点）

### stoneScene.ts

- `particleCount: 250`
- step 0: 粒子排成水平线（path）
- step 1: 左侧~30个粒子聚成圆形团簇并向右移动（person）
- step 2: 中间~20个粒子聚成密集团簇（stone），person停止
- step 3: 保持

### perceptionScene.ts

- `particleCount: 250`
- step 0: 散布
- step 1: 粒子排成杏仁眼形（两条弧线+中心圆）
- step 2: 眼形右侧粒子形成5条射线流向石头位置
- step 3: 射线到达目标后，目标粒子变色（`#00e5ff`→`#69f0ae`）
- step 4: 下方三个小簇（eye/ear/hand图形）
- `drawExtra`: step>=2时用 `ctx.strokeStyle` 画射线辅助线

### understandScene.ts

- `particleCount: 200`
- step 0: 散布
- step 1: 粒子排成脑形椭圆
- step 2: 6个节点簇 + 每对之间用 `drawExtra` 画线（神经网络）
- step 3: 线逐条变色（`#4fc3f7`→`#ff6b6b`）
- step 4: 最后一个节点闪红
- `drawExtra`: 画节点间连线

### learningScene.ts

- `particleCount: 200`
- step 0: person + stone 两团簇
- step 1: person 簇向 stone 靠近
- step 2: 碰撞——所有粒子向四周随机爆散（targetX/Y 大幅随机偏移），颜色变 `#ff6b6b`
- step 3: 粒子重新聚回 person 形状，颜色恢复

### decisionScene.ts

- `particleCount: 250`
- step 0: path + stone + person
- step 1: ~40个引导粒子形成弧形虚线（detour path），颜色 `#69f0ae`
- step 2: person 簇沿弧线移动（逐帧更新 target 沿弧线点）
- step 3: person 通过石头，到达右侧
- step 4: 保持

### cycleScene.ts

- `particleCount: 300`
- step 0: 4个簇分居四方
- step 1: 顶部"感知"簇发光（alpha 提高，radius 微增）
- step 2: 右侧"理解"簇发光 + `drawExtra` 画从顶到右的粒子流
- step 3: 底部"学习"簇发光 + 流
- step 4: 左侧"决策"簇 + 全部流
- step 5: 流加速成连续光环（粒子在四点间循环移动）
- `drawExtra`: 画簇间流线

---

## index.tsx 结构

```tsx
import { useEffect, useRef, useState, useCallback, useLayoutEffect } from 'react'
import fullpage from 'fullpage.js'
import 'fullpage.js/dist/fullpage.css'
import { motion, AnimatePresence, useSpring, useMotionValue } from 'motion/react'
import ParticleCanvas from './canvas/ParticleCanvas'
import { createIntroScene } from './canvas/scenes/introScene'
import { createStoneScene } from './canvas/scenes/stoneScene'
// ... import 其余 scene factories
import './script-e-2.css'

// 7个场景工厂数组
const sceneFactories = [
  createIntroScene,
  createStoneScene,
  createPerceptionScene,
  createUnderstandScene,
  createLearningScene,
  createDecisionScene,
  createCycleScene,
]

interface PageData {
  bg: string
  elements: React.ReactNode[]  // 仅文字覆盖层
}

// 每页的文字元素（Canvas 处理视觉，文字叠加在上层）
const pages: PageData[] = [
  {
    bg: '#0a0e1a',
    elements: [
      <h2 className="se2__title" key="t0">什么是智能？</h2>,
      <div className="se2__spacer" key="sp0a" />,  // canvas: 聚成 "?"
      <div className="se2__spacer" key="sp0b" />,  // canvas: 脑+机器人
      <p className="se2__desc" key="d0">让我用一个你每天都会遇到的情况来解释</p>,
    ],
  },
  {
    bg: '#0d1117',
    elements: [
      <div className="se2__spacer" key="sp1a" />,  // canvas: 路径
      <div className="se2__spacer" key="sp1b" />,  // canvas: 人行走
      <div className="se2__spacer" key="sp1c" />,  // canvas: 石头
      <p className="se2__desc" key="d1">这个简单的动作，包含了智能的秘密</p>,
    ],
  },
  {
    bg: '#0a1628',
    elements: [
      <h2 className="se2__title" key="t2">感知 <span className="se2__en">Perception</span></h2>,
      <div className="se2__spacer" key="sp2a" />,
      <div className="se2__spacer" key="sp2b" />,
      <div className="se2__spacer" key="sp2c" />,
      <div className="se2__definition" key="def2">感知 = 接收外界信息</div>,
    ],
  },
  // ... 类似结构覆盖 1.4-1.7
]

// 在 render 中：每个 section 内部放两层
// 层1: <ParticleCanvas step={steps[pageIdx]} sceneFactory={sceneFactories[pageIdx]} active={pageIdx === activeSection} />
// 层2: <CenteredContent> + <AnimatePresence> 文字元素
// 其余逻辑（fullpage init, wheel handler, Indicator, StepDots）与 e-1 完全一致
```

---

## script-e-2.css 要点

```css
.se2 { width: 100%; height: 100vh; overflow: hidden; }
.se2 .section { position: relative; }

.se2__canvas {
  position: absolute;
  top: 0; left: 0;
  width: 100%; height: 100%;
  z-index: 0;
}

.se2__content {
  position: absolute;
  left: 50%; transform: translateX(-50%);
  z-index: 1;  /* 在 canvas 上层 */
  display: flex; flex-direction: column;
  align-items: center; gap: 2rem;
  max-width: 800px; width: 100%;
  padding: 0 24px; box-sizing: border-box;
  text-align: center;
}

.se2__title {
  margin: 0;
  font-family: var(--serif);
  font-size: clamp(2rem, 5vw, 3.5rem);
  font-weight: 700;
  color: #e8eaed;
  text-shadow: 0 0 30px rgba(79, 195, 247, 0.3);
}

.se2__en { font-size: 0.5em; opacity: 0.5; font-weight: 400; }

.se2__desc {
  margin: 0; max-width: 560px;
  font-size: 1.1rem; line-height: 1.8;
  color: rgba(232, 234, 237, 0.7);
}

.se2__definition {
  max-width: 480px; width: 100%;
  padding: 1.2rem 1.6rem;
  border-radius: 12px;
  background: rgba(79, 195, 247, 0.08);
  border: 1px solid rgba(79, 195, 247, 0.2);
  font-size: 1.05rem; font-weight: 600;
  color: #e8eaed;
}

.se2__spacer { height: 0; width: 0; }

/* StepDots / Indicator 样式与 e-1 类似，改用浅色 */
.se2__step-dot { background: rgba(232, 234, 237, 0.15); /* ... */ }
.se2__step-dot--done { background: #4fc3f7; }
.se2__indicator-dot { background: rgba(232, 234, 237, 0.18); }
.se2__indicator-dot--active { background: #4fc3f7; }
.se2__indicator-label { color: rgba(232, 234, 237, 0.5); }
```

粒子配色：
- 主色 `#4fc3f7`（电蓝）
- 辅色 `#00e5ff`（青）
- 危险 `#ff6b6b`（珊瑚红）
- 成功 `#69f0ae`（绿）

---

---

# 二、Script-E-3：极简几何 Motion 风

## 文件结构

```
script-e-3/
  meta.ts                     ✅ 已创建
  index.tsx                   ← 主组件
  script-e-3.css              ← 样式
  components/
    PersonCircle.tsx           ← 圆=人
    StoneRect.tsx              ← 矩形=石头
    EyeRings.tsx               ← 同心环扩散
    BrainShape.tsx             ← CSS 脑形
    BumpReplay.tsx             ← 碰撞回弹动画
    CurvedPath.tsx             ← SVG弧线+跟随
    CycleNode.tsx              ← 单个循环节点+连线
```

---

## components/PersonCircle.tsx

```tsx
import { motion } from 'motion/react'

interface Props {
  x?: number
  y?: number
  size?: number
  color?: string
}

export default function PersonCircle({
  x = 0, y = 0, size = 60, color = '#7c3aed',
}: Props) {
  return (
    <motion.div
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1, x, y }}
      transition={{ type: 'spring', stiffness: 200, damping: 18 }}
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        background: color,
        position: 'absolute',
      }}
    />
  )
}
```

---

## components/StoneRect.tsx

```tsx
import { motion } from 'motion/react'

interface Props {
  x?: number
  y?: number
  size?: number
}

export default function StoneRect({ x = 0, y = 0, size = 40 }: Props) {
  return (
    <motion.div
      initial={{ y: y - 80, opacity: 0 }}
      animate={{ y, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 300, damping: 15 }}
      style={{
        width: size,
        height: size,
        borderRadius: 8,
        background: '#9ca3af',
        position: 'absolute',
        left: x,
      }}
    />
  )
}
```

---

## components/EyeRings.tsx

```tsx
import { motion } from 'motion/react'

export default function EyeRings({ showRings = false }: { showRings?: boolean }) {
  return (
    <div style={{ position: 'relative', width: 120, height: 120 }}>
      {/* Outer eye shape */}
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', stiffness: 200, damping: 16 }}
        style={{
          width: 120, height: 60,
          borderRadius: '50%',
          border: '3px solid #2563eb',
          position: 'absolute',
          top: 30,
        }}
      />
      {/* Iris */}
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ delay: 0.3, type: 'spring' }}
        style={{
          width: 30, height: 30,
          borderRadius: '50%',
          background: '#2563eb',
          position: 'absolute',
          top: 45, left: 45,
        }}
      />

      {/* Pulse rings */}
      {showRings && [0, 1, 2].map(i => (
        <motion.div
          key={i}
          initial={{ scale: 0.5, opacity: 0.6 }}
          animate={{ scale: 3, opacity: 0 }}
          transition={{
            repeat: Infinity,
            duration: 2,
            delay: i * 0.6,
            ease: 'easeOut',
          }}
          style={{
            width: 30, height: 30,
            borderRadius: '50%',
            border: '2px solid #2563eb',
            position: 'absolute',
            top: 45, left: 45,
          }}
        />
      ))}
    </div>
  )
}
```

---

## components/BrainShape.tsx

```tsx
import { motion } from 'motion/react'

export default function BrainShape({ showThinking = false }: { showThinking?: boolean }) {
  return (
    <div style={{ position: 'relative', width: 160, height: 120 }}>
      {/* Left hemisphere */}
      <motion.div
        initial={{ scale: 0, x: -20 }}
        animate={{ scale: 1, x: 0 }}
        transition={{ type: 'spring', stiffness: 180, damping: 16 }}
        style={{
          width: 70, height: 90,
          borderRadius: '50% 20% 20% 50%',
          background: 'rgba(234, 88, 12, 0.12)',
          border: '2px solid #ea580c',
          position: 'absolute',
          left: 15, top: 15,
        }}
      />
      {/* Right hemisphere */}
      <motion.div
        initial={{ scale: 0, x: 20 }}
        animate={{ scale: 1, x: 0 }}
        transition={{ type: 'spring', stiffness: 180, damping: 16, delay: 0.15 }}
        style={{
          width: 70, height: 90,
          borderRadius: '20% 50% 50% 20%',
          background: 'rgba(234, 88, 12, 0.12)',
          border: '2px solid #ea580c',
          position: 'absolute',
          right: 15, top: 15,
        }}
      />

      {/* Floating question/exclamation marks */}
      {showThinking && ['?', '?', '!'].map((char, i) => (
        <motion.span
          key={i}
          initial={{ y: 20, opacity: 0, scale: 0 }}
          animate={{
            y: [0, -10, 0],
            opacity: 1,
            scale: 1,
          }}
          transition={{
            delay: i * 0.3,
            y: { repeat: Infinity, duration: 1.5, delay: i * 0.3 },
          }}
          style={{
            position: 'absolute',
            top: -5 + i * 5,
            left: 30 + i * 40,
            fontSize: '1.5rem',
            fontWeight: 700,
            color: '#ea580c',
          }}
        >
          {char}
        </motion.span>
      ))}
    </div>
  )
}
```

---

## components/BumpReplay.tsx

```tsx
import { motion, useAnimate } from 'motion/react'
import { useEffect } from 'react'

export default function BumpReplay() {
  const [scope, animate] = useAnimate()

  useEffect(() => {
    async function play() {
      // Person approaches
      await animate('#bump-person', { x: 80 }, { duration: 0.8, ease: 'easeIn' })
      // Bump — both shake
      await animate('#bump-person', { x: 65, rotate: -10 }, { duration: 0.15 })
      await animate('#bump-stone', { rotate: [0, 5, -5, 0] }, { duration: 0.3 })
      // Bounce back
      await animate('#bump-person', { x: 20, rotate: 0 }, { type: 'spring', stiffness: 200, damping: 12 })
    }
    play()
  }, [animate])

  return (
    <div
      ref={scope}
      style={{
        position: 'relative',
        width: 280,
        height: 80,
      }}
    >
      {/* Road line */}
      <div style={{
        position: 'absolute',
        bottom: 10,
        left: 0, right: 0,
        height: 2,
        background: '#d1d5db',
      }} />

      {/* Person */}
      <motion.div
        id="bump-person"
        style={{
          position: 'absolute',
          bottom: 14,
          left: 20,
          width: 40, height: 40,
          borderRadius: '50%',
          background: '#059669',
        }}
      />

      {/* Stone */}
      <motion.div
        id="bump-stone"
        style={{
          position: 'absolute',
          bottom: 14,
          left: 160,
          width: 30, height: 30,
          borderRadius: 6,
          background: '#9ca3af',
        }}
      />
    </div>
  )
}
```

---

## components/CurvedPath.tsx

```tsx
import { motion } from 'motion/react'

interface Props {
  showPath?: boolean
  showFollower?: boolean
}

export default function CurvedPath({ showPath = false, showFollower = false }: Props) {
  return (
    <div style={{ position: 'relative', width: 300, height: 160 }}>
      {/* Road */}
      <div style={{
        position: 'absolute', bottom: 20,
        left: 0, right: 0, height: 2, background: '#d1d5db',
      }} />

      {/* Stone */}
      <div style={{
        position: 'absolute', bottom: 24,
        left: 140, width: 30, height: 30,
        borderRadius: 6, background: '#9ca3af',
      }} />

      {/* Person start */}
      <div style={{
        position: 'absolute', bottom: 24,
        left: 30, width: 36, height: 36,
        borderRadius: '50%', background: '#0891b2',
      }} />

      {/* Curved detour path */}
      {showPath && (
        <svg
          viewBox="0 0 300 160"
          style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }}
          fill="none"
        >
          <motion.path
            d="M 48 126 Q 80 40 155 35 Q 230 40 260 126"
            stroke="#0891b2"
            strokeWidth="2.5"
            strokeDasharray="6 4"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1, ease: 'easeInOut' }}
          />
        </svg>
      )}

      {/* Following circle */}
      {showFollower && (
        <motion.div
          initial={{ offsetDistance: '0%', opacity: 1 }}
          animate={{ offsetDistance: '100%' }}
          transition={{ duration: 2, ease: 'easeInOut' }}
          style={{
            position: 'absolute',
            width: 36, height: 36,
            borderRadius: '50%',
            background: '#0891b2',
            offsetPath: 'path("M 48 126 Q 80 40 155 35 Q 230 40 260 126")',
            top: 0, left: 0,
          }}
        />
      )}
    </div>
  )
}
```

---

## components/CycleNode.tsx

```tsx
import { motion } from 'motion/react'

interface Props {
  label: string
  x: number
  y: number
  color: string
  /** 如果提供，画一条从 (fromX,fromY) 到 (x,y) 的 SVG 连线 */
  fromX?: number
  fromY?: number
}

export default function CycleNode({ label, x, y, color, fromX, fromY }: Props) {
  return (
    <>
      {/* 连线 */}
      {fromX !== undefined && fromY !== undefined && (
        <svg
          style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
          viewBox="0 0 320 240"
          fill="none"
        >
          <motion.line
            x1={fromX} y1={fromY} x2={x} y2={y}
            stroke={color}
            strokeWidth="2"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.5 }}
          />
          {/* 箭头 */}
          <motion.circle
            cx={x} cy={y} r="4"
            fill={color}
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.4 }}
          />
        </svg>
      )}

      {/* 节点圆 */}
      <motion.div
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 220, damping: 16 }}
        style={{
          position: 'absolute',
          left: x - 32,
          top: y - 32,
          width: 64,
          height: 64,
          borderRadius: '50%',
          background: `${color}18`,
          border: `2.5px solid ${color}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '0.9rem',
          fontWeight: 700,
          color: '#111827',
        }}
      >
        {label}
      </motion.div>
    </>
  )
}
```

---

## index.tsx 页面结构

```tsx
// 7个 fullpage section，每页 4-6 个步骤

const pages: PageData[] = [
  // 1.1 引入 — bg: #ffffff
  {
    bg: '#ffffff',
    elements: [
      // 1. 大标题 "什么是智能？"
      // 2. 巨大半透明 "?" (font-size: 10rem, opacity 0.06, scale 动画)
      // 3. "你可能觉得这个词很熟悉"
      // 4. "但「智能」到底是什么意思呢？"
      // 5. "让我用一个你每天都会遇到的情况来解释"
    ],
  },
  // 1.2 石头 — bg: #fafafa
  {
    bg: '#fafafa',
    elements: [
      // 1. 横线（道路）— motion.div width: 0→80%
      // 2. <PersonCircle /> 出现在左端
      // 3. <StoneRect /> 从上方落入
      // 4. PersonCircle 微微后退
      // 5. 文字描述
    ],
  },
  // 1.3 感知 — bg: #f8f9ff, accent: #2563eb
  {
    bg: '#f8f9ff',
    elements: [
      // 1. "感知" + "Perception"
      // 2. <EyeRings />
      // 3. <EyeRings showRings />
      // 4. 三个感官图标
      // 5. 定义卡片
    ],
  },
  // 1.4 理解 — bg: #fff8f0, accent: #ea580c
  // 1.5 学习 — bg: #f0fff4, accent: #059669
  // 1.6 决策 — bg: #f8f0ff, accent: #0891b2
  // 1.7 循环 — bg: #ffffff
  // ...与 e-1 结构一致，只是用几何组件替代 SVG
]

// accent 颜色映射:
// 1.1 → #7c3aed (紫)
// 1.2 → #d97706 (琥珀)
// 1.3 → #2563eb (蓝)
// 1.4 → #ea580c (橙)
// 1.5 → #059669 (绿)
// 1.6 → #0891b2 (青)
// 1.7 → 渐变/多色
```

---

## script-e-3.css 要点

```css
.se3 { width: 100%; height: 100vh; overflow: hidden; }
.se3 .section { position: relative; }

.se3__content {
  position: absolute;
  left: 50%; transform: translateX(-50%);
  display: flex; flex-direction: column;
  align-items: center; gap: 2.5rem;
  max-width: 800px; width: 100%;
  padding: 0 24px; box-sizing: border-box;
  text-align: center;
}

.se3__title {
  margin: 0;
  font-size: clamp(2.5rem, 6vw, 5rem);
  font-weight: 800;
  letter-spacing: -0.04em;
  color: #111827;
}

.se3__subtitle {
  margin: -1.5rem 0 0;
  font-size: 0.9rem;
  font-weight: 400;
  color: rgba(0, 0, 0, 0.35);
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.se3__desc {
  margin: 0; max-width: 560px;
  font-size: 1.15rem; line-height: 1.8;
  color: rgba(17, 24, 39, 0.65);
}

/* 定义卡片 — 左边彩色竖条 */
.se3__definition {
  max-width: 480px; width: 100%;
  padding: 1rem 1.4rem;
  border-radius: 8px;
  background: rgba(0, 0, 0, 0.02);
  border-left: 4px solid currentColor;
  text-align: left;
  font-size: 1.05rem;
  font-weight: 600;
  color: #111827;
}

/* 场景容器 — 用于放置绝对定位的几何图形 */
.se3__scene {
  position: relative;
  width: 300px;
  height: 160px;
}

.se3__question {
  font-size: 10rem;
  font-weight: 800;
  color: rgba(0, 0, 0, 0.04);
  line-height: 1;
  user-select: none;
}

/* StepDots & Indicator 样式与 e-1 结构一致，改用深色系 */
.se3__step-dot { background: rgba(17, 24, 39, 0.12); }
.se3__step-dot--done { background: #111827; }
.se3__indicator-dot { background: rgba(17, 24, 39, 0.15); }
.se3__indicator-dot--active { background: #111827; }
```

---

## 实施说明

1. **e-2（Canvas 粒子）** 复杂度最高，建议最后做。核心在于粒子系统 + 7个场景控制器。
2. **e-3（极简几何）** 复杂度适中，纯 Framer Motion，不需要 Canvas。
3. 两个版本的 fullpage + wheel + CenteredContent + StepDots + Indicator 代码与 e-1 完全相同，只需改 CSS 前缀。
4. meta.ts 已创建，实施时只需创建 index.tsx + css + 组件文件。
5. 目录结构已创建好：`script-e-2/canvas/scenes/` 和 `script-e-3/components/`。
