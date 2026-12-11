// Main 16:9 video of the ambulance-priority episode (voice at 1.5x of the delivered cut = 1.111x of Main.mp3, 160 s).
import React from "react";
import { C } from "../../theme/c";
import { AmbVideo, Script } from "./Amb";
import * as KM from "./capsMain";

const Y = C.yellow, R = C.red, P = C.paper;
export const AMB_MAIN: Script = {
  total: KM.TOTAL, caps: KM.CAPS, audio: "ambulance/main.wav", label: "APPIMALLU / WHAT IF KERALA",
  scenes: [
    { a: 0, act: "hook", beat: "hook", pop: { at: 2, text: "WEE-OO!" }, opt: { green: 110 }, cards: [{ at: 0, text: "🚑 സൈറൺ!", big: true }, { at: 95, text: "ബസിന് പച്ച?", big: true }] },
    { a: 128, act: "queue", beat: "context", tr: "splash", cards: [{ at: 4, text: "ബസ് നീങ്ങിയാൽ… മുന്നിൽ ഇടം!" }] },
    { a: 244, act: "mirror", beat: "context", tr: "cut", cards: [{ at: 4, text: "ഡ്രൈവറുടെ കണ്ണാടിയിൽ 👀" }, { at: 62, text: "പിന്നിൽ: 🛺 + 🚗 🚗" }, { at: 125, text: "എല്ലാവരും ഒതുങ്ങാൻ റെഡി", bg: Y }] },
    { a: 420, act: "queue", beat: "context", tr: "cut", cards: [{ at: 4, text: "ബസ് നീങ്ങിയാലല്ലേ കാർ നീങ്ങൂ?" }, { at: 124, text: "ഒരു ബസിന്റെ കഥ", bg: Y, big: true }] },
    { a: 598, act: "trial", beat: "turn", tr: "smash", sfx: "TVM!", cards: [{ at: 6, text: "ഇൻഫോസിസ് ജങ്ഷൻ, തിരുവനന്തപുരം" }, { at: 156, text: "നാറ്റ്പാക് + കെൽട്രോൺ പരീക്ഷണം", bg: Y }] },
    { a: 826, act: "detect", beat: "turn", tr: "cut", cards: [{ at: 3, text: "🚑 + പ്രത്യേക ഉപകരണം" }, { at: 85, text: "ജങ്ഷനിലെ സിഗ്നലുമായി ബന്ധം" }, { at: 214, text: "ഏത് വശത്തുനിന്ന്?", bg: Y }] },
    { a: 1162, act: "saved", beat: "payoff", tr: "smash", sfx: "ZOOM!", cards: [{ at: 6, text: "എത്ര സമയം കിട്ടി?" }, { at: 61, text: "⏱ ഒരു ദിശയിൽ: 10–25 സെക്കൻഡ് കുറവ്", big: true }, { at: 252, text: "ഓരോ യാത്രയിലും വ്യത്യസ്തം" }, { at: 335, text: "ആശുപത്രി വരെ എത്ര?", bg: P, color: C.ink }] },
    { a: 1602, act: "corridor", beat: "turn", tr: "splash", cards: [{ at: 6, text: "ഒരു സാങ്കൽപ്പിക യാത്ര" }, { at: 96, text: "ബസ്: സിഗ്നൽ 1" }, { at: 158, text: "🏥 സിഗ്നൽ 3 കഴിഞ്ഞ് ഇടത്തോട്ട്", bg: Y }] },
    { a: 1838, act: "detect", beat: "conflict", tr: "smash", sfx: "BEEP!", cards: [{ at: 6, text: "വളവ് കഴിഞ്ഞ് വിവരം = ഏതാനും നിമിഷം" }, { at: 166, text: "ദൂരെനിന്നേ തിരിച്ചറിഞ്ഞാലോ?", bg: Y }] },
    { a: 2243, act: "plan", beat: "context", tr: "splash", opt: { j: 0 }, cards: [{ at: 6, text: "അടുത്ത സിഗ്നലിന് വിവരം 📡" }, { at: 149, text: "2 കാറോ? നീണ്ട നിരയോ?" }, { at: 238, text: "നീങ്ങാൻ എത്ര നേരം?" }, { at: 354, text: "കുറുകെ ഒഴിയട്ടെ → ബസിന് പച്ച", bg: Y }] },
    { a: 2785, act: "jam", beat: "conflict", tr: "smash", sfx: "HONK!", opt: { j: 1, inch: 2.4 }, cards: [{ at: 6, text: "രണ്ടാം ജങ്ഷൻ" }, { at: 57, text: "പച്ചയുണ്ട്… പക്ഷേ?" }, { at: 158, text: "നടുവിൽ കുടുങ്ങും ✗", bg: R, color: P }] },
    { a: 3015, act: "clear", beat: "context", tr: "splash", opt: { j: 1 }, cards: [{ at: 6, text: "അടുത്ത സിഗ്നലുമായി വിവരം" }, { at: 60, text: "ആദ്യം അവിടത്തെ നിര നീക്കാം", bg: Y }] },
    { a: 3146, act: "closed", beat: "conflict", tr: "smash", sfx: "STOP!", opt: { j: 1 }, cards: [{ at: 6, text: "റോഡ് അടച്ചാൽ?" }, { at: 54, text: "കൺട്രോൾ റൂം → ഡ്രൈവർ 📡", bg: Y }] },
    { a: 3309, act: "second", beat: "conflict", tr: "smash", sfx: "WAIT!", opt: { j: 1 }, cards: [{ at: 6, text: "എതിരെ വേറൊരു 🚑!" }] },
    { a: 3362, act: "two", beat: "turn", tr: "cut", opt: { j: 1 }, cards: [{ at: 4, text: "രണ്ടും നേരെ" }, { at: 60, text: "രണ്ടിനും ഒരുമിച്ച് പച്ച ✓", bg: Y, big: true }] },
    { a: 3543, act: "turn", beat: "conflict", tr: "smash", sfx: "TURN?", opt: { j: 1, x: 72 }, cards: [{ at: 6, text: "ഒന്ന് വലത്തോട്ട്?" }, { at: 70, text: "വഴികൾ മുറിയും ✗", bg: R, color: P }] },
    { a: 3648, act: "first", beat: "turn", tr: "splash", opt: { j: 1 }, cards: [{ at: 8, text: "1. ആദ്യം എത്തുന്നതിന്" }, { at: 100, text: "2. ഒഴിഞ്ഞാൽ അടുത്തത്" }, { at: 129, text: "നിയമം മുൻകൂട്ടി 📋", bg: Y }] },
    { a: 3846, act: "reroute", beat: "conflict", tr: "smash", sfx: "U-TURN!", cards: [{ at: 6, text: "🚑 വഴി മാറിയാൽ?" }, { at: 122, text: "പഴയ വിവരം → വെറുതെ പച്ച ✗" }, { at: 201, text: "വിവരം പുതുക്കണം", bg: Y }, { at: 240, text: "⏲ സമയപരിധി → പതിവ് ക്രമം", bg: Y }] },
    { a: 4150, act: "pilot", beat: "context", tr: "smash", sfx: "TEST!", cards: [{ at: 4, text: "ആദ്യം 3 ജങ്ഷൻ" }, { at: 47, text: "കൺട്രോളറുമായി ബന്ധിപ്പിക്കാമോ?" }, { at: 113, text: "ഒരേ തിരക്കിൽ താരതമ്യം" }, { at: 159, text: "⏱ ആശുപത്രി വരെ എത്ര നേരം?" }, { at: 194, text: "⏳ കുറുകെ എത്ര കാത്തു?", bg: Y }] },
    { a: 4409, act: "queue", beat: "payoff", tr: "splash", cards: [{ at: 6, text: "ഇനി കണ്ണാടിയിൽ 👀" }, { at: 67, text: "ഇപ്പോൾ 🚑 കാണാം" }, { at: 167, text: "ബസ് കടന്നു ✓", big: true }] },
    { a: 4660, act: "outro", beat: "payoff", tr: "splash", cards: [{ at: 8, text: "നിങ്ങളുടെ നാട്ടിലെ ഏത് ജങ്ഷൻ? 👇", big: true }] },
  ],
};
export const AmbMain: React.FC = () => <AmbVideo S={AMB_MAIN} />;
