import * as THREE from "three";

/** Paper plane (world units) — the ink canvas maps 1:1 onto it */
export const PAPER_W = 3.6;
export const PAPER_H = 2.5;
export const PAPER_CZ = 0.04;

const W = 2048;
const H = Math.round((W * PAPER_H) / PAPER_W);

const INK = "#141414";
const ACCENT = "#f2a4a4";
const LILAC = "#b8a4f0";

const FONT_FAMILY = "AlluraInk";
const FONT_PX = 520;
const BASELINE_Z = 0.62;

type Pt = { x: number; y: number };

type Segment = {
  pts: Pt[];
  cum: number[];
  length: number;
  /** travel weight for progress (lifts move faster) */
  weight: number;
  ink: boolean;
  kind: "letter" | "browser";
  color: string;
  width: number;
};

export type InkStory = {
  canvas: HTMLCanvasElement;
  /** progress where the wordmark is finished */
  lettersEnd: number;
  render: (progress: number) => boolean;
  tipAt: (progress: number, out: THREE.Vector3, tangent: THREE.Vector3) => void;
};

/* ---------- world ⇄ canvas ---------- */

function worldToCanvas(x: number, z: number): Pt {
  return {
    x: ((x + PAPER_W / 2) / PAPER_W) * W,
    y: ((z - PAPER_CZ + PAPER_H / 2) / PAPER_H) * H,
  };
}

function canvasToWorld(p: Pt, out: THREE.Vector3) {
  out.set(
    (p.x / W) * PAPER_W - PAPER_W / 2,
    0,
    (p.y / H) * PAPER_H - PAPER_H / 2 + PAPER_CZ,
  );
}

/* ---------- font ---------- */

let fontPromise: Promise<void> | null = null;
function ensureFont() {
  if (!fontPromise) {
    fontPromise = (async () => {
      const ff = new FontFace(FONT_FAMILY, "url(/fonts/Allura-Regular.ttf)");
      await ff.load();
      document.fonts.add(ff);
    })();
  }
  return fontPromise;
}

/* ---------- skeleton (Zhang-Suen) ---------- */

function thin(bin: Uint8Array, w: number, h: number) {
  const img = bin.slice();
  const idx = (x: number, y: number) => y * w + x;
  let changed = true;
  const toClear: number[] = [];
  while (changed) {
    changed = false;
    for (let pass = 0; pass < 2; pass++) {
      toClear.length = 0;
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          if (!img[idx(x, y)]) continue;
          const p2 = img[idx(x, y - 1)];
          const p3 = img[idx(x + 1, y - 1)];
          const p4 = img[idx(x + 1, y)];
          const p5 = img[idx(x + 1, y + 1)];
          const p6 = img[idx(x, y + 1)];
          const p7 = img[idx(x - 1, y + 1)];
          const p8 = img[idx(x - 1, y)];
          const p9 = img[idx(x - 1, y - 1)];
          const b = p2 + p3 + p4 + p5 + p6 + p7 + p8 + p9;
          if (b < 2 || b > 6) continue;
          const seq = [p2, p3, p4, p5, p6, p7, p8, p9, p2];
          let a = 0;
          for (let i = 0; i < 8; i++) if (seq[i] === 0 && seq[i + 1] === 1) a++;
          if (a !== 1) continue;
          if (pass === 0) {
            if (p2 * p4 * p6 !== 0 || p4 * p6 * p8 !== 0) continue;
          } else if (p2 * p4 * p8 !== 0 || p2 * p6 * p8 !== 0) continue;
          toClear.push(idx(x, y));
        }
      }
      if (toClear.length) {
        changed = true;
        for (const i of toClear) img[i] = 0;
      }
    }
  }
  return img;
}

function neighbors(img: Uint8Array, w: number, h: number, x: number, y: number) {
  const out: Pt[] = [];
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      if (img[ny * w + nx]) out.push({ x: nx, y: ny });
    }
  }
  return out;
}

/** Remove short spurs so the walk follows the main stroke */
function pruneSpurs(img: Uint8Array, w: number, h: number, maxLen: number) {
  for (let round = 0; round < 2; round++) {
    const endpoints: Pt[] = [];
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++)
        if (img[y * w + x] && neighbors(img, w, h, x, y).length === 1)
          endpoints.push({ x, y });

    for (const ep of endpoints) {
      const trail: Pt[] = [ep];
      let prev: Pt | null = null;
      let cur = ep;
      let isSpur = false;
      for (let steps = 0; steps < maxLen; steps++) {
        const ns = neighbors(img, w, h, cur.x, cur.y).filter(
          (n) => !prev || n.x !== prev.x || n.y !== prev.y,
        );
        if (ns.length === 0) break; // isolated piece — keep
        if (ns.length > 1) {
          isSpur = true;
          break;
        }
        prev = cur;
        cur = ns[0];
        trail.push(cur);
      }
      if (isSpur) {
        // don't delete the junction pixel itself
        trail.pop();
        for (const t of trail) img[t.y * w + t.x] = 0;
      }
    }
  }
}

function walkSkeleton(img: Uint8Array, w: number, h: number): Pt[][] {
  const visited = new Uint8Array(w * h);
  const pixels: Pt[] = [];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) if (img[y * w + x]) pixels.push({ x, y });
  if (!pixels.length) return [];

  const degree = (p: Pt) => neighbors(img, w, h, p.x, p.y).length;
  const endpoints = pixels.filter((p) => degree(p) === 1);
  const pickStart = (pool: Pt[]) =>
    pool.reduce((best, p) =>
      p.x < best.x - 2 || (Math.abs(p.x - best.x) <= 2 && p.y > best.y) ? p : best,
    );

  const segments: Pt[][] = [];
  let remaining = pixels.length;
  let cur = pickStart(endpoints.length ? endpoints : pixels);
  let dir: Pt = { x: 1, y: 0 };
  let seg: Pt[] = [];

  const visit = (p: Pt) => {
    visited[p.y * w + p.x] = 1;
    remaining--;
    seg.push(p);
  };
  visit(cur);

  while (remaining > 0) {
    const ns = neighbors(img, w, h, cur.x, cur.y).filter(
      (n) => !visited[n.y * w + n.x],
    );
    if (ns.length) {
      let best = ns[0];
      let bestScore = -Infinity;
      for (const n of ns) {
        const dx = n.x - cur.x;
        const dy = n.y - cur.y;
        const len = Math.hypot(dx, dy) || 1;
        const score = (dx * dir.x + dy * dir.y) / len;
        if (score > bestScore) {
          bestScore = score;
          best = n;
        }
      }
      dir = { x: best.x - cur.x, y: best.y - cur.y };
      cur = best;
      visit(cur);
      continue;
    }
    // dead end → close segment, jump to nearest unvisited (pen lift)
    if (seg.length > 1) segments.push(seg);
    seg = [];
    let nearest: Pt | null = null;
    let nd = Infinity;
    for (const p of pixels) {
      if (visited[p.y * w + p.x]) continue;
      const d = (p.x - cur.x) ** 2 + (p.y - cur.y) ** 2;
      if (d < nd) {
        nd = d;
        nearest = p;
      }
    }
    if (!nearest) break;
    // prefer an endpoint near that spot so strokes start naturally
    const nearEnd = endpoints.find(
      (e) => !visited[e.y * w + e.x] && (e.x - nearest!.x) ** 2 + (e.y - nearest!.y) ** 2 < 900,
    );
    cur = nearEnd ?? nearest;
    dir = { x: 1, y: 0 };
    visit(cur);
  }
  if (seg.length > 1) segments.push(seg);
  // Drop tiny fragments
  return segments.filter((s) => s.length >= 6);
}

function resample(pts: Pt[], step: number): Pt[] {
  if (pts.length < 2) return pts;
  const out: Pt[] = [pts[0]];
  let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const d = Math.hypot(b.x - a.x, b.y - a.y);
    acc += d;
    if (acc >= step) {
      out.push(b);
      acc = 0;
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

function smooth(pts: Pt[], passes = 2): Pt[] {
  let cur = pts;
  for (let p = 0; p < passes; p++) {
    const next: Pt[] = [cur[0]];
    for (let i = 1; i < cur.length - 1; i++) {
      next.push({
        x: (cur[i - 1].x + cur[i].x * 2 + cur[i + 1].x) / 4,
        y: (cur[i - 1].y + cur[i].y * 2 + cur[i + 1].y) / 4,
      });
    }
    next.push(cur[cur.length - 1]);
    cur = next;
  }
  return cur;
}

/** Skeleton strokes for one glyph, in local px (origin = pen position on baseline) */
function glyphStrokes(ch: string, fontPx: number): { strokes: Pt[][]; advance: number } {
  const pad = Math.round(fontPx * 0.35);
  const probe = document.createElement("canvas").getContext("2d")!;
  probe.font = `${fontPx}px ${FONT_FAMILY}`;
  const advance = probe.measureText(ch).width;

  const cw = Math.ceil(advance + pad * 2);
  const chH = Math.ceil(fontPx * 1.7);
  const baseline = Math.round(fontPx * 1.1);
  const c = document.createElement("canvas");
  c.width = cw;
  c.height = chH;
  const ctx = c.getContext("2d")!;
  ctx.font = `${fontPx}px ${FONT_FAMILY}`;
  ctx.fillStyle = "#000";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(ch, pad, baseline);

  const data = ctx.getImageData(0, 0, cw, chH).data;
  const bin = new Uint8Array(cw * chH);
  for (let i = 0; i < cw * chH; i++) bin[i] = data[i * 4 + 3] > 110 ? 1 : 0;

  const skel = thin(bin, cw, chH);
  pruneSpurs(skel, cw, chH, Math.round(fontPx * 0.09));
  const raw = walkSkeleton(skel, cw, chH);
  const strokes = raw.map((s) =>
    smooth(resample(s, 3)).map((p) => ({ x: p.x - pad, y: p.y - baseline })),
  );
  return { strokes, advance };
}

/* ---------- segments ---------- */

function makeSegment(
  pts: Pt[],
  opts: { ink: boolean; kind: Segment["kind"]; color?: string; width?: number },
): Segment {
  const cum = [0];
  let length = 0;
  for (let i = 1; i < pts.length; i++) {
    length += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    cum.push(length);
  }
  return {
    pts,
    cum,
    length,
    weight: opts.ink ? 1 : 0.45,
    ink: opts.ink,
    kind: opts.kind,
    color: opts.color ?? INK,
    width: opts.width ?? 6,
  };
}

function lift(from: Pt, to: Pt, kind: Segment["kind"]): Segment {
  return makeSegment([from, to], { ink: false, kind });
}

function partialPts(seg: Segment, dist: number): Pt[] {
  if (dist >= seg.length) return seg.pts;
  const out: Pt[] = [];
  for (let i = 0; i < seg.pts.length; i++) {
    if (seg.cum[i] <= dist) {
      out.push(seg.pts[i]);
    } else {
      const a = seg.pts[i - 1];
      const b = seg.pts[i];
      const span = seg.cum[i] - seg.cum[i - 1] || 1;
      const t = (dist - seg.cum[i - 1]) / span;
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
      break;
    }
  }
  return out;
}

function strokePolyline(
  ctx: CanvasRenderingContext2D,
  pts: Pt[],
  color: string,
  width: number,
  alpha = 1,
  join: CanvasLineJoin = "round",
) {
  if (pts.length < 2) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.lineJoin = join;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.stroke();
  ctx.restore();
}

/* ---------- browser wireframe (world coords → canvas) ---------- */

function browserSegments(): Segment[] {
  const seg = (pts: [number, number][], color = INK, width = 6) =>
    makeSegment(
      pts.map(([x, z]) => worldToCanvas(x, z)),
      { ink: true, kind: "browser", color, width },
    );
  const L = -1.0;
  const R = 1.0;
  const T = -0.12;
  const B = -0.92;
  const bar = -0.3;

  const list: Segment[] = [];
  const push = (s: Segment) => {
    const prev = list[list.length - 1];
    if (prev) list.push(lift(prev.pts[prev.pts.length - 1], s.pts[0], "browser"));
    list.push(s);
  };

  // Window frame
  push(seg([[L, T], [R, T], [R, B], [L, B], [L, T]], INK, 7));
  // Title bar divider
  push(seg([[L, bar], [R, bar]], INK, 5));
  // Traffic lights (short dashes)
  push(seg([[-0.9, -0.21], [-0.84, -0.21]], ACCENT, 11));
  push(seg([[-0.76, -0.21], [-0.7, -0.21]], "#e8c04a", 11));
  push(seg([[-0.62, -0.21], [-0.56, -0.21]], "#9fbf8a", 11));
  // URL pill
  push(seg([[-0.4, -0.21], [0.75, -0.21]], "#d8d8de", 12));
  // Hero block
  push(seg([[-0.85, -0.42], [0.85, -0.42], [0.85, -0.6], [-0.85, -0.6], [-0.85, -0.42]], INK, 5));
  // Two cards
  push(seg([[-0.85, -0.7], [-0.08, -0.7], [-0.08, -0.86], [-0.85, -0.86], [-0.85, -0.7]], INK, 5));
  push(seg([[0.08, -0.7], [0.85, -0.7], [0.85, -0.86], [0.08, -0.86], [0.08, -0.7]], INK, 5));
  // Text lines in cards
  push(seg([[-0.78, -0.76], [-0.3, -0.76]], "#9a9aa2", 4));
  push(seg([[-0.78, -0.81], [-0.45, -0.81]], "#9a9aa2", 4));
  push(seg([[0.15, -0.76], [0.6, -0.76]], "#9a9aa2", 4));
  // </> in the hero
  push(seg([[0.6, -0.47], [0.52, -0.51], [0.6, -0.55]], LILAC, 6));
  push(seg([[0.66, -0.55], [0.72, -0.47]], LILAC, 6));
  push(seg([[0.78, -0.47], [0.86, -0.51], [0.78, -0.55]], LILAC, 6));
  return list;
}

/* ---------- story ---------- */

export async function buildInkStory(): Promise<InkStory> {
  await ensureFont();

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  const letterLayer = document.createElement("canvas");
  letterLayer.width = W;
  letterLayer.height = H;
  const lctx = letterLayer.getContext("2d")!;

  const mask = document.createElement("canvas");
  mask.width = W;
  mask.height = H;
  const mctx = mask.getContext("2d")!;

  // Layout wordmark centered on paper
  const chars = ["m", "d", "b", "+"] as const;
  const skelPx = 300;
  const scale = FONT_PX / skelPx;
  const glyphs = chars.map((ch) => glyphStrokes(ch, skelPx));
  const totalAdvance = glyphs.reduce((s, g) => s + g.advance * scale, 0);
  const baselinePt = worldToCanvas(0, BASELINE_Z);
  let penX = W / 2 - totalAdvance / 2;

  const letterOrigins: { ch: string; x: number; y: number; color: string }[] = [];
  const segments: Segment[] = [];

  glyphs.forEach((g, i) => {
    const ch = chars[i];
    letterOrigins.push({
      ch,
      x: penX,
      y: baselinePt.y,
      color: ch === "+" ? ACCENT : INK,
    });
    for (const stroke of g.strokes) {
      const pts = stroke.map((p) => ({
        x: penX + p.x * scale,
        y: baselinePt.y + p.y * scale,
      }));
      const prev = segments[segments.length - 1];
      if (prev) segments.push(lift(prev.pts[prev.pts.length - 1], pts[0], "letter"));
      segments.push(
        makeSegment(pts, {
          ink: true,
          kind: "letter",
          color: ch === "+" ? ACCENT : INK,
          width: FONT_PX * 0.16,
        }),
      );
    }
    penX += g.advance * scale;
  });

  // Lift from last letter to browser start
  const browser = browserSegments();
  const lastLetter = segments[segments.length - 1];
  if (lastLetter && browser.length) {
    segments.push(lift(lastLetter.pts[lastLetter.pts.length - 1], browser[0].pts[0], "browser"));
  }
  const letterSegCount = segments.length;
  segments.push(...browser);

  // Progress mapping (weighted)
  const starts: number[] = [];
  let total = 0;
  for (const s of segments) {
    starts.push(total);
    total += s.length * s.weight;
  }
  let lettersEnd = 0.4;
  if (letterSegCount > 0) lettersEnd = starts[letterSegCount] / total;

  const locate = (progress: number) => {
    const d = THREE.MathUtils.clamp(progress, 0, 1) * total;
    let i = 0;
    while (i < segments.length - 1 && starts[i + 1] <= d) i++;
    const seg = segments[i];
    const local = (d - starts[i]) / (seg.weight || 1);
    return { i, seg, local: THREE.MathUtils.clamp(local, 0, seg.length) };
  };

  let last = -1;

  const render = (progress: number) => {
    const p = THREE.MathUtils.clamp(progress, 0, 1);
    if (Math.abs(p - last) < 0.0005) return false;
    last = p;
    const { i: curIdx, local } = locate(p);

    // Mask for letters
    mctx.clearRect(0, 0, W, H);
    for (let i = 0; i < segments.length; i++) {
      const s = segments[i];
      if (s.kind !== "letter" || !s.ink) continue;
      if (i > curIdx) break;
      const pts = i === curIdx ? partialPts(s, local) : s.pts;
      strokePolyline(mctx, pts, "#000", s.width);
    }

    // Letters, clipped by mask
    lctx.clearRect(0, 0, W, H);
    lctx.font = `${FONT_PX}px ${FONT_FAMILY}`;
    lctx.textBaseline = "alphabetic";
    for (const lo of letterOrigins) {
      lctx.fillStyle = lo.color;
      lctx.fillText(lo.ch, lo.x, lo.y);
    }
    lctx.globalCompositeOperation = "destination-in";
    lctx.drawImage(mask, 0, 0);
    lctx.globalCompositeOperation = "source-over";

    // Compose
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(letterLayer, 0, 0);

    // Browser strokes (straight, crisp)
    for (let i = 0; i < segments.length; i++) {
      const s = segments[i];
      if (s.kind !== "browser" || !s.ink) continue;
      if (i > curIdx) break;
      const pts = i === curIdx ? partialPts(s, local) : s.pts;
      strokePolyline(ctx, pts, s.color, s.width * 2.2, 0.12, "miter");
      strokePolyline(ctx, pts, s.color, s.width, 0.92, "miter");
    }
    return true;
  };

  const tmpA: Pt = { x: 0, y: 0 };
  const tipAt = (progress: number, out: THREE.Vector3, tangent: THREE.Vector3) => {
    const { seg, local } = locate(progress);
    const pts = partialPts(seg, local);
    const tip = pts[pts.length - 1] ?? seg.pts[0];
    const prev = pts.length > 1 ? pts[pts.length - 2] : seg.pts[0];
    canvasToWorld(tip, out);
    tmpA.x = prev.x;
    tmpA.y = prev.y;
    const pw = new THREE.Vector3();
    canvasToWorld(tmpA, pw);
    tangent.subVectors(out, pw).setY(0);
    if (tangent.lengthSq() < 1e-8) tangent.set(1, 0, 0);
    tangent.normalize();
  };

  render(0);
  return { canvas, lettersEnd, render, tipAt };
}
