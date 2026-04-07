import { motion } from 'motion/react'

interface Props {
  showLab?: boolean
  showDevices?: boolean
  showGlow?: boolean
}

/** Lab ruins scene with scattered devices — warm storybook style */
export default function LabRuins({
  showLab = false,
  showDevices = false,
  showGlow = false,
}: Props) {
  return (
    <svg viewBox="0 0 400 260" className="sf1__svg" fill="none">
      {/* Ground / floor */}
      {showLab && (
        <motion.g
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8 }}
        >
          {/* cracked floor */}
          <rect x="0" y="200" width="400" height="60" fill="#d4b896" rx="2" />
          <path d="M60 200 L70 230 L55 260" stroke="#c4a882" strokeWidth="1" />
          <path d="M200 200 L210 225 L195 260" stroke="#c4a882" strokeWidth="1" />
          <path d="M320 200 L315 240" stroke="#c4a882" strokeWidth="1" />

          {/* back wall */}
          <rect x="10" y="30" width="380" height="170" fill="#e8ddd0" rx="4" />
          <rect x="10" y="30" width="380" height="8" fill="#d4c4b0" rx="2" />

          {/* broken window */}
          <rect x="160" y="50" width="80" height="60" fill="#c8dce8" rx="2" opacity="0.5" />
          <line x1="160" y1="80" x2="240" y2="80" stroke="#b8c8d4" strokeWidth="1" />
          <line x1="200" y1="50" x2="200" y2="110" stroke="#b8c8d4" strokeWidth="1" />
          {/* crack across window */}
          <path d="M170 55 L205 85 L185 110" stroke="#a09080" strokeWidth="0.8" fill="none" />
        </motion.g>
      )}

      {/* Scattered devices */}
      {showDevices && (
        <motion.g
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
        >
          {/* Device 1: robotic arm (non-AI) — left side */}
          <g>
            <rect x="30" y="150" width="50" height="50" fill="#b0a090" rx="4" />
            <rect x="42" y="120" width="8" height="30" fill="#a09080" rx="2" />
            <rect x="38" y="110" width="16" height="14" fill="#a09080" rx="2" />
            <circle cx="46" cy="117" r="3" fill="#c0b0a0" />
          </g>

          {/* Device 2: traffic light (non-AI) */}
          <g>
            <rect x="110" y="130" width="20" height="55" fill="#887060" rx="3" />
            <circle cx="120" cy="143" r="6" fill="#c0392b" opacity="0.7" />
            <circle cx="120" cy="158" r="6" fill="#f1c40f" opacity="0.4" />
            <circle cx="120" cy="173" r="6" fill="#27ae60" opacity="0.4" />
            <rect x="117" y="185" width="6" height="15" fill="#887060" />
          </g>

          {/* Device 3: smart camera (AI) — center */}
          <g>
            <rect x="175" y="155" width="40" height="30" fill="#708090" rx="4" />
            <circle cx="195" cy="170" r="10" fill="#506070" />
            <circle cx="195" cy="170" r="5" fill="#5b8dad" />
            <rect x="185" y="148" width="20" height="8" fill="#607080" rx="2" />
          </g>

          {/* Device 4: conveyor belt (non-AI) */}
          <g>
            <rect x="240" y="175" width="60" height="20" fill="#a09080" rx="3" />
            <circle cx="255" cy="195" r="8" fill="#887060" />
            <circle cx="255" cy="195" r="3" fill="#a09080" />
            <circle cx="285" cy="195" r="8" fill="#887060" />
            <circle cx="285" cy="195" r="3" fill="#a09080" />
          </g>

          {/* Device 5: voice assistant (AI) — right */}
          <g>
            <circle cx="345" cy="175" r="20" fill="#708898" />
            <circle cx="345" cy="175" r="12" fill="#5b8dad" opacity="0.5" />
            <circle cx="345" cy="175" r="5" fill="#5b8dad" />
          </g>

          {/* Dust / debris particles */}
          <circle cx="80" cy="195" r="2" fill="#c4a882" opacity="0.6" />
          <circle cx="150" cy="198" r="1.5" fill="#c4a882" opacity="0.5" />
          <circle cx="230" cy="196" r="2.5" fill="#c4a882" opacity="0.4" />
          <circle cx="310" cy="197" r="1.8" fill="#c4a882" opacity="0.5" />
        </motion.g>
      )}

      {/* Blue core glow in center ceiling */}
      {showGlow && (
        <motion.g
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 0.8, 0.4, 0.8] }}
          transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
        >
          <circle cx="200" cy="45" r="8" fill="#5b8dad" opacity="0.6" />
          <circle cx="200" cy="45" r="16" fill="none" stroke="#5b8dad" strokeWidth="0.8" opacity="0.3" />
        </motion.g>
      )}
    </svg>
  )
}
