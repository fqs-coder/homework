'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { clearStoredGame, readStoredGame, writeStoredGame } from '@/lib/game';
import type { BetRecord } from '@/lib/game';

type GameValue = {
  hydrated: boolean;
  stamps: Set<number>;
  addStamp: (id: number) => void;
  clearStamps: () => void;
  bets: Record<string, BetRecord>;
  placeBet: (id: string, guess: number) => void;
  revealBet: (id: string, correct: boolean) => void;
  clearBet: (id: string) => void;
  dispatch: Record<string, boolean>;
  finishDispatch: (id: string) => void;
  settled: number;
  hits: number;
  streak: number;
  bestStreak: number;
  resetAll: () => void;
};

const GameContext = createContext<GameValue | null>(null);

export function GameProvider({ children }: { children: ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [stamps, setStamps] = useState<Set<number>>(new Set());
  const [bets, setBets] = useState<Record<string, BetRecord>>({});
  const [dispatch, setDispatch] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const stored = readStoredGame();
    if (stored) {
      setStamps(new Set(stored.stamps));
      setBets(stored.bets);
      setDispatch(stored.dispatch);
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    writeStoredGame({ stamps: Array.from(stamps), bets, dispatch });
  }, [hydrated, stamps, bets, dispatch]);

  const addStamp = useCallback((id: number) => {
    setStamps((current) => {
      if (current.has(id)) return current;
      const next = new Set(current);
      next.add(id);
      return next;
    });
  }, []);

  const clearStamps = useCallback(() => setStamps(new Set()), []);

  const placeBet = useCallback((id: string, guess: number) => {
    setBets((current) => ({ ...current, [id]: { guess, correct: null, placedAt: Date.now() } }));
  }, []);

  const revealBet = useCallback((id: string, correct: boolean) => {
    setBets((current) => {
      const record = current[id];
      if (!record || record.correct !== null) return current;
      return { ...current, [id]: { ...record, correct } };
    });
  }, []);

  const clearBet = useCallback((id: string) => {
    setBets((current) => {
      if (!(id in current)) return current;
      const next = { ...current };
      delete next[id];
      return next;
    });
  }, []);

  const finishDispatch = useCallback((id: string) => {
    setDispatch((current) => (current[id] ? current : { ...current, [id]: true }));
  }, []);

  const resetAll = useCallback(() => {
    setStamps(new Set());
    setBets({});
    setDispatch({});
    clearStoredGame();
  }, []);

  const { settled, hits, streak, bestStreak } = useMemo(() => {
    const resolved = Object.entries(bets)
      .map(([id, bet]) => ({ id, ...bet }))
      .filter((bet) => bet.correct !== null)
      .sort((a, b) => a.placedAt - b.placedAt || a.id.localeCompare(b.id));
    let current = 0;
    let peak = 0;
    let correctCount = 0;
    resolved.forEach((bet) => {
      if (bet.correct) { current += 1; correctCount += 1; peak = Math.max(peak, current); }
      else { current = 0; }
    });
    return { settled: resolved.length, hits: correctCount, streak: current, bestStreak: peak };
  }, [bets]);

  const value = useMemo<GameValue>(() => ({
    hydrated, stamps, addStamp, clearStamps, bets, placeBet, revealBet, clearBet,
    dispatch, finishDispatch, settled, hits, streak, bestStreak, resetAll,
  }), [hydrated, stamps, addStamp, clearStamps, bets, placeBet, revealBet, clearBet, dispatch, finishDispatch, settled, hits, streak, bestStreak, resetAll]);

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame(): GameValue {
  const value = useContext(GameContext);
  if (!value) throw new Error('useGame 必须在 GameProvider 内使用');
  return value;
}
