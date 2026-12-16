"use client";

import { useEffect, useRef } from "react";

type P = { x: number; y: number; vx: number; vy: number; life: number; hue: number; rocket?: boolean; ty?: number };

export default function Fireworks() {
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

    const ps: P[] = [];
    const launch = (x: number, ty: number) => {
      ps.push({ x, y: h, vx: (Math.random() - 0.5) * 1.5, vy: -(9 + Math.random() * 3), life: 1, hue: Math.random() * 360, rocket: true, ty });
    };
    const burst = (x: number, y: number, hue: number) => {
      const n = Math.round(70 * sizeMul);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2, s = (2 + Math.random() * 4) * sizeMul;
        ps.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1, hue: hue + Math.random() * 40 - 20 });
      }
    };
    let sizeMul = 1, hold = false, mx = w / 2, my = h * 0.4;
    const onDown = (e: PointerEvent) => { hold = true; mx = e.clientX; my = e.clientY; launch(e.clientX, e.clientY); };
    const onUp = () => { hold = false; };
    const onMove = (e: PointerEvent) => { mx = e.clientX; my = e.clientY; };
    const onWheel = (e: WheelEvent) => { sizeMul = Math.max(0.5, Math.min(3, sizeMul + e.deltaY * 0.0018)); };
    addEventListener("pointerdown", onDown);
    addEventListener("pointerup", onUp);
    addEventListener("pointermove", onMove, { passive: true });
    addEventListener("wheel", onWheel, { passive: true });
    let raf = 0, auto = 0;
    const tick = () => {
      auto++;
      if (auto % 55 === 0) launch(Math.random() * w, h * (0.2 + Math.random() * 0.4));
      if (hold && auto % 9 === 0) launch(mx + (Math.random() - 0.5) * 80, my);
      ctx.fillStyle = "rgba(4,5,10,0.22)"; ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = "lighter";
      for (let i = ps.length - 1; i >= 0; i--) {
        const p = ps[i];
        p.x += p.vx; p.y += p.vy;
        if (p.rocket) {
          p.vy += 0.12;
          if (p.vy >= 0 || (p.ty && p.y <= p.ty)) { burst(p.x, p.y, p.hue); ps.splice(i, 1); continue; }
        } else {
          p.vy += 0.06; p.vx *= 0.99; p.vy *= 0.99; p.life -= 0.012;
          if (p.life <= 0) { ps.splice(i, 1); continue; }
        }
        ctx.fillStyle = `hsla(${p.hue},90%,65%,${p.rocket ? 1 : p.life})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.rocket ? 2.5 : p.life * 2.6, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalCompositeOperation = "source-over";
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { removeEventListener("resize", resize); removeEventListener("pointerdown", onDown); removeEventListener("pointerup", onUp); removeEventListener("pointermove", onMove); removeEventListener("wheel", onWheel); cancelAnimationFrame(raf); };
  }, []);
  return <canvas ref={ref} className="absolute inset-0" style={{ touchAction: "none", background: "#04050a" }} />;
}
