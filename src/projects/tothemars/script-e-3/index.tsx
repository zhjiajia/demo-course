import { useEffect, useRef, useState, useCallback, useLayoutEffect } from 'react'
import fullpage from 'fullpage.js'
import 'fullpage.js/dist/fullpage.css'
import { motion, AnimatePresence, useSpring, useMotionValue } from 'motion/react'
import PersonCircle from './components/PersonCircle'
import StoneRect from './components/StoneRect'
import EyeRings from './components/EyeRings'
import BrainShape from './components/BrainShape'
import BumpReplay from './components/BumpReplay'
import CurvedPath from './components/CurvedPath'
// CycleNode is now inline in CycleLoopScene
import './script-e-3.css'

type PageElement = React.ReactNode | ((step: number) => React.ReactNode)

interface PageData {
  bg: string
  elements: PageElement[]
}

const pages: PageData[] = [
  {
    bg: 'linear-gradient(160deg, #f6fbff 0%, #edf9f7 58%, #fef8ed 100%)',
    elements: [
      <h2 className="se3__title" key="s0-t">什么是智能？</h2>,
      <div className="se3__question-wrap" key="s0-q">
        <motion.div
          className="se3__question-core"
          animate={{ scale: [1, 1.08, 1] }}
          transition={{ repeat: Infinity, duration: 2.8, ease: 'easeInOut' }}
        >
          ?
        </motion.div>
      </div>,
      <p className="se3__desc" key="s0-d1">
        不用复杂定义，只看一个生活片段：走路时遇到石头。
      </p>,
      <p className="se3__desc se3__desc--strong" key="s0-d2">
        这个动作里，藏着智能的完整流程。
      </p>,
    ],
  },
  {
    bg: 'linear-gradient(180deg, #f8fffe 0%, #eefcf8 100%)',
    elements: [
      <h2 className="se3__title se3__title--small" key="s1-t">你在路上发现一块石头</h2>,
      <div className="se3__mini-stage" key="s1-a">
        <PersonCircle x={34} y={54} size={54} color="#0f766e" />
      </div>,
      <div className="se3__mini-stage" key="s1-b">
        <PersonCircle x={34} y={54} size={54} color="#0f766e" />
        <StoneRect x={188} y={72} size={36} />
      </div>,
      <CurvedPath key="s1-c" showPath />,
      <p className="se3__definition" key="s1-def">
        从"看到障碍"开始，智能就被触发了。
      </p>,
    ],
  },
  {
    bg: 'linear-gradient(180deg, #f0f9ff 0%, #f7fdff 100%)',
    elements: [
      <div key="s2-h">
        <h2 className="se3__title se3__title--small">第一步：感知</h2>
        <p className="se3__subtitle">Perception</p>
      </div>,
      <EyeRings key="s2-eye1" />,
      <EyeRings key="s2-eye2" showRings />,
      <div className="se3__chips" key="s2-chips">
        <span>看到形状</span>
        <span>判断距离</span>
        <span>注意变化</span>
      </div>,
      <p className="se3__definition" key="s2-def">感知 = 接收外界信息</p>,
    ],
  },
  {
    bg: 'linear-gradient(180deg, #fff7ed 0%, #fffaf3 100%)',
    elements: [
      <div key="s3-h">
        <h2 className="se3__title se3__title--small">第二步：理解</h2>
        <p className="se3__subtitle">Understanding</p>
      </div>,
      <BrainShape key="s3-brain1" />,
      <BrainShape key="s3-brain2" showThinking />,
      <div className="se3__logic-row" key="s3-logic">
        <div className="se3__logic-card">它会挡路</div>
        <div className="se3__logic-card">直走可能绊倒</div>
      </div>,
      <p className="se3__definition" key="s3-def">理解 = 分析和判断信息</p>,
    ],
  },
  {
    bg: 'linear-gradient(160deg, #f0fdf8 0%, #f5fbff 100%)',
    elements: [
      <div key="s4-h">
        <h2 className="se3__title se3__title--small">第三步：学习</h2>
        <p className="se3__subtitle">Learning</p>
      </div>,
      <BumpReplay key="s4-bump" />,
      <div className="se3__memory" key="s4-memory">
        <div className="se3__memory-block se3__memory-block--old">过去：被绊过</div>
        <div className="se3__memory-arrow">→</div>
        <div className="se3__memory-block se3__memory-block--new">现在：提前绕开</div>
      </div>,
      <p className="se3__definition" key="s4-def">学习 = 从经验中优化行为</p>,
    ],
  },
  {
    bg: 'linear-gradient(180deg, #f7fcff 0%, #eef8ff 100%)',
    elements: [
      <div key="s5-h">
        <h2 className="se3__title se3__title--small">第四步：决策</h2>
        <p className="se3__subtitle">Decision</p>
      </div>,
      <CurvedPath key="s5-path1" showPath />,
      <CurvedPath key="s5-path2" showPath showFollower />,
      <div className="se3__decision-row" key="s5-dc">
        <div className="se3__decision se3__decision--muted">直行</div>
        <div className="se3__decision se3__decision--active">绕行</div>
      </div>,
      <p className="se3__definition" key="s5-def">决策 = 选择当前最合适的行动</p>,
    ],
  },
  {
    bg: 'linear-gradient(160deg, #f7fff9 0%, #ecf7ff 100%)',
    elements: [
      <h2 className="se3__title" key="s6-t">智能 = 循环</h2>,
      ((step: number) => {
        const nodeCount = Math.min(step, 4)
        return <CycleLoopScene key="s6-cycle" visibleNodes={nodeCount} showFlow={nodeCount >= 4} />
      }),
      null,
      null,
      null,
      <p className="se3__summary se3__summary--card" key="s6-sum">
        感知、理解、学习、决策不断循环——只要系统能持续从环境中获取信息并做出适应性选择，它就具备了智能。
      </p>,
    ],
  },
]

const sectionLabels = ['引入', '发现石头', '感知', '理解', '学习', '决策', '智能循环']

function Indicator({ active }: { active: number }) {
  return (
    <div className="se3__indicator">
      {sectionLabels.map((label, i) => (
        <div
          key={label}
          className={`se3__indicator-dot${i === active ? ' se3__indicator-dot--active' : ''}`}
        >
          <span className="se3__indicator-label">{label}</span>
        </div>
      ))}
    </div>
  )
}

function StepDots({ total, current }: { total: number; current: number }) {
  return (
    <div className="se3__steps">
      {Array.from({ length: total }, (_, i) => (
        <div
          key={i}
          className={`se3__step-dot${i < current ? ' se3__step-dot--done' : ''}${i === current ? ' se3__step-dot--next' : ''}`}
        />
      ))}
    </div>
  )
}

function CenteredContent({
  stepCount,
  children,
}: {
  stepCount: number
  children: React.ReactNode
}) {
  const innerRef = useRef<HTMLDivElement>(null)
  const offsetY = useMotionValue(0)
  const smoothY = useSpring(offsetY, { stiffness: 300, damping: 30 })

  useLayoutEffect(() => {
    const el = innerRef.current
    if (!el) return

    requestAnimationFrame(() => {
      const contentH = el.scrollHeight
      const viewportH = window.innerHeight
      offsetY.set((viewportH - contentH) / 2)
    })
  }, [stepCount, offsetY])

  return (
    <motion.div className="se3__content" style={{ top: smoothY }} ref={innerRef}>
      {children}
    </motion.div>
  )
}

const cycleNodes = [
  { label: '感知', sub: '接收信息', color: '#0284c7', angle: -90 },
  { label: '理解', sub: '分析判断', color: '#ea580c', angle: 0 },
  { label: '学习', sub: '积累经验', color: '#16a34a', angle: 90 },
  { label: '决策', sub: '选择行动', color: '#0f766e', angle: 180 },
] as const

function CycleLoopScene({ visibleNodes = 0, showFlow = false }: { visibleNodes?: number; showFlow?: boolean }) {
  const cx = 160, cy = 130, r = 90

  const nodes = cycleNodes.map((n, i) => {
    const rad = (n.angle * Math.PI) / 180
    return { ...n, x: cx + Math.cos(rad) * r, y: cy + Math.sin(rad) * r, idx: i }
  })

  // Build arc segments between consecutive visible nodes
  const arcs: string[] = []
  for (let i = 0; i < Math.min(visibleNodes, 4); i++) {
    const from = nodes[i]
    const to = nodes[(i + 1) % 4]
    const mx = cx + Math.cos(((from.angle + to.angle) / 2) * Math.PI / 180) * (r + 18)
    const my = cy + Math.sin(((from.angle + to.angle) / 2) * Math.PI / 180) * (r + 18)
    arcs.push(`M ${from.x} ${from.y} Q ${mx} ${my} ${to.x} ${to.y}`)
  }

  return (
    <div className="se3__cycle-stage">
      <svg className="se3__cycle-svg" viewBox="0 0 320 260" fill="none">
        {/* Background orbit circle */}
        <circle cx={cx} cy={cy} r={r} stroke="rgba(14,165,233,0.1)" strokeWidth="1.5" fill="none" />

        {/* Arc connections */}
        {arcs.map((d, i) => (
          <motion.path
            key={`arc-${i}`}
            d={d}
            stroke={nodes[i].color}
            strokeWidth="2"
            strokeLinecap="round"
            fill="none"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 0.5 }}
            transition={{ duration: 0.6, delay: 0.1 }}
          />
        ))}

        {/* Flow dash animation on full orbit */}
        {showFlow && (
          <motion.circle
            cx={cx} cy={cy} r={r}
            stroke="rgba(14,165,233,0.7)"
            strokeWidth="2.5"
            strokeDasharray="8 12"
            strokeLinecap="round"
            fill="none"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, strokeDashoffset: [0, -60] }}
            transition={{
              opacity: { duration: 0.3 },
              strokeDashoffset: { repeat: Infinity, duration: 2.4, ease: 'linear' },
            }}
          />
        )}

        {/* Arrow heads at node positions */}
        {nodes.slice(0, visibleNodes).map((n, i) => {
          if (i === 0) return null
          const fromNode = nodes[i - 1]
          const dx = n.x - fromNode.x
          const dy = n.y - fromNode.y
          const len = Math.sqrt(dx * dx + dy * dy)
          const ux = dx / len
          const uy = dy / len
          const ax = n.x - ux * 22
          const ay = n.y - uy * 22
          const px = -uy * 4
          const py = ux * 4
          return (
            <motion.polygon
              key={`arrow-${i}`}
              points={`${n.x - ux * 14},${n.y - uy * 14} ${ax + px},${ay + py} ${ax - px},${ay - py}`}
              fill={n.color}
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.6 }}
              transition={{ delay: 0.5 }}
            />
          )
        })}
      </svg>

      {/* Center label */}
      <motion.div
        className="se3__cycle-center"
        animate={showFlow ? {
          scale: [1, 1.06, 1],
          boxShadow: [
            '0 8px 24px rgba(14,165,233,0.12)',
            '0 12px 32px rgba(14,165,233,0.22)',
            '0 8px 24px rgba(14,165,233,0.12)',
          ],
        } : {}}
        transition={{ repeat: Infinity, duration: 2.6, ease: 'easeInOut' }}
      >
        智能
      </motion.div>

      {/* Nodes */}
      {nodes.map((n, i) => (
        i < visibleNodes && (
          <motion.div
            key={n.label}
            className="se3__cycle-node"
            style={{
              left: `${(n.x / 320) * 100}%`,
              top: `${(n.y / 260) * 100}%`,
              borderColor: n.color,
              background: `${n.color}14`,
            }}
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 240, damping: 18, delay: i * 0.08 }}
          >
            <strong style={{ color: n.color }}>{n.label}</strong>
            <span>{n.sub}</span>
          </motion.div>
        )
      ))}
    </div>
  )
}

export default function ScriptE3() {
  const [activeSection, setActiveSection] = useState(0)
  const [steps, setSteps] = useState<number[]>(() => pages.map(() => 0))
  const fpRef = useRef<fullpage | null>(null)
  const throttleRef = useRef(false)

  const currentStep = steps[activeSection]
  const totalElements = pages[activeSection].elements.length

  const onAfterLoad = useCallback((_origin: unknown, destination: { index: number }) => {
    setActiveSection(destination.index)
  }, [])

  useEffect(() => {
    fpRef.current = new fullpage('#se3-fullpage', {
      licenseKey: 'gplv3-license',
      autoScrolling: true,
      scrollOverflow: false,
      scrollingSpeed: 700,
      afterLoad: onAfterLoad,
      onLeave: (origin: { index: number }, _destination: { index: number }, direction: string) => {
        const sectionIndex = origin.index
        const total = pages[sectionIndex].elements.length

        if (direction === 'down') {
          let currentStepVal = 0
          setSteps((prev) => {
            currentStepVal = prev[sectionIndex]
            return prev
          })
          if (currentStepVal < total) return false
        }

        if (direction === 'up') {
          setSteps((prev) => {
            const next = [...prev]
            next[sectionIndex] = 0
            return next
          })
        }

        return true
      },
    })

    return () => {
      fpRef.current?.destroy('all')
      fpRef.current = null
    }
  }, [onAfterLoad])

  useEffect(() => {
    function onWheel(e: WheelEvent) {
      if (throttleRef.current) return

      const sectionIdx = activeSection
      const total = pages[sectionIdx].elements.length

      setSteps((prev) => {
        const cur = prev[sectionIdx]

        if (e.deltaY > 0 && cur < total) {
          throttleRef.current = true
          setTimeout(() => { throttleRef.current = false }, 400)
          const next = [...prev]
          next[sectionIdx] = cur + 1
          return next
        }

        if (e.deltaY < 0 && cur > 0) {
          throttleRef.current = true
          setTimeout(() => { throttleRef.current = false }, 400)
          const next = [...prev]
          next[sectionIdx] = cur - 1
          return next
        }

        return prev
      })
    }

    window.addEventListener('wheel', onWheel, { passive: true })
    return () => window.removeEventListener('wheel', onWheel)
  }, [activeSection])

  return (
    <div className="se3">
      <div id="se3-fullpage">
        {pages.map((page, pageIdx) => (
          <div
            key={pageIdx}
            className="section se3__section"
            style={{ background: page.bg }}
          >
            <CenteredContent stepCount={steps[pageIdx]}>
              <AnimatePresence>
                {page.elements.map((el, elIdx) => {
                  if (elIdx >= steps[pageIdx]) return null
                  const resolved = typeof el === 'function' ? el(steps[pageIdx]) : el
                  if (resolved == null) return null
                  return (
                    <motion.div
                      key={elIdx}
                      initial={{ opacity: 0, y: 30 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -15 }}
                      transition={{ duration: 0.5, ease: 'easeOut' }}
                    >
                      {resolved}
                    </motion.div>
                  )
                })}
              </AnimatePresence>
            </CenteredContent>
            {pageIdx === activeSection && (
              <StepDots total={totalElements} current={currentStep} />
            )}
          </div>
        ))}
      </div>
      <Indicator active={activeSection} />
    </div>
  )
}
