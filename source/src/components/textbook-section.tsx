'use client';

import { useState } from 'react';
import type { CSSProperties } from 'react';
import { ArrowDown, BookOpen, FlaskConical, Table2 } from 'lucide-react';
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
  const uniformExpectation = expectedUniformTime(6);
  const comparisonMax = Math.max(expectation, uniformExpectation);
  const derivation = [
    { title: '六条线路，六个独立闹钟', chip: 'Tᵢ ~ Exp(λᵢ)', body: '第 i 条线路的等待 Tᵢ 服从速率 λᵢ 的指数分布。六个闹钟彼此独立，谁先响，今天就坐谁。' },
    { title: '每天哪条线获胜？', chip: 'pᵢ = λᵢ / Σλⱼ', body: '独立指数赛跑有个漂亮结论：第 i 条线先到的概率正比于它的速率，P(i 先到) = λᵢ / Σⱼλⱼ。把它记作 pᵢ——这是“每天一抽”抽中第 i 条线的概率，六条线的 pᵢ 之和恒为 1。后面所有公式都只通过 pᵢ 用到 λ。' },
    { title: '折叠成“每天一抽”', chip: '按 pᵢ 独立抽签', body: '我们只关心“今天坐到哪条线”，不关心它第几秒到。于是连续时间的到站，变成每天独立按 pᵢ 抽一次签——标准的不等概率优惠券收集问题；T 就是集齐六线所需的天数。' },
    { title: '第 k 天后还没集齐的概率', chip: '(1 − p_S)^k', body: '“还没集齐”就是至少有一种线路没出现。固定一组线路 S，让它们在 k 天里一次都不出现，概率是 (1 − p_S)^k，其中 p_S 是 S 内各条线 pᵢ 之和。把各种缺失组合不重不漏地加起来，用包含–排除：P(T > k) = Σ_{∅≠S} (−1)^{|S|+1} (1 − p_S)^k。' },
    { title: '对尾概率求和', chip: 'E[T] = Σ P(T>k)', body: '对取非负整数的 T，期望等于“每一天还没集齐的概率”的总和：E[T] = Σ_{k≥0} P(T > k)（连续写法就是积分 E[T] = ∫₀∞ P(T>t)dt）。把第 4 步代入，对等比级数求和 Σ_{k≥0} (1 − p_S)^k = 1/p_S，得到 E[T] = Σ_{∅≠S} (−1)^{|S|+1} / p_S。' },
    { title: '63 个子集，交给页面', chip: '2⁶ − 1 = 63 项', body: '六条线共有 2⁶ − 1 = 63 种非空组合 S。右边显示的就是这 63 项的和：拖任意一条 λ，六条线的 pᵢ 重新归一化，期望立刻重算。没有模拟，也没有近似——只有 63 次加法和除法。' },
  ];
  return <section className="textbook-section section-space" id="textbook"><div className="page-shell"><SectionHeading number="03" eyebrow="课本知识点" title={<>那些故事，<br />在课本里叫这些名字。</>} description="现在再读定义，就不会只是一串符号。每张卡都标着它从哪里来，也留了一次验证。" />
    <KnowledgeCards lambdas={lambdas} />
    <div className="derivation-panel"><div className="derivation-intro"><span><BookOpen size={20} />公式区</span><h3>从“谁先到”到“几天集齐”</h3><p>六步推导：从六个闹钟出发，最后落到 63 项求和。拖动右侧任意一条 λ，整条链上的数字一起重算。</p></div><div className="derivation-layout"><Accordion type="single" collapsible className="derivation-accordion">{derivation.map((step, index) => <AccordionItem value={`step-${index}`} key={step.title}><AccordionTrigger><span className="derivation-step">{index + 1}</span><strong>{step.title}</strong><span className="derivation-chip">{step.chip}</span></AccordionTrigger><AccordionContent><p>{step.body}</p></AccordionContent></AccordionItem>)}</Accordion><div className="live-formula-card"><div className="formula-card-head"><span className="formula-live"><i />LIVE FORMULA</span><small>改一个滑块，立刻重算</small></div><div className="formula-box"><div className="big-formula">E[T] = <span>∫<sub>0</sub><sup>∞</sup></span> [1 − ∏<sub>i</sub>(1 − e<sup>−pᵢt</sup>)]dt</div></div><p className="formula-note">pᵢ = λᵢ / Σⱼλⱼ　·　Σpᵢ = 1</p><div className="lambda-controls">{lines.map((line) => <div className="lambda-row" key={line.id} style={{ '--row-color': line.color } as CSSProperties}><span className="lambda-name"><i style={{ backgroundColor: line.color }} />λ<sub>{line.id + 1}</sub></span><Slider value={[line.lambda * 100]} onValueChange={([value]) => onLambdaChange(line.id, value / 100)} min={1} max={60} step={1} /><strong>{line.lambda.toFixed(2)}</strong><small>{formatNumber(p[line.id] * 100)}%</small></div>)}</div><div className="formula-expectation"><span>当前理论集齐时间</span><strong>{formatNumber(expectation, 2)} <small>天</small></strong><div className="formula-compare"><div className="formula-compare-row"><span>当前参数</span><i><b style={{ width: `${(expectation / comparisonMax) * 100}%`, backgroundColor: '#e9a23b' }} /></i><strong>{formatNumber(expectation, 2)} 天</strong></div><div className="formula-compare-row"><span>六线均匀</span><i><b style={{ width: `${(uniformExpectation / comparisonMax) * 100}%`, backgroundColor: '#63a88f' }} /></i><strong>{formatNumber(uniformExpectation, 2)} 天</strong></div><span className="formula-ratio">是均匀排班的<b>×{formatNumber(expectation / uniformExpectation, 1)}</b></span></div></div></div></div></div>
    <div className="boundary-panel"><div className="subsection-title"><span><Table2 size={16} />模型边界</span><h3>公式在哪里开始失效？</h3><p>不是推翻模型，而是标出它的适用围栏。</p></div><div className="boundary-layout"><div className="boundary-table"><div className="boundary-row boundary-head"><span>模型假设</span><span>现实偏离</span><span>可能后果</span></div>{[
      ['各线路独立到达', '同一路段拥堵、调度联动', '先来线路概率随时间改变'],
      ['等待服从指数分布', '严格时刻表、固定发车间隔', '无记忆性失效'],
      ['速率 λ 始终恒定', '早晚高峰、天气与节假日', '高峰与深夜需分别建模'],
      ['每天只来一班且独立', '多车同到、换乘、连续乘坐', '集齐口径与天数定义改变'],
    ].map((row) => <div className="boundary-row" key={row[0]}>{row.map((cell) => <span key={cell}>{cell}</span>)}</div>)}</div><div className="memoryless-curve"><div className="curve-top"><span>剩余等待分布</span><label>显示固定间隔对照<Switch checked={showFailure} onCheckedChange={setShowFailure} /></label></div><svg viewBox="0 0 340 180"><path d="M42 18V150H318" fill="none" stroke="currentColor" strokeWidth="1.5" /><path d="M42 25 C 95 65, 160 110, 318 142" fill="none" stroke="#6699c8" strokeWidth="4" /><text x="254" y="125" fill="#6699c8" fontSize="12">指数：无记忆</text>{showFailure && <><path d="M42 25H190L300 150" fill="none" stroke="#ef7d88" strokeWidth="4" /><text x="198" y="46" fill="#ef7d88" fontSize="12">固定间隔：会失效</text></>}<text x="8" y="28" fontSize="11">P</text><text x="306" y="169" fontSize="11">t</text><path d="M42 150H318" strokeDasharray="3 5" stroke="currentColor" opacity=".2" /></svg><p>{showFailure ? '固定间隔下，等得越久，距离下一班越近；条件分布显然会改变。' : '指数曲线的高度按相同比例衰减；平移起点，形状不变。'}</p></div></div></div>
    <a className="next-chapter-link" href="#lab"><RouteRibbon /><span><FlaskConical size={19} />读到这里，该亲手验证了</span><strong>进入六线集章实验台<ArrowDown size={18} /></strong></a>
  </div></section>;
}
