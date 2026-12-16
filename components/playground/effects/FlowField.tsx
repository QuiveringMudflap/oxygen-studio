"use client";

import { useEffect, useRef } from "react";

export default function FlowField() {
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
      ctx.fillStyle = "#04050a"; ctx.fillRect(0, 0, w, h);
    };
    resize(); addEventListener("resize", resize);
    const mouse = { x: -1e3, y: -1e3 };
    let burst = false, hold = false, spd = 1;
    addEventListener("pointermove", (e) => { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
    const down = () => { burst = true; hold = true; };
    const up = () => { hold = false; };
    const wheel = (e: WheelEvent) => { spd = Math.max(0.3, Math.min(3, spd + e.deltaY * 0.0016)); };
    addEventListener("pointerdown", down); addEventListener("pointerup", up); addEventListener("wheel", wheel, { passive: true });

    const P = 900;
    const ps = Array.from({ length: P }, () => ({
      x: Math.random() * w, y: Math.random() * h, hue: 190 + Math.random() * 140,
    }));
    let tm = 0, raf = 0;
    const noise = (x: number, y: number, t: number) =>
      Math.sin(x * 0.0025 + t) + Math.cos(y * 0.0025 - t * 0.8) + Math.sin((x + y) * 0.0016 + t * 0.5);
    const tick = () => {
      tm += 0.004;
      ctx.fillStyle = "rgba(4,5,10,0.06)"; ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = "lighter";
      const burstFlag = burst; burst = false;
      for (const p of ps) {
        const a = noise(p.x, p.y, tm) * 1.4;
        let vx = Math.cos(a) * 1.6 * spd, vy = Math.sin(a) * 1.6 * spd;
        const dx = p.x - mouse.x, dy = p.y - mouse.y, d = Math.hypot(dx, dy);
        if (d < 140) { vx += (dx / (d + 1)) * 3; vy += (dy / (d + 1)) * 3; }
        if (hold && d < 360) { vx += (-dy / (d + 1)) * 4; vy += (dx / (d + 1)) * 4; } // swirl
        if (burstFlag && d < 500) { vx += (dx / (d + 1)) * 22; vy += (dy / (d + 1)) * 22; }
        const nx = p.x + vx, ny = p.y + vy;
        ctx.strokeStyle = `hsla(${p.hue},90%,65%,0.5)`;
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(nx, ny); ctx.stroke();
        p.x = nx; p.y = ny;
        if (p.x < 0 || p.x > w || p.y < 0 || p.y > h) { p.x = Math.random() * w; p.y = Math.random() * h; }
      }
      ctx.globalCompositeOperation = "source-over";
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { removeEventListener("resize", resize); cancelAnimationFrame(raf); };
  }, []);
  return <canvas ref={ref} className="absolute inset-0" style={{ touchAction: "none" }} />;
}
