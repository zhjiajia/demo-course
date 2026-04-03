import type { SceneController } from '../types'
import {
  assignGroups,
  circlePoints,
  cloudPoints,
  mergePointSets,
  scatterParticles,
  type Point,
} from '../utils'

const links: [number, number][] = [
  [0, 5],
  [0, 6],
  [1, 5],
  [1, 7],
  [2, 6],
  [2, 8],
  [3, 7],
  [3, 9],
  [4, 8],
  [4, 9],
]

export function createUnderstandScene(): SceneController {
  let currentStep = 0
  let leftNodes: Point[] = []
  let rightNodes: Point[] = []
  let outputAnchor: Point = [0, 0]

  return {
    particleCount: 210,

    init(particles, width, height) {
      scatterParticles(particles, width, height)
    },

    setStep(step, particles, width, height) {
      currentStep = step
      const cx = width * 0.45
      const cy = height * 0.48

      leftNodes = [
        [cx - 112, cy - 60],
        [cx - 138, cy - 12],
        [cx - 108, cy + 44],
        [cx - 68, cy - 28],
        [cx - 52, cy + 24],
      ]

      rightNodes = [
        [cx + 24, cy - 52],
        [cx + 58, cy - 4],
        [cx + 24, cy + 44],
        [cx + 104, cy - 26],
        [cx + 114, cy + 26],
      ]

      outputAnchor = [width * 0.78, cy]

      assignGroups(particles, [
        {
          points: cloudPoints(cx - 84, cy, 76, 58, 70),
          color: '#22d3ee',
          alpha: 0.68,
          radius: 1.8,
          jitter: 3,
        },
        {
          points: cloudPoints(cx + 58, cy, 76, 58, 70),
          color: '#38bdf8',
          alpha: 0.68,
          radius: 1.8,
          jitter: 3,
        },
        ...(step >= 1
          ? [
              {
                points: leftNodes.concat(rightNodes),
                color: '#e2e8f0',
                alpha: 0.94,
                radius: 2.5,
                jitter: 1.2,
              },
            ]
          : []),
        ...(step >= 2
          ? [
              {
                points: circlePoints(cx - 10, cy, 34, 24),
                color: '#67e8f9',
                alpha: 0.7,
                radius: 1.8,
              },
            ]
          : []),
        ...(step >= 3
          ? [
              {
                points: mergePointSets(
                  circlePoints(outputAnchor[0], outputAnchor[1], 28, 24),
                  circlePoints(outputAnchor[0] + 72, outputAnchor[1], 12, 16),
                ),
                color: '#f59e0b',
                alpha: 0.94,
                radius: 2.2,
                jitter: 1.5,
              },
            ]
          : []),
      ])
    },

    drawExtra(ctx) {
      if (currentStep >= 1) {
        ctx.save()
        ctx.strokeStyle = 'rgba(125, 211, 252, 0.28)'
        ctx.lineWidth = 1.25

        for (const [leftIndex, rightIndex] of links) {
          const left = leftNodes[leftIndex]
          const right = rightNodes[rightIndex - 5]
          ctx.beginPath()
          ctx.moveTo(left[0], left[1])
          ctx.lineTo(right[0], right[1])
          ctx.stroke()
        }

        ctx.restore()
      }

      if (currentStep >= 3) {
        ctx.save()
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.48)'
        ctx.fillStyle = 'rgba(245, 158, 11, 0.82)'
        ctx.lineWidth = 1.5
        ctx.setLineDash([7, 7])
        ctx.beginPath()
        ctx.moveTo(rightNodes[3][0], rightNodes[3][1])
        ctx.lineTo(outputAnchor[0], outputAnchor[1])
        ctx.stroke()
        ctx.restore()

        ctx.save()
        ctx.fillStyle = 'rgba(245, 158, 11, 0.9)'
        ctx.font = '600 16px var(--sans)'
        ctx.fillText('危险', outputAnchor[0] + 40, outputAnchor[1] + 5)
        ctx.restore()
      }
    },
  }
}
