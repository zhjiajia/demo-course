import { useEffect, useRef, useState, useCallback, useLayoutEffect } from 'react'
import fullpage from 'fullpage.js'
import 'fullpage.js/dist/fullpage.css'
import { motion, AnimatePresence, useSpring, useMotionValue } from 'motion/react'
import './script-e.css'

/* ------------------------------------------------------------------ */
/*  Page data                                                          */
/* ------------------------------------------------------------------ */
interface PageData {
  bg: string
  elements: React.ReactNode[]
}

const pages: PageData[] = [
  {
    bg: '#f5f2ee',
    elements: [
      <h2 className="se__title" key="t1">什么是智能？</h2>,
      <p className="se__desc" key="d1">
        想象一下：你走在路上，突然发现前面有一块石头。你会停下来，然后绕过去。这个简单的动作，包含了智能的秘密。
      </p>,
      <div className="se__cycle" key="c1">
        <div className="se__cycle-node">感知</div>
        <span className="se__cycle-arrow">→</span>
        <div className="se__cycle-node">理解</div>
        <span className="se__cycle-arrow">→</span>
        <div className="se__cycle-node">学习</div>
        <span className="se__cycle-arrow">→</span>
        <div className="se__cycle-node">决策</div>
      </div>,
    ],
  },
  {
    bg: '#eef2f7',
    elements: [
      <h2 className="se__title" key="t2">什么是 AI？</h2>,
      <div className="se__word-pair" key="w2">
        <span className="se__word">Artificial（人造的）</span>
        <span className="se__word-plus">+</span>
        <span className="se__word">Intelligence（智能）</span>
      </div>,
      <div className="se__examples" key="e2">
        <div className="se__example-card">
          <strong>刷脸解锁</strong>
          <span>感知与理解</span>
        </div>
        <div className="se__example-card">
          <strong>语音助手</strong>
          <span>理解你的话</span>
        </div>
        <div className="se__example-card">
          <strong>推荐系统</strong>
          <span>学习你的偏好</span>
        </div>
        <div className="se__example-card">
          <strong>自动驾驶</strong>
          <span>决策</span>
        </div>
      </div>,
    ],
  },
  {
    bg: '#f7f0ec',
    elements: [
      <h2 className="se__title" key="t3">自动 ≠ 智能？</h2>,
      <div className="se__compare" key="cp3">
        <div className="se__compare-card">
          <h3 className="se__compare-label">普通红绿灯</h3>
          <p className="se__compare-text">固定时间切换，不管路上有没有车。</p>
        </div>
        <div className="se__compare-card se__compare-card--smart">
          <h3 className="se__compare-label">智能交通灯</h3>
          <p className="se__compare-text">感知车流量，动态调整红绿灯时长。</p>
        </div>
      </div>,
      <p className="se__conclusion" key="cn3">能自动工作 ≠ 有智能</p>,
    ],
  },
]

/* ------------------------------------------------------------------ */
/*  Section indicator                                                  */
/* ------------------------------------------------------------------ */
const sectionLabels = ['什么是智能', '什么是 AI', 'AI vs 自动化']

function Indicator({ active }: { active: number }) {
  return (
    <div className="se__indicator">
      {sectionLabels.map((label, i) => (
        <div
          key={label}
          className={`se__indicator-dot${i === active ? ' se__indicator-dot--active' : ''}`}
        >
          <span className="se__indicator-label">{label}</span>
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
    <div className="se__steps">
      {Array.from({ length: total }, (_, i) => (
        <div
          key={i}
          className={`se__step-dot${i < current ? ' se__step-dot--done' : ''}${i === current ? ' se__step-dot--next' : ''}`}
        />
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  CenteredContent — animates vertical centering as height changes    */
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

  /* Recalculate centering whenever step count changes */
  useLayoutEffect(() => {
    const el = innerRef.current
    if (!el) return

    /* Wait a frame for the DOM to update after AnimatePresence */
    requestAnimationFrame(() => {
      const contentH = el.scrollHeight
      const viewportH = window.innerHeight
      offsetY.set((viewportH - contentH) / 2)
    })
  }, [stepCount, offsetY])

  return (
    <motion.div className="se__content" style={{ top: smoothY }} ref={innerRef}>
      {children}
    </motion.div>
  )
}

/* ------------------------------------------------------------------ */
/*  Root                                                               */
/* ------------------------------------------------------------------ */
export default function ScriptE() {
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
    fpRef.current = new fullpage('#se-fullpage', {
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

  /* -- Wheel handler for stepping within a page -- */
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
    <div className="se">
      <div id="se-fullpage">
        {pages.map((page, pageIdx) => (
          <div
            key={pageIdx}
            className="section se__section"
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
