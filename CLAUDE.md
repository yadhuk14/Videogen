# Shorts Factory

Daily pipeline: trending topic → "absurd but true" animated story Short in OUR house style **Theme C, Comic Hybrid
2.5D** (3D toon bodies + ink outlines, 2D faces/effects/text on top; three.js inside Remotion) → measured QA → human approval → YouTube upload. Everything runs inside Claude Code;
no Claude API calls. Heavy rendering runs on GitHub Actions (`.github/workflows/render.yml`), never locally in
full unless asked.

## Layout
- `renderer/`: Remotion project. `src/videos/bridge/` is the proven template (from the MIT skill
  `.claude/skills/cartoon-3d-short`). New shorts copy it to `src/videos/<slug>/` and register in `src/Root.tsx`.
- `renderer/scripts/stills.mjs`: stills for look checks (CPU: `CHROME_PATH=<headless shell>`, gl swangle).
- `renderer/scripts/chunks.mjs`: frame-range matrix for the parallel render.
- `audio/`: synthesized SFX + original score + mix (from the skill).
- `tools/`: deterministic helpers (trends, TTS, voice clean-up, measure, upload, analytics).
- `memory/brain.db` + `memory/lessons.md` + `memory/playbook.md`: long-term memory. Read `lessons.md` AND
  `playbook.md` (growth playbook: idea picking, hook, structure, formats, metrics) every run.
- `runs/<date>/<slug>/`: everything one Short produced.
- `style/`: OUR house style bible + numeric targets. `style/themes/TemplateC.dc.html` = the user's Theme C design file:
  THE reference for palette, characters, sets, transitions and caption style. Code: `renderer/src/theme/`
  (`c.ts` palette/colour script/Kai/fonts, `overlay.tsx` Inky/captions/SFX/speed lines/panels, `print.ts` halftone +
  misregistration, `stage.ts` sunburst stage). Example: `renderer/src/videos/hubbleC/`.

## Rules
- Follow `.claude/skills/cartoon-3d-short/SKILL.md` for the build. Use its references for the LOOK only:
  never copy a reference channel's scripts, characters, shots or topics, never name it, never publish its frames.
- Hook: the first 1-2 s SHOW the strangest thing (visual + paradox line), never a question card on a calm shot.
  Prefer the playbook formats (true surprising stories, escalating builds where every fix makes a new problem).
- Story formula: one-line paradox hook → setting → 3-4 escalating beats → snap → deadpan double line →
  one-idea explanation via an everyday analogy ("You see…" or a variant; vary it) → consequence → callback twist.
  Natural pace ~2.9 words/s (≤70 words for 24 s; voice at --speed 1.15, never above 1.2), written as flowing
  SPOKEN sentences (connectors like so/but/until/then, few one-word fragments; caption beats come from the
  timing keys, not from chopping the script), **10-25 s**, no dead air. English only. **Full word-synced captions** (paper caption boxes,
  `tools/make_captions.py`).
- Theme C in every Short: palette paper #FFF4DC / ink blue #1D4E89 / comic red #D62839 / pop yellow #FFD60A /
  ink #121212; colour script Hook red → Context paper → Conflict night #3A4250 → Turn blue → Payoff yellow sunburst.
  Kai (host: goggles, red scarf, blue suit, comic face) and Inky (ink-blot sidekick) appear in every video.
  Scene changes use the transition kit (panel break, Inky splash, SFX smash, freeze + caption), not plain cuts.
  Characters on 2s, camera on 1s.
- Every fact has ≥2 sources written in `runs/.../sources.json`; jokes are researched real facts.
- Never redo a story already done by a big channel (check with `tools/competition.py`) or by us (`brain.db`).
- Blocklist: tragedies involving private people, medical/financial/legal/political advice, NSFW, ongoing
  disasters with victims, anything unverifiable.
- Measure, don't opine: QA verdicts cite numbers from `tools/measure` / `scripts/short_qa.py`.
- Agent team: each build agent owns specific files in its own sandbox copy; merge with `scripts/bridge_merge.py`.
- Uploads need the user's approval. Standing approval (user, 2026-12-08): the daily scheduled runs
  (`/make-short <slot>`; slots 10:00, 17:00, 21:30 IST) may upload as private with `publishAt` = the slot, and must send
  the user the MP4 + link first so they can cancel in YouTube Studio. Anything else needs an explicit `/approve <id>`.
  Uploads set `containsSyntheticMedia=true` and list sources in the description.
- Log every gate result (`passed`, `score`, `reasons`) to `memory/brain.db`.
