import * as THREE from "three";
import { MeshSurfaceSampler } from "three/examples/jsm/math/MeshSurfaceSampler.js";
import { hanger, makeMats, ramen, reformer, sprout, type Mats } from "../hero/models";

/**
 * The work as a cloud of ink dots. Each project is a small object modelled in
 * code (the bowl, the reformer, the coat on its hanger, the sprout, the blob);
 * the dots are sampled from its surface and flow from one object to the next.
 * Opening a project pulls every dot into a single vermilion point: the full
 * stop of the hero headline.
 */

export type ParticlesApi = {
  show: (i: number) => void;
  collapse: () => Promise<void>;
  expand: () => void;
  dispose: () => void;
};

type Shape = { pos: Float32Array; tone: Float32Array };

// raw shader output skips colour management: keep the hex values as they are
const INK = new THREE.Color().setHex(0x1d1814, THREE.LinearSRGBColorSpace);
const VERM = new THREE.Color().setHex(0xb5381d, THREE.LinearSRGBColorSpace);

const vert = /* glsl */ `
  attribute vec3 aFrom;
  attribute vec3 aTo;
  attribute float aToneFrom;
  attribute float aToneTo;
  attribute float aRand;
  uniform float uMix;
  uniform float uCollapse;
  uniform float uTime;
  uniform float uSize;
  uniform float uPR;
  varying float vAlpha;
  varying float vRed;

  void main() {
    // each dot leaves a little later than the one before: the shape pours
    float d = aRand * 0.45;
    float t = clamp((uMix - d) / 0.55, 0.0, 1.0);
    t = t * t * (3.0 - 2.0 * t);
    vec3 p = mix(aFrom, aTo, t);
    // in flight, dots swing out on an arc instead of cutting straight across
    p += normalize(p + vec3(0.0001)) * sin(t * 3.14159) * (0.12 + aRand * 0.3);
    // a slow breath so the cloud never freezes
    p += 0.007 * vec3(sin(uTime * 1.3 + aRand * 40.0), cos(uTime * 1.1 + aRand * 31.0), sin(uTime * 0.9 + aRand * 17.0));
    // collapse into the point
    float c = clamp((uCollapse - aRand * 0.35) / 0.65, 0.0, 1.0);
    c = c * c * (3.0 - 2.0 * c);
    p = mix(p, vec3(0.0), c);
    vRed = c;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float depth = -mv.z;
    gl_PointSize = uSize * uPR * (4.0 / depth) * (0.7 + aRand * 0.8) * (1.0 + c * 0.6);
    // further dots are fainter: the object keeps its volume
    vAlpha = mix(aToneFrom, aToneTo, t) * clamp(1.35 - (depth - 3.0) * 0.35, 0.35, 1.0);
  }
`;

const frag = /* glsl */ `
  uniform vec3 uInk;
  uniform vec3 uVerm;
  varying float vAlpha;
  varying float vRed;
  void main() {
    vec2 q = gl_PointCoord - 0.5;
    float r = length(q);
    float a = 1.0 - smoothstep(0.32, 0.5, r);
    if (a < 0.01) discard;
    vec3 col = mix(uInk, uVerm, smoothstep(0.0, 0.45, vRed));
    gl_FragColor = vec4(col, a * mix(vAlpha, 1.0, vRed));
  }
`;

/** A wobbly sphere for AETHER's liquid metal. */
function blob(m: Mats) {
  const g = new THREE.Group();
  const geo = new THREE.IcosahedronGeometry(1, 24);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n = Math.sin(v.x * 3.1 + 0.4) * Math.sin(v.y * 2.7 + 1.1) * Math.sin(v.z * 3.4) * 0.22 + Math.sin(v.y * 5.2 + v.x * 1.7) * 0.06;
    v.multiplyScalar(1 + n);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  g.add(new THREE.Mesh(geo, m.ink));
  return g;
}

function objectFor(id: string, m: Mats) {
  switch (id) {
    case "kai":
      return ramen(m);
    case "nucleo":
      return reformer(m);
    case "muse":
      return hanger(m);
    case "brote":
      return sprout(m);
    default:
      return blob(m);
  }
}

const triArea = (geo: THREE.BufferGeometry, scale: THREE.Vector3) => {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const p = g.attributes.position as THREE.BufferAttribute;
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  let sum = 0;
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i).multiply(scale);
    b.fromBufferAttribute(p, i + 1).multiply(scale);
    c.fromBufferAttribute(p, i + 2).multiply(scale);
    sum += b.sub(a).cross(c.sub(a)).length() / 2;
  }
  return sum;
};

/** Sample n dots over an object's surface, fitted to a unit sphere. */
function sample(obj: THREE.Object3D, n: number): Shape {
  obj.updateMatrixWorld(true);
  const meshes: { mesh: THREE.Mesh; area: number; tone: number; mask?: ImageData }[] = [];
  obj.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const s = new THREE.Vector3();
    mesh.matrixWorld.decompose(new THREE.Vector3(), new THREE.Quaternion(), s);
    const mat = mesh.material as THREE.MeshPhysicalMaterial;
    const hsl = { h: 0, s: 0, l: 0 };
    mat.color?.getHSL(hsl);
    // dark materials read as dense ink, pale ones as a lighter stipple
    const tone = 1 - 0.62 * hsl.l;
    let mask: ImageData | undefined;
    const img = mat.alphaMap?.image as HTMLCanvasElement | undefined;
    if (img && "getContext" in img) mask = img.getContext("2d")!.getImageData(0, 0, img.width, img.height);
    meshes.push({ mesh, area: triArea(mesh.geometry, s) * (mask ? 0.55 : 1), tone, mask });
  });
  const total = meshes.reduce((a, m) => a + m.area, 0);
  const pos = new Float32Array(n * 3);
  const tone = new Float32Array(n);
  const p = new THREE.Vector3();
  const nrm = new THREE.Vector3();
  const uv = new THREE.Vector2();
  const light = new THREE.Vector3(-0.5, 0.8, 0.6).normalize();
  const nm = new THREE.Matrix3();
  let k = 0;
  meshes.forEach((m, mi) => {
    const want = mi === meshes.length - 1 ? n - k : Math.round((m.area / total) * n);
    if (want <= 0) return;
    const sampler = new MeshSurfaceSampler(m.mesh).build();
    nm.getNormalMatrix(m.mesh.matrixWorld);
    let got = 0;
    let guard = 0;
    while (got < want && k < n && guard++ < want * 20) {
      sampler.sample(p, nrm, undefined, m.mask ? uv : undefined);
      if (m.mask) {
        const x = Math.min(m.mask.width - 1, Math.floor(uv.x * m.mask.width));
        const y = Math.min(m.mask.height - 1, Math.floor((1 - uv.y) * m.mask.height));
        if (m.mask.data[(y * m.mask.width + x) * 4] < 128) continue;
      }
      p.applyMatrix4(m.mesh.matrixWorld);
      nrm.applyMatrix3(nm).normalize();
      pos.set([p.x, p.y, p.z], k * 3);
      tone[k] = m.tone * (0.62 + 0.38 * Math.abs(nrm.dot(light)));
      k++;
      got++;
    }
  });
  // fit: centre on the bounding box, scale to a unit sphere
  const box = new THREE.Box3();
  for (let i = 0; i < k; i++) box.expandByPoint(p.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]));
  const c = box.getCenter(new THREE.Vector3());
  let r = 0;
  for (let i = 0; i < k; i++) r = Math.max(r, p.set(pos[i * 3] - c.x, pos[i * 3 + 1] - c.y, pos[i * 3 + 2] - c.z).length());
  for (let i = 0; i < n; i++) {
    const j = i < k ? i : i % Math.max(1, k); // pad if the mask ran short
    pos[i * 3] = (pos[j * 3] - c.x) / r;
    pos[i * 3 + 1] = (pos[j * 3 + 1] - c.y) / r;
    pos[i * 3 + 2] = (pos[j * 3 + 2] - c.z) / r;
    tone[i] = tone[j];
  }
  // order by height so a change of shape pours from the bottom up
  const idx = Array.from({ length: n }, (_, i) => i).sort((a, b) => pos[a * 3 + 1] - pos[b * 3 + 1]);
  const sp = new Float32Array(n * 3);
  const st = new Float32Array(n);
  idx.forEach((from, to) => {
    sp[to * 3] = pos[from * 3];
    sp[to * 3 + 1] = pos[from * 3 + 1];
    sp[to * 3 + 2] = pos[from * 3 + 2];
    st[to] = tone[from];
  });
  return { pos: sp, tone: st };
}

const ease = (t: number) => t * t * (3 - 2 * t);

export function startParticles(canvas: HTMLCanvasElement, ids: string[], opts: { count: number }): ParticlesApi {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: "high-performance" });
  renderer.setClearColor(0x000000, 0);
  const pr = Math.min(window.devicePixelRatio, 2);
  renderer.setPixelRatio(pr);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  camera.position.set(0, 0, 4.2);

  const mats = makeMats();
  const n = opts.count;
  const shapes = ids.map((id) => sample(objectFor(id, mats), n));
  Object.values(mats).forEach((m) => m.dispose());

  // the cloud starts as loose dust and forms the first object when seen
  const dust = new Float32Array(n * 3);
  const rand = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const u = Math.random() * 2 - 1;
    const a = Math.random() * Math.PI * 2;
    const rr = 1.4 + Math.random() * 1.6;
    const s = Math.sqrt(1 - u * u);
    dust[i * 3] = Math.cos(a) * s * rr;
    dust[i * 3 + 1] = u * rr;
    dust[i * 3 + 2] = Math.sin(a) * s * rr;
    rand[i] = Math.random();
  }
  const geo = new THREE.BufferGeometry();
  const from = new THREE.BufferAttribute(dust.slice(), 3);
  const to = new THREE.BufferAttribute(shapes[0].pos.slice(), 3);
  const toneFrom = new THREE.BufferAttribute(new Float32Array(n).fill(0.25), 1);
  const toneTo = new THREE.BufferAttribute(shapes[0].tone.slice(), 1);
  geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  geo.setAttribute("aFrom", from);
  geo.setAttribute("aTo", to);
  geo.setAttribute("aToneFrom", toneFrom);
  geo.setAttribute("aToneTo", toneTo);
  geo.setAttribute("aRand", new THREE.BufferAttribute(rand, 1));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 4);

  const uniforms = {
    uMix: { value: 0 },
    uCollapse: { value: 0 },
    uTime: { value: 0 },
    uSize: { value: 2.3 },
    uPR: { value: pr },
    uInk: { value: INK },
    uVerm: { value: VERM },
  };
  const mat = new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, uniforms, transparent: true, depthWrite: false });
  const points = new THREE.Points(geo, mat);
  const rig = new THREE.Group();
  rig.add(points);
  scene.add(rig);

  // the morph clock: mix runs 0 → 1 over MORPH seconds
  const MORPH = 1.5;
  let current = 0;
  let mixT = 0;
  let started = false;
  let collapse = { v: 0, target: 0, speed: 1 };
  let onCollapsed: (() => void) | null = null;

  /** Where each dot is right now (without the breath), to start the next morph from. */
  const freeze = () => {
    const f = from.array as Float32Array;
    const t = to.array as Float32Array;
    const tf = toneFrom.array as Float32Array;
    const tt = toneTo.array as Float32Array;
    for (let i = 0; i < n; i++) {
      const d = rand[i] * 0.45;
      const k = ease(Math.min(1, Math.max(0, (mixT - d) / 0.55)));
      for (let a = 0; a < 3; a++) f[i * 3 + a] += (t[i * 3 + a] - f[i * 3 + a]) * k;
      tf[i] += (tt[i] - tf[i]) * k;
    }
    from.needsUpdate = true;
    toneFrom.needsUpdate = true;
  };

  const show = (i: number) => {
    if (!started) {
      current = i;
      (to.array as Float32Array).set(shapes[i].pos);
      (toneTo.array as Float32Array).set(shapes[i].tone);
      to.needsUpdate = toneTo.needsUpdate = true;
      return;
    }
    if (i === current) return;
    freeze();
    current = i;
    (to.array as Float32Array).set(shapes[i].pos);
    (toneTo.array as Float32Array).set(shapes[i].tone);
    to.needsUpdate = toneTo.needsUpdate = true;
    mixT = 0;
  };

  // cursor tilt
  const tilt = { x: 0, y: 0, tx: 0, ty: 0 };
  const onMove = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    tilt.tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2));
    tilt.ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - 0.5) * 2));
  };
  window.addEventListener("pointermove", onMove, { passive: true });

  const resize = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // keep the unit sphere inside the frame whichever side is shorter
    const fit = Math.min(1, camera.aspect);
    camera.position.z = 1.18 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / fit;
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  let visible = false;
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !started) {
      started = true;
      mixT = 0;
    }
  });
  io.observe(canvas);

  let raf = 0;
  let last = performance.now();
  let spin = 0;
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!visible || document.hidden) return;
    uniforms.uTime.value += dt;
    if (started) mixT = Math.min(1, mixT + dt / MORPH);
    uniforms.uMix.value = mixT;
    // collapse / expand
    if (collapse.v !== collapse.target) {
      const dir = Math.sign(collapse.target - collapse.v);
      collapse.v = Math.max(0, Math.min(1, collapse.v + dir * dt * collapse.speed));
      if (collapse.v === collapse.target && collapse.target === 1 && onCollapsed) {
        const cb = onCollapsed;
        onCollapsed = null;
        cb();
      }
    }
    uniforms.uCollapse.value = collapse.v;
    tilt.x += (tilt.tx - tilt.x) * Math.min(1, dt * 3);
    tilt.y += (tilt.ty - tilt.y) * Math.min(1, dt * 3);
    spin += dt * 0.22 * (1 - collapse.v);
    rig.rotation.y = spin + tilt.x * 0.5;
    rig.rotation.x = 0.34 + tilt.y * 0.25; // a little from above: you see into the bowl
    renderer.render(scene, camera);
  };
  raf = requestAnimationFrame(frame);

  return {
    show,
    collapse: () =>
      new Promise<void>((resolve) => {
        if (collapse.v === 1) return resolve();
        collapse = { v: collapse.v, target: 1, speed: 1.6 };
        onCollapsed = resolve;
      }),
    expand: () => {
      collapse = { v: collapse.v, target: 0, speed: 1.1 };
    },
    dispose: () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      ro.disconnect();
      io.disconnect();
      geo.dispose();
      mat.dispose();
      renderer.dispose();
    },
  };
}
