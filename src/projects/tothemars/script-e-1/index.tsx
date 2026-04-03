import { useEffect, useRef, useState, useCallback, useLayoutEffect } from 'react'
import fullpage from 'fullpage.js'
import 'fullpage.js/dist/fullpage.css'
import { motion, AnimatePresence, useSpring, useMotionValue } from 'motion/react'
import PathScene from './components/PathScene'
import EyeRays from './components/EyeRays'
import ThoughtBubble from './components/ThoughtBubble'
import FlashbackTrip from './components/FlashbackTrip'
import DetourArrow from './components/DetourArrow'
import CycleDiagram from './components/CycleDiagram'
import './script-e-1.css'

/* ------------------------------------------------------------------ */
/*  Page data                                                          */
/* ------------------------------------------------------------------ */
interface PageData {
  bg: string
  elements: React.ReactNode[]
}

const pages: PageData[] = [
  /* ── Scene 1.1 引入 ──────────────────────────────────────────────── */
  {
    bg: '#f5f2ee',
    elements: [
      <h2 className="se1__title" key="t0">什么是智能？</h2>,
      <motion.div
        key="q0"
        className="se1__question"
        animate={{ scale: [1, 1.06, 1] }}
        transition={{ repeat: Infinity, duration: 3, ease: 'easeInOut' }}
      >
        ?
      </motion.div>,
      <p className="se1__desc" key="d0a">
        你可能觉得这个词很熟悉，我们常说一个人很聪明、很智能。
      </p>,
      <p className="se1__desc" key="d0b">
        但「智能」到底是什么意思呢？
      </p>,
      <p className="se1__desc" key="d0c" style={{ fontWeight: 600 }}>
        让我用一个你每天都会遇到的情况来解释。
      </p>,
    ],
  },

  /* ── Scene 1.2 石头 ──────────────────────────────────────────────── */
  {
    bg: '#faf6f1',
    elements: [
      <PathScene key="ps1" showPath />,
      <PathScene key="ps2" showPath showPerson />,
      <PathScene key="ps3" showPath showPerson showStone />,
      <p className="se1__desc" key="d1">
        这个看起来很简单的动作，其实包含了人类智能的四个核心环节。
      </p>,
    ],
  },

  /* ── Scene 1.3 感知 ──────────────────────────────────────────────── */
  {
    bg: '#f0ebe4',
    elements: [
      <div key="h2">
        <h2 className="se1__title">第一步：感知</h2>
        <p className="se1__subtitle">Perception</p>
      </div>,
      <EyeRays key="eye1" showEye />,
      <EyeRays key="eye2" showEye showRays />,
      <div className="se1__senses" key="senses">
        <div className="se1__sense-item">
          <div className="se1__sense-icon">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#5b8dad" strokeWidth="2" strokeLinecap="round">
              <circle cx="12" cy="12" r="3" />
              <path d="M2 12 Q12 4 22 12 Q12 20 2 12" />
            </svg>
          </div>
          <span className="se1__sense-label">眼睛看</span>
        </div>
        <div className="se1__sense-item">
          <div className="se1__sense-icon">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#5b8dad" strokeWidth="2" strokeLinecap="round">
              <path d="M6 10 Q6 4 12 4 Q18 4 18 10" />
              <path d="M6 10 L6 16 Q6 20 12 20 Q18 20 18 16 L18 10" />
            </svg>
          </div>
          <span className="se1__sense-label">耳朵听</span>
        </div>
        <div className="se1__sense-item">
          <div className="se1__sense-icon">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#5b8dad" strokeWidth="2" strokeLinecap="round">
              <path d="M8 20 L8 12 Q8 6 12 4 Q16 6 16 12 L16 20" />
              <line x1="8" y1="14" x2="16" y2="14" />
            </svg>
          </div>
          <span className="se1__sense-label">皮肤感受</span>
        </div>
      </div>,
      <div className="se1__definition" key="def2">
        感知 = 接收外界信息
      </div>,
    ],
  },

  /* ── Scene 1.4 理解 ──────────────────────────────────────────────── */
  {
    bg: '#eee8e0',
    elements: [
      <div key="h3">
        <h2 className="se1__title">第二步：理解</h2>
        <p className="se1__subtitle">Understanding</p>
      </div>,
      <ThoughtBubble key="tb1" />,
      <ThoughtBubble key="tb2" showBubble />,
      <ThoughtBubble key="tb3" showBubble showDanger />,
      <div className="se1__definition" key="def3">
        理解 = 分析判断信息
      </div>,
    ],
  },

  /* ── Scene 1.5 学习 ──────────────────────────────────────────────── */
  {
    bg: '#f5f0ea',
    elements: [
      <div key="h4">
        <h2 className="se1__title">第三步：学习</h2>
        <p className="se1__subtitle">Learning</p>
      </div>,
      <FlashbackTrip key="fb1" showFrame />,
      <FlashbackTrip key="fb2" showFrame showTrip />,
      <div className="se1__definition" key="def4">
        学习 = 从经验中变得更好
      </div>,
    ],
  },

  /* ── Scene 1.6 决策 ──────────────────────────────────────────────── */
  {
    bg: '#f0ebe4',
    elements: [
      <div key="h5">
        <h2 className="se1__title">第四步：决策</h2>
        <p className="se1__subtitle">Decision-Making</p>
      </div>,
      <DetourArrow key="da1" />,
      <DetourArrow key="da2" showArrow />,
      <DetourArrow key="da3" showArrow showPersonFollowing />,
      <div className="se1__definition" key="def5">
        决策 = 选择行动方案
      </div>,
    ],
  },

  /* ── Scene 1.7 智能循环 ──────────────────────────────────────────── */
  {
    bg: '#f5f2ee',
    elements: [
      <h2 className="se1__title" key="t6">智能 = 循环</h2>,
      <CycleDiagram key="cd1" visibleNodes={1} />,
      <CycleDiagram key="cd2" visibleNodes={2} />,
      <CycleDiagram key="cd3" visibleNodes={3} />,
      <CycleDiagram key="cd4" visibleNodes={4} showLoop />,
      <p className="se1__summary" key="sum6">
        如果一个系统能够从环境中获取信息、理解信息、并做出适应性选择，它就具备了智能的基本特征。
      </p>,
    ],
  },
]

/* ------------------------------------------------------------------ */
/*  Section indicator                                                  */
/* ------------------------------------------------------------------ */
const sectionLabels = ['引入', '发现石头', '感知', '理解', '学习', '决策', '智能循环']

function Indicator({ active }: { active: number }) {
  return (
    <div className="se1__indicator">
      {sectionLabels.map((label, i) => (
        <div
          key={label}
          className={`se1__indicator-dot${i === active ? ' se1__indicator-dot--active' : ''}`}
        >
          <span className="se1__indicator-label">{label}</span>
        </div>
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Step progress dots                                                 */
/* ------------------------------------------------------------------ */
function StepDots({ total, current }: { total: number; current: number }) {
  return (
    <div className="se1__steps">
      {Array.from({ length: total }, (_, i) => (
        <div
          key={i}
          className={`se1__step-dot${i < current ? ' se1__step-dot--done' : ''}${i === current ? ' se1__step-dot--next' : ''}`}
        />
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  CenteredContent                                                    */
/* ------------------------------------------------------------------ */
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
    <motion.div className="se1__content" style={{ top: smoothY }} ref={innerRef}>
      {children}
    </motion.div>
  )
}

/* ------------------------------------------------------------------ */
/*  Root                                                               */
/* ------------------------------------------------------------------ */
export default function ScriptE1() {
  const [activeSection, setActiveSection] = useState(0)
  const [steps, setSteps] = useState<number[]>(() => pages.map(() => 0))
  const fpRef = useRef<fullpage | null>(null)
  const throttleRef = useRef(false)

  const currentStep = steps[activeSection]
  const totalElements = pages[activeSection].elements.length

  /* -- fullpage.js init -- */
  const onAfterLoad = useCallback((_origin: unknown, destination: { index: number }) => {
    setActiveSection(destination.index)
  }, [])

  useEffect(() => {
    fpRef.current = new fullpage('#se1-fullpage', {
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

  /* -- Wheel handler -- */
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
    <div className="se1">
      <div id="se1-fullpage">
        {pages.map((page, pageIdx) => (
          <div
            key={pageIdx}
            className="section se1__section"
            style={{ background: page.bg }}
          >
            <CenteredContent stepCount={steps[pageIdx]}>
              <AnimatePresence>
                {page.elements.map((el, elIdx) =>
                  elIdx < steps[pageIdx] ? (
                    <motion.div
                      key={elIdx}
                      initial={{ opacity: 0, y: 30 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -15 }}
                      transition={{ duration: 0.5, ease: 'easeOut' }}
                    >
                      {el}
                    </motion.div>
                  ) : null,
                )}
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
