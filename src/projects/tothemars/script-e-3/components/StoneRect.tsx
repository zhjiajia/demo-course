import { motion } from 'motion/react'

interface Props {
  x?: number
  y?: number
  size?: number
}

export default function StoneRect({ x = 0, y = 0, size = 40 }: Props) {
  return (
    <motion.div
      initial={{ y: y - 80, opacity: 0 }}
      animate={{ y, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 300, damping: 15 }}
      style={{
        width: size,
        height: size,
        borderRadius: 8,
        background: '#9ca3af',
        position: 'absolute',
        left: x,
      }}
    />
  )
}
