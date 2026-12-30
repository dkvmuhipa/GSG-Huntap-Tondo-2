import React, { useEffect, useRef, useState } from 'react';
import { useInView, useReducedMotion } from 'motion/react';

interface AnimatedRupiahProps {
  value: number;
  className?: string;
  durationMs?: number;
}

export default function AnimatedRupiah({
  value,
  className = '',
  durationMs = 750,
}: AnimatedRupiahProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true, amount: 'some' });
  const prefersReduced = useReducedMotion();
  const target = Math.floor(Number(value) || 0);
  const [displayValue, setDisplayValue] = useState(prefersReduced ? target : 0);

  useEffect(() => {
    if (!isInView) return;
    if (prefersReduced) {
      setDisplayValue(target);
      return;
    }

    let rafId = 0;
    const startTime = performance.now();
    const startValue = displayValue;
    const delta = target - startValue;

    if (delta === 0) {
      setDisplayValue(target);
      return;
    }

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplayValue(Math.round(startValue + delta * eased));
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isInView, target, prefersReduced, durationMs]);

  return (
    <span ref={ref} className={className}>
      Rp {displayValue.toLocaleString('id-ID')}
    </span>
  );
}
