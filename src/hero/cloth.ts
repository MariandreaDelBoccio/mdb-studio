/**
 * Verlet cloth. One sheet per garment, pinned to its hanger.
 * Units are roughly metres; the sheet hangs in world space.
 */

export type Phys = {
  wind: number; // how strongly air moves it (light fabrics > 1)
  damping: number; // velocity loss per step
  bend: number; // 0 fluid … 1 holds its shape
  stretch: number; // structural stiffness (knits < 1)
  iterations: number;
};

export type Env = {
  t: number;
  breeze: number;
  px: number; // pointer in world
  py: number;
  pvx: number; // pointer velocity, world units/s
  pvy: number;
  pointer: boolean;
  gustX: number;
  gustStr: number;
};

const G = -9.8;
const POINTER_R = 0.55;

export class Cloth {
  readonly nx: number;
  readonly ny: number;
  readonly count: number;
  readonly pos: Float32Array;
  private prev: Float32Array;
  private inv: Float32Array;
  private ca: Uint16Array;
  private cb: Uint16Array;
  private rest: Float32Array;
  private stiff: Float32Array;
  private nC = 0;
  private pins: { i: number; x: number; y: number }[] = [];
  grabbed = -1;
  readonly grab = new Float32Array(3);
  ax = 0;
  ay = 0;
  az = 0;

  constructor(
    readonly w: number,
    readonly h: number,
    nx: number,
    ny: number,
    readonly phys: Phys,
    /** For a top-row u in [0,1], the pinned y offset (or null if free). */
    pin: (u: number) => number | null,
    anchor: [number, number, number],
  ) {
    this.nx = nx;
    this.ny = ny;
    const cols = nx + 1;
    const rows = ny + 1;
    this.count = cols * rows;
    this.pos = new Float32Array(this.count * 3);
    this.prev = new Float32Array(this.count * 3);
    this.inv = new Float32Array(this.count).fill(1);
    [this.ax, this.ay, this.az] = anchor;

    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const k = j * cols + i;
        const u = i / nx;
        const v = j / ny;
        const p = j === 0 ? pin(u) : null;
        const x = (u - 0.5) * w;
        const y = (p ?? 0) - v * h;
        this.pos[k * 3] = this.prev[k * 3] = this.ax + x;
        this.pos[k * 3 + 1] = this.prev[k * 3 + 1] = this.ay + y;
        this.pos[k * 3 + 2] = this.prev[k * 3 + 2] = this.az + (Math.random() - 0.5) * 0.002;
        if (p !== null) {
          this.pins.push({ i: k, x, y: p });
          this.inv[k] = 0;
        }
      }
    }

    // structural (1 apart) + bend (2 apart) constraints
    const maxC = cols * rows * 4;
    this.ca = new Uint16Array(maxC);
    this.cb = new Uint16Array(maxC);
    this.rest = new Float32Array(maxC);
    this.stiff = new Float32Array(maxC);
    const dx = w / nx;
    const dy = h / ny;
    const add = (a: number, b: number, len: number, k: number) => {
      this.ca[this.nC] = a;
      this.cb[this.nC] = b;
      this.rest[this.nC] = len;
      this.stiff[this.nC] = k;
      this.nC++;
    };
    const bendK = 0.04 + phys.bend * 0.9;
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const k = j * cols + i;
        if (i + 1 < cols) add(k, k + 1, dx, phys.stretch);
        if (j + 1 < rows) add(k, k + cols, dy, phys.stretch);
        if (i + 2 < cols) add(k, k + 2, dx * 2, bendK);
        if (j + 2 < rows) add(k, k + cols * 2, dy * 2, bendK);
      }
    }
  }

  /** Move the whole sheet without giving it velocity. */
  shift(dx: number, dy: number) {
    for (let k = 0; k < this.count; k++) {
      this.pos[k * 3] += dx;
      this.pos[k * 3 + 1] += dy;
      this.prev[k * 3] += dx;
      this.prev[k * 3 + 1] += dy;
    }
  }

  /** Index of the particle closest to a world point. */
  nearest(x: number, y: number, z: number): number {
    let best = -1;
    let bd = Infinity;
    for (let k = 0; k < this.count; k++) {
      const ddx = this.pos[k * 3] - x;
      const ddy = this.pos[k * 3 + 1] - y;
      const ddz = this.pos[k * 3 + 2] - z;
      const d = ddx * ddx + ddy * ddy + ddz * ddz;
      if (d < bd) {
        bd = d;
        best = k;
      }
    }
    return best;
  }

  step(dt: number, env: Env, zMin: number) {
    const { pos, prev, inv, phys } = this;
    const d = 1 - phys.damping;
    const dt2 = dt * dt;
    const wk = phys.wind;

    for (let k = 0; k < this.count; k++) {
      if (inv[k] === 0 || k === this.grabbed) continue;
      const o = k * 3;
      const X = pos[o];
      const Y = pos[o + 1];
      const Z = pos[o + 2];

      // ambient breeze, varying along the rail and down the garment
      let fx = env.breeze * 0.35 * Math.sin(env.t * 0.6 + Y * 1.4);
      let fy = 0;
      let fz = -env.breeze * (0.55 + 0.45 * Math.sin(env.t * 0.9 + X * 0.8 + Y * 1.7));

      // the cursor is air
      if (env.pointer) {
        const ddx = X - env.px;
        const ddy = Y - env.py;
        const dist = Math.sqrt(ddx * ddx + ddy * ddy);
        if (dist < POINTER_R) {
          const f = (1 - dist / POINTER_R) ** 2;
          const sp = Math.min(14, Math.hypot(env.pvx, env.pvy));
          fx += env.pvx * f * 3.2;
          fy += env.pvy * f * 1.6;
          fz -= sp * f * 3.4;
        }
      }

      // a gust travelling along the rail
      if (env.gustStr > 0) {
        const g = Math.exp(-((X - env.gustX) ** 2) / 0.6) * env.gustStr;
        fz -= g * 1.1;
        fx += g * 0.7;
      }

      const nx = X + (X - prev[o]) * d + fx * wk * dt2;
      const ny = Y + (Y - prev[o + 1]) * d + (G + fy * wk) * dt2;
      const nz = Z + (Z - prev[o + 2]) * d + fz * wk * dt2;
      prev[o] = X;
      prev[o + 1] = Y;
      prev[o + 2] = Z;
      pos[o] = nx;
      pos[o + 1] = ny;
      pos[o + 2] = nz;
    }

    const g = this.grabbed;
    for (let it = 0; it < phys.iterations; it++) {
      for (let c = 0; c < this.nC; c++) {
        const a = this.ca[c];
        const b = this.cb[c];
        const wa = a === g ? 0 : inv[a];
        const wb = b === g ? 0 : inv[b];
        const ws = wa + wb;
        if (ws === 0) continue;
        const oa = a * 3;
        const ob = b * 3;
        const ex = pos[ob] - pos[oa];
        const ey = pos[ob + 1] - pos[oa + 1];
        const ez = pos[ob + 2] - pos[oa + 2];
        const dist = Math.sqrt(ex * ex + ey * ey + ez * ez) || 1e-6;
        const diff = ((dist - this.rest[c]) / (dist * ws)) * this.stiff[c];
        pos[oa] += ex * diff * wa;
        pos[oa + 1] += ey * diff * wa;
        pos[oa + 2] += ez * diff * wa;
        pos[ob] -= ex * diff * wb;
        pos[ob + 1] -= ey * diff * wb;
        pos[ob + 2] -= ez * diff * wb;
      }
      this.applyPins();
    }

    for (let k = 0; k < this.count; k++) {
      if (pos[k * 3 + 2] < zMin) pos[k * 3 + 2] = zMin;
    }
  }

  private applyPins() {
    const { pos } = this;
    for (const p of this.pins) {
      pos[p.i * 3] = this.ax + p.x;
      pos[p.i * 3 + 1] = this.ay + p.y;
      pos[p.i * 3 + 2] = this.az;
    }
    if (this.grabbed >= 0) {
      const o = this.grabbed * 3;
      pos[o] = this.grab[0];
      pos[o + 1] = this.grab[1];
      pos[o + 2] = this.grab[2];
    }
  }
}
