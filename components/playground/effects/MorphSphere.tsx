"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

const N = 12000;

function shapes() {
  const sphere = new Float32Array(N * 3), cube = new Float32Array(N * 3), torus = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    // sphere
    const u = Math.random(), v = Math.random();
    const th = u * Math.PI * 2, ph = Math.acos(2 * v - 1), R = 5;
    sphere[i*3]=R*Math.sin(ph)*Math.cos(th); sphere[i*3+1]=R*Math.sin(ph)*Math.sin(th); sphere[i*3+2]=R*Math.cos(ph);
    // cube surface
    const s = 4.4; const face = (Math.random()*6)|0; const a=(Math.random()*2-1)*s, b=(Math.random()*2-1)*s;
    const pts=[[s,a,b],[-s,a,b],[a,s,b],[a,-s,b],[a,b,s],[a,b,-s]][face];
    cube[i*3]=pts[0]; cube[i*3+1]=pts[1]; cube[i*3+2]=pts[2];
    // torus
    const tu=Math.random()*Math.PI*2, tv=Math.random()*Math.PI*2, rr=3.6, tr=1.6;
    torus[i*3]=(rr+tr*Math.cos(tv))*Math.cos(tu); torus[i*3+1]=(rr+tr*Math.cos(tv))*Math.sin(tu); torus[i*3+2]=tr*Math.sin(tv);
  }
  return [sphere, cube, torus];
}

function Scene() {
  const ref = useRef<THREE.Points>(null);
  const morphT = useRef(0); const pulse = useRef(0); const hold = useRef(false);
  const { geo, S, vel } = useMemo(() => {
    const S = shapes();
    const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), vel = new Float32Array(N * 3);
    const a = new THREE.Color("#6ee7ff"), b = new THREE.Color("#fb7185");
    for (let i = 0; i < N; i++) {
      pos[i*3]=S[0][i*3]; pos[i*3+1]=S[0][i*3+1]; pos[i*3+2]=S[0][i*3+2];
      const c = a.clone().lerp(b, i / N);
      col[i*3]=c.r; col[i*3+1]=c.g; col[i*3+2]=c.b;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    return { geo, S, vel };
  }, []);

  useEffect(() => {
    const down = () => { pulse.current = 1; hold.current = true; };
    const up = () => { hold.current = false; };
    const wheel = (e: WheelEvent) => { morphT.current = Math.max(0, Math.min(2, morphT.current + e.deltaY * 0.0014)); };
    addEventListener("pointerdown", down); addEventListener("pointerup", up); addEventListener("wheel", wheel, { passive: true });
    return () => { removeEventListener("pointerdown", down); removeEventListener("pointerup", up); removeEventListener("wheel", wheel); };
  }, []);

  const morph = useRef(0);
  useFrame((_, dt) => {
    if (ref.current) { ref.current.rotation.y += dt * 0.25; ref.current.rotation.x += dt * 0.1; }
    morph.current += (morphT.current - morph.current) * 0.06;
    const a = Math.floor(morph.current), b = Math.min(2, a + 1), f = morph.current - a;
    const pos = geo.getAttribute("position").array as Float32Array;
    const p = pulse.current; pulse.current *= 0.95;
    for (let i = 0; i < N; i++) {
      const ix = i * 3;
      const tx = S[a][ix] + (S[b][ix] - S[a][ix]) * f;
      const ty = S[a][ix+1] + (S[b][ix+1] - S[a][ix+1]) * f;
      const tz = S[a][ix+2] + (S[b][ix+2] - S[a][ix+2]) * f;
      vel[ix]+=(tx-pos[ix])*0.04; vel[ix+1]+=(ty-pos[ix+1])*0.04; vel[ix+2]+=(tz-pos[ix+2])*0.04;
      const d = Math.hypot(pos[ix], pos[ix+1], pos[ix+2]) + 0.001;
      if (p > 0.01) { vel[ix]+=pos[ix]/d*p*2.4; vel[ix+1]+=pos[ix+1]/d*p*2.4; vel[ix+2]+=pos[ix+2]/d*p*2.4; }
      if (hold.current) { vel[ix]-=pos[ix]/d*0.7; vel[ix+1]-=pos[ix+1]/d*0.7; vel[ix+2]-=pos[ix+2]/d*0.7; }
      vel[ix]*=0.85; vel[ix+1]*=0.85; vel[ix+2]*=0.85;
      pos[ix]+=vel[ix]; pos[ix+1]+=vel[ix+1]; pos[ix+2]+=vel[ix+2];
    }
    geo.getAttribute("position").needsUpdate = true;
  });

  return (
    <points ref={ref} geometry={geo}>
      <pointsMaterial size={0.05} vertexColors transparent opacity={0.95} depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  );
}

export default function MorphSphere() {
  return (
    <div className="absolute inset-0">
      <Canvas dpr={[1, 2]} camera={{ position: [0, 0, 14], fov: 50 }}>
        <ambientLight intensity={0.6} />
        <Scene />
      </Canvas>
    </div>
  );
}
