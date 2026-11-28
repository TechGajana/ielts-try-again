'use client';

import { useEffect, useRef } from 'react';
import './cursor.css';

export default function CursorSplash() {
  const layerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const finePointer = window.matchMedia('(pointer: fine) and (hover: hover)');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!finePointer.matches || reduced.matches) return;

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const layer = layerRef.current;
      if (!layer) return;

      const x = e.clientX;
      const y = e.clientY;

      const burst = document.createElement('div');
      burst.style.position = 'fixed';
      burst.style.left = `${x}px`;
      burst.style.top = `${y}px`;
      burst.style.pointerEvents = 'none';

      const ring1 = document.createElement('span');
      ring1.className = 'ta-splash-ring';
      burst.appendChild(ring1);

      const ring2 = document.createElement('span');
      ring2.className = 'ta-splash-ring ta-splash-ring--outer';
      burst.appendChild(ring2);

      const particleCount = 7;
      for (let i = 0; i < particleCount; i++) {
        const angle = (Math.PI * 2 * i) / particleCount + (Math.random() - 0.5) * 0.35;
        const dist = 26 + Math.random() * 24;
        const p = document.createElement('span');
        p.className = 'ta-splash-particle';
        p.style.backgroundColor = i % 3 === 0 ? '#ffffff' : '#e0002a';
        p.style.boxShadow = i % 3 === 0 ? '0 0 0 1px rgba(224,0,42,0.45)' : 'none';
        p.style.setProperty('--tx', `${Math.cos(angle) * dist}px`);
        p.style.setProperty('--ty', `${Math.sin(angle) * dist}px`);
        burst.appendChild(p);
      }

      layer.appendChild(burst);
      window.setTimeout(() => {
        burst.remove();
      }, 900);
    };

    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, []);

  return <div ref={layerRef} aria-hidden="true" className="ta-splash-layer" />;
}
