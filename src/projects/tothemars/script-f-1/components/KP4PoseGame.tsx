import { useEffect, useRef, useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { PoseLandmarker, FilesetResolver } from '@mediapipe/tasks-vision'

/* ── Types ── */
interface KP4PoseGameProps {
  onComplete: () => void
}

type GamePhase = 'intro' | 'loading' | 'detecting' | 'wave-prompt' | 'wave-detected' | 'done'

/* ── Skeleton connections (matching MediaPipe Pose topology) ── */
const POSE_CONNECTIONS: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 7],
  [0, 4], [4, 5], [5, 6], [6, 8],
  [9, 10],
  [11, 12],
  [11, 13], [13, 15], [15, 17], [15, 19], [15, 21], [17, 19],
  [12, 14], [14, 16], [16, 18], [16, 20], [16, 22], [18, 20],
  [11, 23], [12, 24], [23, 24],
  [23, 25], [25, 27], [27, 29], [27, 31], [29, 31],
  [24, 26], [26, 28], [28, 30], [28, 32], [30, 32],
]

/* ── Wave detection helper ── */
function detectWave(
  landmarks: { x: number; y: number; z: number; visibility?: number }[],
  prevWristY: React.MutableRefObject<number[]>,
): boolean {
  // Right wrist = 16, Right shoulder = 12
  const wrist = landmarks[16]
  const shoulder = landmarks[12]
  if (!wrist || !shoulder) return false
  if ((wrist.visibility ?? 0) < 0.5) return false

  // Wrist must be above shoulder
  if (wrist.y > shoulder.y) {
    prevWristY.current = []
    return false
  }

  prevWristY.current.push(wrist.y)
  if (prevWristY.current.length > 20) prevWristY.current.shift()

  // Detect oscillation: count direction changes
  const ys = prevWristY.current
  if (ys.length < 8) return false
  let dirChanges = 0
  for (let i = 2; i < ys.length; i++) {
    const d1 = ys[i - 1] - ys[i - 2]
    const d2 = ys[i] - ys[i - 1]
    if (d1 * d2 < 0) dirChanges++
  }
  return dirChanges >= 3
}

/* ── Component ── */
export default function KP4PoseGame({ onComplete }: KP4PoseGameProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const landmarkerRef = useRef<PoseLandmarker | null>(null)
  const rafRef = useRef<number>(0)
  const prevWristY = useRef<number[]>([])
  const streamRef = useRef<MediaStream | null>(null)

  const [phase, setPhase] = useState<GamePhase>('intro')
  const [error, setError] = useState<string | null>(null)
  const [keypointCount, setKeypointCount] = useState(0)
  const [bluecoreLines, setBluecoreLines] = useState<string[]>([])

  /* ── Cleanup ── */
  const cleanup = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current)
    landmarkerRef.current?.close()
    landmarkerRef.current = null
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop())
      streamRef.current = null
    }
  }, [])

  useEffect(() => cleanup, [cleanup])

  /* ── Start camera + MediaPipe ── */
  const startCamera = useCallback(async () => {
    setPhase('loading')
    setError(null)
    try {
      // Init MediaPipe
      const vision = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm'
      )
      const poseLandmarker = await PoseLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',
          delegate: 'GPU',
        },
        runningMode: 'VIDEO',
        numPoses: 1,
      })
      landmarkerRef.current = poseLandmarker

      // Open camera
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      })
      streamRef.current = stream

      const video = videoRef.current!
      video.srcObject = stream
      await video.play()

      setPhase('detecting')

      // Show first bluecore line after a moment
      setTimeout(() => {
        setBluecoreLines(['正在扫描……'])
      }, 1500)

      setTimeout(() => {
        setPhase('wave-prompt')
        setBluecoreLines(prev => [...prev, '我看到了一组坐标点。试试向我挥挥手？'])
      }, 4000)

      // Start detection loop
      const detect = () => {
        if (!landmarkerRef.current || video.paused || video.ended) return
        const now = performance.now()
        const result = poseLandmarker.detectForVideo(video, now)

        const canvas = canvasRef.current
        if (canvas && result.landmarks?.length > 0) {
          const ctx = canvas.getContext('2d')!
          canvas.width = video.videoWidth
          canvas.height = video.videoHeight
          ctx.clearRect(0, 0, canvas.width, canvas.height)

          const lm = result.landmarks[0]
          setKeypointCount(lm.filter(p => (p.visibility ?? 0) > 0.5).length)

          // Draw connections
          ctx.strokeStyle = 'rgba(91,141,173,0.6)'
          ctx.lineWidth = 2
          for (const [a, b] of POSE_CONNECTIONS) {
            const pa = lm[a], pb = lm[b]
            if ((pa.visibility ?? 0) < 0.3 || (pb.visibility ?? 0) < 0.3) continue
            ctx.beginPath()
            ctx.moveTo(pa.x * canvas.width, pa.y * canvas.height)
            ctx.lineTo(pb.x * canvas.width, pb.y * canvas.height)
            ctx.stroke()
          }

          // Draw keypoints
          for (const p of lm) {
            if ((p.visibility ?? 0) < 0.3) continue
            ctx.beginPath()
            ctx.arc(p.x * canvas.width, p.y * canvas.height, 4, 0, 2 * Math.PI)
            ctx.fillStyle = '#5b8dad'
            ctx.fill()
            ctx.strokeStyle = '#fff'
            ctx.lineWidth = 1.5
            ctx.stroke()
          }

          // Wave detection
          if (detectWave(lm, prevWristY)) {
            setPhase(prev => {
              if (prev === 'wave-prompt') {
                setBluecoreLines(prev => [...prev, '检测到挥手动作！'])
                setTimeout(() => {
                  setBluecoreLines(prev => [...prev, '我……看到你了。但你在我眼里，是一组坐标点。'])
                  setPhase('done')
                }, 1500)
                return 'wave-detected'
              }
              return prev
            })
          }
        }

        rafRef.current = requestAnimationFrame(detect)
      }
      rafRef.current = requestAnimationFrame(detect)
    } catch (err: any) {
      console.error('KP4 camera error:', err)
      if (err.name === 'NotAllowedError') {
        setError('摄像头权限被拒绝。请在浏览器设置中允许摄像头访问。')
      } else if (err.name === 'NotFoundError') {
        setError('未检测到摄像头设备。')
      } else {
        setError(`初始化失败：${err.message || '未知错误'}`)
      }
      setPhase('intro')
    }
  }, [])

  /* ── Complete game ── */
  const handleComplete = useCallback(() => {
    cleanup()
    onComplete()
  }, [cleanup, onComplete])

  /* ── Skip for devices without camera ── */
  const handleSkip = useCallback(() => {
    cleanup()
    onComplete()
  }, [cleanup, onComplete])

  /* ── Render ── */
  return (
    <div className="sf1__game" style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      justifyContent: 'center', minHeight: '60vh', gap: '1rem',
      padding: '1rem',
    }}>
      {/* ─ Intro phase ─ */}
      {phase === 'intro' && (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6 }}
          style={{ textAlign: 'center' }}
        >
          <h2 className="sf1__title">摄像头感知游戏</h2>
          <p className="sf1__desc" style={{ fontSize: '0.95rem', marginTop: '0.75rem', maxWidth: '28rem' }}>
            蓝核需要"看见"你。打开摄像头，体验 AI 如何把你变成一组坐标点。
          </p>
          {error && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              style={{ color: '#c0392b', fontSize: '0.85rem', marginTop: '0.5rem' }}
            >
              {error}
            </motion.p>
          )}
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', marginTop: '1.5rem' }}>
            <motion.button
              className="sf1__game-btn"
              onClick={startCamera}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              style={{
                padding: '0.75rem 2rem', fontSize: '1rem', fontWeight: 600,
                color: '#fff', background: '#5b8dad', border: 'none',
                borderRadius: '8px', cursor: 'pointer',
              }}
            >
              开启摄像头
            </motion.button>
            <motion.button
              onClick={handleSkip}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              style={{
                padding: '0.75rem 1.5rem', fontSize: '0.9rem', fontWeight: 500,
                color: 'rgba(26,26,46,0.5)', background: 'transparent',
                border: '1px solid rgba(26,26,46,0.15)', borderRadius: '8px', cursor: 'pointer',
              }}
            >
              跳过
            </motion.button>
          </div>
        </motion.div>
      )}

      {/* ─ Loading phase ─ */}
      {phase === 'loading' && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          style={{ textAlign: 'center' }}
        >
          <div style={{
            width: 40, height: 40, border: '3px solid rgba(91,141,173,0.2)',
            borderTopColor: '#5b8dad', borderRadius: '50%',
            margin: '0 auto 1rem',
            animation: 'spin 1s linear infinite',
          }} />
          <p className="sf1__desc">正在初始化感知模块……</p>
          <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
        </motion.div>
      )}

      {/* ─ Camera view ─ */}
      {(phase === 'detecting' || phase === 'wave-prompt' || phase === 'wave-detected' || phase === 'done') && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.75rem', width: '100%', maxWidth: '500px' }}
        >
          {/* Video + canvas overlay */}
          <div style={{
            position: 'relative', width: '100%', aspectRatio: '4/3',
            borderRadius: '12px', overflow: 'hidden',
            border: '1px solid rgba(196,149,106,0.24)',
            boxShadow: '0 12px 30px rgba(90,62,43,0.12)',
            background: '#f4ede6',
          }}>
            <video
              ref={videoRef}
              playsInline
              muted
              style={{
                width: '100%', height: '100%', objectFit: 'cover',
                transform: 'scaleX(-1)',
              }}
            />
            <canvas
              ref={canvasRef}
              style={{
                position: 'absolute', top: 0, left: 0,
                width: '100%', height: '100%',
                transform: 'scaleX(-1)',
              }}
            />
            {/* Keypoint counter overlay */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
              style={{
                position: 'absolute', top: 8, right: 8,
                background: 'rgba(255,255,255,0.82)', color: 'rgba(31,36,51,0.72)',
                border: '1px solid rgba(196,149,106,0.2)',
                padding: '0.25rem 0.6rem', borderRadius: '6px',
                fontSize: '0.75rem', fontFamily: 'monospace',
              }}
            >
              keypoints: {keypointCount}
            </motion.div>
          </div>

          {/* Blue Core dialogue */}
          <div style={{
            minHeight: '4rem', display: 'flex', flexDirection: 'column',
            alignItems: 'center', gap: '0.4rem', textAlign: 'center',
          }}>
            <AnimatePresence>
              {bluecoreLines.map((line) => (
                <motion.p
                  key={line}
                  className="sf1__bluecore-voice"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6 }}
                  style={{ fontSize: '0.9rem', margin: 0 }}
                >
                  "{line}"
                </motion.p>
              ))}
            </AnimatePresence>
          </div>

          {/* Complete button (appears in done phase) */}
          <AnimatePresence>
            {phase === 'done' && (
              <motion.button
                className="sf1__game-btn"
                onClick={handleComplete}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1, duration: 0.5 }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                style={{
                  padding: '0.75rem 2rem', fontSize: '1rem', fontWeight: 600,
                  color: '#fff', background: '#5b8dad', border: 'none',
                  borderRadius: '8px', cursor: 'pointer', marginTop: '0.5rem',
                }}
              >
                感知模块已激活 →
              </motion.button>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </div>
  )
}
