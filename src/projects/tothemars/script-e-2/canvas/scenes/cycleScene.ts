import type { SceneController } from '../types'
import {
  assignGroups,
  circlePoints,
  linePoints,
  mergePointSets,
  scatterParticles,
  type Point,
} from '../utils'

const nodeLabels = ['感知', '理解', '学习', '决策']
const nodeColors = ['#67e8f9', '#38bdf8', '#818cf8', '#f59e0b']

export function createCycleScene(): SceneController {
  let currentStep = 0
  let centers: Point[] = []

  return {
    particleCount: 240,

    init(particles, width, height) {
      scatterParticles(particles, width, height)
    },

    setStep(step, particles, width, height) {
      currentStep = step
      const cx = width / 2
      const cy = height * 0.48

      centers = [
        [cx, cy - 112],
        [cx + 146, cy],
        [cx, cy + 112],
        [cx - 146, cy],
      ]

      assignGroups(particles, [
        ...(step >= 0
          ? [
              {
                points: circlePoints(centers[0][0], centers[0][1], 28, 42),
                color: nodeColors[0],
                alpha: 0.94,
                radius: 2.15,
                jitter: 1.8,
              },
            ]
          : []),
        ...(step >= 1
          ? [
              {
                points: circlePoints(centers[1][0], centers[1][1], 28, 42),
                color: nodeColors[1],
                alpha: 0.94,
                radius: 2.15,
                jitter: 1.8,
              },
            ]
          : []),
        ...(step >= 2
          ? [
              {
                points: circlePoints(centers[2][0], centers[2][1], 28, 42),
                color: nodeColors[2],
                alpha: 0.94,
                radius: 2.15,
                jitter: 1.8,
              },
            ]
          : []),
        ...(step >= 3
          ? [
              {
                points: circlePoints(centers[3][0], centers[3][1], 28, 42),
                color: nodeColors[3],
                alpha: 0.94,
                radius: 2.15,
                jitter: 1.8,
              },
            ]
          : []),
        ...(step >= 4
          ? [
              {
                points: mergePointSets(
                  linePoints(centers[0][0], centers[0][1], centers[1][0], centers[1][1], 30),
                  linePoints(centers[1][0], centers[1][1], centers[2][0], centers[2][1], 30),
                  linePoints(centers[2][0], centers[2][1], centers[3][0], centers[3][1], 30),
                  linePoints(centers[3][0], centers[3][1], centers[0][0], centers[0][1], 30),
                ),
                color: '#e2e8f0',
                alpha: 0.44,
                radius: 1.5,
              },
            ]
          : []),
      ])
    },

    drawExtra(ctx) {
      if (currentStep >= 1) {
        ctx.save()
        ctx.strokeStyle = 'rgba(125, 211, 252, 0.28)'
        ctx.lineWidth = 1.5

        const maxIndex = Math.min(currentStep, centers.length - 1)

        for (let index = 0; index < maxIndex; index += 1) {
          ctx.beginPath()
          ctx.moveTo(centers[index][0], centers[index][1])
          ctx.lineTo(centers[index + 1][0], centers[index + 1][1])
          ctx.stroke()
        }

        if (currentStep >= 4) {
          ctx.beginPath()
          ctx.moveTo(centers[3][0], centers[3][1])
          ctx.lineTo(centers[0][0], centers[0][1])
          ctx.stroke()
        }

        ctx.restore()
      }

      const labelCount = Math.min(currentStep + 1, centers.length)

      if (labelCount > 0) {
        ctx.save()
        ctx.font = '600 15px var(--sans)'

        for (let index = 0; index < labelCount; index += 1) {
          ctx.fillStyle = nodeColors[index]
          ctx.fillText(nodeLabels[index], centers[index][0] - 18, centers[index][1] + 5)
        }

        ctx.restore()
      }
    },
  }
}
