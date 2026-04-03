import type { SceneController } from '../types'
import {
  arcPoints,
  assignGroups,
  circlePoints,
  linePoints,
  mergePointSets,
  scatterParticles,
  type Point,
} from '../utils'

function questionMarkPoints(cx: number, cy: number): Point[] {
  const hook = arcPoints(cx, cy - 24, 56, 54, -Math.PI * 0.85, Math.PI * 0.18, 90)
  const stem = linePoints(cx + 18, cy + 22, cx + 6, cy + 54, 24)
  const dot = circlePoints(cx + 4, cy + 88, 10, 18)
  return mergePointSets(hook, stem, dot)
}

export function createIntroScene(): SceneController {
  let currentStep = 0
  let nodeCenters: Point[] = []

  return {
    particleCount: 220,

    init(particles, width, height) {
      scatterParticles(particles, width, height)
    },

    setStep(step, particles, width, height) {
      currentStep = step
      const cx = width / 2
      const cy = height * 0.44

      if (step === 0) {
        nodeCenters = []
        scatterParticles(particles, width, height, {
          color: '#5eead4',
          alpha: 0.34,
          radius: 1.7,
        })
        return
      }

      if (step === 1) {
        nodeCenters = []
        assignGroups(particles, [
          {
            points: questionMarkPoints(cx, cy),
            color: '#7dd3fc',
            alpha: 0.94,
            radius: 2.2,
            jitter: 2.8,
          },
        ])
        return
      }

      if (step === 2) {
        nodeCenters = []
        assignGroups(particles, [
          {
            points: questionMarkPoints(cx, cy),
            color: '#67e8f9',
            alpha: 0.96,
            radius: 2.15,
            jitter: 2.5,
          },
          {
            points: circlePoints(cx - 98, cy + 2, 16, 20),
            color: '#38bdf8',
            alpha: 0.72,
            radius: 1.9,
          },
          {
            points: circlePoints(cx + 102, cy - 24, 22, 26),
            color: '#22d3ee',
            alpha: 0.58,
            radius: 1.7,
          },
        ])
        return
      }

      if (step === 3) {
        nodeCenters = [
          [cx - 126, cy + 48],
          [cx - 42, cy - 12],
          [cx + 42, cy - 12],
          [cx + 126, cy + 48],
        ]

        assignGroups(particles, [
          {
            points: circlePoints(nodeCenters[0][0], nodeCenters[0][1], 22, 40),
            color: '#67e8f9',
            alpha: 0.94,
            radius: 2.1,
            jitter: 2,
          },
          {
            points: circlePoints(nodeCenters[1][0], nodeCenters[1][1], 24, 42),
            color: '#38bdf8',
            alpha: 0.94,
            radius: 2.1,
            jitter: 2,
          },
          {
            points: circlePoints(nodeCenters[2][0], nodeCenters[2][1], 24, 42),
            color: '#818cf8',
            alpha: 0.94,
            radius: 2.1,
            jitter: 2,
          },
          {
            points: circlePoints(nodeCenters[3][0], nodeCenters[3][1], 22, 40),
            color: '#f59e0b',
            alpha: 0.94,
            radius: 2.1,
            jitter: 2,
          },
        ])
        return
      }

      nodeCenters = [
        [cx, cy - 104],
        [cx + 132, cy],
        [cx, cy + 104],
        [cx - 132, cy],
      ]

      assignGroups(particles, [
        {
          points: circlePoints(nodeCenters[0][0], nodeCenters[0][1], 24, 42),
          color: '#67e8f9',
          alpha: 0.94,
          radius: 2.1,
          jitter: 2,
        },
        {
          points: circlePoints(nodeCenters[1][0], nodeCenters[1][1], 24, 42),
          color: '#38bdf8',
          alpha: 0.94,
          radius: 2.1,
          jitter: 2,
        },
        {
          points: circlePoints(nodeCenters[2][0], nodeCenters[2][1], 24, 42),
          color: '#818cf8',
          alpha: 0.94,
          radius: 2.1,
          jitter: 2,
        },
        {
          points: circlePoints(nodeCenters[3][0], nodeCenters[3][1], 24, 42),
          color: '#f59e0b',
          alpha: 0.94,
          radius: 2.1,
          jitter: 2,
        },
      ])
    },

    drawExtra(ctx) {
      if (currentStep === 2) {
        ctx.save()
        ctx.strokeStyle = 'rgba(103, 232, 249, 0.2)'
        ctx.lineWidth = 1

        for (let ring = 0; ring < 3; ring += 1) {
          ctx.beginPath()
          ctx.arc(120, 110, 36 + ring * 18, 0, Math.PI * 2)
          ctx.stroke()
        }

        ctx.restore()
      }

      if (currentStep >= 3 && nodeCenters.length === 4) {
        ctx.save()
        ctx.strokeStyle = currentStep === 3 ? 'rgba(103, 232, 249, 0.22)' : 'rgba(125, 211, 252, 0.28)'
        ctx.lineWidth = 2
        ctx.setLineDash(currentStep === 3 ? [8, 8] : [])
        ctx.beginPath()
        ctx.moveTo(nodeCenters[0][0], nodeCenters[0][1])
        ctx.lineTo(nodeCenters[1][0], nodeCenters[1][1])
        ctx.lineTo(nodeCenters[2][0], nodeCenters[2][1])
        ctx.lineTo(nodeCenters[3][0], nodeCenters[3][1])
        if (currentStep > 3) {
          ctx.closePath()
        }
        ctx.stroke()
        ctx.restore()
      }
    },
  }
}
