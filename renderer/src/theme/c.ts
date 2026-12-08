// Theme C, "Comic Hybrid 2.5D": the channel's house style, copied from the user's design file
// style/themes/TemplateC.dc.html. 3D toon bodies + ink outlines, 2D faces/effects/text on top, halftone dots, speed
// lines, panel splits. Palette = red / yellow / blue triad held together by paper and ink neutrals.
import { useEffect, useState } from "react";
import { continueRender, delayRender, staticFile } from "remotion";
import type { ToyOutfit } from "../toys/rig";

export const C = {
  paper: "#FFF4DC",   // 60 %: skies, panels
  blue: "#1D4E89",    // 30 %: shadows, night, suits
  red: "#D62839",     // 10 %: hero, danger, SFX
  yellow: "#FFD60A",  // support: bursts, captions
  ink: "#121212",     // outlines, text, dots
  grey: "#3A3A3A",    // secondary text
  night: "#3A4250",   // conflict beat
  skin: "#F1C29B",
  ray: "#F5C400",     // sunburst rays
  redDeep: "#B01F2E", // eyebrow text / deep red
} as const;

/** colour script for any episode: Hook red -> Context paper -> Conflict grey-blue night -> Turn blue -> Payoff yellow */
export type Beat = "hook" | "context" | "conflict" | "turn" | "payoff";
export const BEAT_BG: Record<Beat, string> = { hook: C.red, context: C.paper, conflict: C.night, turn: C.blue, payoff: C.yellow };

/** two-tone toon light per beat (shade.ts TONE): hard terminator (2-step ramp), warm paper light, blue ink shadows */
export type ToneSet = { lit: [number, number, number]; shade: [number, number, number]; lift: [number, number, number]; term: number; lambert: number; sat: number };
export const BEAT_TONE: Record<Beat, ToneSet> = {
  hook: { lit: [1.55, 1.42, 1.3], shade: [0.42, 0.3, 0.5], lift: [0.04, 0.02, 0.05], term: 0.04, lambert: 0.0, sat: 1.12 },
  context: { lit: [1.45, 1.4, 1.28], shade: [0.48, 0.55, 0.82], lift: [0.03, 0.03, 0.06], term: 0.04, lambert: 0.0, sat: 1.1 },
  conflict: { lit: [0.95, 1.0, 1.12], shade: [0.25, 0.3, 0.46], lift: [0.02, 0.03, 0.06], term: 0.04, lambert: 0.0, sat: 0.95 },
  turn: { lit: [1.5, 1.45, 1.35], shade: [0.3, 0.38, 0.72], lift: [0.03, 0.04, 0.1], term: 0.04, lambert: 0.0, sat: 1.1 },
  payoff: { lit: [1.5, 1.42, 1.22], shade: [0.55, 0.5, 0.62], lift: [0.04, 0.03, 0.04], term: 0.04, lambert: 0.0, sat: 1.15 },
};

/** Kai: host, the adventurer. Black hair, goggles with yellow lenses, red scarf, blue suit, comic face. */
export const KAI: ToyOutfit = {
  jacket: C.blue, pants: C.blue, boots: C.ink, hat: "hair", hair: C.ink, skin: C.skin,
  goggles: C.yellow, scarf: C.red, belt: C.ink, face: "comic",
};
/** supporting cast is our toy rig recoloured to the palette, comic faces */
export const cast = (o: ToyOutfit): ToyOutfit => ({ ...o, face: "comic" });

// ---------------- fonts (OFL, packed from the design file: public/fonts) ----------------
export const FONT_DISPLAY = "Bangers, Impact, sans-serif";
export const FONT_TEXT = "Inter, system-ui, sans-serif";
let fontsPromise: Promise<unknown> | null = null;
function loadFonts() {
  if (!fontsPromise) {
    const faces = [
      new FontFace("Bangers", `url(${staticFile("fonts/Bangers-latin.woff2")}) format("woff2")`),
      new FontFace("Inter", `url(${staticFile("fonts/Inter-latin.woff2")}) format("woff2")`, { weight: "100 900" }),
    ];
    fontsPromise = Promise.all(faces.map((f) => f.load().then((ff) => document.fonts.add(ff))));
  }
  return fontsPromise;
}
/** call once in the top-level composition: blocks rendering until Bangers + Inter are loaded */
export function useThemeFonts() {
  const [handle] = useState(() => delayRender("theme C fonts"));
  useEffect(() => { loadFonts().then(() => continueRender(handle), () => continueRender(handle)); }, [handle]);
}

/** characters animate on 2s (comic feel), camera on 1s */
export const on2s = (f: number) => Math.floor(f / 2) * 2;
