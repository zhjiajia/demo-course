import { motion } from 'motion/react'

interface Props {
  showEye?: boolean
  showRays?: boolean
}

export default function EyeRays({ showEye = false, showRays = false }: Props) {
  return (
    <svg
      viewBox="0 0 320 180"
      className="se1__svg"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Eye shape */}
      {showEye && (
        <motion.g
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 200, damping: 18 }}
          style={{ transformOrigin: '100px 90px' }}
        >
          {/* Upper lid */}
          <motion.path
            d="M 40 90 Q 70 50 100 45 Q 130 50 160 90"
            stroke="#5a3e2b"
            strokeWidth="3"
            strokeLinecap="round"
            fill="none"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
          />
          {/* Lower lid */}
          <motion.path
            d="M 40 90 Q 70 130 100 135 Q 130 130 160 90"
            stroke="#5a3e2b"
            strokeWidth="3"
            strokeLinecap="round"
            fill="none"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.8, ease: 'easeOut', delay: 0.2 }}
          />
          {/* Iris */}
          <motion.circle
            cx="100"
            cy="90"
            r="18"
            fill="#5b8dad"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.5, type: 'spring', stiffness: 300, damping: 15 }}
          />
          {/* Pupil */}
          <motion.circle
            cx="100"
            cy="90"
            r="8"
            fill="#2a2a3e"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.6, type: 'spring', stiffness: 300, damping: 15 }}
          />
          {/* Highlight */}
          <circle cx="106" cy="84" r="4" fill="white" opacity="0.8" />
        </motion.g>
      )}

      {/* Light rays from eye to stone */}
      {showRays && (
        <>
          {[0, 1, 2, 3, 4].map((i) => {
            const angle = -20 + i * 10
            const rad = (angle * Math.PI) / 180
            const endX = 160 + Math.cos(rad) * 120
            const endY = 90 + Math.sin(rad) * 60
            return (
              <motion.line
                key={i}
                x1="160"
                y1="90"
                x2={endX}
                y2={endY}
                stroke="#c4956a"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeDasharray="4 4"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 0.6 }}
                transition={{ duration: 0.6, delay: i * 0.1, ease: 'easeOut' }}
              />
            )
          })}
          {/* Stone at end of rays */}
          <motion.g
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
          >
            <ellipse cx="280" cy="90" rx="16" ry="10" fill="#a08060" />
            <ellipse cx="280" cy="87" rx="14" ry="9" fill="#b89870" />
          </motion.g>
        </>
      )}
    </svg>
  )
}
