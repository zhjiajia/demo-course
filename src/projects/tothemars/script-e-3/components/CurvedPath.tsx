import { motion } from 'motion/react'

interface Props {
  showPath?: boolean
  showFollower?: boolean
}

export default function CurvedPath({ showPath = false, showFollower = false }: Props) {
  return (
    <div style={{ position: 'relative', width: 300, height: 160 }}>
      {/* Road */}
      <div style={{
        position: 'absolute', bottom: 20,
        left: 0, right: 0, height: 2, background: '#d1d5db',
      }} />

      {/* Stone */}
      <div style={{
        position: 'absolute', bottom: 24,
        left: 140, width: 30, height: 30,
        borderRadius: 6, background: '#9ca3af',
      }} />

      {/* Person start */}
      <div style={{
        position: 'absolute', bottom: 24,
        left: 30, width: 36, height: 36,
        borderRadius: '50%', background: '#0891b2',
      }} />

      {/* Curved detour path */}
      {showPath && (
        <svg
          viewBox="0 0 300 160"
          style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }}
          fill="none"
        >
          <motion.path
            d="M 48 126 Q 80 40 155 35 Q 230 40 260 126"
            stroke="#0891b2"
            strokeWidth="2.5"
            strokeDasharray="6 4"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1, ease: 'easeInOut' }}
          />
        </svg>
      )}

      {/* Following circle */}
      {showFollower && (
        <motion.div
          initial={{ offsetDistance: '0%', opacity: 1 }}
          animate={{ offsetDistance: '100%' }}
          transition={{ duration: 2, ease: 'easeInOut' }}
          style={{
            position: 'absolute',
            width: 36, height: 36,
            borderRadius: '50%',
            background: '#0891b2',
            offsetPath: 'path("M 48 126 Q 80 40 155 35 Q 230 40 260 126")',
            top: 0, left: 0,
          }}
        />
      )}
    </div>
  )
}
