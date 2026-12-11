// Thumbnails for the ambulance-priority episode: one still frame of an act, big Malayalam title, Kai + Inky.
import React from "react";
import { AmbVideo, Script } from "./Amb";
import { STOP, JZ } from "./world";

const S0 = STOP(0);
export const TH_MAIN: Script = { total: 300, caps: [], scenes: [{ a: 0, act: "trial", beat: "hook", opt: {} }],
  thumb: { title: "സിഗ്നൽ\nതനിയെ പച്ച!?", sub: "🚑 കേരളത്തിൽ", kai: [4.4, 0.2, S0 + 14], kaiYaw: 0.25, kaiS: 2.6, kaiExpr: "shock" } };
export const TH_S1: Script = { total: 300, caps: [], scenes: [{ a: 0, act: "hook", beat: "hook", opt: { green: 0 } }],
  thumb: { title: "ബസിന് പച്ച!", sub: "ആംബുലൻസിന് മുമ്പേ", kai: [2.7, 0.2, S0 + 40], kaiYaw: -0.25, kaiS: 1.5, kaiExpr: "shock" } };
export const TH_S2: Script = { total: 300, caps: [], scenes: [{ a: 0, act: "turn", beat: "turn", opt: { j: 1, x: 40 } }],
  thumb: { title: "🚑 vs 🚑", sub: "ആർക്ക് ആദ്യം പച്ച?", kai: [-3.6, 0.2, JZ[1] + 9], kaiYaw: -0.6, kaiS: 3.0, kaiExpr: "shock" } };
export const ThMain: React.FC = () => <AmbVideo S={TH_MAIN} />;
export const ThS1: React.FC = () => <AmbVideo S={TH_S1} />;
export const ThS2: React.FC = () => <AmbVideo S={TH_S2} />;
