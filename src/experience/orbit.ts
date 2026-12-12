/** Drag-to-turn state for the product stage, read by the scene every frame. */
export class Orbit {
  angle: number;
  private drag: { x: number; angle: number } | null = null;

  constructor(angle = 0.35) {
    this.angle = angle;
  }

  start(x: number): void {
    this.drag = { x, angle: this.angle };
  }

  move(x: number, width: number): void {
    if (this.drag) this.angle = this.drag.angle - ((x - this.drag.x) / width) * Math.PI * 1.6;
  }

  end(): void {
    this.drag = null;
  }
}
