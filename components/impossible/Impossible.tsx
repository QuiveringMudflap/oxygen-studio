"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Edges } from "@react-three/drei";
import { useMemo, useRef, useState } from "react";
import * as THREE from "three";

const L = 6; // cubes per beam

// Build the three axis-aligned beams of the impossible triangle.
// Ends (0,0,0) and (L,L,L) coincide under projection along (1,1,1) — that's the illusion.
function buildPositions(): [number, number, number][] {
  const p: [number, number, number][] = [];
  for (let i = 0; i <= L; i++) p.push([i, 0, 0]);      // beam along X
  for (let j = 1; j <= L; j++) p.push([L, j, 0]);      // beam along Y
  for (let k = 1; k <= L; k++) p.push([L, L, k]);      // beam along Z
  const c = [0, 0, 0];
  p.forEach((q) => { c[0] += q[0]; c[1] += q[1]; c[2] += q[2]; });
  c[0] /= p.length; c[1] /= p.length; c[2] /= p.length;
  return p.map((q) => [q[0] - c[0], q[1] - c[1], q[2] - c[2]]);
}

function Triangle({ speed }: { speed: number }) {
  const positions = useMemo(buildPositions, []);
  const group = useRef<THREE.Group>(null);
  const mats = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  const axis = useMemo(() => new THREE.Vector3(1, 1, 1).normalize(), []);
  const angle = useRef(0);

  useFrame((state, delta) => {
    // spin about the view diagonal — projection is invariant, so the illusion survives
    angle.current += delta * 0.35 * speed;
    if (group.current) group.current.quaternion.setFromAxisAngle(axis, angle.current);
    // endless colour current flowing around the loop
    const t = state.clock.elapsedTime;
    const n = positions.length;
    mats.current.forEach((m, i) => {
      if (!m) return;
      const hue = (((i / n) - t * 0.13) % 1 + 1) % 1;
      m.color.setHSL(hue, 0.72, 0.55);
      m.emissive.setHSL(hue, 0.9, 0.28);
    });
  });

  return (
    <group ref={group}>
      {positions.map((pos, i) => (
        <mesh key={i} position={pos}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial
            ref={(el) => { mats.current[i] = el as THREE.MeshStandardMaterial | null; }}
            metalness={0.35}
            roughness={0.35}
          />
          <Edges threshold={15} color="#07060f" />
        </mesh>
      ))}
    </group>
  );
}

function Rig({ reveal }: { reveal: boolean }) {
  const { camera } = useThree();
  const target = useMemo(() => new THREE.Vector3(0, 0, 0), []);
  const onAxis = useMemo(() => new THREE.Vector3(1, 1, 1).normalize().multiplyScalar(24), []);
  const offAxis = useMemo(() => new THREE.Vector3(1.9, 1.0, -0.2).normalize().multiplyScalar(24), []);
  useFrame(() => {
    camera.position.lerp(reveal ? offAxis : onAxis, 0.05);
    camera.up.set(0, 1, 0);
    camera.lookAt(target);
    camera.updateProjectionMatrix();
  });
  return null;
}

export default function Impossible() {
  const [reveal, setReveal] = useState(false);
  const [speed, setSpeed] = useState(1);

  return (
    <main className="relative w-full h-[100svh] overflow-hidden" style={{ background: "radial-gradient(120% 120% at 50% 45%, #14122b 0%, #06040d 70%)" }}>
      <div className="absolute inset-0">
        <Canvas
          orthographic
          camera={{ position: [14, 14, 14], zoom: 44, near: 0.1, far: 200 }}
          gl={{ preserveDrawingBuffer: true, antialias: true }}
          dpr={[1, 2]}
        >
          <ambientLight intensity={0.55} />
          <directionalLight position={[8, 12, 6]} intensity={1.1} />
          <directionalLight position={[-8, -4, -10]} intensity={0.5} color="#6ea8ff" />
          <Triangle speed={speed} />
          <Rig reveal={reveal} />
        </Canvas>
      </div>

      {/* overlay UI */}
      <div className="absolute inset-x-0 top-0 p-6 sm:p-10 pointer-events-none">
        <div className="font-display text-[11px] tracking-[0.3em] uppercase" style={{ color: "#8b93ad" }}>OXYGEN.STUDIO</div>
        <h1 className="font-display font-bold mt-2" style={{ fontSize: "clamp(28px,6vw,64px)", letterSpacing: "-0.03em", lineHeight: 0.95, color: "#f4f6fb" }}>
          The Impossible<br />Triangle
        </h1>
        <p className="mt-3 max-w-md text-sm" style={{ color: "#9aa3b8" }}>
          A real 3D object that cannot exist. It only closes when viewed straight down the diagonal — so it spins about that exact axis, forever.
        </p>
      </div>

      <div className="absolute inset-x-0 bottom-0 p-6 sm:p-10 flex flex-wrap items-center gap-3">
        <button
          onClick={() => setReveal((r) => !r)}
          className="rounded-full px-5 py-3 text-sm font-medium noise-ring hover:opacity-90 transition"
          style={{ background: reveal ? "#fb7185" : "#f4f6fb", color: "#06040d" }}
        >
          {reveal ? "↺ restore the illusion" : "👁 reveal the trick"}
        </button>
        <button
          onClick={() => setSpeed((s) => (s === 1 ? 3 : s === 3 ? 0 : 1))}
          className="rounded-full px-5 py-3 text-sm font-medium noise-ring hover:opacity-90 transition"
          style={{ background: "transparent", color: "#f4f6fb", border: "1px solid rgba(255,255,255,0.2)" }}
        >
          {speed === 1 ? "⏩ faster" : speed === 3 ? "⏸ pause" : "▶ spin"}
        </button>
        <a href="/vault" className="text-xs hover-line ml-auto" style={{ color: "#5a627a" }}>the vault →</a>
      </div>
    </main>
  );
}
