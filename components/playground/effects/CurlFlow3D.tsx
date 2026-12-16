"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

const N = 9000;
const R = 9;

function Scene() {
  const ref = useRef<THREE.Points>(null);
  const { camera } = useThree();
  const speed = useRef(1), zoom = useRef(1), pulse = useRef(0), hold = useRef(false);

  const { geo, vel } = useMemo(() => {
    const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), vel = new Float32Array(N * 3);
    const a = new THREE.Color("#6ee7ff"), b = new THREE.Color("#c084fc");
    for (let i = 0; i < N; i++) {
      const r = Math.cbrt(Math.random()) * R;
      const th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
      pos[i*3]=r*Math.sin(ph)*Math.cos(th); pos[i*3+1]=r*Math.sin(ph)*Math.sin(th); pos[i*3+2]=r*Math.cos(ph);
      const c = a.clone().lerp(b, Math.random()); col[i*3]=c.r; col[i*3+1]=c.g; col[i*3+2]=c.b;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    return { geo, vel };
  }, []);

  useEffect(() => {
    const down = () => { pulse.current = 1; hold.current = true; };
    const up = () => { hold.current = false; };
    const wheel = (e: WheelEvent) => { zoom.current = Math.max(0.5, Math.min(2.4, zoom.current + e.deltaY * 0.001)); speed.current = Math.max(0.3, Math.min(3, speed.current + e.deltaY * 0.0008)); };
    addEventListener("pointerdown", down); addEventListener("pointerup", up); addEventListener("wheel", wheel, { passive: true });
    return () => { removeEventListener("pointerdown", down); removeEventListener("pointerup", up); removeEventListener("wheel", wheel); };
  }, []);

  useFrame((state, dt) => {
    if (ref.current) ref.current.rotation.y += dt * 0.1;
    camera.position.z += (16 * zoom.current - camera.position.z) * 0.06;
    const pos = geo.getAttribute("position").array as Float32Array;
    const t = state.clock.elapsedTime * 0.3;
    const f = 0.25, sp = speed.current;
    const p = pulse.current; pulse.current *= 0.96;
    for (let i = 0; i < N; i++) {
      const ix = i * 3, x = pos[ix], y = pos[ix+1], z = pos[ix+2];
      let vx = Math.sin(y*f + t) + Math.cos(z*f - t);
      let vy = Math.sin(z*f + t) + Math.cos(x*f - t);
      let vz = Math.sin(x*f + t) + Math.cos(y*f - t);
      const d = Math.hypot(x, y, z) + 0.001;
      if (p > 0.01) { vx += x/d*p*22; vy += y/d*p*22; vz += z/d*p*22; }
      if (hold.current) { vx -= x/d*6; vy -= y/d*6; vz -= z/d*6; vx += -y/d*9; vy += x/d*9; }
      vel[ix]+=(vx*sp-vel[ix])*0.1; vel[ix+1]+=(vy*sp-vel[ix+1])*0.1; vel[ix+2]+=(vz*sp-vel[ix+2])*0.1;
      pos[ix]+=vel[ix]*dt*3; pos[ix+1]+=vel[ix+1]*dt*3; pos[ix+2]+=vel[ix+2]*dt*3;
      if (Math.hypot(pos[ix],pos[ix+1],pos[ix+2]) > R*1.6) {
        const r = Math.random()*2; const th=Math.random()*6.28, ph=Math.acos(2*Math.random()-1);
        pos[ix]=r*Math.sin(ph)*Math.cos(th); pos[ix+1]=r*Math.sin(ph)*Math.sin(th); pos[ix+2]=r*Math.cos(ph);
        vel[ix]=vel[ix+1]=vel[ix+2]=0;
      }
    }
    geo.getAttribute("position").needsUpdate = true;
  });

  return (
    <points ref={ref} geometry={geo}>
      <pointsMaterial size={0.05} vertexColors transparent opacity={0.9} depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  );
}

export default function CurlFlow3D() {
  return (
    <div className="absolute inset-0">
      <Canvas dpr={[1, 2]} camera={{ position: [0, 0, 16], fov: 55 }}>
        <Scene />
      </Canvas>
    </div>
  );
}
