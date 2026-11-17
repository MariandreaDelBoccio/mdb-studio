import { Canvas, useFrame } from "@react-three/fiber";
import { MeshDistortMaterial } from "@react-three/drei";
import { useMemo, useRef } from "react";
import * as THREE from "three";

type Props = {
  pointer: { x: number; y: number };
  accent: string;
  reduced: boolean;
  mobile: boolean;
};

function tint(hex: string, mix: string, amount: number) {
  return new THREE.Color(hex).lerp(new THREE.Color(mix), amount);
}

function FluidField({
  pointer,
  accent,
  mobile,
}: {
  pointer: { x: number; y: number };
  accent: string;
  mobile: boolean;
}) {
  const root = useRef<THREE.Group>(null);
  const a = useRef<THREE.Mesh>(null);
  const b = useRef<THREE.Mesh>(null);
  const c = useRef<THREE.Mesh>(null);

  const colors = useMemo(
    () => ({
      primary: tint(accent, "#a84848", 0.48),
      lilac: tint("#ddd6ea", "#6f5a9a", 0.4),
      sage: tint("#d4d8c6", "#5f7048", 0.35),
      ink: tint("#1a1a1a", "#4a3428", 0.15),
    }),
    [accent],
  );

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    if (root.current) {
      root.current.rotation.y = THREE.MathUtils.damp(
        root.current.rotation.y,
        pointer.x * 0.22,
        2.2,
        dt,
      );
      root.current.rotation.x = THREE.MathUtils.damp(
        root.current.rotation.x,
        -pointer.y * 0.12,
        2.2,
        dt,
      );
    }

    if (a.current) {
      a.current.position.x = THREE.MathUtils.damp(
        a.current.position.x,
        0.55 + pointer.x * 0.55,
        2.4,
        dt,
      );
      a.current.position.y = THREE.MathUtils.damp(
        a.current.position.y,
        0.15 + Math.sin(t * 0.55) * 0.18 + pointer.y * 0.25,
        2.4,
        dt,
      );
      a.current.rotation.z = t * 0.12;
    }
    if (b.current) {
      b.current.position.x = THREE.MathUtils.damp(
        b.current.position.x,
        -0.35 + pointer.x * 0.35,
        2.1,
        dt,
      );
      b.current.position.y = THREE.MathUtils.damp(
        b.current.position.y,
        -0.25 + Math.cos(t * 0.4) * 0.2,
        2.1,
        dt,
      );
      b.current.rotation.x = t * 0.08;
    }
    if (c.current) {
      c.current.position.x = THREE.MathUtils.damp(
        c.current.position.x,
        0.1 + pointer.x * 0.2,
        1.8,
        dt,
      );
      c.current.position.y = THREE.MathUtils.damp(
        c.current.position.y,
        0.55 + Math.sin(t * 0.33 + 1.2) * 0.12,
        1.8,
        dt,
      );
      c.current.rotation.y = -t * 0.1;
    }
  });

  const distort = mobile ? 0.28 : 0.42;
  const speed = mobile ? 1.4 : 2.1;

  return (
    <group ref={root} position={[0.85, 0.05, 0]} scale={mobile ? 1.05 : 1.35}>
      <mesh ref={a} scale={1.55} position={[0.35, 0.1, 0]}>
        <sphereGeometry args={[1, 64, 64]} />
        <MeshDistortMaterial
          color={colors.primary}
          roughness={0.18}
          metalness={0.12}
          distort={distort}
          speed={speed}
          clearcoat={0.7}
          clearcoatRoughness={0.28}
        />
      </mesh>
      <mesh ref={b} scale={1.2} position={[-0.55, -0.35, -0.35]}>
        <sphereGeometry args={[1, 48, 48]} />
        <MeshDistortMaterial
          color={colors.lilac}
          roughness={0.24}
          metalness={0.08}
          distort={distort * 0.85}
          speed={speed * 0.85}
          clearcoat={0.55}
        />
      </mesh>
      <mesh ref={c} scale={0.85} position={[0.05, 0.6, 0.4]}>
        <sphereGeometry args={[1, 48, 48]} />
        <MeshDistortMaterial
          color={colors.sage}
          roughness={0.22}
          metalness={0.06}
          distort={distort * 0.7}
          speed={speed * 1.1}
          clearcoat={0.45}
        />
      </mesh>
    </group>
  );
}

function Lights({ pointer }: { pointer: { x: number; y: number } }) {
  const spot = useRef<THREE.SpotLight>(null);
  useFrame((_, dt) => {
    if (!spot.current) return;
    spot.current.position.x = THREE.MathUtils.damp(
      spot.current.position.x,
      1.2 + pointer.x * 1.4,
      3,
      dt,
    );
    spot.current.position.y = THREE.MathUtils.damp(
      spot.current.position.y,
      1.6 + pointer.y * 0.8,
      3,
      dt,
    );
  });

  return (
    <>
      <ambientLight intensity={0.85} />
      <hemisphereLight args={["#fff7ef", "#c9b8a8", 0.95]} />
      <directionalLight position={[-2, 1.5, 2]} intensity={0.55} color="#ffe0c8" />
      <spotLight
        ref={spot}
        position={[1.2, 1.6, 3]}
        angle={0.55}
        penumbra={0.85}
        intensity={2.4}
        color="#ffd4b8"
        distance={16}
      />
    </>
  );
}

export function HeroWorld(props: Props) {
  if (props.reduced) return null;
  return (
    <Canvas
      dpr={props.mobile ? [1, 1.25] : [1, 1.75]}
      camera={{ position: [0, 0, 4.2], fov: 36, near: 0.1, far: 30 }}
      gl={{
        antialias: !props.mobile,
        alpha: true,
        powerPreference: "high-performance",
      }}
      onCreated={({ gl }) => {
        gl.setClearColor(0x000000, 0);
      }}
    >
      <Lights pointer={props.pointer} />
      <FluidField
        pointer={props.pointer}
        accent={props.accent}
        mobile={props.mobile}
      />
    </Canvas>
  );
}
