import { motion } from 'motion/react'

interface Props {
  showPath?: boolean
  showPerson?: boolean
  showStone?: boolean
  personWalking?: boolean
}

export default function PathScene({
  showPath = false,
  showPerson = false,
  showStone = false,
  personWalking = false,
}: Props) {
  return (
    <svg
      viewBox="0 0 400 200"
      className="se1__svg"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Ground path */}
      {showPath && (
        <motion.path
          d="M 30 150 Q 120 130 200 145 Q 280 160 370 140"
          stroke="#c4956a"
          strokeWidth="3"
          strokeLinecap="round"
          fill="none"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.2, ease: 'easeInOut' }}
        />
      )}

      {/* Stone */}
      {showStone && (
        <motion.g
          initial={{ y: -40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 300, damping: 15 }}
        >
          <ellipse cx="230" cy="142" rx="16" ry="10" fill="#8b7355" />
          <ellipse cx="230" cy="138" rx="14" ry="9" fill="#a08060" />
          <ellipse cx="228" cy="136" rx="4" ry="3" fill="#b89870" opacity="0.6" />
        </motion.g>
      )}

      {/* Person - stick figure */}
      {showPerson && (
        <motion.g
          initial={{ x: 0, opacity: 0 }}
          animate={{
            x: personWalking ? 120 : 0,
            opacity: 1,
          }}
          transition={{ duration: personWalking ? 1.5 : 0.5, ease: 'easeInOut' }}
        >
          {/* Head */}
          <circle cx="70" cy="110" r="10" fill="#5a3e2b" />
          {/* Body */}
          <line x1="70" y1="120" x2="70" y2="140" stroke="#5a3e2b" strokeWidth="2.5" strokeLinecap="round" />
          {/* Arms */}
          <line x1="70" y1="126" x2="58" y2="134" stroke="#5a3e2b" strokeWidth="2" strokeLinecap="round" />
          <line x1="70" y1="126" x2="82" y2="134" stroke="#5a3e2b" strokeWidth="2" strokeLinecap="round" />
          {/* Legs */}
          <line x1="70" y1="140" x2="60" y2="152" stroke="#5a3e2b" strokeWidth="2" strokeLinecap="round" />
          <line x1="70" y1="140" x2="80" y2="152" stroke="#5a3e2b" strokeWidth="2" strokeLinecap="round" />
        </motion.g>
      )}
    </svg>
  )
}
