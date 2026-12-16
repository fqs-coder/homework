'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { BusFront, Menu, X } from 'lucide-react';
import { DEFAULT_LAMBDAS, makeLines } from '@/lib/probability';
import { OpeningScene } from '@/components/probability-visuals';
import { IntroSection } from '@/components/intro-scenes';
import { HistorySection } from '@/components/history-section';
import { TextbookSection } from '@/components/textbook-section';
import { LabSection } from '@/components/lab-section';
import { ExtendedLab } from '@/components/extended-lab';
import { ClosingSection } from '@/components/closing-section';
import { GameProvider, useGame } from '@/components/game-context';
import { GameHud } from '@/components/game-hud';
import { ButtonEffects } from '@/components/button-effects';

const chapters = [
  { id: 'play', label: '先玩', number: '01' },
  { id: 'history', label: '历史', number: '02' },
  { id: 'textbook', label: '课本', number: '03' },
  { id: 'lab', label: '实验台', number: '04' },
  { id: 'extra', label: '延伸', number: '05' },
  { id: 'closing', label: '回味', number: '06' },
];

export function ProbabilityPage() {
  return <GameProvider><ProbabilitySite /></GameProvider>;
}

function ProbabilitySite() {
  const { stamps, addStamp, clearStamps } = useGame();
  const [lambdas, setLambdas] = useState<number[]>(DEFAULT_LAMBDAS);
  const lines = useMemo(() => makeLines(lambdas), [lambdas]);
  const [opening, setOpening] = useState(true);
  const [openingKey, setOpeningKey] = useState(0);
  const [active, setActive] = useState('play');
  const [progress, setProgress] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const onArrival = useCallback((id: number) => addStamp(id), [addStamp]);
  const onReset = useCallback(() => clearStamps(), [clearStamps]);
  const onCloseOpening = useCallback(() => setOpening(false), []);
  const onLambdaChange = useCallback((id: number, value: number) => setLambdas((current) => current.map((lambda, index) => index === id ? value : lambda)), []);
  const replay = useCallback(() => { setOpening(true); setOpeningKey((value) => value + 1); window.scrollTo({ top: 0, behavior: 'smooth' }); }, []);

  useEffect(() => {
    const update = () => { const height = document.documentElement.scrollHeight - window.innerHeight; setProgress(height > 0 ? window.scrollY / height * 100 : 0); };
    update(); window.addEventListener('scroll', update, { passive: true }); window.addEventListener('resize', update);
    const observer = new IntersectionObserver((entries) => { const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]; if (visible) setActive(visible.target.id); }, { rootMargin: '-25% 0px -60% 0px', threshold: [0, 0.1, 0.3] });
    chapters.forEach((chapter) => { const element = document.getElementById(chapter.id); if (element) observer.observe(element); });
    return () => { window.removeEventListener('scroll', update); window.removeEventListener('resize', update); observer.disconnect(); };
  }, []);

  return <div className="probability-site"><a className="skip-link" href="#play">跳到正文</a>{opening && <OpeningScene key={openingKey} lines={lines} onClose={onCloseOpening} />}
    <header className="site-header"><div className="header-inner"><a className="site-logo" href="#play"><span><BusFront size={21} /></span><div><strong>下一站，概率</strong><small>THE NEXT BUS</small></div></a><nav className={menuOpen ? 'open' : ''} aria-label="章节导航">{chapters.map((chapter) => <a key={chapter.id} href={`#${chapter.id}`} className={active === chapter.id ? 'active' : ''} onClick={() => setMenuOpen(false)}><span>{chapter.number}</span>{chapter.label}</a>)}</nav><a className="header-lab-link" href="#lab">去做实验<span>↗</span></a><button className="mobile-menu" onClick={() => setMenuOpen((value) => !value)} aria-expanded={menuOpen} aria-label={menuOpen ? '关闭章节导航' : '打开章节导航'}>{menuOpen ? <X /> : <Menu />}</button></div><div className="read-progress"><i style={{ width: `${progress}%` }} /></div></header>
    <main><IntroSection lines={lines} collected={stamps} onArrival={onArrival} onReset={onReset} onReplayOpening={replay} /><HistorySection /><TextbookSection lines={lines} onLambdaChange={onLambdaChange} /><LabSection lines={lines} collected={stamps} onLambdaChange={onLambdaChange} onArrival={onArrival} onReset={onReset} /><ExtendedLab /><ClosingSection lines={lines} collected={stamps} onReplay={replay} /></main>
    <GameHud />
    <ButtonEffects />
  </div>;
}
