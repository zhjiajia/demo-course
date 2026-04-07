import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'

interface KP6ClassificationGameProps {
  onComplete: () => void
}

type WasteKind = '可回收' | '危险废料'

interface WasteSample {
  id: string
  title: string
  summary: string
  kind: WasteKind
  tip: string
}

interface TrainingRecord {
  id: string
  title: string
  kind: WasteKind
  confidence: number
}

const WASTE_SAMPLES: WasteSample[] = [
  {
    id: 'metal-can',
    title: '金属罐',
    summary: '铝合金外壳完整，没有明显腐蚀和泄漏。',
    kind: '可回收',
    tip: '材质稳定、可以再加工利用，适合归入可回收类别。',
  },
  {
    id: 'used-battery',
    title: '废弃电池',
    summary: '外壳破损，内部电解液可能渗出。',
    kind: '危险废料',
    tip: '它可能含有有害化学物质，必须单独处理。',
  },
  {
    id: 'circuit-board',
    title: '旧电路板',
    summary: '主板拆解后还能回收金属和部分元件。',
    kind: '可回收',
    tip: '它属于可再利用电子材料，但仍需要规范回收。',
  },
  {
    id: 'chemical-bottle',
    title: '化学试剂瓶',
    summary: '瓶内残留未知液体，标签提示具有腐蚀性。',
    kind: '危险废料',
    tip: '残留试剂会带来污染风险，不能进入普通回收线。',
  },
  {
    id: 'plastic-pack',
    title: '塑料包装壳',
    summary: '清洁干燥，没有被危险液体污染。',
    kind: '可回收',
    tip: '材质单一且状态良好，适合回收再利用。',
  },
  {
    id: 'fuel-filter',
    title: '污染过滤芯',
    summary: '吸附过燃料残渣，已经变色并带有刺激性气味。',
    kind: '危险废料',
    tip: '它含有污染物和残余燃料，需要作为危险废料处理。',
  },
]

export default function KP6ClassificationGame({ onComplete }: KP6ClassificationGameProps) {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [records, setRecords] = useState<TrainingRecord[]>([])
  const [feedback, setFeedback] = useState({
    tone: 'neutral' as 'neutral' | 'correct' | 'wrong',
    text: '观察样本特征，再告诉蓝核它属于哪个类别。',
  })
  const [locked, setLocked] = useState(false)
  const [wrongKind, setWrongKind] = useState<WasteKind | null>(null)

  const currentSample = WASTE_SAMPLES[currentIndex]
  const totalSamples = WASTE_SAMPLES.length
  const done = records.length === totalSamples
  const confidence = Math.min(96, 38 + records.length * 9)

  useEffect(() => {
    if (!done) return undefined

    setFeedback({
      tone: 'correct',
      text: '训练完成：蓝核已经掌握了基础分类规律，分类模块已准备上线。',
    })

    const timer = setTimeout(onComplete, 1200)
    return () => clearTimeout(timer)
  }, [done, onComplete])

  function handleChoose(nextKind: WasteKind) {
    if (locked || !currentSample || done) return

    if (nextKind === currentSample.kind) {
      const nextConfidence = Math.min(96, 38 + (records.length + 1) * 9)

      setLocked(true)
      setRecords((prev) => [
        ...prev,
        {
          id: currentSample.id,
          title: currentSample.title,
          kind: currentSample.kind,
          confidence: nextConfidence,
        },
      ])
      setFeedback({
        tone: 'correct',
        text: `示范已记录：${currentSample.tip}`,
      })

      if (currentIndex < totalSamples - 1) {
        setTimeout(() => {
          setCurrentIndex((prev) => prev + 1)
          setLocked(false)
          setFeedback({
            tone: 'neutral',
            text: '下一件样本已送达，继续训练蓝核。',
          })
        }, 950)
      }

      return
    }

    setWrongKind(nextKind)
    setFeedback({
      tone: 'wrong',
      text: `再想想：${currentSample.tip}`,
    })
    setTimeout(() => {
      setWrongKind((current) => (current === nextKind ? null : current))
    }, 700)
  }

  return (
    <div className="kp6-trainer">
      <div className="kp6-trainer__header">
        <div>
          <h2 className="kp6-trainer__title">废料分类训练师</h2>
          <p className="kp6-trainer__hint">你不是在替蓝核做题，而是在给它做分类示范。</p>
        </div>

        <div className="kp6-trainer__stats">
          <div className="kp6-trainer__stat">
            <span className="kp6-trainer__stat-label">训练样本</span>
            <strong>{records.length} / {totalSamples}</strong>
          </div>
          <div className="kp6-trainer__stat">
            <span className="kp6-trainer__stat-label">分类置信度</span>
            <strong>{confidence}%</strong>
          </div>
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={`${feedback.tone}-${feedback.text}`}
          className={`kp6-trainer__feedback kp6-trainer__feedback--${feedback.tone}`}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.35 }}
        >
          {feedback.text}
        </motion.div>
      </AnimatePresence>

      <div className="kp6-trainer__body">
        <div className="kp6-trainer__stage">
          <AnimatePresence mode="wait">
            {!done && currentSample ? (
              <motion.div
                key={currentSample.id}
                className="kp6-trainer__sample"
                initial={{ opacity: 0, y: 22 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -18 }}
                transition={{ duration: 0.35 }}
              >
                <p className="kp6-trainer__sample-label">
                  训练样本 {currentIndex + 1} / {totalSamples}
                </p>
                <h3 className="kp6-trainer__sample-title">{currentSample.title}</h3>
                <p className="kp6-trainer__sample-summary">{currentSample.summary}</p>

                <div className="kp6-trainer__choices">
                  <button
                    type="button"
                    className={`kp6-trainer__choice kp6-trainer__choice--recycle${wrongKind === '可回收' ? ' kp6-trainer__choice--wrong' : ''}`}
                    onClick={() => handleChoose('可回收')}
                    disabled={locked}
                  >
                    放入可回收
                  </button>
                  <button
                    type="button"
                    className={`kp6-trainer__choice kp6-trainer__choice--hazard${wrongKind === '危险废料' ? ' kp6-trainer__choice--wrong' : ''}`}
                    onClick={() => handleChoose('危险废料')}
                    disabled={locked}
                  >
                    放入危险废料
                  </button>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="complete"
                className="kp6-trainer__complete"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.35 }}
              >
                <p className="kp6-trainer__sample-label">训练完成</p>
                <h3 className="kp6-trainer__sample-title">蓝核已掌握基础分类规律</h3>
                <p className="kp6-trainer__sample-summary">
                  你的示范样本已经写入蓝核的训练记录，它现在能更有把握地判断新物品属于哪一类。
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="kp6-trainer__history">
          <h3 className="kp6-trainer__history-title">已学习样本</h3>
          <div className="kp6-trainer__history-list">
            {records.length === 0 ? (
              <p className="kp6-trainer__history-empty">蓝核还没有拿到训练样本。</p>
            ) : (
              records.map((record) => (
                <div key={record.id} className="kp6-trainer__history-item">
                  <div>
                    <p className="kp6-trainer__history-name">{record.title}</p>
                    <p className="kp6-trainer__history-meta">
                      已学会分类为 <strong>{record.kind}</strong>
                    </p>
                  </div>
                  <span className="kp6-trainer__history-confidence">{record.confidence}%</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
