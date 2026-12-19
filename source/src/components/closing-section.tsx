'use client';

import { useEffect, useState } from 'react';
import { ArrowUp, BusFront, Check, ExternalLink, FlaskConical, RotateCcw, Share2, Sparkles, X } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import type { BusLine } from '@/lib/probability';
import { expectedCollectionTime, formatNumber } from '@/lib/probability';
import { drawShareCard, SHARE_CARD_HEIGHT, SHARE_CARD_WIDTH } from '@/lib/share-card';
import { RouteRibbon, SectionHeading } from '@/components/probability-visuals';
import { QuizBlock } from '@/components/quiz-block';
import { useGame } from '@/components/game-context';

const qas = [
  { q: '泊松到达在现实公交中真的成立吗？', a: '它适合描述大量独立、近似恒定强度的随机到达。真实公交更受时刻表、调度与高峰影响，所以通常只是某段时间内的近似。可以用到站记录做间隔分布检验，而不是默认成立。' },
  { q: '检查悖论是在说“平均等待一定比发车间隔长”吗？', a: '不是。它比较的是随机选间隔与随机选时刻所看到的间隔长度。固定间隔下，随机到站平均仍等半个间隔；波动越大，长度偏倚带来的差异通常越明显。' },
  { q: '只告诉我每条线路的频率相同，能用哪个公式？', a: '若六种类型每次等概率且抽取独立，就能用 E[T]=nHₙ。若只知道总频率，却不知道各线路分配，不能唯一确定不等概率下的期望。' },
  { q: '等得越久，剩余等待真的完全不变吗？', a: '仅在指数等待模型中成立，而且说的是整个条件分布不变，不是每一次实际等待都相同。固定发车间隔、老化设备等场景会呈现不同规律。' },
  { q: '如果一次同时来多班，还能集章吗？', a: '当然可以，但模型要改成“一次到站的线路集合”。若同到线路都能盖章，一天就可能获得多枚，单日单抽的转移与期望公式需要相应修改。' },
];

export function ClosingSection({ lines, collected, onReplay }: { lines: BusLine[]; collected: Set<number>; onReplay: () => void }) {
  const [shareState, setShareState] = useState('');
  const [shareCard, setShareCard] = useState<string | null>(null);
  const { settled, hits, bestStreak, dispatch } = useGame();
  const dispatchDone = Object.values(dispatch).filter(Boolean).length;
  const expectation = expectedCollectionTime(lines.map((line) => line.lambda));
  const summary = `我在概率站台用 ${formatNumber(expectation, 2)} 天的理论期望，理解了随机到达与优惠券收集。随机性有结构，结构可被计算，但结构有边界。`;
  const createCanvas = async () => {
    const canvas = document.createElement('canvas'); canvas.width = SHARE_CARD_WIDTH; canvas.height = SHARE_CARD_HEIGHT;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('浏览器不支持 Canvas');
    await drawShareCard(context, lines, collected, expectation, { settled, hits, bestStreak, dispatchDone });
    return canvas;
  };
  const generateShareCard = async () => {
    try {
      const canvas = await createCanvas();
      setShareCard(canvas.toDataURL('image/png'));
      setShareState('分享图已生成');
    }
    catch { setShareState('生成失败，请换用现代浏览器重试'); }
  };
  const share = async () => {
    try { if (navigator.share) await navigator.share({ title: '下一站，概率', text: summary }); else { await navigator.clipboard.writeText(summary); setShareState('分享文案已复制'); } }
    catch (error) { if (error instanceof Error && error.name !== 'AbortError') setShareState('暂时无法分享，可生成实验卡'); }
  };
  useEffect(() => {
    if (!shareCard) return;
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') setShareCard(null); };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [shareCard]);

  return <section className="closing-section section-space" id="closing"><div className="page-shell"><SectionHeading number="06" eyebrow="边界、回味与追问" title={<>模型会结束，<br />好奇心不必。</>} description="把实验带走之前，再确认一次：我学到的是结构，不是对现实的武断承诺。" />
    <div className="share-layout"><div className="share-quote-card"><RouteRibbon /><span className="quote-mark">“</span><blockquote>随机性有结构，<br />结构可被计算，<br /><em>但结构有边界。</em></blockquote><p>下一班无法预言，长久的规律却可以。</p><div className="share-parameters"><div><span>当前理论 E[T]</span><strong>{formatNumber(expectation, 2)} 天</strong></div><div><span>本次图鉴</span><strong>{collected.size} / 6</strong></div></div><div className="share-mini-lines">{lines.map((line) => <i key={line.id} style={{ backgroundColor: line.color, opacity: collected.has(line.id) ? 1 : 0.25 }}>{line.id + 1}</i>)}</div></div><div className="share-actions"><span><Sparkles size={20} />生成我的实验卡</span><h3>把这一页的思考，<br />压缩成一张图。</h3><p>分享图会写入当前六条 λ、理论期望、你的集章进度和手账战绩。所有绘制都在浏览器本地完成。</p><Button className="download-button" onClick={generateShareCard}><Sparkles size={18} />生成我的实验卡</Button><Button variant="outline" onClick={share}><Share2 size={17} />分享此刻的结论</Button>{shareState && <p className="share-status"><Check size={15} />{shareState}</p>}<small>无需上传实验数据，也不会保存你的浏览记录。</small></div></div>
    <QuizBlock />
    <div className="qa-section"><div className="closing-block-title"><span><FlaskConical size={18} />继续追问</span><h3>五个值得带走的问题</h3></div><Accordion type="single" collapsible>{qas.map((item, index) => <AccordionItem value={`qa-${index}`} key={item.q}><AccordionTrigger><span>Q{index + 1}</span><strong>{item.q}</strong></AccordionTrigger><AccordionContent><p>{item.a}</p></AccordionContent></AccordionItem>)}</Accordion></div>
    <div className="final-statement"><BusFront size={38} /><p>下一班车会来。<br /><strong>现在，你知道该怎样描述等待。</strong></p><a href="#play"><ArrowUp size={18} />回到站台</a></div>
    <footer className="site-footer"><RouteRibbon /><div className="footer-grid"><div><strong>下一站，概率</strong><p>一座公交站的六幕互动概率课。</p></div><div><span>内容参考</span><p>Feller《概率论及其应用》<br />Ross《概率模型导论》<br />经典优惠券收集与更新理论</p></div><div><span>诚实声明</span><p>历史卡为教学性概述，公式采用独立指数到达等理想假设；模拟结果每次不同，不构成现实公交预测。</p></div></div><div className="footer-bottom"><span>为每一个曾经等到怀疑人生的人而做。</span><div><Button variant="ghost" size="sm" onClick={onReplay}><RotateCcw size={15} />重看动画</Button><a href="#lab"><FlaskConical size={15} />回实验台</a></div></div><div className="footer-site-link"><span>在线访问</span><a href="https://fqs-coder.github.io/homework/" target="_blank" rel="noopener noreferrer">fqs-coder.github.io/homework <ExternalLink size={13} /></a></div></footer>
    {shareCard && (
      <div className="share-card-overlay" role="dialog" aria-modal="true" aria-labelledby="share-card-title" onClick={() => setShareCard(null)}>
        <div className="share-card-modal" onClick={(event) => event.stopPropagation()}>
          <div className="share-card-modal-head">
            <div><span>STATION CARD</span><h3 id="share-card-title">我的概率站台实验卡</h3></div>
            <button type="button" className="share-card-close" onClick={() => setShareCard(null)} aria-label="关闭分享图" autoFocus><X size={20} /></button>
          </div>
          <img src={shareCard} alt="我的概率站台实验卡：包含六条 λ、理论期望、集章进度和手账战绩" width={SHARE_CARD_WIDTH} height={SHARE_CARD_HEIGHT} />
        </div>
      </div>
    )}
  </div></section>;
}
