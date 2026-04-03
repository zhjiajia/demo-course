import { motion } from 'motion/react'

interface Props {
  label: string
  x: number
  y: number
  color: string
  fromX?: number
  fromY?: number
}

export default function CycleNode({ label, x, y, color, fromX, fromY }: Props) {
  return (
    <>
      {/* Connecting line */}
      {fromX !== undefined && fromY !== undefined && (
        <svg
          style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
          viewBox="0 0 320 240"
          fill="none"
        >
          <motion.line
            x1={fromX} y1={fromY} x2={x} y2={y}
            stroke={color}
            strokeWidth="2"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.5 }}
          />
          <motion.circle
            cx={x} cy={y} r="4"
            fill={color}
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.4 }}
          />
        </svg>
      )}

      {/* Node circle */}
      <motion.div
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 220, damping: 16 }}
        style={{
          position: 'absolute',
          left: x - 32,
          top: y - 32,
          width: 64,
          height: 64,
          borderRadius: '50%',
          background: `${color}18`,
          border: `2.5px solid ${color}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '0.9rem',
          fontWeight: 700,
          color: '#111827',
        }}
      >
        {label}
      </motion.div>
    </>
  )
}
