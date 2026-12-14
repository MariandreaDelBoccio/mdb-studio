import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { accents, centre, hanger, makeMats, ramen, reformer, sprout, type Mats } from "../hero/models";

export type GalleryItem = { id: string; image: string; href: string };
export type GalleryOpts = {
  items: GalleryItem[];
  wide: () => boolean;
  onIndex: (i: number) => void;
};

const BG = "#1d1814";
const IMG_ASPECT = 1.6;

const vert = /* glsl */ `
  uniform float uVel;
  uniform float uTime;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec3 p = position;
    // fast scrolling bends the sheet like wet clay
    float bend = sin(uv.x * 3.14159);
    p.z += bend * uVel * 0.6;
    p.y += bend * uVel * 0.08;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const frag = /* glsl */ `
  precision highp float;
  uniform sampler2D tA;
  uniform sampler2D tB;
  uniform float uMix;
  uniform float uVel;
  uniform float uTime;
  uniform vec2 uMouse;
  uniform float uHover;
  uniform float uAspect;
  varying vec2 vUv;

  float hash(float n) { return fract(sin(n) * 43758.5453); }
  float noise(float x) {
    float i = floor(x);
    float f = fract(x);
    return mix(hash(i), hash(i + 1.0), f * f * (3.0 - 2.0 * f));
  }
  float grain(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

  vec3 sampleSplit(sampler2D t, vec2 uv, float s) {
    return vec3(
      texture2D(t, uv + vec2(0.0, s)).r,
      texture2D(t, uv).g,
      texture2D(t, uv - vec2(0.0, s)).b
    );
  }

  float roundBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }

  void main() {
    vec2 uv = vUv;

    // rounded corners
    vec2 pp = (uv - 0.5) * vec2(uAspect, 1.0);
    float box = roundBox(pp, vec2(uAspect * 0.5, 0.5), 0.035);
    if (box > 0.0) discard;

    // glaze lens under the cursor
    vec2 m = (uv - uMouse) * vec2(uAspect, 1.0);
    float d = length(m);
    float R = 0.2;
    float lens = (1.0 - smoothstep(R * 0.6, R, d)) * uHover;
    uv = mix(uv, uMouse + (uv - uMouse) * 0.82, lens);

    // the glaze pour: new work is revealed under a running vermilion sheet
    float top = 1.0 - vUv.y;
    float drip = noise(vUv.x * 6.0 + 3.1) * 0.22 + noise(vUv.x * 19.0) * 0.07 + noise(vUv.x * 41.0) * 0.025;
    float front = uMix * 1.45 - 0.2;
    float g = (front + drip - 0.15) - top; // > 0 : covered by the next project
    float split = uVel * 0.012;
    vec3 a = sampleSplit(tA, uv, split);
    vec3 b = sampleSplit(tB, uv, split);
    vec3 col = mix(a, b, step(0.0, g));

    // the glaze sheet itself, just ahead of the reveal
    float band = smoothstep(-0.075, -0.06, g) * (1.0 - smoothstep(-0.004, 0.0, g));
    band *= smoothstep(0.0, 0.04, uMix) * (1.0 - smoothstep(0.96, 1.0, uMix));
    vec3 glaze = vec3(0.72, 0.2, 0.1);
    float thick = clamp((g + 0.075) / 0.075, 0.0, 1.0);
    glaze *= 0.75 + 0.35 * thick;
    float spec = pow(1.0 - abs(thick - 0.72) / 0.72, 10.0);
    glaze += vec3(1.0, 0.85, 0.75) * spec * 0.55;
    col = mix(col, glaze, band);

    // lens rim catches light
    float rim = smoothstep(R * 0.86, R * 0.96, d) * (1.0 - smoothstep(R * 0.96, R, d)) * uHover;
    col += rim * 0.18;
    col += lens * 0.03;

    col += (grain(vUv * 900.0 + uTime) - 0.5) * 0.035;
    float edge = 1.0 - smoothstep(-0.004, 0.0, box);
    gl_FragColor = vec4(col, edge);
  }
`;

function modelFor(id: string, mats: Mats) {
  switch (id) {
    case "kai":
      return ramen(mats);
    case "brote":
      return sprout(mats);
    case "muse":
      return hanger(mats);
    case "nucleo":
      return reformer(mats);
    default:
      return accents(mats)[0];
  }
}

export function startGallery(canvas: HTMLCanvasElement, track: HTMLElement, stage: HTMLElement, opts: GalleryOpts) {
  const { items } = opts;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.setClearColor(BG);
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.8;
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.z = 12;
  const key = new THREE.DirectionalLight("#fff1dc", 2);
  key.position.set(-3, 4, 8);
  scene.add(key);
  const rim = new THREE.DirectionalLight("#ffb39c", 1.6);
  rim.position.set(4, 1, -3);
  scene.add(rim);

  // textures
  const loader = new THREE.TextureLoader();
  const texs = items.map((it) => {
    const t = loader.load(it.image);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    return t;
  });

  const uniforms = {
    tA: { value: texs[0] },
    tB: { value: texs[Math.min(1, texs.length - 1)] },
    uMix: { value: 0 },
    uVel: { value: 0 },
    uTime: { value: 0 },
    uMouse: { value: new THREE.Vector2(0.5, 0.5) },
    uHover: { value: 0 },
    uAspect: { value: IMG_ASPECT },
  };
  const sheetMat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: vert,
    fragmentShader: frag,
    transparent: true,
  });
  sheetMat.toneMapped = false;
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 48, 32), sheetMat);
  scene.add(sheet);

  // one ceramic piece per project
  const mats = makeMats();
  const pieces = items.map((it) => {
    const holder = new THREE.Group();
    const obj = modelFor(it.id, mats);
    const { radius } = centre(obj);
    holder.add(obj);
    holder.userData.radius = radius * ((obj.userData.fit as number | undefined) ?? 1);
    holder.visible = false;
    scene.add(holder);
    return holder;
  });

  let visW = 1;
  let visH = 1;
  let wide = opts.wide();
  const layout = () => {
    const r = stage.getBoundingClientRect();
    if (!r.width || !r.height) return;
    renderer.setSize(r.width, r.height, false);
    camera.aspect = r.width / r.height;
    camera.updateProjectionMatrix();
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    visH = 2 * tan * camera.position.z;
    visW = visH * camera.aspect;
    wide = opts.wide();
    let w = wide ? visW * 0.56 : visW * 0.9;
    let h = w / IMG_ASPECT;
    const maxH = visH * (wide ? 0.68 : 0.4);
    if (h > maxH) {
      h = maxH;
      w = h * IMG_ASPECT;
    }
    sheet.scale.set(w, h, 1);
    if (wide) sheet.position.set(-visW / 2 + visW * 0.06 + w / 2, -visH * 0.02, 0);
    else sheet.position.set(0, visH * 0.12, 0);
  };
  layout();
  const ro = new ResizeObserver(layout);
  ro.observe(stage);

  // pointer → sheet uv
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let hoverTarget = 0;
  let overSheet = false;
  const mouseTarget = new THREE.Vector2(0.5, 0.5);
  const pick = (cx: number, cy: number) => {
    const r = stage.getBoundingClientRect();
    ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObject(sheet)[0];
    return hit?.uv ?? null;
  };
  const onMove = (e: PointerEvent) => {
    const uv = pick(e.clientX, e.clientY);
    overSheet = !!uv;
    hoverTarget = uv && e.pointerType !== "touch" ? 1 : 0;
    if (uv) mouseTarget.copy(uv);
    stage.style.cursor = uv ? "pointer" : "";
  };
  const onLeave = () => {
    hoverTarget = 0;
    overSheet = false;
  };
  let current = 0;
  const onClick = (e: MouseEvent) => {
    if ((e.target as HTMLElement).closest("a, button")) return;
    if (pick(e.clientX, e.clientY)) window.open(items[current].href, "_blank", "noopener");
  };
  stage.addEventListener("pointermove", onMove, { passive: true });
  stage.addEventListener("pointerleave", onLeave);
  stage.addEventListener("click", onClick);
  void overSheet;

  let visible = true;
  const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
  io.observe(track);

  const progress = () => {
    const r = track.getBoundingClientRect();
    const span = r.height - window.innerHeight;
    const f = span > 0 ? THREE.MathUtils.clamp(-r.top / span, 0, 1) : 0;
    return f * (items.length - 1);
  };

  let p = progress();
  let vel = 0;
  let time = 0;
  let raf = 0;
  let prev = performance.now();
  let lastIndex = -1;
  const ease = (x: number) => x * x * (3 - 2 * x);

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - prev) / 1000);
    prev = now;
    if (!visible || document.hidden) return;
    time += dt;
    const target = progress();
    const np = p + (target - p) * Math.min(1, dt * 8);
    vel += ((np - p) / Math.max(dt, 1e-3) - vel) * Math.min(1, dt * 6);
    p = np;

    const i = Math.min(items.length - 1, Math.floor(p));
    const f = p - i;
    // hold each project, pour in the middle of the scroll between them
    const mix = i >= items.length - 1 ? 0 : ease(THREE.MathUtils.clamp((f - 0.22) / 0.6, 0, 1));
    uniforms.tA.value = texs[i];
    uniforms.tB.value = texs[Math.min(items.length - 1, i + 1)];
    uniforms.uMix.value = mix;
    uniforms.uVel.value = THREE.MathUtils.clamp(vel, -2.5, 2.5) * 0.35;
    uniforms.uTime.value = time;
    uniforms.uHover.value += (hoverTarget - uniforms.uHover.value) * Math.min(1, dt * 7);
    uniforms.uMouse.value.lerp(mouseTarget, Math.min(1, dt * 10));

    const idx = mix > 0.5 ? i + 1 : i;
    current = idx;
    if (idx !== lastIndex) {
      lastIndex = idx;
      opts.onIndex(idx);
    }

    // the pieces: the current one floats beside its work, the next rises in
    const size = wide ? Math.min(visH * 0.16, visW * 0.11) : visH * 0.12;
    pieces.forEach((g, k) => {
      const o = k - (i + mix);
      const a = Math.abs(o);
      if (a > 0.6) {
        g.visible = false;
        return;
      }
      g.visible = true;
      // swap in place: the old piece spins away small, the new one grows in
      const grow = 1 - ease(Math.min(1, a / 0.55));
      g.scale.setScalar(Math.max(0.001, (size / g.userData.radius) * grow));
      const baseX = wide ? visW / 2 - visW * 0.17 : visW * 0.28;
      const baseY = wide ? visH * 0.13 : sheet.position.y - sheet.scale.y / 2;
      g.position.set(baseX + Math.sin(time * 0.6 + k) * 0.05, baseY - o * visH * 0.08 + Math.sin(time * 0.9 + k) * 0.08, 1.5);
      g.rotation.set(0.35 + Math.sin(time * 0.5 + k) * 0.12 + o * 1.5, time * 0.45 + k * 1.3 + o * 4, Math.sin(time * 0.4) * 0.08);
    });

    renderer.render(scene, camera);
  };
  raf = requestAnimationFrame(frame);

  return () => {
    cancelAnimationFrame(raf);
    stage.removeEventListener("pointermove", onMove);
    stage.removeEventListener("pointerleave", onLeave);
    stage.removeEventListener("click", onClick);
    ro.disconnect();
    io.disconnect();
    texs.forEach((t) => t.dispose());
    scene.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        (o as THREE.Mesh).geometry.dispose();
        ((o as THREE.Mesh).material as THREE.Material).dispose();
      }
    });
    envTex.dispose();
    pmrem.dispose();
    renderer.dispose();
  };
}
