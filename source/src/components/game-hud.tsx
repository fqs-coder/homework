'use client';

import { useState } from 'react';
import { NotebookPen, RotateCcw, X } from 'lucide-react';
import { useGame } from '@/components/game-context';
import { LINE_META } from '@/lib/probability';

export function GameHud() {
  const { hydrated, stamps, settled, hits, streak, bestStreak, bets, resetAll } = useGame();
  const [open, setOpen] = useState(false);
  if (!hydrated) return null;

  const recent = Object.entries(bets)
    .map(([id, bet]) => ({ id, ...bet }))
    .sort((a, b) => b.placedAt - a.placedAt)
    .slice(0, 5);

  return <div className={`game-hud ${open ? 'is-open' : ''}`}>
    <button type="button" className="game-hud-summary" onClick={() => setOpen((value) => !value)} aria-expanded={open} aria-controls="game-hud-panel">
      <span className="hud-icon">{open ? <X size={15} /> : <NotebookPen size={15} />}</span>
      <span className="hud-chip"><b>{stamps.size}</b>/6 章</span>
      <span className="hud-chip">押注 <b>{hits}</b>/{settled}</span>
      {streak >= 2 && <span className="hud-chip hud-streak">连击 ×{streak}</span>}
    </button>
    <div className="game-hud-panel" id="game-hud-panel">
      <div className="hud-title"><strong>站台手账</strong><small>进度只存在你自己的浏览器里</small></div>
      <div className="hud-stamps">{LINE_META.map((meta, index) => <span key={meta.name} className={stamps.has(index) ? 'lit' : ''} style={{ '--hud-color': meta.color } as React.CSSProperties}><i />{meta.name}</span>)}</div>
      <p className="hud-stats">押注 {settled} 次，猜中 {hits} 次{settled > 0 ? `（${Math.round((hits / settled) * 100)}%）` : ''}，最长连击 ×{bestStreak}。</p>
      {recent.length > 0 && <ul className="hud-bets">{recent.map((bet) => <li key={bet.id} className={bet.correct === null ? 'pending' : bet.correct ? 'right' : 'wrong'}><span>{bet.id.split(':')[0]}</span><b>{bet.correct === null ? '待揭晓' : bet.correct ? '猜中' : '没中'}</b></li>)}</ul>}
      <button type="button" className="hud-reset" onClick={() => { resetAll(); setOpen(false); }}><RotateCcw size={13} />清空手账，从头再玩</button>
    </div>
  </div>;
}
