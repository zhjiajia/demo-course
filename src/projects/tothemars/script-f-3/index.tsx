import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import fullpage from 'fullpage.js'
import 'fullpage.js/dist/fullpage.css'
import { AnimatePresence, motion, useMotionValue, useSpring } from 'motion/react'
import '../script-f-1/script-f-1.css'
import './script-f-3.css'

import KP4PoseGame from '../script-f-1/components/KP4PoseGame'
import KP5QuickDrawGame from '../script-f-1/components/KP5QuickDrawGame'

type GamePageType = 'game' | 'result'

interface PageData {
  bg: string
  elements: React.ReactNode[]
  pageType?: GamePageType
}

interface KPGroup {
  label: string
  pages: PageData[]
}

interface FlatPage extends PageData {
  kpIndex: number
  pageIndexInKP: number
  totalPagesInKP: number
}

type FullpageController = fullpage & {
  moveTo: (section: number) => void
}

interface ModuleLogCard {
  id: string
  text: string
  category: ModuleSlot
  hint: string
}

interface DeviceJudgeItem {
  id: string
  title: string
  subtitle: string
  detail: string
  answer: 'AI' | '自动化'
  explanation: string
}

interface WasteJudgeItem {
  id: string
  title: string
  summary: string
  answer: '可回收' | '危险废料'
  explanation: string
}

interface InfoCard {
  label: string
  title: string
  desc: string
}

type ModuleSlot = '感知' | '理解' | '学习' | '决策'

const BG = {
  paper: '#fbfdff',
  soft: '#f4f8fd',
  mist: '#eff4fa',
  warm: '#f8fbff',
} as const

const MODULE_SLOTS: ModuleSlot[] = ['感知', '理解', '学习', '决策']

const MODULES = [
  { code: '01', name: '感知模块' },
  { code: '02', name: '理解模块' },
  { code: '03', name: '学习模块' },
  { code: '04', name: '决策模块' },
] as const

const LOG_CARDS: ModuleLogCard[] = [
  {
    id: 'a',
    text: '检测到地表温度异常升高',
    category: '感知',
    hint: '这是从外界接收到的信息，属于感知输入。',
  },
  {
    id: 'b',
    text: '接收到基地外部振动传感器警报',
    category: '感知',
    hint: '传感器把世界变化送进系统，这也是感知。',
  },
  {
    id: 'c',
    text: '判断温度模式符合沙尘暴前兆',
    category: '理解',
    hint: '从信息里分析意义，是理解模块的工作。',
  },
  {
    id: 'd',
    text: '分析振动频率与陨石坠落特征吻合',
    category: '理解',
    hint: '把原始数据解释成“发生了什么”，就是理解。',
  },
  {
    id: 'e',
    text: '调取历史记录：上次沙尘暴持续72小时',
    category: '学习',
    hint: '调用过去经验和历史样本，属于学习能力。',
  },
  {
    id: 'f',
    text: '执行方案：关闭通风口，启动防护罩',
    category: '决策',
    hint: '选择接下来要做什么，是决策模块的输出。',
  },
]

const VOTE_OPTIONS = [
  {
    id: 'a',
    text: '一种能自己思考和学习的计算机程序',
    reaction: '“嗯……能学习，这听起来像我正在做的事。”',
    correct: true,
  },
  {
    id: 'b',
    text: '一种特别贵的机器人',
    reaction: '“贵不贵我不确定……但 AI 不只是机器人。”',
    correct: false,
  },
  {
    id: 'c',
    text: '和人类完全一样的东西',
    reaction: '“完全一样？我觉得我和人类还是有点不同的。”',
    correct: false,
  },
] as const

const DEVICE_ITEMS: DeviceJudgeItem[] = [
  {
    id: 'chat-bot',
    title: '聊天机器人终端',
    subtitle: '会根据提问给出不同回答',
    detail: '它会分析输入内容，再生成对应回应。',
    answer: 'AI',
    explanation: '它会理解输入信息，再给出不同回答。',
  },
  {
    id: 'patrol-rover',
    title: '自动驾驶巡检车',
    subtitle: '根据地图和传感器自主绕障',
    detail: '它不是走固定路线，而是会根据环境变化调整路径。',
    answer: 'AI',
    explanation: '它会读取环境数据，并根据情况重新规划。',
  },
  {
    id: 'voice-assistant',
    title: '语音助手控制台',
    subtitle: '听懂指令后执行不同任务',
    detail: '它先识别语音，再判断用户想做什么。',
    answer: 'AI',
    explanation: '它会把语音转成数据，再理解指令含义。',
  },
  {
    id: 'door',
    title: '气闸自动门',
    subtitle: '有人靠近就打开',
    detail: '触发条件固定，只按预设规则开关。',
    answer: '自动化',
    explanation: '它只是在固定条件下执行动作，并不会学习。',
  },
  {
    id: 'belt',
    title: '传送带分拣线',
    subtitle: '按设定速度持续运转',
    detail: '它重复同样的流程，没有自主判断。',
    answer: '自动化',
    explanation: '它只会执行写好的流程，没有理解和适应能力。',
  },
  {
    id: 'fan',
    title: '定时通风扇',
    subtitle: '到点开启，到点关闭',
    detail: '即使环境变化，它也只会按照时间表运行。',
    answer: '自动化',
    explanation: '它依赖固定时间规则，不会根据数据自己调整。',
  },
]

const WASTE_ITEMS: WasteJudgeItem[] = [
  {
    id: 'metal-can',
    title: '金属罐',
    summary: '铝合金外壳完整，没有明显腐蚀和泄漏。',
    answer: '可回收',
    explanation: '材质稳定、可以再加工利用，适合归入可回收类别。',
  },
  {
    id: 'used-battery',
    title: '废弃电池',
    summary: '外壳破损，内部电解液可能渗出。',
    answer: '危险废料',
    explanation: '它可能含有有害化学物质，必须单独处理。',
  },
  {
    id: 'circuit-board',
    title: '旧电路板',
    summary: '主板拆解后还能回收金属和部分元件。',
    answer: '可回收',
    explanation: '它属于可再利用电子材料，但仍需要规范回收。',
  },
  {
    id: 'chemical-bottle',
    title: '化学试剂瓶',
    summary: '瓶内残留未知液体，标签提示具有腐蚀性。',
    answer: '危险废料',
    explanation: '残留试剂会带来污染风险，不能进入普通回收线。',
  },
  {
    id: 'plastic-pack',
    title: '塑料包装壳',
    summary: '清洁干燥，没有被危险液体污染。',
    answer: '可回收',
    explanation: '材质单一且状态良好，适合回收再利用。',
  },
  {
    id: 'fuel-filter',
    title: '污染过滤芯',
    summary: '吸附过燃料残渣，已经变色并带有刺激性气味。',
    answer: '危险废料',
    explanation: '它含有污染物和残余燃料，需要作为危险废料处理。',
  },
]

function BlueCorePulse({
  variant = 'pulse',
  small = false,
}: {
  variant?: 'pulse' | 'identity' | 'network' | 'eye' | 'pattern' | 'classify' | 'lesson'
  small?: boolean
}) {
  const className = small ? 'sf3__svg sf3__svg--small' : 'sf3__svg'

  if (variant === 'network') {
    return (
      <svg viewBox="0 0 220 220" className={className} fill="none" aria-hidden="true">
        <motion.circle cx="110" cy="110" r="10" fill="#2563eb" initial={{ scale: 0 }} animate={{ scale: 1 }} />
        {[
          { x: 58, y: 78 },
          { x: 162, y: 78 },
          { x: 110, y: 164 },
        ].map((node, index) => (
          <g key={`${node.x}-${node.y}`}>
            <motion.line
              x1="110"
              y1="110"
              x2={node.x}
              y2={node.y}
              stroke="#2563eb"
              strokeOpacity="0.35"
              strokeWidth="2"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ delay: index * 0.15, duration: 0.45 }}
            />
            <motion.circle
              cx={node.x}
              cy={node.y}
              r="8"
              fill="#dbeafe"
              stroke="#2563eb"
              strokeWidth="1.5"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.2 + index * 0.15, type: 'spring', stiffness: 260 }}
            />
          </g>
        ))}
      </svg>
    )
  }

  if (variant === 'eye') {
    return (
      <svg viewBox="0 0 220 220" className={className} fill="none" aria-hidden="true">
        <motion.ellipse
          cx="110"
          cy="110"
          rx="54"
          ry="34"
          stroke="#2563eb"
          strokeWidth="2"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.6 }}
        />
        <motion.circle cx="110" cy="110" r="15" fill="#2563eb" initial={{ scale: 0 }} animate={{ scale: 1 }} />
        {[0, 60, 120, 180, 240, 300].map((angle, index) => (
          <motion.line
            key={angle}
            x1={110 + 52 * Math.cos((angle * Math.PI) / 180)}
            y1={110 + 52 * Math.sin((angle * Math.PI) / 180)}
            x2={110 + 74 * Math.cos((angle * Math.PI) / 180)}
            y2={110 + 74 * Math.sin((angle * Math.PI) / 180)}
            stroke="#60a5fa"
            strokeWidth="1.5"
            strokeLinecap="round"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0.1, 0.8, 0.25] }}
            transition={{ delay: index * 0.1, duration: 1.8, repeat: Infinity }}
          />
        ))}
      </svg>
    )
  }

  if (variant === 'pattern') {
    return (
      <svg viewBox="0 0 220 220" className={className} fill="none" aria-hidden="true">
        <motion.circle
          cx="110"
          cy="88"
          r="36"
          stroke="#2563eb"
          strokeWidth="2"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.8 }}
        />
        {[
          { x: 90, y: 78 },
          { x: 130, y: 78 },
          { x: 110, y: 96 },
          { x: 96, y: 92 },
          { x: 124, y: 92 },
        ].map((node, index) => (
          <motion.circle
            key={`${node.x}-${node.y}`}
            cx={node.x}
            cy={node.y}
            r="4"
            fill="#2563eb"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2 + index * 0.08 }}
          />
        ))}
        {[
          [90, 78, 130, 78],
          [90, 78, 110, 96],
          [130, 78, 110, 96],
          [96, 92, 124, 92],
          [96, 92, 110, 96],
        ].map(([x1, y1, x2, y2], index) => (
          <motion.line
            key={`line-${index}`}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke="#60a5fa"
            strokeOpacity="0.45"
            strokeWidth="1.2"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ delay: 0.5 + index * 0.06, duration: 0.35 }}
          />
        ))}
        {[0, 72, 144, 216, 288].map((angle, index) => (
          <motion.circle
            key={`spark-${angle}`}
            cx={110 + 58 * Math.cos((angle * Math.PI) / 180)}
            cy={88 + 58 * Math.sin((angle * Math.PI) / 180)}
            r="2.5"
            fill="#93c5fd"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 1, 0] }}
            transition={{ delay: 0.8 + index * 0.15, duration: 1.6, repeat: Infinity }}
          />
        ))}
      </svg>
    )
  }

  if (variant === 'classify') {
    return (
      <svg viewBox="0 0 220 220" className={className} fill="none" aria-hidden="true">
        <motion.rect
          x="32"
          y="72"
          width="64"
          height="52"
          rx="12"
          stroke="#2563eb"
          strokeOpacity="0.45"
          strokeWidth="2"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
        />
        <motion.rect
          x="124"
          y="72"
          width="64"
          height="52"
          rx="12"
          stroke="#0f172a"
          strokeOpacity="0.2"
          strokeWidth="2"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ delay: 0.15 }}
        />
        <motion.circle
          cx="110"
          cy="48"
          r="8"
          fill="#2563eb"
          initial={{ y: -12, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 260 }}
        />
        <motion.line
          x1="110"
          y1="56"
          x2="64"
          y2="72"
          stroke="#2563eb"
          strokeOpacity="0.3"
          strokeWidth="2"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ delay: 0.25 }}
        />
        <motion.line
          x1="110"
          y1="56"
          x2="156"
          y2="72"
          stroke="#2563eb"
          strokeOpacity="0.3"
          strokeWidth="2"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ delay: 0.35 }}
        />
      </svg>
    )
  }

  if (variant === 'lesson') {
    return (
      <svg viewBox="0 0 220 220" className={className} fill="none" aria-hidden="true">
        <motion.circle cx="110" cy="110" r="10" fill="#2563eb" initial={{ scale: 0 }} animate={{ scale: 1 }} />
        {[28, 52, 76].map((radius, index) => (
          <motion.circle
            key={radius}
            cx="110"
            cy="110"
            r={radius}
            stroke="#2563eb"
            strokeOpacity={0.22 - index * 0.05}
            strokeWidth="1.2"
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: [1, 1.04, 1], opacity: [0.15, 0.35, 0.15] }}
            transition={{ delay: index * 0.1, duration: 2.2, repeat: Infinity }}
          />
        ))}
        {[
          { x: 110, y: 34, label: '感' },
          { x: 184, y: 110, label: '理' },
          { x: 110, y: 186, label: '学' },
          { x: 36, y: 110, label: '决' },
        ].map((node, index) => (
          <g key={node.label}>
            <motion.line
              x1="110"
              y1="110"
              x2={node.x}
              y2={node.y}
              stroke="#93c5fd"
              strokeWidth="1.4"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ delay: 0.3 + index * 0.1 }}
            />
            <motion.circle
              cx={node.x}
              cy={node.y}
              r="12"
              fill="#eff6ff"
              stroke="#2563eb"
              strokeOpacity="0.45"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.5 + index * 0.1, type: 'spring', stiffness: 220 }}
            />
            <text
              x={node.x}
              y={node.y + 4}
              textAnchor="middle"
              fill="#2563eb"
              fontSize="10"
              fontWeight="700"
            >
              {node.label}
            </text>
          </g>
        ))}
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 220 220" className={className} fill="none" aria-hidden="true">
      <motion.circle
        cx="110"
        cy="110"
        r="8"
        fill="#2563eb"
        initial={{ opacity: 0, scale: 0 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.45 }}
      />
      {[26, 52, 78].map((radius, index) => (
        <motion.circle
          key={radius}
          cx="110"
          cy="110"
          r={radius}
          stroke="#2563eb"
          strokeOpacity={0.26 - index * 0.06}
          strokeWidth="1.4"
          initial={{ scale: 0.85, opacity: 0 }}
          animate={{ scale: [1, 1.05, 1], opacity: [0.08, 0.38, 0.08] }}
          transition={{ delay: index * 0.08, duration: 2.4, repeat: Infinity }}
        />
      ))}
      {variant === 'identity' && (
        <motion.path
          d="M93 111 L104 122 L128 96"
          stroke="#2563eb"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ delay: 0.45, duration: 0.45 }}
        />
      )}
    </svg>
  )
}

function DefinitionCard({
  children,
  highlight = false,
}: {
  children: React.ReactNode
  highlight?: boolean
}) {
  return (
    <div className={`sf3__definition${highlight ? ' sf3__definition--highlight' : ''}`}>
      {children}
    </div>
  )
}

function ModulePanel({
  statusMode = 'offline',
  result = false,
}: {
  statusMode?: 'offline' | 'init'
  result?: boolean
}) {
  return (
    <div className={`sf3__module-panel${result ? ' sf3__module-panel--result' : ''}`}>
      {MODULES.map((module) => (
        <div
          key={module.name}
          className={`sf3__module-row${result ? ' sf3__module-row--result' : ''}`}
        >
          <span className="sf3__module-icon">{module.code}</span>
          <span className={`sf3__module-name${result ? ' sf3__module-name--result' : ''}`}>
            {module.name}
          </span>
          <span
            className={`sf3__module-status ${
              statusMode === 'offline' ? 'sf3__module-status--offline' : 'sf3__module-status--init'
            }`}
          >
            {statusMode === 'offline' ? '离线' : '初始化中'}
          </span>
        </div>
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
    <div className="sf3__compare-grid">
      <div className="sf3__compare-card">
        <p className="sf3__compare-label">{leftLabel}</p>
        <h3 className="sf3__compare-title">{leftTitle}</h3>
        <ul className="sf3__compare-list">
          {leftItems.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>

      <div className="sf3__compare-card sf3__compare-card--accent">
        <p className="sf3__compare-label">{rightLabel}</p>
        <h3 className="sf3__compare-title">{rightTitle}</h3>
        <ul className="sf3__compare-list">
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
    <div className="sf3__tag-row">
      {items.map((item) => (
        <span key={item} className="sf3__tag">
          {item}
        </span>
      ))}
    </div>
  )
}

function ProcessRow({ items }: { items: string[] }) {
  return (
    <div className="sf3__process-row">
      {items.map((item) => (
        <span key={item} className="sf3__process-chip">
          {item}
        </span>
      ))}
    </div>
  )
}

function InfoGrid({ items }: { items: InfoCard[] }) {
  return (
    <div className="sf3__info-grid">
      {items.map((item) => (
        <div key={`${item.label}-${item.title}`} className="sf3__info-card">
          <p className="sf3__info-label">{item.label}</p>
          <h3 className="sf3__info-title">{item.title}</h3>
          <p className="sf3__info-desc">{item.desc}</p>
        </div>
      ))}
    </div>
  )
}

function ResultPageView({
  title,
  voiceLines,
  statusLabel,
  statusText,
  summary,
  diagram = 'pulse',
  modulePanel = false,
}: {
  title: string
  voiceLines: string[]
  statusLabel?: string
  statusText?: string
  summary?: string
  diagram?: 'pulse' | 'identity' | 'network' | 'eye' | 'pattern' | 'classify' | 'lesson'
  modulePanel?: boolean
}) {
  return (
    <div className="sf3__result">
      <motion.div
        className="sf3__svg-wrap"
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
      >
        <BlueCorePulse variant={diagram} small />
      </motion.div>

      <motion.h2
        className="sf3__title"
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15, duration: 0.45 }}
      >
        {title}
      </motion.h2>

      {modulePanel && (
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.45 }}
        >
          <ModulePanel statusMode="init" result />
        </motion.div>
      )}

      {voiceLines.map((voice, index) => (
        <motion.p
          key={voice}
          className={`sf3__bluecore-voice${index === 0 ? ' sf3__bluecore-voice--first' : ''}`}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 + index * 0.18, duration: 0.45 }}
        >
          {voice}
        </motion.p>
      ))}

      {(statusLabel || statusText) && (
        <motion.div
          className="sf3__kp2-status"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 + voiceLines.length * 0.12, duration: 0.45 }}
        >
          {statusLabel && <span className="sf3__kp2-status-label">{statusLabel}</span>}
          {statusText && <span className="sf3__module-status sf3__module-status--init">{statusText}</span>}
        </motion.div>
      )}

      {summary && (
        <motion.p
          className="sf3__summary"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.05 + voiceLines.length * 0.12, duration: 0.45 }}
        >
          {summary}
        </motion.p>
      )}

      <motion.div
        className="sf3__result-divider"
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ delay: 1.15, duration: 0.45, ease: 'easeOut' }}
      />

      <motion.p
        className="sf3__desc sf3__result-note"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.25, duration: 0.45 }}
      >
        ↓ 继续滚动，探索下一个知识点
      </motion.p>
    </div>
  )
}

function ModuleSortGame({ onComplete }: { onComplete: () => void }) {
  const [resolved, setResolved] = useState<Record<string, ModuleSlot>>({})
  const [wrongId, setWrongId] = useState<string | null>(null)
  const [message, setMessage] = useState('把旧日志重新归位，让蓝核的四个核心模块重新连线。')
  const [tone, setTone] = useState<'neutral' | 'correct' | 'wrong'>('neutral')

  const done = Object.keys(resolved).length === LOG_CARDS.length
  const displayedTone = done ? 'correct' : tone
  const displayedMessage = done ? '四个模块的数据流已重新对齐。蓝核智能核心正在恢复。' : message

  useEffect(() => {
    if (!done) return undefined

    const timer = setTimeout(onComplete, 1100)
    return () => clearTimeout(timer)
  }, [done, onComplete])

  function handleChoose(card: ModuleLogCard, nextSlot: ModuleSlot) {
    if (resolved[card.id]) return

    if (card.category === nextSlot) {
      setResolved((prev) => ({ ...prev, [card.id]: nextSlot }))
      setWrongId(null)
      setTone('correct')
      setMessage(card.hint)
      return
    }

    setWrongId(card.id)
    setTone('wrong')
    setMessage(`再看看：${card.text} 更接近“${card.category}”。`)
    setTimeout(() => {
      setWrongId((current) => (current === card.id ? null : current))
    }, 650)
  }

  return (
    <div className="sf3-game">
      <div className="sf3-game__header">
        <div className="sf3-game__title-wrap">
          <h2 className="sf3-game__title">修复蓝核：重连四个模块</h2>
          <p className="sf3-game__hint">逐条判断这段日志属于感知、理解、学习还是决策。</p>
        </div>

        <div className="sf3-game__stats">
          <div className="sf3-game__stat">
            <span className="sf3-game__stat-label">已归位日志</span>
            <strong>{Object.keys(resolved).length} / {LOG_CARDS.length}</strong>
          </div>
        </div>
      </div>

      <div className={`sf3-game__message sf3-game__message--${displayedTone}`}>{displayedMessage}</div>

      <div className="sf3-game__cards">
        {LOG_CARDS.map((card) => {
          const selected = resolved[card.id]

          return (
            <div
              key={card.id}
              className={`sf3-game__card-row${selected ? ' sf3-game__card-row--correct' : ''}${
                wrongId === card.id ? ' sf3-game__card-row--wrong' : ''
              }`}
            >
              <div className="sf3-game__card-text">
                <div className="sf3-game__card-text-block">
                  <div className="sf3-game__card-title">{card.text}</div>
                  {selected && <div className="sf3-game__card-note">{card.hint}</div>}
                </div>
              </div>

              <div className="sf3-game__card-options sf3-game__card-options--multi">
                {MODULE_SLOTS.map((slot) => {
                  const isCorrectChoice = selected === slot
                  return (
                    <button
                      key={slot}
                      type="button"
                      className={`sf3-game__card-btn sf3-game__card-btn--small${
                        isCorrectChoice ? ' sf3-game__card-btn--correct' : ''
                      }`}
                      onClick={() => handleChoose(card, slot)}
                      disabled={Boolean(selected)}
                    >
                      {slot}
                    </button>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>

      {done && <div className="sf3-game__success">智能模块：初始化中...</div>}
    </div>
  )
}

function VoteGame({ onComplete }: { onComplete: () => void }) {
  const [selected, setSelected] = useState<string | null>(null)
  const [showReaction, setShowReaction] = useState(false)

  const selectedOption = VOTE_OPTIONS.find((option) => option.id === selected)

  function handleSelect(id: string) {
    if (selected) return
    setSelected(id)
    setTimeout(() => setShowReaction(true), 500)
    setTimeout(onComplete, 2200)
  }

  return (
    <div className="sf3-vote">
      <h2 className="sf3-vote__title">你觉得 AI 是什么？</h2>
      <p className="sf3-vote__hint">选一个最接近的答案，帮蓝核确认自己的身份。</p>

      <div className="sf3-vote__options">
        {VOTE_OPTIONS.map((option) => (
          <motion.button
            key={option.id}
            className={`sf3-vote__option${
              selected === option.id
                ? option.correct
                  ? ' sf3-vote__option--correct'
                  : ' sf3-vote__option--wrong'
                : ''
            }${selected && selected !== option.id ? ' sf3-vote__option--faded' : ''}`}
            onClick={() => handleSelect(option.id)}
            disabled={Boolean(selected)}
            whileHover={!selected ? { scale: 1.02 } : undefined}
            whileTap={!selected ? { scale: 0.98 } : undefined}
          >
            <span className="sf3-vote__option-letter">{option.id.toUpperCase()}</span>
            <span className="sf3-vote__option-text">{option.text}</span>
          </motion.button>
        ))}
      </div>

      <AnimatePresence>
        {showReaction && selectedOption && (
          <motion.div
            className="sf3-vote__reaction"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
          >
            <span className="sf3__bluecore-voice">{selectedOption.reaction}</span>
            {selectedOption.correct && <p className="sf3-vote__confirm">回答正确！</p>}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function DeviceJudgeGame({ onComplete }: { onComplete: () => void }) {
  const [resolved, setResolved] = useState<Record<string, DeviceJudgeItem['answer']>>({})
  const [wrongId, setWrongId] = useState<string | null>(null)
  const [message, setMessage] = useState('逐个判断：它是在根据数据做判断，还是只会照规则执行？')
  const [tone, setTone] = useState<'neutral' | 'correct' | 'wrong'>('neutral')

  const resolvedCount = Object.keys(resolved).length
  const smartCount = DEVICE_ITEMS.filter((item) => item.answer === 'AI' && resolved[item.id]).length
  const done = resolvedCount === DEVICE_ITEMS.length
  const displayedTone = done ? 'correct' : tone
  const displayedMessage = done ? '识别完成：已接入 3 个智能终端，外围网络恢复在线。' : message

  useEffect(() => {
    if (!done) return undefined

    const timer = setTimeout(onComplete, 1100)
    return () => clearTimeout(timer)
  }, [done, onComplete])

  function handleChoose(item: DeviceJudgeItem, nextAnswer: DeviceJudgeItem['answer']) {
    if (resolved[item.id]) return

    if (item.answer === nextAnswer) {
      setResolved((prev) => ({ ...prev, [item.id]: nextAnswer }))
      setWrongId(null)
      setTone('correct')
      setMessage(item.explanation)
      return
    }

    setWrongId(item.id)
    setTone('wrong')
    setMessage(`再想想：${item.answer === 'AI' ? '它会根据数据作出判断。' : '它只是按固定规则执行。'}`)
    setTimeout(() => {
      setWrongId((current) => (current === item.id ? null : current))
    }, 650)
  }

  return (
    <div className="sf3-game">
      <div className="sf3-game__header">
        <div className="sf3-game__title-wrap">
          <h2 className="sf3-game__title">实验室设备识别</h2>
          <p className="sf3-game__hint">判断它是 AI，还是普通自动化装置。</p>
        </div>

        <div className="sf3-game__stats">
          <div className="sf3-game__stat">
            <span className="sf3-game__stat-label">已识别设备</span>
            <strong>{resolvedCount} / {DEVICE_ITEMS.length}</strong>
          </div>
          <div className="sf3-game__stat">
            <span className="sf3-game__stat-label">已接入智能终端</span>
            <strong>{smartCount} / 3</strong>
          </div>
        </div>
      </div>

      <div className={`sf3-game__message sf3-game__message--${displayedTone}`}>{displayedMessage}</div>

      <div className="sf3-game__cards">
        {DEVICE_ITEMS.map((item) => {
          const selected = resolved[item.id]

          return (
            <div
              key={item.id}
              className={`sf3-game__card-row${selected ? ' sf3-game__card-row--correct' : ''}${
                wrongId === item.id ? ' sf3-game__card-row--wrong' : ''
              }`}
            >
              <div className="sf3-game__card-text">
                <div className="sf3-game__card-text-block">
                  <div className="sf3-game__card-subtitle">{item.subtitle}</div>
                  <div className="sf3-game__card-title">{item.title}</div>
                  <div className="sf3-game__card-detail">{item.detail}</div>
                  {selected && <div className="sf3-game__card-note">{item.explanation}</div>}
                </div>
              </div>

              <div className="sf3-game__card-options">
                <button
                  type="button"
                  className={`sf3-game__card-btn${
                    selected === 'AI' ? ' sf3-game__card-btn--correct' : ''
                  }`}
                  onClick={() => handleChoose(item, 'AI')}
                  disabled={Boolean(selected)}
                >
                  判断为 AI
                </button>
                <button
                  type="button"
                  className={`sf3-game__card-btn${
                    selected === '自动化' ? ' sf3-game__card-btn--correct' : ''
                  }`}
                  onClick={() => handleChoose(item, '自动化')}
                  disabled={Boolean(selected)}
                >
                  判断为自动化
                </button>
              </div>
            </div>
          )
        })}
      </div>

      {done && <div className="sf3-game__success">外围智能终端已接回蓝核网络</div>}
    </div>
  )
}

function WasteJudgeGame({ onComplete }: { onComplete: () => void }) {
  const [resolved, setResolved] = useState<Record<string, WasteJudgeItem['answer']>>({})
  const [wrongId, setWrongId] = useState<string | null>(null)
  const [message, setMessage] = useState('观察样本特征，再告诉蓝核它属于哪个类别。')
  const [tone, setTone] = useState<'neutral' | 'correct' | 'wrong'>('neutral')

  const progress = Object.keys(resolved).length
  const confidence = Math.min(96, 38 + progress * 9)
  const done = progress === WASTE_ITEMS.length
  const displayedTone = done ? 'correct' : tone
  const displayedMessage = done ? '训练完成：蓝核已经掌握了基础分类规律，分类模块已准备上线。' : message

  useEffect(() => {
    if (!done) return undefined

    const timer = setTimeout(onComplete, 1100)
    return () => clearTimeout(timer)
  }, [done, onComplete])

  function handleChoose(item: WasteJudgeItem, nextAnswer: WasteJudgeItem['answer']) {
    if (resolved[item.id]) return

    if (item.answer === nextAnswer) {
      setResolved((prev) => ({ ...prev, [item.id]: nextAnswer }))
      setWrongId(null)
      setTone('correct')
      setMessage(item.explanation)
      return
    }

    setWrongId(item.id)
    setTone('wrong')
    setMessage(`再想想：${item.explanation}`)
    setTimeout(() => {
      setWrongId((current) => (current === item.id ? null : current))
    }, 650)
  }

  return (
    <div className="sf3-game">
      <div className="sf3-game__header">
        <div className="sf3-game__title-wrap">
          <h2 className="sf3-game__title">废料分类训练师</h2>
          <p className="sf3-game__hint">你不是替蓝核做题，而是在给它做分类示范。</p>
        </div>

        <div className="sf3-game__stats">
          <div className="sf3-game__stat">
            <span className="sf3-game__stat-label">训练样本</span>
            <strong>{progress} / {WASTE_ITEMS.length}</strong>
          </div>
          <div className="sf3-game__stat">
            <span className="sf3-game__stat-label">分类置信度</span>
            <strong>{confidence}%</strong>
          </div>
        </div>
      </div>

      <div className={`sf3-game__message sf3-game__message--${displayedTone}`}>{displayedMessage}</div>

      <div className="sf3-game__cards">
        {WASTE_ITEMS.map((item) => {
          const selected = resolved[item.id]

          return (
            <div
              key={item.id}
              className={`sf3-game__card-row${selected ? ' sf3-game__card-row--correct' : ''}${
                wrongId === item.id ? ' sf3-game__card-row--wrong' : ''
              }`}
            >
              <div className="sf3-game__card-text">
                <div className="sf3-game__card-text-block">
                  <div className="sf3-game__card-title">{item.title}</div>
                  <div className="sf3-game__card-detail">{item.summary}</div>
                  {selected && <div className="sf3-game__card-note">{item.explanation}</div>}
                </div>
              </div>

              <div className="sf3-game__card-options">
                <button
                  type="button"
                  className={`sf3-game__card-btn${
                    selected === '可回收' ? ' sf3-game__card-btn--correct' : ''
                  }`}
                  onClick={() => handleChoose(item, '可回收')}
                  disabled={Boolean(selected)}
                >
                  放入可回收
                </button>
                <button
                  type="button"
                  className={`sf3-game__card-btn${
                    selected === '危险废料' ? ' sf3-game__card-btn--correct' : ''
                  }`}
                  onClick={() => handleChoose(item, '危险废料')}
                  disabled={Boolean(selected)}
                >
                  放入危险废料
                </button>
              </div>
            </div>
          )
        })}
      </div>

      {done && <div className="sf3-game__success">基础分类能力已启用</div>}
    </div>
  )
}

function StepDots({ total, current }: { total: number; current: number }) {
  return (
    <div className="sf3__steps">
      {Array.from({ length: total }, (_, index) => (
        <div
          key={index}
          className={`sf3__step-dot${index < current ? ' sf3__step-dot--done' : ''}${
            index === current ? ' sf3__step-dot--next' : ''
          }`}
        />
      ))}
    </div>
  )
}

function KPIndicator({
  activeKP,
  onClickKP,
}: {
  activeKP: number
  onClickKP: (kpIndex: number) => void
}) {
  return (
    <div className="sf3__kp-nav">
      {KP_GROUPS.map((kp, index) => (
        <button
          key={kp.label}
          type="button"
          className={`sf3__kp-dot${index === activeKP ? ' sf3__kp-dot--active' : ''}`}
          onClick={() => onClickKP(index)}
          title={kp.label}
        >
          <span className="sf3__kp-label">{kp.label}</span>
        </button>
      ))}
    </div>
  )
}

function KPPageIndicator({
  activeKP,
  currentPage,
  totalPages,
  onClickPage,
}: {
  activeKP: number
  currentPage: number
  totalPages: number
  onClickPage: (pageIndex: number) => void
}) {
  return (
    <div className="sf3__page-indicator" aria-label={`当前 ${KP_GROUPS[activeKP]?.label ?? ''} 页进度`}>
      <div className="sf3__page-indicator-meta">
        <span className="sf3__page-indicator-kp">{KP_GROUPS[activeKP]?.label}</span>
        <span className="sf3__page-indicator-count">
          {currentPage + 1} / {totalPages}
        </span>
      </div>

      <div className="sf3__page-indicator-track">
        {Array.from({ length: totalPages }, (_, index) => (
          <button
            key={index}
            type="button"
            className={`sf3__page-dot${index < currentPage ? ' sf3__page-dot--done' : ''}${
              index === currentPage ? ' sf3__page-dot--active' : ''
            }`}
            onClick={() => onClickPage(index)}
            aria-label={`跳转到 ${KP_GROUPS[activeKP]?.label ?? '当前知识点'} 第 ${index + 1} 页`}
          >
            <span className="sf3__page-dot-label">P{index + 1}</span>
          </button>
        ))}
      </div>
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
    if (!element) return

    requestAnimationFrame(() => {
      const contentHeight = element.scrollHeight
      const viewportHeight = window.innerHeight
      offsetY.set((viewportHeight - contentHeight) / 2)
    })
  }, [stepCount, offsetY])

  return (
    <motion.div className="sf3__content" style={{ top: smoothY }} ref={innerRef}>
      {children}
    </motion.div>
  )
}

const KP_GROUPS: KPGroup[] = [
  {
    label: 'KP1',
    pages: [
      {
        bg: BG.paper,
        elements: [
          <p className="sf3__eyebrow" key="kp1-1-a">Repair Log 01</p>,
          <BlueCorePulse key="kp1-1-b" />,
          <h2 className="sf3__title" key="kp1-1-c">蓝核修复记录</h2>,
          <p className="sf3__desc" key="kp1-1-d">
            蓝核已经重新通电，但智能核心仍然裂成四块。接下来的任务，是把它一块一块重新唤醒。
          </p>,
          <DefinitionCard key="kp1-1-e">目标：找回感知、理解、学习、决策四个关键模块</DefinitionCard>,
          <p className="sf3__bluecore-voice" key="kp1-1-f">
            “我好像醒了……但脑海里还缺了很多东西。”
          </p>,
        ],
      },
      {
        bg: BG.soft,
        elements: [
          <p className="sf3__eyebrow" key="kp1-2-a">System Check</p>,
          <h2 className="sf3__title" key="kp1-2-b">修复前状态检查</h2>,
          <ModulePanel key="kp1-2-c" />,
          <p className="sf3__bluecore-voice" key="kp1-2-d">
            “四个模块都还没有亮起来……我只能勉强维持清醒。”
          </p>,
          <p className="sf3__desc" key="kp1-2-e">
            学徒，要真正修好蓝核，得先理解：什么是智能？
          </p>,
        ],
      },
      {
        bg: BG.mist,
        elements: [
          <h2 className="sf3__title" key="kp1-3-a">路上的石头</h2>,
          <p className="sf3__desc" key="kp1-3-b">
            想象你走在路上，前方有一块石头。你的眼睛先收到外部世界的信息，这一步就叫感知。
          </p>,
          <ProcessRow key="kp1-3-c" items={['道路', '石头', '看到它']} />,
          <DefinitionCard key="kp1-3-d">感知 = 接收外部世界的信息</DefinitionCard>,
          <p className="sf3__summary" key="kp1-3-e">
            智能的第一步，不是回答，而是先知道“发生了什么”。
          </p>,
        ],
      },
      {
        bg: BG.paper,
        elements: [
          <h2 className="sf3__title" key="kp1-4-a">这是什么？</h2>,
          <p className="sf3__desc" key="kp1-4-b">
            看到石头之后，大脑开始分析：这是不是会绊倒我？这是理解模块在工作。
          </p>,
          <InfoGrid
            key="kp1-4-c"
            items={[
              { label: '输入', title: '地上有石头', desc: '原始信息只是“看到一个物体”。' },
              { label: '分析', title: '它可能危险', desc: '系统开始给信息加上意义。' },
            ]}
          />,
          <DefinitionCard key="kp1-4-d">理解 = 分析信息，判断它意味着什么</DefinitionCard>,
        ],
      },
      {
        bg: BG.soft,
        elements: [
          <h2 className="sf3__title" key="kp1-5-a">上次被绊倒的记忆</h2>,
          <p className="sf3__desc" key="kp1-5-b">
            为什么你知道石头危险？因为你会把过去的经历调出来，作为现在判断的参考。
          </p>,
          <InfoGrid
            key="kp1-5-c"
            items={[
              { label: '过去', title: '上次摔倒', desc: '旧经验会被保存下来。' },
              { label: '现在', title: '避免重犯', desc: '新的判断会借用旧经验。' },
            ]}
          />,
          <DefinitionCard key="kp1-5-d">学习 = 从经验中积累知识</DefinitionCard>,
        ],
      },
      {
        bg: BG.mist,
        elements: [
          <h2 className="sf3__title" key="kp1-6-a">怎么办？</h2>,
          <p className="sf3__desc" key="kp1-6-b">
            你已经看到了石头、知道它危险、记得上次的教训。接下来要做的，是选择行动。
          </p>,
          <ProcessRow key="kp1-6-c" items={['停下', '绕开走', '继续向前']} />,
          <DefinitionCard key="kp1-6-d">决策 = 根据信息和经验，选择最佳行动</DefinitionCard>,
          <p className="sf3__summary" key="kp1-6-e">
            决策不是随机选一个答案，而是从多个可能动作里挑最合适的那个。
          </p>,
        ],
      },
      {
        bg: BG.paper,
        elements: [
          <h2 className="sf3__title" key="kp1-7-a">这就是智能</h2>,
          <p className="sf3__desc" key="kp1-7-b">
            从看见石头，到绕开走，你经历了一个完整的智能循环。
          </p>,
          <ProcessRow key="kp1-7-c" items={['感知', '理解', '学习', '决策']} />,
          <DefinitionCard key="kp1-7-d" highlight>
            智能 = 感知 → 理解 → 学习 → 决策 的循环
          </DefinitionCard>,
          <p className="sf3__bluecore-voice" key="kp1-7-e">
            “原来这四块碎片，就是智能的本质……”
          </p>,
        ],
      },
      {
        bg: BG.soft,
        elements: [],
        pageType: 'game',
      },
      {
        bg: BG.paper,
        elements: [],
        pageType: 'result',
      },
    ],
  },
  {
    label: 'KP2',
    pages: [
      {
        bg: BG.paper,
        elements: [
          <p className="sf3__eyebrow" key="kp2-1-a">Identity Check</p>,
          <BlueCorePulse key="kp2-1-b" />,
          <h2 className="sf3__title" key="kp2-1-c">蓝核的第一个问题</h2>,
          <p className="sf3__bluecore-voice" key="kp2-1-d">
            “我已经会感觉、会判断……那我到底算什么？”
          </p>,
          <p className="sf3__desc" key="kp2-1-e">
            我们刚刚修好了“智能”的四个核心环节，但这还不等于回答完问题。
          </p>,
          <p className="sf3__desc" key="kp2-1-f">
            接下来，要帮蓝核确认它为什么会被称作 AI。
          </p>,
        ],
      },
      {
        bg: BG.soft,
        elements: [
          <h2 className="sf3__title" key="kp2-2-a">AI = 人造的智能</h2>,
          <DefinitionCard key="kp2-2-b">
            人工智能（Artificial Intelligence）= 由人类创造的、能够模拟智能行为的系统
          </DefinitionCard>,
          <InfoGrid
            key="kp2-2-c"
            items={[
              { label: '对话', title: '聊天助手', desc: '根据输入给出不同回答。' },
              { label: '推荐', title: '内容推荐', desc: '从你的偏好里找规律。' },
              { label: '导航', title: '智能驾驶', desc: '根据环境数据调整路径。' },
              { label: '识别', title: '语音助手', desc: '听懂内容，再执行任务。' },
            ]}
          />,
          <p className="sf3__desc" key="kp2-2-d">
            这些都是 AI。它们从数据中学习，再据此作出判断。
          </p>,
        ],
      },
      {
        bg: BG.mist,
        elements: [
          <h2 className="sf3__title" key="kp2-3-a">AI 和人类，想问题的方式不一样</h2>,
          <p className="sf3__desc" key="kp2-3-b">
            人类靠直觉和经验思考，AI 靠数据和算法运转。
          </p>,
          <CompareBoard
            key="kp2-3-c"
            leftLabel="人类"
            leftTitle="经验 + 直觉"
            leftItems={['会联想', '能共情', '擅长创造']}
            rightLabel="AI"
            rightTitle="数据 + 算法"
            rightItems={['擅长处理海量信息', '依赖训练数据', '判断速度快']}
          />,
          <p className="sf3__bluecore-voice" key="kp2-3-d">
            “那我……算哪一种？”
          </p>,
        ],
      },
      {
        bg: BG.soft,
        elements: [],
        pageType: 'game',
      },
      {
        bg: BG.paper,
        elements: [],
        pageType: 'result',
      },
    ],
  },
  {
    label: 'KP3',
    pages: [
      {
        bg: BG.paper,
        elements: [
          <h2 className="sf3__title" key="kp3-1-a">实验室里的设备</h2>,
          <p className="sf3__desc" key="kp3-1-b">
            蓝核环顾四周，实验室里散落着各种设备。有些是 AI，有些只是普通自动化装置。
          </p>,
          <InfoGrid
            key="kp3-1-c"
            items={[
              { label: '样本', title: '聊天终端', desc: '会根据输入内容变化回复。' },
              { label: '样本', title: '自动门', desc: '满足固定条件就开关。' },
            ]}
          />,
          <p className="sf3__desc" key="kp3-1-d">
            你能分辨哪些是真正具有智能的设备吗？
          </p>,
        ],
      },
      {
        bg: BG.soft,
        elements: [
          <h2 className="sf3__title" key="kp3-2-a">自动运行，不一定是 AI</h2>,
          <p className="sf3__desc" key="kp3-2-b">
            很多机器看起来都很聪明，因为它们会自己动、会自动运行。但会自动工作，不等于具备智能。
          </p>,
          <CompareBoard
            key="kp3-2-c"
            leftLabel="普通自动化"
            leftTitle="普通红绿灯"
            leftItems={[
              '按照固定时间切换',
              '车再多也照常执行',
              '规则提前写好，不会自己调整',
            ]}
            rightLabel="真正的 AI"
            rightTitle="智能交通灯"
            rightItems={[
              '读取实时车流数据',
              '根据拥堵情况调整时长',
              '目标是让道路更顺畅',
            ]}
          />,
          <DefinitionCard key="kp3-2-d" highlight>
            自动化 = 按固定规则执行，AI = 能根据数据作出判断并适应变化
          </DefinitionCard>,
          <p className="sf3__bluecore-voice" key="kp3-2-e">
            “关键不是它会不会动，而是它会不会根据信息改变判断。”
          </p>,
        ],
      },
      {
        bg: BG.mist,
        elements: [
          <h2 className="sf3__title" key="kp3-3-a">规则驱动 vs 数据驱动</h2>,
          <p className="sf3__desc" key="kp3-3-b">
            判断一个系统是不是 AI，可以先问自己两个问题：它是在照着规则执行，还是在根据数据判断？
          </p>,
          <CompareBoard
            key="kp3-3-c"
            leftLabel="自动化"
            leftTitle="规则驱动"
            leftItems={['人提前把流程写好', '遇到情况就照规则执行', '不会越用越聪明']}
            rightLabel="AI"
            rightTitle="数据驱动"
            rightItems={['先接收数据和输入', '从样本里学会规律', '面对新情况也能作近似判断']}
          />,
          <p className="sf3__summary" key="kp3-3-d">
            现在，帮蓝核识别这些设备。找出真正属于它的智能终端，把它们接回系统。
          </p>,
        ],
      },
      {
        bg: BG.soft,
        elements: [],
        pageType: 'game',
      },
      {
        bg: BG.paper,
        elements: [],
        pageType: 'result',
      },
    ],
  },
  {
    label: 'KP4',
    pages: [
      {
        bg: BG.paper,
        elements: [
          <p className="sf3__eyebrow" key="kp4-1-a">Perception Repair</p>,
          <BlueCorePulse key="kp4-1-b" />,
          <h2 className="sf3__title" key="kp4-1-c">蓝核还是“看不见”</h2>,
          <p className="sf3__bluecore-voice" key="kp4-1-d">
            “我能思考，但世界还没有真正传进来。”
          </p>,
          <p className="sf3__desc" key="kp4-1-e">
            如果没有感知通道，蓝核依然像隔着一层玻璃站在世界外面。
          </p>,
          <DefinitionCard key="kp4-1-f">感知 = 把现实世界转成 AI 能处理的数据入口</DefinitionCard>,
        ],
      },
      {
        bg: BG.soft,
        elements: [
          <h2 className="sf3__title" key="kp4-2-a">AI “看”到的不是画面</h2>,
          <p className="sf3__desc" key="kp4-2-b">
            人类看到的是色彩、形状和场景，但 AI 看到的，是数字和坐标。
          </p>,
          <DefinitionCard key="kp4-2-c">图像 → 像素矩阵（每个点 = 一组 RGB 数值）</DefinitionCard>,
          <DefinitionCard key="kp4-2-d">声音 → 频率波形（每一帧 = 一串振幅数字）</DefinitionCard>,
          <p className="sf3__summary" key="kp4-2-e">
            对 AI 来说，一切感知都是数据转换：把现实世界变成数字信号。
          </p>,
        ],
      },
      {
        bg: BG.mist,
        elements: [
          <h2 className="sf3__title" key="kp4-3-a">三种感知通道</h2>,
          <p className="sf3__desc" key="kp4-3-b">
            AI 通过不同的传感器来感知不同类型的信息。
          </p>,
          <InfoGrid
            key="kp4-3-c"
            items={[
              { label: '视觉', title: '摄像头', desc: '把光线转成像素和坐标。' },
              { label: '听觉', title: '麦克风', desc: '把声音转成频率波形。' },
              { label: '动作', title: '姿态识别', desc: '把身体位置转成关键点数据。' },
            ]}
          />,
          <DefinitionCard key="kp4-3-d" highlight>
            AI 的感知 = 通过传感器将现实世界转换为数字信号
          </DefinitionCard>,
          <p className="sf3__summary" key="kp4-3-e">
            现在，让我们帮蓝核修复视觉通道，用摄像头让它“看见”你。
          </p>,
        ],
      },
      {
        bg: BG.soft,
        elements: [],
        pageType: 'game',
      },
      {
        bg: BG.paper,
        elements: [],
        pageType: 'result',
      },
    ],
  },
  {
    label: 'KP5',
    pages: [
      {
        bg: BG.soft,
        elements: [
          <h2 className="sf3__title" key="kp5-1-a">看到了，但认不出</h2>,
          <p className="sf3__bluecore-voice" key="kp5-1-b">
            “我能看到了……但这些都是什么？”
          </p>,
          <p className="sf3__desc" key="kp5-1-c">
            蓝核已经能接收视觉信号了，但它看到的仍然只是像素、线条和颜色。
          </p>,
          <p className="sf3__summary" key="kp5-1-d">
            就像一个刚睁开眼的婴儿，看到一切却认不出任何东西。
          </p>,
        ],
      },
      {
        bg: BG.paper,
        elements: [
          <h2 className="sf3__title" key="kp5-2-a">模式识别：从样本中学特征</h2>,
          <p className="sf3__desc" key="kp5-2-b">
            要让 AI “认出”东西，就需要模式识别：从大量样本中找出共同的特征和规律。
          </p>,
          <DefinitionCard key="kp5-2-c">
            模式识别 = 从数据中发现规律，提取共同特征，从而识别新事物
          </DefinitionCard>,
          <p className="sf3__summary" key="kp5-2-d">
            AI 不是记住每一张图片，而是学会什么特征代表了什么东西。
          </p>,
        ],
      },
      {
        bg: BG.mist,
        elements: [
          <h2 className="sf3__title" key="kp5-3-a">类比：你是怎么学认字的？</h2>,
          <p className="sf3__desc" key="kp5-3-b">
            老师不会只给你看一个“猫”字。你会看到很多不同写法，看得多了，就知道它长什么样。
          </p>,
          <ProcessRow key="kp5-3-c" items={['看样本', '找共同点', '认出新图形']} />,
          <p className="sf3__bluecore-voice" key="kp5-3-d">
            “所以我不是在记住图，而是在学会图形背后的模式。”
          </p>,
        ],
      },
      {
        bg: BG.soft,
        elements: [],
        pageType: 'game',
      },
      {
        bg: BG.paper,
        elements: [],
        pageType: 'result',
      },
    ],
  },
  {
    label: 'KP6',
    pages: [
      {
        bg: BG.soft,
        elements: [
          <h2 className="sf3__title" key="kp6-1-a">废料处理中心</h2>,
          <p className="sf3__bluecore-voice" key="kp6-1-b">
            “基地废料堆满了……但哪些能回收？哪些是危险废料？我分不清。”
          </p>,
          <p className="sf3__desc" key="kp6-1-c">
            金属碎片、化学容器、电子元件、废弃燃料……它们需要被分成不同类别，才能安全处理。
          </p>,
          <p className="sf3__summary" key="kp6-1-d">
            学徒，蓝核需要你来训练它。
          </p>,
        ],
      },
      {
        bg: BG.paper,
        elements: [
          <h2 className="sf3__title" key="kp6-2-a">分类是怎么学会的？</h2>,
          <p className="sf3__desc" key="kp6-2-b">
            AI 学习分类的过程，其实和人类很像：先看一批带标签的样本，再逐渐学会其中规律。
          </p>,
          <ProcessRow key="kp6-2-c" items={['收集带标签的数据', '训练', '学会规律', '自动分类']} />,
          <p className="sf3__summary" key="kp6-2-d">
            你给蓝核看足够多的“可回收”和“危险废料”的例子，它就能学会判断。
          </p>,
          <DefinitionCard key="kp6-2-e" highlight>
            分类 = 根据特征将数据归入预设类别
          </DefinitionCard>,
        ],
      },
      {
        bg: BG.mist,
        elements: [
          <h2 className="sf3__title" key="kp6-3-a">置信度：AI 有多“确定”？</h2>,
          <p className="sf3__desc" key="kp6-3-b">
            AI 分类时，不是简单地说“是”或“不是”，它通常会给出一个置信度，表示自己有多确定。
          </p>,
          <DefinitionCard key="kp6-3-c">置信度 = AI 对自己判断结果的确定程度（0% ~ 100%）</DefinitionCard>,
          <p className="sf3__summary" key="kp6-3-d">
            训练数据越多、越准确，蓝核的置信度就越高，分类也越可靠。
          </p>,
          <p className="sf3__desc" key="kp6-3-e">
            现在，让我们来训练蓝核吧。你来当它的分类老师。
          </p>,
        ],
      },
      {
        bg: BG.soft,
        elements: [],
        pageType: 'game',
      },
      {
        bg: BG.paper,
        elements: [],
        pageType: 'result',
      },
    ],
  },
  {
    label: 'KP7',
    pages: [
      {
        bg: BG.paper,
        elements: [
          <h2 className="sf3__title" key="kp7-1-a">为什么蓝核还是“笨”的？</h2>,
          <p className="sf3__desc" key="kp7-1-b">
            蓝核已经能感知、能识别、能分类了，但它依然会犯很多错误。为什么？
          </p>,
          <p className="sf3__desc" key="kp7-1-c">
            因为它还缺少最关键的东西：足够多的、高质量的数据。
          </p>,
          <TagRow key="kp7-1-d" items={['样本太少', '覆盖不够', '还需要训练']} />,
        ],
      },
      {
        bg: BG.soft,
        elements: [
          <h2 className="sf3__title" key="kp7-2-a">传统程序和 AI，学东西的方式不一样</h2>,
          <p className="sf3__desc" key="kp7-2-b">
            传统程序通常靠人把规则一条条写进去，而 AI 则要从大量数据里自己找规律。
          </p>,
          <CompareBoard
            key="kp7-2-c"
            leftLabel="传统程序"
            leftTitle="规则先写好"
            leftItems={['程序员告诉它：遇到 A 就做 B', '超出规则范围就容易出错', '重点是流程固定、结果稳定']}
            rightLabel="AI"
            rightTitle="从数据里学习"
            rightItems={['先看很多样本和例子', '自己总结哪些特征最重要', '见过越多，判断通常越稳']}
          />,
          <p className="sf3__bluecore-voice" key="kp7-2-d">
            “原来我不是缺少命令，而是缺少能让我学习的材料。”
          </p>,
        ],
      },
      {
        bg: BG.mist,
        elements: [
          <h2 className="sf3__title" key="kp7-3-a">数据要多，也要好</h2>,
          <p className="sf3__desc" key="kp7-3-b">
            只给 AI 一点点样本，它学到的规律会很片面。只给它单一、错误的数据，它学到的规律也会歪掉。
          </p>,
          <TagRow key="kp7-3-c" items={['多样', '准确', '全面']} />,
          <DefinitionCard key="kp7-3-d" highlight>
            数据是 AI 的教材。教材越丰富、越可靠，AI 的判断就越稳。
          </DefinitionCard>,
          <p className="sf3__summary" key="kp7-3-e">
            只看过红苹果，就不容易认出绿苹果；只见过白天道路，就不擅长处理夜间环境。
          </p>,
        ],
      },
      {
        bg: BG.paper,
        elements: [
          <h2 className="sf3__title" key="kp7-4-a">Lesson 1 完成：蓝核已经醒来</h2>,
          <BlueCorePulse key="kp7-4-b" variant="lesson" />,
          <DefinitionCard key="kp7-4-c">数据 = AI 的学习材料。没有数据，AI 就无法真正学会新东西。</DefinitionCard>,
          <p className="sf3__summary" key="kp7-4-d">
            蓝核已经能感知、识别、基础分类，但仍然需要更多训练数据来继续成长。
          </p>,
          <p className="sf3__bluecore-voice" key="kp7-4-e">
            “我明白了……我需要更多的数据，更多的学习。至少现在，我已经醒了。”
          </p>,
          <p className="sf3__desc" key="kp7-4-f">
            Lesson 2 预告：下一段旅程里，我们要解决的是蓝核到底如何真正“学会学习”。
          </p>,
        ],
      },
    ],
  },
]

const flatPages: FlatPage[] = KP_GROUPS.flatMap((kp, kpIndex) =>
  kp.pages.map((page, pageIndexInKP) => ({
    ...page,
    kpIndex,
    pageIndexInKP,
    totalPagesInKP: kp.pages.length,
  })),
)

const kpStartIndices: number[] = []
let accumulatedPages = 0
for (const kp of KP_GROUPS) {
  kpStartIndices.push(accumulatedPages)
  accumulatedPages += kp.pages.length
}

export default function ScriptF3() {
  const [activeSection, setActiveSection] = useState(0)
  const [steps, setSteps] = useState<number[]>(() => flatPages.map(() => 0))
  const [kp1GameComplete, setKp1GameComplete] = useState(false)
  const [kp2GameComplete, setKp2GameComplete] = useState(false)
  const [kp3GameComplete, setKp3GameComplete] = useState(false)
  const [kp4GameComplete, setKp4GameComplete] = useState(false)
  const [kp5GameComplete, setKp5GameComplete] = useState(false)
  const [kp6GameComplete, setKp6GameComplete] = useState(false)
  const fpRef = useRef<fullpage | null>(null)
  const throttleRef = useRef(false)
  const stepsRef = useRef(steps)
  const kp1GameCompleteRef = useRef(kp1GameComplete)
  const kp2GameCompleteRef = useRef(kp2GameComplete)
  const kp3GameCompleteRef = useRef(kp3GameComplete)
  const kp4GameCompleteRef = useRef(kp4GameComplete)
  const kp5GameCompleteRef = useRef(kp5GameComplete)
  const kp6GameCompleteRef = useRef(kp6GameComplete)

  useEffect(() => {
    stepsRef.current = steps
  }, [steps])

  useEffect(() => {
    kp1GameCompleteRef.current = kp1GameComplete
    kp2GameCompleteRef.current = kp2GameComplete
    kp3GameCompleteRef.current = kp3GameComplete
    kp4GameCompleteRef.current = kp4GameComplete
    kp5GameCompleteRef.current = kp5GameComplete
    kp6GameCompleteRef.current = kp6GameComplete
  }, [
    kp1GameComplete,
    kp2GameComplete,
    kp3GameComplete,
    kp4GameComplete,
    kp5GameComplete,
    kp6GameComplete,
  ])

  const activeKP = flatPages[activeSection]?.kpIndex ?? 0
  const currentPage = flatPages[activeSection]
  const currentStep = steps[activeSection]
  const totalElements = currentPage?.elements.length ?? 0
  const currentKPPage = currentPage?.pageIndexInKP ?? 0
  const currentKPTotalPages = currentPage?.totalPagesInKP ?? 0

  const onAfterLoad = useCallback((_origin: unknown, destination: { index: number }) => {
    setActiveSection(destination.index)
  }, [])

  useEffect(() => {
    fpRef.current = new fullpage('#sf3-fullpage', {
      licenseKey: 'gplv3-license',
      autoScrolling: true,
      scrollOverflow: false,
      scrollingSpeed: 700,
      afterLoad: onAfterLoad,
      onLeave: (origin: { index: number }, _destination: { index: number }, direction: string) => {
        const sectionIndex = origin.index
        const page = flatPages[sectionIndex]

        if (page.pageType === 'game') {
          if (page.kpIndex === 0 && !kp1GameCompleteRef.current) return false
          if (page.kpIndex === 1 && !kp2GameCompleteRef.current) return false
          if (page.kpIndex === 2 && !kp3GameCompleteRef.current) return false
          if (page.kpIndex === 3 && !kp4GameCompleteRef.current) return false
          if (page.kpIndex === 4 && !kp5GameCompleteRef.current) return false
          if (page.kpIndex === 5 && !kp6GameCompleteRef.current) return false
          return true
        }

        if (page.pageType === 'result') {
          return true
        }

        const total = page.elements.length

        if (direction === 'down') {
          const currentStepValue = stepsRef.current[sectionIndex] ?? 0
          if (currentStepValue < total) {
            return false
          }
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
    function onWheel(event: WheelEvent) {
      if (throttleRef.current) return

      const page = flatPages[activeSection]
      if (page?.pageType === 'game' || page?.pageType === 'result') {
        return
      }

      const sectionIndex = activeSection
      const total = flatPages[sectionIndex]?.elements.length ?? 0

      setSteps((prev) => {
        const current = prev[sectionIndex]

        if (event.deltaY > 0 && current < total) {
          throttleRef.current = true
          setTimeout(() => {
            throttleRef.current = false
          }, 380)

          const next = [...prev]
          next[sectionIndex] = current + 1
          return next
        }

        if (event.deltaY < 0 && current > 0) {
          throttleRef.current = true
          setTimeout(() => {
            throttleRef.current = false
          }, 380)

          const next = [...prev]
          next[sectionIndex] = current - 1
          return next
        }

        return prev
      })
    }

    window.addEventListener('wheel', onWheel, { passive: true })
    return () => window.removeEventListener('wheel', onWheel)
  }, [activeSection])

  const handleKPClick = useCallback((kpIndex: number) => {
    const targetSection = kpStartIndices[kpIndex]
    const controller = fpRef.current as unknown as FullpageController | null
    controller?.moveTo(targetSection + 1)
  }, [])

  const handleKPPageClick = useCallback(
    (pageIndex: number) => {
      const targetSection = kpStartIndices[activeKP] + pageIndex
      const controller = fpRef.current as unknown as FullpageController | null
      controller?.moveTo(targetSection + 1)
    },
    [activeKP],
  )

  const renderGamePage = useCallback(
    (page: FlatPage) => {
      switch (page.kpIndex) {
        case 0:
          return (
            <>
              <ModuleSortGame onComplete={() => setKp1GameComplete(true)} />
              {kp1GameComplete && <p className="sf3__scroll-hint">↓ 继续滚动</p>}
            </>
          )
        case 1:
          return (
            <>
              <VoteGame onComplete={() => setKp2GameComplete(true)} />
              {kp2GameComplete && <p className="sf3__scroll-hint">↓ 继续滚动</p>}
            </>
          )
        case 2:
          return (
            <>
              <DeviceJudgeGame onComplete={() => setKp3GameComplete(true)} />
              {kp3GameComplete && <p className="sf3__scroll-hint">↓ 继续滚动</p>}
            </>
          )
        case 3:
          return (
            <>
              <KP4PoseGame onComplete={() => setKp4GameComplete(true)} />
              {kp4GameComplete && <p className="sf3__scroll-hint">↓ 继续滚动</p>}
            </>
          )
        case 4:
          return (
            <>
              <KP5QuickDrawGame onComplete={() => setKp5GameComplete(true)} />
              {kp5GameComplete && <p className="sf3__scroll-hint">↓ 继续滚动</p>}
            </>
          )
        case 5:
          return (
            <>
              <WasteJudgeGame onComplete={() => setKp6GameComplete(true)} />
              {kp6GameComplete && <p className="sf3__scroll-hint">↓ 继续滚动</p>}
            </>
          )
        default:
          return null
      }
    },
    [kp1GameComplete, kp2GameComplete, kp3GameComplete, kp4GameComplete, kp5GameComplete, kp6GameComplete],
  )

  const renderResultPage = useCallback((page: FlatPage) => {
    switch (page.kpIndex) {
      case 0:
        return (
          <ResultPageView
            title="蓝核智能模块：初始化完成"
            diagram="pulse"
            modulePanel
            voiceLines={['“我……能感觉到什么了。”']}
            summary="四个核心模块已经重新连通。蓝核终于具备了最基础的智能循环。"
          />
        )
      case 1:
        return (
          <ResultPageView
            title="身份确认完成"
            diagram="identity"
            voiceLines={[
              '“原来……我是 AI……人造的智能。”',
              '“我能感知、理解、学习、决策。我开始理解自己了。”',
            ]}
            statusLabel="自我认知模块"
            statusText="已确认身份"
          />
        )
      case 2:
        return (
          <ResultPageView
            title="外围智能终端已接入"
            diagram="network"
            voiceLines={[
              '“我能分辨出来了……并不是会动的机器都算我的同类。”',
              '“真正的智能，会根据信息作出判断，而不只是执行命令。”',
            ]}
            statusLabel="外围设备"
            statusText="已接入 3 个智能终端"
          />
        )
      case 3:
        return (
          <ResultPageView
            title="感知模块已上线"
            diagram="eye"
            voiceLines={['“我……看到你了。”', '“但你在我眼里，是一组坐标点。”']}
            statusLabel="感知模块"
            statusText="在线（视觉通道已开启）"
          />
        )
      case 4:
        return (
          <ResultPageView
            title="模式识别模块已上线"
            diagram="pattern"
            voiceLines={['“我好像越来越能认出东西了。”', '“那些形状不再只是线条，它们有了意义。”']}
            statusLabel="模式识别模块"
            statusText="在线（特征提取已激活）"
          />
        )
      case 5:
        return (
          <ResultPageView
            title="基础分类能力启用"
            diagram="classify"
            voiceLines={[
              '“我可以分辨了……可回收的和危险的，不再混在一起。”',
              '“谢谢你教我，学徒。你的示范让我学会了分类。”',
            ]}
            statusLabel="分类能力"
            statusText="基础分类已启用"
          />
        )
      default:
        return null
    }
  }, [])

  return (
    <div className="sf3">
      <div id="sf3-fullpage">
        {flatPages.map((page, pageIndex) => (
          <div key={pageIndex} className="section" style={{ background: page.bg }}>
            {page.pageType === 'game' ? (
              renderGamePage(page)
            ) : page.pageType === 'result' ? (
              renderResultPage(page)
            ) : (
              <>
                <CenteredContent stepCount={steps[pageIndex]}>
                  <AnimatePresence>
                    {page.elements.map((element, elementIndex) =>
                      elementIndex < steps[pageIndex] ? (
                        <motion.div
                          key={elementIndex}
                          initial={{ opacity: 0, y: 26 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -12 }}
                          transition={{ duration: 0.45, ease: 'easeOut' }}
                        >
                          {element}
                        </motion.div>
                      ) : null,
                    )}
                  </AnimatePresence>
                </CenteredContent>
                {pageIndex === activeSection && totalElements > 0 && (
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
