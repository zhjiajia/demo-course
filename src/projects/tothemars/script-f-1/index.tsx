import { useEffect, useRef, useState, useCallback, useLayoutEffect } from 'react'
import fullpage from 'fullpage.js'
import 'fullpage.js/dist/fullpage.css'
import { motion, AnimatePresence, useSpring, useMotionValue } from 'motion/react'
import './script-f-1.css'

import PathScene from './components/PathScene'
import EyeRays from './components/EyeRays'
import ThoughtBubble from './components/ThoughtBubble'
import FlashbackTrip from './components/FlashbackTrip'
import DetourArrow from './components/DetourArrow'
import CycleDiagram from './components/CycleDiagram'
import AIExamplesGrid from './components/AIExamplesGrid'
import BrainCompare from './components/BrainCompare'
import SensorTypes from './components/SensorTypes'
import KP3DeviceGame from './components/KP3DeviceGame'
import KP4PoseGame from './components/KP4PoseGame'
import KP5QuickDrawGame from './components/KP5QuickDrawGame'
import KP6ClassificationGame from './components/KP6ClassificationGame'

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */
interface PageData {
  bg: string
  elements: React.ReactNode[]
  pageType?: 'game' | 'result'
}

interface KPGroup {
  label: string
  pages: PageData[]
}

/* ------------------------------------------------------------------ */
/*  Game data — 6 Blue Core old log cards                              */
/* ------------------------------------------------------------------ */
interface LogCard {
  id: string
  text: string
  category: '感知' | '理解' | '学习' | '决策'
}

const LOG_CARDS: LogCard[] = [
  { id: 'a', text: '检测到地表温度异常升高', category: '感知' },
  { id: 'b', text: '接收到基地外部振动传感器警报', category: '感知' },
  { id: 'c', text: '判断温度模式符合沙尘暴前兆', category: '理解' },
  { id: 'd', text: '分析振动频率与陨石坠落特征吻合', category: '理解' },
  { id: 'e', text: '调取历史记录：上次沙尘暴持续72小时', category: '学习' },
  { id: 'f', text: '执行方案：关闭通风口，启动防护罩', category: '决策' },
]

const SLOTS = ['感知', '理解', '学习', '决策'] as const

const BG = {
  paper: '#fffdf9',
  warm: '#fff8f2',
  soft: '#f8f2eb',
  mist: '#f4ede6',
} as const

/* ------------------------------------------------------------------ */
/*  DragGame — drag log cards into module slots                        */
/* ------------------------------------------------------------------ */
function DragGame({ onComplete }: { onComplete: () => void }) {
  const [placed, setPlaced] = useState<Record<string, string>>({})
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
    <div className="sf1-game">
      <h2 className="sf1-game__title">修复蓝核：归类旧日志</h2>
      <p className="sf1-game__hint">将下方日志卡片拖入对应的模块槽位</p>

      {/* Slots */}
      <div className="sf1-game__slots">
        {SLOTS.map((slot) => (
          <div
            key={slot}
            className={`sf1-game__slot${wrongSlot === slot ? ' sf1-game__slot--wrong' : ''}${
              slotCards(slot).length > 0 ? ' sf1-game__slot--filled' : ''
            }`}
            onDragOver={handleDragOver}
            onDrop={() => handleDrop(slot)}
          >
            <span className="sf1-game__slot-label">{slot}</span>
            {slotCards(slot).map((c) => (
              <div key={c.id} className="sf1-game__placed-card">
                {c.text}
              </div>
            ))}
          </div>
        ))}
      </div>

      {/* Cards */}
      <div className="sf1-game__cards">
        <AnimatePresence>
          {remaining.map((card) => (
            <motion.div
              key={card.id}
              className="sf1-game__card"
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
          className="sf1-game__success"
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
/*  ResultPage — module status offline → initializing + first words    */
/* ------------------------------------------------------------------ */
function ResultPage() {
  const modules = [
    { name: '感知模块', icon: '👁' },
    { name: '理解模块', icon: '🧠' },
    { name: '学习模块', icon: '📚' },
    { name: '决策模块', icon: '⚡' },
  ]

  return (
    <div className="sf1__result">
      <motion.h2
        className="sf1__title"
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        蓝核智能模块：初始化完成
      </motion.h2>

      <div className="sf1__module-panel sf1__module-panel--result">
        {modules.map((mod, i) => (
          <motion.div
            key={mod.name}
            className="sf1__module-row sf1__module-row--result"
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 + i * 0.25, duration: 0.5 }}
          >
            <span className="sf1__module-icon">{mod.icon}</span>
            <span className="sf1__module-name sf1__module-name--result">{mod.name}</span>
            <motion.span
              className="sf1__module-status sf1__module-status--init"
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              transition={{ delay: 0.8 + i * 0.25, duration: 0.4 }}
            >
              初始化中
            </motion.span>
          </motion.div>
        ))}
      </div>

      <motion.div
        className="sf1__result-divider"
        initial={{ scaleX: 0 }}
        whileInView={{ scaleX: 1 }}
        transition={{ delay: 1.8, duration: 0.6, ease: 'easeOut' }}
      />

      <motion.p
        className="sf1__bluecore-voice sf1__bluecore-voice--first"
        initial={{ opacity: 0, y: 10 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ delay: 2.2, duration: 0.8 }}
      >
        "我……能感觉到什么了。"
      </motion.p>

      <motion.p
        className="sf1__desc"
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        transition={{ delay: 3, duration: 0.6 }}
        style={{ color: 'rgba(26,26,46,0.45)', fontSize: '0.9rem' }}
      >
        ↓ 继续滚动，探索下一个知识点
      </motion.p>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  VoteGame — KP2 three-choice voting: "What is AI?"                  */
/* ------------------------------------------------------------------ */
const VOTE_OPTIONS = [
  {
    id: 'a',
    text: '一种能自己思考和学习的计算机程序',
    reaction: '"嗯……能学习，这听起来像我正在做的事。"',
    correct: true,
  },
  {
    id: 'b',
    text: '一种特别贵的机器人',
    reaction: '"贵不贵我不确定……但AI不只是机器人哦。"',
    correct: false,
  },
  {
    id: 'c',
    text: '和人类完全一样的东西',
    reaction: '"完全一样？嗯……我觉得我和人类还是有点不同的。"',
    correct: false,
  },
] as const

function VoteGame({ onComplete }: { onComplete: () => void }) {
  const [selected, setSelected] = useState<string | null>(null)
  const [showReaction, setShowReaction] = useState(false)

  const selectedOption = VOTE_OPTIONS.find((o) => o.id === selected)

  function handleSelect(id: string) {
    if (selected) return
    setSelected(id)
    setTimeout(() => setShowReaction(true), 600)
    setTimeout(onComplete, 2400)
  }

  return (
    <div className="sf1-vote">
      <h2 className="sf1-vote__title">你觉得 AI 是什么？</h2>
      <p className="sf1-vote__hint">选一个你认为最接近的答案</p>

      <div className="sf1-vote__options">
        {VOTE_OPTIONS.map((opt) => (
          <motion.button
            key={opt.id}
            className={`sf1-vote__option${
              selected === opt.id ? (opt.correct ? ' sf1-vote__option--correct' : ' sf1-vote__option--wrong') : ''
            }${selected && selected !== opt.id ? ' sf1-vote__option--faded' : ''}`}
            onClick={() => handleSelect(opt.id)}
            disabled={!!selected}
            whileHover={!selected ? { scale: 1.03 } : undefined}
            whileTap={!selected ? { scale: 0.97 } : undefined}
          >
            <span className="sf1-vote__option-letter">{opt.id.toUpperCase()}</span>
            <span className="sf1-vote__option-text">{opt.text}</span>
          </motion.button>
        ))}
      </div>

      <AnimatePresence>
        {showReaction && selectedOption && (
          <motion.div
            className="sf1-vote__reaction"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
          >
            <span className="sf1__bluecore-voice">{selectedOption.reaction}</span>
            {selectedOption.correct && (
              <motion.p
                className="sf1-vote__confirm"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.4 }}
              >
                回答正确！
              </motion.p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  KP2ResultPage — Blue Core confirms identity                        */
/* ------------------------------------------------------------------ */
function KP2ResultPage() {
  return (
    <div className="sf1__result">
      <motion.div
        className="sf1__svg-wrap"
        initial={{ opacity: 0, scale: 0.8 }}
        whileInView={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.8 }}
      >
        <svg viewBox="0 0 200 200" className="sf1__svg sf1__svg--small" fill="none">
          <motion.circle
            cx="100" cy="100" r="8"
            fill="#5b8dad"
            initial={{ opacity: 0, scale: 0 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6 }}
          />
          <motion.circle
            cx="100" cy="100" r="25"
            fill="none" stroke="#5b8dad" strokeWidth="1.5"
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: [0, 0.6, 0.3, 0.6], scale: [0.5, 1.2, 1, 1.2] }}
            transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.circle
            cx="100" cy="100" r="45"
            fill="none" stroke="#5b8dad" strokeWidth="0.8"
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: [0, 0.3, 0.1, 0.3], scale: [0.5, 1.3, 1, 1.3] }}
            transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
          />
          {/* checkmark */}
          <motion.path
            d="M85 100 L95 110 L115 90"
            stroke="#7a9a6d" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none"
            initial={{ pathLength: 0, opacity: 0 }}
            whileInView={{ pathLength: 1, opacity: 1 }}
            transition={{ delay: 0.8, duration: 0.6 }}
          />
        </svg>
      </motion.div>

      <motion.p
        className="sf1__bluecore-voice sf1__bluecore-voice--first"
        initial={{ opacity: 0, y: 10 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.2, duration: 0.8 }}
      >
        "原来……我是 AI……人造的智能。"
      </motion.p>

      <motion.p
        className="sf1__desc"
        initial={{ opacity: 0, y: 10 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ delay: 2, duration: 0.6 }}
      >
        "我能感知、理解、学习、决策——我开始理解自己了。"
      </motion.p>

      <motion.div
        className="sf1__result-divider"
        initial={{ scaleX: 0 }}
        whileInView={{ scaleX: 1 }}
        transition={{ delay: 2.6, duration: 0.6, ease: 'easeOut' }}
      />

      <motion.div
        className="sf1__kp2-status"
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        transition={{ delay: 3, duration: 0.6 }}
      >
        <span className="sf1__kp2-status-label">自我认知模块</span>
        <span className="sf1__module-status sf1__module-status--init">已确认身份</span>
      </motion.div>

      <motion.p
        className="sf1__desc"
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        transition={{ delay: 3.6, duration: 0.6 }}
        style={{ color: 'rgba(26,26,46,0.45)', fontSize: '0.9rem' }}
      >
        ↓ 继续滚动，探索下一个知识点
      </motion.p>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  KP3 Game — identify AI devices                                    */
/* ------------------------------------------------------------------ */
function KP3Game({ onComplete }: { onComplete: () => void }) {
  return <KP3DeviceGame onComplete={onComplete} />
}

/* ------------------------------------------------------------------ */
/*  KP3 Result page — smart terminals connected                       */
/* ------------------------------------------------------------------ */
function KP3ResultPage() {
  return (
    <div className="sf1__result">
      <motion.div
        className="sf1__svg-wrap"
        initial={{ opacity: 0, scale: 0.8 }}
        whileInView={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.8 }}
      >
        <svg viewBox="0 0 200 200" className="sf1__svg sf1__svg--small" fill="none">
          <motion.circle
            cx="100" cy="100" r="10"
            fill="#5b8dad"
            initial={{ opacity: 0, scale: 0 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
          />
          {[
            { x: 58, y: 72 },
            { x: 142, y: 72 },
            { x: 100, y: 148 },
          ].map((node, i) => (
            <g key={`${node.x}-${node.y}`}>
              <motion.line
                x1="100"
                y1="100"
                x2={node.x}
                y2={node.y}
                stroke="#7a9a6d"
                strokeWidth="2"
                strokeLinecap="round"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 0.8 }}
                transition={{ delay: 0.3 + i * 0.25, duration: 0.5 }}
              />
              <motion.circle
                cx={node.x}
                cy={node.y}
                r="9"
                fill="#7a9a6d"
                initial={{ opacity: 0, scale: 0 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.7 + i * 0.25, type: 'spring', stiffness: 260 }}
              />
              <motion.circle
                cx={node.x}
                cy={node.y}
                r="16"
                fill="none"
                stroke="#7a9a6d"
                strokeWidth="1"
                initial={{ opacity: 0 }}
                animate={{ opacity: [0, 0.45, 0] }}
                transition={{ delay: 1.1 + i * 0.25, duration: 1.6, repeat: Infinity }}
              />
            </g>
          ))}
        </svg>
      </motion.div>

      <motion.p
        className="sf1__bluecore-voice sf1__bluecore-voice--first"
        initial={{ opacity: 0, y: 10 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.2, duration: 0.8 }}
      >
        "我能分辨出来了……并不是会动的机器都算我的同类。"
      </motion.p>

      <motion.p
        className="sf1__bluecore-voice"
        initial={{ opacity: 0, y: 10 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ delay: 2, duration: 0.8 }}
      >
        "真正的智能，会根据信息作出判断，而不只是执行命令。"
      </motion.p>

      <motion.div
        className="sf1__result-divider"
        initial={{ scaleX: 0 }}
        whileInView={{ scaleX: 1 }}
        transition={{ delay: 2.8, duration: 0.6, ease: 'easeOut' }}
      />

      <motion.div
        className="sf1__kp2-status"
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        transition={{ delay: 3.2, duration: 0.6 }}
      >
        <span className="sf1__kp2-status-label">外围设备</span>
        <span className="sf1__module-status sf1__module-status--init">已接入 3 个智能终端</span>
      </motion.div>

      <motion.p
        className="sf1__desc"
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        transition={{ delay: 3.8, duration: 0.6 }}
        style={{ color: 'rgba(26,26,46,0.45)', fontSize: '0.9rem' }}
      >
        ↓ 继续滚动，探索下一个知识点
      </motion.p>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  KP4 Game — MediaPipe camera pose detection                         */
/* ------------------------------------------------------------------ */
function KP4Game({ onComplete }: { onComplete: () => void }) {
  return <KP4PoseGame onComplete={onComplete} />
}

/* ------------------------------------------------------------------ */
/*  KP4 Result page — perception module online                         */
/* ------------------------------------------------------------------ */
function KP4ResultPage() {
  return (
    <div className="sf1__result">
      <motion.div
        className="sf1__svg-wrap"
        initial={{ opacity: 0, scale: 0.8 }}
        whileInView={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.8 }}
      >
        <svg viewBox="0 0 200 200" className="sf1__svg sf1__svg--small" fill="none">
          {/* Eye icon */}
          <motion.ellipse
            cx="100" cy="100" rx="45" ry="28"
            fill="none" stroke="#5b8dad" strokeWidth="2.5"
            initial={{ opacity: 0, scale: 0 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6 }}
          />
          <motion.circle
            cx="100" cy="100" r="14"
            fill="#5b8dad"
            initial={{ opacity: 0, scale: 0 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.3, duration: 0.5 }}
          />
          <motion.circle
            cx="100" cy="100" r="6"
            fill="#1a1a2e"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5, duration: 0.4 }}
          />
          {/* Scan lines radiating from eye */}
          {[0, 60, 120, 180, 240, 300].map((angle, i) => (
            <motion.line
              key={angle}
              x1={100 + 50 * Math.cos((angle * Math.PI) / 180)}
              y1={100 + 50 * Math.sin((angle * Math.PI) / 180)}
              x2={100 + 70 * Math.cos((angle * Math.PI) / 180)}
              y2={100 + 70 * Math.sin((angle * Math.PI) / 180)}
              stroke="#5b8dad"
              strokeWidth="1.5"
              strokeLinecap="round"
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 0.8, 0.3, 0.8] }}
              transition={{ delay: 0.8 + i * 0.1, duration: 2, repeat: Infinity }}
            />
          ))}
        </svg>
      </motion.div>

      <motion.p
        className="sf1__bluecore-voice sf1__bluecore-voice--first"
        initial={{ opacity: 0, y: 10 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.2, duration: 0.8 }}
      >
        "我……看到你了。"
      </motion.p>

      <motion.p
        className="sf1__bluecore-voice"
        initial={{ opacity: 0, y: 10 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ delay: 2, duration: 0.8 }}
      >
        "但你在我眼里，是一组坐标点。"
      </motion.p>

      <motion.div
        className="sf1__result-divider"
        initial={{ scaleX: 0 }}
        whileInView={{ scaleX: 1 }}
        transition={{ delay: 2.8, duration: 0.6, ease: 'easeOut' }}
      />

      <motion.div
        className="sf1__kp2-status"
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        transition={{ delay: 3.2, duration: 0.6 }}
      >
        <span className="sf1__kp2-status-label">感知模块</span>
        <span className="sf1__module-status sf1__module-status--init">在线（视觉通道已开启）</span>
      </motion.div>

      <motion.p
        className="sf1__desc"
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        transition={{ delay: 3.8, duration: 0.6 }}
        style={{ color: 'rgba(26,26,46,0.45)', fontSize: '0.9rem' }}
      >
        ↓ 继续滚动，探索下一个知识点
      </motion.p>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  KP5 Game — Quick Draw                                              */
/* ------------------------------------------------------------------ */
function KP5Game({ onComplete }: { onComplete: () => void }) {
  return <KP5QuickDrawGame onComplete={onComplete} />
}

/* ------------------------------------------------------------------ */
/*  KP5 Result page — pattern recognition module online                */
/* ------------------------------------------------------------------ */
function KP5ResultPage() {
  return (
    <div className="sf1__result">
      <motion.div
        className="sf1__svg-wrap"
        initial={{ opacity: 0, scale: 0.8 }}
        whileInView={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.8 }}
      >
        <svg viewBox="0 0 200 200" className="sf1__svg sf1__svg--small" fill="none">
          {/* Brain with pattern connections */}
          <motion.circle
            cx="100" cy="80" r="35"
            fill="none" stroke="#7a9a6d" strokeWidth="2.5"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1 }}
          />
          {/* Inner pattern nodes */}
          {[
            { cx: 85, cy: 70 }, { cx: 115, cy: 70 },
            { cx: 100, cy: 90 }, { cx: 90, cy: 80 }, { cx: 110, cy: 80 },
          ].map((pos, i) => (
            <motion.circle
              key={i}
              cx={pos.cx} cy={pos.cy} r="4"
              fill="#5b8dad"
              initial={{ opacity: 0, scale: 0 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.5 + i * 0.15, type: 'spring', stiffness: 300 }}
            />
          ))}
          {/* Connection lines between nodes */}
          {[
            [85, 70, 115, 70], [85, 70, 100, 90], [115, 70, 100, 90],
            [90, 80, 110, 80], [90, 80, 100, 90],
          ].map(([x1, y1, x2, y2], i) => (
            <motion.line
              key={`l${i}`}
              x1={x1} y1={y1} x2={x2} y2={y2}
              stroke="#5b8dad" strokeWidth="1" strokeLinecap="round"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 0.5 }}
              transition={{ delay: 1 + i * 0.1, duration: 0.4 }}
            />
          ))}
          {/* Sparkle effect */}
          {[0, 72, 144, 216, 288].map((angle, i) => (
            <motion.circle
              key={`s${i}`}
              cx={100 + 55 * Math.cos((angle * Math.PI) / 180)}
              cy={80 + 55 * Math.sin((angle * Math.PI) / 180)}
              r="2"
              fill="#e8a44a"
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 1, 0] }}
              transition={{ delay: 1.5 + i * 0.2, duration: 1.5, repeat: Infinity }}
            />
          ))}
        </svg>
      </motion.div>

      <motion.p
        className="sf1__bluecore-voice sf1__bluecore-voice--first"
        initial={{ opacity: 0, y: 10 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.2, duration: 0.8 }}
      >
        "我好像...越来越能认出东西了！"
      </motion.p>

      <motion.p
        className="sf1__bluecore-voice"
        initial={{ opacity: 0, y: 10 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ delay: 2, duration: 0.8 }}
      >
        "那些形状不再只是线条，它们有了意义。"
      </motion.p>

      <motion.div
        className="sf1__result-divider"
        initial={{ scaleX: 0 }}
        whileInView={{ scaleX: 1 }}
        transition={{ delay: 2.8, duration: 0.6, ease: 'easeOut' }}
      />

      <motion.div
        className="sf1__kp2-status"
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        transition={{ delay: 3.2, duration: 0.6 }}
      >
        <span className="sf1__kp2-status-label">模式识别模块</span>
        <span className="sf1__module-status sf1__module-status--init">在线（特征提取已激活）</span>
      </motion.div>

      <motion.p
        className="sf1__desc"
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        transition={{ delay: 3.8, duration: 0.6 }}
        style={{ color: 'rgba(26,26,46,0.45)', fontSize: '0.9rem' }}
      >
        ↓ 继续滚动，探索下一个知识点
      </motion.p>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  KP6 Game — waste classification trainer                            */
/* ------------------------------------------------------------------ */
function KP6Game({ onComplete }: { onComplete: () => void }) {
  return <KP6ClassificationGame onComplete={onComplete} />
}

/* ------------------------------------------------------------------ */
/*  KP6 Result page — basic classification ability enabled             */
/* ------------------------------------------------------------------ */
function KP6ResultPage() {
  return (
    <div className="sf1__result">
      <motion.div
        className="sf1__svg-wrap"
        initial={{ opacity: 0, scale: 0.8 }}
        whileInView={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.8 }}
      >
        <svg viewBox="0 0 200 200" className="sf1__svg sf1__svg--small" fill="none">
          {/* Classification boxes */}
          <motion.rect
            x="30" y="60" width="60" height="50" rx="6"
            fill="none" stroke="#5b8dad" strokeWidth="2"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.8 }}
          />
          <motion.rect
            x="110" y="60" width="60" height="50" rx="6"
            fill="none" stroke="#7a9a6d" strokeWidth="2"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.8, delay: 0.2 }}
          />
          {/* Labels */}
          <motion.text
            x="60" y="90" textAnchor="middle"
            fill="#5b8dad" fontSize="10" fontWeight="bold"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.8 }}
          >
            可回收
          </motion.text>
          <motion.text
            x="140" y="90" textAnchor="middle"
            fill="#7a9a6d" fontSize="10" fontWeight="bold"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.0 }}
          >
            危险废料
          </motion.text>
          {/* Items flowing into boxes */}
          {[0, 1, 2].map((i) => (
            <motion.circle
              key={`item-l-${i}`}
              cx={45 + i * 15} cy={40}
              r="5" fill="#5b8dad"
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.2 + i * 0.2, type: 'spring', stiffness: 200 }}
            />
          ))}
          {[0, 1].map((i) => (
            <motion.circle
              key={`item-r-${i}`}
              cx={130 + i * 20} cy={40}
              r="5" fill="#7a9a6d"
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.8 + i * 0.2, type: 'spring', stiffness: 200 }}
            />
          ))}
          {/* Checkmark */}
          <motion.path
            d="M85 145 L95 158 L120 130"
            fill="none" stroke="#e8a44a" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ delay: 2.2, duration: 0.6 }}
          />
        </svg>
      </motion.div>

      <motion.p
        className="sf1__bluecore-voice sf1__bluecore-voice--first"
        initial={{ opacity: 0, y: 10 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.2, duration: 0.8 }}
      >
        "我可以分辨了……可回收的和危险的，不再混在一起。"
      </motion.p>

      <motion.p
        className="sf1__bluecore-voice"
        initial={{ opacity: 0, y: 10 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ delay: 2, duration: 0.8 }}
      >
        "谢谢你教我，学徒。你的示范让我学会了分类。"
      </motion.p>

      <motion.div
        className="sf1__result-divider"
        initial={{ scaleX: 0 }}
        whileInView={{ scaleX: 1 }}
        transition={{ delay: 2.8, duration: 0.6, ease: 'easeOut' }}
      />

      <motion.div
        className="sf1__kp2-status"
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        transition={{ delay: 3.2, duration: 0.8 }}
      >
        <p style={{ fontWeight: 600, color: '#5b8dad' }}>蓝核状态更新</p>
        <p style={{ marginTop: '0.5rem' }}>
          分类能力：<span style={{ color: 'rgba(26,26,46,0.35)', textDecoration: 'line-through' }}>无</span>{' '}
          → <span style={{ color: '#7a9a6d', fontWeight: 600 }}>基础分类已启用</span>
        </p>
      </motion.div>

      <motion.p
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        transition={{ delay: 3.8, duration: 0.6 }}
        style={{ color: 'rgba(26,26,46,0.45)', fontSize: '0.9rem' }}
      >
        ↓ 继续滚动，探索下一个知识点
      </motion.p>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Inline SVG micro-components for Pages 1 & 2                        */
/* ------------------------------------------------------------------ */

/** Glowing blue core dot with pulse animation */
function BlueCoreGlow() {
  return (
    <svg viewBox="0 0 200 200" className="sf1__svg sf1__svg--small" fill="none">
      <motion.circle
        cx="100" cy="100" r="6"
        fill="#5b8dad"
        initial={{ opacity: 0, scale: 0 }}
        animate={{ opacity: [0, 1, 0.7, 1], scale: [0, 1.2, 1, 1] }}
        transition={{ duration: 2, ease: 'easeOut' }}
      />
      <motion.circle
        cx="100" cy="100" r="20"
        fill="none" stroke="#5b8dad" strokeWidth="1"
        initial={{ opacity: 0, scale: 0.5 }}
        animate={{ opacity: [0, 0.4, 0.15, 0.4], scale: [0.5, 1.2, 1, 1.2] }}
        transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.circle
        cx="100" cy="100" r="40"
        fill="none" stroke="#5b8dad" strokeWidth="0.5"
        initial={{ opacity: 0, scale: 0.5 }}
        animate={{ opacity: [0, 0.2, 0.05, 0.2], scale: [0.5, 1.3, 1, 1.3] }}
        transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
      />
    </svg>
  )
}

/** Module status panel showing 4 offline modules */
function ModulePanel() {
  const modules = [
    { name: '感知模块', icon: '👁' },
    { name: '理解模块', icon: '🧠' },
    { name: '学习模块', icon: '📚' },
    { name: '决策模块', icon: '⚡' },
  ]
  return (
    <div className="sf1__module-panel">
      {modules.map((mod, i) => (
        <motion.div
          key={mod.name}
          className="sf1__module-row"
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: i * 0.3, duration: 0.5 }}
        >
          <span className="sf1__module-icon">{mod.icon}</span>
          <span className="sf1__module-name">{mod.name}</span>
          <span className="sf1__module-status sf1__module-status--offline">离线</span>
        </motion.div>
      ))}
    </div>
  )
}

function CompareBoard({
  leftLabel,
  leftTitle,
  leftItems,
  rightLabel,
  rightTitle,
  rightItems,
}: {
  leftLabel: string
  leftTitle: string
  leftItems: string[]
  rightLabel: string
  rightTitle: string
  rightItems: string[]
}) {
  return (
    <div className="sf1__compare-grid">
      <div className="sf1__compare-card">
        <p className="sf1__compare-label">{leftLabel}</p>
        <h3 className="sf1__compare-title">{leftTitle}</h3>
        <ul className="sf1__compare-list">
          {leftItems.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>

      <div className="sf1__compare-card sf1__compare-card--accent">
        <p className="sf1__compare-label">{rightLabel}</p>
        <h3 className="sf1__compare-title">{rightTitle}</h3>
        <ul className="sf1__compare-list">
          {rightItems.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
    </div>
  )
}

function TagRow({ items }: { items: string[] }) {
  return (
    <div className="sf1__tag-row">
      {items.map((item) => (
        <span key={item} className="sf1__tag">
          {item}
        </span>
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  KP data — 7 knowledge points                                       */
/* ------------------------------------------------------------------ */
const KP_GROUPS: KPGroup[] = [
  /* ── KP1 什么是智能 ─────────────────────────────────────────────── */
  {
    label: 'KP1',
    pages: [
      /* ── Page 1: 蓝核首次通电 ──────────────────────────────────── */
      {
        bg: BG.paper,
        elements: [
          <p className="sf1__eyebrow" key="eyebrow1">Repair Log 01</p>,
          <BlueCoreGlow key="glow1" />,
          <h2 className="sf1__title" key="t1-1">蓝核修复记录</h2>,
          <p className="sf1__desc" key="d1-1">
            蓝核已经重新通电，但智能核心仍然裂成四块。接下来的任务，是把它一块一块重新唤醒。
          </p>,
          <div className="sf1__definition" key="def1">
            目标：找回感知、理解、学习、决策四个关键模块
          </div>,
          <p className="sf1__bluecore-voice" key="v1-1">
            "我好像醒了……但脑海里还缺了很多东西。"
          </p>,
        ],
      },

      /* ── Page 2: 自检结果 ──────────────────────────────────────── */
      {
        bg: BG.warm,
        elements: [
          <p className="sf1__eyebrow" key="eyebrow2">System Check</p>,
          <h2 className="sf1__title" key="t2-1">修复前状态检查</h2>,
          <ModulePanel key="panel2" />,
          <p className="sf1__bluecore-voice" key="v2-1">
            "四个模块都还没有亮起来……我只能勉强维持清醒。"
          </p>,
          <p className="sf1__desc" key="d2-1" style={{ fontWeight: 600 }}>
            学徒，要真正修好蓝核，得先理解：什么是智能？
          </p>,
        ],
      },

      /* ── Page 3: 石头类比 + 感知 ───────────────────────────────── */
      {
        bg: BG.soft,
        elements: [
          <h2 className="sf1__title" key="t3-1">路上的石头</h2>,
          <p className="sf1__desc" key="d3-1">
            想象你走在路上，前方有一块石头——
          </p>,
          <div className="sf1__svg-wrap" key="svg3">
            <PathScene showPath showPerson showStone />
          </div>,
          <div className="sf1__svg-wrap" key="svg3b">
            <EyeRays showEye showRays />
          </div>,
          <p className="sf1__desc" key="d3-2">
            你的<strong>眼睛</strong>看到了它。这就是<strong>感知</strong>。
          </p>,
          <div className="sf1__definition" key="def3">
            感知 = 接收外部世界的信息
          </div>,
        ],
      },

      /* ── Page 4: 理解 ──────────────────────────────────────────── */
      {
        bg: BG.paper,
        elements: [
          <h2 className="sf1__title" key="t4-1">这是什么？</h2>,
          <p className="sf1__desc" key="d4-1">
            看到石头之后，你的大脑开始分析——
          </p>,
          <div className="sf1__svg-wrap" key="svg4">
            <ThoughtBubble showBubble showDanger />
          </div>,
          <p className="sf1__desc" key="d4-2">
            大脑判断：<strong>这块石头可能会绊倒你！</strong>
          </p>,
          <div className="sf1__definition" key="def4">
            理解 = 分析信息，判断它意味着什么
          </div>,
        ],
      },

      /* ── Page 5: 学习 ──────────────────────────────────────────── */
      {
        bg: BG.mist,
        elements: [
          <h2 className="sf1__title" key="t5-1">上次被绊倒的记忆</h2>,
          <p className="sf1__desc" key="d5-1">
            为什么你知道石头危险？因为你想起了上次的经历……
          </p>,
          <div className="sf1__svg-wrap" key="svg5">
            <FlashbackTrip showFrame showTrip />
          </div>,
          <p className="sf1__desc" key="d5-2">
            从过去的经验中，你积累了知识。这就是<strong>学习</strong>。
          </p>,
          <div className="sf1__definition" key="def5">
            学习 = 从经验中积累知识
          </div>,
        ],
      },

      /* ── Page 6: 决策 ──────────────────────────────────────────── */
      {
        bg: BG.soft,
        elements: [
          <h2 className="sf1__title" key="t6-1">怎么办？</h2>,
          <p className="sf1__desc" key="d6-1">
            你已经看到了石头、知道它危险、记得上次的教训。现在——
          </p>,
          <div className="sf1__svg-wrap" key="svg6">
            <DetourArrow showArrow showPersonFollowing />
          </div>,
          <p className="sf1__desc" key="d6-2">
            你决定<strong>绕开走</strong>。这就是<strong>决策</strong>。
          </p>,
          <div className="sf1__definition" key="def6">
            决策 = 根据信息和经验，选择最佳行动
          </div>,
        ],
      },

      /* ── Page 7: 智能循环总结 ──────────────────────────────────── */
      {
        bg: BG.warm,
        elements: [
          <h2 className="sf1__title" key="t7-1">这就是智能</h2>,
          <p className="sf1__desc" key="d7-1">
            从看见石头，到绕开走——你经历了一个完整的循环。
          </p>,
          <div className="sf1__svg-wrap" key="svg7">
            <CycleDiagram visibleNodes={4} showLoop />
          </div>,
          <div className="sf1__definition sf1__definition--highlight" key="def7">
            智能 = 感知 → 理解 → 学习 → 决策 的循环
          </div>,
          <p className="sf1__bluecore-voice" key="v7-1">
            "原来这四块碎片，就是智能的本质……"
          </p>,
        ],
      },

      /* ── Page 8: 游戏页 — 拖拽旧日志到模块槽位 ────────────────── */
      {
        bg: BG.soft,
        elements: [],
        pageType: 'game',
      },

      /* ── Page 9: 结果页 — 模块初始化 + 蓝核第一句话 ────────────── */
      {
        bg: BG.paper,
        elements: [],
        pageType: 'result',
      },
    ],
  },

  /* ── KP2 什么是AI ───────────────────────────────────────────────── */
  {
    label: 'KP2',
    pages: [
      /* ── KP2 Page 1: 蓝核的疑问 ─────────────────────────────────── */
      {
        bg: BG.paper,
        elements: [
          <p className="sf1__eyebrow" key="eyebrow-kp2">Identity Check</p>,
          <BlueCoreGlow key="glow-kp2" />,
          <h2 className="sf1__title" key="t-kp2-1">蓝核的第一个问题</h2>,
          <p className="sf1__bluecore-voice" key="v-kp2-1">
            "我已经会感觉、会判断……那我到底算什么？"
          </p>,
          <p className="sf1__desc" key="d-kp2-1">
            我们刚刚修好了“智能”的四个核心环节，但这还不等于回答完问题。
            接下来，要帮蓝核确认它为什么会被称作 AI。
          </p>,
          <p className="sf1__desc" key="d-kp2-2" style={{ fontWeight: 600 }}>
            学徒，要回答蓝核的问题，你需要先了解——什么是 AI？
          </p>,
        ],
      },

      /* ── KP2 Page 2: AI 的定义 + 举例 ───────────────────────────── */
      {
        bg: BG.warm,
        elements: [
          <h2 className="sf1__title" key="t-kp2-2">AI = 人造的智能</h2>,
          <div className="sf1__definition" key="def-kp2">
            人工智能（Artificial Intelligence）= 由人类创造的、能够模拟智能行为的系统
          </div>,
          <p className="sf1__desc" key="d-kp2-2">
            其实 AI 就在你身边，每天都在帮你做事——
          </p>,
          <div className="sf1__svg-wrap" key="svg-kp2-ex">
            <AIExamplesGrid visibleCount={4} />
          </div>,
          <p className="sf1__desc" key="d-kp2-3">
            这些都是 AI。它们从数据中<strong>学习</strong>，做出<strong>判断</strong>。
          </p>,
        ],
      },

      /* ── KP2 Page 3: AI vs 人类思考方式对比 ─────────────────────── */
      {
        bg: BG.paper,
        elements: [
          <h2 className="sf1__title" key="t-kp2-3">AI 和人类，想问题的方式不一样</h2>,
          <p className="sf1__desc" key="d-kp2-4">
            人类靠<strong>直觉和经验</strong>思考，AI 靠<strong>数据和算法</strong>运转。
          </p>,
          <div className="sf1__svg-wrap" key="svg-kp2-brain">
            <BrainCompare showHuman showAI />
          </div>,
          <p className="sf1__desc" key="d-kp2-5">
            两者各有所长——AI 擅长处理海量数据，人类擅长创造和共情。
          </p>,
          <p className="sf1__bluecore-voice" key="v-kp2-3">
            "那我……算哪一种？"
          </p>,
        ],
      },

      /* ── KP2 Page 4: 游戏页 — 三选一投票 ────────────────────────── */
      {
        bg: BG.soft,
        elements: [],
        pageType: 'game' as const,
      },

      /* ── KP2 Page 5: 结果页 — 蓝核确认身份 ─────────────────────── */
      {
        bg: BG.paper,
        elements: [],
        pageType: 'result' as const,
      },
    ],
  },

  /* ── KP3 AI vs 自动化 ──────────────────────────────────────────── */
  {
    label: 'KP3',
    pages: [
      {
        bg: BG.paper,
        elements: [
          <h2 className="sf1__title" key="t3-1">实验室里的设备</h2>,
          <p className="sf1__desc" key="d3-1">
            蓝核环顾四周，实验室里散落着各种设备——有些是 AI，有些只是普通自动化装置。
          </p>,
          <p className="sf1__desc" key="d3-2">
            你能分辨哪些是真正具有智能的设备吗？
          </p>,
        ],
      },
      {
        bg: BG.warm,
        elements: [
          <h2 className="sf1__title" key="t3-2">自动运行，不一定是 AI</h2>,
          <p className="sf1__desc" key="d3-3">
            很多机器看起来都很聪明，因为它们会自己动、会自动运行。
            但<strong>会自动工作，不等于具备智能</strong>。
          </p>,
          <CompareBoard
            key="cmp3-traffic"
            leftLabel="普通自动化"
            leftTitle="普通红绿灯"
            leftItems={[
              '按照固定时间切换红灯和绿灯',
              '车再多也照常执行',
              '规则提前写好，不会自己调整',
            ]}
            rightLabel="真正的 AI"
            rightTitle="智能交通灯"
            rightItems={[
              '读取实时车流数据',
              '会根据拥堵情况调整时长',
              '目标是让道路更顺畅',
            ]}
          />,
          <div className="sf1__definition sf1__definition--highlight" key="def3">
            自动化 = 按固定规则执行，AI = 能根据数据作出判断并适应变化
          </div>,
          <p className="sf1__bluecore-voice" key="v3-1">
            "所以，关键不是它会不会动，而是它会不会根据信息改变自己的判断。"
          </p>,
        ],
      },
      {
        bg: BG.soft,
        elements: [
          <h2 className="sf1__title" key="t3-3">规则驱动 vs 数据驱动</h2>,
          <p className="sf1__desc" key="d3-4">
            判断一个系统是不是 AI，可以先问自己两个问题：
            它是在照着规则执行，还是在根据数据判断？
          </p>,
          <CompareBoard
            key="cmp3-core"
            leftLabel="自动化"
            leftTitle="规则驱动"
            leftItems={[
              '人提前把流程一条条写好',
              '遇到情况就照规则执行',
              '不会越用越聪明',
            ]}
            rightLabel="AI"
            rightTitle="数据驱动"
            rightItems={[
              '先接收数据和输入',
              '从样本里学会规律',
              '面对新情况也能作近似判断',
            ]}
          />,
          <p className="sf1__desc" key="d3-5">
            现在，帮蓝核识别这些设备。找出真正属于它的智能终端，把它们接回系统。
          </p>,
        ],
      },
      {
        bg: BG.soft,
        elements: [],
        pageType: 'game' as const,
      },
      {
        bg: BG.paper,
        elements: [],
        pageType: 'result' as const,
      },
    ],
  },

  /* ── KP4 感知 ───────────────────────────────────────────────────── */
  {
    label: 'KP4',
    pages: [
      /* ── KP4 Page 1: 蓝核还是"瞎的" ───────────────────────────── */
      {
        bg: BG.paper,
        elements: [
          <p className="sf1__eyebrow" key="eyebrow-kp4">Perception Repair</p>,
          <BlueCoreGlow key="glow-kp4" />,
          <h2 className="sf1__title" key="t-kp4-1">蓝核还是“看不见”</h2>,
          <p className="sf1__bluecore-voice" key="v-kp4-1">
            "我能思考，但世界还没有真正传进来。"
          </p>,
          <p className="sf1__desc" key="d-kp4-1">
            蓝核已经恢复了智能核心、确认了自己的身份，也识别了周围哪些设备更聪明。
          </p>,
          <p className="sf1__desc" key="d-kp4-2">
            可如果没有感知通道，它依然像隔着一层玻璃站在世界外面：
            有大脑，却收不到外面的信息。
          </p>,
          <div className="sf1__definition" key="def-kp4-intro">
            感知 = 把现实世界转成 AI 能处理的数据入口
          </div>,
        ],
      },

      /* ── KP4 Page 2: AI看到的不是画面 ──────────────────────────── */
      {
        bg: BG.soft,
        elements: [
          <h2 className="sf1__title" key="t-kp4-2">AI "看"到的不是画面</h2>,
          <p className="sf1__desc" key="d-kp4-4">
            人类看到的是色彩、形状和场景——
          </p>,
          <p className="sf1__desc" key="d-kp4-5">
            但 AI 看到的，是<strong>数字</strong>和<strong>坐标</strong>。
          </p>,
          <div className="sf1__definition" key="def-kp4-1">
            图像 → 像素矩阵（每个点 = 一组 RGB 数值）
          </div>,
          <div className="sf1__definition" key="def-kp4-2">
            声音 → 频率波形（每一帧 = 一串振幅数字）
          </div>,
          <p className="sf1__desc" key="d-kp4-6">
            对 AI 来说，<strong>一切感知都是数据转换</strong>：把现实世界变成数字信号。
          </p>,
        ],
      },

      /* ── KP4 Page 3: 视觉/听觉/动作感知分类 ───────────────────── */
      {
        bg: BG.warm,
        elements: [
          <h2 className="sf1__title" key="t-kp4-3">三种感知通道</h2>,
          <p className="sf1__desc" key="d-kp4-7">
            AI 通过不同的传感器来感知不同类型的信息——
          </p>,
          <div className="sf1__svg-wrap" key="svg-kp4-sensors">
            <SensorTypes visibleCount={3} />
          </div>,
          <div className="sf1__definition sf1__definition--highlight" key="def-kp4-3">
            AI 的感知 = 通过传感器将现实世界转换为数字信号
          </div>,
          <p className="sf1__desc" key="d-kp4-8">
            现在，让我们帮蓝核修复视觉通道——用摄像头让它"看见"你。
          </p>,
        ],
      },

      /* ── KP4 Page 4: 游戏页 — 摄像头感知体验 ─────────────────── */
      {
        bg: BG.soft,
        elements: [],
        pageType: 'game' as const,
      },

      /* ── KP4 Page 5: 结果页 — 感知模块上线 ────────────────────── */
      {
        bg: BG.paper,
        elements: [],
        pageType: 'result' as const,
      },
    ],
  },

  /* ── KP5 模式识别 ───────────────────────────────────────────────── */
  {
    label: 'KP5',
    pages: [
      /* ── KP5 Page 1: 蓝核能看到但认不出 ─────────────────────────── */
      {
        bg: BG.warm,
        elements: [
          <h2 className="sf1__title" key="t5-1">看到了，但认不出</h2>,
          <p className="sf1__bluecore-voice" key="v5-1">
            "我能看到了……但这些都是什么？"
          </p>,
          <p className="sf1__desc" key="d5-1">
            蓝核的感知模块已经上线，它可以接收视觉信号了。
            但它看到的只是一堆像素、线条和颜色——完全无法理解这些图像代表什么。
          </p>,
          <p className="sf1__desc" key="d5-2" style={{ fontStyle: 'italic', opacity: 0.7 }}>
            就像一个刚睁开眼的婴儿，看到一切却认不出任何东西。
          </p>,
        ],
      },

      /* ── KP5 Page 2: 什么是模式识别 ──────────────────────────────── */
      {
        bg: BG.paper,
        elements: [
          <h2 className="sf1__title" key="t5-2">模式识别：从样本中学特征</h2>,
          <p className="sf1__desc" key="d5-3">
            要让 AI "认出"东西，就需要<strong>模式识别</strong>——
            从大量样本中找出共同的特征和规律。
          </p>,
          <div className="sf1__definition" key="def5">
            模式识别 = 从数据中发现规律，提取共同特征，从而识别新事物
          </div>,
          <p className="sf1__desc" key="d5-4">
            AI 不是记住每一张图片，而是学会<strong>什么特征</strong>代表了什么东西。
            比如：四条腿 + 尾巴 + 毛茸茸 → 可能是猫或狗。
          </p>,
        ],
      },

      /* ── KP5 Page 3: 类比——学认字 ────────────────────────────────── */
      {
        bg: BG.soft,
        elements: [
          <h2 className="sf1__title" key="t5-3">类比：你是怎么学认字的？</h2>,
          <p className="sf1__desc" key="d5-5">
            想想你小时候学认字的过程——
          </p>,
          <p className="sf1__desc" key="d5-6">
            老师不会只给你看一个"猫"字。你会看到很多很多不同写法的"猫"字，
            有的大、有的小、有的潦草、有的工整。看得多了，你就知道"猫"字长什么样了。
          </p>,
          <p className="sf1__desc" key="d5-7" style={{ fontWeight: 600, color: '#5b8dad' }}>
            AI 学习识别事物的过程也是一样的——看足够多的样本，找到共同模式。
          </p>,
        ],
      },

      /* ── KP5 Page 4: 游戏页 — Quick Draw 占位 ───────────────────── */
      {
        bg: BG.soft,
        elements: [],
        pageType: 'game' as const,
      },

      /* ── KP5 Page 5: 结果页 — 模式识别模块上线 ─────────────────── */
      {
        bg: BG.paper,
        elements: [],
        pageType: 'result' as const,
      },
    ],
  },

  /* ── KP6 分类 ───────────────────────────────────────────────────── */
  {
    label: 'KP6',
    pages: [
      /* ── KP6 Page 1: 火星基地废料处理中心堆满物资 ─────────────── */
      {
        bg: BG.warm,
        elements: [
          <h2 className="sf1__title" key="t6-1">废料处理中心</h2>,
          <p className="sf1__bluecore-voice" key="v6-1">
            "基地废料堆满了……但哪些能回收？哪些是危险废料？我分不清。"
          </p>,
          <p className="sf1__desc" key="d6-1">
            火星基地的废料处理中心堆满了各种物资——
            金属碎片、化学容器、电子元件、废弃燃料……
          </p>,
          <p className="sf1__desc" key="d6-2">
            它们需要被分成<strong>"可回收"</strong>和<strong>"危险废料"</strong>两类。
            但蓝核做不到——它还没有分类能力。
          </p>,
          <p className="sf1__desc" key="d6-3" style={{ fontStyle: 'italic', opacity: 0.7 }}>
            学徒，蓝核需要你来训练它。
          </p>,
        ],
      },

      /* ── KP6 Page 2: 分类流程 ────────────────────────────────────── */
      {
        bg: BG.paper,
        elements: [
          <h2 className="sf1__title" key="t6-4">分类是怎么学会的？</h2>,
          <p className="sf1__desc" key="d6-4">
            AI 学习分类的过程，其实和人类很像——
          </p>,
          <div className="sf1__definition" key="def6-flow" style={{ lineHeight: 2 }}>
            收集带标签的数据 → 训练 → 学会规律 → 对新数据自动分类
          </div>,
          <p className="sf1__desc" key="d6-5">
            你给蓝核看足够多的"可回收"和"危险废料"的例子，它就能自己学会判断。
          </p>,
          <div className="sf1__definition sf1__definition--highlight" key="def6">
            分类 = 根据特征将数据归入预设类别
          </div>,
        ],
      },

      /* ── KP6 Page 3: 置信度概念 ──────────────────────────────────── */
      {
        bg: BG.soft,
        elements: [
          <h2 className="sf1__title" key="t6-7">置信度：AI 有多"确定"？</h2>,
          <p className="sf1__desc" key="d6-7">
            AI 分类时，不是简单地说"是"或"不是"——
            它会给出一个<strong>置信度</strong>，表示自己有多确定。
          </p>,
          <div className="sf1__definition" key="def6-conf">
            置信度 = AI 对自己判断结果的确定程度（0% ~ 100%）
          </div>,
          <p className="sf1__desc" key="d6-8">
            比如蓝核看到一个金属罐，它可能说：
            "我 92% 确定这是可回收物。"
          </p>,
          <p className="sf1__desc" key="d6-9">
            训练数据越多、越准确，蓝核的置信度就越高，分类也越可靠。
          </p>,
          <p className="sf1__desc" key="d6-10" style={{ fontWeight: 600, color: '#5b8dad' }}>
            现在，让我们来训练蓝核吧——你来当它的分类老师！
          </p>,
        ],
      },

      /* ── KP6 Page 4: 游戏页 — 废料分类训练师 ─────────────────── */
      {
        bg: BG.soft,
        elements: [],
        pageType: 'game' as const,
      },

      /* ── KP6 Page 5: 结果页 — 基础分类能力启用 ────────────────── */
      {
        bg: BG.paper,
        elements: [],
        pageType: 'result' as const,
      },
    ],
  },

  /* ── KP7 从数据中学习 ──────────────────────────────────────────── */
  {
    label: 'KP7',
    pages: [
      {
        bg: BG.paper,
        elements: [
          <h2 className="sf1__title" key="t7-1">为什么蓝核还是"笨"的？</h2>,
          <p className="sf1__desc" key="d7-1">
            蓝核已经能感知、能识别、能分类了——但它依然犯很多错误。为什么？
          </p>,
          <p className="sf1__desc" key="d7-2">
            因为它还缺少最关键的东西：足够多的、高质量的数据。
          </p>,
        ],
      },
      {
        bg: BG.soft,
        elements: [
          <h2 className="sf1__title" key="t7-2">传统程序和 AI，学东西的方式不一样</h2>,
          <p className="sf1__desc" key="d7-3">
            传统程序通常靠人把规则一条条写进去，而 AI 则要从大量数据里自己找规律。
          </p>,
          <CompareBoard
            key="cmp7-learn"
            leftLabel="传统程序"
            leftTitle="规则先写好"
            leftItems={[
              '程序员告诉它：遇到 A 就做 B',
              '超出规则范围就容易出错',
              '重点是流程固定、结果稳定',
            ]}
            rightLabel="AI"
            rightTitle="从数据里学习"
            rightItems={[
              '先看很多样本和例子',
              '自己总结哪些特征最重要',
              '见过越多，判断通常越稳',
            ]}
          />,
          <p className="sf1__bluecore-voice" key="v7-1">
            "原来我不是缺少命令，而是缺少能让我学习的材料。"
          </p>,
        ],
      },
      {
        bg: BG.warm,
        elements: [
          <h2 className="sf1__title" key="t7-3">数据要多，也要好</h2>,
          <p className="sf1__desc" key="d7-4">
            只给 AI 一点点样本，它学到的规律会很片面。只给它单一、错误的数据，它学到的规律也会歪掉。
          </p>,
          <TagRow key="tags7" items={['多样', '准确', '全面']} />,
          <div className="sf1__definition sf1__definition--highlight" key="def7-2">
            数据是 AI 的教材。教材越丰富、越可靠，AI 的判断就越稳。
          </div>,
          <p className="sf1__desc" key="d7-5">
            比如只看过红苹果，就不容易认出绿苹果；只见过白天道路，就不擅长处理夜间环境。
          </p>,
        ],
      },
      {
        bg: BG.paper,
        elements: [
          <h2 className="sf1__title" key="t7-4">Lesson 1 完成：蓝核已经醒来</h2>,
          <div className="sf1__definition" key="def7">
            数据 = AI 的学习材料。没有数据，AI 就无法真正学会新东西。
          </div>,
          <p className="sf1__summary" key="sum7">
            蓝核综合状态：低功耗运行。它已经能感知、识别、基础分类，但仍然需要更多训练数据来继续成长。
          </p>,
          <p className="sf1__bluecore-voice" key="v7-2">
            "我明白了……我需要更多的数据，更多的学习。至少现在，我已经醒了。"
          </p>,
          <p className="sf1__desc" key="d7-3" style={{ fontWeight: 600, color: '#5b8dad' }}>
            Lesson 2 预告：下一段旅程里，我们要解决的是蓝核到底如何真正“学会学习”。
          </p>,
        ],
      },
    ],
  },
]

/* ── Flatten pages for fullpage.js (with KP index tracking) ───────── */
interface FlatPage extends PageData {
  kpIndex: number
  pageIndexInKP: number
  totalPagesInKP: number
}

const flatPages: FlatPage[] = KP_GROUPS.flatMap((kp, kpIdx) =>
  kp.pages.map((page, pageIdx) => ({
    ...page,
    kpIndex: kpIdx,
    pageIndexInKP: pageIdx,
    totalPagesInKP: kp.pages.length,
  })),
)

/** First section index for each KP */
const kpStartIndices: number[] = []
let acc = 0
for (const kp of KP_GROUPS) {
  kpStartIndices.push(acc)
  acc += kp.pages.length
}

/* ------------------------------------------------------------------ */
/*  KP navigation (right-top, horizontal, clickable)                   */
/* ------------------------------------------------------------------ */
function KPIndicator({
  activeKP,
  onClickKP,
}: {
  activeKP: number
  onClickKP: (kpIdx: number) => void
}) {
  return (
    <div className="sf1__kp-nav">
      {KP_GROUPS.map((kp, i) => (
        <button
          key={kp.label}
          className={`sf1__kp-dot${i === activeKP ? ' sf1__kp-dot--active' : ''}`}
          onClick={() => onClickKP(i)}
          title={kp.label}
        >
          <span className="sf1__kp-label">{kp.label}</span>
        </button>
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Current KP page indicator (right-middle, vertical)                 */
/* ------------------------------------------------------------------ */
function KPPageIndicator({
  activeKP,
  currentPage,
  totalPages,
  onClickPage,
}: {
  activeKP: number
  currentPage: number
  totalPages: number
  onClickPage: (pageIdx: number) => void
}) {
  return (
    <div className="sf1__page-indicator" aria-label={`当前 ${KP_GROUPS[activeKP]?.label ?? ''} 页进度`}>
      <div className="sf1__page-indicator-meta">
        <span className="sf1__page-indicator-kp">{KP_GROUPS[activeKP]?.label}</span>
        <span className="sf1__page-indicator-count">{currentPage + 1} / {totalPages}</span>
      </div>

      <div className="sf1__page-indicator-track">
        {Array.from({ length: totalPages }, (_, i) => (
          <button
            key={i}
            type="button"
            className={`sf1__page-dot${i < currentPage ? ' sf1__page-dot--done' : ''}${i === currentPage ? ' sf1__page-dot--active' : ''}`}
            onClick={() => onClickPage(i)}
            aria-label={`跳转到 ${KP_GROUPS[activeKP]?.label ?? '当前知识点'} 第 ${i + 1} 页`}
          >
            <span className="sf1__page-dot-label">P{i + 1}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Step progress dots (bottom center)                                 */
/* ------------------------------------------------------------------ */
function StepDots({ total, current }: { total: number; current: number }) {
  return (
    <div className="sf1__steps">
      {Array.from({ length: total }, (_, i) => (
        <div
          key={i}
          className={`sf1__step-dot${i < current ? ' sf1__step-dot--done' : ''}${i === current ? ' sf1__step-dot--next' : ''}`}
        />
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  CenteredContent (spring-based vertical centering)                  */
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
    <motion.div className="sf1__content" style={{ top: smoothY }} ref={innerRef}>
      {children}
    </motion.div>
  )
}

/* ------------------------------------------------------------------ */
/*  Root                                                               */
/* ------------------------------------------------------------------ */
export default function ScriptF1() {
  const [activeSection, setActiveSection] = useState(0)
  const [steps, setSteps] = useState<number[]>(() => flatPages.map(() => 0))
  const [gameComplete, setGameComplete] = useState(false)
  const [voteComplete, setVoteComplete] = useState(false)
  const [kp3GameComplete, setKp3GameComplete] = useState(false)
  const [kp4GameComplete, setKp4GameComplete] = useState(false)
  const [kp5GameComplete, setKp5GameComplete] = useState(false)
  const [kp6GameComplete, setKp6GameComplete] = useState(false)
  const fpRef = useRef<fullpage | null>(null)
  const throttleRef = useRef(false)
  const gameCompleteRef = useRef(gameComplete)
  gameCompleteRef.current = gameComplete
  const voteCompleteRef = useRef(voteComplete)
  voteCompleteRef.current = voteComplete
  const kp3GameCompleteRef = useRef(kp3GameComplete)
  kp3GameCompleteRef.current = kp3GameComplete
  const kp4GameCompleteRef = useRef(kp4GameComplete)
  kp4GameCompleteRef.current = kp4GameComplete
  const kp5GameCompleteRef = useRef(kp5GameComplete)
  kp5GameCompleteRef.current = kp5GameComplete
  const kp6GameCompleteRef = useRef(kp6GameComplete)
  kp6GameCompleteRef.current = kp6GameComplete

  const activeKP = flatPages[activeSection]?.kpIndex ?? 0
  const currentPage = flatPages[activeSection]
  const currentStep = steps[activeSection]
  const totalElements = currentPage?.elements.length ?? 0
  const currentKPPage = currentPage?.pageIndexInKP ?? 0
  const currentKPTotalPages = currentPage?.totalPagesInKP ?? 0

  /* -- fullpage.js init -- */
  const onAfterLoad = useCallback((_origin: unknown, destination: { index: number }) => {
    setActiveSection(destination.index)
  }, [])

  useEffect(() => {
    fpRef.current = new fullpage('#sf1-fullpage', {
      licenseKey: 'gplv3-license',
      autoScrolling: true,
      scrollOverflow: false,
      scrollingSpeed: 700,
      afterLoad: onAfterLoad,
      onLeave: (origin: { index: number }, _destination: { index: number }, direction: string) => {
        const sectionIndex = origin.index
        const page = flatPages[sectionIndex]

        // Game page: block leaving until game is complete
        if (page.pageType === 'game') {
          const isKP2 = page.kpIndex === 1
          const isKP3 = page.kpIndex === 2
          const isKP4 = page.kpIndex === 3
          const isKP5 = page.kpIndex === 4
          const isKP6 = page.kpIndex === 5
          if (isKP2) {
            if (!voteCompleteRef.current) return false
          } else if (isKP3) {
            if (!kp3GameCompleteRef.current) return false
          } else if (isKP4) {
            if (!kp4GameCompleteRef.current) return false
          } else if (isKP5) {
            if (!kp5GameCompleteRef.current) return false
          } else if (isKP6) {
            if (!kp6GameCompleteRef.current) return false
          } else {
            if (!gameCompleteRef.current) return false
          }
          return true
        }

        // Result page: always allow leaving
        if (page.pageType === 'result') {
          return true
        }

        // Story pages: block scroll-down until all steps revealed
        const total = page.elements.length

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

  /* -- Wheel handler for step progression -- */
  useEffect(() => {
    function onWheel(e: WheelEvent) {
      if (throttleRef.current) return

      // Skip stepping on game and result pages
      const page = flatPages[activeSection]
      if (page?.pageType === 'game' || page?.pageType === 'result') return

      const sectionIdx = activeSection
      const total = flatPages[sectionIdx]?.elements.length ?? 0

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

  /* -- KP dot click → jump to first section of that KP -- */
  const handleKPClick = useCallback((kpIdx: number) => {
    const targetSection = kpStartIndices[kpIdx]
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ;(fpRef.current as any)?.moveTo(targetSection + 1) // fullpage.js is 1-indexed
  }, [])

  const handleKPPageClick = useCallback((pageIdx: number) => {
    const targetSection = kpStartIndices[activeKP] + pageIdx
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ;(fpRef.current as any)?.moveTo(targetSection + 1)
  }, [activeKP])

  const handleGameComplete = useCallback(() => {
    setGameComplete(true)
  }, [])

  const handleVoteComplete = useCallback(() => {
    setVoteComplete(true)
  }, [])

  const handleKp3GameComplete = useCallback(() => {
    setKp3GameComplete(true)
  }, [])

  const handleKp4GameComplete = useCallback(() => {
    setKp4GameComplete(true)
  }, [])

  const handleKp5GameComplete = useCallback(() => {
    setKp5GameComplete(true)
  }, [])

  const handleKp6GameComplete = useCallback(() => {
    setKp6GameComplete(true)
  }, [])

  return (
    <div className="sf1">
      <div id="sf1-fullpage">
        {flatPages.map((page, pageIdx) => (
          <div
            key={pageIdx}
            className="section sf1__section"
            style={{ background: page.bg }}
          >
            {/* Game page */}
            {page.pageType === 'game' ? (
              page.kpIndex === 1 ? (
                <>
                  <VoteGame onComplete={handleVoteComplete} />
                  {voteComplete && (
                    <motion.p
                      className="sf1__scroll-hint"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 1 }}
                    >
                      ↓ 继续滚动
                    </motion.p>
                  )}
                </>
              ) : page.kpIndex === 2 ? (
                <>
                  <KP3Game onComplete={handleKp3GameComplete} />
                  {kp3GameComplete && (
                    <motion.p
                      className="sf1__scroll-hint"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 1 }}
                    >
                      ↓ 继续滚动
                    </motion.p>
                  )}
                </>
              ) : page.kpIndex === 3 ? (
                <>
                  <KP4Game onComplete={handleKp4GameComplete} />
                  {kp4GameComplete && (
                    <motion.p
                      className="sf1__scroll-hint"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 1 }}
                    >
                      ↓ 继续滚动
                    </motion.p>
                  )}
                </>
              ) : page.kpIndex === 4 ? (
                <>
                  <KP5Game onComplete={handleKp5GameComplete} />
                  {kp5GameComplete && (
                    <motion.p
                      className="sf1__scroll-hint"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 1 }}
                    >
                      ↓ 继续滚动
                    </motion.p>
                  )}
                </>
              ) : page.kpIndex === 5 ? (
                <>
                  <KP6Game onComplete={handleKp6GameComplete} />
                  {kp6GameComplete && (
                    <motion.p
                      className="sf1__scroll-hint"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 1 }}
                    >
                      ↓ 继续滚动
                    </motion.p>
                  )}
                </>
              ) : (
                <>
                  <DragGame onComplete={handleGameComplete} />
                  {gameComplete && (
                    <motion.p
                      className="sf1__scroll-hint"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 1 }}
                    >
                      ↓ 继续滚动
                    </motion.p>
                  )}
                </>
              )
            ) : page.pageType === 'result' ? (
              /* Result page */
              page.kpIndex === 1 ? <KP2ResultPage /> : page.kpIndex === 2 ? <KP3ResultPage /> : page.kpIndex === 3 ? <KP4ResultPage /> : page.kpIndex === 4 ? <KP5ResultPage /> : page.kpIndex === 5 ? <KP6ResultPage /> : <ResultPage />
            ) : (
              /* Story pages with step-based reveal */
              <>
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
                {pageIdx === activeSection && totalElements > 0 && (
                  <StepDots total={totalElements} current={currentStep} />
                )}
              </>
            )}
          </div>
        ))}
      </div>
      <KPIndicator activeKP={activeKP} onClickKP={handleKPClick} />
      <KPPageIndicator
        activeKP={activeKP}
        currentPage={currentKPPage}
        totalPages={currentKPTotalPages}
        onClickPage={handleKPPageClick}
      />
    </div>
  )
}
