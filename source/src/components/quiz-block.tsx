'use client';

import { useState } from 'react';
import { Award, Check, ChevronDown, CircleHelp, RotateCcw, X } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { useGame } from '@/components/game-context';

const questions = [
  { q: '指数等待已经持续了 s，剩余等待仍超过 t 的概率是什么？', options: ['P(T>t)', 'P(T>s+t)', '一定等于 1'], answer: 0, why: '无记忆性给出 P(T>s+t | T>s)=P(T>t)。' },
  { q: '六类奖券等概率，集齐的期望是多少？', options: ['6 次', '6H₆ = 14.7 次', '36 次'], answer: 1, why: '第 k 个新类型的期望等待为 n/(n-k+1)，求和得到 nHₙ。' },
  { q: '为什么随机时刻更容易落入长间隔？', options: ['长间隔出现次数更多', '长间隔占据更多时间长度', '公交故意如此'], answer: 1, why: '这是长度偏倚：被抽中的机会与间隔长度成正比。' },
  { q: '两条独立指数线路 λ₁=1、λ₂=3，1 号线先到的概率？', options: ['1/3', '1/4', '3/4'], answer: 1, why: '独立指数竞争中，胜率是 λ₁/(λ₁+λ₂)=1/4。' },
  { q: '真实公交严格每 10 分钟一班，等待是否具有无记忆性？', options: ['有', '没有', '仅早高峰有'], answer: 1, why: '等过 9 分钟后，几乎只需再等 1 分钟，剩余分布随已等待时间改变。' },
  { q: '不等概率下能否直接把每种概率代入 nHₙ？', options: ['可以', '不可以', '仅 n=6 可以'], answer: 1, why: 'nHₙ依赖均匀概率；不等情形要用包含–排除或尾概率积分。' },
  { q: '出金率 p=0.02，第一张金卡的期望抽数是多少？', options: ['2', '20', '50'], answer: 2, why: '几何分布首次成功的期望为 1/p=50。' },
  { q: '批量模拟均值与理论值不完全相等，说明公式错了吗？', options: ['一定错了', '不一定，样本均值本来会波动', '只要不相等就重算公式'], answer: 1, why: '有限样本存在抽样误差；增大样本量可观察稳定性。' },
  { q: 'E[T]=∫P(T>t)dt 适用于哪类随机变量？', options: ['非负随机变量', '只能用于正态分布', '只能取 0 或 1'], answer: 0, why: '尾概率积分是非负随机变量期望的通用表达。' },
  { q: '若一条线路越来越稀有，集齐期望通常怎样？', options: ['下降', '不变', '上升，长尾更明显'], answer: 2, why: '稀有类型成为瓶颈，尚未集齐的右尾变厚，期望上升。' },
  { q: '一次来了多班不同线路，最简单模型还完全适用吗？', options: ['完全适用', '需要修改“每天只抽一种”的口径', '概率论不再适用'], answer: 1, why: '可以扩展为一次获得多种类型，但不能沿用原来的单日单类转移。' },
  { q: '对模型边界最诚实的话是哪句？', options: ['公式永远正确', '现实太复杂，模型无用', '在假设适用时计算，偏离时修正模型'], answer: 2, why: '模型的价值来自可检验的近似，而不是无条件套用。' },
];

export function QuizBlock() {
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const { placeBet, revealBet, streak } = useGame();

  const pickQuiz = (index: number, optionIndex: number) => {
    setAnswers((value) => ({ ...value, [index]: optionIndex }));
    if (answers[index] === undefined) {
      placeBet(`quiz:${index}`, optionIndex);
      revealBet(`quiz:${index}`, optionIndex === questions[index].answer);
    }
  };
  const score = questions.reduce((sum, _, index) => sum + (answers[index] === questions[index].answer ? 1 : 0), 0);
  const answeredCount = Object.keys(answers).length;
  const allAnswered = answeredCount === questions.length;
  const verdict = score === questions.length ? '满分通关！你对等待与集卡的结构已经很有把握。' : score >= 9 ? '很扎实，剩下几题正好帮你补全模型边界。' : score >= 6 ? '基础已在，回看“课本”与“实验台”两幕会更快。' : '别急，回到开头三幕再逛一圈，直觉会更稳。';
  return <div className="quiz-section" id="quiz"><div className="closing-block-title"><span><CircleHelp size={18} />12 题小测验</span><h3>把直觉，变成可以带走的判断</h3><p>默认展开前三题。答完即时反馈，不搞排名。</p></div><div className="quiz-score"><Award size={23} /><span>当前得分</span><strong>{score}<small> / 12</small></strong><div><i style={{ width: `${answeredCount / 12 * 100}%` }} /></div><small>{allAnswered ? '已全部作答' : `已作答 ${answeredCount} 题`}</small>{streak >= 2 && <span className="quiz-streak">连击 ×{streak}</span>}{answeredCount > 0 && <button type="button" className="quiz-reset" onClick={() => setAnswers({})}><RotateCcw size={13} />重新作答</button>}</div>{allAnswered && <div className="quiz-done" role="status"><Check size={17} /><p>{verdict}</p></div>}<Accordion type="multiple" defaultValue={['q-0', 'q-1', 'q-2']} className="quiz-list">{questions.map((question, index) => { const answer = answers[index]; return <AccordionItem value={`q-${index}`} key={question.q} className="quiz-item"><AccordionTrigger><span className="quiz-number">{String(index + 1).padStart(2, '0')}</span><strong>{question.q}</strong><span className={`quiz-status ${answer === question.answer ? 'passed' : ''}`}>{answer === undefined ? '未答' : answer === question.answer ? '答对' : '再想'}</span><ChevronDown size={16} /></AccordionTrigger><AccordionContent><div className="quiz-options">{question.options.map((option, optionIndex) => <button key={option} className={answer === optionIndex ? optionIndex === question.answer ? 'right' : 'wrong' : ''} onClick={() => pickQuiz(index, optionIndex)}>{option}{answer === optionIndex && (optionIndex === question.answer ? <Check size={16} /> : <X size={16} />)}</button>)}</div>{answer !== undefined && <div className={`quiz-feedback ${answer === question.answer ? 'right' : ''}`}><strong>{answer === question.answer ? '回答正确' : '再想一步'}</strong><p>{question.why}</p>{answer !== question.answer && <Button size="sm" variant="outline" onClick={() => setAnswers((value) => { const next = { ...value }; delete next[index]; return next; })}>重新作答</Button>}</div>}</AccordionContent></AccordionItem>; })}</Accordion></div>;
}
