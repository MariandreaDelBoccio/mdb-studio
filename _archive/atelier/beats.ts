/** Six clear shots — little overlap so each moment reads alone. */
export const BEATS = [
  { id: "table", start: 0, end: 0.14 },
  { id: "sketch", start: 0.14, end: 0.3 },
  { id: "type", start: 0.3, end: 0.46 },
  { id: "ink", start: 0.46, end: 0.62 },
  { id: "assemble", start: 0.62, end: 0.8 },
  { id: "finish", start: 0.8, end: 1 },
] as const;

export type BeatId = (typeof BEATS)[number]["id"];

export function activeBeat(p: number): BeatId {
  let cur: BeatId = "table";
  for (const b of BEATS) {
    if (p >= b.start) cur = b.id;
  }
  return cur;
}

export function beatIndex(id: BeatId) {
  return BEATS.findIndex((b) => b.id === id);
}

/** 0–1 within the current beat */
export function beatLocal(p: number, id: BeatId) {
  const b = BEATS.find((x) => x.id === id)!;
  return Math.min(1, Math.max(0, (p - b.start) / (b.end - b.start)));
}

/** Soft visibility for a beat (fade in/out at edges) */
export function beatVisible(p: number, id: BeatId, fade = 0.04) {
  const b = BEATS.find((x) => x.id === id)!;
  const enter = Math.min(1, Math.max(0, (p - b.start) / fade));
  const leave = Math.min(1, Math.max(0, (b.end - p) / fade));
  return Math.min(enter, leave);
}
