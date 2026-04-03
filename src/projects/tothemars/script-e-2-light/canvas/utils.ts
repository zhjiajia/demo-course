import type { Particle } from './Particle'

export type Point = [number, number]

export interface ParticleGroup {
  points: Point[]
  color?: string
  alpha?: number
  radius?: number
  jitter?: number
}

function randomBetween(min: number, max: number) {
  return min + Math.random() * (max - min)
}

export function mergePointSets(...sets: Point[][]) {
  return sets.flat()
}

export function scatterParticles(
  particles: Particle[],
  width: number,
  height: number,
  options: {
    padding?: number
    color?: string
    alpha?: number
    radius?: number
  } = {},
) {
  const {
    padding = 30,
    color = '#0891b2',
    alpha = 0.32,
    radius = 1.8,
  } = options

  for (const particle of particles) {
    particle.setTarget(
      randomBetween(padding, width - padding),
      randomBetween(padding, height - padding),
    )
    particle.color = color
    particle.alpha = alpha
    particle.radius = radius
  }
}

export function assignGroups(particles: Particle[], groups: ParticleGroup[]) {
  const flattened = groups.flatMap((group) =>
    group.points.map((point) => ({
      point,
      color: group.color,
      alpha: group.alpha,
      radius: group.radius,
      jitter: group.jitter ?? 0,
    })),
  )

  if (flattened.length === 0) {
    return
  }

  for (let index = 0; index < particles.length; index += 1) {
    const target = flattened[index % flattened.length]
    const particle = particles[index]
    const jitter = target.jitter

    particle.setTarget(
      target.point[0] + randomBetween(-jitter, jitter),
      target.point[1] + randomBetween(-jitter, jitter),
    )

    if (target.color) {
      particle.color = target.color
    }

    if (target.alpha !== undefined) {
      particle.alpha = target.alpha
    }

    if (target.radius !== undefined) {
      particle.radius = target.radius
    }
  }
}

export function linePoints(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  count: number,
): Point[] {
  return Array.from({ length: count }, (_, index) => {
    const t = count <= 1 ? 0 : index / (count - 1)
    return [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t]
  })
}

export function circlePoints(
  cx: number,
  cy: number,
  radius: number,
  count: number,
  start = 0,
  end = Math.PI * 2,
): Point[] {
  return Array.from({ length: count }, (_, index) => {
    const t = count <= 1 ? 0 : index / count
    const angle = start + (end - start) * t
    return [cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius]
  })
}

export function arcPoints(
  cx: number,
  cy: number,
  radiusX: number,
  radiusY: number,
  start: number,
  end: number,
  count: number,
): Point[] {
  return Array.from({ length: count }, (_, index) => {
    const t = count <= 1 ? 0 : index / (count - 1)
    const angle = start + (end - start) * t
    return [cx + Math.cos(angle) * radiusX, cy + Math.sin(angle) * radiusY]
  })
}

export function quadraticCurvePoints(
  start: Point,
  control: Point,
  end: Point,
  count: number,
): Point[] {
  return Array.from({ length: count }, (_, index) => {
    const t = count <= 1 ? 0 : index / (count - 1)
    const inv = 1 - t
    const x = inv * inv * start[0] + 2 * inv * t * control[0] + t * t * end[0]
    const y = inv * inv * start[1] + 2 * inv * t * control[1] + t * t * end[1]
    return [x, y]
  })
}

export function rectOutlinePoints(
  x: number,
  y: number,
  width: number,
  height: number,
  count: number,
): Point[] {
  const edgeCount = Math.max(4, Math.floor(count / 4))
  return mergePointSets(
    linePoints(x, y, x + width, y, edgeCount),
    linePoints(x + width, y, x + width, y + height, edgeCount),
    linePoints(x + width, y + height, x, y + height, edgeCount),
    linePoints(x, y + height, x, y, edgeCount),
  )
}

export function gridPoints(
  x: number,
  y: number,
  width: number,
  height: number,
  cols: number,
  rows: number,
): Point[] {
  const points: Point[] = []

  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const px = x + (col + 0.5) * (width / cols)
      const py = y + (row + 0.5) * (height / rows)
      points.push([px, py])
    }
  }

  return points
}

export function cloudPoints(
  cx: number,
  cy: number,
  radiusX: number,
  radiusY: number,
  count: number,
): Point[] {
  return Array.from({ length: count }, () => {
    const angle = randomBetween(0, Math.PI * 2)
    const spread = Math.sqrt(Math.random())
    return [
      cx + Math.cos(angle) * radiusX * spread,
      cy + Math.sin(angle) * radiusY * spread,
    ]
  })
}
