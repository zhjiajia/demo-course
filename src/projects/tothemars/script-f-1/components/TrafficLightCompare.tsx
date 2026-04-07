import { motion } from 'motion/react'

interface Props {
  showFixed?: boolean
  showSmart?: boolean
  showLabels?: boolean
}

/** Side-by-side traffic light comparison: fixed-timer vs smart-adaptive */
export default function TrafficLightCompare({
  showFixed = false,
  showSmart = false,
  showLabels = false,
}: Props) {
  return (
    <svg viewBox="0 0 400 280" className="sf1__svg" fill="none">
      {/* Left: Fixed timer traffic light */}
      {showFixed && (
        <motion.g
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6 }}
        >
          {/* pole */}
          <rect x="88" y="180" width="8" height="60" fill="#887060" />
          {/* body */}
          <rect x="70" y="60" width="44" height="120" fill="#887060" rx="6" />
          {/* lights */}
          <circle cx="92" cy="85" r="12" fill="#c0392b" opacity="0.8" />
          <circle cx="92" cy="115" r="12" fill="#f1c40f" opacity="0.3" />
          <circle cx="92" cy="145" r="12" fill="#27ae60" opacity="0.3" />

          {/* timer icon */}
          <circle cx="92" cy="45" r="10" fill="none" stroke="#a09080" strokeWidth="1.5" />
          <line x1="92" y1="45" x2="92" y2="38" stroke="#a09080" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="92" y1="45" x2="97" y2="45" stroke="#a09080" strokeWidth="1.5" strokeLinecap="round" />

          {/* clockwork gears - fixed pattern */}
          <motion.g
            animate={{ rotate: 360 }}
            transition={{ duration: 4, repeat: Infinity, ease: 'linear' }}
            style={{ transformOrigin: '60px 50px' }}
          >
            <circle cx="60" cy="50" r="6" fill="none" stroke="#b0a090" strokeWidth="1" />
            <line x1="60" y1="44" x2="60" y2="56" stroke="#b0a090" strokeWidth="0.8" />
            <line x1="54" y1="50" x2="66" y2="50" stroke="#b0a090" strokeWidth="0.8" />
          </motion.g>

          {/* red always on indicator */}
          <motion.circle
            cx="92" cy="85" r="14"
            fill="none" stroke="#c0392b" strokeWidth="1"
            animate={{ opacity: [0.3, 0.8, 0.3] }}
            transition={{ duration: 1.5, repeat: Infinity }}
          />
        </motion.g>
      )}

      {/* Right: Smart adaptive traffic light */}
      {showSmart && (
        <motion.g
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
        >
          {/* pole */}
          <rect x="298" y="180" width="8" height="60" fill="#607080" />
          {/* body */}
          <rect x="280" y="60" width="44" height="120" fill="#607080" rx="6" />
          {/* lights — green active */}
          <circle cx="302" cy="85" r="12" fill="#c0392b" opacity="0.3" />
          <circle cx="302" cy="115" r="12" fill="#f1c40f" opacity="0.3" />
          <circle cx="302" cy="145" r="12" fill="#27ae60" opacity="0.8" />

          {/* sensor eye on top */}
          <circle cx="302" cy="45" r="10" fill="#5b8dad" opacity="0.4" />
          <circle cx="302" cy="45" r="5" fill="#5b8dad" opacity="0.7" />
          <motion.circle
            cx="302" cy="45" r="12"
            fill="none" stroke="#5b8dad" strokeWidth="0.8"
            animate={{ scale: [1, 1.4, 1], opacity: [0.5, 0, 0.5] }}
            transition={{ duration: 2, repeat: Infinity }}
          />

          {/* data flow lines */}
          <motion.path
            d="M302 57 C302 62, 295 65, 290 70"
            stroke="#5b8dad" strokeWidth="1" fill="none" strokeDasharray="3 2"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1, delay: 0.5 }}
          />
          <motion.path
            d="M302 57 C302 62, 309 65, 314 70"
            stroke="#5b8dad" strokeWidth="1" fill="none" strokeDasharray="3 2"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1, delay: 0.7 }}
          />

          {/* green active glow */}
          <motion.circle
            cx="302" cy="145" r="14"
            fill="none" stroke="#27ae60" strokeWidth="1"
            animate={{ opacity: [0.3, 0.8, 0.3] }}
            transition={{ duration: 2, repeat: Infinity }}
          />

          {/* car silhouettes detected */}
          <rect x="340" y="140" width="20" height="10" fill="#a0b0c0" rx="2" opacity="0.5" />
          <rect x="340" y="155" width="20" height="10" fill="#a0b0c0" rx="2" opacity="0.3" />
        </motion.g>
      )}

      {/* Labels */}
      {showLabels && (
        <motion.g
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.6 }}
        >
          {/* Left label */}
          <text x="92" y="260" textAnchor="middle" fill="#5a3e2b" fontSize="13" fontWeight="600">
            定时红绿灯
          </text>
          <text x="92" y="275" textAnchor="middle" fill="#a09080" fontSize="10">
            固定规则，不会变通
          </text>

          {/* Right label */}
          <text x="302" y="260" textAnchor="middle" fill="#5b8dad" fontSize="13" fontWeight="600">
            智能红绿灯
          </text>
          <text x="302" y="275" textAnchor="middle" fill="#a09080" fontSize="10">
            感知车流，动态调整
          </text>

          {/* VS divider */}
          <text x="200" y="140" textAnchor="middle" fill="#c4956a" fontSize="18" fontWeight="700">
            VS
          </text>
          <line x1="160" y1="148" x2="145" y2="148" stroke="#c4956a" strokeWidth="1" opacity="0.5" />
          <line x1="240" y1="148" x2="255" y2="148" stroke="#c4956a" strokeWidth="1" opacity="0.5" />
        </motion.g>
      )}
    </svg>
  )
}
