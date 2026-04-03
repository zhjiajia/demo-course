import { motion } from 'motion/react'

interface Props {
  showBubble?: boolean
  showDanger?: boolean
}

export default function ThoughtBubble({
  showBubble = false,
  showDanger = false,
}: Props) {
  return (
    <svg
      viewBox="0 0 300 220"
      className="se1__svg"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Brain outline */}
      <motion.path
        d="M 80 140 Q 60 120 65 100 Q 60 80 75 65 Q 90 50 110 55 Q 125 40 145 45 Q 165 40 175 55 Q 195 50 205 65 Q 220 80 215 100 Q 220 120 200 140 Q 170 155 140 155 Q 110 155 80 140 Z"
        stroke="#5a3e2b"
        strokeWidth="2.5"
        strokeLinecap="round"
        fill="rgba(90, 62, 43, 0.05)"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 1.2, ease: 'easeInOut' }}
      />

      {/* Brain center line */}
      <motion.path
        d="M 140 55 Q 138 80 140 100 Q 142 120 140 150"
        stroke="#5a3e2b"
        strokeWidth="1.5"
        strokeLinecap="round"
        fill="none"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.6, delay: 0.8 }}
      />

      {/* Thought bubble trail */}
      {showBubble && (
        <>
          <motion.circle
            cx="210" cy="80" r="4"
            fill="#c4956a" opacity="0.4"
            initial={{ scale: 0 }} animate={{ scale: 1 }}
            transition={{ delay: 0 }}
          />
          <motion.circle
            cx="225" cy="65" r="6"
            fill="#c4956a" opacity="0.3"
            initial={{ scale: 0 }} animate={{ scale: 1 }}
            transition={{ delay: 0.15 }}
          />
          {/* Main bubble */}
          <motion.rect
            x="225" y="20" width="65" height="55" rx="14"
            fill="rgba(196, 149, 106, 0.12)"
            stroke="#c4956a"
            strokeWidth="2"
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.3, type: 'spring', stiffness: 200, damping: 15 }}
            style={{ transformOrigin: '257px 47px' }}
          />
        </>
      )}

      {/* Danger symbol inside bubble */}
      {showDanger && (
        <motion.g
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 300, damping: 12 }}
          style={{ transformOrigin: '257px 47px' }}
        >
          {/* Triangle */}
          <motion.path
            d="M 257 28 L 273 56 L 241 56 Z"
            stroke="#d45"
            strokeWidth="2"
            strokeLinejoin="round"
            fill="rgba(221, 68, 85, 0.1)"
            animate={{ scale: [1, 1.08, 1] }}
            transition={{ repeat: Infinity, duration: 1.5 }}
          />
          {/* Exclamation */}
          <text
            x="257" y="52"
            textAnchor="middle"
            fontSize="16"
            fontWeight="bold"
            fill="#d45"
          >
            !
          </text>
        </motion.g>
      )}
    </svg>
  )
}
