import * as THREE from "three";

const INK = "#141414";
const ACCENT = "#f2a4a4";

export type InkKnot = {
  pos: THREE.Vector3;
  ink: boolean;
  color: string;
};

const Y = 0.05;

function p(x: number, z: number) {
  return new THREE.Vector3(x, Y, z);
}

export type Stroke = {
  pts: THREE.Vector3[];
  color: string;
  /** 0–1 along the full story */
  start: number;
  end: number;
};

export type WriteStory = {
  lettersEnd: number;
  /** world X of the Allura word, used for clip */
  wordLeft: number;
  wordRight: number;
  strokes: Stroke[];
  sample: (u: number, target: THREE.Vector3) => InkKnot;
  tangentAt: (u: number, target: THREE.Vector3) => THREE.Vector3;
};

function knot(x: number, z: number, ink = true, color = INK): InkKnot {
  return { pos: p(x, z), ink, color };
}

/** Gentle cursive baseline through the Allura word — not a fake letter shape */
function wordGuide(): InkKnot[] {
  // Allura “mdb+” sits roughly x = -1.15 … 1.15 at z ≈ 0.34
  const z = 0.34;
  return [
    knot(-1.35, z + 0.02, true, INK),
    knot(-1.05, z + 0.08, true, INK), // m
    knot(-0.75, z + 0.02, true, INK),
    knot(-0.4, z + 0.1, true, INK), // d
    knot(-0.1, z + 0.02, true, INK),
    knot(0.25, z + 0.09, true, INK), // b
    knot(0.55, z + 0.02, true, INK),
    knot(0.85, z + 0.06, true, ACCENT), // +
    knot(1.15, z + 0.02, true, ACCENT),
  ];
}

function browserStrokes(): { knots: InkKnot[]; polylines: Stroke["pts"][] } {
  const L = -0.95;
  const R = 0.95;
  const T = -0.1;
  const B = -0.88;
  const bar = -0.28;
  const polylines: Stroke["pts"][] = [
    // Chrome, clockwise, sharp corners
    [p(L, T), p(R, T), p(R, B), p(L, B), p(L, T)],
    [p(L, bar), p(R, bar)],
    // URL
    [p(-0.45, -0.19), p(0.55, -0.19)],
    // Left pane
    [p(-0.82, -0.4), p(-0.08, -0.4), p(-0.08, -0.78), p(-0.82, -0.78), p(-0.82, -0.4)],
    // Right pane
    [p(0.08, -0.4), p(0.82, -0.4), p(0.82, -0.78), p(0.08, -0.78), p(0.08, -0.4)],
    // Code chevrons
    [p(0.52, -0.52), p(0.64, -0.58), p(0.52, -0.64)],
    [p(0.72, -0.52), p(0.84, -0.58), p(0.72, -0.64)],
  ];

  const knots: InkKnot[] = [];
  polylines.forEach((line, li) => {
    if (knots.length) {
      const last = knots[knots.length - 1].pos;
      knots.push(knot(last.x, last.z, false));
      knots.push(knot(line[0].x, line[0].z, false));
    }
    line.forEach((pt) => {
      knots.push(
        knot(pt.x, pt.z, true, li >= 5 ? "#8b7ad4" : INK),
      );
    });
  });

  return { knots, polylines };
}

function sampler(knots: InkKnot[]) {
  const cum = [0];
  let total = 0;
  for (let i = 1; i < knots.length; i++) {
    total += knots[i].pos.distanceTo(knots[i - 1].pos);
    cum.push(total);
  }

  const sample = (u: number, target: THREE.Vector3): InkKnot => {
    const dist = THREE.MathUtils.clamp(u, 0, 1) * total;
    let i = 1;
    while (i < cum.length && cum[i] < dist) i++;
    const i0 = Math.max(1, i) - 1;
    const i1 = Math.min(knots.length - 1, i0 + 1);
    const span = cum[i1] - cum[i0] || 1;
    const t = (dist - cum[i0]) / span;
    target.lerpVectors(knots[i0].pos, knots[i1].pos, t);
    return t < 0.5 ? knots[i0] : knots[i1];
  };

  const tangentAt = (u: number, target: THREE.Vector3) => {
    const a = new THREE.Vector3();
    const b = new THREE.Vector3();
    sample(Math.max(0, u - 0.004), a);
    sample(Math.min(1, u + 0.004), b);
    target.subVectors(b, a).normalize();
    if (target.lengthSq() < 1e-6) target.set(1, 0, 0);
    return target;
  };

  return { cum, total, sample, tangentAt };
}

export function buildWriteStory(): WriteStory {
  const word = wordGuide();
  const { knots: browser, polylines } = browserStrokes();

  const knots: InkKnot[] = [...word];
  if (browser.length) {
    const last = knots[knots.length - 1].pos;
    knots.push(knot(last.x, last.z, false));
    knots.push(knot(browser[0].pos.x, browser[0].pos.z, false));
    knots.push(...browser);
  }

  const { total, sample, tangentAt } = sampler(knots);

  let wordLen = 0;
  for (let i = 1; i < word.length; i++) {
    wordLen += word[i].pos.distanceTo(word[i - 1].pos);
  }
  const lettersEnd = wordLen / total;

  const strokes: Stroke[] = [];
  // Browser polylines share remaining progress equally by length
  const lengths = polylines.map((line) => {
    let L = 0;
    for (let i = 1; i < line.length; i++) L += line[i].distanceTo(line[i - 1]);
    return Math.max(L, 0.01);
  });
  const sum = lengths.reduce((a, b) => a + b, 0);
  let cursor = lettersEnd;
  polylines.forEach((pts, i) => {
    const span = (lengths[i] / sum) * (1 - lettersEnd);
    strokes.push({
      pts,
      color: i >= 5 ? "#8b7ad4" : INK,
      start: cursor,
      end: cursor + span,
    });
    cursor += span;
  });

  return {
    lettersEnd,
    wordLeft: -1.28,
    wordRight: 1.22,
    strokes,
    sample,
    tangentAt,
  };
}
