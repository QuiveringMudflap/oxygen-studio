"use client";

import { useEffect, useRef } from "react";

export default function Worm() {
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
    const mouse = { x: w / 2, y: h / 2 };
    let thick = 1, flash = 0, hold = false;
    addEventListener("pointermove", (e) => { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
    const down = () => { flash = 1; hold = true; };
    const up = () => { hold = false; };
    const wheel = (e: WheelEvent) => { thick = Math.max(0.4, Math.min(2.6, thick + e.deltaY * 0.0018)); };
    addEventListener("pointerdown", down); addEventListener("pointerup", up); addEventListener("wheel", wheel, { passive: true });

    const SEG = 60;
    const seg = Array.from({ length: SEG }, () => ({ x: w / 2, y: h / 2 }));
    let raf = 0, tm = 0;
    const tick = () => {
      tm += 0.05;
      ctx.fillStyle = "rgba(4,5,10,0.25)"; ctx.fillRect(0, 0, w, h);
      flash *= 0.92;
      const follow = hold ? 0.7 : 0.5;
      seg[0].x += (mouse.x - seg[0].x) * 0.22;
      seg[0].y += (mouse.y - seg[0].y) * 0.22;
      for (let i = 1; i < SEG; i++) {
        seg[i].x += (seg[i - 1].x - seg[i].x) * follow;
        seg[i].y += (seg[i - 1].y - seg[i].y) * follow;
      }
      ctx.globalCompositeOperation = "lighter";
      for (let i = SEG - 1; i >= 0; i--) {
        const t = 1 - i / SEG;
        const r = (2 + t * 26) * thick * (1 + flash * 1.2);
        ctx.fillStyle = `hsla(${(tm * 20 + i * 6) % 360},90%,${62 + flash * 25}%,0.5)`;
        ctx.beginPath(); ctx.arc(seg[i].x, seg[i].y, r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalCompositeOperation = "source-over";
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { removeEventListener("resize", resize); cancelAnimationFrame(raf); };
  }, []);
  return <canvas ref={ref} className="absolute inset-0" style={{ touchAction: "none", background: "#04050a" }} />;
}
