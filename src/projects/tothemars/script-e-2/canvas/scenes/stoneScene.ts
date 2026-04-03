import type { SceneController } from '../types'
import {
  assignGroups,
  circlePoints,
  gridPoints,
  linePoints,
  mergePointSets,
  rectOutlinePoints,
  scatterParticles,
} from '../utils'

function travelerPoints(x: number, y: number) {
  return mergePointSets(
    circlePoints(x, y - 22, 11, 16),
    circlePoints(x, y + 6, 18, 28),
  )
}

function stonePoints(x: number, y: number, size: number) {
  return mergePointSets(
    rectOutlinePoints(x, y, size, size, 40),
    gridPoints(x + 7, y + 7, size - 14, size - 14, 4, 4),
  )
}

export function createStoneScene(): SceneController {
  let currentStep = 0
  let travelerX = 0
  let stoneX = 0
  let baselineY = 0
  let stoneY = 0

  return {
    particleCount: 200,

    init(particles, width, height) {
      scatterParticles(particles, width, height)
    },

    setStep(step, particles, width, height) {
      currentStep = step
      baselineY = height * 0.74
      stoneX = width * 0.62
      stoneY = baselineY - 58
      travelerX = step >= 2 ? width * 0.45 : width * 0.26

      assignGroups(particles, [
        {
          points: linePoints(width * 0.12, baselineY, width * 0.88, baselineY, 90),
          color: '#173046',
          alpha: 0.65,
          radius: 1.45,
        },
        {
          points: travelerPoints(travelerX, baselineY - 4),
          color: '#67e8f9',
          alpha: 0.96,
          radius: 2.2,
          jitter: 1.6,
        },
        ...(step >= 1
          ? [
              {
                points: stonePoints(stoneX, stoneY, 56),
                color: '#f59e0b',
                alpha: 0.92,
                radius: 2.1,
                jitter: 1.8,
              },
            ]
          : []),
        ...(step >= 2
          ? [
              {
                points: circlePoints((travelerX + stoneX) / 2 + 12, baselineY - 34, 28, 24),
                color: '#fb7185',
                alpha: 0.68,
                radius: 1.9,
              },
            ]
          : []),
        ...(step >= 3
          ? [
              {
                points: circlePoints(stoneX + 28, stoneY + 28, 38, 28),
                color: '#fde68a',
                alpha: 0.52,
                radius: 1.6,
              },
            ]
          : []),
      ])
    },

    drawExtra(ctx) {
      if (currentStep >= 1) {
        ctx.save()
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.28)'
        ctx.lineWidth = 1.5
        ctx.strokeRect(stoneX - 16, stoneY - 16, 88, 88)
        ctx.restore()
      }

      if (currentStep >= 2) {
        ctx.save()
        ctx.strokeStyle = 'rgba(251, 113, 133, 0.48)'
        ctx.lineWidth = 1.5
        ctx.setLineDash([6, 6])
        ctx.beginPath()
        ctx.moveTo(travelerX + 18, baselineY - 26)
        ctx.lineTo(stoneX + 10, stoneY + 18)
        ctx.stroke()
        ctx.restore()

        ctx.save()
        ctx.fillStyle = 'rgba(251, 113, 133, 0.85)'
        ctx.font = '700 18px var(--sans)'
        ctx.fillText('!', stoneX - 18, stoneY - 12)
        ctx.restore()
      }
    },
  }
}
