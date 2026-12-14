import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { accents, centre, hanger, makeMats, ramen, reformer, sprout } from "./models";

export type HeroOpts = { reduced: boolean; wide: () => boolean };

type Body = {
  obj: THREE.Object3D;
  p: THREE.Vector3;
  v: THREE.Vector3;
  w: THREE.Vector3; // angular velocity
  r: number;
  m: number;
};

/**
 * Zero-gravity still life: one ceramic object per project plus small accents,
 * held together by a soft pull to the centre. The cursor (or a finger) is a
 * solid sphere that shoves them around; a click sends a shockwave.
 */
export function startObjects(canvas: HTMLCanvasElement, host: HTMLElement, opts: HeroOpts) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.75;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  const key = new THREE.DirectionalLight("#fff3e2", 2.2);
  key.position.set(-4, 6, 7);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  const sc = key.shadow.camera as THREE.OrthographicCamera;
  sc.left = -6;
  sc.right = 6;
  sc.top = 6;
  sc.bottom = -6;
  sc.near = 1;
  sc.far = 25;
  scene.add(key, key.target);
  scene.add(new THREE.HemisphereLight("#fff8ee", "#c9bba5", 0.5));

  const mats = makeMats();
  const pieces: { obj: THREE.Object3D; scale: number; m: number }[] = [
    { obj: ramen(mats), scale: 0.95, m: 3.5 },
    { obj: sprout(mats), scale: 1, m: 2.5 },
    { obj: hanger(mats), scale: 0.85, m: 2 },
    { obj: reformer(mats), scale: 0.78, m: 3 },
    ...accents(mats).map((obj) => ({ obj, scale: 1, m: 0.6 })),
  ];

  const bodies: Body[] = pieces.map(({ obj, scale, m }, i) => {
    const holder = new THREE.Group();
    const { radius } = centre(obj);
    holder.add(obj);
    holder.scale.setScalar(scale);
    scene.add(holder);
    // fly in from the side away from the copy: right on desktop, top on phones
    const spread = (i / Math.max(1, pieces.length - 1) - 0.5) * 2.8 + (Math.random() - 0.5) * 0.3;
    const a = opts.wide() ? spread : Math.PI / 2 + spread * 0.8;
    const d = 4.5 + Math.random() * 2;
    const p = new THREE.Vector3(Math.cos(a) * d, Math.sin(a) * d * 0.7, (Math.random() - 0.5) * 2);
    holder.position.copy(p);
    holder.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
    return {
      obj: holder,
      p,
      v: new THREE.Vector3(),
      w: new THREE.Vector3((Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.6),
      r: radius * scale * (i < 4 ? 0.72 : 0.95),
      m,
    };
  });

  // pointer collider
  const ptr = { p: new THREE.Vector3(99, 99, 0), v: new THREE.Vector3(), on: false, r: 0.7, last: 0 };
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const hit = new THREE.Vector3();
  const toWorld = (cx: number, cy: number) => {
    const r = host.getBoundingClientRect();
    if (cy < r.top || cy > r.bottom) return null;
    ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    return ray.ray.intersectPlane(plane, hit) ? hit : null;
  };
  let lastT = 0;
  const moveTo = (cx: number, cy: number) => {
    const h = toWorld(cx, cy);
    if (!h) {
      ptr.on = false;
      return;
    }
    const now = performance.now();
    const dt = Math.max(0.008, (now - lastT) / 1000);
    if (ptr.on && dt < 0.2) {
      ptr.v.set((h.x - ptr.p.x) / dt, (h.y - ptr.p.y) / dt, 0).clampLength(0, 30);
    } else ptr.v.set(0, 0, 0);
    lastT = now;
    ptr.p.set(h.x, h.y, 0);
    ptr.on = true;
    ptr.last = now;
  };
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== "touch") moveTo(e.clientX, e.clientY);
  };
  const onTouch = (e: TouchEvent) => {
    const t = e.touches[0];
    if (t) moveTo(t.clientX, t.clientY);
  };
  const onTouchEnd = () => {
    ptr.on = false;
  };
  const shock = (cx: number, cy: number) => {
    const h = toWorld(cx, cy);
    if (!h) return;
    for (const b of bodies) {
      const d = b.p.clone().sub(h);
      const len = Math.max(0.4, d.length());
      const f = Math.min(4, 6 / (len * len)) / Math.sqrt(b.m);
      b.v.addScaledVector(d.normalize(), f * 1.6);
      b.w.add(new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(f));
    }
  };
  const onDown = (e: PointerEvent) => {
    if ((e.target as HTMLElement).closest("a, button, .hero-copy p, .hero-copy h1")) return;
    shock(e.clientX, e.clientY);
  };
  if (!opts.reduced) {
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("touchstart", onTouch, { passive: true });
    window.addEventListener("touchmove", onTouch, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    host.addEventListener("pointerdown", onDown);
  }

  // where the cluster lives on screen
  const centreW = new THREE.Vector3();
  const resize = () => {
    const r = host.getBoundingClientRect();
    if (!r.width || !r.height) return;
    renderer.setSize(r.width, r.height, false);
    camera.aspect = r.width / r.height;
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const wide = opts.wide();
    const clusterR = 2.7;
    let dist: number;
    if (wide) {
      dist = (clusterR * 2) / 0.86 / (2 * tan);
    } else {
      dist = Math.max((clusterR * 2) / 1.0 / (2 * tan * camera.aspect), (clusterR * 2) / 0.6 / (2 * tan));
    }
    const visH = 2 * tan * dist;
    const visW = visH * camera.aspect;
    if (wide) camera.position.set(-visW * 0.2, 0, dist);
    else camera.position.set(0, -visH * 0.2, dist);
    camera.lookAt(camera.position.x, camera.position.y, 0);
    camera.updateProjectionMatrix();
    centreW.set(0, 0, 0);
  };
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(host);

  let visible = true;
  const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
  io.observe(host);

  const tmp = new THREE.Vector3();
  const n = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const axis = new THREE.Vector3();
  let idle = 2.5;

  const step = (dt: number) => {
    // forces
    for (const b of bodies) {
      tmp.copy(centreW).sub(b.p);
      tmp.z *= 2;
      b.v.addScaledVector(tmp, 2.6 * dt);
      b.v.multiplyScalar(1 - 2.1 * dt);
      b.w.multiplyScalar(1 - 0.7 * dt);
    }
    // body–body
    for (let i = 0; i < bodies.length; i++)
      for (let j = i + 1; j < bodies.length; j++) {
        const a = bodies[i];
        const b = bodies[j];
        n.copy(b.p).sub(a.p);
        const d = n.length();
        const min = a.r + b.r;
        if (d >= min || d === 0) continue;
        n.divideScalar(d);
        const over = min - d;
        const tm = a.m + b.m;
        a.p.addScaledVector(n, (-over * b.m) / tm);
        b.p.addScaledVector(n, (over * a.m) / tm);
        const rel = tmp.copy(b.v).sub(a.v).dot(n);
        if (rel < 0) {
          const jImp = (-(1 + 0.35) * rel) / (1 / a.m + 1 / b.m);
          a.v.addScaledVector(n, -jImp / a.m);
          b.v.addScaledVector(n, jImp / b.m);
          // a little spin from glancing contact
          const t = tmp.copy(b.v).sub(a.v);
          axis.crossVectors(n, t).multiplyScalar(0.25);
          a.w.addScaledVector(axis, 1 / a.m);
          b.w.addScaledVector(axis, -1 / b.m);
        }
      }
    // pointer
    if (ptr.on) {
      for (const b of bodies) {
        n.copy(b.p).sub(ptr.p);
        n.z *= 0.5;
        const d = n.length();
        const min = b.r + ptr.r;
        if (d >= min || d === 0) continue;
        n.divideScalar(d);
        b.p.addScaledVector(n, (min - d) * 0.6);
        const push = Math.max(0, ptr.v.dot(n)) + 1.2;
        b.v.addScaledVector(n, (push * 1.1) / Math.sqrt(b.m));
        axis.crossVectors(n, ptr.v).multiplyScalar(0.06 / b.m);
        b.w.add(axis);
      }
      ptr.v.multiplyScalar(0.85);
    }
    // integrate
    for (const b of bodies) {
      b.p.addScaledVector(b.v, dt);
      b.p.z = THREE.MathUtils.clamp(b.p.z, -1.6, 1.6);
      b.obj.position.copy(b.p);
      const wl = b.w.length();
      if (wl > 1e-5) {
        q.setFromAxisAngle(axis.copy(b.w).divideScalar(wl), wl * dt);
        b.obj.quaternion.premultiply(q);
      }
    }
  };

  // reduced motion: settle once, then hold still
  if (opts.reduced) {
    for (let i = 0; i < 900; i++) step(1 / 60);
    bodies.forEach((b) => b.w.set(0, 0, 0));
  }

  let raf = 0;
  let prev = performance.now();
  let acc = 0;
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - prev) / 1000);
    prev = now;
    if (!visible || document.hidden) return;
    if (!opts.reduced) {
      // keep it alive when nobody touches it
      idle -= dt;
      if (idle < 0 && now - ptr.last > 2500) {
        idle = 3 + Math.random() * 2;
        const b = bodies[Math.floor(Math.random() * bodies.length)];
        b.v.add(new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, (Math.random() - 0.5) * 0.4).multiplyScalar(3 / b.m));
        b.w.add(new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(1.2 / b.m));
      }
      acc = Math.min(acc + dt, 4 / 120);
      while (acc >= 1 / 120) {
        step(1 / 120);
        acc -= 1 / 120;
      }
    }
    renderer.render(scene, camera);
  };
  raf = requestAnimationFrame(frame);

  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("touchstart", onTouch);
    window.removeEventListener("touchmove", onTouch);
    window.removeEventListener("touchend", onTouchEnd);
    host.removeEventListener("pointerdown", onDown);
    ro.disconnect();
    io.disconnect();
    scene.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        (o as THREE.Mesh).geometry.dispose();
        const m = (o as THREE.Mesh).material as THREE.Material;
        m.dispose();
      }
    });
    envTex.dispose();
    pmrem.dispose();
    renderer.dispose();
  };
}
