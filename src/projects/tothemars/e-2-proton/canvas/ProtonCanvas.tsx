import { useCallback, useEffect, useRef } from 'react'
import ProtonRuntime, { CanvasRenderer } from 'proton-engine/src/index.js'
import type Proton from 'proton-engine'
import type { SceneController } from './types'

interface Props {
  sceneFactory: () => SceneController
  step: number
  active: boolean
}

type SceneEntry = {
  controller: SceneController
  runtime: unknown
  proton: Proton
}

export default function ProtonCanvas({ sceneFactory, step, active }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const entryRef = useRef<SceneEntry | null>(null)
  const stepRef = useRef(step)

  const refreshScene = useCallback(() => {
    const entry = entryRef.current
    const canvas = canvasRef.current
    if (!entry || !canvas) {
      return
    }

    const rect = canvas.getBoundingClientRect()
    canvas.width = rect.width
    canvas.height = rect.height
    entry.controller.setStep(stepRef.current, entry.runtime, rect.width, rect.height)
  }, [])

  useEffect(() => {
    stepRef.current = step
    refreshScene()
  }, [step, refreshScene])

  useEffect(() => {
    window.addEventListener('resize', refreshScene)
    return () => window.removeEventListener('resize', refreshScene)
  }, [refreshScene])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) {
      return undefined
    }

    const proton = new ProtonRuntime()
    const renderer = new CanvasRenderer(canvas)
    proton.addRenderer(renderer)

    const controller = sceneFactory()
    const rect = canvas.getBoundingClientRect()
    canvas.width = rect.width
    canvas.height = rect.height

    const runtime = controller.init(proton, canvas, rect.width, rect.height)
    entryRef.current = { controller, runtime, proton }
    controller.setStep(stepRef.current, runtime, rect.width, rect.height)

    return () => {
      controller.cleanup?.(runtime)
      proton.destroy(true)
      entryRef.current = null
    }
  }, [sceneFactory])

  useEffect(() => {
    let frameId: number | null = null

    if (!active) {
      return () => {
        if (frameId) {
          cancelAnimationFrame(frameId)
        }
      }
    }

    const tick = () => {
      entryRef.current?.proton.update()
      frameId = requestAnimationFrame(tick)
    }

    frameId = requestAnimationFrame(tick)

    return () => {
      if (frameId) {
        cancelAnimationFrame(frameId)
      }
    }
  }, [active, sceneFactory])

  return <canvas className="se2p__canvas" ref={canvasRef} />
}
