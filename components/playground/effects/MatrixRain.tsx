"use client";

import { useEffect, useRef } from "react";

export default function MatrixRain() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    let w = 0, h = 0;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const fs = 18;
    let cols = 0;
    let drops: number[] = [];
    let glitch: number[] = []; // per-column glitch energy
    const resize = () => {
      w = innerWidth; h = innerHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      canvas.style.width = w + "px"; canvas.style.height = h + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(w / fs);
      drops = Array.from({ length: cols }, () => Math.random() * -50);
      glitch = Array.from({ length: cols }, () => 0);
    };
    resize(); addEventListener("resize", resize);

    const mouse = { x: -1e3, y: -1e3 };
    const speed = { v: 1, hue: 150 };
    const hold = { on: false };
    addEventListener("pointermove", (e) => { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
    const onDown = (e: PointerEvent) => {
      hold.on = true;
      // click = shockwave of glitch across columns near the click
      const cc = Math.floor(e.clientX / fs);
      for (let i = 0; i < cols; i++) {
        const d = Math.abs(i - cc);
        glitch[i] = Math.max(glitch[i], Math.max(0, 1 - d / 26));
      }
    };
    const onUp = () => { hold.on = false; };
    const onWheel = (e: WheelEvent) => {
      speed.v = Math.max(0.3, Math.min(4, speed.v + e.deltaY * 0.0016));
      speed.hue = (speed.hue + e.deltaY * 0.05 + 360) % 360;
    };
    addEventListener("pointerdown", onDown);
    addEventListener("pointerup", onUp);
    addEventListener("wheel", onWheel, { passive: true });

    const glyphs = "アイウエオカキクケコサシスセソタチツabcdef01OXYGEN<>/{}=*+";
    let raf = 0;
    const tick = () => {
      ctx.fillStyle = "rgba(4,5,10,0.09)"; ctx.fillRect(0, 0, w, h);
      ctx.font = `${fs}px monospace`;
      const base = (hold.on ? 1.8 : 0.7) * speed.v;
      for (let i = 0; i < cols; i++) {
        const x = i * fs, y = drops[i] * fs;
        const near = Math.hypot(x - mouse.x, y - mouse.y) < 130;
        const gl = glitch[i];
        glitch[i] *= 0.93;
        const ch = glyphs[(Math.random() * glyphs.length) | 0];
        if (gl > 0.05) {
          ctx.fillStyle = `hsl(${(speed.hue + 180) % 360},100%,${70 + gl * 25}%)`;
          ctx.fillText(ch, x + (Math.random() - 0.5) * gl * 10, y);
          // sister glyph flash
          ctx.fillStyle = `hsla(${speed.hue},100%,80%,${gl})`;
          ctx.fillText(glyphs[(Math.random() * glyphs.length) | 0], x, y - fs * (1 + gl * 3));
        } else {
          ctx.fillStyle = near ? "#eafff5" : `hsla(${speed.hue},90%,60%,0.85)`;
          ctx.fillText(ch, x, y);
        }
        if (y > h && Math.random() > 0.975) drops[i] = 0;
        drops[i] += near ? base + 1.4 : base + gl * 2;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      removeEventListener("resize", resize);
      removeEventListener("pointerdown", onDown);
      removeEventListener("pointerup", onUp);
      removeEventListener("wheel", onWheel);
      cancelAnimationFrame(raf);
    };
  }, []);
  return <canvas ref={ref} className="absolute inset-0" style={{ touchAction: "none", background: "#04050a" }} />;
}
