import { expectedCollectionTime, weightedPick } from '@/lib/probability';

/** 关卡：在固定的总班次内，把班次分给六条线。locked 中为 number 的位置不可调。 */
export type DispatchMission = {
  id: string;
  title: string;
  brief: string;
  /** 每天的总班次，必须分配完 */
  budget: number;
  /** null = 玩家可调；number = 该线的固定班次 */
  locked: (number | null)[];
  /** 开局时的排班，日班次 */
  start: number[];
  /** 'stars' 按与最优解的比值评星；'race' 走对战流程 */
  mode: 'stars' | 'race';
};

export const DISPATCH_MISSIONS: DispatchMission[] = [
  {
    id: 'even',
    title: '第一关 · 公平排班',
    brief: '每天一共 100 班，六条线怎么分？目标：让集齐六线的期望天数尽可能小。',
    budget: 100,
    locked: [null, null, null, null, null, null],
    start: [42, 28, 16, 8, 4, 2],
    mode: 'stars',
  },
  {
    id: 'rare',
    title: '第二关 · 一条稀有线',
    brief: '蜜桃线每天固定只发 1 班，不能改。剩下 99 班分给其余五条。',
    budget: 100,
    locked: [null, null, null, null, null, 1],
    start: [20, 20, 20, 20, 19, 1],
    mode: 'stars',
  },
  {
    id: 'race',
    title: '第三关 · 与均匀排班对战',
    brief: '用一份排班和六线均匀排班，在同一个随机种子下各跑 200 局——先看看偏心到底要多付多少天。',
    budget: 100,
    locked: [null, null, null, null, null, null],
    start: [42, 28, 16, 8, 4, 2],
    mode: 'race',
  },
];

/**
 * 在固定总班次下，最省时的排班：被锁定的线路照旧，其余线路平分剩下的班次。
 * E[T] 只与相对比例有关，而把剩余班次平均分给可调线路正是让比例最接近均匀的做法。
 */
export function bestAllocation(locked: (number | null)[], budget: number): { weights: number[]; value: number } {
  const lockedSum = locked.reduce<number>((sum, value) => sum + (value === null ? 0 : value), 0);
  const freeCount = locked.filter((value) => value === null).length;
  const per = freeCount > 0 ? Math.max(0.001, (budget - lockedSum) / freeCount) : 0;
  const weights = locked.map((value) => (value === null ? per : value));
  return { weights, value: expectedCollectionTime(weights) };
}

/** 与最优解的比值决定星级。 */
export function rateAttempt(playerValue: number, bestValue: number): { stars: number; ratio: number } {
  if (!Number.isFinite(playerValue) || !Number.isFinite(bestValue) || bestValue <= 0) return { stars: 0, ratio: 0 };
  const ratio = playerValue / bestValue;
  const stars = ratio <= 1.05 ? 3 : ratio <= 1.25 ? 2 : ratio <= 1.8 ? 1 : 0;
  return { stars, ratio };
}

/** 可复现的伪随机数，用于「同种子对战」。 */
export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** 用给定随机源跑一次集齐模拟，返回天数。 */
export function seededCollectionDays(lambdas: number[], random: () => number, maxDays = 100000): number {
  const found = new Set<number>();
  let days = 0;
  while (found.size < lambdas.length && days < maxDays) {
    days += 1;
    found.add(weightedPick(lambdas, random()));
  }
  return days;
}

export type RaceOutcome = { mine: number[]; even: number[]; mineMean: number; evenMean: number };

/** 同一种子下，让玩家的排班与均匀排班各跑 count 局。 */
export function runRace(lambdas: number[], count: number, seed = 20261212): RaceOutcome {
  const mineRandom = mulberry32(seed);
  const evenRandom = mulberry32(seed);
  const even = lambdas.map(() => 1);
  const mine = Array.from({ length: count }, () => seededCollectionDays(lambdas, mineRandom));
  const control = Array.from({ length: count }, () => seededCollectionDays(even, evenRandom));
  const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / Math.max(1, values.length);
  return { mine, even: control, mineMean: mean(mine), evenMean: mean(control) };
}

export const STAR_LABEL = ['再试试', '有想法', '很接近最优', '调度大师'];

export const STORAGE_KEY = 'nextbus.game.v1';

export type BetRecord = { guess: number; correct: boolean | null; placedAt: number };

export type StoredGame = {
  stamps: number[];
  bets: Record<string, BetRecord>;
  dispatch: Record<string, boolean>;
};

export function readStoredGame(): StoredGame | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredGame>;
    const stamps = Array.isArray(parsed.stamps) ? parsed.stamps.filter((id): id is number => typeof id === 'number') : [];
    return { stamps, bets: parsed.bets ?? {}, dispatch: parsed.dispatch ?? {} };
  } catch {
    return null;
  }
}

export function writeStoredGame(game: StoredGame): void {
  if (typeof window === 'undefined') return;
  try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(game)); } catch { /* 隐私模式下忽略 */ }
}

export function clearStoredGame(): void {
  if (typeof window === 'undefined') return;
  try { window.localStorage.removeItem(STORAGE_KEY); } catch { /* 隐私模式下忽略 */ }
}
