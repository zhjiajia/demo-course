import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import fullpage from 'fullpage.js'
import 'fullpage.js/dist/fullpage.css'
import { AnimatePresence, motion, useMotionValue, useSpring } from 'motion/react'
import ParticleCanvas from './canvas/ParticleCanvas'
import { createCycleScene } from './canvas/scenes/cycleScene'
import { createDecisionScene } from './canvas/scenes/decisionScene'
import { createIntroScene } from './canvas/scenes/introScene'
import { createLearningScene } from './canvas/scenes/learningScene'
import { createPerceptionScene } from './canvas/scenes/perceptionScene'
import { createStoneScene } from './canvas/scenes/stoneScene'
import { createUnderstandScene } from './canvas/scenes/understandScene'
import type { SceneController } from './canvas/types'
import './script-e-2-light.css'

interface PageData {
  bg: string
  label: string
  eyebrow: string
  title: string
  subtitle: string
  description: string
  cardTitle: string
  cardBody: string
  cardItems: string[]
  tailTitle?: string
  tailItems?: string[]
  sceneFactory: () => SceneController
}

const pages: PageData[] = [
  {
    bg: 'radial-gradient(circle at 50% 12%, rgba(14, 116, 144, 0.08), transparent 24%), linear-gradient(180deg, #f8fafc 0%, #f0f9ff 100%)',
    label: '引入',
    eyebrow: 'Boot Sequence',
    title: '什么是智能？',
    subtitle: '从一个问题开始，粒子先聚成疑问，再聚成结构。',
    description:
      '当我们说"这个人很聪明"时，真正指的不是某一次答对，而是一整套持续处理环境信息的能力。',
    cardTitle: '智能不是一个标签',
    cardBody: '它更像一条工作链：外界输入被捕捉、分析、记住，再转成动作。',
    cardItems: ['外界输入', '内部处理', '行动输出'],
    tailTitle: '本页预告的四个环节',
    tailItems: ['感知', '理解', '学习', '决策'],
    sceneFactory: createIntroScene,
  },
  {
    bg: 'radial-gradient(circle at 18% 20%, rgba(14, 116, 144, 0.1), transparent 26%), linear-gradient(180deg, #f0f9ff 0%, #e0f7fa 100%)',
    label: '发现石头',
    eyebrow: 'Obstacle Detected',
    title: '你正在走路，前面突然有块石头。',
    subtitle: '看似简单的一次停顿，已经意味着系统开始处理环境变化。',
    description:
      '如果只是机械地向前，动作会继续执行；但真正的智能会因为"前面不一样了"而中断原来的路径。',
    cardTitle: '智能从"被打断"开始',
    cardBody: '环境中的异常会触发新的处理流程，行动不再只是惯性延续。',
    cardItems: ['环境变化', '动作中断', '需要重新判断'],
    sceneFactory: createStoneScene,
  },
  {
    bg: 'radial-gradient(circle at 72% 20%, rgba(6, 182, 212, 0.1), transparent 28%), linear-gradient(180deg, #ecfeff 0%, #e0f2fe 100%)',
    label: '感知',
    eyebrow: 'Perception',
    title: '第一步：感知',
    subtitle: '系统必须先把"世界发生了什么"接进来。',
    description:
      '人是用眼睛看到石头，AI 则可能通过摄像头、麦克风、传感器，把现实转换成可处理的信号。',
    cardTitle: '感知 = 接收外界信息',
    cardBody: '没有输入，后面的理解、学习和决策都无从谈起。',
    cardItems: ['位置', '形状', '距离'],
    sceneFactory: createPerceptionScene,
  },
  {
    bg: 'radial-gradient(circle at 50% 22%, rgba(99, 102, 241, 0.08), transparent 28%), linear-gradient(180deg, #f0f4ff 0%, #eef2ff 100%)',
    label: '理解',
    eyebrow: 'Understanding',
    title: '第二步：理解',
    subtitle: '看见还不够，还要判断"这意味着什么"。',
    description:
      '系统会把输入和已有模式联系起来：它是不是障碍？会不会让我摔倒？我是不是应该改变动作？',
    cardTitle: '理解 = 分析与判断',
    cardBody: '信息只有被赋予意义，才会真正影响接下来的行为。',
    cardItems: ['模式匹配', '风险判断', '生成解释'],
    sceneFactory: createUnderstandScene,
  },
  {
    bg: 'radial-gradient(circle at 24% 18%, rgba(139, 92, 246, 0.08), transparent 24%), linear-gradient(180deg, #faf5ff 0%, #f5f3ff 100%)',
    label: '学习',
    eyebrow: 'Learning',
    title: '第三步：学习',
    subtitle: '过去发生过什么，会改变下一次的反应。',
    description:
      '如果你以前被石头绊倒过，这次你会更快意识到危险。学习，就是让经验留下痕迹。',
    cardTitle: '学习 = 让经验进入系统',
    cardBody: '它不是回放旧画面，而是把"过去的结果"变成"未来的优势"。',
    cardItems: ['保留经验', '修正模式', '提高反应速度'],
    sceneFactory: createLearningScene,
  },
  {
    bg: 'radial-gradient(circle at 76% 14%, rgba(249, 115, 22, 0.08), transparent 24%), linear-gradient(180deg, #fff7ed 0%, #fef9f0 100%)',
    label: '决策',
    eyebrow: 'Decision-Making',
    title: '第四步：决策',
    subtitle: '智能不是只会分析，它最终要落到行动。',
    description:
      '当几条路径同时摆在面前，系统会比较风险和收益，然后选择最合适的动作，比如绕开石头继续前进。',
    cardTitle: '决策 = 选择下一步怎么做',
    cardBody: '这一步让智能真正可见，因为外界终于能观察到它的选择。',
    cardItems: ['比较方案', '选择路径', '执行动作'],
    sceneFactory: createDecisionScene,
  },
  {
    bg: 'radial-gradient(circle at 50% 18%, rgba(14, 116, 144, 0.1), transparent 24%), linear-gradient(180deg, #f0f9ff 0%, #ecfeff 100%)',
    label: '智能循环',
    eyebrow: 'Closed Loop',
    title: '智能 = 不断循环的处理系统',
    subtitle: '感知、理解、学习、决策并不是四个孤立动作，而是首尾相连的闭环。',
    description:
      '只要系统能持续从环境中接收信息、更新内部状态、并输出适应性选择，它就具备了智能的基本特征。',
    cardTitle: '最后的结论',
    cardBody: '智能不等于"复杂"，而等于"会根据环境持续调整自己"。',
    cardItems: ['持续输入', '持续更新', '持续选择'],
    tailTitle: '这一课的核心记忆点',
    tailItems: ['感知', '理解', '学习', '决策'],
    sceneFactory: createCycleScene,
  },
]

const sectionLabels = pages.map((page) => page.label)

function getPageElementCount(page: PageData) {
  return page.tailItems?.length ? 5 : 4
}

function Indicator({ active }: { active: number }) {
  return (
    <div className="se2l__indicator">
      {sectionLabels.map((label, index) => (
        <div
          className={`se2l__indicator-dot${index === active ? ' se2l__indicator-dot--active' : ''}`}
          key={label}
        >
          <span className="se2l__indicator-label">{label}</span>
        </div>
      ))}
    </div>
  )
}

function StepDots({ total, current }: { total: number; current: number }) {
  return (
    <div className="se2l__steps">
      {Array.from({ length: total }, (_, index) => (
        <div
          className={`se2l__step-dot${index < current ? ' se2l__step-dot--done' : ''}${index === current ? ' se2l__step-dot--next' : ''}`}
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
    <motion.div className="se2l__content" ref={innerRef} style={{ top: smoothY }}>
      {children}
    </motion.div>
  )
}

function MetricStrip({ items }: { items: string[] }) {
  return (
    <div className="se2l__metric-strip">
      {items.map((item) => (
        <span className="se2l__metric" key={item}>
          {item}
        </span>
      ))}
    </div>
  )
}

function TailRail({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="se2l__tail">
      <span className="se2l__tail-title">{title}</span>
      <MetricStrip items={items} />
    </div>
  )
}

export default function ScriptE2Light() {
  const [activeSection, setActiveSection] = useState(0)
  const [steps, setSteps] = useState<number[]>(() => pages.map(() => 0))
  const fpRef = useRef<fullpage | null>(null)
  const throttleRef = useRef(false)

  const currentStep = steps[activeSection]
  const totalElements = getPageElementCount(pages[activeSection])

  const onAfterLoad = useCallback((_origin: unknown, destination: { index: number }) => {
    setActiveSection(destination.index)
  }, [])

  useEffect(() => {
    fpRef.current = new fullpage('#se2l-fullpage', {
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
    <div className="se2l">
      <div id="se2l-fullpage">
        {pages.map((page, pageIndex) => {
          const elements: React.ReactNode[] = [
            <div className="se2l__canvas-shell" key="canvas">
              <ParticleCanvas
                active={pageIndex === activeSection}
                sceneFactory={page.sceneFactory}
                step={Math.max(steps[pageIndex] - 1, 0)}
              />
            </div>,
            <header className="se2l__header" key="header">
              <span className="se2l__eyebrow">{page.eyebrow}</span>
              <h2 className="se2l__title">{page.title}</h2>
              <p className="se2l__subtitle">{page.subtitle}</p>
            </header>,
            <p className="se2l__desc" key="desc">
              {page.description}
            </p>,
            <div className="se2l__card" key="card">
              <span className="se2l__card-kicker">{page.label}</span>
              <h3 className="se2l__card-title">{page.cardTitle}</h3>
              <p className="se2l__card-body">{page.cardBody}</p>
              <MetricStrip items={page.cardItems} />
            </div>,
          ]

          if (page.tailItems?.length && page.tailTitle) {
            elements.push(<TailRail items={page.tailItems} key="tail" title={page.tailTitle} />)
          }

          return (
            <div
              className="section se2l__section"
              key={page.label}
              style={{ background: page.bg }}
            >
              <CenteredContent stepCount={steps[pageIndex]}>
                <AnimatePresence>
                  {elements.map((element, elementIndex) =>
                    elementIndex < steps[pageIndex] ? (
                      <motion.div
                        className="se2l__layer"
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
                <StepDots current={currentStep} total={totalElements} />
              ) : null}
            </div>
          )
        })}
      </div>
      <Indicator active={activeSection} />
    </div>
  )
}
