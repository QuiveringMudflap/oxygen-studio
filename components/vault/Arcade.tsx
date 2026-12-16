"use client";

import { useEffect, useRef, useState } from "react";
import { drawDamsel } from "./sprites";
import { sfx } from "./sound";

/* ========================= GOLD BANK STORE ========================= */
const GKEY = "oxygen-vault-gold";
let _gold = (() => { try { return parseInt(localStorage.getItem(GKEY) || "0") || 0; } catch { return 0; } })();
const _subs = new Set<() => void>();
function setGold(v: number) { _gold = Math.max(0, Math.floor(v)); try { localStorage.setItem(GKEY, String(_gold)); } catch { /* ssr */ } _subs.forEach((f) => f()); }
export function addGold(n: number) { setGold(_gold + n); }
export function useGold() {
  const [g, setG] = useState(_gold);
  useEffect(() => { const f = () => setG(_gold); _subs.add(f); f(); return () => { _subs.delete(f); }; }, []);
  return g;
}

export function GoldBank() {
  const g = useGold();
  const [pop, setPop] = useState(false);
  const prev = useRef(g);
  useEffect(() => {
    if (g !== prev.current) { setPop(true); prev.current = g; const id = setTimeout(() => setPop(false), 220); return () => clearTimeout(id); }
  }, [g]);
  return (
    <div className="pix-panel flex items-center gap-2 px-3 py-2" style={{ transform: pop ? "scale(1.15)" : "scale(1)", transition: "transform 0.12s" }}>
      <span style={{ fontSize: 14 }}>🪙</span>
      <span className="pix text-[11px]" style={{ color: "#facc15" }}>{g}</span>
    </div>
  );
}

/* ========================= PRIZE WHEEL ========================= */
export function PrizeWheel() {
  const ref = useRef<HTMLCanvasElement>(null);
  const angle = useRef(0);
  const spinning = useRef(false);
  const [toast, setToast] = useState("");
  const seg = [
    { v: 10, c: "#f472b6" }, { v: 5, c: "#facc15" }, { v: 0, c: "#475569" }, { v: 25, c: "#38bdf8" },
    { v: 5, c: "#a78bfa" }, { v: 50, c: "#4ade80" }, { v: 0, c: "#475569" }, { v: 100, c: "#fb7185" },
  ];
  const N = seg.length, per = (Math.PI * 2) / N;

  useEffect(() => {
    const c = ref.current; if (!c) return;
    const ctx = c.getContext("2d")!; const SZ = 118; c.width = SZ; c.height = SZ; ctx.imageSmoothingEnabled = false;
    const cxp = SZ / 2, cyp = SZ / 2, R = SZ / 2 - 5;
    let raf = 0;
    const draw = () => {
      ctx.clearRect(0, 0, SZ, SZ);
      for (let i = 0; i < N; i++) {
        const a0 = angle.current + i * per, a1 = a0 + per;
        ctx.beginPath(); ctx.moveTo(cxp, cyp); ctx.arc(cxp, cyp, R, a0, a1); ctx.closePath();
        ctx.fillStyle = seg[i].c; ctx.fill(); ctx.strokeStyle = "#0a0713"; ctx.lineWidth = 2; ctx.stroke();
        ctx.save(); ctx.translate(cxp, cyp); ctx.rotate(a0 + per / 2);
        ctx.fillStyle = "#0a0713"; ctx.font = "bold 11px monospace"; ctx.textAlign = "right"; ctx.textBaseline = "middle";
        ctx.fillText(seg[i].v ? "+" + seg[i].v : "✗", R - 5, 0); ctx.restore();
      }
      ctx.beginPath(); ctx.arc(cxp, cyp, 8, 0, Math.PI * 2); ctx.fillStyle = "#facc15"; ctx.fill(); ctx.strokeStyle = "#0a0713"; ctx.lineWidth = 2; ctx.stroke();
      // pointer at top
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.moveTo(cxp - 6, 1); ctx.lineTo(cxp + 6, 1); ctx.lineTo(cxp, 13); ctx.closePath(); ctx.fill(); ctx.strokeStyle = "#0a0713"; ctx.stroke();
      raf = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, []);

  const spin = () => {
    if (spinning.current) return; spinning.current = true; setToast(""); sfx.click();
    const start = angle.current;
    const extra = (4 + Math.random() * 3) * Math.PI * 2 + Math.random() * Math.PI * 2;
    const dur = 3000, t0 = performance.now();
    const step = (t: number) => {
      const p = Math.min(1, (t - t0) / dur); const e = 1 - Math.pow(1 - p, 3);
      angle.current = start + extra * e;
      if (p < 1) requestAnimationFrame(step);
      else {
        let rel = ((-Math.PI / 2 - angle.current) % (Math.PI * 2)); rel = (rel + Math.PI * 2) % (Math.PI * 2);
        const idx = Math.floor(rel / per) % N; const val = seg[idx].v;
        if (val > 0) { addGold(val); setToast("+" + val + "!"); sfx.coin(); } else { setToast("spin again"); sfx.bad(); }
        spinning.current = false; setTimeout(() => setToast(""), 1600);
      }
    };
    requestAnimationFrame(step);
  };

  return (
    <div className="flex flex-col items-center gap-1">
      <div className="pix text-[7px] text-[#c9bfff]">PRIZE WHEEL</div>
      <canvas ref={ref} onClick={spin} className="pixelated" style={{ width: 96, height: 96, imageRendering: "pixelated", cursor: "pointer" }} />
      <button onClick={spin} className="pix-btn pix text-[8px] px-3 py-1.5" style={{ background: "#facc15", color: "#2a1c0e" }}>SPIN</button>
      <div className="pix text-[8px] h-3" style={{ color: "#4ade80" }}>{toast}</div>
    </div>
  );
}

/* ========================= SLOT MACHINE ========================= */
export function SlotMachine() {
  const SYM = ["🍒", "🔔", "⭐", "💎", "👑", "7️⃣"];
  const PAY: Record<string, number> = { "👑": 200, "7️⃣": 150, "💎": 100, "⭐": 50, "🔔": 30, "🍒": 20 };
  const [reels, setReels] = useState([0, 1, 2]);
  const [spinning, setSpinning] = useState(false);
  const [toast, setToast] = useState("");
  const stopped = useRef([false, false, false]);

  const spin = () => {
    if (spinning) return; setSpinning(true); setToast(""); sfx.click();
    stopped.current = [false, false, false];
    const finals = [0, 1, 2].map(() => Math.floor(Math.random() * SYM.length));
    const iv = setInterval(() => {
      setReels((r) => r.map((v, i) => (stopped.current[i] ? finals[i] : Math.floor(Math.random() * SYM.length))));
    }, 80);
    [650, 1050, 1450].forEach((ms, i) => setTimeout(() => { stopped.current[i] = true; sfx.step(); }, ms));
    setTimeout(() => {
      clearInterval(iv); setReels(finals);
      const [a, b, cc] = finals.map((i) => SYM[i]);
      let win = 0;
      if (a === b && b === cc) win = PAY[a] || 50;
      else if (a === b || b === cc || a === cc) win = 5;
      if (win > 0) { addGold(win); setToast("WIN +" + win + "!"); sfx.win(); } else { setToast("no luck"); sfx.bad(); }
      setSpinning(false); setTimeout(() => setToast(""), 1900);
    }, 1650);
  };

  return (
    <div className="flex flex-col items-center gap-1">
      <div className="pix text-[7px] text-[#c9bfff]">LUCKY SLOTS</div>
      <div className="pix-panel flex gap-1 px-2 py-2">
        {reels.map((s, i) => (
          <div key={i} style={{ width: 26, height: 32, display: "grid", placeItems: "center", background: "#0a0713", fontSize: 17 }}>{SYM[s]}</div>
        ))}
      </div>
      <button onClick={spin} disabled={spinning} className="pix-btn pix text-[8px] px-3 py-1.5" style={{ background: "#fb7185", color: "#2a0e14", opacity: spinning ? 0.6 : 1 }}>PULL!</button>
      <div className="pix text-[8px] h-3" style={{ color: "#4ade80" }}>{toast}</div>
    </div>
  );
}

/* ========================= TREASURE CLICKER ========================= */
export function TreasureClicker() {
  const [open, setOpen] = useState(false);
  const [toast, setToast] = useState("");
  const cool = useRef(false);
  const click = () => {
    if (cool.current) return; cool.current = true; setOpen(true);
    const g = 1 + Math.floor(Math.random() * 5); addGold(g); setToast("+" + g); sfx.coin();
    setTimeout(() => setOpen(false), 170);
    setTimeout(() => { cool.current = false; setToast(""); }, 400);
  };
  return (
    <div className="flex flex-col items-center gap-1">
      <div className="pix text-[7px] text-[#c9bfff]">CLICK CHEST</div>
      <button onClick={click} className="pix-btn" style={{ background: "#7c3f13", padding: 8 }}>
        <span style={{ fontSize: 24, display: "inline-block", transform: open ? "translateY(-3px) scale(1.1)" : "none", transition: "transform 0.08s" }}>{open ? "💰" : "🧰"}</span>
      </button>
      <div className="pix text-[8px] h-3" style={{ color: "#facc15" }}>{toast}</div>
    </div>
  );
}

/* ========================= DANCING PRINCESS (corner) ========================= */
export function DancingPrincess() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current; if (!c) return;
    const ctx = c.getContext("2d")!;
    const K = 3, CW = 96, CH = 150; c.width = CW; c.height = CH; ctx.imageSmoothingEnabled = false;
    const UW = CW / K, UH = CH / K;
    let t = 0, raf = 0;
    const loop = () => {
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, CW, CH); ctx.setTransform(K, 0, 0, K, 0, 0);
      const sway = Math.sin(t / 16) * 2.4;
      const bounce = Math.abs(Math.sin(t / 11)) * 2.2;
      const twirl = Math.sin(t / 42) > 0.9;
      ctx.save();
      ctx.translate(UW / 2 + sway, 0); ctx.scale(twirl ? -1 : 1, 1);
      drawDamsel(ctx, 0, UH - 1, t, true, { hips: Math.sin(t / 8) * 1.8, bust: Math.sin(t / 8) * 0.7, hair: Math.sin(t / 6) * 3, squash: bounce });
      ctx.restore();
      t++; raf = requestAnimationFrame(loop);
    };
    loop();
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <div className="flex flex-col items-center">
      <canvas ref={ref} className="pixelated" style={{ width: 96, height: 150, imageRendering: "pixelated" }} />
      <div className="pix text-[6px]" style={{ color: "#f472b6" }}>♪ she cheers you on ♪</div>
    </div>
  );
}

/* ========================= SCROLLING TIP MARQUEE ========================= */
export function TipMarquee() {
  const tips = "★ SPIN THE WHEEL ★ PULL THE SLOTS ★ CLICK THE CHEST ★ STOMP THE DRAGON ★ SAVE THE PRINCESS ★ COLLECT THE GOLD ★ DOUBLE-JUMP THE SPIKES ★ ";
  return (
    <div className="pix-panel overflow-hidden w-full py-1" style={{ maxWidth: 704 }}>
      <div className="marq-track pix text-[8px]" style={{ ["--dur" as string]: "18s", color: "#facc15" }}>
        <span className="px-2">{tips}</span><span className="px-2">{tips}</span>
      </div>
    </div>
  );
}
