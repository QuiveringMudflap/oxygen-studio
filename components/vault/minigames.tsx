"use client";

import { useEffect, useRef, useState } from "react";
import { drawDamsel, drawKnight } from "./sprites";
import { sfx } from "./sound";
import { addGold } from "./Arcade";

/* ---------- shared little UI atoms ---------- */
function Widget({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="pix-panel px-3 py-2 flex flex-col items-center gap-1.5" style={{ minWidth: 118 }}>
      <div className="pix text-[7px]" style={{ color: "#c9bfff" }}>{title}</div>
      {children}
    </div>
  );
}
function Btn({ onClick, children, c = "#facc15", dis }: { onClick: () => void; children: React.ReactNode; c?: string; dis?: boolean }) {
  return <button onClick={onClick} disabled={dis} className="pix-btn pix text-[8px] px-3 py-1.5" style={{ background: c, color: "#1a1226", opacity: dis ? 0.55 : 1 }}>{children}</button>;
}

/* ---------- 1. Whack-a-Slime ---------- */
export function WhackASlime() {
  const [active, setActive] = useState(-1);
  const [score, setScore] = useState(0);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const tRef = useRef<ReturnType<typeof setInterval>>(undefined);
  const mRef = useRef<ReturnType<typeof setInterval>>(undefined);
  const start = () => {
    if (playing) return; setPlaying(true); setScore(0); setTime(15);
    tRef.current = setInterval(() => setTime((t) => { if (t <= 1) { clearInterval(tRef.current); clearInterval(mRef.current); setPlaying(false); setActive(-1); sfx.win(); return 0; } return t - 1; }), 1000);
    mRef.current = setInterval(() => setActive(Math.floor(Math.random() * 9)), 650);
  };
  const whack = (i: number) => { if (!playing || i !== active) return; setScore((s) => s + 1); addGold(1); sfx.coin(); setActive(-1); };
  useEffect(() => () => { clearInterval(tRef.current); clearInterval(mRef.current); }, []);
  return (
    <Widget title="WHACK-A-SLIME">
      <div className="grid grid-cols-3 gap-1">
        {Array.from({ length: 9 }).map((_, i) => (
          <button key={i} onClick={() => whack(i)} className="pix-btn" style={{ width: 24, height: 24, background: "#0a0713", fontSize: 14, padding: 0 }}>{active === i ? "🟢" : ""}</button>
        ))}
      </div>
      {playing ? <div className="pix text-[8px]" style={{ color: "#4ade80" }}>⏱{time}s · {score}</div> : <Btn onClick={start} c="#4ade80">PLAY</Btn>}
    </Widget>
  );
}

/* ---------- 2. Reaction Test ---------- */
export function ReactionTest() {
  const [st, setSt] = useState<"idle" | "wait" | "go" | "res">("idle");
  const [ms, setMs] = useState(0);
  const t0 = useRef(0);
  const to = useRef<ReturnType<typeof setTimeout>>(undefined);
  const begin = () => { setSt("wait"); to.current = setTimeout(() => { t0.current = performance.now(); setSt("go"); }, 800 + Math.random() * 2600); };
  const click = () => {
    if (st === "idle" || st === "res") { begin(); return; }
    if (st === "wait") { clearTimeout(to.current); setSt("idle"); sfx.bad(); return; }
    if (st === "go") { const d = Math.round(performance.now() - t0.current); setMs(d); setSt("res"); const g = Math.max(1, Math.round((450 - Math.min(450, d)) / 25)); addGold(g); sfx.good(); }
  };
  useEffect(() => () => clearTimeout(to.current), []);
  return (
    <Widget title="REACTION">
      <button onClick={click} className="pix-btn pix text-[8px]" style={{ width: 92, height: 46, background: st === "go" ? "#4ade80" : st === "wait" ? "#ef4444" : "#241d3d", color: "#fff" }}>
        {st === "idle" ? "START" : st === "wait" ? "WAIT…" : st === "go" ? "NOW!" : ms + "ms"}
      </button>
    </Widget>
  );
}

/* ---------- 3. Click Frenzy (CPS) ---------- */
export function CPSClicker() {
  const [n, setN] = useState(0);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const iv = useRef<ReturnType<typeof setInterval>>(undefined);
  const start = () => { if (playing) return; setPlaying(true); setN(0); setTime(5); iv.current = setInterval(() => setTime((t) => { if (t <= 1) { clearInterval(iv.current); setPlaying(false); setN((x) => { addGold(x); return x; }); sfx.win(); return 0; } return t - 1; }), 1000); };
  const tap = () => { if (playing) { setN((x) => x + 1); sfx.step(); } };
  useEffect(() => () => clearInterval(iv.current), []);
  return (
    <Widget title="CLICK FRENZY">
      <button onClick={playing ? tap : start} className="pix-btn pix text-[9px]" style={{ width: 92, height: 46, background: playing ? "#fb7185" : "#4ade80", color: "#1a1226" }}>{playing ? `${n}!  (${time})` : "START"}</button>
    </Widget>
  );
}

/* ---------- 4. Higher / Lower ---------- */
export function HigherLower() {
  const [cur, setCur] = useState(() => 1 + Math.floor(Math.random() * 99));
  const [streak, setStreak] = useState(0);
  const [msg, setMsg] = useState("");
  const guess = (hi: boolean) => {
    const nxt = 1 + Math.floor(Math.random() * 99);
    const ok = hi ? nxt >= cur : nxt <= cur; setCur(nxt);
    if (ok) { setStreak((s) => s + 1); addGold(2); setMsg("✓ +2"); sfx.coin(); } else { setStreak(0); setMsg("✗"); sfx.bad(); }
    setTimeout(() => setMsg(""), 800);
  };
  return (
    <Widget title="HI-LO">
      <div className="pix text-[18px]" style={{ color: "#facc15" }}>{cur}</div>
      <div className="flex gap-1"><Btn onClick={() => guess(true)} c="#4ade80">HI ▲</Btn><Btn onClick={() => guess(false)} c="#fb7185">LO ▼</Btn></div>
      <div className="pix text-[7px]" style={{ color: "#c9bfff" }}>streak {streak} {msg}</div>
    </Widget>
  );
}

/* ---------- 5. RPS vs Dragon ---------- */
export function RPSDragon() {
  const opts = ["🪨", "📄", "✂️"];
  const [msg, setMsg] = useState("choose!");
  const play = (i: number) => {
    const d = Math.floor(Math.random() * 3); const res = (i - d + 3) % 3;
    if (res === 0) { setMsg(`${opts[i]} vs ${opts[d]} — tie`); sfx.click(); }
    else if (res === 1) { setMsg(`${opts[i]} beats ${opts[d]} — WIN +10`); addGold(10); sfx.win(); }
    else { setMsg(`${opts[i]} loses to ${opts[d]}`); sfx.bad(); }
  };
  return (
    <Widget title="RPS vs 🐉">
      <div className="flex gap-1">{opts.map((o, i) => <button key={i} onClick={() => play(i)} className="pix-btn" style={{ fontSize: 16, padding: 5 }}>{o}</button>)}</div>
      <div className="pix text-[7px] text-center" style={{ color: "#c9bfff", minHeight: 20, maxWidth: 104 }}>{msg}</div>
    </Widget>
  );
}

/* ---------- 6. Magic 8-Ball ---------- */
export function Magic8() {
  const A = ["YES", "NO", "MAYBE", "FOR SURE", "NEVER", "ASK LATER", "DEFINITELY", "NOPE", "DESTINY SAYS YES", "THE DRAGON SAYS NO", "WITHOUT DOUBT", "NOT LIKELY"];
  const [a, setA] = useState("shake me!");
  return (
    <Widget title="MAGIC 8-BALL">
      <button onClick={() => { setA(A[Math.floor(Math.random() * A.length)]); sfx.click(); }} className="pix-btn" style={{ width: 50, height: 50, borderRadius: "50%", background: "#0a0713", color: "#38bdf8", fontSize: 12 }}>8</button>
      <div className="pix text-[7px] text-center" style={{ color: "#c9bfff", minHeight: 20, maxWidth: 104 }}>{a}</div>
    </Widget>
  );
}

/* ---------- 7. Flip & Roll ---------- */
export function CoinDice() {
  const faces = ["⚀", "⚁", "⚂", "⚃", "⚄", "⚅"];
  const [coin, setCoin] = useState("🪙");
  const [dice, setDice] = useState("⚀");
  return (
    <Widget title="FLIP & ROLL">
      <div className="flex gap-2">
        <button onClick={() => { setCoin(Math.random() < 0.5 ? "👑" : "🪙"); sfx.click(); }} className="pix-btn" style={{ fontSize: 20, padding: 5 }}>{coin}</button>
        <button onClick={() => { setDice(faces[Math.floor(Math.random() * 6)]); sfx.click(); }} className="pix-btn" style={{ fontSize: 20, padding: 5 }}>{dice}</button>
      </div>
      <div className="pix text-[6px]" style={{ color: "#c9bfff" }}>flip · roll</div>
    </Widget>
  );
}

/* ---------- 8. Memory Match ---------- */
function shuffle<T>(a: T[]): T[] { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
export function MemoryMatch() {
  const base = ["🍒", "⭐", "💎", "👑"];
  const [deck, setDeck] = useState(() => shuffle([...base, ...base]));
  const [flip, setFlip] = useState<number[]>([]);
  const [done, setDone] = useState<number[]>([]);
  const lock = useRef(false);
  const click = (i: number) => {
    if (lock.current || flip.includes(i) || done.includes(i)) return;
    const nf = [...flip, i]; setFlip(nf);
    if (nf.length === 2) {
      lock.current = true;
      if (deck[nf[0]] === deck[nf[1]]) {
        sfx.coin();
        setTimeout(() => { setDone((d) => { const nd = [...d, ...nf]; if (nd.length === deck.length) { addGold(25); sfx.win(); } return nd; }); setFlip([]); lock.current = false; }, 380);
      } else { sfx.bad(); setTimeout(() => { setFlip([]); lock.current = false; }, 720); }
    } else sfx.click();
  };
  const reset = () => { setDeck(shuffle([...base, ...base])); setFlip([]); setDone([]); lock.current = false; };
  return (
    <Widget title="MEMORY MATCH">
      <div className="grid grid-cols-4 gap-1">
        {deck.map((c, i) => { const show = flip.includes(i) || done.includes(i); return <button key={i} onClick={() => click(i)} className="pix-btn" style={{ width: 22, height: 26, background: show ? "#241d3d" : "#0a0713", fontSize: 12, padding: 0 }}>{show ? c : "?"}</button>; })}
      </div>
      <Btn onClick={reset} c="#a78bfa">NEW</Btn>
    </Widget>
  );
}

/* ---------- 9. Dancer troupe (lots of people dancing) ---------- */
function DancingChar({ hue = 0, kind = "princess", size = 54, delay = 0 }: { hue?: number; kind?: "princess" | "knight"; size?: number; delay?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current; if (!c) return;
    const ctx = c.getContext("2d")!;
    const K = Math.max(2, Math.round(size / 30)), CW = size, CH = Math.round(size * 1.5);
    c.width = CW; c.height = CH; ctx.imageSmoothingEnabled = false;
    const UW = CW / K, UH = CH / K; let t = delay, raf = 0;
    const loop = () => {
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, CW, CH);
      ctx.filter = `hue-rotate(${hue}deg)`; ctx.setTransform(K, 0, 0, K, 0, 0);
      const sway = Math.sin(t / 15) * 2.2, bounce = Math.abs(Math.sin(t / 10)) * 2, twirl = Math.sin(t / 38) > 0.9;
      ctx.save(); ctx.translate(UW / 2 + sway, 0); ctx.scale(twirl ? -1 : 1, 1);
      if (kind === "knight") drawKnight(ctx, -5, UH - 16, 1, t, false, true);
      else drawDamsel(ctx, 0, UH - 1, t, true, { hips: Math.sin(t / 7) * 1.8, bust: Math.sin(t / 7) * 0.6, hair: Math.sin(t / 5) * 3, squash: bounce });
      ctx.restore(); t++; raf = requestAnimationFrame(loop);
    };
    loop();
    return () => cancelAnimationFrame(raf);
  }, [hue, kind, size, delay]);
  return <canvas ref={ref} className="pixelated" style={{ width: size, height: Math.round(size * 1.5), imageRendering: "pixelated" }} />;
}
export function DancerTroupe({ n = 10, size = 50 }: { n?: number; size?: number }) {
  const troupe = Array.from({ length: n }, (_, i) => ({ h: (i * 47) % 360, k: (i % 3 === 1 ? "knight" : "princess") as "knight" | "princess" }));
  return <div className="flex flex-wrap items-end justify-center gap-1">{troupe.map((d, i) => <DancingChar key={i} hue={d.h} kind={d.k} size={size} delay={i * 6} />)}</div>;
}

/* ---------- easter eggs: konami, secret words, coin rain, disco ---------- */
export function EasterEggs() {
  const [toast, setToast] = useState("");
  const [burst, setBurst] = useState(0);
  const [coins, setCoins] = useState(0);
  const [disco, setDisco] = useState(false);
  useEffect(() => {
    const konami = ["arrowup", "arrowup", "arrowdown", "arrowdown", "arrowleft", "arrowright", "arrowleft", "arrowright", "b", "a"];
    let ki = 0, typed = "";
    const rain = () => { setCoins(45); setBurst((b) => b + 1); setTimeout(() => setCoins(0), 4000); };
    const fire = (msg: string, gold?: number) => { setToast(msg); rain(); if (gold) addGold(gold); sfx.win(); setTimeout(() => setToast(""), 2600); };
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      ki = k === konami[ki] ? ki + 1 : (k === konami[0] ? 1 : 0);
      if (ki === konami.length) { ki = 0; setDisco((d) => !d); fire("★ KONAMI — DISCO MODE ★", 50); }
      typed = (typed + k).replace(/[^a-z]/g, "").slice(-8);
      if (typed.endsWith("gold")) { typed = ""; fire("💰 +100 GOLD!", 100); }
      else if (typed.endsWith("party")) { typed = ""; setDisco(true); fire("🎉 PARTY TIME!", 25); }
      else if (typed.endsWith("dragon")) { typed = ""; fire("🐉 RAAAWR!", 10); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => { document.body.classList.toggle("vault-disco", disco); return () => document.body.classList.remove("vault-disco"); }, [disco]);
  return (
    <>
      {disco && <div className="disco-overlay" aria-hidden />}
      {toast && <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 pix-panel px-4 py-2 pix text-[10px]" style={{ color: "#facc15" }}>{toast}</div>}
      {coins > 0 && Array.from({ length: coins }).map((_, i) => (
        <div key={burst + "-" + i} aria-hidden className="fixed" style={{ top: 0, left: `${(i * 137) % 100}%`, fontSize: 16, zIndex: 46, animation: `pixFall ${1.6 + (i % 5) * 0.5}s linear ${(i % 8) * 0.1}s forwards` }}>🪙</div>
      ))}
    </>
  );
}

/* ---------- the whole playground grid ---------- */
export function MiniGamesGrid() {
  return (
    <div className="flex flex-wrap items-start justify-center gap-3">
      <WhackASlime /><ReactionTest /><CPSClicker /><HigherLower /><RPSDragon /><Magic8 /><CoinDice /><MemoryMatch />
    </div>
  );
}
