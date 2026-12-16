"use client";

import { useEffect, useRef } from "react";

const K = 70;

export default function SoftBody() {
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

    let cx = w / 2, cy = h / 2, rest = 150;
    const px = new Float32Array(K), py = new Float32Array(K), ox = new Float32Array(K), oy = new Float32Array(K);
    for (let i = 0; i < K; i++) {
      const a = (i / K) * Math.PI * 2;
      px[i] = cx + Math.cos(a) * rest; py[i] = cy + Math.sin(a) * rest;
      ox[i] = px[i]; oy[i] = py[i];
    }
    const mouse = { x: cx, y: cy, down: false };
    const onMove = (e: PointerEvent) => { mouse.x = e.clientX; mouse.y = e.clientY; };
    const onDown = (e: PointerEvent) => {
      mouse.down = true; mouse.x = e.clientX; mouse.y = e.clientY;
      // poke: impulse outward from blob center
      for (let i = 0; i < K; i++) {
        const dx = px[i] - cx, dy = py[i] - cy, d = Math.hypot(dx, dy) + 0.001;
        const near = Math.hypot(px[i] - e.clientX, py[i] - e.clientY) < 160 ? 1.8 : 0.6;
        px[i] += (dx / d) * 26 * near;
      }
    };
    const onUp = () => { mouse.down = false; };
    const onWheel = (e: WheelEvent) => { rest = Math.max(70, Math.min(280, rest - e.deltaY * 0.12)); };
    addEventListener("pointermove", onMove, { passive: true });
    addEventListener("pointerdown", onDown);
    addEventListener("pointerup", onUp);
    addEventListener("wheel", onWheel, { passive: true });

    let raf = 0, hue = 280;
    const tick = () => {
      ctx.fillStyle = "rgba(4,5,10,0.3)"; ctx.fillRect(0, 0, w, h);
      hue = (hue + 0.3) % 360;
      cx += (w / 2 - cx) * 0.01; cy += (h / 2 - cy) * 0.01;
      // verlet integrate
      for (let i = 0; i < K; i++) {
        const vx = (px[i] - ox[i]) * 0.96, vy = (py[i] - oy[i]) * 0.96;
        ox[i] = px[i]; oy[i] = py[i];
        px[i] += vx; py[i] += vy;
      }
      // grab nearest while holding
      if (mouse.down) {
        let best = 0, bd = 1e9;
        for (let i = 0; i < K; i++) { const d = Math.hypot(px[i] - mouse.x, py[i] - mouse.y); if (d < bd) { bd = d; best = i; } }
        px[best] += (mouse.x - px[best]) * 0.4; py[best] += (mouse.y - py[best]) * 0.4;
      }
      // constraints
      for (let it = 0; it < 4; it++) {
        for (let i = 0; i < K; i++) {
          const a = (i / K) * Math.PI * 2;
          const tx = cx + Math.cos(a) * rest, ty = cy + Math.sin(a) * rest;
          px[i] += (tx - px[i]) * 0.06; py[i] += (ty - py[i]) * 0.06; // shape memory
          const j = (i + 1) % K;
          const dx = px[j] - px[i], dy = py[j] - py[i], d = Math.hypot(dx, dy) + 0.001;
          const target = (2 * Math.PI * rest) / K;
          const diff = (d - target) / d * 0.5;
          px[i] += dx * diff * 0.5; py[i] += dy * diff * 0.5;
          px[j] -= dx * diff * 0.5; py[j] -= dy * diff * 0.5;
        }
      }
      // draw blob
      ctx.beginPath();
      ctx.moveTo((px[0] + px[K - 1]) / 2, (py[0] + py[K - 1]) / 2);
      for (let i = 0; i < K; i++) {
        const j = (i + 1) % K;
        ctx.quadraticCurveTo(px[i], py[i], (px[i] + px[j]) / 2, (py[i] + py[j]) / 2);
      }
      ctx.closePath();
      const g = ctx.createRadialGradient(cx, cy, 10, cx, cy, rest * 1.4);
      g.addColorStop(0, `hsla(${hue},90%,70%,0.95)`);
      g.addColorStop(1, `hsla(${(hue + 60) % 360},90%,50%,0.5)`);
      ctx.fillStyle = g; ctx.shadowColor = `hsl(${hue},90%,60%)`; ctx.shadowBlur = 40;
      ctx.fill(); ctx.shadowBlur = 0;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      removeEventListener("resize", resize); removeEventListener("pointermove", onMove);
      removeEventListener("pointerdown", onDown); removeEventListener("pointerup", onUp);
      removeEventListener("wheel", onWheel); cancelAnimationFrame(raf);
    };
  }, []);
  return <canvas ref={ref} className="absolute inset-0" style={{ touchAction: "none", background: "#04050a" }} />;
}
