'use client';

import { useState } from 'react';
import { Atom, BusFront, ChevronDown, Clock3, Dices, Flower2, Scale, Ticket } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { RouteRibbon, SectionHeading } from '@/components/probability-visuals';
import { HistoryMini } from '@/components/history-mini';
import { useGame } from '@/components/game-context';

const people = [
  { id: 'demoivre', year: '1718', name: '亚伯拉罕·棣莫弗', role: '把“集齐”写成问题', color: '#ef7d88', icon: Ticket, dilemma: '如果每张小商贩赠券都以相同机会出现，一个收藏家要拿到整套，究竟该买多少次？重复越来越多，最后一次却迟迟不来。', became: '这类问题后来成为“优惠券收集问题”的经典版本：均匀情形下，期望是 nHₙ。', analogy: '六条线若同样频繁，集章平均约需 14.7 天；你已有的章越多，新章越难出现。', takeaway: '最后的空白，往往占据最长的等待。' },
  { id: 'poisson', year: '1837', name: '西莫恩·德尼·泊松', role: '给稀有事件一把尺子', color: '#6699c8', icon: Scale, dilemma: '法庭判决、意外事件这类不常发生的事，无法逐次精确预言。但在大量相同机会里，一段时期出现 0 次、1 次、2 次，有没有稳定规律？', became: '泊松分布描述固定时间或空间内的随机事件计数，也成为泊松过程的计数侧面。', analogy: '若某支线平均每天零星到站 2 班，今天恰好来 0、1、2 班的概率并不相同。', takeaway: '单次不可预言，不等于整体没有规律。' },
  { id: 'brown', year: '1827', name: '罗伯特·布朗', role: '看见水中的随机路径', color: '#e9a23b', icon: Flower2, dilemma: '显微镜下，花粉颗粒在水中不停抖动。没有明显推力，轨迹也从不重复，这种看似毫无章法的运动该怎样描述？', became: '布朗运动成为连续随机过程的原型；随机游走则是它最直观的离散近亲。', analogy: '等待不只是一件事件，也是一条时间中的路径：每班车何时来，会写出不同历史。', takeaway: '随机性不只产生数字，也产生轨迹。' },
  { id: 'einstein', year: '1905', name: '阿尔伯特·爱因斯坦', role: '从抖动推测看不见的原子', color: '#63a88f', icon: Atom, dilemma: '花粉为什么动？若真是水分子不断碰撞，能否用可测量的均方位移，反推出微观世界的尺度，而不是只说一句“随机”？', became: '他用扩散解释布朗运动，让随机模型成为检验物质微观结构的可测预言。', analogy: '我们不能预言某班车，却能用大量到站记录估计 λ，并检验模型是否贴合现实。', takeaway: '好的随机模型，会让不可见之物留下可测的痕迹。' },
  { id: 'feller', year: '1968', name: '威廉·费勒', role: '把等待悖论讲清楚', color: '#9277b8', icon: Clock3, dilemma: '平均发车间隔已知，乘客却常觉得自己等得更久。是公交公司撒谎，还是“随机挑一个间隔”和“随机挑一个时刻”根本不是同一种抽样？', became: '等待时间悖论、检查悖论被放进更新理论的框架中，长度偏倚抽样成为关键。', analogy: '长间隔覆盖更多时间，你随机到站就更容易落在长间隔里，再自然等到下一班。', takeaway: '样本怎么被选中，和样本本身一样重要。' },
  { id: 'schelling', year: '1954', name: '赫尔曼·冯·谢林', role: '让每张奖券不再平等', color: '#ee9b73', icon: Dices, dilemma: '如果几种奖券出现的概率不同，集齐一套的等待会怎样？最常见的可以不断重复，最稀有的那张是否决定了整段收集？', became: '不等概率优惠券收集问题系统化了这一困境，期望可由包含–排除或尾概率积分计算。', analogy: '海棠线天天见，蜜桃线却难得一遇；六线集齐的日历，常被最稀有的线路拖长。', takeaway: '平均值不只看种类多少，也看机会如何分配。' },
];

const BET_NAMES = ['棣莫弗', '费勒', '泊松'];

export function HistorySection() {
  const [activePerson, setActivePerson] = useState('demoivre');
  const [historyGuess, setHistoryGuess] = useState<number | null>(null);
  const { placeBet, revealBet, bets } = useGame();
  const sorted = [...people].sort((a, b) => parseInt(a.year, 10) - parseInt(b.year, 10));
  const railWidth = ((sorted.findIndex((person) => person.id === activePerson) + 1) / sorted.length) * 100;
  const betRecord = bets['history'];
  const betRevealed = betRecord !== undefined && betRecord.correct !== null;

  return <section className="history-section section-space" id="history"><div className="page-shell"><SectionHeading number="02" eyebrow="历史过渡" title={<>他们当时，<br />也被什么问题卡住了？</>} description="不是六座遥不可及的雕像，而是六个具体的困惑。沿时间走一遍，看问题怎样长成概念。" />
    <div className="history-rail"><div className="rail-track"><i style={{ width: `${railWidth}%` }} /></div><div className="rail-years">{sorted.map((person) => <button key={person.id} type="button" className={activePerson === person.id ? 'active' : ''} style={{ '--person-color': person.color } as React.CSSProperties} onClick={() => setActivePerson(person.id)}><i /><small>{person.year}</small></button>)}</div></div>
    <div className="history-guess"><span>先押一题：无记忆性主要归功于谁？</span>{BET_NAMES.map((name, optionIndex) => { const picked = historyGuess === optionIndex; const cls = picked ? (betRevealed ? (betRecord?.correct ? 'right' : 'wrong') : 'picked') : ''; return <button key={name} type="button" className={cls} onClick={() => { setHistoryGuess(optionIndex); placeBet('history', optionIndex); revealBet('history', optionIndex === 1); }}>{name}</button>; })}{betRevealed && <p>{betRecord?.correct ? '对，等待悖论与无记忆性由费勒讲清。' : '答案是费勒——他把等待悖论放进了更新理论的框架。'}</p>}</div>
    <div className="history-timeline"><div className="timeline-axis" /><Accordion type="single" collapsible value={activePerson} onValueChange={(value) => { if (value) setActivePerson(value); }} className="history-accordion">{sorted.map((person, index) => { const Icon = person.icon; return <AccordionItem value={person.id} className="history-card" key={person.id} style={{ '--person-color': person.color } as React.CSSProperties}><div className="timeline-dot"><Icon size={18} /></div><AccordionTrigger className="history-trigger"><div className="history-year">{person.year}</div><div className="history-title"><small>{person.role}</small><h3>{person.name}</h3></div><span className="history-open">展开故事<ChevronDown size={17} /></span></AccordionTrigger><AccordionContent className="history-content"><div className="history-story"><div><span>完整问题</span><p>{person.dilemma}</p></div><div><span>后来变成什么</span><p>{person.became}</p></div><div className="bus-analogy"><span><BusFront size={15} />回到公交</span><p>{person.analogy}</p></div></div><HistoryMini id={person.id} /><blockquote>{person.takeaway}</blockquote></AccordionContent><span className="history-index">0{index + 1}</span></AccordionItem>; })}</Accordion></div>
    <div className="history-convergence"><p>六个人，六种困境。<br /><strong>他们都在研究：随机事件如何沿时间发生。</strong></p><RouteRibbon /><span>下一站，把故事翻译成课本语言。</span></div>
  </div></section>;
}
