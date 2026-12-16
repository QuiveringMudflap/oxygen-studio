"use client";

import { useEffect, useRef } from "react";

export default function GravityBalls() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    let w = 0, h = 0;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const resize = () => {
      w = innerWidth; h = innerHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      canvas.style.width = w + "px"; canvas.style.height = h + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize(); addEventListener("resize", resize);

    type B = { x: number; y: number; vx: number; vy: number; r: number; hue: number };
    const balls: B[] = Array.from({ length: 18 }, () => ({
      x: Math.random() * w, y: Math.random() * h * 0.5,
      vx: (Math.random() - 0.5) * 6, vy: 0,
      r: 18 + Math.random() * 34, hue: 190 + Math.random() * 150,
    }));
    let drag: B | null = null;
    let holding = false;
    const mouse = { x: 0, y: 0, px: 0, py: 0 };
    const onDown = (e: PointerEvent) => {
      mouse.x = e.clientX; mouse.y = e.clientY;
      drag = balls.find((b) => Math.hypot(b.x - mouse.x, b.y - mouse.y) < b.r) || null;
      holding = true;
    };
    const onMove = (e: PointerEvent) => { mouse.px = mouse.x; mouse.py = mouse.y; mouse.x = e.clientX; mouse.y = e.clientY; };
    const onUp = () => {
      if (drag) { drag.vx = (mouse.x - mouse.px) * 1.4; drag.vy = (mouse.y - mouse.py) * 1.4; }
      drag = null; holding = false;
    };
    let grav = 0.5;
    const onWheel = (e: WheelEvent) => { grav = Math.max(-0.6, Math.min(1.6, grav + e.deltaY * 0.0016)); };
    addEventListener("pointerdown", onDown);
    addEventListener("pointermove", onMove, { passive: true });
    addEventListener("pointerup", onUp);
    addEventListener("wheel", onWheel, { passive: true });

    let raf = 0;
    const tick = () => {
      ctx.clearRect(0, 0, w, h);
      for (const b of balls) {
        if (b === drag) { b.x = mouse.x; b.y = mouse.y; b.vx = 0; b.vy = 0; }
        else {
          if (holding) { const dx = mouse.x - b.x, dy = mouse.y - b.y, d = Math.hypot(dx, dy) + 1; b.vx += (dx / d) * 1.6; b.vy += (dy / d) * 1.6; }
          b.vy += grav; b.x += b.vx; b.y += b.vy; b.vx *= 0.995;
          if (b.y + b.r > h) { b.y = h - b.r; b.vy *= -0.72; b.vx *= 0.9; }
          if (b.x - b.r < 0) { b.x = b.r; b.vx *= -0.8; }
          if (b.x + b.r > w) { b.x = w - b.r; b.vx *= -0.8; }
        }
      }
      // simple collisions
      for (let i = 0; i < balls.length; i++) for (let j = i + 1; j < balls.length; j++) {
        const a = balls[i], c = balls[j];
        const dx = c.x - a.x, dy = c.y - a.y, d = Math.hypot(dx, dy), min = a.r + c.r;
        if (d < min && d > 0) {
          const o = (min - d) / 2, nx = dx / d, ny = dy / d;
          a.x -= nx * o; a.y -= ny * o; c.x += nx * o; c.y += ny * o;
          const va = a.vx * nx + a.vy * ny, vb = c.vx * nx + c.vy * ny;
          a.vx += (vb - va) * nx; a.vy += (vb - va) * ny;
          c.vx += (va - vb) * nx; c.vy += (va - vb) * ny;
        }
      }
      for (const b of balls) {
        const g = ctx.createRadialGradient(b.x - b.r * 0.3, b.y - b.r * 0.3, b.r * 0.1, b.x, b.y, b.r);
        g.addColorStop(0, `hsl(${b.hue},90%,75%)`); g.addColorStop(1, `hsl(${b.hue},80%,45%)`);
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      removeEventListener("resize", resize); removeEventListener("pointerdown", onDown);
      removeEventListener("pointermove", onMove); removeEventListener("pointerup", onUp);
      removeEventListener("wheel", onWheel);
      cancelAnimationFrame(raf);
    };
  }, []);
  return <canvas ref={ref} className="absolute inset-0" style={{ touchAction: "none", background: "#04050a" }} />;
}
