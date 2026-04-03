import { motion } from 'motion/react'

export default function BrainShape({ showThinking = false }: { showThinking?: boolean }) {
  return (
    <div style={{ position: 'relative', width: 160, height: 120 }}>
      {/* Left hemisphere */}
      <motion.div
        initial={{ scale: 0, x: -20 }}
        animate={{ scale: 1, x: 0 }}
        transition={{ type: 'spring', stiffness: 180, damping: 16 }}
        style={{
          width: 70, height: 90,
          borderRadius: '50% 20% 20% 50%',
          background: 'rgba(234, 88, 12, 0.12)',
          border: '2px solid #ea580c',
          position: 'absolute',
          left: 15, top: 15,
        }}
      />
      {/* Right hemisphere */}
      <motion.div
        initial={{ scale: 0, x: 20 }}
        animate={{ scale: 1, x: 0 }}
        transition={{ type: 'spring', stiffness: 180, damping: 16, delay: 0.15 }}
        style={{
          width: 70, height: 90,
          borderRadius: '20% 50% 50% 20%',
          background: 'rgba(234, 88, 12, 0.12)',
          border: '2px solid #ea580c',
          position: 'absolute',
          right: 15, top: 15,
        }}
      />

      {/* Floating question/exclamation marks */}
      {showThinking && ['?', '?', '!'].map((char, i) => (
        <motion.span
          key={i}
          initial={{ y: 20, opacity: 0, scale: 0 }}
          animate={{
            y: [0, -10, 0],
            opacity: 1,
            scale: 1,
          }}
          transition={{
            delay: i * 0.3,
            y: { repeat: Infinity, duration: 1.5, delay: i * 0.3 },
          }}
          style={{
            position: 'absolute',
            top: -5 + i * 5,
            left: 30 + i * 40,
            fontSize: '1.5rem',
            fontWeight: 700,
            color: '#ea580c',
          }}
        >
          {char}
        </motion.span>
      ))}
    </div>
  )
}
