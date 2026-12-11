// The two Shorts of the ambulance-priority episode (1.5x voice). Scene starts are frames on the 1.5x timeline.
import React from "react";
import { C } from "../../theme/c";
import { AmbVideo, Script } from "./Amb";
import * as K1 from "./caps1";
import * as K2 from "./caps2";

export const AMB_S1: Script = {
  total: K1.TOTAL, caps: K1.CAPS, audio: "ambulance/short1.wav", label: "APPIMALLU / PART 1",
  scenes: [
    { a: 0, act: "hook", beat: "hook", pop: { at: 2, text: "WEE-OO!" }, opt: { green: 104 }, cards: [{ at: 0, text: "🚑 സൈറൺ!", big: true }, { at: 98, text: "ബസിന് പച്ച?", big: true }] },
    { a: 130, act: "queue", beat: "context", tr: "splash", cards: [{ at: 4, text: "ബസ് നീങ്ങിയാൽ…" }, { at: 62, text: "…മുന്നിൽ ഇടം!", bg: C.yellow }] },
    { a: 237, act: "trial", beat: "turn", tr: "smash", sfx: "TVM!", cards: [{ at: 6, text: "ഇൻഫോസിസ് ജങ്ഷൻ\nതിരുവനന്തപുരം" }, { at: 72, text: "നാറ്റ്പാക് + കെൽട്രോൺ\nപരീക്ഷണം", bg: C.yellow }] },
    { a: 378, act: "saved", beat: "payoff", tr: "smash", sfx: "ZOOM!", cards: [{ at: 6, text: "ഒരു ദിശയിൽ" }, { at: 60, text: "⏱ 10–25 സെക്കൻഡ്\nകുറവ്!", big: true }] },
    { a: 516, act: "jam", beat: "conflict", tr: "smash", sfx: "HONK!", opt: { j: 1, inch: 0.6 }, cards: [{ at: 6, text: "അപ്പുറവും ഫുൾ?" }, { at: 98, text: "ബസ് എങ്ങോട്ട്?", bg: C.red, color: C.paper }] },
    { a: 659, act: "outro", beat: "payoff", tr: "splash", cards: [{ at: 8, text: "ഭാഗം 2 ➜\nചാനലിൽ", big: true }] },
  ],
};

export const AMB_S2: Script = {
  total: K2.TOTAL, caps: K2.CAPS, audio: "ambulance/short2.wav", label: "APPIMALLU / PART 2",
  scenes: [
    { a: 0, act: "jam", beat: "hook", opt: { j: 1, inch: 0.4, reveal: 105 }, pop: { at: 2, text: "GREEN!" }, cards: [{ at: 0, text: "പച്ച!", big: true }, { at: 31, text: "പക്ഷേ… ✗", bg: C.red, color: C.paper }, { at: 105, text: "കാരണം?" }, { at: 134, text: "അപ്പുറം ഫുൾ!", bg: C.red, color: C.paper }] },
    { a: 195, act: "link", beat: "turn", tr: "smash", sfx: "IDEA!", cards: [{ at: 6, text: "3 സിഗ്നൽ, ഒരു റൂട്ട്" }, { at: 106, text: "🚑 എത്താൻ എത്ര നേരം?" }, { at: 175, text: "നിര നീങ്ങാൻ എത്ര?", bg: C.yellow }] },
    { a: 430, act: "clear", beat: "context", tr: "splash", opt: { j: 1 }, cards: [{ at: 4, text: "1. അപ്പുറം ഒഴിക്കാം" }, { at: 56, text: "2. ആളുകൾ കടക്കട്ടെ" }, { at: 92, text: "3. ബസിന് പച്ച!", bg: C.yellow }] },
    { a: 550, act: "second", beat: "conflict", tr: "smash", sfx: "WAIT!", opt: { j: 1 }, cards: [{ at: 6, text: "എതിരെ വേറൊരു 🚑!" }, { at: 71, text: "ആർക്ക് ആദ്യം പച്ച?", bg: C.red, color: C.paper }, { at: 111, text: "രണ്ട് ആംബുലൻസ്", big: true }, { at: 156, text: "ഈ വശത്ത് + എതിരെ" }, { at: 212, text: "രണ്ടിനും പച്ച?", bg: C.yellow }] },
    { a: 818, act: "two", beat: "turn", tr: "smash", sfx: "GO!", opt: { j: 1 }, cards: [{ at: 6, text: "രണ്ടും നേരെ" }, { at: 60, text: "രണ്ടിനും പച്ച ✓", bg: C.yellow, big: true }] },
    { a: 948, act: "turn", beat: "conflict", tr: "smash", sfx: "TURN?", opt: { j: 1, x: 56 }, cards: [{ at: 6, text: "വലത്തോട്ട് തിരിഞ്ഞാൽ?" }, { at: 52, text: "വഴികൾ മുറിയും ✗", bg: C.red, color: C.paper }] },
    { a: 1044, act: "first", beat: "turn", tr: "splash", opt: { j: 1 }, cards: [{ at: 8, text: "1. ആദ്യം എത്തുന്നതിന്" }, { at: 81, text: "2. ഒഴിഞ്ഞാൽ അടുത്തത്", bg: C.yellow }] },
    { a: 1173, act: "measure", beat: "context", tr: "smash", sfx: "TEST!", cards: [{ at: 6, text: "⏱ യാത്രാസമയം" }, { at: 62, text: "⏳ മറ്റുള്ളവരുടെ\nകാത്തിരിപ്പ്" }] },
    { a: 1305, act: "outro", beat: "payoff", tr: "splash", cards: [{ at: 8, text: "മുഴുവൻ വീഡിയോ\nചാനലിൽ ▶", big: true }] },
  ],
};

export const AmbShort1: React.FC = () => <AmbVideo S={AMB_S1} />;
export const AmbShort2: React.FC = () => <AmbVideo S={AMB_S2} />;
