import { motion } from 'motion/react'

interface Props {
  showArrow?: boolean
  showPersonFollowing?: boolean
}

export default function DetourArrow({
  showArrow = false,
  showPersonFollowing = false,
}: Props) {
  return (
    <svg
      viewBox="0 0 400 220"
      className="se1__svg"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Ground */}
      <motion.path
        d="M 30 160 Q 120 150 200 155 Q 280 160 370 150"
        stroke="#c4956a"
        strokeWidth="2.5"
        strokeLinecap="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.6 }}
      />

      {/* Stone */}
      <ellipse cx="220" cy="150" rx="16" ry="10" fill="#8b7355" />
      <ellipse cx="220" cy="147" rx="14" ry="9" fill="#a08060" />

      {/* Detour arrow - curved dashed path above stone */}
      {showArrow && (
        <>
          <motion.path
            d="M 150 155 Q 160 80 220 75 Q 280 80 290 150"
            stroke="#5b8dad"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray="6 4"
            fill="none"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1, ease: 'easeInOut' }}
          />
          {/* Arrowhead */}
          <motion.path
            d="M 285 142 L 292 153 L 280 153 Z"
            fill="#5b8dad"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.9 }}
          />
        </>
      )}

      {/* Person following the detour */}
      {showPersonFollowing && (
        <motion.g
          initial={{ offsetDistance: '0%' }}
          animate={{ offsetDistance: '100%' }}
          transition={{ duration: 2, ease: 'easeInOut' }}
          style={{
            offsetPath: 'path("M 150 155 Q 160 80 220 75 Q 280 80 290 150")',
          }}
        >
          <circle cx="0" cy="0" r="8" fill="#5a3e2b" />
          <line x1="0" y1="8" x2="0" y2="22" stroke="#5a3e2b" strokeWidth="2" strokeLinecap="round" />
        </motion.g>
      )}

      {/* Person standing at start */}
      {!showPersonFollowing && (
        <motion.g
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4 }}
        >
          <circle cx="110" cy="120" r="8" fill="#5a3e2b" />
          <line x1="110" y1="128" x2="110" y2="148" stroke="#5a3e2b" strokeWidth="2" strokeLinecap="round" />
          <line x1="110" y1="134" x2="102" y2="142" stroke="#5a3e2b" strokeWidth="1.8" strokeLinecap="round" />
          <line x1="110" y1="134" x2="118" y2="142" stroke="#5a3e2b" strokeWidth="1.8" strokeLinecap="round" />
          <line x1="110" y1="148" x2="103" y2="160" stroke="#5a3e2b" strokeWidth="1.8" strokeLinecap="round" />
          <line x1="110" y1="148" x2="117" y2="160" stroke="#5a3e2b" strokeWidth="1.8" strokeLinecap="round" />
        </motion.g>
      )}
    </svg>
  )
}
