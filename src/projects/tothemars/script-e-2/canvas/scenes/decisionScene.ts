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
          color: '#173046',
          alpha: 0.64,
          radius: 1.45,
        },
        {
          points: rectOutlinePoints(stoneX, stoneY, size, size, 40),
          color: '#f59e0b',
          alpha: 0.92,
          radius: 2.05,
          jitter: 1.5,
        },
        {
          points: travelerPoints(travelerX, step >= 3 ? baselineY - 26 : baselineY - 4),
          color: '#67e8f9',
          alpha: 0.96,
          radius: 2.2,
          jitter: 1.5,
        },
        ...(step >= 1
          ? [
              {
                points: middlePath,
                color: '#38bdf8',
                alpha: 0.42,
                radius: 1.55,
              },
            ]
          : []),
        ...(step >= 2
          ? [
              {
                points: topPath,
                color: '#67e8f9',
                alpha: 0.76,
                radius: 1.8,
              },
              {
                points: lowPath,
                color: '#818cf8',
                alpha: 0.36,
                radius: 1.45,
              },
            ]
          : []),
      ])
    },

    drawExtra(ctx) {
      if (currentStep >= 1) {
        ctx.save()
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)'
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
        ctx.strokeStyle = 'rgba(103, 232, 249, 0.56)'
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
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.22)'
        ctx.strokeRect(stoneRect.x - 18, stoneRect.y - 18, stoneRect.size + 36, stoneRect.size + 36)
        ctx.restore()
      }
    },
  }
}
