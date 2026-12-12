'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, BarChart3, BusFront, Check, FlaskConical, Focus, History, Lock, Play, RotateCcw, Sigma, Square, Unlock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import type { BusLine } from '@/lib/probability';
import { expectedCollectionTime, expectedUniformTime, formatNumber, mean, probabilities, simulateBatch, weightedPick } from '@/lib/probability';
import { Confetti, RouteRibbon, SectionHeading } from '@/components/probability-visuals';
import { DistributionChart } from '@/components/distribution-chart';
import { DispatcherChallenge } from '@/components/dispatcher-challenge';

export function LabSection({ lines, collected, onLambdaChange, onArrival, onReset }: { lines: BusLine[]; collected: Set<number>; onLambdaChange: (id: number, value: number) => void; onArrival: (id: number) => void; onReset: () => void }) {
  const lambdas = useMemo(() => lines.map((line) => line.lambda), [lines]);
  const p = probabilities(lambdas);
  const total = lambdas.reduce((sum, value) => sum + value, 0);
  const expectation = expectedCollectionTime(lambdas);
  const [singleRunning, setSingleRunning] = useState(false);
  const [singleDay, setSingleDay] = useState(0);
  const [singleResult, setSingleResult] = useState<number | null>(null);
  const [batchRunning, setBatchRunning] = useState(false);
  const [batchProgress, setBatchProgress] = useState(0);
  const [batchDays, setBatchDays] = useState<number[]>([]);
  const [batchMean, setBatchMean] = useState(0);
  const [batchSize, setBatchSize] = useState(1000);
  const [compare, setCompare] = useState(true);
  const [lockedLine, setLockedLine] = useState<number | null>(null);
  const [lockedSnapshot, setLockedSnapshot] = useState<number | null>(null);
  const [focused, setFocused] = useState<number | null>(null);
  const singleToken = useRef(0);
  const batchToken = useRef(0);
  useEffect(() => () => { singleToken.current += 1; batchToken.current += 1; }, []);

  const startSingle = () => {
    const token = ++singleToken.current;
    const sequence: number[] = [];
    const seen = new Set<number>();
    while (seen.size < lines.length && sequence.length < 100000) { const id = weightedPick(lambdas); sequence.push(id); seen.add(id); }
    onReset(); setSingleResult(null); setSingleDay(0); setSingleRunning(true);
    const chunkSize = Math.max(1, Math.ceil(sequence.length / 180));
    let index = 0;
    const step = () => {
      if (token !== singleToken.current) return;
      const fresh = new Set<number>();
      for (let count = 0; count < chunkSize && index < sequence.length; count += 1) { const id = sequence[index]; if (!fresh.has(id)) { fresh.add(id); onArrival(id); } index += 1; }
      setSingleDay(index);
      if (index < sequence.length) window.setTimeout(step, 45);
      else { setSingleRunning(false); setSingleResult(sequence.length); }
    };
    window.setTimeout(step, 180);
  };

  const startBatch = () => {
    const token = ++batchToken.current;
    const all: number[] = [];
    setBatchRunning(true); setBatchDays([]); setBatchProgress(0); setBatchMean(0);
    const chunkSize = Math.max(1, Math.ceil(batchSize / 50));
    const chunk = () => {
      if (token !== batchToken.current) { setBatchRunning(false); return; }
      all.push(...simulateBatch(lambdas, chunkSize));
      setBatchProgress(Math.min(100, (all.length / batchSize) * 100)); setBatchMean(mean(all));
      if (all.length < batchSize) window.setTimeout(chunk, 0);
      else { setBatchDays(all); setBatchRunning(false); }
    };
    window.setTimeout(chunk, 60);
  };
  const rareIndex = focused ?? lambdas.indexOf(Math.min(...lambdas));
  const rareLine = lines[rareIndex];
  const toggleLock = (id: number) => {
    if (lockedLine === id) { setLockedLine(null); setLockedSnapshot(null); }
    else { setLockedLine(id); setLockedSnapshot(expectation); }
  };

  return <section className="lab-section section-space" id="lab"><RouteRibbon /><div className="page-shell"><SectionHeading number="04" eyebrow="公交线路集章实验" title={<>现在，换你来<br />调度这座概率站台。</>} description="调整 λ，做一次实验，再跑一千次。公式、图鉴和结果全部来自同一份参数。" />
    <div className="lab-console"><div className="console-topbar"><div><span className="console-dot" /><strong>PROBABILITY CONTROL</strong><small>六线调度台</small></div><div><i />所有计算在本地实时运行</div></div><div className="console-grid">
      <aside className="control-panel"><div className="panel-title"><span><Sigma size={17} />线路参数</span><small>λ / 时间单位</small></div>{lines.map((line) => <div className={`lab-line-control ${focused === line.id ? 'focused' : ''}`} key={line.id} onMouseEnter={() => setFocused(line.id)} onFocus={() => setFocused(line.id)}><div className="lab-line-head"><button className="line-focus" onClick={() => setFocused(line.id)}><i style={{ backgroundColor: line.color }} /><span>{line.name}</span><Focus size={13} /></button><strong>{line.lambda.toFixed(2)}</strong><button className="lock-button" onClick={() => toggleLock(line.id)} aria-label={lockedLine === line.id ? `解锁${line.name}` : `锁定${line.name}`}>{lockedLine === line.id ? <Lock size={14} /> : <Unlock size={14} />}</button></div><Slider value={[line.lambda * 100]} onValueChange={([value]) => onLambdaChange(line.id, value / 100)} min={1} max={60} step={1} disabled={lockedLine === line.id || singleRunning || batchRunning} /><div className="relative-frequency"><span>相对到站概率</span><b>{formatNumber(p[line.id] * 100, 2)}%</b></div></div>)}<div className="total-frequency"><span>总到达频率 Σλ</span><strong>{total.toFixed(2)}</strong></div><div className="theory-live"><span>理论 E[T]</span><strong>{formatNumber(expectation, 2)} <small>天</small></strong>{lockedSnapshot !== null && <p>锁定时 {formatNumber(lockedSnapshot, 2)} 天 · 当前差值 {formatNumber(expectation - lockedSnapshot, 2)}</p>}</div><div className="uniform-compare"><label><span>同总频率均匀对照</span><Switch checked={compare} onCheckedChange={setCompare} /></label>{compare && <div><span>当前不等<strong>{formatNumber(expectation)} 天</strong></span><span>六线均匀<strong>{formatNumber(expectedUniformTime(6))} 天</strong></span></div>}</div></aside>
      <div className="experiment-panel"><div className="lab-stamp-book"><div className="panel-title"><span><BusFront size={17} />共享线路图鉴</span><small>{collected.size} / 6</small></div><div className="lab-stamps">{lines.map((line) => <button key={line.id} className={collected.has(line.id) ? 'collected' : ''} style={{ '--line-color': line.color } as React.CSSProperties} onClick={() => setFocused(line.id)}><i>{collected.has(line.id) ? <Check size={18} /> : line.id + 1}</i><span>{line.name}</span></button>)}</div><Confetti show={collected.size === 6 && singleResult !== null} /></div>
        <div className="single-experiment"><div><span className="experiment-label">单次模拟</span><h3>一天一班，直到六线集齐</h3><p>{singleRunning ? `第 ${singleDay} 天：正在按当前频率抽线…` : singleResult !== null ? `本次 ${singleResult} 天，理论均值 ${formatNumber(expectation)} 天。单次高于或低于理论都很正常。` : '运行一次，看一条随机历史怎样逐天写成。'}</p></div><div className="experiment-buttons"><Button className="lab-primary" onClick={startSingle} disabled={singleRunning || batchRunning}><Play size={16} />{singleRunning ? '模拟进行中' : '开始单次模拟'}</Button>{singleRunning && <Button variant="outline" onClick={() => { singleToken.current += 1; setSingleRunning(false); }}><Square size={14} />停止</Button>}</div>{singleRunning && <Progress value={Math.min(95, singleDay / Math.max(expectation * 1.5, 1) * 100)} />}</div>
        <div className="batch-experiment"><div className="batch-heading"><div><span className="experiment-label">批量模拟</span><h3>首达时间分布</h3></div><div className="experiment-buttons"><Button className="lab-secondary" onClick={startBatch} disabled={batchRunning || singleRunning}><BarChart3 size={16} />{batchRunning ? `已完成 ${Math.round(batchProgress / 100 * batchSize)} / ${batchSize}` : `运行 ${batchSize} 次`}</Button>{batchRunning && <Button variant="outline" onClick={() => { batchToken.current += 1; setBatchRunning(false); }}><Square size={14} />取消</Button>}</div></div><div className="batch-size-row"><span>模拟次数</span><Slider value={[batchSize]} onValueChange={([value]) => setBatchSize(value)} min={100} max={5000} step={100} disabled={batchRunning || singleRunning} /><strong>{batchSize} 次</strong></div>{(batchRunning || batchDays.length > 0) && <Progress value={batchDays.length ? 100 : batchProgress} />}<DistributionChart days={batchDays} lambdas={lambdas} />{batchDays.length > 0 && <div className="batch-conclusion"><FlaskConical size={20} /><p>{batchDays.length} 次均值为 <strong>{formatNumber(batchMean, 2)} 天</strong>，理论为 <strong>{formatNumber(expectation, 2)} 天</strong>。样本均值会波动，重复运行可观察它围绕理论值起伏。</p></div>}</div>
      </div></div>
      <div className="console-bottom"><div className="rare-prediction"><div className="panel-title"><span><RotateCcw size={17} />稀有线路与无记忆等待</span><small>点击线路可切换</small></div><div className="rare-summary"><span style={{ backgroundColor: rareLine.color }}>{rareLine.id + 1}</span><div><strong>{rareLine.name}</strong><small>λ = {rareLine.lambda.toFixed(2)} · 每日权重 {formatNumber(p[rareIndex] * 100, 2)}%</small></div><b>1 / pᵢ = {formatNumber(1 / p[rareIndex])}</b></div><div className="memoryless-bars"><div><span>第一次来到站台</span><i><b style={{ width: '78%' }} /></i><strong>期望剩余 {formatNumber(1 / p[rareIndex])}</strong></div><div><span>已经等了 20</span><i><b style={{ width: '78%' }} /></i><strong>期望剩余 {formatNumber(1 / p[rareIndex])}</strong></div></div><p>两条等长不是巧合，而是指数等待的无记忆性。</p></div><div className="live-derivation"><div className="panel-title"><span><Sigma size={17} />实时公式</span><small>63 个非空子集</small></div><code>E[T] = Σ<sub>S≠∅</sub> (−1)<sup>|S|+1</sup> / Σ<sub>i∈S</sub>pᵢ</code><strong>= {formatNumber(expectation, 4)} 天</strong><p>修改任意线路频率，包含–排除求和立即重算。</p><a href="#history"><History size={15} />回看棣莫弗与费勒的历史连接点</a></div></div>
    </div><DispatcherChallenge lines={lines} onLambdaChange={onLambdaChange} /><a className="lab-next" href="#extra">实验台玩完了，还有三个经典实验在等你。<ArrowDown size={18} /></a>
  </div></section>;
}
