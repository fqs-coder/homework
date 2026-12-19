'use client';

import { useState } from 'react';
import { ArrowUpRight, Brain, CheckCircle2, Play, RotateCcw, Sigma } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { completionDistribution, expectedCollectionTime, expectedUniformTime, formatNumber, histogram, LINE_META, mean, simulateBatch } from '@/lib/probability';
import { MiniBarChart } from '@/components/probability-visuals';
import { useGame } from '@/components/game-context';

const cards = [
  { id: 'memoryless', number: '01', title: '无记忆性', person: '费勒 · 等待时间', tag: '指数分布', definition: '已知等待已经超过 s，继续等待超过 t 的条件概率，与从头等待超过 t 相同。', formula: 'P(T > s + t | T > s) = P(T > t)', intuition: '等了 20 分钟并没有“攒下”下一分钟的运气。剩余等待仍服从原来的指数分布。', conclusion: '过去不改变剩余分布，但不代表现实公交一定如此。', verify: 'memoryless' },
  { id: 'coupon', number: '02', title: '优惠券收集', person: '棣莫弗 / 冯·谢林 · 集券', tag: '首次集齐时间', definition: '每次按固定概率获得一种类型，研究第一次集齐所有类型所需的抽取次数 T。', formula: '均匀：E[T] = nHₙ　｜　不等：E[T] = ∫₀∞(1 − ∏ᵢ(1 − e^(−pᵢt)))dt，pᵢ = λᵢ / Σⱼλⱼ', intuition: '均匀时瓶颈逐步从 1 种移到 n 种；不等时，稀有类型会主导长长的尾部。', conclusion: '“种类数”之外，还必须知道每种的到达概率。', verify: 'coupon' },
  { id: 'inspection', number: '03', title: '检查悖论', person: '费勒 · 长度偏倚', tag: '抽样方式', definition: '随机选一个间隔，与随机选一个时刻再看它落入哪个间隔，是两种不同的抽样。', formula: 'E[被检查的间隔] = E[X²] / E[X] ≥ E[X]', intuition: '长间隔占据更长时间，你更容易掉进它；因此看到的间隔会“偏长”。', conclusion: '观察者不是中性的，进入样本的方式会改变平均。', verify: 'inspection' },
  { id: 'race', number: '04', title: '独立指数竞争', person: '泊松 · 随机到达', tag: '最早到达', definition: '多个独立指数等待同时计时，最早发生者的速率是各速率之和。', formula: 'P(第 i 条最先到) = λᵢ / Σⱼλⱼ　；　Tₘᵢₙ ~ Exp(Σⱼλⱼ)', intuition: '六班车一起竞争，谁更快谁就更常赢；每天先来的那班就是一次加权抽取。', conclusion: '等车问题因此变成了不等概率抽卡问题。', verify: 'race' },
  { id: 'tail', number: '05', title: '尾概率积分', person: '冯·谢林 · 非负随机变量', tag: '期望计算', definition: '非负随机变量的期望，可以写成“尚未发生”的概率在时间上的总和。', formula: 'E[T] = ∫₀∞ P(T > t) dt', intuition: '每多等一个单位时间，就在期望里贡献一小段“还没集齐”的概率。', conclusion: '长尾不是细节，它会直接抬高平均等待。', verify: 'tail' },
  { id: 'boundary', number: '06', title: '模型边界', person: '爱因斯坦 · 可检验模型', tag: '假设与偏离', definition: '独立、速率恒定、单班到达、每天独立抽样，都是模型假设，不是现实承诺。', formula: '现实 ≠ 公式；现实 ≈ 在适用范围内的公式', intuition: '高峰加班车、时刻表、多车同到、天气与换乘，都可能让模型偏离。', conclusion: '会计算很重要，知道何时不能照搬同样重要。', verify: 'boundary' },
];

const CARD_COLORS: Record<string, { color: string; soft: string }> = {
  memoryless: { color: '#ef7d88', soft: '#fff0f1' },
  coupon: { color: '#e9a23b', soft: '#fff6df' },
  inspection: { color: '#63a88f', soft: '#eaf7f1' },
  race: { color: '#6699c8', soft: '#edf5fc' },
  tail: { color: '#9277b8', soft: '#f3eff9' },
  boundary: { color: '#ee9b73', soft: '#fff1e9' },
};

const BET_CONFIG: Record<string, { q: string; options: string[]; answer: number }> = {
  memoryless: { q: '验证前先押：已等 10 分钟后，剩余均值会？', options: ['变长', '变短', '不变'], answer: 2 },
  coupon: { q: '验证前先押：模拟均值会落在？', options: ['明显偏高', '明显偏低', '理论附近'], answer: 2 },
  race: { q: '验证前先押：谁先到由什么决定？', options: ['线路频率', '纯随机', '看运气'], answer: 0 },
};

const CHART_META: Record<string, { xLabel: string; valueLabel: string }> = {
  memoryless: { xLabel: '已等时长（分钟）', valueLabel: '次数' },
  coupon: { xLabel: '集齐天数（天）', valueLabel: '次数' },
  inspection: { xLabel: '被检查的间隔（分钟）', valueLabel: '次数' },
  race: { xLabel: '线路', valueLabel: '次数' },
  tail: { xLabel: '时间 t（天）', valueLabel: '概率' },
  boundary: { xLabel: '已等时长（分钟）', valueLabel: '剩余期望（天）' },
};

const OPTION_KEYS = ['A', 'B', 'C'];

function renderResultText(text: string) {
  return text.split(/(\d[\d,]*(?:\.\d+)?%?)/g).map((part, index) => (
    index % 2 === 1 ? <b key={index}>{part}</b> : part
  ));
}

export function KnowledgeCards({ lambdas }: { lambdas: number[] }) {
  const [results, setResults] = useState<Record<string, string>>({});
  const [bars, setBars] = useState<Record<string, number[]>>({});
  const [barLabels, setBarLabels] = useState<Record<string, string[]>>({});
  const [sampleSizes, setSampleSizes] = useState<Record<string, number>>({ memoryless: 4000, coupon: 200, race: 2000 });
  const [betGuesses, setBetGuesses] = useState<Record<string, number>>({});
  const { placeBet, revealBet, bets } = useGame();

  const pickBet = (kind: string, optionIndex: number) => {
    setBetGuesses((v) => ({ ...v, [kind]: optionIndex }));
    placeBet(`card:${kind}`, optionIndex);
  };

  const resetCard = (kind: string) => {
    setResults((r) => { const next = { ...r }; delete next[kind]; return next; });
    setBars((b) => { const next = { ...b }; delete next[kind]; return next; });
    setBarLabels((l) => { const next = { ...l }; delete next[kind]; return next; });
  };

  const verify = (kind: string) => {
    if (betGuesses[kind] !== undefined && BET_CONFIG[kind]) {
      revealBet(`card:${kind}`, betGuesses[kind] === BET_CONFIG[kind].answer);
    }
    if (kind === 'memoryless') {
      const samples = Array.from({ length: sampleSizes.memoryless ?? 4000 }, () => -Math.log(1 - Math.random()) / 0.12);
      const rest = samples.filter((x) => x > 10).map((x) => x - 10);
      const bins = histogram(samples, 12, 0, 36);
      setBars((v) => ({ ...v, [kind]: bins }));
      setBarLabels((v) => ({ ...v, [kind]: ['0', '3', '6', '9', '12', '15', '18', '21', '24', '27', '30', '33'] }));
      setResults((r) => ({ ...r, [kind]: `原始均值 ${formatNumber(mean(samples))}；已等 10 后剩余均值 ${formatNumber(mean(rest))}；理论都为 ${formatNumber(1 / 0.12)}。直方图呈指数衰减，剩余分布形状不变。` }));
    } else if (kind === 'coupon') {
      const days = simulateBatch(lambdas, sampleSizes.coupon ?? 200);
      const maxDay = Math.max(20, Math.ceil(Math.max(...days) / 10) * 10);
      const bins = histogram(days, 15, 0, maxDay);
      setBars((v) => ({ ...v, [kind]: bins }));
      setBarLabels((v) => ({ ...v, [kind]: Array.from({ length: 15 }, (_, i) => `${Math.round((i * maxDay) / 15)}` ) }));
      setResults((r) => ({ ...r, [kind]: `${sampleSizes.coupon ?? 200} 次实测均值 ${formatNumber(mean(days))} 天；当前线路理论 ${formatNumber(expectedCollectionTime(lambdas))} 天；六线均匀时 ${formatNumber(expectedUniformTime(6))} 天。直方图右偏长尾。` }));
    } else if (kind === 'inspection') {
      const intervals = [2, 2, 2, 2, 18];
      const totalLen = 26;
      const counts = [0, 0, 0, 0, 0];
      for (let i = 0; i < 2000; i += 1) {
        // Sampling runs inside the click handler, never during render.
        // eslint-disable-next-line react-hooks/purity
        let pos = Math.random() * totalLen;
        for (let j = 0; j < intervals.length; j += 1) {
          if (pos < intervals[j]) { counts[j] += 1; break; }
          pos -= intervals[j];
        }
      }
      setBars((v) => ({ ...v, [kind]: counts }));
      setBarLabels((v) => ({ ...v, [kind]: ['2 分', '2 分', '2 分', '2 分', '18 分'] }));
      setResults((r) => ({ ...r, [kind]: `随机落点 2000 次，落在 18 分钟长间隔 ${formatNumber(counts[4] / 20)}%（长间隔只占 5 个间隔中的 1 个）。长间隔被选中的机会远超其数量。` }));
    } else if (kind === 'race') {
      const total = lambdas.reduce((s, x) => s + x, 0);
      const wins = [0, 0, 0, 0, 0, 0];
      for (let run = 0; run < (sampleSizes.race ?? 2000); run += 1) { let best = Infinity; let winner = 0; lambdas.forEach((lambda, i) => { const arrival = -Math.log(1 - Math.random()) / lambda; if (arrival < best) { best = arrival; winner = i; } }); wins[winner] += 1; }
      setBars((v) => ({ ...v, [kind]: wins }));
      setBarLabels((v) => ({ ...v, [kind]: LINE_META.map((m) => m.name.replace('线', '')) }));
      setResults((r) => ({ ...r, [kind]: `${sampleSizes.race ?? 2000} 次竞争，海棠线胜率 ${formatNumber(wins[0] / ((sampleSizes.race ?? 2000) / 100))}%；理论 ${formatNumber(lambdas[0] / total * 100)}%。柱高 = 各线先到次数。` }));
    } else if (kind === 'tail') {
      const dist = completionDistribution(lambdas, 60);
      const times = [2, 4, 6, 8, 10, 12];
      const tailProbs = times.map((t) => {
        let cum = 0;
        for (let k = 1; k <= t; k += 1) cum += dist[k] ?? 0;
        return 1 - cum;
      });
      setBars((v) => ({ ...v, [kind]: tailProbs }));
      setBarLabels((v) => ({ ...v, [kind]: times.map((t) => `t=${t}`) }));
      setResults((r) => ({ ...r, [kind]: '每个时点“尚未集齐”的概率 P(T>t) 随 t 降低；把面积累加就是期望 E[T]。右尾越厚，面积越大。' }));
    } else {
      const T = 10;
      const sPoints = [0, 2, 4, 6, 8];
      const fixedRemain = sPoints.map((s) => (T - s) / 2);
      setBars((v) => ({ ...v, [kind]: fixedRemain }));
      setBarLabels((v) => ({ ...v, [kind]: ['已等 0', '已等 2', '已等 4', '已等 6', '已等 8'] }));
      setResults((r) => ({ ...r, [kind]: '固定间隔：已等越久，剩余期望从 5 递减到 1（无记忆失效）；指数间隔则恒为 1/λ 不变。' }));
    }
  };

  return (
    <div className="knowledge-grid">
      {cards.map((card) => {
        const hasResult = Boolean(results[card.verify]);
        const palette = CARD_COLORS[card.verify];
        const record = bets[`card:${card.verify}`];
        const revealed = record !== undefined && record.correct !== null;
        const betConfig = BET_CONFIG[card.verify];
        const chartMeta = CHART_META[card.verify];
        const sampled = ['memoryless', 'coupon', 'race'].includes(card.verify);
        return (
          <article className="knowledge-card" key={card.id} style={{ '--card-color': palette.color, '--card-soft': palette.soft } as React.CSSProperties}>
            <div className="knowledge-top"><span>{card.number}</span><small>{card.tag}</small></div>
            <h3>{card.title}</h3>
            <a className="person-link" href="#history">{card.person}<ArrowUpRight size={13} /></a>
            <div className="definition"><strong>定义</strong><p>{card.definition}</p></div>
            <div className="formula"><Sigma size={16} /><code>{card.formula}</code></div>
            <div className="bus-intuition"><strong>公交直觉</strong><p>{card.intuition}</p></div>

            <div className="knowledge-perf" aria-hidden="true"><em>验 证 票</em></div>

            {sampled && (
              <div className="knowledge-sample-size">
                <div className="knowledge-sample-head">
                  <span>模拟次数</span>
                  <strong className="knowledge-sample-pill">{sampleSizes[card.verify] ?? 200} 次</strong>
                </div>
                <Slider value={[sampleSizes[card.verify] ?? 200]} onValueChange={([value]) => setSampleSizes((s) => ({ ...s, [card.verify]: value }))} min={100} max={5000} step={100} />
              </div>
            )}

            {betConfig && (
              <div className="knowledge-bet">
                <span className="knowledge-bet-label">{betConfig.q}</span>
                <div className="knowledge-bet-tickets">
                  {betConfig.options.map((option, optionIndex) => {
                    const picked = betGuesses[card.verify] === optionIndex;
                    const isAnswer = optionIndex === betConfig.answer;
                    let cls = 'knowledge-ticket';
                    if (picked) cls += revealed ? (record?.correct ? ' right' : ' wrong') : ' picked';
                    else if (revealed && isAnswer) cls += ' reveal-correct';
                    return (
                      <button key={option} type="button" className={cls} onClick={() => pickBet(card.verify, optionIndex)}>
                        <span className="knowledge-ticket-key">{OPTION_KEYS[optionIndex]}</span>
                        <span className="knowledge-ticket-text">{option}</span>
                        {picked && revealed && <span className={`knowledge-ticket-mark ${record?.correct ? 'is-right' : 'is-wrong'}`}>{record?.correct ? '✓' : '✕'}</span>}
                        {picked && !revealed && <span className="knowledge-ticket-stamp">押</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="knowledge-actions">
              <Button variant="outline" size="sm" className="verify-button" onClick={() => verify(card.verify)}><span className="verify-icon"><Play size={14} /></span>跑一次迷你验证</Button>
              {hasResult && <Button variant="ghost" size="sm" className="reset-button" onClick={() => resetCard(card.verify)}><RotateCcw size={13} />重置本卡</Button>}
            </div>

            <div className="knowledge-chart-area">
              {bars[card.verify]?.length ? (
                <MiniBarChart values={bars[card.verify]} labels={barLabels[card.verify]} color="var(--card-color)" xLabel={chartMeta.xLabel} valueLabel={chartMeta.valueLabel} />
              ) : (
                <div className="knowledge-chart-empty">跑一次迷你验证后，<br />实测直方图会出现在这里</div>
              )}
            </div>

            {results[card.verify] && (
              <div className="knowledge-result" aria-live="polite">
                <span className="knowledge-result-tag">结果</span>
                <p>{renderResultText(results[card.verify])}</p>
              </div>
            )}

            <div className="knowledge-conclusion">{card.verify === 'memoryless' ? <Brain size={16} /> : <CheckCircle2 size={16} />}<span>{card.conclusion}</span></div>
          </article>
        );
      })}
    </div>
  );
}
