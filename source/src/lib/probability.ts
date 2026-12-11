export type BusLine = {
  id: number;
  name: string;
  color: string;
  soft: string;
  lambda: number;
};

export const LINE_META = [
  { name: '海棠线', color: '#ef7d88', soft: '#fff0f1' },
  { name: '杏黄线', color: '#e9a23b', soft: '#fff6df' },
  { name: '青柚线', color: '#63a88f', soft: '#eaf7f1' },
  { name: '晴空线', color: '#6699c8', soft: '#edf5fc' },
  { name: '葡萄线', color: '#9277b8', soft: '#f3eff9' },
  { name: '蜜桃线', color: '#ee9b73', soft: '#fff1e9' },
] as const;

export const DEFAULT_LAMBDAS = [0.42, 0.28, 0.16, 0.08, 0.04, 0.02];

export function makeLines(lambdas: number[]): BusLine[] {
  return LINE_META.map((meta, id) => ({ ...meta, id, lambda: lambdas[id] }));
}

export function probabilities(lambdas: number[]): number[] {
  const total = lambdas.reduce((sum, value) => sum + value, 0);
  return lambdas.map((value) => value / total);
}

export function harmonic(n: number): number {
  return Array.from({ length: n }, (_, index) => 1 / (index + 1)).reduce((a, b) => a + b, 0);
}

/** Inclusion–exclusion over all non-empty subsets: E[T] = Σ (-1)^(|S|+1) / Σ(i∈S)p_i. */
export function expectedCollectionTime(lambdas: number[]): number {
  const p = probabilities(lambdas);
  const n = p.length;
  let expectation = 0;
  for (let mask = 1; mask < (1 << n); mask += 1) {
    let subsetRate = 0;
    let size = 0;
    for (let i = 0; i < n; i += 1) {
      if (mask & (1 << i)) {
        subsetRate += p[i];
        size += 1;
      }
    }
    expectation += (size % 2 === 1 ? 1 : -1) / subsetRate;
  }
  return expectation;
}

export function expectedUniformTime(n: number): number {
  return n * harmonic(n);
}

export function weightedPick(lambdas: number[], random = Math.random()): number {
  const total = lambdas.reduce((sum, value) => sum + value, 0);
  let cursor = random * total;
  for (let index = 0; index < lambdas.length; index += 1) {
    cursor -= lambdas[index];
    if (cursor <= 0) return index;
  }
  return lambdas.length - 1;
}

export type SimulationResult = {
  days: number;
  order: number[];
};

export function simulateCollection(lambdas: number[], maxDays = 100_000): SimulationResult {
  const found = new Set<number>();
  const order: number[] = [];
  let days = 0;
  while (found.size < lambdas.length && days < maxDays) {
    days += 1;
    const picked = weightedPick(lambdas);
    if (!found.has(picked)) {
      found.add(picked);
      order.push(picked);
    }
  }
  return { days, order };
}

export function simulateBatch(lambdas: number[], count: number): number[] {
  return Array.from({ length: count }, () => simulateCollection(lambdas).days);
}

/** Exact first-completion probabilities via dynamic programming on collected subsets. */
export function completionDistribution(lambdas: number[], maxDays: number): number[] {
  const p = probabilities(lambdas);
  const n = p.length;
  const full = (1 << n) - 1;
  let states = new Float64Array(1 << n);
  states[0] = 1;
  const completion = [0];
  for (let day = 1; day <= maxDays; day += 1) {
    const next = new Float64Array(1 << n);
    let finished = 0;
    for (let mask = 0; mask < full; mask += 1) {
      const mass = states[mask];
      if (mass === 0) continue;
      for (let line = 0; line < n; line += 1) {
        const target = mask | (1 << line);
        if (target === full) finished += mass * p[line];
        else next[target] += mass * p[line];
      }
    }
    completion.push(finished);
    states = next;
  }
  return completion;
}

export function mean(values: number[]): number {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
}

export function formatNumber(value: number, digits = 1): string {
  return new Intl.NumberFormat('zh-CN', { maximumFractionDigits: digits }).format(value);
}

/** 把一组数值按 [min, max] 均匀分箱计数，用于直方图可视化。 */
export function histogram(values: number[], binCount: number, min: number, max: number): number[] {
  const bins = new Array<number>(binCount).fill(0);
  const width = (max - min) / binCount;
  values.forEach((value) => {
    const index = Math.min(binCount - 1, Math.max(0, Math.floor((value - min) / width)));
    bins[index] += 1;
  });
  return bins;
}
