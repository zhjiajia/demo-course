import { motion } from 'motion/react'

/**
 * 4 AI example icons: face unlock, voice assistant, recommendation, autonomous driving
 * Each reveals with stagger based on visibleCount prop.
 */
export default function AIExamplesGrid({ visibleCount = 0 }: { visibleCount: number }) {
  const examples = [
    { label: '刷脸解锁', icon: drawFace },
    { label: '语音助手', icon: drawMic },
    { label: '智能推荐', icon: drawThumbUp },
    { label: '自动驾驶', icon: drawCar },
  ]

  return (
    <svg viewBox="0 0 400 200" className="sf1__svg" fill="none">
      {examples.map((ex, i) => {
        const cx = 50 + i * 100
        const cy = 100
        if (i >= visibleCount) return null
        return (
          <motion.g
            key={ex.label}
            initial={{ opacity: 0, scale: 0 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: 'spring', stiffness: 200, damping: 18, delay: i * 0.2 }}
          >
            {/* circle bg */}
            <circle cx={cx} cy={cy - 10} r="32" fill="rgba(196,149,106,0.12)" stroke="#c4956a" strokeWidth="1.5" />
            {ex.icon(cx, cy - 10)}
            <text
              x={cx} y={cy + 38} textAnchor="middle"
              fill="#5a3e2b" fontSize="12" fontWeight="600"
            >
              {ex.label}
            </text>
          </motion.g>
        )
      })}
    </svg>
  )
}

/* ── tiny icon drawers ───────────────────────────────────────────────── */

function drawFace(cx: number, cy: number) {
  return (
    <g>
      <circle cx={cx} cy={cy - 2} r="14" stroke="#5b8dad" strokeWidth="1.5" fill="none" />
      <circle cx={cx - 5} cy={cy - 5} r="1.5" fill="#5b8dad" />
      <circle cx={cx + 5} cy={cy - 5} r="1.5" fill="#5b8dad" />
      <path d={`M${cx - 5} ${cy + 3} Q${cx} ${cy + 8} ${cx + 5} ${cy + 3}`} stroke="#5b8dad" strokeWidth="1.2" fill="none" />
    </g>
  )
}

function drawMic(cx: number, cy: number) {
  return (
    <g>
      <rect x={cx - 5} y={cy - 14} width="10" height="18" rx="5" stroke="#5b8dad" strokeWidth="1.5" fill="none" />
      <path d={`M${cx - 10} ${cy + 2} Q${cx - 10} ${cy + 12} ${cx} ${cy + 12} Q${cx + 10} ${cy + 12} ${cx + 10} ${cy + 2}`} stroke="#5b8dad" strokeWidth="1.2" fill="none" />
      <line x1={cx} y1={cy + 12} x2={cx} y2={cy + 17} stroke="#5b8dad" strokeWidth="1.2" />
    </g>
  )
}

function drawThumbUp(cx: number, cy: number) {
  return (
    <g>
      <path
        d={`M${cx - 8} ${cy} L${cx - 8} ${cy + 12} L${cx - 4} ${cy + 12} L${cx - 4} ${cy} Z`}
        stroke="#5b8dad" strokeWidth="1.2" fill="rgba(91,141,173,0.15)"
      />
      <path
        d={`M${cx - 4} ${cy} L${cx - 2} ${cy - 10} Q${cx} ${cy - 14} ${cx + 2} ${cy - 10} L${cx + 8} ${cy - 10} Q${cx + 10} ${cy - 10} ${cx + 10} ${cy - 8} L${cx + 10} ${cy} Q${cx + 10} ${cy + 2} ${cx + 8} ${cy + 2} L${cx - 4} ${cy + 2} Z`}
        stroke="#5b8dad" strokeWidth="1.2" fill="none"
      />
    </g>
  )
}

function drawCar(cx: number, cy: number) {
  return (
    <g>
      <path
        d={`M${cx - 14} ${cy + 6} L${cx - 12} ${cy - 2} L${cx - 8} ${cy - 8} L${cx + 8} ${cy - 8} L${cx + 12} ${cy - 2} L${cx + 14} ${cy + 6} Z`}
        stroke="#5b8dad" strokeWidth="1.5" fill="none"
      />
      <circle cx={cx - 8} cy={cy + 8} r="3" stroke="#5b8dad" strokeWidth="1.2" fill="none" />
      <circle cx={cx + 8} cy={cy + 8} r="3" stroke="#5b8dad" strokeWidth="1.2" fill="none" />
      {/* radar waves on top */}
      <motion.path
        d={`M${cx - 6} ${cy - 14} Q${cx} ${cy - 20} ${cx + 6} ${cy - 14}`}
        stroke="#c4956a" strokeWidth="1" fill="none"
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 0.8, 0] }}
        transition={{ duration: 1.5, repeat: Infinity }}
      />
    </g>
  )
}
