import type { SceneController } from '../types'
import {
  assignGroups,
  circlePoints,
  gridPoints,
  mergePointSets,
  quadraticCurvePoints,
  rectOutlinePoints,
  scatterParticles,
  type Point,
} from '../utils'

export function createPerceptionScene(): SceneController {
  let currentStep = 0
  let irisCenter: Point = [0, 0]
  let obstacleRect = { x: 0, y: 0, size: 0 }

  return {
    particleCount: 210,

    init(particles, width, height) {
      scatterParticles(particles, width, height)
    },

    setStep(step, particles, width, height) {
      currentStep = step
      const cx = width * 0.37
      const cy = height * 0.46
      const obstacleX = width * 0.72
      const obstacleY = height * 0.31
      const obstacleSize = 68
      const upperLid = quadraticCurvePoints(
        [cx - 128, cy],
        [cx, cy - 74],
        [cx + 128, cy],
        70,
      )
      const lowerLid = quadraticCurvePoints(
        [cx - 128, cy],
        [cx, cy + 74],
        [cx + 128, cy],
        70,
      )

      irisCenter = [cx, cy]
      obstacleRect = { x: obstacleX, y: obstacleY, size: obstacleSize }

      assignGroups(particles, [
        {
          points: mergePointSets(upperLid, lowerLid),
          color: '#0369a1',
          alpha: 0.88,
          radius: 1.95,
          jitter: 1.4,
        },
        {
          points: circlePoints(cx, cy, 26, 28),
          color: '#0284c7',
          alpha: 0.94,
          radius: 2.25,
          jitter: 1.1,
        },
        ...(step >= 2
          ? [
              {
                points: mergePointSets(
                  rectOutlinePoints(obstacleX, obstacleY, obstacleSize, obstacleSize, 40),
                  gridPoints(obstacleX + 10, obstacleY + 10, obstacleSize - 20, obstacleSize - 20, 4, 4),
                ),
                color: '#d97706',
                alpha: 0.92,
                radius: 2.1,
                jitter: 1.5,
              },
            ]
          : []),
        ...(step >= 3
          ? [
              {
                points: circlePoints(obstacleX + obstacleSize / 2, obstacleY + obstacleSize / 2, 42, 24),
                color: '#ca8a04',
                alpha: 0.48,
                radius: 1.6,
              },
            ]
          : []),
      ])
    },

    drawExtra(ctx) {
      if (currentStep >= 1) {
        ctx.save()
        ctx.strokeStyle = 'rgba(14, 116, 144, 0.2)'
        ctx.lineWidth = 1

        for (let ring = 0; ring < 3; ring += 1) {
          ctx.beginPath()
          ctx.arc(irisCenter[0], irisCenter[1], 34 + ring * 18, 0, Math.PI * 2)
          ctx.stroke()
        }

        ctx.restore()
      }

      if (currentStep >= 2) {
        ctx.save()
        ctx.strokeStyle = 'rgba(2, 132, 199, 0.45)'
        ctx.lineWidth = 1.5
        ctx.setLineDash([5, 8])

        const targetX = obstacleRect.x + obstacleRect.size / 2
        const targetY = obstacleRect.y + obstacleRect.size / 2

        ctx.beginPath()
        ctx.moveTo(irisCenter[0], irisCenter[1])
        ctx.lineTo(targetX, targetY)
        ctx.stroke()

        ctx.beginPath()
        ctx.moveTo(irisCenter[0], irisCenter[1] - 18)
        ctx.lineTo(targetX, targetY - 18)
        ctx.stroke()

        ctx.restore()
      }
    },
  }
}
