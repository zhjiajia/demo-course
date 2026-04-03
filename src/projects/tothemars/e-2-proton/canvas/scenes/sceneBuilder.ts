import {
  Alpha,
  Attraction,
  Color,
  Emitter,
  Life,
  Rate,
  RandomDrift,
  Radius,
  Span,
  Velocity,
  Vector2D,
} from 'proton-engine'
import type { SceneController } from '../types'

type VectorProvider = (width: number, height: number, step: number) => { x: number; y: number }

type StepConfig = {
  rate?: [number, number]
  color?: string
  position?: VectorProvider
  attraction?: {
    force: number
    radius: number
    target?: VectorProvider
  }
  drift?: {
    x: number
    y: number
    delay: number
  }
}

type SignalSceneRuntime = {
  emitter: Emitter
  color: Color
  drift?: RandomDrift
  attraction?: Attraction
}

function buildEmitter(width: number, height: number, baseRate: [number, number]) {
  const emitter = new Emitter()
  emitter.p = new Vector2D(width / 2, height / 2)
  emitter.rate = new Rate(new Span(baseRate[0], baseRate[1]), new Span(0.06, 0.22))
  emitter.addInitialize(new Radius(0.5, 2.4))
  emitter.addInitialize(new Life(1.6, 3.2))
  emitter.addInitialize(new Velocity(1.8, new Span(0, 360), 'polar'))
  emitter.damping = 0.01
  return emitter
}

function setColor(runtime: SignalSceneRuntime, hex: string) {
  runtime.emitter.removeBehaviour(runtime.color)
  const next = new Color(hex, hex)
  runtime.emitter.addBehaviour(next)
  runtime.color = next
}

function applyStep(
  runtime: SignalSceneRuntime,
  config: StepConfig | undefined,
  width: number,
  height: number,
  step: number,
) {
  if (!config) {
    return
  }

  if (config.position) {
    const position = config.position(width, height, step)
    runtime.emitter.p.set(position.x, position.y)
  }

  if (config.color) {
    setColor(runtime, config.color)
  }

  if (config.rate) {
    runtime.emitter.rate = new Rate(new Span(config.rate[0], config.rate[1]), new Span(0.05, 0.18))
  }

  if (config.attraction) {
    const target =
      config.attraction.target?.(width, height, step) ?? { x: width / 2, y: height / 2 }
    if (runtime.attraction) {
      runtime.attraction.reset(new Vector2D(target.x, target.y), config.attraction.force, config.attraction.radius)
    } else {
      const next = new Attraction(new Vector2D(target.x, target.y), config.attraction.force, config.attraction.radius)
      runtime.emitter.addBehaviour(next)
      runtime.attraction = next
    }
  } else if (runtime.attraction) {
    runtime.emitter.removeBehaviour(runtime.attraction)
    runtime.attraction = undefined
  }

  if (config.drift) {
    if (runtime.drift) {
      runtime.drift.reset(config.drift.x, config.drift.y, config.drift.delay)
    } else {
      const drift = new RandomDrift(config.drift.x, config.drift.y, config.drift.delay)
      runtime.emitter.addBehaviour(drift)
      runtime.drift = drift
    }
  } else if (runtime.drift) {
    runtime.emitter.removeBehaviour(runtime.drift)
    runtime.drift = undefined
  }
}

function createSignalScene(config: { baseColor: string; steps: StepConfig[]; particleCount?: number; rate?: [number, number] }): SceneController<SignalSceneRuntime> {
  const baseRate = config.rate ?? [8, 16]

  return {
    particleCount: config.particleCount ?? 360,
    init(proton, _canvas, width, height) {
      const emitter = buildEmitter(width, height, baseRate)
      const color = new Color(config.baseColor, config.baseColor)
      emitter.addBehaviour(color)
      emitter.addBehaviour(new Alpha(0.6, 0))
      proton.addEmitter(emitter)
      emitter.emit()

      const runtime: SignalSceneRuntime = { emitter, color }
      applyStep(runtime, config.steps[0], width, height, 0)
      return runtime
    },
    setStep(step, runtime, width, height) {
      const index = Math.min(step, config.steps.length - 1)
      applyStep(runtime, config.steps[index], width, height, step)
    },
    cleanup(runtime) {
      runtime.emitter.removeAllBehaviours()
    },
  }
}

const center = (width: number, height: number) => ({ x: width / 2, y: height / 2 })
const leftOffset = (width: number, height: number, x: number, y: number) => ({
  x: width * x,
  y: height * y,
})

function circlePosition(width: number, height: number, step: number, total: number) {
  const angle = (step / Math.max(total - 1, 1)) * Math.PI * 1.6
  const radiusX = width * 0.25
  const radiusY = height * 0.2
  return {
    x: width / 2 + Math.cos(angle) * radiusX,
    y: height / 2 + Math.sin(angle) * radiusY,
  }
}

export function createIntroScene() {
  return createSignalScene({
    baseColor: '#5eead4',
    steps: [
      { rate: [4, 9], color: '#5eead4', position: center },
      { rate: [10, 15], color: '#22d3ee', attraction: { force: 90, radius: 320 } },
      { rate: [16, 22], color: '#0ea5e9', drift: { x: 0.4, y: 0.8, delay: 18 } },
      { rate: [12, 18], color: '#38bdf8', position: (w, h) => leftOffset(w, h, 0.58, 0.52) },
      { rate: [14, 20], color: '#0891b2', attraction: { force: 120, radius: 260 } },
    ],
  })
}

export function createStoneScene() {
  return createSignalScene({
    baseColor: '#7c3aed',
    steps: [
      { rate: [5, 10], color: '#7c3aed', position: (w, h) => leftOffset(w, h, 0.4, 0.46) },
      { rate: [12, 16], color: '#a855f7', position: (w, h) => leftOffset(w, h, 0.32, 0.36) },
      {
        rate: [8, 14],
        color: '#c084fc',
        attraction: { force: 180, radius: 300, target: (w, h) => leftOffset(w, h, 0.25, 0.55) },
      },
      { rate: [10, 18], color: '#e879f9', drift: { x: 0.6, y: 0.2, delay: 22 } },
      { rate: [6, 12], color: '#b45309', position: (w, h) => leftOffset(w, h, 0.58, 0.5) },
    ],
  })
}

export function createPerceptionScene() {
  return createSignalScene({
    baseColor: '#10b981',
    steps: [
      { rate: [6, 12], color: '#34d399', position: (w, h) => leftOffset(w, h, 0.4, 0.43) },
      { rate: [10, 15], color: '#14b8a6', position: (w, h) => leftOffset(w, h, 0.65, 0.3) },
      { rate: [14, 20], color: '#059669', attraction: { force: 150, radius: 280 } },
      { rate: [12, 18], color: '#0f766e', drift: { x: 0.3, y: 0.6, delay: 16 } },
      { rate: [18, 24], color: '#047857', position: (w, h) => leftOffset(w, h, 0.5, 0.62) },
    ],
  })
}

export function createUnderstandScene() {
  return createSignalScene({
    baseColor: '#6366f1',
    steps: [
      { rate: [5, 11], color: '#a5b4fc', position: center },
      { rate: [9, 14], color: '#818cf8', attraction: { force: 160, radius: 300 } },
      { rate: [13, 19], color: '#6366f1', drift: { x: 0.8, y: 0.5, delay: 18 } },
      { rate: [10, 16], color: '#4338ca', position: (w, h) => leftOffset(w, h, 0.55, 0.48) },
      { rate: [8, 14], color: '#312e81', attraction: { force: 200, radius: 240 } },
    ],
  })
}

export function createLearningScene() {
  return createSignalScene({
    baseColor: '#f97316',
    steps: [
      { rate: [4, 8], color: '#fb923c', position: (w, h) => leftOffset(w, h, 0.45, 0.45) },
      { rate: [10, 16], color: '#f97316', attraction: { force: 160, radius: 260 } },
      { rate: [14, 20], color: '#ea580c', drift: { x: 0.9, y: 0.9, delay: 20 } },
      { rate: [12, 18], color: '#c2410c', position: (w, h) => leftOffset(w, h, 0.6, 0.55) },
      { rate: [9, 15], color: '#9a3412', attraction: { force: 210, radius: 320 } },
    ],
  })
}

export function createDecisionScene() {
  return createSignalScene({
    baseColor: '#2563eb',
    steps: [
      { rate: [5, 12], color: '#93c5fd', position: (w, h) => circlePosition(w, h, 0, 4) },
      { rate: [10, 16], color: '#3b82f6', position: (w, h) => circlePosition(w, h, 1, 4) },
      { rate: [13, 20], color: '#1d4ed8', position: (w, h) => circlePosition(w, h, 2, 4) },
      { rate: [10, 14], color: '#1e3a8a', position: (w, h) => circlePosition(w, h, 3, 4) },
      { rate: [7, 12], color: '#1e40af', attraction: { force: 180, radius: 280 } },
    ],
  })
}

export function createCycleScene() {
  return createSignalScene({
    baseColor: '#06b6d4',
    steps: [
      { rate: [6, 12], color: '#67e8f9', position: (w, h) => circlePosition(w, h, 0, 5) },
      { rate: [8, 16], color: '#22d3ee', position: (w, h) => circlePosition(w, h, 1, 5) },
      { rate: [12, 20], color: '#06b6d4', position: (w, h) => circlePosition(w, h, 2, 5) },
      { rate: [10, 18], color: '#0891b2', attraction: { force: 190, radius: 280, target: (w, h) => center(w, h) } },
      { rate: [9, 15], color: '#0e7490', drift: { x: 1.2, y: 0.8, delay: 25 } },
    ],
  })
}
