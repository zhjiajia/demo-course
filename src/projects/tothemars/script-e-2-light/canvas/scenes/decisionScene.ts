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

export function createDecisionScene(): SceneController {
  let currentStep = 0
  let topPath = [] as ReturnType<typeof quadraticCurvePoints>
  let middlePath = [] as ReturnType<typeof quadraticCurvePoints>
  let lowPath = [] as ReturnType<typeof quadraticCurvePoints>
  let stoneRect = { x: 0, y: 0, size: 0 }

  return {
    particleCount: 220,

    init(particles, width, height) {
      scatterParticles(particles, width, height)
    },

    setStep(step, particles, width, height) {
      currentStep = step

      const baselineY = height * 0.74
      const startX = width * 0.22
      const stoneX = width * 0.54
      const stoneY = baselineY - 56
      const size = 54
      const endX = width * 0.79
      const travelerX = step >= 3 ? endX - 12 : startX

      topPath = quadraticCurvePoints(
        [startX + 18, baselineY - 10],
        [width * 0.38, baselineY - 196],
        [endX, baselineY - 12],
        72,
      )
      middlePath = quadraticCurvePoints(
        [startX + 18, baselineY - 10],
        [width * 0.44, baselineY - 118],
        [endX, baselineY - 22],
        66,
      )
      lowPath = quadraticCurvePoints(
        [startX + 18, baselineY - 10],
        [width * 0.43, baselineY + 74],
        [endX, baselineY - 8],
        66,
      )
      stoneRect = { x: stoneX, y: stoneY, size }

      assignGroups(particles, [
        {
          points: linePoints(width * 0.12, baselineY, width * 0.88, baselineY, 86),
          color: '#cbd5e1',
          alpha: 0.68,
          radius: 1.45,
        },
        {
          points: rectOutlinePoints(stoneX, stoneY, size, size, 40),
          color: '#d97706',
          alpha: 0.9,
          radius: 2.05,
          jitter: 1.5,
        },
        {
          points: travelerPoints(travelerX, step >= 3 ? baselineY - 26 : baselineY - 4),
          color: '#0891b2',
          alpha: 0.94,
          radius: 2.2,
          jitter: 1.5,
        },
        ...(step >= 1
          ? [
              {
                points: middlePath,
                color: '#0284c7',
                alpha: 0.38,
                radius: 1.55,
              },
            ]
          : []),
        ...(step >= 2
          ? [
              {
                points: topPath,
                color: '#0891b2',
                alpha: 0.72,
                radius: 1.8,
              },
              {
                points: lowPath,
                color: '#6366f1',
                alpha: 0.32,
                radius: 1.45,
              },
            ]
          : []),
      ])
    },

    drawExtra(ctx) {
      if (currentStep >= 1) {
        ctx.save()
        ctx.strokeStyle = 'rgba(2, 132, 199, 0.22)'
        ctx.lineWidth = 1
        ctx.setLineDash([6, 8])

        for (const path of [middlePath]) {
          ctx.beginPath()
          path.forEach(([x, y], index) => {
            if (index === 0) {
              ctx.moveTo(x, y)
            } else {
              ctx.lineTo(x, y)
            }
          })
          ctx.stroke()
        }

        ctx.restore()
      }

      if (currentStep >= 2) {
        ctx.save()
        ctx.strokeStyle = 'rgba(8, 145, 178, 0.48)'
        ctx.lineWidth = 2
        ctx.beginPath()
        topPath.forEach(([x, y], index) => {
          if (index === 0) {
            ctx.moveTo(x, y)
          } else {
            ctx.lineTo(x, y)
          }
        })
        ctx.stroke()
        ctx.restore()

        ctx.save()
        ctx.strokeStyle = 'rgba(217, 119, 6, 0.22)'
        ctx.strokeRect(stoneRect.x - 18, stoneRect.y - 18, stoneRect.size + 36, stoneRect.size + 36)
        ctx.restore()
      }
    },
  }
}
