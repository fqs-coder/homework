'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowRight, BusFront, Check, Dices, Gift, HelpCircle, RotateCcw, Sparkles, Ticket, Timer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import type { BusLine } from '@/lib/probability';
import { formatNumber, weightedPick } from '@/lib/probability';
import { BusIllustration, Confetti, ReplayOpening, RouteRibbon, SectionHeading } from '@/components/probability-visuals';
import { TrapsBlock } from '@/components/trap-block';
import { useGame } from '@/components/game-context';

export function IntroSection({ lines, collected, onArrival, onReset, onReplayOpening }: { lines: BusLine[]; collected: Set<number>; onArrival: (id: number) => void; onReset: () => void; onReplayOpening: () => void }) {
  const [arriving, setArriving] = useState<number | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [lastNew, setLastNew] = useState(false);
  const [interval, setIntervalValue] = useState(12);
  const [waitMode, setWaitMode] = useState<'fixed' | 'poisson'>('fixed');
  const [goldRate, setGoldRate] = useState(0.1);
  const [stampCount, setStampCount] = useState(0);
  const [stampLine, setStampLine] = useState<number | null>(null);
  const [flipped, setFlipped] = useState<number[]>([]);
  const lambdas = useMemo(() => lines.map((line) => line.lambda), [lines]);
  const [heroBet, setHeroBet] = useState<number | null>(null);
  const { placeBet, revealBet, bets } = useGame();
  const [justCompleted, setJustCompleted] = useState(false);
  const prevSize = useRef(collected.size);
  useEffect(() => {
    if (collected.size === 6 && prevSize.current < 6) {
      setJustCompleted(true);
      const timer = window.setTimeout(() => setJustCompleted(false), 3500);
      prevSize.current = collected.size;
      return () => window.clearTimeout(timer);
    }
    prevSize.current = collected.size;
  }, [collected.size]);
  const arrive = useCallback(() => {
    if (arriving !== null) return;
    const id = weightedPick(lambdas);
    if (heroBet !== null) revealBet('hero', heroBet === id);
    setArriving(id);
    setLastNew(!collected.has(id));
    window.setTimeout(() => { onArrival(id); setAttempts((value) => value + 1); setArriving(null); }, 850);
  }, [arriving, collected, lambdas, onArrival, heroBet, revealBet]);
  const visitStamp = () => { const id = weightedPick(lambdas); setStampLine(id); setStampCount((value) => value + 1); };

  return <>
    <section className="hero-section" id="play"><RouteRibbon className="hero-ribbon" /><div className="hero-grid page-shell">
      <div className="hero-copy"><div className="hero-badge"><span>互动科普 Vol. 01</span><i />约 15 分钟</div><h1>你以为在等车，<br />其实在<em>收集世界。</em></h1><p className="hero-lead">六条公交，来的频率各不相同。每天只坐最先到的那班，集齐六枚线路章，需要多少天？</p><div className="hero-actions"><Button className="primary-pill" onClick={arrive}><BusFront size={18} />先坐一班</Button><a className="soft-link" href="#history">先看一个故事<ArrowDown size={16} /></a></div><div className="hero-footnote"><Sparkles size={15} /><span>不用先懂公式。每一次到站，都是一次真实抽样。</span></div><div className="hero-credit"><p><strong>制作团队：</strong>付磬菘 孙佳璇 汪进博 齐俊杰 马泽宇</p><p><strong>指导老师：</strong>李晓花</p></div></div>
      <div className="hero-playground"><div className="ticket-label">今日值班的公交站</div><div className={`hero-station ${arriving !== null ? 'is-arriving' : ''}`}><div className="station-topline"><span>PROBABILITY STOP</span><span>{collected.size} / 6 COLLECTED</span></div><div className="hero-bus-wrap"><BusIllustration color={arriving === null ? '#ef7d88' : lines[arriving].color} /><div className="bus-motion-line" /></div><div className="arrival-ticket" aria-live="polite">{arriving !== null ? <><span style={{ background: lines[arriving].color }}>{String(arriving + 1).padStart(2, '0')}</span><div><small>正在进站</small><strong>{lines[arriving].name}</strong></div></> : <><span className="ticket-bus"><BusFront size={23} /></span><div><small>{attempts === 0 ? '站台有点安静' : lastNew ? '捡到一枚新章' : '今天还是熟面孔'}</small><strong>{attempts === 0 ? '要碰碰运气吗？' : `已经坐了 ${attempts} 次车`}</strong></div></>}</div><Button className="arrival-button" onClick={collected.size === 6 ? onReset : arrive} disabled={arriving !== null}>{arriving !== null ? '公交进站中…' : collected.size === 6 ? '再开一本图鉴' : attempts === 0 ? '让第一班车来' : '再等下一班'}{collected.size === 6 ? <RotateCcw size={17} /> : <ArrowRight size={17} />}</Button></div>
        <div className="stamp-book">{lines.map((line) => <div className={`stamp-item ${collected.has(line.id) ? 'is-collected' : ''}`} key={line.id} style={{ '--line-color': line.color, '--line-soft': line.soft } as React.CSSProperties}><div className="stamp-icon">{collected.has(line.id) ? <Check size={19} /> : <span>{line.id + 1}</span>}</div><span>{line.name}</span></div>)}</div>
        <div className="hero-bet"><div className="bet-label"><span>先押一条：下一班是哪条线？</span><strong>{heroBet === null ? '还没押' : lines[heroBet].name}</strong></div><div className="bet-options">{lines.map((line) => { const picked = heroBet === line.id; const record = bets['hero']; const revealed = record !== undefined && record.correct !== null; const cls = picked ? (revealed ? (record?.correct ? 'hit' : 'miss') : 'picked') : ''; return <button key={line.id} type="button" className={cls} style={{ '--bet-color': line.color, '--bet-soft': line.soft } as React.CSSProperties} onClick={() => { setHeroBet(line.id); placeBet('hero', line.id); }}>{line.name.replace('线', '')}</button>; })}</div>{bets['hero'] && bets['hero'].correct !== null && <p className="bet-feedback">{bets['hero'].correct ? '押中了！下一班果然是这条线。' : '没押中——但它还是来了。'}</p>}</div>
        {attempts >= 5 && collected.size < 4 && <div className="collection-hint"><HelpCircle size={16} />有两条线一次也没坐到？这可能不只是运气。</div>}
      </div>
    </div><Confetti show={justCompleted} /></section>

    <section className="intro-section page-shell section-space"><SectionHeading number="01" eyebrow="从等车到集卡" title={<>三个日常场景，<br />原来是同一道题。</>} description="先凭感觉玩一玩。公式会晚一点出现，但它一直在背后工作。" />
      <div className="scene-cards">
        <article className="scene-card scene-wait"><div className="scene-card-top"><span className="scene-icon"><Timer size={22} /></span><small>01 / 等车</small></div><h3>车平均多久来一班？</h3><p>同样“平均间隔 {interval} 分钟”，固定时刻表与完全随机到达，答案截然不同。</p><div className="scene-visual wait-visual"><BusFront size={31} /><div className="wait-line"><i style={{ left: waitMode === 'fixed' ? '50%' : '100%' }} /><span style={{ width: waitMode === 'fixed' ? '50%' : '100%' }} /></div><small>{waitMode === 'fixed' ? '固定时刻表 · 均匀落点' : '泊松到达 · 更容易掉进长间隔'}</small></div><label className="control-label"><span>平均发车间隔</span><strong>{interval} 分钟</strong></label><Slider value={[interval]} onValueChange={([value]) => setIntervalValue(value)} min={4} max={30} step={1} /><div className="mode-toggle" role="group" aria-label="到站规律"><span>到站规律</span><div className="mode-options">{[{ id: 'fixed', label: '固定时刻表' }, { id: 'poisson', label: '完全随机' }].map((mode) => <button key={mode.id} type="button" className={waitMode === mode.id ? 'active' : ''} onClick={() => setWaitMode(mode.id as 'fixed' | 'poisson')} aria-pressed={waitMode === mode.id}>{mode.label}</button>)}</div></div><div className="scene-result"><span>随机到站的期望等待</span><strong>{formatNumber(waitMode === 'fixed' ? interval / 2 : interval)} <small>分钟</small></strong></div><p className="scene-note">{waitMode === 'fixed' ? '时刻表固定：随机到站平均等半个间隔 T/2。' : '到达完全随机（泊松）：平均等一个完整间隔 T，正是检查悖论的雏形。'}</p></article>
        <article className="scene-card scene-draw"><div className="scene-card-top"><span className="scene-icon"><Gift size={22} /></span><small>02 / 抽卡</small></div><h3>一张金卡，要等几抽？</h3><p>每次独立抽取，出金率不变。期望不是承诺，而是长期的平均。</p><div className="scene-visual draw-visual"><div className="gold-card"><Sparkles size={29} /><span>GOLD</span></div><div className="card-shadow" /><div className="card-shadow second" /></div><label className="control-label"><span>单次出金率</span><strong>{formatNumber(goldRate * 100)}%</strong></label><Slider value={[goldRate * 100]} onValueChange={([value]) => setGoldRate(value / 100)} min={1} max={50} step={1} /><div className="scene-result"><span>获得一张金卡的期望</span><strong>{formatNumber(1 / goldRate)} <small>抽</small></strong></div><p className="scene-note">出金率减半，期望抽数翻倍：就是 1 / p。</p></article>
        <article className="scene-card scene-stamp"><div className="scene-card-top"><span className="scene-icon"><Ticket size={22} /></span><small>03 / 集章</small></div><h3>最后一枚，为何最难？</h3><p>随机逛六个站台，有的热闹、有的偏僻。点亮的章越多，重复就越常见。</p><div className="scene-visual mini-stamp-visual">{lines.map((line, index) => <i key={line.id} className={stampLine === line.id || (stampCount > index * 2 && stampLine === null) ? 'lit' : ''} style={{ backgroundColor: stampLine === line.id ? line.color : undefined }}>{line.id + 1}</i>)}</div><div className="stamp-action-copy"><span>本次逛到</span><strong>{stampLine === null ? '尚未出发' : lines[stampLine].name}</strong></div><Button variant="outline" className="scene-action" onClick={visitStamp}><Dices size={17} />随机逛一站</Button><div className="scene-result compact"><span>按真实频率加权，而非等概率</span><strong>{stampCount} <small>次</small></strong></div></article>
      </div>
      <div className="same-structure-note"><span><BusFront size={19} /></span><p>每天只坐最先到的那班，就是<strong>按各线路频率加权抽卡</strong>；集齐六条线，就是集齐六种优惠券。</p><span><Ticket size={19} /></span></div>
      <div className="flip-block"><div className="subsection-title"><span>三问</span><h3>让直觉先往前一步</h3><p>点卡片，翻到最小答案。</p></div><div className="flip-grid">{[
        { q: '不等概率，集齐期望怎么算？', a: '均匀时：nHₙ', detail: '不等时不能套 nHₙ，要把所有“还没出现的线路组合”算进去。', icon: 'nHₙ' },
        { q: '已经等很久，还要等多久？', a: '指数分布：仍是 1 / λᵢ', detail: '无记忆不是没有历史，而是过去等待不改变接下来的分布。', icon: '1/λ' },
        { q: '为什么它们能放在一起？', a: '检查悖论', detail: '你更容易随机撞上长间隔；抽样方式本身，会改变你看到的世界。', icon: '≠' },
      ].map((item, index) => { const isFlipped = flipped.includes(index); return <button className={`flip-card ${isFlipped ? 'is-flipped' : ''}`} key={item.q} onClick={() => setFlipped((current) => isFlipped ? current.filter((id) => id !== index) : [...current, index])} aria-pressed={isFlipped}><span className="flip-front"><small>QUESTION 0{index + 1}</small><strong>{item.q}</strong><i>点击翻面 <RotateCcw size={14} /></i></span><span className="flip-back"><small>最 小 答 案</small><b>{item.a}</b><p>{item.detail}</p><i>再点返回</i></span><span className="flip-watermark">{item.icon}</span></button>; })}</div></div>
      <TrapsBlock lambdas={lambdas} />
      <div className="chapter-bridge"><div><BusFront size={23} /><Ticket size={23} /><Dices size={23} /></div><p>等车、抽卡、集章，被同一条结构串起。</p><a href="#history">谁也曾被它难住？<ArrowDown size={17} /></a></div><div className="hero-replay"><ReplayOpening onReplay={onReplayOpening} /></div>
    </section>
  </>;
}
