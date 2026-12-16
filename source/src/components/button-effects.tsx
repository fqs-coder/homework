'use client';

import { useEffect } from 'react';

const EXCLUDED_SELECTOR = 'button[role="switch"], button[role="checkbox"], button[role="radio"], button[role="slider"], .flip-card';

function eligible(el: Element | null): el is HTMLButtonElement {
  return el instanceof HTMLButtonElement && !el.matches(EXCLUDED_SELECTOR);
}

/**
 * Page-wide button interaction layer:
 * - hover float + directional gaze of the leading icon
 * - press scale/sink, release bounce (via data attributes, which React won't strip)
 * - click ripple rendered in a disposable fixed overlay
 */
export function ButtonEffects() {
  useEffect(() => {
    let active: HTMLButtonElement | null = null;
    const releaseTimers = new WeakMap<HTMLButtonElement, number>();

    const mark = (el: Element) => {
      if (eligible(el)) el.setAttribute('data-btn-fx', '');
      el.querySelectorAll<HTMLButtonElement>('button').forEach((btn) => {
        if (eligible(btn)) btn.setAttribute('data-btn-fx', '');
      });
    };

    document.querySelectorAll<HTMLButtonElement>('button').forEach((btn) => {
      if (eligible(btn)) btn.setAttribute('data-btn-fx', '');
    });

    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        mutation.addedNodes.forEach((node) => {
          if (node instanceof Element) mark(node);
        });
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });

    const release = (btn: HTMLButtonElement) => {
      if (!btn.hasAttribute('data-btn-pressing')) return;
      btn.removeAttribute('data-btn-pressing');
      btn.setAttribute('data-btn-releasing', '');
      const old = releaseTimers.get(btn);
      if (old) window.clearTimeout(old);
      const timer = window.setTimeout(() => {
        btn.removeAttribute('data-btn-releasing');
        releaseTimers.delete(btn);
      }, 380);
      releaseTimers.set(btn, timer);
    };

    const spawnRipple = (btn: HTMLButtonElement, clientX: number, clientY: number) => {
      const rect = btn.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const style = window.getComputedStyle(btn);
      const layer = document.createElement('div');
      layer.className = 'btn-ripple-layer';
      layer.style.left = `${rect.left}px`;
      layer.style.top = `${rect.top}px`;
      layer.style.width = `${rect.width}px`;
      layer.style.height = `${rect.height}px`;
      layer.style.borderRadius = style.borderRadius;
      layer.style.color = style.color;
      const ripple = document.createElement('i');
      const x = Math.max(0, Math.min(rect.width, clientX - rect.left));
      const y = Math.max(0, Math.min(rect.height, clientY - rect.top));
      const radius = Math.hypot(Math.max(x, rect.width - x), Math.max(y, rect.height - y));
      ripple.style.left = `${x}px`;
      ripple.style.top = `${y}px`;
      ripple.style.setProperty('--ripple-scale', String(Math.max(1, (radius * 2) / 16)));
      layer.appendChild(ripple);
      document.body.appendChild(layer);
      window.setTimeout(() => layer.remove(), 360);
    };

    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      const target = event.target instanceof Element ? event.target.closest('button') : null;
      if (!eligible(target) || target.disabled) return;
      if (active && active !== target) release(active);
      active = target;
      target.removeAttribute('data-btn-releasing');
      target.setAttribute('data-btn-pressing', '');
      try {
        target.setPointerCapture(event.pointerId);
      } catch {
        /* pointer capture is best-effort; click still works without it */
      }
      spawnRipple(target, event.clientX, event.clientY);
    };

    const onPointerUp = () => {
      if (active) release(active);
      active = null;
    };

    const onPointerMove = (event: PointerEvent) => {
      const target = event.target instanceof Element ? event.target.closest('button') : null;
      if (!eligible(target)) return;
      const rect = target.getBoundingClientRect();
      if (rect.width === 0) return;
      const x = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width) * 2 - 1));
      target.style.setProperty('--gaze', x.toFixed(3));
    };

    const onPointerOut = (event: PointerEvent) => {
      const target = event.target instanceof Element ? event.target.closest('button') : null;
      if (!eligible(target)) return;
      const next = event.relatedTarget;
      if (next instanceof Node && target.contains(next)) return;
      target.style.setProperty('--gaze', '0');
    };

    document.addEventListener('pointerdown', onPointerDown, { passive: true });
    document.addEventListener('pointerup', onPointerUp, { passive: true });
    document.addEventListener('pointercancel', onPointerUp, { passive: true });
    document.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('pointerout', onPointerOut, { passive: true });

    return () => {
      observer.disconnect();
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('pointerup', onPointerUp);
      document.removeEventListener('pointercancel', onPointerUp);
      document.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerout', onPointerOut);
    };
  }, []);

  return null;
}
