"use client";

import { useEffect, useRef } from "react";

export default function Kaleidoscope() {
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

    let seg = 8, hold = false, burst = 0;
    const mouse = { x: 0, y: 0, px: 0, py: 0, has: false };
    const onMove = (e: PointerEvent) => { mouse.px = mouse.x; mouse.py = mouse.y; mouse.x = e.clientX; mouse.y = e.clientY; mouse.has = true; };
    const onDown = () => { hold = true; burst = 1; };
    const onUp = () => { hold = false; };
    const onWheel = (e: WheelEvent) => { seg = Math.max(3, Math.min(18, seg + (e.deltaY > 0 ? 1 : -1))); };
    addEventListener("pointermove", onMove, { passive: true });
    addEventListener("pointerdown", onDown);
    addEventListener("pointerup", onUp);
    addEventListener("wheel", onWheel, { passive: true });

    let raf = 0, hue = 0;
    const tick = () => {
      ctx.fillStyle = "rgba(4,5,10,0.06)"; ctx.fillRect(0, 0, w, h);
      hue = (hue + 2) % 360;
      burst *= 0.92;
      if (mouse.has) {
        const cx = w / 2, cy = h / 2;
        const x1 = mouse.px - cx, y1 = mouse.py - cy, x2 = mouse.x - cx, y2 = mouse.y - cy;
        ctx.save(); ctx.translate(cx, cy);
        ctx.globalCompositeOperation = "lighter";
        const segs = seg + (hold ? 6 : 0);
        const lw = 2 + burst * 14;
        for (let s = 0; s < segs; s++) {
          const a = (s / segs) * Math.PI * 2;
          for (const flip of [1, -1]) {
            ctx.save(); ctx.rotate(a); ctx.scale(1, flip);
            ctx.strokeStyle = `hsla(${hue},95%,65%,0.8)`;
            ctx.lineWidth = lw; ctx.lineCap = "round";
            ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
            ctx.restore();
          }
        }
        ctx.restore();
      }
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
