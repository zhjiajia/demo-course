import type Proton from 'proton-engine'

export interface SceneController<Runtime = unknown> {
  particleCount: number
  init(proton: Proton, canvas: HTMLCanvasElement, width: number, height: number): Runtime
  setStep(step: number, runtime: Runtime, width: number, height: number): void
  cleanup?(runtime: Runtime): void
}
