"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

const N = 4000;
const DEPTH = 60;

function Scene() {
  const ref = useRef<THREE.Points>(null);
  const speed = useRef(1); const boost = useRef(false); const pulse = useRef(0);
  const { pointer } = useThree();
  const { geo, ang, rad } = useMemo(() => {
    const pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
    const ang = new Float32Array(N), rad = new Float32Array(N);
    const a = new THREE.Color("#6ee7ff"), b = new THREE.Color("#fb7185");
    for (let i = 0; i < N; i++) {
      ang[i] = Math.random() * Math.PI * 2;
      rad[i] = 4 + Math.random() * 1.6;
      pos[i*3] = Math.cos(ang[i]) * rad[i];
      pos[i*3+1] = Math.sin(ang[i]) * rad[i];
      pos[i*3+2] = -Math.random() * DEPTH;
      const c = a.clone().lerp(b, Math.random()); col[i*3]=c.r; col[i*3+1]=c.g; col[i*3+2]=c.b;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    return { geo, ang, rad };
  }, []);

  useEffect(() => {
    const down = () => { boost.current = true; pulse.current = 1; };
    const up = () => { boost.current = false; };
    const wheel = (e: WheelEvent) => { speed.current = Math.max(0.3, Math.min(4, speed.current + e.deltaY * 0.0016)); };
    addEventListener("pointerdown", down); addEventListener("pointerup", up); addEventListener("wheel", wheel, { passive: true });
    return () => { removeEventListener("pointerdown", down); removeEventListener("pointerup", up); removeEventListener("wheel", wheel); };
  }, []);

  useFrame((state, dt) => {
    const pos = geo.getAttribute("position").array as Float32Array;
    const sp = (boost.current ? 30 : 14) * speed.current * dt * (1 + pulse.current * 2.5);
    const t = state.clock.elapsedTime;
    pulse.current *= 0.95;
    const cx = pointer.x * 2, cy = pointer.y * 2;
    for (let i = 0; i < N; i++) {
      const ix = i * 3;
      let z = pos[ix+2] + sp;
      if (z > 6) { z -= DEPTH; ang[i] = Math.random() * Math.PI * 2; }
      const twist = t * 0.4 + z * 0.05;
      pos[ix] = Math.cos(ang[i] + twist) * rad[i] + cx;
      pos[ix+1] = Math.sin(ang[i] + twist) * rad[i] + cy;
      pos[ix+2] = z;
    }
    geo.getAttribute("position").needsUpdate = true;
    const mat = (ref.current!.material as THREE.PointsMaterial);
    mat.size = 0.12 + pulse.current * 0.6;
  });

  return (
    <points ref={ref} geometry={geo}>
      <pointsMaterial size={0.12} vertexColors transparent opacity={0.95} depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  );
}

export default function VortexTunnel() {
  return (
    <div className="absolute inset-0">
      <Canvas dpr={[1, 2]} camera={{ position: [0, 0, 6], fov: 75 }}>
        <Scene />
      </Canvas>
    </div>
  );
}
