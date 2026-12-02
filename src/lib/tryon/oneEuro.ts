type OneEuroOptions = { minCutoff?: number; beta?: number; dCutoff?: number };

function smoothingFactor(elapsedSeconds: number, cutoffHz: number): number {
  const tau = 1 / (2 * Math.PI * cutoffHz);
  return 1 / (1 + tau / elapsedSeconds);
}

/** One Euro filter (Casiez et al. 2012): smooth when still, responsive when moving. */
export class OneEuroFilter {
  private readonly minCutoff: number;
  private readonly beta: number;
  private readonly dCutoff: number;
  private value: number | null = null;
  private derivative = 0;
  private lastMs = 0;

  constructor({ minCutoff = 1.0, beta = 0.02, dCutoff = 1.0 }: OneEuroOptions = {}) {
    this.minCutoff = minCutoff;
    this.beta = beta;
    this.dCutoff = dCutoff;
  }

  filter(value: number, tMs: number): number {
    if (this.value === null) {
      this.value = value;
      this.lastMs = tMs;
      return value;
    }
    const elapsed = (tMs - this.lastMs) / 1000;
    if (elapsed <= 0) return this.value;
    this.lastMs = tMs;
    const rawDerivative = (value - this.value) / elapsed;
    this.derivative += smoothingFactor(elapsed, this.dCutoff) * (rawDerivative - this.derivative);
    const cutoff = this.minCutoff + this.beta * Math.abs(this.derivative);
    this.value += smoothingFactor(elapsed, cutoff) * (value - this.value);
    return this.value;
  }

  reset(): void {
    this.value = null;
    this.derivative = 0;
  }
}
