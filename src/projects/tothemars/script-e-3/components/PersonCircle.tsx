import { motion } from 'motion/react'

interface Props {
  x?: number
  y?: number
  size?: number
  color?: string
}

export default function PersonCircle({
  x = 0, y = 0, size = 60, color = '#7c3aed',
}: Props) {
  return (
    <motion.div
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1, x, y }}
      transition={{ type: 'spring', stiffness: 200, damping: 18 }}
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        background: color,
        position: 'absolute',
      }}
    />
  )
}
