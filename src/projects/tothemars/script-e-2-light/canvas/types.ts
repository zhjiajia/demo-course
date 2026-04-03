import type { Particle } from './Particle'

export interface SceneController {
  particleCount: number
  init(particles: Particle[], width: number, height: number): void
  setStep(step: number, particles: Particle[], width: number, height: number): void
  drawExtra(
    ctx: CanvasRenderingContext2D,
    particles: Particle[],
    width: number,
    height: number,
  ): void
}
