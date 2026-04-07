import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'

interface KP3DeviceGameProps {
  onComplete: () => void
}

type DeviceKind = 'AI' | '自动化'

interface DeviceEntry {
  id: string
  title: string
  subtitle: string
  detail: string
  kind: DeviceKind
  explanation: string
}

const DEVICES: DeviceEntry[] = [
  {
    id: 'chat-bot',
    title: '聊天机器人终端',
    subtitle: '会根据提问给出不同回答',
    detail: '它会分析输入内容，再生成对应回应。',
    kind: 'AI',
    explanation: '它会理解输入信息，再给出不同回答。',
  },
  {
    id: 'patrol-rover',
    title: '自动驾驶巡检车',
    subtitle: '根据地图和传感器自主绕障',
    detail: '它不是走固定路线，而是会根据环境变化调整路径。',
    kind: 'AI',
    explanation: '它会读取环境数据，并根据情况重新规划。',
  },
  {
    id: 'voice-assistant',
    title: '语音助手控制台',
    subtitle: '听懂指令后执行不同任务',
    detail: '它需要先识别语音内容，再判断用户想做什么。',
    kind: 'AI',
    explanation: '它会把语音转成数据，再理解指令含义。',
  },
  {
    id: 'airlock-door',
    title: '气闸自动门',
    subtitle: '有人靠近就打开',
    detail: '触发条件固定，只按预设规则开关。',
    kind: '自动化',
    explanation: '它只是在固定条件下执行动作，并不会学习。',
  },
  {
    id: 'belt-line',
    title: '传送带分拣线',
    subtitle: '按设定速度持续运转',
    detail: '它会重复同样的流程，没有自主判断。',
    kind: '自动化',
    explanation: '它只会执行写好的流程，没有理解和适应能力。',
  },
  {
    id: 'vent-fan',
    title: '定时通风扇',
    subtitle: '到点开启，到点关闭',
    detail: '即使环境变化，它也只会按照时间表运行。',
    kind: '自动化',
    explanation: '它依赖固定时间规则，不会根据数据自己调整。',
  },
]

const TOTAL_SMART_TERMINALS = DEVICES.filter((device) => device.kind === 'AI').length

export default function KP3DeviceGame({ onComplete }: KP3DeviceGameProps) {
  const [resolved, setResolved] = useState<Record<string, DeviceKind>>({})
  const [wrongId, setWrongId] = useState<string | null>(null)
  const [message, setMessage] = useState('蓝核扫描中：帮我判断，哪些设备是真正具有智能。')
  const [messageTone, setMessageTone] = useState<'neutral' | 'correct' | 'wrong'>('neutral')

  const resolvedCount = Object.keys(resolved).length
  const connectedCount = DEVICES.filter((device) => device.kind === 'AI' && resolved[device.id]).length
  const allDone = resolvedCount === DEVICES.length

  useEffect(() => {
    if (!allDone) return undefined

    setMessage(`识别完成：已接入 ${TOTAL_SMART_TERMINALS} 个智能终端，外围网络恢复在线。`)
    setMessageTone('correct')

    const timer = setTimeout(onComplete, 1200)
    return () => clearTimeout(timer)
  }, [allDone, onComplete])

  function handleChoose(device: DeviceEntry, nextKind: DeviceKind) {
    if (resolved[device.id]) return

    if (nextKind === device.kind) {
      setResolved((prev) => ({ ...prev, [device.id]: nextKind }))
      setWrongId(null)
      setMessageTone('correct')
      setMessage(
        device.kind === 'AI'
          ? `已接入 ${device.title}：${device.explanation}`
          : `${device.title} 已标记为自动化设备：${device.explanation}`,
      )
      return
    }

    setWrongId(device.id)
    setMessageTone('wrong')
    setMessage(
      `再想想：${device.title}${device.kind === 'AI' ? ' 会根据数据作出判断。' : ' 只是按固定规则执行。'}`,
    )
    setTimeout(() => {
      setWrongId((current) => (current === device.id ? null : current))
    }, 700)
  }

  return (
    <div className="kp3-device">
      <div className="kp3-device__header">
        <div className="kp3-device__title-wrap">
          <h2 className="kp3-device__title">实验室设备识别</h2>
          <p className="kp3-device__hint">逐个判断：它是在学习和判断，还是只会照着规则执行？</p>
        </div>

        <div className="kp3-device__stats">
          <div className="kp3-device__stat">
            <span className="kp3-device__stat-label">已识别设备</span>
            <strong>{resolvedCount} / {DEVICES.length}</strong>
          </div>
          <div className="kp3-device__stat">
            <span className="kp3-device__stat-label">已接入智能终端</span>
            <strong>{connectedCount} / {TOTAL_SMART_TERMINALS}</strong>
          </div>
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={`${messageTone}-${message}`}
          className={`kp3-device__message kp3-device__message--${messageTone}`}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.35 }}
        >
          {message}
        </motion.div>
      </AnimatePresence>

      <div className="kp3-device__grid">
        {DEVICES.map((device) => {
          const isResolved = Boolean(resolved[device.id])
          const isSmart = device.kind === 'AI'

          return (
            <motion.div
              key={device.id}
              className={`kp3-device__card${isResolved ? ' kp3-device__card--resolved' : ''}${wrongId === device.id ? ' kp3-device__card--wrong' : ''}`}
              animate={wrongId === device.id ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }}
              transition={{ duration: 0.35 }}
            >
              <div className="kp3-device__card-head">
                <div>
                  <p className="kp3-device__subtitle">{device.subtitle}</p>
                  <h3 className="kp3-device__card-title">{device.title}</h3>
                </div>
                {isResolved && (
                  <span className={`kp3-device__pill${isSmart ? ' kp3-device__pill--smart' : ''}`}>
                    {device.kind}
                  </span>
                )}
              </div>

              <p className="kp3-device__detail">{device.detail}</p>

              <div className="kp3-device__actions">
                <button
                  type="button"
                  className={`kp3-device__btn kp3-device__btn--smart${isResolved && isSmart ? ' kp3-device__btn--selected' : ''}`}
                  onClick={() => handleChoose(device, 'AI')}
                  disabled={isResolved}
                >
                  判断为 AI
                </button>
                <button
                  type="button"
                  className={`kp3-device__btn kp3-device__btn--auto${isResolved && !isSmart ? ' kp3-device__btn--selected' : ''}`}
                  onClick={() => handleChoose(device, '自动化')}
                  disabled={isResolved}
                >
                  判断为自动化
                </button>
              </div>

              <AnimatePresence>
                {isResolved && (
                  <motion.p
                    className="kp3-device__explanation"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.25 }}
                  >
                    {device.explanation}
                  </motion.p>
                )}
              </AnimatePresence>
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}
