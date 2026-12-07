// Procedural poses for ToyRig, all pure functions of time/phase (deterministic per frame, as Remotion requires).
// Walk follows the measured motion targets: bob 3-7 % of height, lean 1-7 deg swinging every step, 9-12 f steps,
// planted stance foot. Blinks every 0.5-2.3 s, 4 frames (half / shut / shut / half).
import type { Pose } from "./rig";
import type { Expr } from "../videos/bridge/toon";

const TAU = Math.PI * 2;
const hash = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };

/** phase in steps (1 step = one foot forward). 1.75 m adult: bob 0.07 m (4 %), stride swing 0.42 rad. */
export function walk(phase: number, amt = 1, march = false): Pose {
  const a = phase * Math.PI, s = Math.sin(a), c = Math.cos(a);
  const swing = 0.42 * amt * s;
  return {
    bob: 0.07 * amt * Math.abs(c) - 0.035 * amt,
    lean: (0.04 + 0.06 * Math.abs(s)) * amt,
    legL: swing, legR: -swing,
    kneeL: 0.05 * amt * Math.max(0, -Math.sin(a + 0.6)), kneeR: 0.05 * amt * Math.max(0, Math.sin(a + 0.6)),
    armL: march ? [0.0, 0, 0.1] : [-0.5 * amt * s, 0.05, 0.35],
    armR: march ? [0.0, 0.02, 0.15] : [0.5 * amt * s, 0.05, 0.35],
    headTilt: 0.05 * amt * s,
  };
}

/** gentle idle sway; seed decorrelates crowds */
export function idle(t: number, seed = 0): Pose {
  const w = Math.sin(t * 1.7 + seed * 5);
  return { bob: 0.008 * w, lean: 0.015 * w, headTilt: 0.04 * Math.sin(t * 1.1 + seed), headYaw: 0.08 * Math.sin(t * 0.7 + seed * 3),
    armL: [0.03 * w, 0, 0.25], armR: [-0.03 * w, 0, 0.25] };
}

export const GESTURES: Record<string, Pose> = {
  point: { armR: [1.45, 0.1, 0.05], lean: -0.03, headYaw: 0.2 },
  cheer: { armL: [0.3, 2.3, 0.4], armR: [0.3, 2.3, 0.4], bob: 0.05, headNod: -0.15 },
  shrug: { armL: [0.5, 0.55, 1.6], armR: [0.5, 0.55, 1.6], headTilt: 0.2 },
  think: { armR: [1.0, 0.0, 2.3], armL: [0.6, 0.1, 1.9], headTilt: -0.15, headNod: 0.08 },
  wave: { armR: [0.2, 2.4, 0.9], headTilt: 0.12 },
  fall: { lean: 0.9, armL: [1.2, 0.9, 0.2], armR: [1.2, 0.9, 0.2], legL: -0.5, legR: 0.3 },
  sit: { sit: 1, armL: [0.55, 0.08, 0.6], armR: [0.55, 0.08, 0.6] },
};

/** merge poses (later wins, arrays replaced) */
export const mix = (...ps: Pose[]): Pose => Object.assign({}, ...ps);

/** blink amount 0..1 at frame f (0.5-2.3 s apart, 4 frames: .5 1 1 .5) */
export function blinkAt(f: number, seed = 0, fps = 30) {
  let t = Math.floor(hash(seed, 1) * 30);
  for (let k = 0; t <= f; k++) {
    const d = f - t;
    if (d < 4) return [0.5, 1, 1, 0.5][d];
    t += Math.round((0.5 + 1.8 * hash(seed, k + 2)) * fps);
  }
  return 0;
}

export const EXPR_CYCLE: Expr[] = ["smile", "grin", "laugh", "shock", "nervous", "stern", "relief_open", "dazed"];
