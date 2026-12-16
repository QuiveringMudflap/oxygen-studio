"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

function Scene() {
  const ref = useRef<THREE.Points>(null);
  const pulse = useRef(0);
  const hold = useRef(false);
  const zoom = useRef(1);
  const { camera } = useThree();
  const N = 14000;

  const { geo, base, vel } = useMemo(() => {
    const pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
    const base = new Float32Array(N * 3), vel = new Float32Array(N * 3);
    const arms = 5;
    const core = new THREE.Color("#fff0c0"), inner = new THREE.Color("#9bd8ff"), outer = new THREE.Color("#c084fc");
    for (let i = 0; i < N; i++) {
      const r = Math.pow(Math.random(), 0.6) * 9;
      const ang = ((i % arms) / arms) * Math.PI * 2 + r * 0.5 + (Math.random() - 0.5) * 0.6;
      const x = Math.cos(ang) * r + (Math.random() - 0.5) * 0.4;
      const z = Math.sin(ang) * r + (Math.random() - 0.5) * 0.4;
      const y = (Math.random() - 0.5) * (0.4 + r * 0.05);
      base[i*3]=x; base[i*3+1]=y; base[i*3+2]=z;
      pos[i*3]=x; pos[i*3+1]=y; pos[i*3+2]=z;
      const c = r < 2 ? core.clone().lerp(inner, r / 2) : inner.clone().lerp(outer, (r - 2) / 7);
      col[i*3]=c.r; col[i*3+1]=c.g; col[i*3+2]=c.b;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    return { geo, base, vel };
  }, []);

  useEffect(() => {
    const down = () => { pulse.current = 1; hold.current = true; };
    const up = () => { hold.current = false; };
    const wheel = (e: WheelEvent) => { zoom.current = Math.max(0.4, Math.min(2.6, zoom.current + e.deltaY * 0.001)); };
    addEventListener("pointerdown", down); addEventListener("pointerup", up); addEventListener("wheel", wheel, { passive: true });
    return () => { removeEventListener("pointerdown", down); removeEventListener("pointerup", up); removeEventListener("wheel", wheel); };
  }, []);

  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.y += dt * 0.08;
    const pos = geo.getAttribute("position").array as Float32Array;
    const p = pulse.current; pulse.current *= 0.95;
    camera.position.z += (16 * zoom.current - camera.position.z) * 0.06;
    camera.lookAt(0, 0, 0);
    for (let i = 0; i < N; i++) {
      const ix = i * 3;
      vel[ix] += (base[ix] - pos[ix]) * 0.02;
      vel[ix+1] += (base[ix+1] - pos[ix+1]) * 0.02;
      vel[ix+2] += (base[ix+2] - pos[ix+2]) * 0.02;
      const d = Math.hypot(pos[ix], pos[ix+1], pos[ix+2]) + 0.001;
      if (p > 0.01) { vel[ix] += pos[ix]/d*p*2.0; vel[ix+1] += pos[ix+1]/d*p*2.0; vel[ix+2] += pos[ix+2]/d*p*2.0; }
      if (hold.current) { vel[ix] -= pos[ix]/d*0.5; vel[ix+1] -= pos[ix+1]/d*0.5; vel[ix+2] -= pos[ix+2]/d*0.5; vel[ix] += -pos[ix+2]/d*0.4; vel[ix+2] += pos[ix]/d*0.4; }
      vel[ix]*=0.9; vel[ix+1]*=0.9; vel[ix+2]*=0.9;
      pos[ix]+=vel[ix]; pos[ix+1]+=vel[ix+1]; pos[ix+2]+=vel[ix+2];
    }
    geo.getAttribute("position").needsUpdate = true;
  });

  return (
    <points ref={ref} geometry={geo}>
      <pointsMaterial size={0.045} vertexColors transparent opacity={0.95} depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  );
}

export default function Galaxy3D() {
  return (
    <div className="absolute inset-0">
      <Canvas dpr={[1, 2]} camera={{ position: [0, 6, 16], fov: 55 }}>
        <Scene />
      </Canvas>
    </div>
  );
}
