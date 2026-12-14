import * as THREE from "three";
import { Cloth, type Env } from "./cloth";

const W = 2.0;
const H = 3.3;
const NX = 22;
const NY = 36;
const PAPER = "#efe9dd";
const ACCENT = "#b5381d";
const INK = "#1d1814";

/** The banner's print: stacked letters on woven cloth, with a swallow-tail hem. */
function textures(letters: string[]) {
  const w = 768;
  const h = Math.round((w * H) / W);

  const color = document.createElement("canvas");
  color.width = w;
  color.height = h;
  const c = color.getContext("2d")!;
  c.fillStyle = ACCENT;
  c.fillRect(0, 0, w, h);
  // weave
  for (let y = 0; y < h; y += 3) {
    c.fillStyle = `rgba(0,0,0,${0.035 + ((y * 7) % 5) * 0.008})`;
    c.fillRect(0, y, w, 1);
  }
  for (let x = 0; x < w; x += 3) {
    c.fillStyle = `rgba(255,255,255,${0.025 + ((x * 11) % 5) * 0.006})`;
    c.fillRect(x, 0, 1, h);
  }
  // hem stitching
  c.setLineDash([10, 8]);
  c.strokeStyle = "rgba(239,233,221,0.55)";
  c.lineWidth = 3;
  c.strokeRect(34, 34, w - 68, h - 68);
  c.setLineDash([]);
  // letters
  const slot = (h - 260) / letters.length;
  c.fillStyle = PAPER;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.font = `600 ${Math.round(slot * 0.86)}px Fraunces, Georgia, serif`;
  letters.forEach((ch, i) => c.fillText(ch, w / 2, 150 + slot * (i + 0.5)));

  const alpha = document.createElement("canvas");
  alpha.width = w;
  alpha.height = h;
  const a = alpha.getContext("2d")!;
  a.fillStyle = "#fff";
  a.fillRect(0, 0, w, h);
  a.fillStyle = "#000";
  a.beginPath();
  a.moveTo(w / 2 - w * 0.5, h + 2);
  a.lineTo(w / 2, h - h * 0.07);
  a.lineTo(w / 2 + w * 0.5, h + 2);
  a.closePath();
  a.fill();

  return { color, alpha };
}

export type BannerOpts = { reduced: boolean; wide: () => boolean };

export function startBanner(canvas: HTMLCanvasElement, host: HTMLElement, opts: BannerOpts) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 50);
  scene.add(new THREE.HemisphereLight("#fff6ea", "#b9ad9b", 1.15));
  const key = new THREE.DirectionalLight("#fff1dc", 2.6);
  key.position.set(-2.6, 2.4, 5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.bias = -0.0005;
  const sc = key.shadow.camera as THREE.OrthographicCamera;
  sc.left = -3;
  sc.right = 3;
  sc.top = 3;
  sc.bottom = -5;
  sc.near = 1;
  sc.far = 14;
  scene.add(key);

  const wall = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.2 }));
  wall.position.z = -0.4;
  wall.receiveShadow = true;
  scene.add(wall);

  // rod
  const ink = new THREE.MeshStandardMaterial({ color: INK, roughness: 0.45, metalness: 0.2 });
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, W + 0.7, 20), ink);
  rod.rotation.z = Math.PI / 2;
  rod.position.set(0, 0.03, 0.02);
  rod.castShadow = true;
  scene.add(rod);
  for (const s of [-1, 1]) {
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), ink);
    knob.position.set((s * (W + 0.7)) / 2, 0.03, 0.02);
    knob.castShadow = true;
    scene.add(knob);
  }

  // cloth
  const cloth = new Cloth(
    W,
    H,
    NX,
    NY,
    { wind: 1.05, damping: 0.022, bend: 0.4, stretch: 1, iterations: 12 },
    () => 0,
    [0, 0, 0],
  );
  const tex = textures(["A", "U", "R", "E", "A"]);
  const map = new THREE.CanvasTexture(tex.color);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const bump = new THREE.CanvasTexture(tex.color);
  const alphaMap = new THREE.CanvasTexture(tex.alpha);
  const mat = new THREE.MeshPhysicalMaterial({
    map,
    bumpMap: bump,
    bumpScale: 1.4,
    alphaMap,
    alphaTest: 0.5,
    side: THREE.DoubleSide,
    roughness: 0.85,
    sheen: 0.7,
    sheenRoughness: 0.55,
    sheenColor: new THREE.Color("#f0a08c"),
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(cloth.pos, 3).setUsage(THREE.DynamicDrawUsage));
  const cols = NX + 1;
  const rows = NY + 1;
  const uv = new Float32Array(cols * rows * 2);
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      uv[(j * cols + i) * 2] = i / NX;
      uv[(j * cols + i) * 2 + 1] = 1 - j / NY;
    }
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  const idx: number[] = [];
  for (let j = 0; j < NY; j++)
    for (let i = 0; i < NX; i++) {
      const a = j * cols + i;
      idx.push(a, a + cols, a + 1, a + 1, a + cols, a + cols + 1);
    }
  geo.setIndex(idx);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  mesh.customDepthMaterial = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    alphaMap,
    alphaTest: 0.5,
    side: THREE.DoubleSide,
  });
  scene.add(mesh);

  const env: Env = {
    t: 0,
    breeze: opts.reduced ? 0 : 0.4,
    px: 0,
    py: 0,
    pvx: 0,
    pvy: 0,
    pointer: false,
    gustX: -3,
    gustStr: 0,
  };
  let gust = !opts.reduced;
  let gustX = -2.6;

  const resize = () => {
    const r = host.getBoundingClientRect();
    if (!r.width || !r.height) return;
    renderer.setSize(r.width, r.height, false);
    const aspect = r.width / r.height;
    camera.aspect = aspect;
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const wide = opts.wide();
    const fill = wide ? 0.8 : 0.4;
    const dist = Math.max(H / fill / (2 * tan), (W + 1) / (2 * tan * aspect));
    const visH = 2 * tan * dist;
    const visW = visH * aspect;
    let cx = 0;
    let cy: number;
    if (wide) {
      cx = -visW * 0.2; // banner sits right of centre
      cy = -H / 2 + visH * 0.02;
    } else {
      cy = -H / 2 - visH * 0.2; // banner sits in the upper part of the screen
    }
    camera.position.set(cx, cy, dist);
    camera.lookAt(cx, cy, 0);
    camera.updateProjectionMatrix();
    key.target.position.set(cx, cy, 0);
    scene.add(key.target);
  };
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(host);

  // pointer → world (z = 0)
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const hit = new THREE.Vector3();
  let last: { x: number; y: number; t: number } | null = null;
  const onMove = (e: PointerEvent) => {
    if (opts.reduced) return;
    const r = host.getBoundingClientRect();
    if (e.clientY < r.top || e.clientY > r.bottom) {
      env.pointer = false;
      return;
    }
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    if (!ray.ray.intersectPlane(plane, hit)) return;
    const now = performance.now();
    if (last) {
      const dt = Math.max(0.008, (now - last.t) / 1000);
      env.pvx = env.pvx * 0.65 + ((hit.x - last.x) / dt) * 0.35;
      env.pvy = env.pvy * 0.65 + ((hit.y - last.y) / dt) * 0.35;
    }
    last = { x: hit.x, y: hit.y, t: now };
    env.px = hit.x;
    env.py = hit.y;
    env.pointer = true;
  };
  window.addEventListener("pointermove", onMove, { passive: true });

  let visible = true;
  const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
  io.observe(host);

  let raf = 0;
  let prev = performance.now();
  let acc = 0;
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - prev) / 1000);
    prev = now;
    if (!visible || document.hidden) return;
    env.t += dt;
    env.pvx *= 0.88;
    env.pvy *= 0.88;
    if (gust) {
      gustX += dt * 3.6;
      env.gustX = gustX;
      env.gustStr = 2.2;
      if (gustX > 3) {
        gust = false;
        env.gustStr = 0;
      }
    }
    acc = Math.min(acc + dt, 3 / 60);
    while (acc >= 1 / 60) {
      cloth.step(1 / 60, env, -0.35);
      acc -= 1 / 60;
    }
    (geo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    geo.computeVertexNormals();
    renderer.render(scene, camera);
  };
  raf = requestAnimationFrame(frame);

  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener("pointermove", onMove);
    ro.disconnect();
    io.disconnect();
    geo.dispose();
    mat.dispose();
    [map, bump, alphaMap].forEach((t) => t.dispose());
    renderer.dispose();
  };
}
