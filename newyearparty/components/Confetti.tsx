"use client";
import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";

export type ConfettiHandle = { burst: (opts?: { fireworks?: boolean; ms?: number }) => void };

type P = { x: number; y: number; vx: number; vy: number; life: number; c: string; r: number; conf: boolean; rot: number };
const COLORS = ["#ffcf3f", "#ff5fa8", "#b86cff", "#5ee0a0", "#fff4d6", "#6fd3ff"];

// Full-screen canvas for confetti rain and firework bursts. Does nothing with reduced motion.
export const Confetti = forwardRef<ConfettiHandle>(function Confetti(_props, ref) {
  const cv = useRef<HTMLCanvasElement>(null);
  const parts = useRef<P[]>([]);
  const raf = useRef(0);
  const until = useRef(0);
  const fw = useRef(false);

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  useImperativeHandle(ref, () => ({
    burst({ fireworks = true, ms = 3500 } = {}) {
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const c = cv.current; if (!c) return;
      const dpr = Math.min(2, devicePixelRatio || 1);
      c.width = innerWidth * dpr; c.height = innerHeight * dpr;
      const ctx = c.getContext("2d")!; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      for (let i = 0; i < 140; i++) parts.current.push({
        x: Math.random() * innerWidth, y: -20 - Math.random() * innerHeight * 0.6,
        vx: (Math.random() - 0.5) * 2.4, vy: 2 + Math.random() * 3.2, life: 1.8,
        c: COLORS[i % COLORS.length], r: 4 + Math.random() * 4, conf: true, rot: Math.random() * 6,
      });
      until.current = performance.now() + ms; fw.current = fireworks;
      let next = 0;
      cancelAnimationFrame(raf.current);
      const step = (now: number) => {
        ctx.clearRect(0, 0, innerWidth, innerHeight);
        if (fw.current && now < until.current && now > next) {
          const x = innerWidth * (0.12 + Math.random() * 0.76), y = innerHeight * (0.1 + Math.random() * 0.35);
          const col = COLORS[Math.floor(Math.random() * COLORS.length)];
          for (let i = 0; i < 64; i++) {
            const a = (Math.PI * 2 * i) / 64, s = 2 + Math.random() * 4.6;
            parts.current.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1, c: col, r: 2.4, conf: false, rot: 0 });
          }
          next = now + 330 + Math.random() * 380;
        }
        parts.current = parts.current.filter(p => p.life > 0 && p.y < innerHeight + 40);
        for (const p of parts.current) {
          p.x += p.vx; p.y += p.vy;
          if (p.conf) {
            p.vy += 0.015; p.rot += 0.12; p.life -= 0.004;
            ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.globalAlpha = Math.min(1, p.life);
            ctx.fillStyle = p.c; ctx.fillRect(-p.r, -p.r / 2.5, p.r * 2, p.r / 1.25); ctx.restore();
          } else {
            p.vy += 0.06; p.vx *= 0.985; p.life -= 0.014;
            ctx.globalAlpha = Math.max(0, p.life); ctx.fillStyle = p.c;
            ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
          }
        }
        ctx.globalAlpha = 1;
        if (now < until.current || parts.current.length) raf.current = requestAnimationFrame(step);
        else ctx.clearRect(0, 0, innerWidth, innerHeight);
      };
      raf.current = requestAnimationFrame(step);
    },
  }));

  return <canvas ref={cv} className="confetti" aria-hidden />;
});
