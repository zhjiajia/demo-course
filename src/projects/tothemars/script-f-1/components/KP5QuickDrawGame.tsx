import { useEffect, useRef, useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'motion/react'

/* ── Types ── */
interface KP5QuickDrawGameProps {
  onComplete: () => void
}

type GamePhase = 'intro' | 'drawing' | 'guessing' | 'result' | 'done'

interface DrawPrompt {
  word: string
  label: string
  wrongGuesses: string[]  // guesses for early rounds (intentionally wrong)
  closeGuess: string      // almost-right guess for middle rounds
}

/* ── Prompt data ── */
const PROMPTS: DrawPrompt[] = [
  {
    word: 'sun',
    label: '太阳',
    wrongGuesses: ['甜甜圈', '轮胎', '一个洞'],
    closeGuess: '月亮',
  },
  {
    word: 'house',
    label: '房子',
    wrongGuesses: ['三角形', '一座山', '帐篷'],
    closeGuess: '城堡',
  },
  {
    word: 'tree',
    label: '树',
    wrongGuesses: ['棒棒糖', '一把伞', '蘑菇'],
    closeGuess: '花',
  },
  {
    word: 'cat',
    label: '猫',
    wrongGuesses: ['外星人', '土豆', '一个怪兽'],
    closeGuess: '兔子',
  },
  {
    word: 'star',
    label: '星星',
    wrongGuesses: ['海胆', '爆炸', '花'],
    closeGuess: '雪花',
  },
]

/* ── Blue Core personality responses ── */
const WRONG_REACTIONS = [
  '嗯...这是...一团混沌？',
  '我觉得这是...某种未知生物？',
  '这个形状让我很困惑...',
  '我的特征识别模块好像还在启动中...',
]

const CLOSE_REACTIONS = [
  '等等，我好像看到一些规律了...',
  '这次感觉不一样了，我能捕捉到一些特征...',
  '我的神经网络在调整权重...',
]

const CORRECT_REACTIONS = [
  '我认出来了！',
  '是它！我终于看懂了！',
  '特征匹配成功！我越来越厉害了！',
]

/* ── Canvas drawing helpers ── */
function getCanvasPoint(
  e: React.MouseEvent | React.TouchEvent,
  canvas: HTMLCanvasElement,
): { x: number; y: number } | null {
  const rect = canvas.getBoundingClientRect()
  if ('touches' in e) {
    const touch = e.touches[0]
    if (!touch) return null
    return { x: touch.clientX - rect.left, y: touch.clientY - rect.top }
  }
  return { x: (e as React.MouseEvent).clientX - rect.left, y: (e as React.MouseEvent).clientY - rect.top }
}

/* ── Main component ── */
export default function KP5QuickDrawGame({ onComplete }: KP5QuickDrawGameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const isDrawingRef = useRef(false)
  const lastPointRef = useRef<{ x: number; y: number } | null>(null)
  const hasStrokesRef = useRef(false)

  const [phase, setPhase] = useState<GamePhase>('intro')
  const [round, setRound] = useState(0)
  const [currentPrompt, setCurrentPrompt] = useState<DrawPrompt>(PROMPTS[0])
  const [guess, setGuess] = useState('')
  const [reaction, setReaction] = useState('')
  const [isCorrect, setIsCorrect] = useState(false)
  const [showConfetti, setShowConfetti] = useState(false)
  const [timer, setTimer] = useState(8)
  const [guessHistory, setGuessHistory] = useState<{ prompt: string; guess: string; correct: boolean }[]>([])
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const totalRounds = 4

  /* pick a unique prompt for each round */
  const pickPrompt = useCallback((roundIdx: number) => {
    const prompt = PROMPTS[roundIdx % PROMPTS.length]
    setCurrentPrompt(prompt)
  }, [])

  /* clear canvas */
  const clearCanvas = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    hasStrokesRef.current = false
  }, [])

  /* start a round */
  const startRound = useCallback((roundIdx: number) => {
    pickPrompt(roundIdx)
    setPhase('drawing')
    setGuess('')
    setReaction('')
    setIsCorrect(false)
    setTimer(8)
    clearCanvas()

    // countdown timer
    if (timerRef.current) clearInterval(timerRef.current)
    timerRef.current = setInterval(() => {
      setTimer(prev => {
        if (prev <= 1) {
          if (timerRef.current) clearInterval(timerRef.current)
          submitDrawing(roundIdx)
          return 0
        }
        return prev - 1
      })
    }, 1000)
  }, [pickPrompt, clearCanvas])

  /* Submit drawing and generate guess */
  const submitDrawing = useCallback((roundIdx?: number) => {
    const r = roundIdx ?? round
    if (timerRef.current) clearInterval(timerRef.current)
    setPhase('guessing')

    const prompt = PROMPTS[r % PROMPTS.length]

    // Simulate AI learning: early rounds wrong, later rounds correct
    setTimeout(() => {
      let guessText: string
      let correct: boolean
      let reactionText: string

      if (r === 0) {
        // Round 1: completely wrong
        const wrongIdx = Math.floor(Math.random() * prompt.wrongGuesses.length)
        guessText = prompt.wrongGuesses[wrongIdx]
        correct = false
        reactionText = WRONG_REACTIONS[Math.floor(Math.random() * WRONG_REACTIONS.length)]
      } else if (r === 1) {
        // Round 2: still wrong but different
        const wrongIdx = Math.floor(Math.random() * prompt.wrongGuesses.length)
        guessText = prompt.wrongGuesses[wrongIdx]
        correct = false
        reactionText = WRONG_REACTIONS[Math.floor(Math.random() * WRONG_REACTIONS.length)]
      } else if (r === 2) {
        // Round 3: close guess
        guessText = prompt.closeGuess
        correct = false
        reactionText = CLOSE_REACTIONS[Math.floor(Math.random() * CLOSE_REACTIONS.length)]
      } else {
        // Round 4+: correct!
        guessText = prompt.label
        correct = true
        reactionText = CORRECT_REACTIONS[Math.floor(Math.random() * CORRECT_REACTIONS.length)]
      }

      setGuess(guessText)
      setIsCorrect(correct)
      setReaction(reactionText)
      setPhase('result')
      setGuessHistory(prev => [...prev, { prompt: prompt.label, guess: guessText, correct }])

      if (correct && r >= totalRounds - 1) {
        setShowConfetti(true)
      }
    }, 1200 + Math.random() * 800) // simulate "thinking" time
  }, [round])

  /* Next round or finish */
  const handleNext = useCallback(() => {
    const nextRound = round + 1
    if (nextRound >= totalRounds) {
      setPhase('done')
    } else {
      setRound(nextRound)
      startRound(nextRound)
    }
  }, [round, startRound])

  /* cleanup timer */
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [])

  /* ── Drawing handlers ── */
  const handlePointerDown = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    if (phase !== 'drawing') return
    const canvas = canvasRef.current
    if (!canvas) return
    const point = getCanvasPoint(e, canvas)
    if (!point) return
    isDrawingRef.current = true
    lastPointRef.current = point
    hasStrokesRef.current = true
  }, [phase])

  const handlePointerMove = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawingRef.current || phase !== 'drawing') return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const point = getCanvasPoint(e, canvas)
    if (!point || !lastPointRef.current) return

    ctx.beginPath()
    ctx.moveTo(lastPointRef.current.x, lastPointRef.current.y)
    ctx.lineTo(point.x, point.y)
    ctx.strokeStyle = '#1a1a2e'
    ctx.lineWidth = 3
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.stroke()
    lastPointRef.current = point
  }, [phase])

  const handlePointerUp = useCallback(() => {
    isDrawingRef.current = false
    lastPointRef.current = null
  }, [])

  /* ── Accuracy indicator ── */
  const accuracy = round === 0 ? 5 : round === 1 ? 20 : round === 2 ? 65 : 95

  /* ── Render ── */
  return (
    <div className="kp5-qdraw">
      {/* Intro phase */}
      <AnimatePresence mode="wait">
        {phase === 'intro' && (
          <motion.div
            key="intro"
            className="kp5-qdraw__intro"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.5 }}
          >
            <h2 className="sf1__title" style={{ fontSize: 'clamp(1.5rem, 4vw, 2.5rem)' }}>
              Quick Draw
            </h2>
            <p className="sf1__desc" style={{ maxWidth: 420, margin: '0.5rem auto' }}>
              画出指定的物体，看蓝核能不能猜出来！
            </p>
            <p className="sf1__desc" style={{ fontSize: '0.85rem', color: 'rgba(26,26,46,0.4)' }}>
              蓝核的模式识别模块正在启动中，一开始可能猜不准...
            </p>
            <motion.button
              className="kp5-qdraw__btn"
              onClick={() => startRound(0)}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              开始画画
            </motion.button>
          </motion.div>
        )}

        {/* Drawing phase */}
        {phase === 'drawing' && (
          <motion.div
            key="drawing"
            className="kp5-qdraw__draw-area"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            <div className="kp5-qdraw__header">
              <div className="kp5-qdraw__round-info">
                <span className="kp5-qdraw__round-badge">
                  第 {round + 1}/{totalRounds} 轮
                </span>
                <span className="kp5-qdraw__accuracy-bar">
                  <span className="kp5-qdraw__accuracy-label">识别准确率</span>
                  <span className="kp5-qdraw__accuracy-track">
                    <motion.span
                      className="kp5-qdraw__accuracy-fill"
                      initial={{ width: 0 }}
                      animate={{ width: `${accuracy}%` }}
                      transition={{ duration: 0.8, ease: 'easeOut' }}
                      style={{
                        background: accuracy < 30 ? '#d9534f' : accuracy < 70 ? '#e8a44a' : '#5cb85c',
                      }}
                    />
                  </span>
                  <span className="kp5-qdraw__accuracy-value">{accuracy}%</span>
                </span>
              </div>
              <div className="kp5-qdraw__timer" data-urgent={timer <= 3 ? '' : undefined}>
                {timer}s
              </div>
            </div>

            <motion.p
              className="kp5-qdraw__prompt-text"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: 'spring', stiffness: 300, damping: 20 }}
            >
              请画: <strong>{currentPrompt.label}</strong>
            </motion.p>

            <div className="kp5-qdraw__canvas-wrap">
              <canvas
                ref={canvasRef}
                width={320}
                height={320}
                className="kp5-qdraw__canvas"
                onMouseDown={handlePointerDown}
                onMouseMove={handlePointerMove}
                onMouseUp={handlePointerUp}
                onMouseLeave={handlePointerUp}
                onTouchStart={handlePointerDown}
                onTouchMove={handlePointerMove}
                onTouchEnd={handlePointerUp}
              />
            </div>

            <div className="kp5-qdraw__draw-actions">
              <button className="kp5-qdraw__btn kp5-qdraw__btn--secondary" onClick={clearCanvas}>
                清除
              </button>
              <button className="kp5-qdraw__btn" onClick={() => submitDrawing()}>
                提交给蓝核
              </button>
            </div>
          </motion.div>
        )}

        {/* Guessing phase — AI thinking */}
        {phase === 'guessing' && (
          <motion.div
            key="guessing"
            className="kp5-qdraw__guessing"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className="kp5-qdraw__thinking">
              <motion.div
                className="kp5-qdraw__thinking-dots"
                animate={{ opacity: [0.3, 1, 0.3] }}
                transition={{ duration: 1.2, repeat: Infinity }}
              >
                <span />
                <span />
                <span />
              </motion.div>
              <p className="sf1__desc">蓝核正在分析你的画作...</p>
            </div>
          </motion.div>
        )}

        {/* Result phase */}
        {phase === 'result' && (
          <motion.div
            key="result"
            className="kp5-qdraw__result"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.4 }}
          >
            <div className={`kp5-qdraw__guess-card ${isCorrect ? 'kp5-qdraw__guess-card--correct' : 'kp5-qdraw__guess-card--wrong'}`}>
              <p className="kp5-qdraw__guess-label">蓝核的猜测：</p>
              <motion.p
                className="kp5-qdraw__guess-text"
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 400, damping: 15 }}
              >
                "{guess}"
              </motion.p>
              <p className="kp5-qdraw__guess-answer">
                {isCorrect ? '猜对了！' : `正确答案：${currentPrompt.label}`}
              </p>
            </div>

            <motion.p
              className="sf1__bluecore-voice"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5, duration: 0.6 }}
            >
              "{reaction}"
            </motion.p>

            {showConfetti && (
              <motion.div
                className="kp5-qdraw__confetti"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
              >
                {Array.from({ length: 12 }).map((_, i) => (
                  <motion.span
                    key={i}
                    className="kp5-qdraw__confetti-piece"
                    style={{
                      left: `${10 + Math.random() * 80}%`,
                      background: ['#5b8dad', '#e8a44a', '#7a9a6d', '#d9534f', '#9b59b6'][i % 5],
                    }}
                    initial={{ y: -20, opacity: 1, rotate: 0 }}
                    animate={{
                      y: 200 + Math.random() * 100,
                      opacity: 0,
                      rotate: 360 + Math.random() * 360,
                    }}
                    transition={{ duration: 1.5 + Math.random(), delay: i * 0.05, ease: 'easeOut' }}
                  />
                ))}
              </motion.div>
            )}

            <motion.button
              className="kp5-qdraw__btn"
              onClick={handleNext}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1, duration: 0.4 }}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              {round >= totalRounds - 1 ? '查看结果' : '下一轮'}
            </motion.button>
          </motion.div>
        )}

        {/* Done phase — summary */}
        {phase === 'done' && (
          <motion.div
            key="done"
            className="kp5-qdraw__done"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <h2 className="sf1__title" style={{ fontSize: 'clamp(1.3rem, 3.5vw, 2rem)' }}>
              蓝核的学习过程
            </h2>

            <div className="kp5-qdraw__history">
              {guessHistory.map((entry, i) => (
                <motion.div
                  key={i}
                  className={`kp5-qdraw__history-row ${entry.correct ? 'kp5-qdraw__history-row--correct' : ''}`}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.2, duration: 0.4 }}
                >
                  <span className="kp5-qdraw__history-round">第{i + 1}轮</span>
                  <span className="kp5-qdraw__history-prompt">{entry.prompt}</span>
                  <span className="kp5-qdraw__history-arrow">&rarr;</span>
                  <span className="kp5-qdraw__history-guess">{entry.guess}</span>
                  <span className={`kp5-qdraw__history-icon ${entry.correct ? 'kp5-qdraw__history-icon--correct' : 'kp5-qdraw__history-icon--wrong'}`}>
                    {entry.correct ? '\u2713' : '\u2717'}
                  </span>
                </motion.div>
              ))}
            </div>

            <motion.p
              className="sf1__bluecore-voice"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: guessHistory.length * 0.2 + 0.5, duration: 0.6 }}
            >
              "从一无所知到准确识别——这就是机器学习的力量！"
            </motion.p>

            <motion.p
              className="sf1__desc"
              style={{ fontSize: '0.85rem', color: 'rgba(26,26,46,0.45)', maxWidth: 400, margin: '0 auto' }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: guessHistory.length * 0.2 + 1.2 }}
            >
              每一轮，蓝核都在调整自己的"神经网络权重"，<br />
              就像你学认字一样——看得越多，认得越准。
            </motion.p>

            <motion.button
              className="kp5-qdraw__btn"
              onClick={onComplete}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: guessHistory.length * 0.2 + 1.8 }}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              蓝核已学会识别
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
