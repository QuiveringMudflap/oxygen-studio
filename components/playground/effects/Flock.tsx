"use client";

import { useEffect, useRef } from "react";

// A flock of boids that swarm and swirl, fleeing or chasing the cursor.
export default function Flock() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    let w = 0, h = 0;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const resize = () => {
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      canvas.style.width = w + "px"; canvas.style.height = h + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const mouse = { x: w / 2, y: h / 2, down: false };
    let maxV = 3.4;
    window.addEventListener("pointermove", (e) => { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
    window.addEventListener("pointerdown", () => { mouse.down = true; });
    window.addEventListener("pointerup", () => { mouse.down = false; });
    window.addEventListener("wheel", (e) => { maxV = Math.max(1.2, Math.min(8, maxV + e.deltaY * 0.003)); }, { passive: true });

    const N = 220;
    const b = Array.from({ length: N }, () => ({
      x: Math.random() * w, y: Math.random() * h,
      vx: (Math.random() - 0.5) * 2, vy: (Math.random() - 0.5) * 2,
      hue: 190 + Math.random() * 140,
    }));

    let raf = 0;
    const tick = () => {
      ctx.fillStyle = "rgba(4,5,10,0.22)";
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < N; i++) {
        const p = b[i];
        let ax = 0, ay = 0, cx = 0, cy = 0, sx = 0, sy = 0, cnt = 0;
        for (let j = 0; j < N; j++) {
          if (i === j) continue;
          const dx = b[j].x - p.x, dy = b[j].y - p.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < 4000) {
            cx += b[j].x; cy += b[j].y;
            ax += b[j].vx; ay += b[j].vy;
            if (d2 < 500) { sx -= dx; sy -= dy; }
            cnt++;
          }
        }
        if (cnt > 0) {
          p.vx += ((cx / cnt - p.x) * 0.0008) + (ax / cnt - p.vx) * 0.03 + sx * 0.0008;
          p.vy += ((cy / cnt - p.y) * 0.0008) + (ay / cnt - p.vy) * 0.03 + sy * 0.0008;
        }
        // cursor: flee normally, attract while pressed
        const mdx = mouse.x - p.x, mdy = mouse.y - p.y;
        const md = Math.hypot(mdx, mdy) + 0.001;
        if (md < 220) {
          const dir = mouse.down ? 1 : -1;
          const f = (1 - md / 220) * 0.6 * dir;
          p.vx += (mdx / md) * f;
          p.vy += (mdy / md) * f;
        }
        const sp = Math.hypot(p.vx, p.vy);
        if (sp > maxV) { p.vx = (p.vx / sp) * maxV; p.vy = (p.vy / sp) * maxV; }
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0) p.x += w; if (p.x > w) p.x -= w;
        if (p.y < 0) p.y += h; if (p.y > h) p.y -= h;

        const ang = Math.atan2(p.vy, p.vx);
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(ang);
        ctx.fillStyle = `hsla(${p.hue},90%,68%,0.9)`;
        ctx.beginPath();
        ctx.moveTo(7, 0); ctx.lineTo(-5, 3.5); ctx.lineTo(-5, -3.5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      window.removeEventListener("resize", resize);
      cancelAnimationFrame(raf);
    };
  }, []);
  return <canvas ref={ref} className="absolute inset-0" style={{ touchAction: "none" }} />;
}
