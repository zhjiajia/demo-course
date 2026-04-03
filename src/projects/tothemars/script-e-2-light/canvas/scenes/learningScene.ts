import type { SceneController } from '../types'
import {
  assignGroups,
  circlePoints,
  linePoints,
  mergePointSets,
  quadraticCurvePoints,
  rectOutlinePoints,
  scatterParticles,
} from '../utils'

function travelerPoints(x: number, y: number) {
  return mergePointSets(
    circlePoints(x, y - 22, 11, 16),
    circlePoints(x, y + 6, 18, 28),
  )
}

export function createLearningScene(): SceneController {
  let currentStep = 0
  let straightPath = [] as ReturnType<typeof linePoints>
  let safePath = [] as ReturnType<typeof quadraticCurvePoints>
  let memoryPath = [] as ReturnType<typeof quadraticCurvePoints>
  let stoneRect = { x: 0, y: 0, size: 0 }

  return {
    particleCount: 210,

    init(particles, width, height) {
      scatterParticles(particles, width, height)
    },

    setStep(step, particles, width, height) {
      currentStep = step

      const baselineY = height * 0.74
      const travelerX = width * 0.24
      const stoneX = width * 0.62
      const stoneY = baselineY - 58
      const size = 56

      straightPath = linePoints(travelerX + 24, baselineY - 2, stoneX + 6, baselineY - 2, 56)
      memoryPath = quadraticCurvePoints(
        [travelerX + 18, baselineY - 8],
        [width * 0.42, baselineY - 134],
        [stoneX + 12, baselineY - 16],
        64,
      )
      safePath = quadraticCurvePoints(
        [travelerX + 18, baselineY - 8],
        [width * 0.46, baselineY - 182],
        [width * 0.78, baselineY - 22],
        76,
      )
      stoneRect = { x: stoneX, y: stoneY, size }

      assignGroups(particles, [
        {
          points: linePoints(width * 0.12, baselineY, width * 0.88, baselineY, 80),
          color: '#cbd5e1',
          alpha: 0.68,
          radius: 1.45,
        },
        {
          points: travelerPoints(travelerX, baselineY - 4),
          color: '#0891b2',
          alpha: 0.94,
          radius: 2.2,
          jitter: 1.4,
        },
        {
          points: rectOutlinePoints(stoneX, stoneY, size, size, 40),
          color: '#d97706',
          alpha: 0.88,
          radius: 2.1,
          jitter: 1.3,
        },
        ...(step >= 1
          ? [
              {
                points: straightPath,
                color: '#e11d48',
                alpha: 0.48,
                radius: 1.5,
              },
            ]
          : []),
        ...(step >= 2
          ? [
              {
                points: memoryPath,
                color: '#6366f1',
                alpha: 0.46,
                radius: 1.6,
              },
            ]
          : []),
        ...(step >= 3
          ? [
              {
                points: safePath,
                color: '#0891b2',
                alpha: 0.78,
                radius: 1.9,
              },
            ]
          : []),
      ])
    },

    drawExtra(ctx) {
      if (currentStep >= 1) {
        ctx.save()
        ctx.strokeStyle = 'rgba(225, 29, 72, 0.3)'
        ctx.lineWidth = 1.5
        ctx.setLineDash([5, 9])
        ctx.beginPath()
        straightPath.forEach(([x, y], index) => {
          if (index === 0) {
            ctx.moveTo(x, y)
          } else {
            ctx.lineTo(x, y)
          }
        })
        ctx.stroke()
        ctx.restore()
      }

      if (currentStep >= 2) {
        ctx.save()
        ctx.strokeStyle = 'rgba(99, 102, 241, 0.28)'
        ctx.lineWidth = 1.25
        ctx.beginPath()
        memoryPath.forEach(([x, y], index) => {
          if (index === 0) {
            ctx.moveTo(x, y)
          } else {
            ctx.lineTo(x, y)
          }
        })
        ctx.stroke()
        ctx.restore()
      }

      if (currentStep >= 3) {
        ctx.save()
        ctx.strokeStyle = 'rgba(8, 145, 178, 0.5)'
        ctx.lineWidth = 2
        ctx.beginPath()
        safePath.forEach(([x, y], index) => {
          if (index === 0) {
            ctx.moveTo(x, y)
          } else {
            ctx.lineTo(x, y)
          }
        })
        ctx.stroke()
        ctx.restore()

        ctx.save()
        ctx.strokeStyle = 'rgba(217, 119, 6, 0.26)'
        ctx.strokeRect(stoneRect.x - 16, stoneRect.y - 16, stoneRect.size + 32, stoneRect.size + 32)
        ctx.restore()
      }
    },
  }
}
