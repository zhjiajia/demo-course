import { useCallback, useEffect, useRef } from 'react'
import { Particle } from './Particle'
import type { SceneController } from './types'

interface Props {
  step: number
  sceneFactory: () => SceneController
  active: boolean
}

export default function ParticleCanvas({ step, sceneFactory, active }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const ctrlRef = useRef<SceneController | null>(null)
  const particlesRef = useRef<Particle[]>([])
  const rafRef = useRef(0)

  const init = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) {
      return
    }

    const dpr = window.devicePixelRatio || 1
    const rect = canvas.getBoundingClientRect()
    canvas.width = rect.width * dpr
    canvas.height = rect.height * dpr

    const controller = sceneFactory()
    ctrlRef.current = controller

    const particles = Array.from({ length: controller.particleCount }, () => {
      return new Particle(Math.random() * rect.width, Math.random() * rect.height)
    })

    particlesRef.current = particles
    controller.init(particles, rect.width, rect.height)
    controller.setStep(step, particles, rect.width, rect.height)
  }, [sceneFactory, step])

  useEffect(() => {
    init()

    const onResize = () => init()
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [init])

  useEffect(() => {
    const canvas = canvasRef.current
    const controller = ctrlRef.current

    if (!canvas || !controller) {
      return
    }

    const rect = canvas.getBoundingClientRect()
    controller.setStep(step, particlesRef.current, rect.width, rect.height)
  }, [step])

  useEffect(() => {
    if (!active) {
      cancelAnimationFrame(rafRef.current)
      return
    }

    const canvas = canvasRef.current
    if (!canvas) {
      return
    }

    const ctx = canvas.getContext('2d')
    if (!ctx) {
      return
    }

    const dpr = window.devicePixelRatio || 1

    const loop = () => {
      const width = canvas.width / dpr
      const height = canvas.height / dpr

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, width, height)

      const particles = particlesRef.current
      ctrlRef.current?.drawExtra(ctx, particles, width, height)

      for (const particle of particles) {
        particle.update()
        particle.draw(ctx)
      }

      rafRef.current = requestAnimationFrame(loop)
    }

    rafRef.current = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(rafRef.current)
  }, [active])

  return <canvas className="se2l__canvas" ref={canvasRef} />
}
