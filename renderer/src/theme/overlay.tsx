// Theme C 2D layer: everything drawn flat on top of the 3D render (SVG/HTML), straight from the design file.
// Inky (living ink blot sidekick), narration caption boxes, speech bubbles, SFX bursts, speed lines, panel frames.
// All components are pure functions of the frame they are given.
import React from "react";
import { AbsoluteFill } from "remotion";
import { C, FONT_DISPLAY, on2s } from "./c";

const W = 1080, H = 1920;
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const hash = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
export const easeOutBack = (t: number) => { t = clamp(t); const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };

// ---------------- Inky ----------------
const INKY_BODY = "M40 150Q30 90 70 60Q100 36 130 60Q170 90 160 150Q160 170 148 168L146 186Q140 198 134 186L132 170Q118 176 104 170L102 198Q96 210 90 198L88 170Q60 178 52 168Q40 168 40 150Z";
export type InkyMood = "happy" | "wow" | "worried";
/** Inky at (x, y) = his feet centre in px; size = body height in px. stretch > 0 = tall, < 0 = squashed. */
export const Inky: React.FC<{ f: number; x: number; y: number; size?: number; stretch?: number; mood?: InkyMood; rot?: number; blink?: boolean }> =
  ({ f, x, y, size = 260, stretch, mood = "happy", rot = 0, blink }) => {
    const g = on2s(f);
    const st = stretch ?? 0.04 * Math.sin(g * 0.35);           // idle breathing on 2s
    const k = size / 200, sx = k * (1 - st * 0.6), sy = k * (1 + st);
    const shut = blink ?? (g % 74 < 4);
    const eyeRy = shut ? 2 : mood === "wow" ? 23 : 19;
    return (
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${sx} ${sy}) translate(-100 -210)`}>
          <ellipse cx="100" cy="212" rx="56" ry="6" fill={C.ink} opacity="0.2" />
          <path d={INKY_BODY} fill={C.ink} />
          <path d="M62 84Q74 64 96 58" stroke="#fff" strokeWidth="6" fill="none" strokeLinecap="round" opacity="0.8" />
          <ellipse cx="80" cy="110" rx="15" ry={eyeRy} fill="#fff" />
          <ellipse cx="122" cy="110" rx="15" ry={eyeRy} fill="#fff" />
          {!shut && <><circle cx={mood === "worried" ? 80 : 84} cy="114" r="7" fill={C.ink} /><circle cx={mood === "worried" ? 118 : 126} cy="114" r="7" fill={C.ink} /></>}
          <ellipse cx="66" cy="136" rx="8" ry="5" fill={C.red} />
          <ellipse cx="136" cy="136" rx="8" ry="5" fill={C.red} />
          {mood === "wow" ? <ellipse cx="101" cy="146" rx="9" ry="11" fill="#fff" />
            : mood === "worried" ? <path d="M88 148Q101 138 114 148" stroke="#fff" strokeWidth="5" fill="none" strokeLinecap="round" />
              : <path d="M88 140Q101 152 114 140" stroke="#fff" strokeWidth="5" fill="none" strokeLinecap="round" />}
          <circle cx="168" cy="70" r="8" fill={C.ink} />
          <circle cx="180" cy="52" r="5" fill={C.ink} />
        </g>
      </svg>
    );
  };

// ---------------- SFX burst ("POW!", "WAIT?!") ----------------
const STAR = "M75 2l12 24l26-12l-6 28l30 6l-26 16l16 24l-30-6l-8 28l-14-24l-22 18l2-28l-30 2l20-22l-22-18l30-4l-4-28l24 16Z";
export const SfxBurst: React.FC<{ text: string; x: number; y: number; width: number; rot?: number; opacity?: number }> =
  ({ text, x, y, width, rot = -6, opacity = 1 }) => {
    const k = width / 150;
    return (
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0, opacity }}>
        <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${k}) translate(-75 -50)`}>
          <path d={STAR} fill={C.yellow} stroke={C.ink} strokeWidth="4" strokeLinejoin="round" />
          <text x="75" y="62" textAnchor="middle" fontFamily={FONT_DISPLAY} fontSize={text.length > 5 ? 24 : 30} fill={C.red} stroke={C.ink} strokeWidth="1">{text}</text>
        </g>
      </svg>
    );
  };

// ---------------- speed lines (close-up): blue field with a hole, paper rays flickering at 12 fps ----------------
export const SpeedLines: React.FC<{ f: number; cx?: number; cy?: number; hole?: number; opacity?: number }> =
  ({ f, cx = W / 2, cy = H * 0.42, hole = 400, opacity = 1 }) => {
    const seed = Math.floor(f / 2.5); // 12 fps flicker
    const rays: React.ReactNode[] = [];
    for (let i = 0; i < 64; i++) {
      const a = (i / 64) * Math.PI * 2 + (hash(i, seed) - 0.5) * 0.08;
      const r0 = hole * (1.02 + 0.25 * hash(i, seed + 7)), r1 = 2200, w = 6 + 26 * hash(i, seed + 3);
      const p = (r: number, s: number) => `${cx + Math.cos(a + s) * r},${cy + Math.sin(a + s) * r}`;
      rays.push(<polygon key={i} points={`${p(r0, 0)} ${p(r1, w / r1)} ${p(r1, -w / r1)}`} fill={C.paper} opacity={0.55 + 0.4 * hash(i, seed + 11)} />);
    }
    return (
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0, opacity }}>
        <defs><mask id="slHole"><rect width={W} height={H} fill="#fff" /><ellipse cx={cx} cy={cy} rx={hole} ry={hole * 1.08} fill="#000" /></mask></defs>
        <g mask="url(#slHole)"><rect width={W} height={H} fill={C.blue} />{rays}</g>
        <ellipse cx={cx} cy={cy} rx={hole} ry={hole * 1.08} fill="none" stroke={C.ink} strokeWidth="10" />
      </svg>
    );
  };

// ---------------- narration captions (full, word-synced) ----------------
export type CapWord = { w: string; s: number; e: number };      // frames
export type CapGroup = { s: number; e: number; words: CapWord[] };
/** paper caption box: ink text, current word in comic red, pops in on 2s. Sits in the upper-lower third (clear of YouTube UI). */
export const Captions: React.FC<{ f: number; groups: CapGroup[]; y?: number; hidden?: boolean }> = ({ f, groups, y = 1290, hidden }) => {
  if (hidden) return null;
  const g = groups.find((q) => f >= q.s && f < q.e);
  if (!g) return null;
  const pop = easeOutBack((on2s(f) - g.s) / 6);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: 70, right: 70, top: y, display: "flex", justifyContent: "center" }}>
        <div style={{
          background: C.paper, border: `6px solid ${C.ink}`, boxShadow: `10px 10px 0 ${C.ink}`, padding: "18px 30px 12px",
          transform: `scale(${0.6 + 0.4 * pop}) rotate(${g.s % 2 ? -1.2 : 1.2}deg)`, maxWidth: 900, textAlign: "center",
          fontFamily: FONT_DISPLAY, fontSize: 84, lineHeight: 1.02, letterSpacing: "0.03em", color: C.ink,
        }}>
          {g.words.map((w, i) => (
            <span key={i} style={{ color: f >= w.s ? (f < w.e + 2 && i === g.words.findIndex((x) => f >= x.s && f < x.e + 2) ? C.red : C.ink) : "rgba(18,18,18,0.35)" }}>
              {w.w}{i < g.words.length - 1 ? " " : ""}
            </span>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** yellow caption box (freeze + caption): "Yep. That really happened." */
export const YellowCaption: React.FC<{ text: string; t: number; y?: number }> = ({ text, t, y = 760 }) => {
  const p = easeOutBack(t);
  return (
    <div style={{ position: "absolute", left: 80, right: 80, top: y, display: "flex", justifyContent: "center" }}>
      <div style={{ background: C.yellow, border: `6px solid ${C.ink}`, boxShadow: `12px 12px 0 ${C.ink}`, padding: "26px 36px 18px",
        fontFamily: FONT_DISPLAY, fontSize: 104, lineHeight: 1, letterSpacing: "0.03em", color: C.ink, textAlign: "center",
        transform: `scale(${p}) rotate(-3deg)` }}>{text}</div>
    </div>
  );
};

/** white speech bubble (Bangers, radius 28) with a tail pointing at (tx, ty) */
export const Bubble: React.FC<{ text: string; x: number; y: number; tx: number; ty: number; t: number }> = ({ text, x, y, tx, ty, t }) => {
  const p = easeOutBack(t);
  return (
    <>
      <svg width={W} height={H} style={{ position: "absolute", inset: 0, opacity: clamp(t * 3) }}>
        <polygon points={`${x - 30},${y + 40} ${x + 30},${y + 40} ${tx},${ty}`} fill="#fff" stroke={C.ink} strokeWidth="6" strokeLinejoin="round" />
      </svg>
      <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) scale(${p})`, background: "#fff", border: `6px solid ${C.ink}`,
        borderRadius: 28, padding: "18px 30px 12px", fontFamily: FONT_DISPLAY, fontSize: 72, letterSpacing: "0.03em", color: C.ink, whiteSpace: "nowrap" }}>{text}</div>
    </>
  );
};

// ---------------- panel split geometry (design: 3 slanted panels with ink gutters, viewBox 180 x 320) ----------------
const S6 = W / 180;
const P = (pts: [number, number][]) => pts.map(([x, y]) => [x * S6, y * S6] as [number, number]);
export const PANELS: [number, number][][] = [
  P([[6, 6], [174, 6], [174, 110], [6, 130]]),
  P([[6, 140], [174, 120], [174, 210], [6, 230]]),
  P([[6, 240], [174, 220], [174, 314], [6, 314]]),
];
export const clipOf = (pts: [number, number][]) => `polygon(${pts.map(([x, y]) => `${x}px ${y}px`).join(",")})`;
export const centroid = (pts: [number, number][]) => pts.reduce((a, [x, y]) => [a[0] + x / pts.length, a[1] + y / pts.length], [0, 0]) as [number, number];

/** halftone dot pattern fill as an SVG <pattern> id */
export const HalftoneDefs: React.FC<{ id: string; color: string; size?: number; r?: number }> = ({ id, color, size = 26, r = 6 }) => (
  <defs><pattern id={id} width={size} height={size} patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx={size / 2} cy={size / 2} r={r} fill={color} /></pattern></defs>
);
