'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowDown, BarChart3, Gauge, Play, RotateCcw, Square, TrendingUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { RouteRibbon, SectionHeading } from '@/components/probability-visuals';

const DICE_MEAN = 3.5;
const MAX_N = 4000;

function normalPdf(x: number, mu: number, sigma: number): number {
  if (sigma <= 0) return 0;
  const z = (x - mu) / sigma;
  return Math.exp(-0.5 * z * z) / (sigma * Math.sqrt(2 * Math.PI));
}

function mean(values: number[]): number {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
}

function stdDev(values: number[]): number {
  if (values.length < 2) return 0;
  const m = mean(values);
  return Math.sqrt(values.reduce((sum, value) => sum + (value - m) * (value - m), 0) / values.length);
}

function fmt(value: number, digits = 2): string {
  return value.toFixed(digits);
}

function LawOfLargeNumbers() {
  const [points, setPoints] = useState<{ x: number; y: number }[]>([]);
  const [running, setRunning] = useState(false);
  const [speed, setSpeed] = useState(10);
  const statsRef = useRef({ total: 0, n: 0 });

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      const { total, n } = statsRef.current;
      if (n >= MAX_N) {
        setRunning(false);
        return;
      }
      let nextTotal = total;
      let nextN = n;
      for (let i = 0; i < speed; i += 1) {
        nextTotal += 1 + Math.floor(Math.random() * 6);
        nextN += 1;
      }
      statsRef.current = { total: nextTotal, n: nextN };
      setPoints((prev) => [...prev, { x: nextN, y: nextTotal / nextN }]);
    }, 40);
    return () => window.clearInterval(id);
  }, [running, speed]);

  const reset = () => {
    setRunning(false);
    statsRef.current = { total: 0, n: 0 };
    setPoints([]);
  };

  const latest = points[points.length - 1];
  const n = latest ? latest.x : 0;
  const W = 720;
  const H = 220;
  const L = 44;
  const R = 16;
  const T = 16;
  const B = 28;
  const yMin = 2.2;
  const yMax = 4.8;
  const maxX = Math.max(n, 400);
  const xOf = (x: number) => L + (x / maxX) * (W - L - R);
  const yOf = (y: number) => T + (1 - (y - yMin) / (yMax - yMin)) * (H - T - B);
  const targetY = yOf(DICE_MEAN);
  const poly = points.map((point) => `${xOf(point.x).toFixed(1)},${yOf(point.y).toFixed(1)}`).join(' ');

  return (
    <article className="extra-card extra-lln">
      <div className="extra-card-head">
        <span className="extra-icon"><TrendingUp size={20} /></span>
        <div><small>实验 A · 大数定律</small><h3>掷骰子，均值如何一点点靠近 3.5？</h3></div>
      </div>
      <p className="extra-lead">每步掷一枚公平骰子并累加均值。次数越多，均值越贴近期望 3.5——单次的剧烈波动，被平均逐渐抹平。</p>
      <div className="extra-controls">
        <div className="extra-control-label"><span>每步掷</span><strong>{speed}</strong><span>次</span></div>
        <Slider value={[speed]} onValueChange={([value]) => setSpeed(value)} min={1} max={50} step={1} disabled={running} />
        <div className="extra-buttons">
          <Button className="lab-primary" onClick={() => setRunning(true)} disabled={running}><Play size={15} />开始</Button>
          <Button variant="outline" onClick={() => setRunning(false)} disabled={!running}><Square size={13} />暂停</Button>
          <Button variant="outline" onClick={reset}><RotateCcw size={13} />重置</Button>
        </div>
      </div>
      <svg className="lln-chart" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label="样本均值随次数收敛到 3.5 的折线图">
        <line x1={L} y1={targetY} x2={W - R} y2={targetY} className="lln-target" />
        <line x1={L} y1={H - B} x2={W - R} y2={H - B} className="lln-axis" />
        <line x1={L} y1={T} x2={L} y2={H - B} className="lln-axis" />
        {poly && <polyline points={poly} className="lln-line" />}
        {latest && <circle cx={xOf(latest.x)} cy={yOf(latest.y)} r={4} className="lln-dot" />}
      </svg>
      <div className="extra-stat">已掷 <strong>{n}</strong> 次 · 当前均值 <strong>{latest ? latest.y.toFixed(3) : '—'}</strong> · 虚线为期望 3.500</div>
    </article>
  );
}

function CentralLimitTheorem() {
  const [n, setN] = useState(1);
  const [hist, setHist] = useState<number[]>([]);
  const [theory, setTheory] = useState<number[]>([]);
  const [range, setRange] = useState({ lo: 0, hi: 10 });
  const [result, setResult] = useState('');
  const lambda = 1;
  const [grown, setGrown] = useState(false);
  const [sampleCount, setSampleCount] = useState(3000);
  useEffect(() => {
    setGrown(false);
    const id = window.requestAnimationFrame(() => setGrown(true));
    return () => window.cancelAnimationFrame(id);
  }, [hist]);

  const reset = () => { setHist([]); setTheory([]); setResult(''); };

  const run = () => {
    const samples = sampleCount;
    const values: number[] = [];
    for (let s = 0; s < samples; s += 1) {
      let sum = 0;
      for (let i = 0; i < n; i += 1) sum += -Math.log(1 - Math.random()) / lambda;
      values.push(sum);
    }
    const mu = n / lambda;
    const sd = Math.sqrt(n) / lambda;
    const binCount = 28;
    const lo = Math.max(0, mu - 4 * sd);
    const hi = mu + 4 * sd;
    const binSize = (hi - lo) / binCount;
    const counts = new Array<number>(binCount).fill(0);
    values.forEach((value) => {
      const idx = Math.min(binCount - 1, Math.max(0, Math.floor((value - lo) / binSize)));
      counts[idx] += 1;
    });
    const theoryCounts = counts.map((_, i) => {
      const mid = lo + (i + 0.5) * binSize;
      return normalPdf(mid, mu, sd) * binSize * samples;
    });
    setHist(counts);
    setTheory(theoryCounts);
    setRange({ lo, hi });
    setResult(`N=${n}：${samples} 次样本和的均值 ${fmt(mean(values))}，标准差 ${fmt(stdDev(values))}；理论 μ=${fmt(mu)}，σ=${fmt(sd)}。`);
  };

  const maxY = Math.max(...hist, ...theory, 1);
  const curvePoints = theory.map((count, i) => `${((i + 0.5) * (720 / theory.length)).toFixed(1)},${(190 - (count / maxY) * 170).toFixed(1)}`).join(' ');

  return (
    <article className="extra-card extra-clt">
      <div className="extra-card-head">
        <span className="extra-icon"><BarChart3 size={20} /></span>
        <div><small>实验 B · 中心极限定理</small><h3>把 N 次等待相加，钟形从何而来？</h3></div>
      </div>
      <p className="extra-lead">每次等待都服从指数分布（陡峭右偏）。把 N 个独立等待相加，N 越大，和的分布越像对称的正态钟形。</p>
      <div className="extra-controls">
        <div className="extra-control-label"><span>相加个数 N =</span><strong>{n}</strong></div>
        <Slider value={[n]} onValueChange={([value]) => setN(value)} min={1} max={30} step={1} />
        <div className="extra-control-label"><span>抽样次数</span><strong>{sampleCount}</strong></div>
        <Slider value={[sampleCount]} onValueChange={([value]) => setSampleCount(value)} min={500} max={10000} step={500} />
        <div className="extra-buttons">
          <Button className="lab-primary" onClick={run}><Play size={15} />抽样 {sampleCount} 次</Button>
          {hist.length > 0 && <Button variant="outline" onClick={reset}><RotateCcw size={13} />重置</Button>}
        </div>
      </div>
      {hist.length > 0 ? (
        <div className="clt-chart">
          <div className="clt-bars">{hist.map((count, i) => <div key={i} className="clt-bin"><i style={{ height: grown ? `${(count / maxY) * 100}%` : '0%' }} /></div>)}</div>
          <svg className="clt-curve" viewBox="0 0 720 190" preserveAspectRatio="none" aria-hidden="true"><polyline points={curvePoints} /></svg>
          <div className="clt-legend"><span><i className="legend-bar" />样本直方图</span><span><i className="legend-curve" />理论正态</span></div>
          <div className="clt-xaxis"><span>{fmt(range.lo)}</span><span>μ = {fmt(n / lambda)}</span><span>{fmt(range.hi)}</span></div>
        </div>
      ) : (
        <div className="clt-empty">拖动 N，点击「抽样 {sampleCount} 次」。N=1 时是陡峭右偏，N 越大越接近钟形。</div>
      )}
      {result && <p className="extra-result" aria-live="polite">{result}</p>}
    </article>
  );
}

function BayesUpdate() {
  const [prior, setPrior] = useState(0.05);
  const [sensitivity, setSensitivity] = useState(0.9);
  const [falseAlarm, setFalseAlarm] = useState(0.2);
  const denom = sensitivity * prior + falseAlarm * (1 - prior);
  const posterior = denom > 0 ? (sensitivity * prior) / denom : 0;
  const resetBayes = () => { setPrior(0.05); setSensitivity(0.9); setFalseAlarm(0.2); };

  return (
    <article className="extra-card extra-bayes">
      <div className="extra-card-head">
        <span className="extra-icon"><Gauge size={20} /></span>
        <div><small>实验 C · 贝叶斯更新</small><h3>看到“疑似蜜桃车”，先验被更新成多少？</h3></div>
      </div>
      <p className="extra-lead">蜜桃线很稀有。你的眼睛会看错：真蜜桃车被认出的概率（灵敏度）与其它车被误认的概率（误报率）都可调。</p>
      <div className="bayes-sliders">
        <div className="bayes-slider-row"><span>先验 P(蜜桃线)</span><strong>{fmt(prior * 100, 1)}%</strong><Slider value={[prior * 100]} onValueChange={([value]) => setPrior(value / 100)} min={1} max={50} step={1} /></div>
        <div className="bayes-slider-row"><span>灵敏度 P(认出 | 蜜桃)</span><strong>{fmt(sensitivity * 100, 1)}%</strong><Slider value={[sensitivity * 100]} onValueChange={([value]) => setSensitivity(value / 100)} min={50} max={100} step={1} /></div>
        <div className="bayes-slider-row"><span>误报率 P(误认 | 非蜜桃)</span><strong>{fmt(falseAlarm * 100, 1)}%</strong><Slider value={[falseAlarm * 100]} onValueChange={([value]) => setFalseAlarm(value / 100)} min={1} max={50} step={1} /></div>
      </div>
      <div className="extra-buttons" style={{ marginTop: 4 }}>
        <Button variant="outline" onClick={resetBayes}><RotateCcw size={13} />恢复默认</Button>
      </div>
      <div className="bayes-bars">
        <div className="bayes-bar prior"><span>先验</span><div className="bayes-track"><i style={{ width: `${prior * 100}%` }} /></div><strong>{fmt(prior * 100, 1)}%</strong></div>
        <div className="bayes-bar posterior"><span>看到疑似车后的后验</span><div className="bayes-track"><i style={{ width: `${posterior * 100}%` }} /></div><strong>{fmt(posterior * 100, 1)}%</strong></div>
      </div>
      <p className="extra-result">后验 = {fmt(posterior * 100, 1)}%。灵敏度再高，只要先验很低，后验也可能远低于直觉——这正是基础率谬误。</p>
    </article>
  );
}

export function ExtendedLab() {
  return (
    <section className="extra-lab-section section-space" id="extra">
      <RouteRibbon />
      <div className="page-shell">
        <SectionHeading number="05" eyebrow="延伸实验" title={<>再来三个，<br />亲手摸到规律。</>} description="大数定律、中心极限定理与贝叶斯更新——概率论里最值得亲手玩的三件事。所有计算都在浏览器本地完成。" />
        <div className="extra-lab-grid">
          <LawOfLargeNumbers />
          <CentralLimitTheorem />
          <BayesUpdate />
        </div>
        <a className="extra-next" href="#closing">三个实验玩够了，回到最后一句：结构有边界。<ArrowDown size={18} /></a>
      </div>
    </section>
  );
}
