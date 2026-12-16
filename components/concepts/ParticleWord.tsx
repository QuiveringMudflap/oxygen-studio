"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import * as THREE from "three";

const WORDS = [
  { text: "OXYGEN", caption: "made of nothing but air." },
  { text: "BREATHE", caption: "interfaces that feel alive." },
  { text: "DESIGN", caption: "every pixel, intentional." },
  { text: "MOTION", caption: "tuned frame by frame." },
  { text: "CREATE", caption: "from thin air to the screen." },
  { text: "@MIND.CLEANSER", caption: "let's make yours →", cta: true },
];

const N = 7000; // fixed particle count so shapes can morph into each other

// Sample a word, auto-fit to the canvas width, resample to exactly `count` pts.
function shapeFromWord(word: string, count: number, worldWidth: number) {
  const cw = 1400;
  const ch = 460;
  const cv = document.createElement("canvas");
  cv.width = cw;
  cv.height = ch;
  const c = cv.getContext("2d")!;
  c.fillStyle = "#000";
  c.fillRect(0, 0, cw, ch);
  c.fillStyle = "#fff";
  c.textAlign = "center";
  c.textBaseline = "middle";
  // fit font size to ~88% of canvas width
  let fs = 300;
  c.font = `900 ${fs}px 'Space Grotesk', system-ui, sans-serif`;
  const w = c.measureText(word).width;
  if (w > cw * 0.88) {
    fs = Math.floor(fs * (cw * 0.88) / w);
    c.font = `900 ${fs}px 'Space Grotesk', system-ui, sans-serif`;
  }
  c.fillText(word, cw / 2, ch / 2 + 8);
  const img = c.getImageData(0, 0, cw, ch).data;

  const pool: number[] = [];
  const step = 3;
  const scale = worldWidth / cw;
  for (let y = 0; y < ch; y += step) {
    for (let x = 0; x < cw; x += step) {
      if (img[(y * cw + x) * 4] > 128) {
        pool.push((x - cw / 2) * scale, -(y - ch / 2) * scale);
      }
    }
  }
  const m = pool.length / 2;
  const out = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const src = m > 0 ? (Math.floor((i * m) / count) % m) : 0;
    out[i * 3] = m > 0 ? pool[src * 2] : (Math.random() - 0.5) * 10;
    out[i * 3 + 1] = m > 0 ? pool[src * 2 + 1] : (Math.random() - 0.5) * 6;
    out[i * 3 + 2] = 0;
  }
  return out;
}

const REPEL_R2 = 0.55;
const REPEL_F = 0.22;

function Particles({
  morphTarget,
  onShape,
}: {
  morphTarget: MutableRefObject<number>;
  onShape: (i: number) => void;
}) {
  const { viewport, pointer } = useThree();
  const ref = useRef<THREE.Points>(null);
  const burst = useRef(false);
  const vortex = useRef(false);
  const morph = useRef(0);
  const lastRounded = useRef(0);

  const { geometry, shapes, velocities } = useMemo(() => {
    const shapes = WORDS.map((w) => shapeFromWord(w.text, N, 11));
    const positions = new Float32Array(N * 3);
    const velocities = new Float32Array(N * 3);
    const colors = new Float32Array(N * 3);
    const cA = new THREE.Color("#6ee7ff");
    const cB = new THREE.Color("#c084fc");
    const cC = new THREE.Color("#fb7185");
    const first = shapes[0];
    for (let i = 0; i < N; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 24;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 16;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 8;
      const tcol = (first[i * 3] + 5.5) / 11;
      const col =
        tcol < 0.5 ? cA.clone().lerp(cB, tcol * 2) : cB.clone().lerp(cC, (tcol - 0.5) * 2);
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    return { geometry, shapes, velocities };
  }, []);

  useEffect(() => {
    let downAt = 0;
    let holdTimer: number | undefined;
    const onDown = (e: PointerEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && el.closest("[data-ui]")) return; // ignore UI clicks
      downAt = performance.now();
      // if still held after 160ms, it's a vortex (not a tap)
      holdTimer = window.setTimeout(() => { vortex.current = true; }, 160);
    };
    const onUp = (e: PointerEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && el.closest("[data-ui]")) return;
      if (holdTimer) window.clearTimeout(holdTimer);
      const held = performance.now() - downAt;
      if (held < 160) burst.current = true; // quick tap = scatter
      vortex.current = false; // release the vortex
    };
    const onWheel = (e: WheelEvent) => {
      morphTarget.current = Math.max(
        0,
        Math.min(WORDS.length - 1, morphTarget.current + e.deltaY * 0.0016),
      );
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key >= "1" && e.key <= String(WORDS.length)) {
        morphTarget.current = Number(e.key) - 1;
      } else if (e.key === "ArrowRight") {
        morphTarget.current = Math.min(WORDS.length - 1, Math.round(morphTarget.current) + 1);
      } else if (e.key === "ArrowLeft") {
        morphTarget.current = Math.max(0, Math.round(morphTarget.current) - 1);
      }
    };
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
      if (holdTimer) window.clearTimeout(holdTimer);
    };
  }, [morphTarget]);

  useFrame((state) => {
    const pos = (geometry.getAttribute("position") as THREE.BufferAttribute)
      .array as Float32Array;
    const t = state.clock.elapsedTime;
    const mx = (pointer.x * viewport.width) / 2;
    const my = (pointer.y * viewport.height) / 2;
    const breathe = 1 + Math.sin(t * 0.8) * 0.03;

    // ease the morph value toward target
    morph.current += (morphTarget.current - morph.current) * 0.07;
    const a = Math.floor(morph.current);
    const b = Math.min(WORDS.length - 1, a + 1);
    const f = morph.current - a;
    const sa = shapes[a];
    const sb = shapes[b];

    const rounded = Math.round(morph.current);
    if (rounded !== lastRounded.current) {
      lastRounded.current = rounded;
      onShape(rounded);
    }

    const doBurst = burst.current;
    burst.current = false;
    const doVortex = vortex.current;

    for (let i = 0; i < N; i++) {
      const ix = i * 3;
      const tx = (sa[ix] + (sb[ix] - sa[ix]) * f) * breathe;
      const ty = (sa[ix + 1] + (sb[ix + 1] - sa[ix + 1]) * f) * breathe;

      // While holding, the word stops re-forming and gets sucked into a swirl.
      if (!doVortex) {
        velocities[ix] += (tx - pos[ix]) * 0.012;
        velocities[ix + 1] += (ty - pos[ix + 1]) * 0.012;
        velocities[ix + 2] += (0 - pos[ix + 2]) * 0.012;
      }

      if (doVortex) {
        const gx = mx - pos[ix];
        const gy = my - pos[ix + 1];
        const d = Math.hypot(gx, gy) + 0.001;
        // pull inward + tangential swirl = galaxy
        velocities[ix] += (gx / d) * 0.06 + (-gy / d) * 0.09;
        velocities[ix + 1] += (gy / d) * 0.06 + (gx / d) * 0.09;
        velocities[ix + 2] += (0 - pos[ix + 2]) * 0.02;
      }

      if (doBurst) {
        const bx = pos[ix] - mx;
        const by = pos[ix + 1] - my;
        const d = Math.hypot(bx, by) + 0.001;
        const power = 2.2 + Math.random() * 1.6;
        velocities[ix] += (bx / d) * power;
        velocities[ix + 1] += (by / d) * power;
        velocities[ix + 2] += (Math.random() - 0.5) * power * 1.2;
      } else if (!doVortex) {
        const rx = pos[ix] - mx;
        const ry = pos[ix + 1] - my;
        const d2 = rx * rx + ry * ry;
        if (d2 < REPEL_R2) {
          const ff = (REPEL_R2 - d2) * REPEL_F * 6;
          const inv = 1 / (Math.sqrt(d2) + 0.001);
          velocities[ix] += rx * inv * ff;
          velocities[ix + 1] += ry * inv * ff;
          velocities[ix + 2] += (Math.random() - 0.5) * ff;
        }
      }

      velocities[ix] *= 0.88;
      velocities[ix + 1] *= 0.88;
      velocities[ix + 2] *= 0.88;
      pos[ix] += velocities[ix];
      pos[ix + 1] += velocities[ix + 1];
      pos[ix + 2] += velocities[ix + 2];
    }
    (geometry.getAttribute("position") as THREE.BufferAttribute).needsUpdate = true;
    if (ref.current) ref.current.rotation.y = Math.sin(t * 0.15) * 0.1;
  });

  return (
    <points ref={ref} geometry={geometry}>
      <pointsMaterial
        size={0.045}
        vertexColors
        transparent
        opacity={0.95}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

export default function ParticleWord() {
  const morphTarget = useRef(0);
  const [shape, setShape] = useState(0);
  const current = WORDS[shape] ?? WORDS[0];

  return (
    <main className="relative h-[100svh] w-full overflow-hidden" style={{ background: "#04050a" }}>
      <Canvas dpr={[1, 2]} camera={{ position: [0, 0, 12], fov: 45 }}>
        <Particles morphTarget={morphTarget} onShape={setShape} />
      </Canvas>

      {/* caption */}
      <div className="absolute bottom-24 left-0 right-0 z-10 text-center pointer-events-none px-6">
        <p
          className={`font-serif-d italic text-xl sm:text-3xl transition-colors duration-500 ${
            current.cta ? "text-[var(--a2)]" : "text-white/85"
          }`}
        >
          {current.caption}
        </p>
        <p className="mt-2 text-white/40 text-[10px] sm:text-xs uppercase tracking-[0.3em]">
          move = wind · tap = scatter · hold = vortex · scroll = morph
        </p>
      </div>

      {/* shape dots */}
      <nav
        data-ui
        className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-full px-3 py-2 backdrop-blur-md bg-white/5 border border-white/10"
      >
        {WORDS.map((w, i) => (
          <button
            key={w.text}
            data-ui
            aria-label={w.text}
            onClick={() => { morphTarget.current = i; }}
            className={`h-2.5 rounded-full transition-all ${
              shape === i ? "w-7 bg-white" : "w-2.5 bg-white/35 hover:bg-white/60"
            }`}
          />
        ))}
      </nav>

      {/* CTA button appears on last shape */}
      <a
        data-ui
        href="https://instagram.com/mind.cleanser"
        target="_blank"
        rel="noopener noreferrer"
        className={`fixed top-1/2 left-1/2 -translate-x-1/2 translate-y-[7rem] z-40 rounded-full px-7 py-3 font-display text-sm text-black transition-all duration-500 ${
          current.cta ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
        style={{ background: "linear-gradient(110deg,#6ee7ff,#c084fc,#fb7185)" }}
      >
        DM @mind.cleanser ↗
      </a>
    </main>
  );
}
