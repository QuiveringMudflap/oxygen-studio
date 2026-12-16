"use client";

import { useEffect, useRef } from "react";

// A glowing ribbon + sparks that chase the cursor with eased lag.
export default function NeonTrail() {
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

    const mouse = { x: w / 2, y: h / 2 };
    let widthMul = 1, hold = false, burst = 0;
    window.addEventListener("pointermove", (e) => { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
    const down = () => { hold = true; burst = 1; };
    const up = () => { hold = false; };
    const wheel = (e: WheelEvent) => { widthMul = Math.max(0.4, Math.min(3, widthMul + e.deltaY * 0.0018)); };
    addEventListener("pointerdown", down); addEventListener("pointerup", up); addEventListener("wheel", wheel, { passive: true });

    // chain of points that follow each other (a tail)
    const M = 28;
    const chain = Array.from({ length: M }, () => ({ x: w / 2, y: h / 2 }));
    type Spark = { x: number; y: number; vx: number; vy: number; life: number; hue: number };
    const sparks: Spark[] = [];
    let hue = 200;

    let raf = 0;
    const tick = () => {
      ctx.fillStyle = "rgba(4,5,10,0.20)";
      ctx.fillRect(0, 0, w, h);
      hue = (hue + 0.8) % 360;

      chain[0].x += (mouse.x - chain[0].x) * 0.35;
      chain[0].y += (mouse.y - chain[0].y) * 0.35;
      for (let i = 1; i < M; i++) {
        chain[i].x += (chain[i - 1].x - chain[i].x) * 0.35;
        chain[i].y += (chain[i - 1].y - chain[i].y) * 0.35;
      }

      ctx.globalCompositeOperation = "lighter";
      ctx.lineCap = "round";
      for (let i = 1; i < M; i++) {
        const t = 1 - i / M;
        ctx.strokeStyle = `hsla(${(hue + i * 6) % 360},95%,65%,${t * 0.9})`;
        ctx.lineWidth = (t * 22 + 1) * widthMul * (hold ? 1.8 : 1);
        ctx.beginPath();
        ctx.moveTo(chain[i - 1].x, chain[i - 1].y);
        ctx.lineTo(chain[i].x, chain[i].y);
        ctx.stroke();
      }

      // emit sparks from the head
      const hx = chain[0].x, hy = chain[0].y;
      const emit = 2 + (burst > 0.02 ? 40 : 0);
      burst *= 0.9;
      for (let k = 0; k < emit; k++) {
        const sp = burst > 0.02 ? 9 : 4;
        sparks.push({
          x: hx, y: hy,
          vx: (Math.random() - 0.5) * sp, vy: (Math.random() - 0.5) * sp,
          life: 1, hue,
        });
      }
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.x += s.vx; s.y += s.vy; s.vy += 0.04; s.life -= 0.02;
        if (s.life <= 0) { sparks.splice(i, 1); continue; }
        ctx.fillStyle = `hsla(${s.hue},95%,70%,${s.life})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.life * 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = "source-over";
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
