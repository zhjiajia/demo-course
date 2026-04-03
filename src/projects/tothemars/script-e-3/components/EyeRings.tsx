import { motion } from 'motion/react'

export default function EyeRings({ showRings = false }: { showRings?: boolean }) {
  return (
    <div style={{ position: 'relative', width: 120, height: 120 }}>
      {/* Outer eye shape */}
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', stiffness: 200, damping: 16 }}
        style={{
          width: 120, height: 60,
          borderRadius: '50%',
          border: '3px solid #2563eb',
          position: 'absolute',
          top: 30,
        }}
      />
      {/* Iris */}
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ delay: 0.3, type: 'spring' }}
        style={{
          width: 30, height: 30,
          borderRadius: '50%',
          background: '#2563eb',
          position: 'absolute',
          top: 45, left: 45,
        }}
      />

      {/* Pulse rings */}
      {showRings && [0, 1, 2].map(i => (
        <motion.div
          key={i}
          initial={{ scale: 0.5, opacity: 0.6 }}
          animate={{ scale: 3, opacity: 0 }}
          transition={{
            repeat: Infinity,
            duration: 2,
            delay: i * 0.6,
            ease: 'easeOut',
          }}
          style={{
            width: 30, height: 30,
            borderRadius: '50%',
            border: '2px solid #2563eb',
            position: 'absolute',
            top: 45, left: 45,
          }}
        />
      ))}
    </div>
  )
}
