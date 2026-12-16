"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

const N = 9000;

function Scene() {
  const ref = useRef<THREE.Points>(null);
  const speed = useRef(1); const hold = useRef(false); const reseed = useRef(false);
  const { geo, raw } = useMemo(() => {
    const raw = new Float32Array(N * 3);
    const pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
    const a = new THREE.Color("#6ee7ff"), b = new THREE.Color("#c084fc");
    for (let i = 0; i < N; i++) {
      raw[i*3]=(Math.random()-0.5)*2; raw[i*3+1]=(Math.random()-0.5)*2; raw[i*3+2]=20+(Math.random()-0.5)*2;
      const c = a.clone().lerp(b, i / N); col[i*3]=c.r; col[i*3+1]=c.g; col[i*3+2]=c.b;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    return { geo, raw };
  }, []);

  useEffect(() => {
    const down = () => { hold.current = true; reseed.current = true; };
    const up = () => { hold.current = false; };
    const wheel = (e: WheelEvent) => { speed.current = Math.max(0.15, Math.min(3, speed.current + e.deltaY * 0.0014)); };
    addEventListener("pointerdown", down); addEventListener("pointerup", up); addEventListener("wheel", wheel, { passive: true });
    return () => { removeEventListener("pointerdown", down); removeEventListener("pointerup", up); removeEventListener("wheel", wheel); };
  }, []);

  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.y += dt * 0.15;
    const pos = geo.getAttribute("position").array as Float32Array;
    const s = 10, r = 28, bb = 8 / 3;
    const step = hold.current ? 0.0015 : 0.006 * speed.current;
    if (reseed.current) {
      reseed.current = false;
      for (let i = 0; i < N; i++) { raw[i*3]=(Math.random()-0.5)*30; raw[i*3+1]=(Math.random()-0.5)*30; raw[i*3+2]=20+(Math.random()-0.5)*30; }
    }
    for (let i = 0; i < N; i++) {
      const ix = i * 3;
      const x = raw[ix], y = raw[ix+1], z = raw[ix+2];
      raw[ix]   = x + step * (s * (y - x));
      raw[ix+1] = y + step * (x * (r - z) - y);
      raw[ix+2] = z + step * (x * y - bb * z);
      pos[ix] = raw[ix] * 0.32;
      pos[ix+1] = raw[ix+1] * 0.32;
      pos[ix+2] = (raw[ix+2] - 25) * 0.32;
    }
    geo.getAttribute("position").needsUpdate = true;
  });

  return (
    <points ref={ref} geometry={geo}>
      <pointsMaterial size={0.06} vertexColors transparent opacity={0.9} depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  );
}

export default function Lorenz3D() {
  return (
    <div className="absolute inset-0">
      <Canvas dpr={[1, 2]} camera={{ position: [0, 0, 16], fov: 55 }}>
        <Scene />
      </Canvas>
    </div>
  );
}
