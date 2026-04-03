import { useEffect, useRef, useState, useCallback } from 'react'
import fullpage from 'fullpage.js'
import 'fullpage.js/dist/fullpage.css'
import { motion, AnimatePresence } from 'motion/react'
import './test1.css'

/* ------------------------------------------------------------------ */
/*  Game data                                                          */
/* ------------------------------------------------------------------ */
interface LogCard {
  id: string
  text: string
  category: '感知' | '理解' | '学习' | '决策'
}

const LOG_CARDS: LogCard[] = [
  { id: 'a', text: '检测到地表温度异常升高', category: '感知' },
  { id: 'b', text: '判断：温度模式符合沙尘暴前兆', category: '理解' },
  { id: 'c', text: '调取历史记录：上次沙尘暴持续72小时', category: '学习' },
  { id: 'd', text: '执行方案：关闭通风口，启动防护罩', category: '决策' },
]

const SLOTS = ['感知', '理解', '学习', '决策'] as const

/* ------------------------------------------------------------------ */
/*  Drag-and-drop game component                                       */
/* ------------------------------------------------------------------ */
function DragGame({ onComplete }: { onComplete: () => void }) {
  const [placed, setPlaced] = useState<Record<string, string>>({}) // cardId -> slotName
  const [dragging, setDragging] = useState<string | null>(null)
  const [wrongSlot, setWrongSlot] = useState<string | null>(null)

  const remaining = LOG_CARDS.filter((c) => !placed[c.id])
  const allDone = Object.keys(placed).length === LOG_CARDS.length

  useEffect(() => {
    if (allDone) {
      const t = setTimeout(onComplete, 1200)
      return () => clearTimeout(t)
    }
  }, [allDone, onComplete])

  function handleDragStart(cardId: string) {
    setDragging(cardId)
  }

  function handleDrop(slotName: string) {
    if (!dragging) return
    const card = LOG_CARDS.find((c) => c.id === dragging)!
    if (card.category === slotName) {
      setPlaced((prev) => ({ ...prev, [card.id]: slotName }))
    } else {
      setWrongSlot(slotName)
      setTimeout(() => setWrongSlot(null), 600)
    }
    setDragging(null)
  }

  function handleDragOver(e: React.DragEvent) {
    e.preventDefault()
  }

  const slotCards = (slot: string) =>
    LOG_CARDS.filter((c) => placed[c.id] === slot)

  return (
    <div className="t1-game">
      <h2 className="t1-game__title">修复蓝核：归类旧日志</h2>
      <p className="t1-game__hint">将下方日志卡片拖入对应的模块槽位</p>

      {/* Slots */}
      <div className="t1-game__slots">
        {SLOTS.map((slot) => (
          <div
            key={slot}
            className={`t1-game__slot${wrongSlot === slot ? ' t1-game__slot--wrong' : ''}${
              slotCards(slot).length > 0 ? ' t1-game__slot--filled' : ''
            }`}
            onDragOver={handleDragOver}
            onDrop={() => handleDrop(slot)}
          >
            <span className="t1-game__slot-label">{slot}</span>
            {slotCards(slot).map((c) => (
              <div key={c.id} className="t1-game__placed-card">
                {c.text}
              </div>
            ))}
          </div>
        ))}
      </div>

      {/* Cards */}
      <div className="t1-game__cards">
        <AnimatePresence>
          {remaining.map((card) => (
            <motion.div
              key={card.id}
              className="t1-game__card"
              draggable
              onDragStart={() => handleDragStart(card.id)}
              layout
              exit={{ opacity: 0, scale: 0.8, transition: { duration: 0.3 } }}
            >
              {card.text}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {allDone && (
        <motion.div
          className="t1-game__success"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          智能模块：初始化中...
        </motion.div>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Story pages (simplified for tech validation)                       */
/* ------------------------------------------------------------------ */
interface PageData {
  bg: string
  elements: React.ReactNode[]
}

const storyPages: PageData[] = [
  {
    bg: '#f5f2ee',
    elements: [
      <h2 className="t1__title" key="t0">蓝核首次通电</h2>,
      <p className="t1__desc" key="d0">系统自检中...发现智能模块碎裂为四块。</p>,
      <p className="t1__desc" key="d1">学徒，你需要先弄清楚这四个模块各自是什么。</p>,
    ],
  },
  {
    bg: '#faf6f1',
    elements: [
      <h2 className="t1__title" key="t1">智能的四个环节</h2>,
      <p className="t1__desc" key="d2">感知 → 理解 → 学习 → 决策</p>,
      <p className="t1__desc" key="d3">
        想象你走在路上，前方有一块石头——你的眼睛看到它（感知），大脑判断它危险（理解），
        回忆上次被绊倒（学习），然后决定绕开走（决策）。
      </p>,
    ],
  },
  {
    bg: '#f0ebe4',
    elements: [
      <h2 className="t1__title" key="t2">修复蓝核</h2>,
      <p className="t1__desc" key="d4">
        现在你已经了解了智能的四个核心环节。蓝核的旧日志里记录了它曾经的工作。
      </p>,
      <p className="t1__desc" key="d5" style={{ fontWeight: 600 }}>
        请把这些日志归类到正确的模块，帮蓝核恢复智能。
      </p>,
    ],
  },
]

/* ------------------------------------------------------------------ */
/*  Root component                                                     */
/* ------------------------------------------------------------------ */
export default function Test1() {
  const [activeSection, setActiveSection] = useState(0)
  const [steps, setSteps] = useState<number[]>(() =>
    [...storyPages.map(() => 0), 0, 0],
  )
  const [gameComplete, setGameComplete] = useState(false)
  const fpRef = useRef<fullpage | null>(null)
  const throttleRef = useRef(false)

  const GAME_PAGE_INDEX = storyPages.length // index 3

  const currentStep = steps[activeSection]

  /* -- fullpage.js init -- */
  const onAfterLoad = useCallback(
    (_origin: unknown, destination: { index: number }) => {
      setActiveSection(destination.index)
    },
    [],
  )

  const gameCompleteRef = useRef(gameComplete)
  gameCompleteRef.current = gameComplete

  useEffect(() => {
    fpRef.current = new fullpage('#t1-fullpage', {
      licenseKey: 'gplv3-license',
      autoScrolling: true,
      scrollOverflow: false,
      scrollingSpeed: 700,
      afterLoad: onAfterLoad,
      onLeave: (
        origin: { index: number },
        _destination: { index: number },
        direction: string,
      ) => {
        const idx = origin.index

        // Story pages: block scroll-down until all steps revealed
        if (idx < GAME_PAGE_INDEX) {
          if (direction === 'down') {
            let cur = 0
            setSteps((prev) => {
              cur = prev[idx]
              return prev
            })
            const total =
              idx < storyPages.length ? storyPages[idx].elements.length : 1
            if (cur < total) return false
          }
          if (direction === 'up') {
            setSteps((prev) => {
              const next = [...prev]
              next[idx] = 0
              return next
            })
          }
          return true
        }

        // Game page: block leaving until game is complete
        if (idx === GAME_PAGE_INDEX) {
          if (!gameCompleteRef.current) return false
          return true
        }

        return true
      },
    })

    return () => {
      fpRef.current?.destroy('all')
      fpRef.current = null
    }
  }, [onAfterLoad, GAME_PAGE_INDEX])

  /* -- Wheel handler for step progression -- */
  useEffect(() => {
    function onWheel(e: WheelEvent) {
      if (throttleRef.current) return
      if (activeSection >= GAME_PAGE_INDEX) return // no stepping in game/result pages

      const idx = activeSection
      const total = storyPages[idx]?.elements.length ?? 0

      setSteps((prev) => {
        const cur = prev[idx]
        if (e.deltaY > 0 && cur < total) {
          throttleRef.current = true
          setTimeout(() => {
            throttleRef.current = false
          }, 400)
          const next = [...prev]
          next[idx] = cur + 1
          return next
        }
        if (e.deltaY < 0 && cur > 0) {
          throttleRef.current = true
          setTimeout(() => {
            throttleRef.current = false
          }, 400)
          const next = [...prev]
          next[idx] = cur - 1
          return next
        }
        return prev
      })
    }

    window.addEventListener('wheel', onWheel, { passive: true })
    return () => window.removeEventListener('wheel', onWheel)
  }, [activeSection, GAME_PAGE_INDEX])

  const handleGameComplete = useCallback(() => {
    setGameComplete(true)
  }, [])

  /* -- Section labels -- */
  const sectionLabels = ['通电', '四环节', '准备修复', '游戏', '完成']

  return (
    <div className="t1">
      <div id="t1-fullpage">
        {/* Story pages */}
        {storyPages.map((page, pageIdx) => (
          <div
            key={pageIdx}
            className="section t1__section"
            style={{ background: page.bg }}
          >
            <div className="t1__content">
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
            </div>

            {pageIdx === activeSection && (
              <div className="t1__steps">
                {Array.from({ length: page.elements.length }, (_, i) => (
                  <div
                    key={i}
                    className={`t1__step-dot${i < currentStep ? ' t1__step-dot--done' : ''}${i === currentStep ? ' t1__step-dot--next' : ''}`}
                  />
                ))}
              </div>
            )}
          </div>
        ))}

        {/* Game page */}
        <div className="section t1__section" style={{ background: '#eee8e0' }}>
          <DragGame onComplete={handleGameComplete} />
          {gameComplete && (
            <motion.p
              className="t1__scroll-hint"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1 }}
            >
              ↓ 继续滚动
            </motion.p>
          )}
        </div>

        {/* Result page */}
        <div className="section t1__section" style={{ background: '#f5f2ee' }}>
          <div className="t1__content">
            <motion.h2
              className="t1__title"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
            >
              蓝核智能模块：初始化完成
            </motion.h2>
            <motion.p
              className="t1__desc t1__bluecore-voice"
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              transition={{ delay: 0.5, duration: 0.8 }}
            >
              "我...能感觉到什么了。"
            </motion.p>
          </div>
        </div>
      </div>

      {/* Section indicator */}
      <div className="t1__indicator">
        {sectionLabels.map((label, i) => (
          <div
            key={label}
            className={`t1__indicator-dot${i === activeSection ? ' t1__indicator-dot--active' : ''}`}
          >
            <span className="t1__indicator-label">{label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
