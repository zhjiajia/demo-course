import { motion } from 'motion/react'

interface Props {
  visibleCount?: number
}

/**
 * SVG illustrating three types of AI perception:
 * vision (camera), hearing (microphone), motion (accelerometer)
 */
export default function SensorTypes({ visibleCount = 3 }: Props) {
  const spring = { type: 'spring' as const, stiffness: 200, damping: 18 }

  return (
    <svg viewBox="0 0 600 200" width="100%" style={{ maxWidth: 520, display: 'block', margin: '0 auto' }}>
      {/* Vision */}
      {visibleCount >= 1 && (
        <motion.g
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ ...spring, delay: 0 }}
        >
          <rect x="20" y="30" width="160" height="140" rx="16" fill="#e8f4f8" stroke="#5b8dad" strokeWidth="2" />
          {/* Camera icon */}
          <rect x="70" y="55" width="60" height="42" rx="8" fill="none" stroke="#5b8dad" strokeWidth="2.5" />
          <circle cx="100" cy="76" r="12" fill="none" stroke="#5b8dad" strokeWidth="2" />
          <circle cx="100" cy="76" r="5" fill="#5b8dad" />
          <rect x="82" y="52" width="14" height="6" rx="2" fill="#5b8dad" />
          <text x="100" y="120" textAnchor="middle" fontSize="15" fontWeight="600" fill="#3a6b8c">
            视觉感知
          </text>
          <text x="100" y="142" textAnchor="middle" fontSize="11" fill="#6a8fa8">
            摄像头 / 图像传感器
          </text>
          <text x="100" y="158" textAnchor="middle" fontSize="11" fill="#6a8fa8">
            → 像素矩阵
          </text>
        </motion.g>
      )}

      {/* Hearing */}
      {visibleCount >= 2 && (
        <motion.g
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ ...spring, delay: 0.25 }}
        >
          <rect x="220" y="30" width="160" height="140" rx="16" fill="#f0e8f5" stroke="#8b6bae" strokeWidth="2" />
          {/* Microphone icon */}
          <rect x="288" y="52" width="24" height="36" rx="12" fill="none" stroke="#8b6bae" strokeWidth="2.5" />
          <path d="M280 80 Q280 100 300 100 Q320 100 320 80" fill="none" stroke="#8b6bae" strokeWidth="2" />
          <line x1="300" y1="100" x2="300" y2="108" stroke="#8b6bae" strokeWidth="2" />
          <line x1="290" y1="108" x2="310" y2="108" stroke="#8b6bae" strokeWidth="2.5" />
          <text x="300" y="120" textAnchor="middle" fontSize="15" fontWeight="600" fill="#6b4d8a">
            听觉感知
          </text>
          <text x="300" y="142" textAnchor="middle" fontSize="11" fill="#8a6faa">
            麦克风 / 声波传感器
          </text>
          <text x="300" y="158" textAnchor="middle" fontSize="11" fill="#8a6faa">
            → 声波频谱
          </text>
        </motion.g>
      )}

      {/* Motion */}
      {visibleCount >= 3 && (
        <motion.g
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ ...spring, delay: 0.5 }}
        >
          <rect x="420" y="30" width="160" height="140" rx="16" fill="#e8f5e9" stroke="#5da66b" strokeWidth="2" />
          {/* Motion/accelerometer icon - stick figure with motion lines */}
          <circle cx="500" cy="52" r="7" fill="none" stroke="#5da66b" strokeWidth="2" />
          <line x1="500" y1="59" x2="500" y2="80" stroke="#5da66b" strokeWidth="2" />
          <line x1="500" y1="66" x2="486" y2="74" stroke="#5da66b" strokeWidth="2" />
          <line x1="500" y1="66" x2="514" y2="74" stroke="#5da66b" strokeWidth="2" />
          <line x1="500" y1="80" x2="489" y2="94" stroke="#5da66b" strokeWidth="2" />
          <line x1="500" y1="80" x2="511" y2="94" stroke="#5da66b" strokeWidth="2" />
          {/* Motion lines */}
          <line x1="520" y1="56" x2="528" y2="56" stroke="#5da66b" strokeWidth="1.5" opacity="0.6" />
          <line x1="522" y1="66" x2="530" y2="66" stroke="#5da66b" strokeWidth="1.5" opacity="0.6" />
          <line x1="520" y1="76" x2="528" y2="76" stroke="#5da66b" strokeWidth="1.5" opacity="0.6" />
          <text x="500" y="120" textAnchor="middle" fontSize="15" fontWeight="600" fill="#3d7a4a">
            动作感知
          </text>
          <text x="500" y="142" textAnchor="middle" fontSize="11" fill="#5a9a68">
            加速度计 / 骨骼追踪
          </text>
          <text x="500" y="158" textAnchor="middle" fontSize="11" fill="#5a9a68">
            → 坐标序列
          </text>
        </motion.g>
      )}
    </svg>
  )
}
