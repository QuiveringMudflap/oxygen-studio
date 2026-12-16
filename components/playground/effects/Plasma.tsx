"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { ShaderMaterial, Vector2 } from "three";
import type { Mesh } from "three";

const vertex = /* glsl */ `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;
const fragment = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform float uTime; uniform vec2 uMouse; uniform vec2 uRes; uniform float uFreq; uniform float uPulse;
  void main(){
    vec2 uv = vUv; float asp = uRes.x/uRes.y; vec2 p=(uv-0.5); p.x*=asp;
    vec2 m=(uMouse-0.5); m.x*=asp;
    float t = uTime*0.5; float k = uFreq;
    float v = 0.0;
    v += sin((p.x*8.0*k)+t);
    v += sin((p.y*8.0*k)+t*1.3);
    v += sin((p.x*6.0*k+p.y*6.0*k)+t*0.7);
    float md = distance(p,m);
    v += sin(md*16.0 - t*2.5)*(1.5 + uPulse*7.0);
    v *= 0.25;
    vec3 col = vec3(
      0.5+0.5*sin(6.28*v + 0.0),
      0.5+0.5*sin(6.28*v + 2.0),
      0.5+0.5*sin(6.28*v + 4.0)
    );
    // brand bias
    col = mix(col, vec3(0.43,0.36,1.0), 0.18);
    gl_FragColor = vec4(col,1.0);
  }
`;

function Plane() {
  const mesh = useRef<Mesh>(null);
  const { size } = useThree();
  const tm = useRef(new Vector2(0.5, 0.5));
  const freq = useRef(1); const pulse = useRef(0); const hold = useRef(false);
  const uniforms = useMemo(() => ({
    uTime: { value: 0 }, uMouse: { value: new Vector2(0.5, 0.5) }, uRes: { value: new Vector2(1, 1) },
    uFreq: { value: 1 }, uPulse: { value: 0 },
  }), []);
  const material = useMemo(() => new ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, uniforms }), [uniforms]);
  useEffect(() => {
    const down = () => { pulse.current = 1; hold.current = true; };
    const up = () => { hold.current = false; };
    const wheel = (e: WheelEvent) => { freq.current = Math.max(0.3, Math.min(3.5, freq.current + e.deltaY * 0.0016)); };
    addEventListener("pointerdown", down); addEventListener("pointerup", up); addEventListener("wheel", wheel, { passive: true });
    return () => { removeEventListener("pointerdown", down); removeEventListener("pointerup", up); removeEventListener("wheel", wheel); };
  }, []);
  useFrame((state) => {
    uniforms.uTime.value = state.clock.elapsedTime;
    uniforms.uRes.value.set(size.width, size.height);
    tm.current.set(state.pointer.x * 0.5 + 0.5, state.pointer.y * 0.5 + 0.5);
    uniforms.uMouse.value.lerp(tm.current, 0.1);
    uniforms.uFreq.value = freq.current;
    if (hold.current) pulse.current = Math.min(1, pulse.current + 0.04); else pulse.current *= 0.94;
    uniforms.uPulse.value = pulse.current;
  });
  return (
    <mesh ref={mesh} material={material} frustumCulled={false}>
      <planeGeometry args={[2, 2]} />
    </mesh>
  );
}

export default function Plasma() {
  return (
    <div className="absolute inset-0">
      <Canvas dpr={[1, 2]} gl={{ antialias: false }}>
        <Plane />
      </Canvas>
    </div>
  );
}
