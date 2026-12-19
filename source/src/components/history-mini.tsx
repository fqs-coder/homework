'use client';

import { useState } from 'react';
import type { ReactNode } from 'react';
import { Eye, Play, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { MiniBarChart } from '@/components/probability-visuals';
import { expectedCollectionTime, expectedUniformTime, formatNumber, histogram, LINE_META, mean, simulateBatch, simulateCollection } from '@/lib/probability';

const POISSON_THEORY = (() => {
  const e2 = Math.exp(-2);
  return [e2, 2 * e2, 2 * e2, (4 / 3) * e2, (2 / 3) * e2, 1 - e2 * (1 + 2 + 2 + 4 / 3 + 2 / 3)];
})();

const STAMP_LABELS = ['海', '杏', '青', '晴', '葡', '蜜'];
const STAMP_ROTATE = [-5, -3, 4, -2, 3, 5];

type MiniShellProps = {
  title: string;
  desc: string;
  primary: ReactNode;
  right: ReactNode;
  below?: ReactNode;
  bars?: ReactNode;
  result?: ReactNode;
  reset?: ReactNode;
};

function MiniShell({ title, desc, primary, right, below, bars, result, reset }: MiniShellProps) {
  return (
    <article className="history-mini">
      <span className="mini-ticket-line" aria-hidden="true" />
      <div className="mini-main">
        <div className="mini-left">
          <span className="mini-kicker">小实验</span>
          <div className="mini-copy"><strong>{title}</strong><span>{desc}</span></div>
          <div className="mini-actions">{primary}{reset}</div>
        </div>
        <div className="mini-right">{right}</div>
      </div>
      {below}
      <div className="mini-chart-slot">{bars}</div>
      {result}
    </article>
  );
}

export function HistoryMini({ id }: { id: string }) {
  const [result, setResult] = useState<string>('');
  const [bars, setBars] = useState<number[]>([]);
  const [barLabels, setBarLabels] = useState<string[]>([]);
  const [path, setPath] = useState<{ x: number; y: number }[]>([{ x: 120, y: 55 }]);
  const [rare, setRare] = useState(0.05);
  const [observed, setObserved] = useState<number[]>([]);
  const [runKey, setRunKey] = useState(0);
  const uniform = [1, 1, 1, 1, 1, 1];
  const unequal = [0.2, 0.2, 0.2, 0.2, 0.2, rare];

  const reset = () => { setResult(''); setBars([]); setBarLabels([]); setPath([{ x: 120, y: 55 }]); setObserved([]); };
  const resetButton = (show: boolean) => show ? <Button size="sm" variant="ghost" className="mini-reset" onClick={reset}><RotateCcw size={13} />重置</Button> : null;

  if (id === 'demoivre') {
    const stampsOn = bars.length > 0;
    return <MiniShell
      title="均匀集章，平均需要几次？"
      desc="每次独立、六种等概率，重复也算一次。"
      primary={<Button size="sm" variant="outline" className="mini-btn" onClick={() => { const values = simulateBatch(uniform, 200); const max = Math.ceil(Math.max(...values) / 10) * 10; setBars(histogram(values, 12, 0, max)); setBarLabels(Array.from({ length: 12 }, (_, i) => `${Math.round((i * max) / 12)}`)); setResult(`200 次实测均值 ${formatNumber(mean(values))}，理论 ${formatNumber(expectedUniformTime(6))}。直方图右偏长尾。`); setRunKey((value) => value + 1); }}><Play size={14} />跑 200 次</Button>}
      reset={resetButton(Boolean(result))}
      right={<div className="mini-demoivre" key={runKey}>{LINE_META.map((meta, index) => <span key={meta.name} className={`mini-ticket-stamp ${stampsOn ? 'is-on' : ''}`} style={{ '--stamp-color': meta.color, '--stamp-soft': meta.soft, '--stamp-rotate': `${STAMP_ROTATE[index]}deg`, '--i': index } as React.CSSProperties}><i>{STAMP_LABELS[index]}</i></span>)}</div>}
      bars={bars.length > 0 ? <MiniBarChart values={bars} labels={barLabels} color="#ef7d88" /> : null}
      result={result ? <p className="mini-result">{result}</p> : null}
    />;
  }

  if (id === 'poisson') {
    return <MiniShell
      title="平均每天 2 起，每天会有几起？"
      desc="独立稀有事件计数，近似服从 Poisson(2)。"
      primary={<Button size="sm" variant="outline" className="mini-btn" onClick={() => { const counts = [0, 0, 0, 0, 0, 0]; for (let run = 0; run < 300; run += 1) { let product = Math.random(); let count = 0; while (product > Math.exp(-2) && count < 20) { count += 1; product *= Math.random(); } counts[Math.min(count, 5)] += 1; } setBars(counts); setBarLabels(['0', '1', '2', '3', '4', '5+']); setResult('300 个模拟日：柱形会自然形成右偏分布。'); }}><Play size={14} />模拟 300 天</Button>}
      reset={resetButton(Boolean(result))}
      right={<div className="mini-poisson">
        <div className="mini-poisson-formula">P(X=k)=e⁻²·2ᵏ/k!</div>
        <div className="mini-poisson-cells">{POISSON_THEORY.map((probability, index) => {
          const measured = bars.length > 0 ? bars[index] : undefined;
          const measuredHeight = measured === undefined ? 0 : Math.min(100, ((measured / 300) / 0.3) * 100);
          return <div className="mini-poisson-cell" key={index}>
            <div className="mini-poisson-bars">
              <i className="mini-poisson-skeleton" style={{ height: `${Math.min(100, (probability / 0.3) * 100)}%` }} />
              {measured !== undefined && <i className="mini-poisson-measured" style={{ height: `${Math.max(2, measuredHeight)}%` }} />}
            </div>
            <small>{index === 5 ? '5+' : String(index)}</small>
          </div>;
        })}</div>
      </div>}
      bars={bars.length > 0 ? <MiniBarChart values={bars} labels={barLabels} color="#6699c8" /> : null}
      result={result ? <p className="mini-result">{result}</p> : null}
    />;
  }

  if (id === 'brown') {
    return <MiniShell
      title="让花粉再走 40 步"
      desc="每一步方向随机，轨迹本身不可提前给出。"
      primary={<Button size="sm" variant="outline" className="mini-btn" onClick={() => { const next = [{ x: 120, y: 55 }]; for (let step = 0; step < 40; step += 1) { const previous = next[next.length - 1]; next.push({ x: Math.max(5, Math.min(235, previous.x + (Math.random() - 0.5) * 22)), y: Math.max(5, Math.min(105, previous.y + (Math.random() - 0.5) * 22)) }); } setPath(next); }}><RotateCcw size={14} />重新游走</Button>}
      reset={<Button size="sm" variant="ghost" className="mini-reset" onClick={() => setPath([{ x: 120, y: 55 }])}><RotateCcw size={13} />重置</Button>}
      right={<div className="mini-brown-canvas">
        <svg className="particle-walk mini-brown-svg" viewBox="0 0 240 110" role="img" aria-label="布朗运动随机轨迹">
          {[30, 60, 90, 120, 150, 180, 210].map((x) => <line key={`gx-${x}`} x1={x} y1="0" x2={x} y2="110" stroke="#d9d2c2" strokeDasharray="2 4" strokeWidth="1" />)}
          {[22, 44, 66, 88].map((y) => <line key={`gy-${y}`} x1="0" y1={y} x2="240" y2={y} stroke="#d9d2c2" strokeDasharray="2 4" strokeWidth="1" />)}
          <polyline points={path.map((point) => `${point.x},${point.y}`).join(' ')} fill="none" stroke="#e9a23b" strokeWidth="2.5" />
          {path.slice(-1).map((point, index) => <circle key={index} cx={point.x} cy={point.y} r="6" fill="#ef7d88" stroke="#fff" strokeWidth="2" />)}
          <g className="mini-station-mark"><circle cx="120" cy="55" r="9" fill="#fffaf1" stroke="#24332f" strokeWidth="1.5" /><text x="120" y="59" textAnchor="middle" fontSize="10" fill="#24332f">站</text></g>
        </svg>
      </div>}
    />;
  }

  if (id === 'einstein') {
    return <MiniShell
      title="观测越多，估计越稳定"
      desc="用样本均方位移估计扩散尺度，观察抽样波动。"
      primary={<Button size="sm" variant="outline" className="mini-btn" onClick={() => { const samples = Array.from({ length: 100 }, () => { const u = Math.max(Math.random(), 1e-9); const z = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random()); return z * z; }); setObserved(samples); setBars(histogram(samples, 10, 0, 4)); setBarLabels(['0', '0.4', '0.8', '1.2', '1.6', '2', '2.4', '2.8', '3.2', '3.6']); }}><Eye size={14} />采集 100 个粒子</Button>}
      reset={resetButton(observed.length > 0)}
      right={<div className="mini-einstein">
        <div className="mini-compare-stub"><span>理论尺度</span><strong>1.00</strong></div>
        <div className="mini-compare-stub"><span>观测估计</span><strong>{observed.length ? formatNumber(mean(observed), 2) : '—'}</strong></div>
      </div>}
      bars={observed.length > 0 ? <MiniBarChart values={bars} labels={barLabels} color="#63a88f" /> : null}
      result={<p className="mini-result">再点几次，估计会变化，但通常围绕理论值波动。</p>}
    />;
  }

  if (id === 'feller') {
    return <MiniShell
      title="随机把一个点丢进时间轴"
      desc="4 个短间隔各 4 分钟，1 个长间隔 20 分钟。"
      primary={<Button size="sm" variant="outline" className="mini-btn" onClick={() => { let long = 0; for (let run = 0; run < 1000; run += 1) if (Math.random() * 36 > 16) long += 1; setBars([1000 - long, long]); setBarLabels(['落在短间隔', '落在长间隔']); setResult(`落入长间隔 ${formatNumber(long / 10)}%；按长度计算的理论值为 55.6%。`); setRunKey((value) => value + 1); }}><Play size={14} />随机落点 1000 次</Button>}
      reset={resetButton(Boolean(result))}
      right={<div className="mini-feller" key={runKey}><div className={`inspection-track ${bars.length > 0 ? 'is-landed' : ''}`}><i>4</i><i>4</i><i>4</i><i>4</i><i className="long">20</i></div></div>}
      bars={bars.length > 0 ? <MiniBarChart values={bars} labels={barLabels} color="#9277b8" /> : null}
      result={result ? <p className="mini-result">{result}</p> : null}
    />;
  }

  return <MiniShell
    title="把最后一种奖券变稀有"
    desc="其余五种各为 0.2，最后一种概率可调，再统一归一化。"
    primary={<Button size="sm" variant="outline" className="mini-btn" onClick={() => { const values = Array.from({ length: 100 }, () => simulateCollection(unequal).days); const max = Math.ceil(Math.max(...values) / 10) * 10; setBars(histogram(values, 10, 0, max)); setBarLabels(Array.from({ length: 10 }, (_, i) => `${Math.round((i * max) / 10)}`)); setResult(`100 次实测均值 ${formatNumber(mean(values))}，稀有券越少见，尾部等待越长。`); setRunKey((value) => value + 1); }}><Play size={14} />实测 100 次</Button>}
    reset={resetButton(Boolean(result))}
    right={<div className="mini-schelling">
      <div className="mini-schelling-theory"><span>理论 E[T]</span><strong>{formatNumber(expectedCollectionTime(unequal))} <small>次</small></strong></div>
      <div className="mini-schelling-stubs">{LINE_META.map((meta, index) => <span key={meta.name} className={`mini-ticket-stub ${index === 5 ? 'is-rare' : ''}`}><i style={{ backgroundColor: meta.color }} /></span>)}</div>
    </div>}
    below={<div className="mini-slider-row"><label className="control-label"><span>稀有奖券权重</span><strong>{rare.toFixed(3)}</strong></label><Slider value={[rare * 1000]} onValueChange={([value]) => setRare(value / 1000)} min={5} max={200} step={5} /></div>}
    bars={bars.length > 0 ? <MiniBarChart values={bars} labels={barLabels} color="#ee9b73" /> : null}
    result={result ? <p className="mini-result">{result}</p> : null}
  />;
}
