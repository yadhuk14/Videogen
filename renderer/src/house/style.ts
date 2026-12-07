// House style: OUR look layered over the template's presets (lights.ts LOOK/LIGHTS, grade.ts GRADES), so every new
// short copies the template unchanged and gets the channel look from one place. Selected by inputProps
// `{ house: "A" | "B" | "C" }` (test stills) or HOUSE_DEFAULT (final renders). All variants darken the corners
// (measured vignette 1.31 corner/centre on the template vs target <= 1.0) and keep no pure black.
import type { GradeParams } from "../videos/bridge/grade";
import type { LightPreset, WorldLook } from "../videos/bridge/lights";

type Partial2<T> = { [K in keyof T]?: T[K] extends object ? Partial<T[K]> : T[K] };
export type HouseStyle = {
  name: string;
  look: Partial<Record<"day" | "golden", Partial2<WorldLook>>>;
  lights: Partial<Record<"day" | "golden", Partial<LightPreset>>>;
  grade: Partial<Record<"day" | "golden", Partial<GradeParams>>>;
};

export const HOUSE: Record<string, HouseStyle> = {
  // A: deep teal sky, minty water, creamy highlights, gentle warm/cool split.
  A: {
    name: "Teal Storybook",
    look: {
      day: {
        sky: { c: ["#c9e4e6", "#9fd0d8", "#5fb2c8", "#3a94b8", "#1f6f9e"], e: [0, 3, 8, 16, 40] },
        water: { near: "#2bb9a6", mid: "#1b9396", far: "#1d6884", crest: "#9af0e0", trough: "#0e5466" },
        cloud: { lit: "#fffaf0", mid: "#e6efef", shade: "#bfd3db" },
        sat: 1.12,
      },
    },
    lights: { day: { top: "#1f6f9e", hor: "#c9e4e6", fog: "#c9e4e6" } },
    grade: { day: { vig: [0.3, 0.38], tintS: [0.004, -0.004], tintH: [0.01, 0.004] }, golden: { vig: [0.32, 0.36] } },
  },
  // B: candy pop, vivid azure, punchy saturation, magenta-leaning shadows.
  B: {
    name: "Candy Pop",
    look: {
      day: {
        sky: { c: ["#d6e6ff", "#a9c8ff", "#6c9cff", "#4a7df5", "#2f5be0"], e: [0, 3, 8, 16, 40] },
        water: { near: "#22c1e0", mid: "#1590d6", far: "#2060b8", crest: "#9ff2ff", trough: "#123f94" },
        cloud: { lit: "#ffffff", mid: "#eae6ff", shade: "#c9bff0" },
        sat: 1.22,
      },
    },
    lights: { day: { top: "#2f5be0", hor: "#d6e6ff", fog: "#d6e6ff", shade: [0.32, 0.27, 0.4] } },
    grade: { day: { sat: [1.05, 1.15, 1.08], vig: [0.28, 0.4], tintS: [0.016, 0.01] }, golden: { vig: [0.3, 0.36] } },
  },
  // C: warm comic, sun-baked sky, ochre highlights, violet shadows, heavier vignette (more "printed page").
  C: {
    name: "Warm Comic",
    look: {
      day: {
        sky: { c: ["#f2e2c4", "#cfdbe0", "#8fb8d8", "#6a9cd0", "#4a7cbd"], e: [0, 3, 8, 16, 40] },
        water: { near: "#3aa7a0", mid: "#2a8296", far: "#2c5f86", crest: "#a9e6d8", trough: "#1a4a6a" },
        cloud: { lit: "#fff6e6", mid: "#f0e2d0", shade: "#c8bcd8" },
        sat: 1.1,
      },
    },
    lights: { day: { top: "#4a7cbd", hor: "#f2e2c4", fog: "#efe0c8", lit: [1.62, 1.48, 1.25], shade: [0.3, 0.27, 0.38] } },
    grade: { day: { vig: [0.36, 0.34], tintS: [0.018, -0.006], tintH: [-0.012, 0.012] }, golden: { vig: [0.36, 0.34] } },
  },
};

export const HOUSE_DEFAULT = "A";

/** Mutates the template presets in place (call once, before the World is built). */
export function applyHouse(
  key: string | undefined,
  LOOK: Record<"day" | "golden", WorldLook>,
  LIGHTS: Record<"day" | "golden", LightPreset>,
  GRADES: Record<"day" | "golden", GradeParams>,
) {
  const h = HOUSE[key ?? HOUSE_DEFAULT];
  if (!h) return;
  for (const l of ["day", "golden"] as const) {
    const lk = h.look[l];
    if (lk) {
      const dst = LOOK[l] as unknown as Record<string, unknown>;
      for (const [k, v] of Object.entries(lk)) {
        dst[k] = v && typeof v === "object" && !Array.isArray(v) ? { ...(dst[k] as object), ...v } : v;
      }
    }
    Object.assign(LIGHTS[l], h.lights[l] ?? {});
    Object.assign(GRADES[l], h.grade[l] ?? {});
  }
}
