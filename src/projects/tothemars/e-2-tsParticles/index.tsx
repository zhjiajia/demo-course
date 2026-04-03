import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import fullpage from 'fullpage.js'
import 'fullpage.js/dist/fullpage.css'
import { AnimatePresence, motion, useMotionValue, useSpring } from 'motion/react'
import { tsParticles } from '@tsparticles/engine'
import type { Container, ISourceOptions } from '@tsparticles/engine'
import { loadSlim } from '@tsparticles/slim'
import { pages, sectionLabels, getPageElementCount } from './content'
import { scenePresets, buildSceneOptions } from './particles'
import './e-2-tsParticles.css'

const indicatorId = 'se2t-fullpage'
let slimLoaderPromise: Promise<void> | null = null

function ensureSlimLoaded() {
  if (!slimLoaderPromise) {
    slimLoaderPromise = loadSlim(tsParticles)
  }

  return slimLoaderPromise
}

function Indicator({ active }: { active: number }) {
  return (
    <div className="se2t__indicator">
      {sectionLabels.map((label, index) => (
        <div
          className={`se2t__indicator-dot${index === active ? ' se2t__indicator-dot--active' : ''}`}
          key={label}
        >
          <span className="se2t__indicator-label">{label}</span>
        </div>
      ))}
    </div>
  )
}

function StepDots({ total, current }: { total: number; current: number }) {
  return (
    <div className="se2t__steps">
      {Array.from({ length: total }, (_, index) => (
        <div
          className={`se2t__step-dot${index < current ? ' se2t__step-dot--done' : ''}${index === current ? ' se2t__step-dot--next' : ''}`}
          key={index}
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
  const smoothY = useSpring(offsetY, { stiffness: 260, damping: 28 })

  useLayoutEffect(() => {
    const element = innerRef.current
    if (!element) {
      return
    }

    requestAnimationFrame(() => {
      const contentHeight = element.scrollHeight
      const viewportHeight = window.innerHeight
      offsetY.set((viewportHeight - contentHeight) / 2)
    })
  }, [offsetY, stepCount])

  return (
    <motion.div className="se2t__content" ref={innerRef} style={{ top: smoothY }}>
      {children}
    </motion.div>
  )
}

function MetricStrip({ items }: { items: string[] }) {
  return (
    <div className="se2t__metric-strip">
      {items.map((item) => (
        <span className="se2t__metric" key={item}>
          {item}
        </span>
      ))}
    </div>
  )
}

function TailRail({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="se2t__tail">
      <span className="se2t__tail-title">{title}</span>
      <MetricStrip items={items} />
    </div>
  )
}

function TsParticlesCanvas({
  active,
  id,
  options,
}: {
  active: boolean
  id: string
  options: ISourceOptions
}) {
  const hostRef = useRef<HTMLDivElement>(null)
  const containerRef = useRef<Container | undefined>(undefined)

  useEffect(() => {
    let cancelled = false

    async function mountParticles() {
      const host = hostRef.current

      if (!host) {
        return
      }

      try {
        await ensureSlimLoaded()

        if (cancelled || !hostRef.current) {
          return
        }

        containerRef.current?.destroy()
        containerRef.current = await tsParticles.load({
          id,
          element: hostRef.current,
          options,
        })

        if (!containerRef.current) {
          return
        }

        if (active) {
          containerRef.current.play(true)
        } else {
          containerRef.current.pause()
        }
      } catch (error) {
        console.error('Failed to mount tsParticles scene', error)
      }
    }

    void mountParticles()

    return () => {
      cancelled = true
      containerRef.current?.destroy()
      containerRef.current = undefined
    }
  }, [id, options, active])

  useEffect(() => {
    const container = containerRef.current

    if (!container) {
      return
    }

    if (active) {
      container.play(true)
    } else {
      container.pause()
    }
  }, [active])

  return <div className="se2t__particles" ref={hostRef} />
}

export default function ScriptE2TsParticles() {
  const [activeSection, setActiveSection] = useState(0)
  const [steps, setSteps] = useState<number[]>(() => pages.map((_, index) => (index === 0 ? 1 : 0)))
  const fpRef = useRef<fullpage | null>(null)
  const throttleRef = useRef(false)

  const currentStep = steps[activeSection]

  const particleOptionsByPage = useMemo(() => {
    return pages.map((page, pageIndex) => {
      const maxElements = Math.max(getPageElementCount(page) - 1, 1)
      const limitedStep = Math.min(Math.max(steps[pageIndex] - 1, 0), maxElements)
      const progress = maxElements > 0 ? limitedStep / maxElements : 1
      const preset = scenePresets[pageIndex] ?? scenePresets[scenePresets.length - 1]
      return buildSceneOptions(preset, progress)
    })
  }, [steps])

  const onAfterLoad = useCallback((_origin: unknown, destination: { index: number }) => {
    setActiveSection(destination.index)
  }, [])

  useEffect(() => {
    fpRef.current = new fullpage(`#${indicatorId}`, {
      licenseKey: 'gplv3-license',
      autoScrolling: true,
      scrollOverflow: false,
      scrollingSpeed: 700,
      afterLoad: onAfterLoad,
      onLeave: (origin: { index: number }, _destination: { index: number }, direction: string) => {
        const sectionIndex = origin.index
        const total = getPageElementCount(pages[sectionIndex])

        if (direction === 'down') {
          let currentStepValue = 0
          setSteps((previous) => {
            currentStepValue = previous[sectionIndex]
            return previous
          })
          if (currentStepValue < total) {
            return false
          }
        }

        if (direction === 'up') {
          setSteps((previous) => {
            const next = [...previous]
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
    function onWheel(event: WheelEvent) {
      if (throttleRef.current) {
        return
      }

      const sectionIndex = activeSection
      const total = getPageElementCount(pages[sectionIndex])

      setSteps((previous) => {
        const current = previous[sectionIndex]

        if (event.deltaY > 0 && current < total) {
          throttleRef.current = true
          setTimeout(() => {
            throttleRef.current = false
          }, 400)

          const next = [...previous]
          next[sectionIndex] = current + 1
          return next
        }

        if (event.deltaY < 0 && current > 0) {
          throttleRef.current = true
          setTimeout(() => {
            throttleRef.current = false
          }, 400)

          const next = [...previous]
          next[sectionIndex] = current - 1
          return next
        }

        return previous
      })
    }

    window.addEventListener('wheel', onWheel, { passive: true })
    return () => window.removeEventListener('wheel', onWheel)
  }, [activeSection])

  return (
    <div className="se2t">
      <div id={indicatorId}>
        {pages.map((page, pageIndex) => {
          const elements: React.ReactNode[] = [
            <div className="se2t__canvas-shell" key="canvas">
              <TsParticlesCanvas
                active={pageIndex === activeSection}
                id={`se2t-particles-${pageIndex}`}
                options={particleOptionsByPage[pageIndex]}
              />
            </div>,
            <header className="se2t__header" key="header">
              <span className="se2t__eyebrow">{page.eyebrow}</span>
              <h2 className="se2t__title">{page.title}</h2>
              <p className="se2t__subtitle">{page.subtitle}</p>
            </header>,
            <p className="se2t__desc" key="desc">
              {page.description}
            </p>,
            <div className="se2t__card" key="card">
              <span className="se2t__card-kicker">{page.label}</span>
              <h3 className="se2t__card-title">{page.cardTitle}</h3>
              <p className="se2t__card-body">{page.cardBody}</p>
              <MetricStrip items={page.cardItems} />
            </div>,
          ]

          if (page.tailItems?.length && page.tailTitle) {
            elements.push(
              <TailRail items={page.tailItems} key="tail" title={page.tailTitle} />,
            )
          }

          const totalDots = getPageElementCount(page)

          return (
            <div className="section se2t__section" key={page.label} style={{ background: page.bg }}>
              <CenteredContent stepCount={steps[pageIndex]}>
                <AnimatePresence>
                  {elements.map((element, elementIndex) =>
                    elementIndex < steps[pageIndex] ? (
                      <motion.div
                        className="se2t__layer"
                        exit={{ opacity: 0, y: -16 }}
                        initial={{ opacity: 0, y: 28 }}
                        animate={{ opacity: 1, y: 0 }}
                        key={elementIndex}
                        transition={{ duration: 0.45, ease: 'easeOut' }}
                      >
                        {element}
                      </motion.div>
                    ) : null,
                  )}
                </AnimatePresence>
              </CenteredContent>
              {pageIndex === activeSection ? (
                <StepDots current={currentStep} total={totalDots} />
              ) : null}
            </div>
          )
        })}
      </div>
      <Indicator active={activeSection} />
    </div>
  )
}
