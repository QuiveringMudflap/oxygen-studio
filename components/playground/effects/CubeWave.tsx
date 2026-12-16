"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

const G = 42;
const SPAN = 26;

function Scene() {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const amp = useRef(1.2); const hold = useRef(0); const ripples = useRef<{ x: number; z: number; t: number }[]>([]);
  const { pointer } = useThree();
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const color = useMemo(() => new THREE.Color(), []);

  useEffect(() => {
    const down = () => {
      ripples.current.push({ x: pointer.x * SPAN / 2, z: -pointer.y * SPAN / 2, t: 0 });
      if (ripples.current.length > 10) ripples.current.shift();
      hold.current = 1;
    };
    const up = () => { hold.current = 0; };
    const wheel = (e: WheelEvent) => { amp.current = Math.max(0.2, Math.min(4, amp.current + e.deltaY * 0.0016)); };
    addEventListener("pointerdown", down); addEventListener("pointerup", up); addEventListener("wheel", wheel, { passive: true });
    return () => { removeEventListener("pointerdown", down); removeEventListener("pointerup", up); removeEventListener("wheel", wheel); };
  }, [pointer]);

  useFrame((state) => {
    const m = mesh.current!; const t = state.clock.elapsedTime;
    const rs = ripples.current;
    for (let i = rs.length - 1; i >= 0; i--) { rs[i].t += 0.04; if (rs[i].t > 8) rs.splice(i, 1); }
    let idx = 0;
    const half = (G - 1) / 2;
    for (let gx = 0; gx < G; gx++) {
      for (let gz = 0; gz < G; gz++) {
        const x = ((gx - half) / G) * SPAN;
        const z = ((gz - half) / G) * SPAN;
        const dC = Math.hypot(x, z);
        let y = Math.sin(dC * 0.5 - t * 2) * amp.current;
        for (const r of rs) {
          const d = Math.hypot(x - r.x, z - r.z);
          y += Math.sin(d * 0.8 - r.t * 4) * Math.exp(-Math.abs(d * 0.4 - r.t * 1.6)) * 3.2;
        }
        y += hold.current * 2.2;
        dummy.position.set(x, y, z);
        dummy.scale.setScalar(0.42);
        dummy.updateMatrix();
        m.setMatrixAt(idx, dummy.matrix);
        color.setHSL(0.55 + y * 0.04, 0.85, 0.55 + y * 0.05);
        m.setColorAt(idx, color);
        idx++;
      }
    }
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.rotation.y = Math.sin(t * 0.1) * 0.2;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, G * G]}>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial vertexColors metalness={0.3} roughness={0.4} />
    </instancedMesh>
  );
}

export default function CubeWave() {
  return (
    <div className="absolute inset-0">
      <Canvas dpr={[1, 2]} camera={{ position: [0, 14, 22], fov: 50 }} onCreated={({ camera }) => camera.lookAt(0, 0, 0)}>
        <ambientLight intensity={0.5} />
        <directionalLight position={[10, 20, 10]} intensity={1.6} color="#a8e7ff" />
        <directionalLight position={[-10, 6, -8]} intensity={1} color="#fb7185" />
        <Scene />
      </Canvas>
    </div>
  );
}
