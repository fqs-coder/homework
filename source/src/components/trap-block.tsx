'use client';

import { useState } from 'react';
import { Check, ChevronRight, RotateCcw, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { expectedCollectionTime, expectedUniformTime, formatNumber, histogram, mean } from '@/lib/probability';
import { MiniBarChart } from '@/components/probability-visuals';
import { useGame } from '@/components/game-context';

type Trap = { question: string; options: string[]; answer: number; explanation: string; action: string };

export function TrapsBlock({ lambdas }: { lambdas: number[] }) {
  const traps: Trap[] = [
    { question: '同样六条线路，总频率相同。均匀与不等，哪种更容易集齐？', options: ['均匀更快', '不等更快', '完全一样'], answer: 0, explanation: '稀有线路会拖住最后一步；均匀分配消除了这个瓶颈。', action: '比较理论期望' },
    { question: '某班车服从无记忆等待。已经等了 20 分钟，下一分钟的到站概率会变吗？', options: ['会变大', '会变小', '不变'], answer: 2, explanation: '指数分布的条件剩余等待不变。真实公交若按时刻表发车，则不满足这个假设。', action: '验证剩余等待' },
    { question: '随机落进一个发车间隔，更可能撞上哪一类？', options: ['短间隔', '长间隔', '两者相同'], answer: 1, explanation: '长间隔占据更多时间长度，所以你的随机落点更容易进入其中。', action: '随机落点 300 次' },
  ];
  const [guesses, setGuesses] = useState<Record<number, number>>({});
  const [results, setResults] = useState<Record<number, string>>({});
  const [charts, setCharts] = useState<Record<number, number[]>>({});
  const [chartLabels, setChartLabels] = useState<Record<number, string[]>>({});
  const { placeBet, revealBet } = useGame();

  const pickTrap = (index: number, optionIndex: number) => {
    setGuesses((value) => ({ ...value, [index]: optionIndex }));
    if (guesses[index] === undefined) {
      placeBet(`trap:${index}`, optionIndex);
      revealBet(`trap:${index}`, optionIndex === traps[index].answer);
    }
  };

  const resetTrap = (index: number) => {
    setResults((r) => { const next = { ...r }; delete next[index]; return next; });
    setCharts((c) => { const next = { ...c }; delete next[index]; return next; });
    setChartLabels((l) => { const next = { ...l }; delete next[index]; return next; });
  };

  const runSimulation = (index: number) => {
    if (index === 0) {
      const uniform = expectedUniformTime(6);
      const unequal = expectedCollectionTime(lambdas);
      setCharts((c) => ({ ...c, [index]: [uniform, unequal] }));
      setChartLabels((l) => ({ ...l, [index]: ['均匀 6 线', '当前不等'] }));
      setResults((r) => ({ ...r, [index]: `均匀 ${formatNumber(uniform)} 天 vs 当前不等 ${formatNumber(unequal)} 天。柱高 = 理论期望。` }));
    } else if (index === 1) {
      const lambda = 0.1;
      const samples = Array.from({ length: 2000 }, () => -Math.log(1 - Math.random()) / lambda);
      const survivors = samples.filter((value) => value > 20).map((value) => value - 20);
      const bins = histogram(samples, 12, 0, 60);
      setCharts((c) => ({ ...c, [index]: bins }));
      setChartLabels((l) => ({ ...l, [index]: ['0', '5', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55'] }));
      setResults((r) => ({ ...r, [index]: `原始均值 ${formatNumber(mean(samples))}，等过 20 后的剩余均值 ${formatNumber(mean(survivors))}（理论都为 ${formatNumber(1 / lambda)}）。直方图呈指数衰减。` }));
    } else {
      const total = 300;
      let long = 0;
      // eslint-disable-next-line react-hooks/purity -- sampling runs in the click handler, never during render
      for (let i = 0; i < total; i += 1) if (Math.random() * 26 >= 8) long += 1;
      const short = total - long;
      setCharts((c) => ({ ...c, [index]: [short, long] }));
      setChartLabels((l) => ({ ...l, [index]: ['落在短间隔', '落在长间隔'] }));
      setResults((r) => ({ ...r, [index]: `落入 18 分钟长间隔 ${formatNumber((long / total) * 100)}%（理论 69.2%）。长间隔赢得更多落点。` }));
    }
  };

  return <div className="traps-block"><div className="subsection-title"><span>直觉陷阱</span><h3>先猜，再让随机性回答</h3><p>答错也没关系，困惑正是理解的入口。</p></div><div className="trap-list">{traps.map((trap, index) => {
    const guess = guesses[index];
    const hasResult = Boolean(results[index]);
    return <article className="trap-card" key={trap.question}><div className="trap-number">0{index + 1}</div><div className="trap-content"><h4>{trap.question}</h4><div className="trap-options">{trap.options.map((option, optionIndex) => <button key={option} className={guess === optionIndex ? 'selected' : ''} onClick={() => pickTrap(index, optionIndex)}>{option}{guess === optionIndex && (optionIndex === trap.answer ? <Check size={15} /> : <X size={15} />)}</button>)}</div>{guess !== undefined && <div className={`trap-explanation ${guess === trap.answer ? 'correct' : ''}`}><strong>{guess === trap.answer ? '直觉在线。' : '这正是常见的陷阱。'}</strong>{trap.explanation}<Button variant="outline" size="sm" onClick={() => runSimulation(index)}>{trap.action}<ChevronRight size={14} /></Button>{charts[index]?.length ? <MiniBarChart values={charts[index]} labels={chartLabels[index]} color="#63a88f" /> : null}{results[index] && <p className="trap-result" aria-live="polite">{results[index]}</p>}{hasResult && <Button variant="ghost" size="sm" className="reset-button" onClick={() => resetTrap(index)}><RotateCcw size={13} />重置本实验</Button>}</div>}</div></article>;
  })}</div></div>;
}
