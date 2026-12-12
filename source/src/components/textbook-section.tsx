'use client';

import { useState } from 'react';
import { ArrowDown, BookOpen, ChevronDown, FlaskConical, Table2 } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import type { BusLine } from '@/lib/probability';
import { expectedCollectionTime, expectedUniformTime, formatNumber, probabilities } from '@/lib/probability';
import { KnowledgeCards } from '@/components/knowledge-cards';
import { RouteRibbon, SectionHeading } from '@/components/probability-visuals';

export function TextbookSection({ lines, onLambdaChange }: { lines: BusLine[]; onLambdaChange: (id: number, value: number) => void }) {
  const [showFailure, setShowFailure] = useState(false);
  const lambdas = lines.map((line) => line.lambda);
  const p = probabilities(lambdas);
  const expectation = expectedCollectionTime(lambdas);
  const derivation = [
    { title: '把六条线路想成六个独立闹钟', body: '第 i 条线路的等待 Tᵢ 服从参数 λᵢ 的指数分布。闹钟彼此独立，谁先响，今天我就坐谁。' },
    { title: '每天哪条线获胜？', body: '独立指数竞争给出 P(i 先到) = λᵢ / Σλⱼ。线路频率不同，每天抽中它们的概率也不同。' },
    { title: '把连续到站折叠成“每天一抽”', body: '我只关心线路类别，不关心具体时刻。于是连续泊松到达，变成每天按 pᵢ 加权抽一种优惠券。' },
    { title: '写出“尚未集齐”的概率', body: '到时刻 t 还没集齐，等价于至少一种线路尚未出现。包含–排除把所有缺失组合加回来，再扣除重复计算。' },
    { title: '对尾概率求和', body: 'E[T] = Σₖ₌₀∞P(T>k)。每天独立按 pᵢ = λᵢ/Σλⱼ 抽一种线路，第 k 天仍未集齐的概率 P(T>k)，可写成各缺失线路组合的加权和。' },
    { title: '展开，得到可以手算的有限和', body: 'E[T] = Σ∅≠S⊆{1…n}(−1)^(|S|+1) / (Σᵢ∈S pᵢ)。六条线只有 63 个非空子集，页面正是用它实时计算。' },
  ];
  return <section className="textbook-section section-space" id="textbook"><div className="page-shell"><SectionHeading number="03" eyebrow="课本知识点" title={<>那些故事，<br />在课本里叫这些名字。</>} description="现在再读定义，就不会只是一串符号。每张卡都标着它从哪里来，也留了一次验证。" />
    <KnowledgeCards lambdas={lambdas} />
    <div className="derivation-panel"><div className="derivation-intro"><span><BookOpen size={20} />公式区</span><h3>从“谁先到”到“几天集齐”</h3><p>六步推导，默认折叠。右侧滑块会同步修改实验台参数。</p></div><div className="derivation-layout"><Accordion type="single" collapsible className="derivation-accordion">{derivation.map((step, index) => <AccordionItem value={`step-${index}`} key={step.title}><AccordionTrigger><span className="derivation-step">{index + 1}</span><strong>{step.title}</strong><ChevronDown size={16} /></AccordionTrigger><AccordionContent><p>{step.body}</p></AccordionContent></AccordionItem>)}</Accordion><div className="live-formula-card"><small>LIVE FORMULA</small><div className="big-formula">E[T] = <span>∫<sub>0</sub><sup>∞</sup></span> [1 − ∏<sub>i</sub>(1 − e<sup>−λᵢt</sup>)]dt</div><div className="lambda-controls">{lines.map((line) => <div className="lambda-row" key={line.id}><span className="lambda-name"><i style={{ backgroundColor: line.color }} />λ<sub>{line.id + 1}</sub></span><Slider value={[line.lambda * 100]} onValueChange={([value]) => onLambdaChange(line.id, value / 100)} min={1} max={60} step={1} /><strong>{line.lambda.toFixed(2)}</strong><small>{formatNumber(p[line.id] * 100)}%</small></div>)}</div><div className="formula-expectation"><span>当前理论集齐时间</span><strong>{formatNumber(expectation, 2)} <small>天</small></strong><p>若六线均匀：{formatNumber(expectedUniformTime(6), 2)} 天</p></div></div></div></div>
    <div className="boundary-panel"><div className="subsection-title"><span><Table2 size={16} />模型边界</span><h3>公式在哪里开始失效？</h3><p>不是推翻模型，而是标出它的适用围栏。</p></div><div className="boundary-layout"><div className="boundary-table"><div className="boundary-row boundary-head"><span>模型假设</span><span>现实偏离</span><span>可能后果</span></div>{[
      ['各线路独立到达', '同一路段拥堵、调度联动', '先来线路概率随时间改变'],
      ['等待服从指数分布', '严格时刻表、固定发车间隔', '无记忆性失效'],
      ['速率 λ 始终恒定', '早晚高峰、天气与节假日', '高峰与深夜需分别建模'],
      ['每天只来一班且独立', '多车同到、换乘、连续乘坐', '集齐口径与天数定义改变'],
    ].map((row) => <div className="boundary-row" key={row[0]}>{row.map((cell) => <span key={cell}>{cell}</span>)}</div>)}</div><div className="memoryless-curve"><div className="curve-top"><span>剩余等待分布</span><label>显示固定间隔对照<Switch checked={showFailure} onCheckedChange={setShowFailure} /></label></div><svg viewBox="0 0 340 180"><path d="M42 18V150H318" fill="none" stroke="currentColor" strokeWidth="1.5" /><path d="M42 25 C 95 65, 160 110, 318 142" fill="none" stroke="#6699c8" strokeWidth="4" /><text x="254" y="125" fill="#6699c8" fontSize="12">指数：无记忆</text>{showFailure && <><path d="M42 25H190L300 150" fill="none" stroke="#ef7d88" strokeWidth="4" /><text x="198" y="46" fill="#ef7d88" fontSize="12">固定间隔：会失效</text></>}<text x="8" y="28" fontSize="11">P</text><text x="306" y="169" fontSize="11">t</text><path d="M42 150H318" strokeDasharray="3 5" stroke="currentColor" opacity=".2" /></svg><p>{showFailure ? '固定间隔下，等得越久，距离下一班越近；条件分布显然会改变。' : '指数曲线的高度按相同比例衰减；平移起点，形状不变。'}</p></div></div></div>
    <a className="next-chapter-link" href="#lab"><RouteRibbon /><span><FlaskConical size={19} />读到这里，该亲手验证了</span><strong>进入六线集章实验台<ArrowDown size={18} /></strong></a>
  </div></section>;
}
