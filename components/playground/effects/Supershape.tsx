"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

const GT = 140, GP = 90, N = GT * GP;

function superR(angle: number, m: number, n1: number, n2: number, n3: number) {
  const t = (m * angle) / 4;
  const a = Math.pow(Math.abs(Math.cos(t)), n2);
  const b = Math.pow(Math.abs(Math.sin(t)), n3);
  return Math.pow(a + b, -1 / n1);
}

function Scene() {
  const ref = useRef<THREE.Points>(null);
  const mTarget = useRef(0); const pulse = useRef(0); const hold = useRef(false);
  const { geo, ang } = useMemo(() => {
    const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), ang = new Float32Array(N * 2);
    const a = new THREE.Color("#6ee7ff"), b = new THREE.Color("#fb7185");
    let k = 0;
    for (let i = 0; i < GT; i++) for (let j = 0; j < GP; j++) {
      const theta = -Math.PI + (i / GT) * 2 * Math.PI;
      const phi = -Math.PI / 2 + (j / GP) * Math.PI;
      ang[k*2] = theta; ang[k*2+1] = phi;
      const c = a.clone().lerp(b, j / GP); col[k*3]=c.r; col[k*3+1]=c.g; col[k*3+2]=c.b;
      k++;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    return { geo, ang };
  }, []);

  useEffect(() => {
    const down = () => { pulse.current = 1; hold.current = true; };
    const up = () => { hold.current = false; };
    const wheel = (e: WheelEvent) => { mTarget.current = Math.max(0, Math.min(14, mTarget.current + e.deltaY * 0.004)); };
    addEventListener("pointerdown", down); addEventListener("pointerup", up); addEventListener("wheel", wheel, { passive: true });
    return () => { removeEventListener("pointerdown", down); removeEventListener("pointerup", up); removeEventListener("wheel", wheel); };
  }, []);

  const mCur = useRef(3);
  const holdAmt = useRef(0);
  useFrame((state, dt) => {
    if (ref.current) { ref.current.rotation.y += dt * 0.3; ref.current.rotation.x += dt * 0.12; }
    mCur.current += (mTarget.current - mCur.current) * 0.05;
    pulse.current *= 0.95;
    holdAmt.current += ((hold.current ? 1 : 0) - holdAmt.current) * 0.06;
    const t = state.clock.elapsedTime;
    const m = 3 + mCur.current;
    const n1 = 0.3 + 0.6 + holdAmt.current * 2.4 + Math.sin(t * 0.5) * 0.2;
    const scale = 5 * (1 + pulse.current * 1.4);
    const pos = geo.getAttribute("position").array as Float32Array;
    for (let k = 0; k < N; k++) {
      const theta = ang[k*2], phi = ang[k*2+1];
      const r1 = superR(theta, m, n1, 1.7, 1.7);
      const r2 = superR(phi, m, n1, 1.7, 1.7);
      pos[k*3]   = scale * r1 * Math.cos(theta) * r2 * Math.cos(phi);
      pos[k*3+1] = scale * r1 * Math.sin(theta) * r2 * Math.cos(phi);
      pos[k*3+2] = scale * r2 * Math.sin(phi);
    }
    geo.getAttribute("position").needsUpdate = true;
  });

  return (
    <points ref={ref} geometry={geo}>
      <pointsMaterial size={0.045} vertexColors transparent opacity={0.9} depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  );
}

export default function Supershape() {
  return (
    <div className="absolute inset-0">
      <Canvas dpr={[1, 2]} camera={{ position: [0, 0, 16], fov: 50 }}>
        <Scene />
      </Canvas>
    </div>
  );
}
