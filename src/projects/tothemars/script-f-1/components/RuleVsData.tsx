import { motion } from 'motion/react'

interface Props {
  showRule?: boolean
  showData?: boolean
  showArrow?: boolean
}

/** Rule-driven vs Data-driven comparison diagram */
export default function RuleVsData({
  showRule = false,
  showData = false,
  showArrow = false,
}: Props) {
  return (
    <svg viewBox="0 0 400 240" className="sf1__svg" fill="none">
      {/* Left: Rule-driven */}
      {showRule && (
        <motion.g
          initial={{ opacity: 0, x: -15 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6 }}
        >
          {/* Box */}
          <rect x="20" y="40" width="150" height="160" fill="#f0e6d8" rx="8" stroke="#c4956a" strokeWidth="1.5" />
          <text x="95" y="65" textAnchor="middle" fill="#5a3e2b" fontSize="13" fontWeight="700">
            规则驱动
          </text>

          {/* Rule flowchart */}
          {/* IF box */}
          <rect x="55" y="80" width="80" height="24" fill="#e8d8c6" rx="4" />
          <text x="95" y="96" textAnchor="middle" fill="#5a3e2b" fontSize="10">
            IF 温度 &gt; 30°
          </text>
          {/* arrow down */}
          <line x1="95" y1="104" x2="95" y2="118" stroke="#a09080" strokeWidth="1" />
          <polygon points="95,122 91,116 99,116" fill="#a09080" />
          {/* THEN box */}
          <rect x="55" y="124" width="80" height="24" fill="#e8d8c6" rx="4" />
          <text x="95" y="140" textAnchor="middle" fill="#5a3e2b" fontSize="10">
            THEN 开空调
          </text>
          {/* arrow down */}
          <line x1="95" y1="148" x2="95" y2="162" stroke="#a09080" strokeWidth="1" />
          <polygon points="95,166 91,160 99,160" fill="#a09080" />
          {/* fixed output */}
          <rect x="55" y="168" width="80" height="20" fill="#c4956a" rx="4" opacity="0.5" />
          <text x="95" y="182" textAnchor="middle" fill="#fff" fontSize="9" fontWeight="600">
            固定输出
          </text>
        </motion.g>
      )}

      {/* Right: Data-driven */}
      {showData && (
        <motion.g
          initial={{ opacity: 0, x: 15 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
        >
          {/* Box */}
          <rect x="230" y="40" width="150" height="160" fill="#e0eaf0" rx="8" stroke="#5b8dad" strokeWidth="1.5" />
          <text x="305" y="65" textAnchor="middle" fill="#5b8dad" fontSize="13" fontWeight="700">
            数据驱动
          </text>

          {/* Data points scatter */}
          <circle cx="260" cy="90" r="3" fill="#5b8dad" opacity="0.5" />
          <circle cx="280" cy="85" r="3" fill="#5b8dad" opacity="0.7" />
          <circle cx="300" cy="92" r="3" fill="#5b8dad" opacity="0.4" />
          <circle cx="320" cy="82" r="3" fill="#5b8dad" opacity="0.6" />
          <circle cx="340" cy="88" r="3" fill="#5b8dad" opacity="0.5" />
          <circle cx="270" cy="98" r="2" fill="#5b8dad" opacity="0.3" />
          <circle cx="330" cy="96" r="2" fill="#5b8dad" opacity="0.4" />

          {/* arrow into model */}
          <line x1="305" y1="105" x2="305" y2="118" stroke="#5b8dad" strokeWidth="1" />
          <polygon points="305,122 301,116 309,116" fill="#5b8dad" />

          {/* Model brain */}
          <rect x="270" y="124" width="70" height="28" fill="#5b8dad" rx="6" opacity="0.3" />
          <text x="305" y="142" textAnchor="middle" fill="#5b8dad" fontSize="10" fontWeight="600">
            学习模型
          </text>

          {/* Animated pulse around model */}
          <motion.rect
            x="268" y="122" width="74" height="32" rx="8"
            fill="none" stroke="#5b8dad" strokeWidth="0.8"
            animate={{ opacity: [0.2, 0.6, 0.2] }}
            transition={{ duration: 2, repeat: Infinity }}
          />

          {/* arrow down */}
          <line x1="305" y1="152" x2="305" y2="165" stroke="#5b8dad" strokeWidth="1" />
          <polygon points="305,169 301,163 309,163" fill="#5b8dad" />

          {/* adaptive output */}
          <rect x="265" y="170" width="80" height="20" fill="#5b8dad" rx="4" opacity="0.6" />
          <text x="305" y="184" textAnchor="middle" fill="#fff" fontSize="9" fontWeight="600">
            自适应输出
          </text>
        </motion.g>
      )}

      {/* Center arrow: evolution */}
      {showArrow && (
        <motion.g
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.6 }}
        >
          <motion.path
            d="M180 120 L210 120"
            stroke="#c4956a" strokeWidth="2" strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.6, delay: 0.7 }}
          />
          <polygon points="218,120 210,116 210,124" fill="#c4956a" />
          <text x="200" y="140" textAnchor="middle" fill="#c4956a" fontSize="9">
            进化
          </text>
        </motion.g>
      )}
    </svg>
  )
}
