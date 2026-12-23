// Turns note times into movement. Everything is a pure function of the beat,
// so seeking and pausing always show the right pose.
export const clamp = (x) => Math.max(0, Math.min(1, x));
export const ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const mix = (a, b, k) => a + (b - a) * k;

/** The events either side of beat t: previous, next, beats since, beats until. */
export function around(list, t) {
  let lo = 0, hi = list.length;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (list[mid].t <= t) lo = mid + 1; else hi = mid; }
  const prev = list[lo - 1], next = list[lo];
  return { index: lo - 1, prev, next, since: prev ? t - prev.t : Infinity, until: next ? next.t - t : Infinity };
}

/** 1 at the moment of a hit, fading to 0. */
export const ring = (list, t, speed) => Math.exp(-around(list, t).since * speed);

/**
 * Where a hand is: at each target on its beat, lifted in between, and back at `rest`
 * when there is nothing to play for a while. A target's `hold` keeps the hand down that long.
 */
export function reach(list, t, height, rest) {
  const { prev, next, since, until } = around(list, t), out = {}, held = since - (prev?.hold ?? 0);
  const travel = Math.min(0.5, since + until), go = next ? ease(1 - until / travel) : 0;
  const leave = ease((held - 1) / 0.6) * (until === Infinity ? 1 : 1 - go);
  for (const k of ['x', 'y', 'o']) {
    const a = prev ? mix(prev[k], rest[k], leave) : rest[k];
    out[k] = next ? mix(a, next[k], go) : a;
  }
  out.lift = height * ease(Math.min(held, until) / 0.22) * (1 - (prev ? leave : 1) * (1 - go));
  return out;
}

/** A two-part arm from shoulder to hand. bend: which way the elbow points (1 or -1). */
export function arm(sx, sy, hx, hy, upper, lower, bend) {
  const dist = Math.max(1, Math.min(Math.hypot(hx - sx, hy - sy), upper + lower - 1)), angle = Math.atan2(hy - sy, hx - sx);
  const turn = Math.acos(Math.max(-1, Math.min(1, (upper ** 2 + dist ** 2 - lower ** 2) / (2 * upper * dist)))) * bend;
  const n = (x) => x.toFixed(1);
  return `M${n(sx)} ${n(sy)}L${n(sx + upper * Math.cos(angle + turn))} ${n(sy + upper * Math.sin(angle + turn))}L${n(hx)} ${n(hy)}`;
}
