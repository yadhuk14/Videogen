---
description: Make ONE Theme C Short from today's trends and schedule it on YouTube for a given IST slot
argument-hint: <slot HH:MM IST, e.g. 10:00>
---
Make one Short end to end and schedule it to go public at **$ARGUMENTS IST** today. You are usually a fresh scheduled
cloud session: nobody is watching live, so finish on your own, keep the user informed, and never publish anything
unfinished or unchecked. Hard deadline: the upload must be done **20 min before the slot**; if you cannot make it,
stop, tell the user (PushNotification / final message) why, and upload nothing.

0. **Slot free?** Daily runs start 2026-12-09 (IST): on 2026-12-08 stop at once and do nothing. Also stop (nothing to
   do) if a `publish/*.json` already has `publishAt` equal to this slot.
0b. **Repo + setup.** If `/home/user/shorts-factory` (or any checkout of `yadhuk14/Videogen`) is missing, attach it with
   add_repo(owner "yadhuk14", repo "Videogen", access "push") and clone it to `/home/user/shorts-factory`. Then
   `bash tools/setup_session.sh` (pip deps, Kokoro voices, renderer npm). Read `CLAUDE.md`, `memory/lessons.md` and `memory/playbook.md`.
   GitHub API: REST only (`gh api ...`); GraphQL `gh` commands (`gh workflow run`, `gh release download`) fail here.
1. **Topic** (use `memory/playbook.md`: curiosity gap, one of its formats, our channel promise). `python tools/fetch_trends.py --out /tmp/trends.json`. Pick a trend that leads to an *absurd but true*
   story (history / science / tech / space). Skip anything in `publish/*.json` or `runs/*/` already, anything on the
   CLAUDE.md blocklist, and stories big channels have done. Wikipedia is blocked for curl here: read it with the
   web-fetch agent; get the second source with WebSearch. Every claim ≥2 sources → `runs/<date>/<slug>/sources.json`.
2. **Script** (`narration.txt` spoken words, `captions.txt` same words with digits/symbols): 50-60 words, formula from
   CLAUDE.md (paradox hook → escalate → "You see…" → twist). Only claims your sources state; soften when unsure.
3. **Voice.** `HF_HUB_DISABLE_XET=1 python tools/tts.py runs/<date>/<slug>/narration.txt runs/<date>/<slug> --voice bm_george --speed 1.15` (never above 1.2: faster sounds rushed and forced; cut words instead)
   (target 15-20 s, ~3.5 words/s). Then `tools/make_timing.py` (beat keys s2,s3,s4,s5 + event words; watch prefix
   matches like "an"→"and", use `word#n` or a neighbour word with an offset) and `tools/make_captions.py`.
4. **Build.** Copy `renderer/src/videos/meteorNap/` (newest template) to `renderer/src/videos/<camelSlug>/`, rewrite the
   story beats, reuse `theme/kit.tsx` (camera, transitions, cards, SFX), `theme/props.ts`, `videos/hubble/sets.ts`, toys
   (`toys/rig.ts`, `pose.ts`). Colour script, Kai + Inky in every video, transitions, freeze + "Yep. That really
   happened." Register in `src/Root.tsx`; `npx tsc --noEmit` clean.
5. **Look check.** `CHROME_PATH=$(find /opt/pw-browsers -name chrome-headless-shell -type f | head -1) node scripts/stills.mjs <out>/s_ <frames> 0.4 <CompId>`
   from `renderer/`, one frame per beat; make a contact sheet and LOOK at it. Fix framing (faces visible, subject in
   the panel, nothing blocking) — at most 2 rounds.
6. **Audio + render.** `python tools/bed.py <voice.wav> renderer/public/<camelSlug>/mix.wav --cuts s2,s3,s4,s5 --clink <f> --pop <f> --frames <N>`.
   Commit + push to main, then `gh api -X POST repos/yadhuk14/Videogen/actions/workflows/render.yml/dispatches -f ref=main -f 'inputs[comp]=<CompId>' -f 'inputs[chunks]=20' -f 'inputs[scale]=1' -f 'inputs[audio]=renderer/public/<camelSlug>/mix.wav'`.
   Poll the run (~6-10 min); download `final.mp4` from release `render-<CompId>-<runId>` via
   `gh api repos/yadhuk14/Videogen/releases/assets/<id> -H "Accept: application/octet-stream"`; ffprobe it and look at 8
   sampled frames.
7. **Publish (pre-approved by the user for scheduled slots).** Write `publish/<slug>.json`:
   `{release, title (hook + emoji + 3 hashtags, ≤100 chars), description (story, comment prompt, sources, "Animated with code; narration is AI-generated.", ~10 hashtags), tags (~20), categoryId 28, privacy "private", publishAt "<slot in UTC, ISO Z>"}`.
   Commit + push → `upload.yml` uploads it scheduled. Poll the upload run and read the video URL from its log.
8. **Tell the user.** SendUserFile the MP4 (status proactive) with the title, the youtube.com/shorts link and the
   publish time, and say they can cancel it in YouTube Studio before then. Append any new lesson to
   `memory/lessons.md`; if analytics for Shorts published ≥48 h ago are available, record their metrics (playbook list), commit, push.
