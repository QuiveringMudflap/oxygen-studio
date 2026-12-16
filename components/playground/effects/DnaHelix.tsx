"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

const PAIRS = 140;
const N = PAIRS * 2 + PAIRS * 5; // two strands + rungs

function Scene() {
  const ref = useRef<THREE.Points>(null);
  const twist = useRef(1); const expand = useRef(false); const pulse = useRef(0);
  const { geo } = useMemo(() => {
    const pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
    const a = new THREE.Color("#6ee7ff"), b = new THREE.Color("#fb7185"), g = new THREE.Color("#c084fc");
    for (let i = 0; i < N; i++) {
      const c = i < PAIRS * 2 ? (i % 2 === 0 ? a : b) : g;
      col[i*3]=c.r; col[i*3+1]=c.g; col[i*3+2]=c.b;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    return { geo };
  }, []);

  useEffect(() => {
    const down = () => { expand.current = true; pulse.current = 1; };
    const up = () => { expand.current = false; };
    const wheel = (e: WheelEvent) => { twist.current = Math.max(0.3, Math.min(3, twist.current + e.deltaY * 0.0016)); };
    addEventListener("pointerdown", down); addEventListener("pointerup", up); addEventListener("wheel", wheel, { passive: true });
    return () => { removeEventListener("pointerdown", down); removeEventListener("pointerup", up); removeEventListener("wheel", wheel); };
  }, []);

  const radCur = useRef(2.2);
  useFrame((state, dt) => {
    if (ref.current) ref.current.rotation.y += dt * 0.5;
    pulse.current *= 0.95;
    radCur.current += ((expand.current ? 4.6 : 2.2) - radCur.current) * 0.08;
    const pos = geo.getAttribute("position").array as Float32Array;
    const t = state.clock.elapsedTime;
    const H = 16;
    let idx = 0;
    for (let i = 0; i < PAIRS; i++) {
      const y = (i / (PAIRS - 1) - 0.5) * H;
      const ph = i * 0.4 * twist.current + t;
      const wave = 1 + Math.sin(i * 0.5 - t * 6) * pulse.current * 1.3;
      const r = radCur.current * wave;
      const ax = Math.cos(ph) * r, az = Math.sin(ph) * r;
      const bx = Math.cos(ph + Math.PI) * r, bz = Math.sin(ph + Math.PI) * r;
      pos[idx*3]=ax; pos[idx*3+1]=y; pos[idx*3+2]=az; idx++;
      pos[idx*3]=bx; pos[idx*3+1]=y; pos[idx*3+2]=bz; idx++;
      for (let k = 0; k < 5; k++) {
        const f = k / 4;
        pos[idx*3]=ax+(bx-ax)*f; pos[idx*3+1]=y; pos[idx*3+2]=az+(bz-az)*f; idx++;
      }
    }
    geo.getAttribute("position").needsUpdate = true;
  });

  return (
    <points ref={ref} geometry={geo}>
      <pointsMaterial size={0.16} vertexColors transparent opacity={0.95} depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  );
}

export default function DnaHelix() {
  return (
    <div className="absolute inset-0">
      <Canvas dpr={[1, 2]} camera={{ position: [0, 0, 20], fov: 50 }}>
        <Scene />
      </Canvas>
    </div>
  );
}
