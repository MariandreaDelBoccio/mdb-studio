import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";

const vertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const fragment = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec2 uRes;
  uniform vec2 uImg;
  uniform vec2 uMouse;
  uniform float uHover;
  uniform float uTime;
  varying vec2 vUv;

  vec2 coverUv(vec2 uv, vec2 res, vec2 img) {
    float rRes = res.x / max(res.y, 0.0001);
    float rImg = img.x / max(img.y, 0.0001);
    vec2 scaled = uv;
    if (rRes > rImg) {
      float s = rImg / rRes;
      scaled.y = uv.y * s + (1.0 - s) * 0.5;
    } else {
      float s = rRes / rImg;
      scaled.x = uv.x * s + (1.0 - s) * 0.5;
    }
    return clamp(scaled, 0.0, 1.0);
  }

  void main() {
    vec2 mouse = uMouse * 0.5 + 0.5;
    vec2 to = vUv - mouse;
    vec2 aspect = vec2(uRes.x / max(uRes.y, 0.0001), 1.0);
    float d = length(to * aspect);

    // Soft idle pulse so WebGL reads without hover; hover amplifies
    float idle = 0.35 + 0.15 * sin(uTime * 1.4);
    float force = mix(idle * 0.45, 1.0, uHover);

    float fall = 1.0 - smoothstep(0.0, 0.72, d);
    float wave = sin(d * 22.0 - uTime * 3.2);
    float bulge = (0.055 * force) * fall;
    float ripple = wave * bulge;

    vec2 dir = normalize(to + 1e-5);
    vec2 pull = to * (-0.08 * force * fall);
    vec2 warped = vUv + dir * ripple + pull;
    vec2 uv = coverUv(warped, uRes, uImg);

    vec2 ca = dir * (0.018 * force * fall);
    vec4 c = texture2D(uMap, uv);
    float r = texture2D(uMap, coverUv(warped + ca, uRes, uImg)).r;
    float b = texture2D(uMap, coverUv(warped - ca, uRes, uImg)).b;

    vec3 col = vec3(r, c.g, b);
    // Local lift under cursor so the effect reads instantly
    col += 0.07 * force * fall;
    gl_FragColor = vec4(col, 1.0);
  }
`;

function useSafeTexture(url: string) {
  const [tex, setTex] = useState<THREE.Texture | null>(null);
  const [size, setSize] = useState({ w: 1, h: 1 });

  useEffect(() => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    let alive = true;
    img.onload = () => {
      if (!alive) return;
      const next = new THREE.Texture(img);
      // Raw bytes — custom shader writes display-referred color; avoid double encode
      next.colorSpace = THREE.NoColorSpace;
      next.minFilter = THREE.LinearFilter;
      next.magFilter = THREE.LinearFilter;
      next.generateMipmaps = false;
      next.needsUpdate = true;
      setSize({ w: img.naturalWidth || 1, h: img.naturalHeight || 1 });
      setTex(next);
    };
    img.onerror = () => {
      if (alive) setTex(null);
    };
    img.src = url;
    return () => {
      alive = false;
    };
  }, [url]);

  return { tex, size };
}

function Quad({
  tex,
  imgSize,
  hover,
  pointer,
}: {
  tex: THREE.Texture;
  imgSize: { w: number; h: number };
  hover: number;
  pointer: { x: number; y: number };
}) {
  const { size } = useThree();
  const hoverRef = useRef(hover);
  const mouse = useMemo(() => new THREE.Vector2(), []);
  const uniforms = useMemo(
    () => ({
      uMap: { value: tex },
      uRes: { value: new THREE.Vector2(size.width, size.height) },
      uImg: { value: new THREE.Vector2(imgSize.w, imgSize.h) },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uHover: { value: 0 },
      uTime: { value: 0 },
    }),
    [tex, size.width, size.height, imgSize.w, imgSize.h],
  );

  useFrame((state, dt) => {
    hoverRef.current = THREE.MathUtils.damp(hoverRef.current, hover, 8, dt);
    uniforms.uMap.value = tex;
    uniforms.uRes.value.set(size.width, size.height);
    uniforms.uImg.value.set(imgSize.w, imgSize.h);
    uniforms.uHover.value = hoverRef.current;
    uniforms.uTime.value = state.clock.elapsedTime;

    // Drift when idle so the ripple travels across the image
    if (hoverRef.current < 0.05) {
      const t = state.clock.elapsedTime;
      mouse.set(Math.sin(t * 0.55) * 0.45, Math.cos(t * 0.4) * 0.3);
    } else {
      mouse.set(pointer.x, pointer.y);
    }
    uniforms.uMouse.value.lerp(mouse, 1 - Math.exp(-dt * 8));
  });

  return (
    <mesh>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={vertex}
        fragmentShader={fragment}
        toneMapped={false}
        depthWrite={false}
      />
    </mesh>
  );
}

export function WorkMatter({
  url,
  reduced,
  hover,
  pointer,
  onReady,
}: {
  url: string;
  reduced: boolean;
  hover: number;
  pointer: { x: number; y: number };
  onReady?: (ready: boolean) => void;
}) {
  const { tex, size } = useSafeTexture(url);

  useEffect(() => {
    onReady?.(Boolean(tex));
    return () => onReady?.(false);
  }, [tex, onReady]);

  if (reduced || !tex) return null;

  return (
    <div className="work-gl is-ready">
      <Canvas
        dpr={[1, 1.75]}
        gl={{
          antialias: false,
          alpha: true,
          powerPreference: "high-performance",
          // Linear output = no extra sRGB encode on our already-display colors
          outputColorSpace: THREE.LinearSRGBColorSpace,
        }}
        onCreated={({ gl }) => {
          gl.setClearColor(0x000000, 0);
          gl.toneMapping = THREE.NoToneMapping;
          gl.outputColorSpace = THREE.LinearSRGBColorSpace;
        }}
        orthographic
        style={{ pointerEvents: "none" }}
      >
        <Quad tex={tex} imgSize={size} hover={hover} pointer={pointer} />
      </Canvas>
    </div>
  );
}
