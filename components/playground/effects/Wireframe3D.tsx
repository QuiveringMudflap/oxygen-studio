"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import type { Mesh } from "three";

// shared interaction state for this effect
const zoom = { v: 1 };
const pulse = { v: 0 };
const hold = { on: false };

function Knot() {
  const mesh = useRef<Mesh>(null);
  const { pointer, camera } = useThree();
  useEffect(() => {
    const down = () => { pulse.v = 1; hold.on = true; };
    const up = () => { hold.on = false; };
    const wheel = (e: WheelEvent) => { zoom.v = Math.max(0.5, Math.min(2.4, zoom.v + e.deltaY * 0.001)); };
    addEventListener("pointerdown", down); addEventListener("pointerup", up); addEventListener("wheel", wheel, { passive: true });
    return () => { removeEventListener("pointerdown", down); removeEventListener("pointerup", up); removeEventListener("wheel", wheel); };
  }, []);
  useFrame((state, dt) => {
    if (!mesh.current) return;
    const t = state.clock.elapsedTime;
    const spin = hold.on ? 6 : 2;
    mesh.current.rotation.x += dt * 0.3 + pointer.y * dt * spin;
    mesh.current.rotation.y += dt * 0.4 + pointer.x * dt * spin;
    pulse.v *= 0.92;
    const s = (1 + Math.sin(t * 1.2) * 0.06 + pulse.v * 0.6);
    mesh.current.scale.setScalar(s);
    camera.position.z += (4.5 * zoom.v - camera.position.z) * 0.06;
  });
  return (
    <mesh ref={mesh}>
      <torusKnotGeometry args={[1.1, 0.34, 220, 32]} />
      <meshBasicMaterial color="#7cc8ff" wireframe />
    </mesh>
  );
}

function Knot2() {
  const mesh = useRef<Mesh>(null);
  useFrame((_, dt) => {
    if (!mesh.current) return;
    mesh.current.rotation.x -= dt * 0.15;
    mesh.current.rotation.z += dt * 0.2;
  });
  return (
    <mesh ref={mesh} scale={1.8}>
      <icosahedronGeometry args={[1.4, 1]} />
      <meshBasicMaterial color="#c084fc" wireframe transparent opacity={0.25} />
    </mesh>
  );
}

export default function Wireframe3D() {
  return (
    <div className="absolute inset-0" style={{ background: "#04050a" }}>
      <Canvas dpr={[1, 2]} camera={{ position: [0, 0, 4.5], fov: 50 }}>
        <Knot />
        <Knot2 />
      </Canvas>
    </div>
  );
}
