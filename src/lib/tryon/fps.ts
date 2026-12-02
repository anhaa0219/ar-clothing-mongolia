/** Counts ticks in the last 1000 ms. */
export function createFpsMeter() {
  const ticks: number[] = [];

  function tick(tMs: number): void {
    ticks.push(tMs);
    while (ticks.length > 0 && ticks[0] <= tMs - 1000) ticks.shift();
  }

  return { tick, fps: () => ticks.length };
}
