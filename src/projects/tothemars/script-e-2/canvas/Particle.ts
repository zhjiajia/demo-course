export class Particle {
  x: number
  y: number
  targetX: number
  targetY: number
  vx = 0
  vy = 0
  radius: number
  color: string
  alpha: number

  constructor(x: number, y: number, radius = 2, color = '#67e8f9') {
    this.x = x
    this.y = y
    this.targetX = x
    this.targetY = y
    this.radius = radius
    this.color = color
    this.alpha = 1
  }

  setTarget(x: number, y: number) {
    this.targetX = x
    this.targetY = y
  }

  update() {
    const dx = this.targetX - this.x
    const dy = this.targetY - this.y
    const drift = 0.08

    this.vx = this.vx * 0.84 + dx * 0.026 + (Math.random() - 0.5) * drift
    this.vy = this.vy * 0.84 + dy * 0.026 + (Math.random() - 0.5) * drift
    this.x += this.vx
    this.y += this.vy
  }

  draw(ctx: CanvasRenderingContext2D) {
    ctx.beginPath()
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2)
    ctx.fillStyle = this.color
    ctx.globalAlpha = this.alpha
    ctx.shadowBlur = 12
    ctx.shadowColor = this.color
    ctx.fill()
    ctx.globalAlpha = 1
    ctx.shadowBlur = 0
  }
}
