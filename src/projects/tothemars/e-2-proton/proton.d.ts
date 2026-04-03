declare module 'proton-engine' {
  class Proton {
    constructor(integrationType?: number)
    addRenderer(renderer: any): void
    addEmitter(emitter: Emitter): void
    removeEmitter(emitter: Emitter): void
    update(): void
    destroy(remove?: boolean): void
  }

  class CanvasRenderer {
    constructor(canvas: HTMLCanvasElement)
    context: CanvasRenderingContext2D
  }

  class Vector2D {
    constructor(x?: number, y?: number)
    x: number
    y: number
    set(x: number, y: number): Vector2D
  }

  class Rate {
    constructor(numpan?: number | Span, timepan?: number | Span)
  }

  class Span {
    constructor(min: number, max: number)
  }

  class Initialize {
  }

  class Life extends Initialize {
    constructor(min: number | Span, max?: number)
  }

  class Radius extends Initialize {
    constructor(min: number, max?: number)
  }

  class Velocity extends Initialize {
    constructor(speed: number, direction: number | Span | [number, number], type?: string)
  }

  class Behaviour {
  }

  class Color extends Behaviour {
    constructor(start: string, end?: string)
  }

  class Alpha extends Behaviour {
    constructor(start: number, end: number)
  }

  class RandomDrift extends Behaviour {
    constructor(driftX: number, driftY: number, delay: number, life?: number, easing?: string)
    reset(driftX: number, driftY: number, delay: number, life?: number, easing?: string): void
  }

  class Attraction extends Behaviour {
    constructor(target: Vector2D, force?: number, radius?: number, life?: number, easing?: string)
    reset(target: Vector2D, force?: number, radius?: number, life?: number, easing?: string): void
  }

  class Emitter {
    p: Vector2D
    rate: Rate
    damping: number
    emit(totalTime?: number | string, life?: string | boolean): void
    addInitialize(...initializers: Initialize[]): void
    addBehaviour(...behaviours: Behaviour[]): void
    removeBehaviour(behaviour: Behaviour): void
    removeAllBehaviours(): void
  }

  export {
    Proton as ProtonEngine,
    CanvasRenderer,
    Vector2D,
    Rate,
    Span,
    Life,
    Radius,
    Velocity,
    Color,
    Alpha,
    RandomDrift,
    Attraction,
    Emitter,
    Behaviour,
    Initialize,
  }

  export default Proton
}

declare module 'proton-engine/src/index.js' {
  export { default } from 'proton-engine'
  export * from 'proton-engine'
}
