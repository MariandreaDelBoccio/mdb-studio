import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

/**
 * One object per project, modelled in code. Everything shares a small set of
 * glazed-ceramic materials so the pieces read as one collection.
 */

export type Mats = {
  cream: THREE.Material;
  bone: THREE.Material;
  verm: THREE.Material;
  ink: THREE.Material;
  sponge: THREE.Material;
};

export function makeMats(): Mats {
  const glaze = (color: string, rough = 0.32) =>
    new THREE.MeshPhysicalMaterial({ color, roughness: rough, clearcoat: 1, clearcoatRoughness: 0.18 });
  return {
    cream: glaze("#f1e9dc"),
    bone: glaze("#fbf7f0", 0.26),
    verm: glaze("#b8391c", 0.3),
    ink: glaze("#221c17", 0.28),
    sponge: glaze("#e6d3b3", 0.55),
  };
}

const mesh = (g: THREE.BufferGeometry, m: THREE.Material) => {
  const o = new THREE.Mesh(g, m);
  o.castShadow = true;
  o.receiveShadow = true;
  return o;
};

/** Centre a group on its bounding box and return its bounding radius. */
export function centre(g: THREE.Object3D) {
  const box = new THREE.Box3().setFromObject(g);
  const c = box.getCenter(new THREE.Vector3());
  g.children.forEach((ch) => ch.position.sub(c));
  const s = box.getSize(new THREE.Vector3());
  return { size: s, radius: s.length() / 2 };
}

/* ---------- miga: a slice of layered cake ---------- */
export function cake(m: Mats) {
  const g = new THREE.Group();
  const R = 1.15;
  const ang = 0.78;
  const sector = (r: number) => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.lineTo(r, 0);
    s.absarc(0, 0, r, 0, ang, false);
    s.lineTo(0, 0);
    return s;
  };
  const layer = (h: number, mat: THREE.Material, y: number, r = R, bevel = 0.025) => {
    const geo = new THREE.ExtrudeGeometry(sector(r), {
      depth: h,
      bevelEnabled: true,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: 3,
      curveSegments: 24,
    });
    geo.rotateX(-Math.PI / 2);
    const o = mesh(geo, mat);
    o.position.y = y;
    g.add(o);
  };
  layer(0.3, m.sponge, 0);
  layer(0.07, m.verm, 0.33, R * 0.985, 0.015);
  layer(0.3, m.sponge, 0.42);
  layer(0.07, m.verm, 0.75, R * 0.985, 0.015);
  layer(0.16, m.bone, 0.84, R * 1.01, 0.05);
  // cream dollops and berries along the crust
  const berry = new THREE.IcosahedronGeometry(0.13, 1);
  const dollop = new THREE.SphereGeometry(0.12, 20, 14);
  [0.2, 0.5, 0.8].forEach((t, i) => {
    const a = ang * t;
    const r = R * (0.78 - i * 0.04);
    const x = Math.cos(a) * r;
    const z = -Math.sin(a) * r;
    const d = mesh(dollop, m.bone);
    d.scale.set(1, 0.7, 1);
    d.position.set(x, 1.08, z);
    g.add(d);
    const b = mesh(berry, m.verm);
    b.position.set(x, 1.24, z);
    b.rotation.set(i, i * 2, 0);
    g.add(b);
  });
  return g;
}

/* ---------- KAI: a ramen bowl ---------- */
export function ramen(m: Mats) {
  const g = new THREE.Group();
  const prof = [
    [0, 0],
    [0.42, 0],
    [0.45, 0.09],
    [0.58, 0.12],
    [0.95, 0.5],
    [1.12, 0.92],
    [1.1, 0.96],
    [0.97, 0.62],
    [0.6, 0.24],
    [0, 0.22],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  g.add(mesh(new THREE.LatheGeometry(prof, 64), m.ink));
  // red band
  const band = mesh(new THREE.TorusGeometry(1.11, 0.022, 10, 80), m.verm);
  band.rotation.x = Math.PI / 2;
  band.position.y = 0.94;
  g.add(band);
  const broth = mesh(new THREE.CircleGeometry(1.0, 64), m.sponge);
  broth.rotation.x = -Math.PI / 2;
  broth.position.y = 0.8;
  g.add(broth);
  // noodles
  for (let k = 0; k < 6; k++) {
    const pts: THREE.Vector3[] = [];
    const off = (k - 2.5) * 0.11;
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      pts.push(new THREE.Vector3(-0.7 + t * 1.2, 0.84 + Math.sin(t * 9 + k) * 0.03, off + Math.sin(t * 6 + k * 1.7) * 0.09));
    }
    g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.03, 8), m.cream));
  }
  // half egg
  const egg = new THREE.Group();
  const white = mesh(new THREE.SphereGeometry(0.26, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), m.bone);
  white.scale.set(1, 1.3, 1);
  white.rotation.x = Math.PI;
  egg.add(white);
  const yolk = mesh(new THREE.CircleGeometry(0.15, 32), m.verm);
  yolk.rotation.x = -Math.PI / 2;
  yolk.position.y = 0.002;
  egg.add(yolk);
  const capW = mesh(new THREE.CircleGeometry(0.26, 32), m.bone);
  capW.rotation.x = -Math.PI / 2;
  egg.add(capW);
  yolk.position.y = 0.004;
  egg.position.set(0.42, 0.9, 0.25);
  egg.rotation.set(0.35, 0, -0.25);
  g.add(egg);
  // nori
  const nori = mesh(new THREE.BoxGeometry(0.5, 0.62, 0.02), m.ink);
  nori.position.set(-0.45, 1.05, -0.45);
  nori.rotation.set(-0.25, 0.5, 0.1);
  g.add(nori);
  // chopsticks
  const stick = new THREE.CylinderGeometry(0.03, 0.022, 2.4, 12);
  [-0.07, 0.07].forEach((dz, i) => {
    const s = mesh(stick, m.verm);
    s.rotation.set(0, 0.35 + i * 0.06, Math.PI / 2 - 0.12);
    s.position.set(0.15, 1.04 + i * 0.03, -0.1 + dz);
    g.add(s);
  });
  return g;
}

/* ---------- Brote: a sprout in a pot ---------- */
export function sprout(m: Mats) {
  const g = new THREE.Group();
  const pot = [
    [0, 0],
    [0.4, 0],
    [0.5, 0.62],
    [0.57, 0.64],
    [0.57, 0.76],
    [0.51, 0.76],
    [0.47, 0.66],
    [0, 0.66],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  g.add(mesh(new THREE.LatheGeometry(pot, 56), m.verm));
  const soil = mesh(new THREE.CircleGeometry(0.48, 40), m.ink);
  soil.rotation.x = -Math.PI / 2;
  soil.position.y = 0.7;
  g.add(soil);
  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.68, 0),
    new THREE.Vector3(0.06, 1.1, 0.02),
    new THREE.Vector3(-0.04, 1.5, 0),
    new THREE.Vector3(0.02, 1.78, 0),
  ]);
  g.add(mesh(new THREE.TubeGeometry(stemCurve, 40, 0.04, 10), m.cream));
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.quadraticCurveTo(0.32, 0.2, 0.62, 0);
  leafShape.quadraticCurveTo(0.32, -0.2, 0, 0);
  const leafGeo = new THREE.ExtrudeGeometry(leafShape, {
    depth: 0.02,
    bevelEnabled: true,
    bevelSize: 0.02,
    bevelThickness: 0.02,
    bevelSegments: 3,
    curveSegments: 16,
  });
  // bend the leaf upwards along its length
  const p = leafGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    p.setZ(i, p.getZ(i) - x * x * 0.35);
  }
  leafGeo.computeVertexNormals();
  [1, -1].forEach((s) => {
    const l = mesh(leafGeo, m.cream);
    l.position.set(0.02, 1.76, 0);
    l.rotation.set(-Math.PI / 2 + 0.6, s > 0 ? 0 : Math.PI, s * 0.25);
    l.rotation.order = "YXZ";
    g.add(l);
  });
  return g;
}

/* ---------- MUSE: a dress on a hanger ---------- */
export function hanger(m: Mats) {
  const g = new THREE.Group();
  const path = new THREE.CurvePath<THREE.Vector3>();
  const v = (x: number, y: number) => new THREE.Vector3(x, y, 0);
  path.add(new THREE.CubicBezierCurve3(v(0.12, 0.42), v(0.12, 0.62), v(-0.14, 0.62), v(-0.12, 0.42)));
  path.add(new THREE.LineCurve3(v(-0.12, 0.42), v(0, 0.22)));
  path.add(new THREE.LineCurve3(v(0, 0.22), v(-0.95, -0.28)));
  path.add(new THREE.QuadraticBezierCurve3(v(-0.95, -0.28), v(-1.05, -0.36), v(-0.9, -0.36)));
  path.add(new THREE.LineCurve3(v(-0.9, -0.36), v(0.9, -0.36)));
  path.add(new THREE.QuadraticBezierCurve3(v(0.9, -0.36), v(1.05, -0.36), v(0.95, -0.28)));
  path.add(new THREE.LineCurve3(v(0.95, -0.28), v(0, 0.22)));
  g.add(mesh(new THREE.TubeGeometry(path, 160, 0.03, 10), m.ink));

  // the dress: a folded sheet cut by an alpha mask
  const W = 2.1;
  const H = 2.5;
  const geo = new THREE.PlaneGeometry(W, H, 48, 56);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const depth = (H / 2 - y) / H; // 0 at the shoulders, 1 at the hem
    const fold = Math.sin(x * 7.5 + 0.6) * 0.07 + Math.sin(x * 3.1) * 0.05;
    pos.setZ(i, fold * depth * 1.6 + Math.cos(x * 1.4) * 0.12);
  }
  geo.computeVertexNormals();
  const cv = document.createElement("canvas");
  cv.width = 256;
  cv.height = Math.round((256 * H) / W);
  const c = cv.getContext("2d")!;
  const X = (x: number) => ((x + W / 2) / W) * cv.width;
  const Y = (y: number) => ((H / 2 - y) / H) * cv.height;
  c.fillStyle = "#000";
  c.fillRect(0, 0, cv.width, cv.height);
  c.fillStyle = "#fff";
  c.beginPath();
  c.moveTo(X(-0.3), Y(1.2));
  c.quadraticCurveTo(X(0), Y(0.95), X(0.3), Y(1.2));
  c.lineTo(X(0.86), Y(0.92));
  c.lineTo(X(0.6), Y(0.58));
  c.quadraticCurveTo(X(0.48), Y(0.2), X(0.5), Y(0.05));
  c.lineTo(X(1.0), Y(-1.2));
  for (let i = 0; i <= 10; i++) {
    const x = 1.0 - (i / 10) * 2;
    c.lineTo(X(x), Y(-1.2 + Math.sin(i * 1.3) * 0.04));
  }
  c.lineTo(X(-0.5), Y(0.05));
  c.quadraticCurveTo(X(-0.48), Y(0.2), X(-0.6), Y(0.58));
  c.lineTo(X(-0.86), Y(0.92));
  c.closePath();
  c.fill();
  const alphaMap = new THREE.CanvasTexture(cv);
  const dressMat = (m.verm as THREE.MeshPhysicalMaterial).clone();
  dressMat.alphaMap = alphaMap;
  dressMat.alphaTest = 0.5;
  dressMat.side = THREE.DoubleSide;
  dressMat.roughness = 0.55;
  dressMat.clearcoat = 0.3;
  dressMat.sheen = 0.8;
  dressMat.sheenColor = new THREE.Color("#f0a08c");
  const dress = mesh(geo, dressMat);
  dress.customDepthMaterial = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    alphaMap,
    alphaTest: 0.5,
  });
  dress.position.set(0, -0.36 - H / 2 + 0.95 * 0 + 0.08 - 0.15, 0.02);
  g.add(dress);
  return g;
}

/* ---------- núcleo: a pilates reformer ---------- */
export function reformer(m: Mats) {
  const g = new THREE.Group();
  const L = 2.6; // frame length
  const W = 0.78; // frame width
  const y0 = 0.34; // rail height
  const side = (W - 0.1) / 2;
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number) => {
    const o = mesh(geo, mat);
    o.position.set(x, y, z);
    g.add(o);
    return o;
  };
  // wooden frame on four short legs
  const rail = new RoundedBoxGeometry(L, 0.14, 0.1, 3, 0.035);
  add(rail, m.sponge, 0, y0, -side);
  add(rail, m.sponge, 0, y0, side);
  const end = new RoundedBoxGeometry(0.12, 0.2, W, 3, 0.04);
  add(end, m.sponge, -L / 2 + 0.06, y0 + 0.03, 0);
  add(end, m.sponge, L / 2 - 0.06, y0 + 0.03, 0);
  const leg = new THREE.CylinderGeometry(0.05, 0.06, 0.28, 16);
  for (const x of [-L / 2 + 0.12, L / 2 - 0.12]) {
    add(leg, m.ink, x, 0.14, -side);
    add(leg, m.ink, x, 0.14, side);
  }
  // risers with pulleys at the head end
  const riser = new THREE.CylinderGeometry(0.035, 0.035, 0.5, 14);
  const pulley = new THREE.TorusGeometry(0.06, 0.022, 10, 24);
  [-side, side].forEach((z) => {
    add(riser, m.ink, -L / 2 + 0.06, y0 + 0.36, z);
    add(pulley, m.verm, -L / 2 + 0.06, y0 + 0.64, z);
  });
  // padded carriage, headrest and shoulder blocks
  const carX = -0.32;
  add(new RoundedBoxGeometry(1.15, 0.13, W - 0.16, 4, 0.05), m.bone, carX, y0 + 0.13, 0);
  const head = add(new RoundedBoxGeometry(0.34, 0.08, 0.46, 4, 0.035), m.bone, carX - 0.64, y0 + 0.23, 0);
  head.rotation.z = -0.3;
  const block = new RoundedBoxGeometry(0.1, 0.2, 0.11, 3, 0.04);
  add(block, m.verm, carX - 0.36, y0 + 0.29, -0.2);
  add(block, m.verm, carX - 0.36, y0 + 0.29, 0.2);
  // springs between the carriage and the foot end
  const turns = 12;
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= turns * 12; i++) {
    const t = i / (turns * 12);
    const a = t * turns * Math.PI * 2;
    pts.push(new THREE.Vector3(0.2 + t * 0.66, Math.sin(a) * 0.036, Math.cos(a) * 0.036));
  }
  const spring = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), turns * 24, 0.011, 6);
  [-0.18, -0.06, 0.06, 0.18].forEach((z, i) => add(spring, i % 2 ? m.cream : m.verm, 0, y0 + 0.02, z));
  // standing platform and the footbar above it
  add(new RoundedBoxGeometry(0.34, 0.06, W - 0.16, 3, 0.025), m.cream, L / 2 - 0.3, y0 + 0.11, 0);
  const bar = new THREE.CurvePath<THREE.Vector3>();
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const top = y0 + 0.62;
  bar.add(new THREE.LineCurve3(v(0.98, y0 + 0.04, -side), v(0.86, top - 0.08, -side)));
  bar.add(new THREE.QuadraticBezierCurve3(v(0.86, top - 0.08, -side), v(0.84, top, -side), v(0.84, top, -side + 0.08)));
  bar.add(new THREE.LineCurve3(v(0.84, top, -side + 0.08), v(0.84, top, side - 0.08)));
  bar.add(new THREE.QuadraticBezierCurve3(v(0.84, top, side - 0.08), v(0.84, top, side), v(0.86, top - 0.08, side)));
  bar.add(new THREE.LineCurve3(v(0.86, top - 0.08, side), v(0.98, y0 + 0.04, side)));
  g.add(mesh(new THREE.TubeGeometry(bar, 120, 0.032, 10), m.ink));
  // long and flat: it reads bigger than its bounding sphere, so show it smaller
  g.userData.fit = 1.3;
  return g;
}

/* ---------- small accents that fill the cluster ---------- */
export function accents(m: Mats) {
  const out: THREE.Object3D[] = [];
  const add = (g: THREE.BufferGeometry, mat: THREE.Material) => {
    const grp = new THREE.Group();
    grp.add(mesh(g, mat));
    out.push(grp);
  };
  add(new THREE.SphereGeometry(0.34, 40, 28), m.verm);
  add(new THREE.SphereGeometry(0.24, 40, 28), m.bone);
  add(new THREE.SphereGeometry(0.42, 40, 28), m.ink);
  add(new THREE.TorusGeometry(0.3, 0.12, 24, 64), m.cream);
  add(new THREE.CapsuleGeometry(0.15, 0.5, 8, 24), m.verm);
  add(new THREE.TorusGeometry(0.22, 0.08, 20, 48), m.ink);
  add(new THREE.SphereGeometry(0.2, 32, 24), m.verm);
  add(new THREE.CapsuleGeometry(0.13, 0.34, 8, 24), m.bone);
  add(new THREE.SphereGeometry(0.3, 40, 28), m.cream);
  add(new THREE.CylinderGeometry(0.26, 0.26, 0.16, 40), m.verm);
  return out;
}
