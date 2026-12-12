'use client';

import { useEffect, useMemo, useState } from 'react';
import { Check, Crown, Lock, Swords, Wand2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import type { BusLine } from '@/lib/probability';
import { expectedCollectionTime, formatNumber, probabilities } from '@/lib/probability';
import { bestAllocation, DISPATCH_MISSIONS, rateAttempt, runRace, STAR_LABEL } from '@/lib/game';
import type { RaceOutcome } from '@/lib/game';
import { useGame } from '@/components/game-context';

export function DispatcherChallenge({ lines, onLambdaChange }: { lines: BusLine[]; onLambdaChange: (id: number, value: number) => void }) {
  const { dispatch, finishDispatch } = useGame();
  const [missionIndex, setMissionIndex] = useState(0);
  const mission = DISPATCH_MISSIONS[missionIndex];
  const [draft, setDraft] = useState<number[]>(() => DISPATCH_MISSIONS[0].start.slice());
  const [race, setRace] = useState<RaceOutcome | null>(null);

  const used = draft.reduce((sum, value) => sum + value, 0);
  const remaining = mission.budget - used;
  const value = useMemo(() => expectedCollectionTime(draft), [draft]);
  const best = useMemo(() => bestAllocation(mission.locked, mission.budget), [mission]);
  const rating = rateAttempt(value, best.value);
  const share = probabilities(draft);

  useEffect(() => {
    if (mission.mode === 'stars' && rating.stars >= 2) finishDispatch(mission.id);
  }, [mission.id, mission.mode, rating.stars, finishDispatch]);

  const selectMission = (index: number) => {
    setMissionIndex(index);
    setDraft(DISPATCH_MISSIONS[index].start.slice());
    setRace(null);
  };

  /**
   * 加：先吃预算里剩下的空位，不够再向「班次最多」的可调线路借；减：直接生效。
   * 任何一步都不会让总班次超过预算。
   */
  const changeWeight = (index: number, next: number) => {
    const freeIndexes = mission.locked.reduce<number[]>((acc, item, itemIndex) => { if (item === null) acc.push(itemIndex); return acc; }, []);
    if (!freeIndexes.includes(index)) return;
    setDraft((current) => {
      const target = Math.min(60, Math.max(1, Math.round(next)));
      const copy = current.slice();
      let delta = target - copy[index];
      if (delta <= 0) { copy[index] = target; return copy; }
      const total = current.reduce((sum, item) => sum + item, 0);
      const slack = Math.max(0, mission.budget - total);
      const fromSlack = Math.min(delta, slack);
      copy[index] += fromSlack;
      delta -= fromSlack;
      if (delta > 0) {
        const donors = freeIndexes
          .filter((itemIndex) => itemIndex !== index)
          .map((itemIndex) => ({ itemIndex, value: copy[itemIndex] }))
          .sort((a, b) => b.value - a.value);
        for (const donor of donors) {
          if (delta <= 0) break;
          const take = Math.min(delta, donor.value - 1);
          if (take <= 0) continue;
          copy[donor.itemIndex] -= take;
          delta -= take;
        }
        copy[index] -= delta;
      }
      return copy;
    });
    setRace(null);
  };

  const balance = () => {
    const lockedSum = mission.locked.reduce<number>((sum, item) => sum + (item === null ? 0 : item), 0);
    const freeIndexes = mission.locked.reduce<number[]>((acc, item, index) => { if (item === null) acc.push(index); return acc; }, []);
    if (freeIndexes.length === 0) return;
    const pool = Math.max(freeIndexes.length, Math.round(mission.budget - lockedSum));
    const per = Math.floor(pool / freeIndexes.length);
    const rest = pool - per * freeIndexes.length;
    const next = mission.locked.map((item) => (item === null ? per : item));
    freeIndexes.forEach((itemIndex, order) => { next[itemIndex] = per + (order < rest ? 1 : 0); });
    setDraft(next);
    setRace(null);
  };

  const syncToLab = () => {
    const total = draft.reduce((sum, item) => sum + item, 0);
    draft.forEach((item, index) => {
      onLambdaChange(index, Math.max(0.01, Math.round((item / total) * 100) / 100));
    });
  };

  const startRace = () => {
    const outcome = runRace(draft, 200);
    setRace(outcome);
    if (outcome.mineMean <= outcome.evenMean) finishDispatch(mission.id);
  };

  return <div className="dispatch-panel">
    <div className="dispatch-head">
      <div><span className="dispatch-kicker"><Crown size={15} />调度员挑战</span><h3>同一座站台，你来排班</h3><p>每天的总班次是有限的。同样的 100 班，怎么分给六条线，决定了全城人要等多久才能集齐线路章。</p></div>
      <div className="dispatch-tabs">{DISPATCH_MISSIONS.map((item, index) => <button key={item.id} type="button" className={`dispatch-tab ${index === missionIndex ? 'active' : ''}`} onClick={() => selectMission(index)}>{dispatch[item.id] ? <Check size={13} /> : <span>{index + 1}</span>}{item.title.split(' · ')[1]}</button>)}</div>
    </div>

    <p className="dispatch-brief">{mission.brief}</p>

    <div className="dispatch-body">
      <div className="dispatch-rows">
        <div className="dispatch-budget"><span>今日班次</span><i><b style={{ width: `${Math.min(100, (used / mission.budget) * 100)}%` }} /></i><strong>{used} / {mission.budget}</strong><small>{remaining > 0 ? `还剩 ${remaining} 班` : '已全部派出'}</small></div>
        {lines.map((line, index) => {
          const locked = mission.locked[index] !== null;
          return <div className={`dispatch-row ${locked ? 'is-locked' : ''}`} key={line.id}>
            <span className="dispatch-name"><i style={{ backgroundColor: line.color }} />{line.name}{locked && <Lock size={11} />}</span>
            <Slider value={[draft[index]]} onValueChange={([next]) => changeWeight(index, next)} min={1} max={60} step={1} disabled={locked} aria-label={`${line.name}每日班次`} />
            <strong>{draft[index]}</strong>
            <small>{formatNumber(share[index] * 100, 1)}%</small>
          </div>;
        })}
        <div className="dispatch-actions">
          <Button variant="outline" size="sm" onClick={balance}><Wand2 size={14} />把剩余班次均分</Button>
          <Button variant="ghost" size="sm" onClick={syncToLab}>同步到实验台</Button>
        </div>
      </div>

      <div className="dispatch-result">
        {mission.mode === 'stars' ? <>
          <span className="dispatch-label">你这份排班的期望</span>
          <strong className="dispatch-value">{formatNumber(value, 2)} <small>天</small></strong>
          <div className="dispatch-stars">{[0, 1, 2].map((star) => <i key={star} className={star < rating.stars ? 'on' : ''}>★</i>)}<b>{STAR_LABEL[rating.stars]}</b></div>
          {rating.stars >= 2
            ? <p className="dispatch-hint">最优排班是 <strong>{formatNumber(best.value, 2)} 天</strong>——{mission.id === 'rare' ? '那条每天只有 1 班的线，把下限锁死了。' : '把班次尽量分得平均，就是最快的办法。'}</p>
            : <p className="dispatch-hint">还差一点。试着让各条线的班次更接近一些，再观察期望怎么变。</p>}
        </> : <>
          <span className="dispatch-label">同种子，各 200 局</span>
          <Button className="lab-primary" onClick={startRace} disabled={race !== null}><Swords size={15} />{race ? '已跑完' : '开始对战'}</Button>
          {race && <div className="race-board">
            <div className="race-row mine"><span>你的排班</span><i><b style={{ width: `${(race.mineMean / Math.max(race.mineMean, race.evenMean)) * 100}%` }} /></i><strong>{formatNumber(race.mineMean, 1)} 天</strong></div>
            <div className="race-row even"><span>均匀排班</span><i><b style={{ width: `${(race.evenMean / Math.max(race.mineMean, race.evenMean)) * 100}%` }} /></i><strong>{formatNumber(race.evenMean, 1)} 天</strong></div>
            <p className="race-verdict">{race.mineMean < race.evenMean ? '你赢了：更均匀的分配通常更快——这次你自己排的班也一样。' : race.mineMean > race.evenMean ? '均匀排班更快。偏心的地方，就是多出来的那几天。' : '打平了。'}</p>
          </div>}
          {race && race.mineMean < race.evenMean && <p className="dispatch-hint">把排班真正做到均匀，差距会消失——这就是第一关的答案。</p>}
        </>}
      </div>
    </div>
  </div>;
}
