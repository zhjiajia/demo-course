import { motion } from 'motion/react'

/**
 * Side-by-side comparison: Human brain vs AI brain.
 * showHuman / showAI control which side is visible.
 */
export default function BrainCompare({
  showHuman = false,
  showAI = false,
}: {
  showHuman: boolean
  showAI: boolean
}) {
  return (
    <svg viewBox="0 0 420 200" className="sf1__svg" fill="none">
      {/* divider line */}
      <line x1="210" y1="30" x2="210" y2="170" stroke="rgba(90,62,43,0.15)" strokeWidth="1" strokeDasharray="4 4" />

      {/* ── Human side ── */}
      {showHuman && (
        <motion.g
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6 }}
        >
          <text x="105" y="30" textAnchor="middle" fill="#5a3e2b" fontSize="13" fontWeight="700">
            人类思维
          </text>

          {/* brain outline */}
          <ellipse cx="105" cy="85" rx="40" ry="35" stroke="#c4956a" strokeWidth="1.5" fill="rgba(196,149,106,0.08)" />
          <path d="M85 85 Q95 65 105 85 Q115 65 125 85" stroke="#c4956a" strokeWidth="1" fill="none" />

          {/* traits */}
          {['直觉 + 情感', '经验驱动', '灵活创造'].map((text, i) => (
            <motion.g
              key={text}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 + i * 0.2, duration: 0.4 }}
            >
              <rect
                x="55" y={133 + i * 20} width="100" height="16" rx="3"
                fill="rgba(196,149,106,0.1)" stroke="#c4956a" strokeWidth="0.8"
              />
              <text x="105" y={144 + i * 20} textAnchor="middle" fill="#5a3e2b" fontSize="10">
                {text}
              </text>
            </motion.g>
          ))}
        </motion.g>
      )}

      {/* ── AI side ── */}
      {showAI && (
        <motion.g
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
        >
          <text x="315" y="30" textAnchor="middle" fill="#5a3e2b" fontSize="13" fontWeight="700">
            AI 思维
          </text>

          {/* chip outline */}
          <rect x="280" y="50" width="70" height="70" rx="6" stroke="#5b8dad" strokeWidth="1.5" fill="rgba(91,141,173,0.08)" />
          {/* inner grid */}
          {[0, 1, 2].map((r) =>
            [0, 1, 2].map((c) => (
              <motion.rect
                key={`${r}-${c}`}
                x={288 + c * 18} y={58 + r * 18} width="12" height="12" rx="2"
                fill="rgba(91,141,173,0.15)" stroke="#5b8dad" strokeWidth="0.5"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.5 + (r * 3 + c) * 0.05 }}
              />
            )),
          )}
          {/* pins */}
          {[0, 1, 2].map((i) => (
            <line key={`pin-${i}`} x1={295 + i * 18} y1="120" x2={295 + i * 18} y2="128" stroke="#5b8dad" strokeWidth="1" />
          ))}

          {/* traits */}
          {['数据 + 算法', '模式识别', '大规模处理'].map((text, i) => (
            <motion.g
              key={text}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 + i * 0.2, duration: 0.4 }}
            >
              <rect
                x="265" y={133 + i * 20} width="100" height="16" rx="3"
                fill="rgba(91,141,173,0.1)" stroke="#5b8dad" strokeWidth="0.8"
              />
              <text x="315" y={144 + i * 20} textAnchor="middle" fill="#5a3e2b" fontSize="10">
                {text}
              </text>
            </motion.g>
          ))}
        </motion.g>
      )}
    </svg>
  )
}
