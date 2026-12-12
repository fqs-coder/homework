'use client';

import { useEffect, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { ArrowDown, BusFront, RotateCcw, Sparkles } from 'lucide-react';
import type { BusLine } from '@/lib/probability';

export function BusIllustration({ color = '#ef7d88', className = '' }: { color?: string; className?: string }) {
  return <svg className={className} viewBox="0 0 240 150" role="img" aria-label="一辆圆润的公交车">
    <ellipse cx="122" cy="132" rx="93" ry="8" fill="#24332f" opacity=".09" />
    <path d="M37 35Q39 16 61 15h116q24 0 28 25l6 69q1 16-16 16H43q-17 0-16-17z" fill={color} stroke="#24332f" strokeWidth="3" />
    <path d="M47 34q2-9 14-9h112q14 0 16 12l4 37H43z" fill="#e9f5ef" stroke="#24332f" strokeWidth="3" />
    <path d="M91 25v49M143 25v49M43 83h151" stroke="#24332f" strokeWidth="3" />
    <rect x="54" y="91" width="30" height="10" rx="5" fill="#fff5cf" /><rect x="161" y="91" width="30" height="10" rx="5" fill="#fff5cf" />
    <circle cx="66" cy="122" r="16" fill="#24332f" /><circle cx="66" cy="122" r="7" fill="#fff9ef" /><circle cx="173" cy="122" r="16" fill="#24332f" /><circle cx="173" cy="122" r="7" fill="#fff9ef" />
    <path d="M102 96q18 14 36 0" fill="none" stroke="#24332f" strokeWidth="3" strokeLinecap="round" /><rect x="104" y="85" width="32" height="13" rx="6" fill="#fff9ef" opacity=".8" />
  </svg>;
}

export function RouteRibbon({ className = '' }: { className?: string }) {
  return <div className={`route-ribbon ${className}`} aria-hidden="true">{['#ef7d88', '#e9a23b', '#63a88f', '#6699c8', '#9277b8', '#ee9b73'].map((color) => <span key={color} style={{ backgroundColor: color }} />)}</div>;
}

export function SectionHeading({ number, eyebrow, title, description, align = 'left' }: { number: string; eyebrow: string; title: ReactNode; description: string; align?: 'left' | 'center' }) {
  return <div className={`section-heading ${align === 'center' ? 'center-heading' : ''}`}><div className="section-kicker"><span>{number}</span>{eyebrow}</div><h2>{title}</h2><p>{description}</p></div>;
}

export function MiniBarChart({ values, color = '#63a88f', labels }: { values: number[]; color?: string; labels?: string[] }) {
  const max = Math.max(...values, 1);
  const [grown, setGrown] = useState(false);
  useEffect(() => {
    setGrown(false);
    const id = window.requestAnimationFrame(() => setGrown(true));
    return () => window.cancelAnimationFrame(id);
  }, [values]);
  return <div className="mini-bar-chart" aria-label="模拟结果柱状图">{values.map((value, index) => <div className="mini-bar-column" key={index}><span className="mini-bar-value">{value}</span><div className="mini-bar-track"><i style={{ height: grown ? `${Math.max(3, (value / max) * 100)}%` : '0%', backgroundColor: color }} /></div><small>{labels?.[index] ?? index}</small></div>)}</div>;
}

export function OpeningScene({ lines, onClose }: { lines: BusLine[]; onClose: () => void }) {
  const [visible, setVisible] = useState(true);
  const [busVisible, setBusVisible] = useState(false);
  const [collected, setCollected] = useState(0);
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const arrivals = reduced ? [] : [900, 1900, 2900].map((delay) => window.setTimeout(() => {
      setCollected((value) => Math.min(6, value + 1));
    }, delay));
    const busTimer = window.setTimeout(() => setBusVisible(true), reduced ? 0 : 700);
    const closeTimer = window.setTimeout(() => setVisible(false), reduced ? 300 : 4500);
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => { arrivals.forEach(window.clearTimeout); window.clearTimeout(busTimer); window.clearTimeout(closeTimer); window.removeEventListener('keydown', onKey); };
  }, [lines, onClose]);
  if (!visible) return null;
  return <div className="opening-scene" role="dialog" aria-modal="true" aria-label="开场动画：奶油站台">
    <button className="opening-skip" onClick={onClose}>跳过动画</button><div className="opening-cloud cloud-one" /><div className="opening-cloud cloud-two" />
    <div className="opening-copy"><span className="opening-overline">一座站台 · 六条线路 · 一堂概率课</span><h1>下一班，<br /><span>会是谁？</span></h1><p>有些等待，比你以为的更有结构。</p></div>
    <div className="opening-world"><div className="station-sign"><BusFront size={22} /><span>概率路</span><small>PROBABILITY RD.</small></div><div className="waiting-person"><i /><b /><span /></div><div className="probability-bubble"><span>6</span><strong>P = 0.3</strong><span>4</span></div><div className={`opening-bus ${busVisible ? 'bus-is-coming' : ''}`}><BusIllustration /></div><div className="opening-road"><span /><span /><span /><span /></div></div>
    <div className="opening-bottom"><span>已经偶遇 {collected} 条线路</span><button onClick={onClose}>走进站台 <ArrowDown size={17} /></button></div><div className="opening-progress"><span /></div>
  </div>;
}

export function ReplayOpening({ onReplay }: { onReplay: () => void }) {
  return <button className="text-button" onClick={onReplay}><RotateCcw size={15} />再等一班</button>;
}

export function Confetti({ show }: { show: boolean }) {
  if (!show) return null;
  return <div className="confetti" aria-hidden="true">{Array.from({ length: 18 }, (_, index) => <i key={index} style={{ '--i': index, '--x': `${(index * 37) % 100}%` } as CSSProperties} />)}<span><Sparkles size={18} />六线集齐！</span></div>;
}
