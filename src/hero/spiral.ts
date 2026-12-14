/**
 * Golden-spiral hero: the work sits on a logarithmic spiral that grows by φ
 * every half turn (a gentler golden spiral), unwinding from the full stop of the headline. The ink
 * line draws itself, cards land as the line reaches them, the plane tilts
 * towards the cursor and the whole spiral unwinds as you scroll away.
 */

const PHI = (1 + Math.sqrt(5)) / 2;
const B = Math.log(PHI) / Math.PI; // r = a·e^(Bθ): ×φ every half turn
const A = 1;
const R0 = 16; // where the visible line starts, around the dot
const DRAW = 2.6; // seconds for the line to draw

export type SpiralOpts = { reduced: boolean };
type Card = { el: HTMLElement; aspect: number; z: number; tilt: number; optional: boolean };

const theta = (r: number) => Math.log(r / A) / B;
const at = (r: number, turn: number) => {
  const t = theta(r) + turn;
  return { x: r * Math.cos(t), y: r * Math.sin(t) };
};
const TURNS = Array.from({ length: 24 }, (_, i) => (i / 24) * Math.PI * 2);

type Rect = { l: number; r: number; t: number; b: number };
type Slot = { x: number; y: number; w: number; h: number; r: number };
const hit = (a: Rect, b: Rect, m = 0) => a.r > b.l - m && a.l < b.r + m && a.b > b.t - m && a.t < b.b + m;

/**
 * Walk the spiral and drop each card on the next free slot. Pure: no DOM.
 * The rule is the spiral's own: a card's size is proportional to its distance
 * from the dot (k·r), so pieces grow ×φ every half turn, exactly like the line.
 * The walk starts on the spiral's last visible turn (the inner turns belong to
 * the words) and never where a piece would be too small to read.
 */
function place(turn: number, k: number, gap: number, rStart: number, aspects: number[], zs: number[], boxes: Rect[], view: Rect, rMax: number, small: boolean, persp: number) {
  const slots: Slot[] = [];
  const rects: Rect[] = [];
  const edge = small ? 10 : 20;
  const fine = 5; // px of radius per probe
  const minW = small ? 64 : 130;
  let r = Math.max(rStart, minW / k);
  for (let ci = 0; ci < aspects.length; ci++) {
    let done = false;
    for (; r < rMax; r += fine) {
      // equal area rather than equal width, so tall or wide shots weigh the same
      const base = k * r;
      const w = base * Math.sqrt(aspects[ci] / 1.5);
      const h = w / aspects[ci];
      const p = at(r, turn);
      const rect = { l: p.x - w / 2, r: p.x + w / 2, t: p.y - h / 2, b: p.y + h / 2 };
      // cards in front of the plane look bigger and further out: test what is seen
      const zk = persp / (persp - zs[ci]);
      const seen = { l: rect.l * zk, r: rect.r * zk, t: rect.t * zk, b: rect.b * zk };
      // far cards swing further with the breath and the cursor tilt: more margin out there
      const m = edge + r * (small ? 0.035 : 0.05);
      const inside = seen.l > view.l + m && seen.r < view.r - m && seen.t > view.t && seen.b < view.b - m;
      if (!inside || boxes.some((b) => hit(seen, b) || hit(rect, b)) || rects.some((q) => hit(rect, q, 14))) continue;
      rects.push(rect);
      slots.push({ x: p.x, y: p.y, w, h, r });
      // the next piece waits at least `gap` radians round the spiral: the work
      // spreads over the whole turn instead of queueing in a line
      r *= Math.exp(B * gap);
      done = true;
      break;
    }
    if (!done) break;
  }
  // balance: how evenly the cards spread left and right of the view
  const mid = view.l + (view.r - view.l) / 2;
  const left = slots.filter((s) => s.x < mid).length;
  const balance = 1 - Math.abs(left * 2 - slots.length) / Math.max(1, slots.length);
  // all the work first, then a balanced page, then bigger pieces
  return { slots, rects, balance, score: slots.length * 10 + balance * 2 + k * 2 };
}

export function startSpiral(host: HTMLElement, opts: SpiralOpts) {
  const stage = host.querySelector<HTMLElement>(".spiral")!;
  const path = host.querySelector<SVGPathElement>(".spiral-line")!;
  const dot = host.querySelector<HTMLElement>(".hero-dot")!;
  const copy = host.querySelector<HTMLElement>(".hero-copy")!;
  const note = host.querySelector<HTMLElement>(".spiral-note");
  const cards: Card[] = Array.from(host.querySelectorAll<HTMLElement>(".spiral-card")).map((el, i) => ({
    el,
    aspect: Number(el.dataset.aspect) || 1.5,
    optional: el.dataset.optional === "true",
    z: [40, -60, 90, -20, 60, -90, 20, 110, -40, 70, -70, 30][i % 12],
    tilt: [-3, 2.5, -1.5, 3.5, -2.5, 1.5, -3.5, 2, -1, 3, -2, 1][i % 12],
  }));

  const maskCopy = host.querySelector<SVGGElement>(".spiral-mask-copy");
  const maskDot = host.querySelector<SVGCircleElement>(".spiral-mask-dot");
  const maskText = host.querySelector<SVGGElement>(".spiral-mask-text");
  const thetaEl = host.querySelector<HTMLElement>(".spiral-theta");
  const showTheta = (deg: number) => {
    const v = String(Math.round(((deg % 360) + 360) % 360));
    if (thetaEl && thetaEl.textContent !== v) thetaEl.textContent = v;
  };
  let ox = 0;
  let oy = 0;
  let turn = 0;
  const layout = () => {
    const hr = host.getBoundingClientRect();
    const dr = dot.getBoundingClientRect();
    if (!hr.width) return;
    // origin: the centre of the full stop's dot (it sits on the baseline)
    ox = dr.left - hr.left + dr.width * 0.5;
    oy = dr.top - hr.top + dr.height * 0.78;
    stage.style.left = `${ox}px`;
    stage.style.top = `${oy}px`;
    host.style.perspectiveOrigin = `${ox}px ${oy}px`;

    const far = Math.max(Math.hypot(ox, oy), Math.hypot(hr.width - ox, oy), Math.hypot(ox, hr.height - oy), Math.hypot(hr.width - ox, hr.height - oy));
    const rMax = far * 1.25;
    const line: { x: number; y: number }[] = [];
    const drawLine = () => {
      line.length = 0;
      for (let t = theta(R0); t <= theta(rMax); t += 0.04) line.push(at(A * Math.exp(B * t), turn));
      path.setAttribute("d", `M${line.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" L")}`);
    };

    // copy box in stage coordinates, padded, so no card covers the words
    const pad = 18;
    // one box per line of text and per button: the real ink, not the block
    const range = document.createRange();
    const boxes: Rect[] = [];
    const reading: Rect[] = []; // everything but the headline: the curl must never cross it
    for (const el of Array.from(copy.children)) {
      range.selectNodeContents(el);
      for (const cr of Array.from(range.getClientRects())) {
        if (cr.width < 2 || cr.height < 2) continue;
        const b = { l: cr.left - hr.left - ox - pad, r: cr.right - hr.left - ox + pad, t: cr.top - hr.top - oy - pad, b: cr.bottom - hr.top - oy + pad };
        boxes.push(b);
        if (el.tagName !== "H1") reading.push(b);
      }
    }
    for (const el of Array.from(host.querySelectorAll<HTMLElement>(".spiral-fig"))) {
      const cr = el.getBoundingClientRect();
      if (cr.width) boxes.push({ l: cr.left - hr.left - ox - pad, r: cr.right - hr.left - ox + pad, t: cr.top - hr.top - oy - pad, b: cr.bottom - hr.top - oy + pad });
    }
    const hdr = 84 - oy; // keep clear of the header
    const view = { l: -ox, r: hr.width - ox, t: hdr, b: hr.height - oy };
    // the ink hides behind the copy, but keeps its curl around the dot
    const toRects = (list: Rect[], grow: number) =>
      list.map((b) => {
        const m = document.createElementNS("http://www.w3.org/2000/svg", "rect");
        m.setAttribute("x", String(b.l + pad - grow));
        m.setAttribute("y", String(b.t + pad - grow));
        m.setAttribute("width", String(b.r - b.l - pad * 2 + grow * 2));
        m.setAttribute("height", String(b.b - b.t - pad * 2 + grow * 2));
        m.setAttribute("rx", "24");
        return m;
      });
    maskCopy?.replaceChildren(...toRects(boxes, pad * 0.5));
    maskText?.replaceChildren(...toRects(reading, pad));
    maskDot?.setAttribute("r", String(Math.max(26, dr.height * 0.6)));
    const persp = parseFloat(getComputedStyle(host).perspective) || 1400;

    // the biggest pieces that still fit them all: for each size, try every orientation
    const small = hr.width < 700;
    // one full turn multiplies r by φ² (B = ln φ / π): the last turn starts at far / φ²
    const lastTurn = far / (PHI * PHI);
    const search = (use: number[]) => {
      const aspects = use.map((i) => cards[i].aspect);
      const zs = use.map((i) => cards[i].z);
      let best = null as (ReturnType<typeof place> & { turn: number }) | null;
      // on the last turn first (starting at it or a little further out, so a
      // wide headline still leaves room on both sides), then inwards only as
      // far as needed to fit the work
      for (const fracs of [[1, 1.15, 1.3, 0.85], [0.7], [0.5], [0]]) {
        for (const frac of fracs) {
          for (let k = small ? 0.6 : 0.66; k >= 0.22; k -= 0.04) {
            for (const gap of small ? [0.9, 0.5, 0.2] : [1.2, 0.9, 0.6]) {
              for (const t of TURNS) {
                const p = place(t, k, gap, lastTurn * frac, aspects, zs, boxes, view, rMax, small, persp);
                if (!best || p.score > best.score + 0.01) best = { ...p, turn: t };
              }
            }
          }
        }
        if (best && best.slots.length === use.length) break;
      }
      return best!;
    };
    // every project if they fit; if not, the lab piece steps aside before the client work does
    let use = cards.map((_, i) => i);
    let best = search(use);
    // it also steps aside when all five only fit lopsided, on one side of the words
    if (best.slots.length < use.length || best.balance < 0.5) {
      const core = use.filter((i) => !cards[i].optional);
      const alt = search(core);
      const fits = alt.slots.length === core.length;
      if (best.slots.length < use.length ? fits || alt.slots.length >= best.slots.length : fits && alt.balance > best.balance) {
        use = core;
        best = alt;
      }
    }
    turn = best.turn;
    showTheta((-turn * 180) / Math.PI);
    drawLine();
    const placed = best.rects;
    cards.forEach((c) => (c.el.hidden = true));
    use.forEach((ci, n) => {
      const c = cards[ci];
      const s = best.slots[n];
      if (!s) return;
      // land when the line arrives (arc length is linear in r; the draw eases out)
      const f = Math.min(1, (s.r - R0) / (rMax - R0));
      const tArrive = 1 - Math.cbrt(1 - f);
      c.el.style.width = `${s.w}px`;
      c.el.style.height = `${s.h}px`;
      c.el.style.setProperty("--x", `${(s.x - s.w / 2).toFixed(1)}px`);
      c.el.style.setProperty("--y", `${(s.y - s.h / 2).toFixed(1)}px`);
      c.el.style.setProperty("--z", `${c.z}px`);
      c.el.style.setProperty("--tilt", `${c.tilt}deg`);
      c.el.style.setProperty("--delay", `${(0.25 + tArrive * DRAW).toFixed(2)}s`);
      c.el.hidden = false;
    });

    // the handwritten note: first spot on the line clear of the copy and the cards
    if (note) {
      const nw = note.offsetWidth || 120;
      const nh = note.offsetHeight || 30;
      note.hidden = true;
      for (let nr = 60; nr < rMax; nr += 6) {
        const p = at(nr, turn);
        // written just above the ink, never across it
        const q = { l: p.x + 8, r: p.x + 8 + nw, t: p.y - nh - 4, b: p.y - 4 };
        const crossed = line.some((l) => l.x > q.l - 4 && l.x < q.r + 4 && l.y > q.t - 4 && l.y < q.b + 2);
        const clear = !crossed && !boxes.some((b) => hit(q, b)) && !placed.some((c) => hit(q, c, 6));
        if (clear && q.l > view.l && q.r < view.r - 12 && q.t > hdr && q.b < view.b) {
          note.style.setProperty("--x", `${p.x.toFixed(1)}px`);
          note.style.setProperty("--y", `${p.y.toFixed(1)}px`);
          note.hidden = false;
          break;
        }
      }
    }
  };

  layout();
  host.classList.add("is-ready");
  requestAnimationFrame(() => host.classList.add("is-drawn"));
  const ro = new ResizeObserver(layout);
  ro.observe(host);
  document.fonts?.ready.then(layout).catch(() => {});

  if (opts.reduced) {
    return () => ro.disconnect();
  }

  // cursor tilt, a slow breath and the scroll unwind
  const target = { x: 0, y: 0 };
  const cur = { x: 0, y: 0 };
  const onMove = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    const hr = host.getBoundingClientRect();
    target.x = ((e.clientX - hr.left) / hr.width - 0.5) * 2;
    target.y = ((e.clientY - hr.top) / hr.height - 0.5) * 2;
    // the figure reads the cursor's angle around the dot (y up, like on paper)
    if (e.clientY - hr.top < hr.height) showTheta((Math.atan2(-(e.clientY - hr.top - oy), e.clientX - hr.left - ox) * 180) / Math.PI);
  };
  window.addEventListener("pointermove", onMove, { passive: true });
  let visible = true;
  const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
  io.observe(host);

  let raf = 0;
  let last = performance.now();
  let time = 0;
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!visible || document.hidden) return;
    time += dt;
    const k = Math.min(1, dt * 3);
    cur.x += (target.x - cur.x) * k;
    cur.y += (target.y - cur.y) * k;
    const hr = host.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, -hr.top / hr.height));
    const unwind = p * p * (3 - 2 * p);
    const rz = Math.sin(time * 0.25) * 1.2 + unwind * 38;
    stage.style.transform = `rotateX(${(-cur.y * 7).toFixed(2)}deg) rotateY(${(cur.x * 9).toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg) scale(${(1 + unwind * 1.5).toFixed(3)})`;
    stage.style.opacity = String(1 - unwind * 0.85);
    copy.style.transform = `translate3d(0, ${(-unwind * 80).toFixed(1)}px, 0)`;
    copy.style.opacity = String(1 - Math.min(1, unwind * 1.6));
  };
  raf = requestAnimationFrame(frame);

  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener("pointermove", onMove);
    ro.disconnect();
    io.disconnect();
  };
}
