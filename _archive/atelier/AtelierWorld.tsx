import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Line, Text } from "@react-three/drei";
import {
  Bloom,
  EffectComposer,
  Noise,
  Vignette,
} from "@react-three/postprocessing";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { activeBeat, beatVisible, type BeatId } from "./beats";
import { buildWriteStory } from "./alluraPath";
import { useCraft } from "./craftStore";

const INK = "#141414";
const ACCENT = "#f2a4a4";
const LILAC = "#b8a4f0";
const SAGE = "#9fbf8a";
const PAPER = "#ffffff";
const DESK = "#f7c8c8";
const BG = "#fff5f0";
const ALLURA = "/fonts/Allura-Regular.ttf";
const Y = 0.05;

type Props = {
  cine: number;
  cineDone: boolean;
  progress: number;
  velocity: number;
  reduced: boolean;
  mobile: boolean;
  pointer: { x: number; y: number };
};

function drawAmount(
  cine: number,
  cineDone: boolean,
  progress: number,
  lettersEnd: number,
) {
  const le = lettersEnd || 0.36;
  if (cineDone) return THREE.MathUtils.clamp(le + progress * (1 - le), 0, 1);
  if (cine < 0.12) return 0;
  if (cine < 0.8) return ((cine - 0.12) / 0.68) * le;
  return le;
}

const CAM: Record<BeatId, THREE.Vector3> = {
  table: new THREE.Vector3(0, 3.2, 3.0),
  sketch: new THREE.Vector3(0.08, 2.8, 2.5),
  type: new THREE.Vector3(-0.04, 2.65, 2.35),
  ink: new THREE.Vector3(0.12, 2.5, 2.3),
  assemble: new THREE.Vector3(0, 2.75, 2.6),
  finish: new THREE.Vector3(0, 3.35, 3.25),
};

function CameraRig({
  cineDone,
  progress,
  velocity,
}: {
  cineDone: boolean;
  progress: number;
  velocity: number;
}) {
  const { camera } = useThree();
  const target = useMemo(() => new THREE.Vector3(), []);
  const look = useMemo(() => new THREE.Vector3(0, 0.05, 0.18), []);

  useFrame((_, dt) => {
    if (!cineDone) {
      look.set(0, 0.05, 0.3);
      target.set(0, 3.05, 2.7);
    } else {
      target.copy(CAM[activeBeat(progress)]);
      look.set(0, 0.05, -0.22);
    }
    target.x += THREE.MathUtils.clamp(velocity * 0.008, -0.2, 0.2);
    camera.position.lerp(target, 1 - Math.exp(-dt * 3.2));
    camera.lookAt(look);
  });

  return null;
}

/** Allura is the writing. A world clip follows the brush so letters don’t pop in. */
function AlluraWord({
  draw,
  lettersEnd,
  wordLeft,
  wordRight,
}: {
  draw: number;
  lettersEnd: number;
  wordLeft: number;
  wordRight: number;
}) {
  const t = THREE.MathUtils.clamp(draw / Math.max(0.001, lettersEnd), 0, 1);
  if (t < 0.02) return null;
  const clipRight = THREE.MathUtils.lerp(-1.4, 1.4, t);
  void wordLeft;
  void wordRight;
  return (
    <group position={[0, Y + 0.02, 0.34]} rotation={[-Math.PI / 2, 0, 0]}>
      <Text
        font={ALLURA}
        fontSize={1.18}
        anchorX="center"
        anchorY="middle"
        color={INK}
        fillOpacity={0.95}
        clipRect={[-2, -0.9, clipRight, 0.9]}
      >
        mdb+
      </Text>
      {t > 0.82 ? (
        <Text
          font={ALLURA}
          fontSize={1.08}
          position={[1.02, 0.012, 0.002]}
          anchorX="center"
          anchorY="middle"
          color={ACCENT}
          fillOpacity={THREE.MathUtils.smoothstep(0.82, 0.96, t)}
        >
          +
        </Text>
      ) : null}
    </group>
  );
}

function strokePrefix(pts: THREE.Vector3[], local: number) {
  if (pts.length < 2 || local <= 0) return null;
  if (local >= 1) return pts;
  const lengths: number[] = [0];
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    total += pts[i].distanceTo(pts[i - 1]);
    lengths.push(total);
  }
  const want = total * THREE.MathUtils.clamp(local, 0, 1);
  const out: THREE.Vector3[] = [pts[0].clone()];
  for (let i = 1; i < pts.length; i++) {
    if (lengths[i] <= want) {
      out.push(pts[i].clone());
      continue;
    }
    const span = lengths[i] - lengths[i - 1] || 1;
    const u = (want - lengths[i - 1]) / span;
    out.push(new THREE.Vector3().lerpVectors(pts[i - 1], pts[i], u));
    break;
  }
  return out.length >= 2 ? out : null;
}

/** Straight ink — browser chrome, not scribbles */
function BrowserInk({
  draw,
  strokes,
}: {
  draw: number;
  strokes: ReturnType<typeof buildWriteStory>["strokes"];
}) {
  return (
    <group>
      {strokes.map((s, i) => {
        const local = (draw - s.start) / Math.max(0.001, s.end - s.start);
        const pts = strokePrefix(s.pts, local);
        if (!pts) return null;
        return (
          <Line
            key={i}
            points={pts}
            color={s.color}
            lineWidth={1.6}
            transparent
            opacity={0.88}
          />
        );
      })}
    </group>
  );
}

function Brush({
  draw,
  cine,
  cineDone,
  pointer,
  velocity,
  story,
}: {
  draw: number;
  cine: number;
  cineDone: boolean;
  pointer: { x: number; y: number };
  velocity: number;
  story: ReturnType<typeof buildWriteStory>;
}) {
  const group = useRef<THREE.Group>(null);
  const tip = useMemo(() => new THREE.Vector3(), []);
  const tangent = useMemo(() => new THREE.Vector3(), []);
  const idle = useRef(0);

  useFrame((_, dt) => {
    if (!group.current) return;
    idle.current += dt;

    const t = THREE.MathUtils.clamp(draw, 0.001, 0.999);
    story.sample(t, tip);
    story.tangentAt(t, tangent);

    if (!cineDone && cine < 0.12 && draw < 0.01) {
      tip.set(-1.55 + (cine / 0.12) * 0.2, 0.38, 0.85);
    }

    tip.x += pointer.x * 0.01;
    tip.z -= pointer.y * 0.008;
    tip.y +=
      (draw > 0.006 ? 0.016 : 0.16) +
      Math.sin(idle.current * 2) * 0.004 +
      Math.min(0.04, Math.abs(velocity) * 0.004);

    group.current.position.lerp(tip, 1 - Math.exp(-dt * 16));

    const yaw = Math.atan2(tangent.x, tangent.z);
    group.current.rotation.order = "YXZ";
    group.current.rotation.y = THREE.MathUtils.lerp(
      group.current.rotation.y,
      yaw + 0.08,
      1 - Math.exp(-dt * 8),
    );
    group.current.rotation.x = THREE.MathUtils.lerp(
      group.current.rotation.x,
      -0.55,
      1 - Math.exp(-dt * 8),
    );
    group.current.rotation.z = Math.sin(idle.current * 1.2) * 0.02;
  });

  return (
    <group ref={group} position={[-1.35, 0.28, 0.34]} rotation={[-0.55, 0.1, 0]}>
      <mesh position={[0, 0.012, 0]} castShadow>
        <sphereGeometry args={[0.016, 12, 12]} />
        <meshStandardMaterial
          color={ACCENT}
          emissive={ACCENT}
          emissiveIntensity={0.3}
          roughness={0.35}
        />
      </mesh>
      <mesh position={[0, 0.08, 0]} rotation={[Math.PI, 0, 0]} castShadow>
        <coneGeometry args={[0.028, 0.12, 10]} />
        <meshStandardMaterial color="#2c2420" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.15, 0]} castShadow>
        <cylinderGeometry args={[0.024, 0.022, 0.07, 12]} />
        <meshStandardMaterial color="#d4c4a8" metalness={0.55} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.48, 0]} castShadow>
        <cylinderGeometry args={[0.019, 0.024, 0.64, 12]} />
        <meshStandardMaterial color="#6b4530" roughness={0.7} />
      </mesh>
    </group>
  );
}

function Desk() {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <planeGeometry args={[10, 7]} />
        <meshStandardMaterial color={DESK} roughness={0.9} />
      </mesh>
      <mesh
        rotation={[-Math.PI / 2, 0, 0.008]}
        position={[0, 0.01, 0.04]}
        receiveShadow
      >
        <planeGeometry args={[3.6, 2.5]} />
        <meshStandardMaterial color={PAPER} roughness={0.92} />
      </mesh>
    </group>
  );
}

function AssembledUI({
  progress,
  draw,
  accent,
}: {
  progress: number;
  draw: number;
  accent: string;
}) {
  const vis = Math.max(
    beatVisible(progress, "assemble", 0.05),
    beatVisible(progress, "finish", 0.06) * 0.9,
    THREE.MathUtils.smoothstep(0.78, 0.94, draw),
  );
  if (vis < 0.02) return null;
  return (
    <group position={[0, 0.055, -0.49]} scale={0.9 + vis * 0.1}>
      <mesh castShadow>
        <boxGeometry args={[1.85, 0.035, 1.15]} />
        <meshStandardMaterial color="#ffffff" transparent opacity={vis * 0.92} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.03, 0.48]}>
        <boxGeometry args={[1.85, 0.03, 0.18]} />
        <meshStandardMaterial color="#f3f3f6" transparent opacity={vis} />
      </mesh>
      {([-0.78, -0.65, -0.52] as const).map((x, i) => (
        <mesh key={x} position={[x, 0.045, 0.48]}>
          <sphereGeometry args={[0.03, 12, 12]} />
          <meshStandardMaterial
            color={i === 0 ? "#ff6b6b" : i === 1 ? "#ffd166" : "#6bcb77"}
            transparent
            opacity={vis}
          />
        </mesh>
      ))}
      <mesh position={[0, 0.045, 0.12]} castShadow>
        <boxGeometry args={[1.55, 0.028, 0.32]} />
        <meshStandardMaterial color={accent} transparent opacity={vis * 0.88} />
      </mesh>
      {[-0.5, 0, 0.5].map((x, i) => (
        <mesh key={x} position={[x, 0.045, -0.28]} castShadow>
          <boxGeometry args={[0.44, 0.028, 0.36]} />
          <meshStandardMaterial
            color={i === 1 ? LILAC : "#f7f2ec"}
            transparent
            opacity={vis}
          />
        </mesh>
      ))}
    </group>
  );
}

function ColorBlocks({
  progress,
  draw,
  accent,
}: {
  progress: number;
  draw: number;
  accent: string;
}) {
  const vis = Math.max(
    beatVisible(progress, "ink", 0.05),
    THREE.MathUtils.smoothstep(0.58, 0.72, draw),
  );
  if (vis < 0.02) return null;
  return (
    <group>
      <mesh position={[-0.45, 0.04, -0.59]} scale={0.45 + vis * 0.55} castShadow>
        <boxGeometry args={[0.48, 0.025, 0.2]} />
        <meshStandardMaterial color={accent} transparent opacity={vis * 0.85} roughness={0.45} />
      </mesh>
      <mesh position={[0.45, 0.04, -0.59]} scale={0.45 + vis * 0.55} castShadow>
        <boxGeometry args={[0.5, 0.025, 0.2]} />
        <meshStandardMaterial color={LILAC} transparent opacity={vis * 0.85} roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.04, -0.72]} scale={0.45 + vis * 0.55} castShadow>
        <boxGeometry args={[0.7, 0.025, 0.1]} />
        <meshStandardMaterial color={SAGE} transparent opacity={vis * 0.8} roughness={0.45} />
      </mesh>
    </group>
  );
}

function InkWell({ cine, cineDone }: { cine: number; cineDone: boolean }) {
  const dip = !cineDone && cine > 0.05 && cine < 0.13 ? 1 : 0;
  return (
    <group position={[-1.5, 0.02, 1.0]}>
      <mesh castShadow>
        <cylinderGeometry args={[0.11, 0.13, 0.09, 20]} />
        <meshStandardMaterial color="#2a2420" roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.04, 0]}>
        <cylinderGeometry args={[0.085, 0.085, 0.02, 20]} />
        <meshStandardMaterial
          color={ACCENT}
          emissive={ACCENT}
          emissiveIntensity={0.2 + dip * 0.25}
          roughness={0.35}
        />
      </mesh>
    </group>
  );
}

function PostFX({ mobile, reduced }: { mobile: boolean; reduced: boolean }) {
  if (reduced || mobile) return null;
  return (
    <EffectComposer multisampling={0}>
      <Noise opacity={0.02} />
      <Vignette eskil={false} offset={0.26} darkness={0.22} />
      <Bloom intensity={0.05} luminanceThreshold={0.9} />
    </EffectComposer>
  );
}

function Scene(props: Props) {
  const { accent } = useCraft();
  const { cine, cineDone, progress, velocity, reduced, mobile, pointer } = props;
  const story = useMemo(() => buildWriteStory(), []);
  const draw = drawAmount(cine, cineDone, progress, story.lettersEnd);

  return (
    <>
      <color attach="background" args={[BG]} />
      <fog attach="fog" args={[BG, 9, 18]} />
      <ambientLight intensity={0.72} />
      <directionalLight
        castShadow={!mobile}
        position={[3, 6, 2]}
        intensity={1.15}
        color="#fff8f2"
        shadow-mapSize={[1024, 1024]}
      />
      <pointLight position={[-2, 2.2, 2]} intensity={0.4} color="#ffc8c8" />

      {!reduced ? (
        <CameraRig cineDone={cineDone} progress={progress} velocity={velocity} />
      ) : null}

      <Desk />
      <InkWell cine={cine} cineDone={cineDone} />
      <AlluraWord
        draw={draw}
        lettersEnd={story.lettersEnd}
        wordLeft={story.wordLeft}
        wordRight={story.wordRight}
      />
      {draw > story.lettersEnd - 0.01 ? (
        <BrowserInk draw={draw} strokes={story.strokes} />
      ) : null}
      <Brush
        draw={draw}
        cine={cine}
        cineDone={cineDone}
        pointer={pointer}
        velocity={velocity}
        story={story}
      />
      <ColorBlocks progress={progress} draw={draw} accent={accent} />
      <AssembledUI progress={progress} draw={draw} accent={accent} />

      <ContactShadows
        position={[0, 0.001, 0]}
        opacity={0.28}
        scale={10}
        blur={2.4}
        far={3}
      />
      <PostFX mobile={mobile} reduced={reduced} />
    </>
  );
}

export function AtelierWorld(props: Props) {
  return (
    <Canvas
      shadows={!props.mobile}
      dpr={props.mobile ? [1, 1.25] : [1, 1.55]}
      camera={{ position: [0, 3.05, 2.7], fov: 38, near: 0.1, far: 40 }}
      gl={{
        antialias: !props.mobile,
        alpha: false,
        powerPreference: "high-performance",
        localClippingEnabled: true,
      }}
    >
      <Scene {...props} />
    </Canvas>
  );
}
