"use client";

import { useEffect, useRef, useState } from "react";
import ParticleWord from "@/components/concepts/ParticleWord";
import Galaxy3D from "./effects/Galaxy3D";
import MorphSphere from "./effects/MorphSphere";
import CubeWave from "./effects/CubeWave";
import Lorenz3D from "./effects/Lorenz3D";
import VortexTunnel from "./effects/VortexTunnel";
import DnaHelix from "./effects/DnaHelix";
import CurlFlow3D from "./effects/CurlFlow3D";
import Supershape from "./effects/Supershape";
import FractalZoom from "./effects/FractalZoom";
import Wireframe3D from "./effects/Wireframe3D";
import Plasma from "./effects/Plasma";
import Kaleidoscope from "./effects/Kaleidoscope";
import SoftBody from "./effects/SoftBody";
import Starfield from "./effects/Starfield";
import Flock from "./effects/Flock";
import FlowField from "./effects/FlowField";
import Constellation from "./effects/Constellation";
import MatrixRain from "./effects/MatrixRain";
import Worm from "./effects/Worm";
import Fireworks from "./effects/Fireworks";
import GravityBalls from "./effects/GravityBalls";
import NeonTrail from "./effects/NeonTrail";

type Exp = { name: string; hint: string; Comp: React.ComponentType };

const EXPERIMENTS: Exp[] = [
  { name: "Particle Word", hint: "move · tap · hold · scroll", Comp: ParticleWord },
  { name: "Galaxy", hint: "scroll zoom · click supernova · hold black-hole", Comp: Galaxy3D },
  { name: "Morph Solid", hint: "scroll morph · click explode · hold implode", Comp: MorphSphere },
  { name: "Cube Wave", hint: "scroll height · click ripple · hold rise", Comp: CubeWave },
  { name: "Lorenz Attractor", hint: "scroll speed · click reseed · hold freeze", Comp: Lorenz3D },
  { name: "Vortex Tunnel", hint: "scroll speed · click pulse · hold boost", Comp: VortexTunnel },
  { name: "DNA Helix", hint: "scroll twist · click pulse · hold expand", Comp: DnaHelix },
  { name: "Curl Flow", hint: "scroll speed · click burst · hold swirl", Comp: CurlFlow3D },
  { name: "Supershape", hint: "scroll morph · click pulse · hold bloom", Comp: Supershape },
  { name: "Fractal Zoom", hint: "scroll to zoom — bottomless · drag to pan", Comp: FractalZoom },
  { name: "Wireframe", hint: "move spin · click pop · scroll zoom", Comp: Wireframe3D },
  { name: "Plasma", hint: "move warp · click pulse · scroll freq", Comp: Plasma },
  { name: "Hyperspace", hint: "move steer · hold warp · scroll speed", Comp: Starfield },
  { name: "Flock", hint: "move scatter · hold gather · scroll speed", Comp: Flock },
  { name: "Flow Field", hint: "click burst · hold swirl · scroll speed", Comp: FlowField },
  { name: "Constellation", hint: "move pull · click burst · scroll links", Comp: Constellation },
  { name: "Matrix Rain", hint: "click glitch · hold downpour · scroll", Comp: MatrixRain },
  { name: "Tentacle", hint: "move · click flash · hold coil · scroll", Comp: Worm },
  { name: "Fireworks", hint: "click launch · hold rapid · scroll size", Comp: Fireworks },
  { name: "Gravity Balls", hint: "grab & fling · scroll gravity", Comp: GravityBalls },
  { name: "Kaleidoscope", hint: "move · click flare · hold mirrors · scroll", Comp: Kaleidoscope },
  { name: "Soft Body", hint: "drag · click poke · scroll size", Comp: SoftBody },
  { name: "Neon Trail", hint: "move · click burst · hold thick · scroll", Comp: NeonTrail },
];

export default function Playground() {
  const [i, setI] = useState(0);
  const [trans, setTrans] = useState<{ next: number; dir: number } | null>(null);
  const [slid, setSlid] = useState(false);
  const cooldown = useRef(false);
  const accX = useRef(0);
  const transRef = useRef(false);
  // chrome shows the destination while sliding
  const exp = EXPERIMENTS[trans ? trans.next : i];

  const go = (dir: number) => {
    if (cooldown.current || transRef.current) return;
    cooldown.current = true;
    transRef.current = true;
    const next = (i + dir + EXPERIMENTS.length) % EXPERIMENTS.length;
    setTrans({ next, dir });
    setSlid(false);
    // let the start frame paint, then animate
    requestAnimationFrame(() => requestAnimationFrame(() => setSlid(true)));
    window.setTimeout(() => {
      setI(next);
      setTrans(null);
      setSlid(false);
      transRef.current = false;
    }, 700);
    window.setTimeout(() => { cooldown.current = false; }, 760);
  };

  // Horizontal swipe / shift-scroll flips effects; vertical wheel stays free
  // for each effect's own scroll feature.
  useEffect(() => {
    const onWheel = (e: WheelEvent) => {
      const dx = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : (e.shiftKey ? e.deltaY : 0);
      if (!dx) { accX.current = 0; return; }
      accX.current += dx;
      if (accX.current > 90) { accX.current = 0; go(1); }
      else if (accX.current < -90) { accX.current = 0; go(-1); }
    };
    const onKey = (e: KeyboardEvent) => {
      // brackets flip effects (arrows are reserved for effects that use them)
      if (e.key === "]" || e.key === "PageDown") go(1);
      else if (e.key === "[" || e.key === "PageUp") go(-1);
    };
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("wheel", onWheel); window.removeEventListener("keydown", onKey); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const enter = (dir: number) =>
    dir === 1
      ? "translateX(34%) translateZ(-760px) rotateY(-32deg) scale(0.82)"
      : "translateX(-34%) translateZ(-760px) rotateY(32deg) scale(0.82)";
  const exit = (dir: number) =>
    dir === 1
      ? "translateX(-34%) translateZ(-760px) rotateY(32deg) scale(0.82)"
      : "translateX(34%) translateZ(-760px) rotateY(-32deg) scale(0.82)";
  const TR = "transform 0.9s cubic-bezier(0.66,0,0.2,1), opacity 0.9s ease, filter 0.9s ease";

  const OutComp = EXPERIMENTS[i].Comp;
  const InComp = trans ? EXPERIMENTS[trans.next].Comp : null;

  return (
    <main className="fixed inset-0 overflow-hidden" style={{ background: "#03040a" }}>
      {/* 3D stage */}
      <div className="absolute inset-0" style={{ perspective: "1800px" }}>
        {/* outgoing / current artifact */}
        <div
          key={`scene-${i}`}
          className="absolute inset-0"
          style={{
            transformStyle: "preserve-3d",
            transform: trans && slid ? exit(trans.dir) : "none",
            opacity: trans && slid ? 0 : 1,
            filter: trans && slid ? "blur(10px) brightness(0.5)" : "none",
            transition: trans && slid ? TR : trans ? "none" : undefined,
          }}
        >
          <OutComp />
        </div>

        {/* incoming artifact */}
        {trans && InComp && (
          <div
            key={`scene-in-${trans.next}`}
            className="absolute inset-0"
            style={{
              transformStyle: "preserve-3d",
              transform: slid ? "none" : enter(trans.dir),
              opacity: slid ? 1 : 0,
              filter: slid ? "none" : "blur(10px) brightness(0.5)",
              transition: slid ? TR : "none",
            }}
          >
            <InComp />
          </div>
        )}
      </div>

      {/* ===== museum framing (pointer-events: none) ===== */}
      {/* room vignette */}
      <div
        className="fixed inset-0 z-40 pointer-events-none"
        style={{ background: "radial-gradient(ellipse 75% 70% at 50% 42%, transparent 40%, rgba(2,3,8,0.8) 100%)" }}
      />
      {/* glass case frame */}
      <div
        className="fixed inset-3 sm:inset-5 z-40 rounded-[20px] pointer-events-none"
        style={{
          border: "1px solid rgba(255,255,255,0.10)",
          boxShadow:
            "inset 0 0 120px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.18), 0 0 1px rgba(255,255,255,0.25)",
        }}
      />
      {/* glass top sheen */}
      <div
        className="fixed inset-x-3 sm:inset-x-5 top-3 sm:top-5 h-1/3 z-40 rounded-t-[20px] pointer-events-none"
        style={{ background: "linear-gradient(180deg, rgba(255,255,255,0.06), transparent)" }}
      />

      {/* top chrome */}
      <header className="fixed top-0 left-0 right-0 z-50 flex items-start justify-between px-7 sm:px-10 py-7 text-white/90 pointer-events-none">
        <span className="pointer-events-auto font-display text-sm tracking-[0.25em]">
          OXYGEN<span className="opacity-50">.STUDIO</span>
        </span>
        <a
          href="https://instagram.com/mind.cleanser"
          target="_blank"
          rel="noopener noreferrer"
          className="pointer-events-auto text-[11px] uppercase tracking-[0.3em] text-white/55 hover:text-white transition-colors"
        >
          @mind.cleanser
        </a>
      </header>

      {/* prev / next */}
      <button
        onClick={() => go(-1)}
        aria-label="Previous"
        className="fixed left-4 sm:left-8 top-1/2 -translate-y-1/2 z-50 grid h-12 w-12 place-items-center rounded-full backdrop-blur-md bg-white/[0.04] border border-white/12 text-white/80 hover:bg-white/10 hover:text-white transition-colors"
      >
        ‹
      </button>
      <button
        onClick={() => go(1)}
        aria-label="Next"
        className="fixed right-4 sm:right-8 top-1/2 -translate-y-1/2 z-50 grid h-12 w-12 place-items-center rounded-full backdrop-blur-md bg-white/[0.04] border border-white/12 text-white/80 hover:bg-white/10 hover:text-white transition-colors"
      >
        ›
      </button>

      {/* brass placard / pedestal label */}
      <div
        className="fixed bottom-7 left-1/2 -translate-x-1/2 z-50 text-center pointer-events-none transition-opacity duration-300"
        style={{ opacity: trans ? 0.45 : 1 }}
      >
        <div
          className="rounded-md px-7 py-3 border"
          style={{
            background: "linear-gradient(180deg, rgba(40,34,18,0.9), rgba(20,16,8,0.92))",
            borderColor: "rgba(216,180,110,0.35)",
            boxShadow: "0 10px 30px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,236,190,0.25)",
          }}
        >
          <div className="flex items-baseline justify-center gap-3">
            <span className="font-display text-[11px] tracking-[0.3em]" style={{ color: "#e6c891" }}>
              № {String((trans ? trans.next : i) + 1).padStart(2, "0")}
            </span>
            <span className="font-display text-base tracking-[0.12em]" style={{ color: "#f3e4c2" }}>
              {exp.name}
            </span>
          </div>
          <div className="mt-1 text-[9px] uppercase tracking-[0.3em]" style={{ color: "rgba(230,200,145,0.6)" }}>
            {exp.hint}
          </div>
        </div>
        <div className="mt-2 text-[9px] uppercase tracking-[0.3em] text-white/30">
          swipe · ‹ › · [ ] — {String((trans ? trans.next : i) + 1).padStart(2, "0")} / {EXPERIMENTS.length}
        </div>
      </div>
    </main>
  );
}
