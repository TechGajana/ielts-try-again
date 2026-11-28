'use client';

import { useEffect, useRef, useState } from 'react';
import './cursor.css';

type CursorState = 'default' | 'click' | 'link' | 'view' | 'explore' | 'drag';

const STATE_LABELS: Record<CursorState, string> = {
  default: '',
  click: 'CLICK',
  link: '',
  view: 'VIEW',
  explore: 'EXPLORE',
  drag: 'DRAG',
};

export default function CustomCursor() {
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const [cursorState, setCursorState] = useState<CursorState>('default');
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const finePointer = window.matchMedia('(pointer: fine) and (hover: hover)');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!finePointer.matches || reduced.matches) return;

    document.documentElement.classList.add('has-custom-cursor');

    let mouseX = -100;
    let mouseY = -100;
    let ringX = -100;
    let ringY = -100;
    let raf = 0;

    const resolveTargetState = (target: EventTarget | null): CursorState => {
      if (!(target instanceof Element)) return 'default';
      const custom = target.closest('[data-cursor]');
      if (custom) {
        const val = custom.getAttribute('data-cursor') as CursorState | null;
        if (val && val in STATE_LABELS) return val;
      }
      if (target.closest('button, [role="button"], [role="tab"]')) return 'click';
      if (target.closest('a')) return 'link';
      if (target.closest('img')) return 'view';
      return 'default';
    };

    const onMouseMove = (e: MouseEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      setVisible(true);
      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0)`;
      }
      setCursorState(resolveTargetState(e.target));
    };

    const onMouseLeave = () => setVisible(false);
    const onMouseEnter = () => setVisible(true);

    const tick = () => {
      ringX += (mouseX - ringX) * 0.16;
      ringY += (mouseY - ringY) * 0.16;
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${ringX}px, ${ringY}px, 0)`;
      }
      raf = requestAnimationFrame(tick);
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    document.addEventListener('mouseleave', onMouseLeave);
    document.addEventListener('mouseenter', onMouseEnter);
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      document.documentElement.classList.remove('has-custom-cursor');
      window.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseleave', onMouseLeave);
      document.removeEventListener('mouseenter', onMouseEnter);
    };
  }, []);

  return (
    <>
      <div
        ref={dotRef}
        aria-hidden="true"
        className="ta-cursor-dot"
        style={{
          opacity: visible && cursorState === 'default' ? 1 : visible && cursorState === 'link' ? 0.9 : 0,
        }}
      />
      <div
        ref={ringRef}
        aria-hidden="true"
        data-state={cursorState}
        className="ta-cursor-ring"
        style={{ opacity: visible ? 1 : 0 }}
      >
        <span className="ta-cursor-label">{STATE_LABELS[cursorState]}</span>
      </div>
    </>
  );
}
