import { motion } from 'motion/react'

interface Props {
  showFrame?: boolean
  showTrip?: boolean
}

export default function FlashbackTrip({
  showFrame = false,
  showTrip = false,
}: Props) {
  return (
    <svg
      viewBox="0 0 340 200"
      className="se1__svg"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Memory frame - dashed border */}
      {showFrame && (
        <motion.rect
          x="30"
          y="20"
          width="280"
          height="160"
          rx="16"
          stroke="#c4956a"
          strokeWidth="2"
          strokeDasharray="8 4"
          fill="rgba(196, 149, 106, 0.06)"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 1, ease: 'easeInOut' }}
        />
      )}

      {/* "Memory" label */}
      {showFrame && (
        <motion.text
          x="170"
          y="42"
          textAnchor="middle"
          fontSize="11"
          fill="#c4956a"
          fontWeight="600"
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.7 }}
          transition={{ delay: 0.5 }}
        >
          记忆回放
        </motion.text>
      )}

      {/* Ground inside frame */}
      {showFrame && (
        <motion.path
          d="M 60 150 Q 130 140 200 148 Q 260 152 300 145"
          stroke="#c4956a"
          strokeWidth="2"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.6, delay: 0.3 }}
        />
      )}

      {/* Stone inside frame */}
      {showFrame && (
        <motion.g
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
        >
          <ellipse cx="190" cy="144" rx="12" ry="7" fill="#8b7355" />
          <ellipse cx="190" cy="141" rx="10" ry="6" fill="#a08060" />
        </motion.g>
      )}

      {/* Person tripping */}
      {showTrip && (
        <motion.g
          initial={{ x: -20, rotate: 0 }}
          animate={{ x: 30, rotate: 25 }}
          transition={{ duration: 0.8, ease: 'easeIn' }}
          style={{ transformOrigin: '130px 150px' }}
        >
          {/* Head */}
          <circle cx="110" cy="100" r="8" fill="#5a3e2b" />
          {/* Body */}
          <line x1="110" y1="108" x2="115" y2="130" stroke="#5a3e2b" strokeWidth="2" strokeLinecap="round" />
          {/* Arms - flailing */}
          <motion.line
            x1="112" y1="114" x2="100" y2="106"
            stroke="#5a3e2b" strokeWidth="1.8" strokeLinecap="round"
            animate={{ x2: [100, 96, 100], y2: [106, 100, 106] }}
            transition={{ repeat: Infinity, duration: 0.4 }}
          />
          <motion.line
            x1="112" y1="114" x2="124" y2="108"
            stroke="#5a3e2b" strokeWidth="1.8" strokeLinecap="round"
            animate={{ x2: [124, 128, 124], y2: [108, 102, 108] }}
            transition={{ repeat: Infinity, duration: 0.4 }}
          />
          {/* Legs */}
          <line x1="115" y1="130" x2="105" y2="146" stroke="#5a3e2b" strokeWidth="1.8" strokeLinecap="round" />
          <line x1="115" y1="130" x2="126" y2="143" stroke="#5a3e2b" strokeWidth="1.8" strokeLinecap="round" />
        </motion.g>
      )}

      {/* Pain stars */}
      {showTrip && (
        <>
          {[0, 1, 2].map((i) => (
            <motion.text
              key={i}
              x={155 + i * 20}
              y={85 + (i % 2) * 15}
              fontSize="14"
              fill="#d45"
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: [0, 1.3, 1], opacity: [0, 1, 0.7] }}
              transition={{ delay: 0.5 + i * 0.15, duration: 0.4 }}
            >
              ✦
            </motion.text>
          ))}
        </>
      )}
    </svg>
  )
}
