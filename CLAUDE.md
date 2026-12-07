# Shorts Factory

Daily pipeline: trending topic → "absurd but true" animated story Short (2D cartoon cards in a 3D toon world,
three.js inside Remotion) → measured QA → human approval → YouTube upload. Everything runs inside Claude Code;
no Claude API calls. Heavy rendering runs on GitHub Actions (`.github/workflows/render.yml`), never locally in
full unless asked.

## Layout
- `renderer/`: Remotion project. `src/videos/bridge/` is the proven template (from the MIT skill
  `.claude/skills/cartoon-3d-short`). New shorts copy it to `src/videos/<slug>/` and register in `src/Root.tsx`.
- `renderer/scripts/stills.mjs`: stills for look checks (CPU: `CHROME_PATH=<headless shell>`, gl swangle).
- `renderer/scripts/chunks.mjs`: frame-range matrix for the parallel render.
- `audio/`: synthesized SFX + original score + mix (from the skill).
- `tools/`: deterministic helpers (trends, TTS, voice clean-up, measure, upload, analytics).
- `memory/brain.db` + `memory/lessons.md`: long-term memory. Read `lessons.md` every run.
- `runs/<date>/<slug>/`: everything one Short produced.
- `style/`: OUR house style bible + numeric targets.

## Rules
- Follow `.claude/skills/cartoon-3d-short/SKILL.md` for the build. Use its references for the LOOK only:
  never copy a reference channel's scripts, characters, shots or topics, never name it, never publish its frames.
- Story formula: one-line paradox hook → setting → 3-4 escalating beats → snap → deadpan double line →
  one-idea explanation via an everyday analogy ("You see…" or a variant; vary it) → consequence → callback twist.
  ~3.7 words/s, 45-70 s, no dead air. English only. No captions burned in.
- Every fact has ≥2 sources written in `runs/.../sources.json`; jokes are researched real facts.
- Never redo a story already done by a big channel (check with `tools/competition.py`) or by us (`brain.db`).
- Blocklist: tragedies involving private people, medical/financial/legal/political advice, NSFW, ongoing
  disasters with victims, anything unverifiable.
- Measure, don't opine: QA verdicts cite numbers from `tools/measure` / `scripts/short_qa.py`.
- Agent team: each build agent owns specific files in its own sandbox copy; merge with `scripts/bridge_merge.py`.
- Nothing is uploaded without the user's explicit `/approve <id>`. Uploads set `containsSyntheticMedia=true`
  and list sources in the description. First uploads are private.
- Log every gate result (`passed`, `score`, `reasons`) to `memory/brain.db`.
