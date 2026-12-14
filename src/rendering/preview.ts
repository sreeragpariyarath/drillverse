// The title never advances simulation. Return elapsed animation seconds only
// when a frame is due, keeping display refresh independent of animation speed.
export class PreviewClock {
  private key = "";
  private elapsed = 0;
  private remainder = 0;

  reset() {
    this.key = "";
    this.elapsed = this.remainder = 0;
  }

  tick(key: string, delta: number, motion: boolean): number | null {
    if (key !== this.key) {
      this.reset();
      this.key = key;
      return 0;
    }
    if (!motion) return null;
    const interval = 1 / 30;
    this.elapsed += delta;
    this.remainder += delta;
    if (this.remainder < interval - 1e-7) return null;
    this.remainder = Math.max(0, this.remainder - interval) % interval;
    const elapsed = this.elapsed;
    this.elapsed = 0;
    return elapsed;
  }
}
