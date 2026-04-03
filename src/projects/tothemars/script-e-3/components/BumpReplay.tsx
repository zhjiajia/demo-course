import { motion, useAnimate } from 'motion/react'
import { useEffect } from 'react'

export default function BumpReplay() {
  const [scope, animate] = useAnimate()

  useEffect(() => {
    async function play() {
      await animate('#bump-person', { x: 80 }, { duration: 0.8, ease: 'easeIn' })
      await animate('#bump-person', { x: 65, rotate: -10 }, { duration: 0.15 })
      await animate('#bump-stone', { rotate: [0, 5, -5, 0] }, { duration: 0.3 })
      await animate('#bump-person', { x: 20, rotate: 0 }, { type: 'spring', stiffness: 200, damping: 12 })
    }
    play()
  }, [animate])

  return (
    <div
      ref={scope}
      style={{
        position: 'relative',
        width: 280,
        height: 80,
      }}
    >
      {/* Road line */}
      <div style={{
        position: 'absolute',
        bottom: 10,
        left: 0, right: 0,
        height: 2,
        background: '#d1d5db',
      }} />

      {/* Person */}
      <motion.div
        id="bump-person"
        style={{
          position: 'absolute',
          bottom: 14,
          left: 20,
          width: 40, height: 40,
          borderRadius: '50%',
          background: '#059669',
        }}
      />

      {/* Stone */}
      <motion.div
        id="bump-stone"
        style={{
          position: 'absolute',
          bottom: 14,
          left: 160,
          width: 30, height: 30,
          borderRadius: 6,
          background: '#9ca3af',
        }}
      />
    </div>
  )
}
