"use client";

import { useEffect, useRef } from "react";

export default function Starfield() {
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
    const mouse = { x: 0, y: 0, down: false };
    addEventListener("pointermove", (e) => { mouse.x = e.clientX - innerWidth / 2; mouse.y = e.clientY - innerHeight / 2; }, { passive: true });
    addEventListener("pointerdown", () => mouse.down = true);
    addEventListener("pointerup", () => mouse.down = false);
    let spd = 1;
    addEventListener("wheel", (e) => { spd = Math.max(0.3, Math.min(3.5, spd + e.deltaY * 0.0016)); }, { passive: true });

    const N = 600;
    const stars = Array.from({ length: N }, () => ({
      x: (Math.random() - 0.5) * w, y: (Math.random() - 0.5) * h, z: Math.random() * w, pz: 0,
      hue: 190 + Math.random() * 130,
    }));
    let raf = 0;
    const tick = () => {
      ctx.fillStyle = "rgba(4,5,10,0.4)"; ctx.fillRect(0, 0, w, h);
      ctx.save(); ctx.translate(w / 2, h / 2);
      const speed = (mouse.down ? 42 : 16) * spd;
      for (const s of stars) {
        s.pz = s.z; s.z -= speed;
        s.x += mouse.x * 0.0009 * speed; s.y += mouse.y * 0.0009 * speed;
        if (s.z < 1) { s.z = w; s.pz = w; s.x = (Math.random() - 0.5) * w; s.y = (Math.random() - 0.5) * h; }
        const sx = (s.x / s.z) * w, sy = (s.y / s.z) * w;
        const px = (s.x / s.pz) * w, py = (s.y / s.pz) * w;
        const r = (1 - s.z / w) * 2.5;
        ctx.strokeStyle = `hsla(${s.hue},90%,75%,${1 - s.z / w})`;
        ctx.lineWidth = r;
        ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(sx, sy); ctx.stroke();
      }
      ctx.restore();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { removeEventListener("resize", resize); cancelAnimationFrame(raf); };
  }, []);
  return <canvas ref={ref} className="absolute inset-0" style={{ touchAction: "none" }} />;
}
