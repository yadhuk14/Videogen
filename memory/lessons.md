# Lessons (the "controller brain", human-readable)
Read at the start of every run. Append dated, evidence-backed lessons only (analytics, rejections, QA failures).

## 2026-12-07 Hubble glasses (first Short, 31 s, toys)
- 9:16 frames have a narrow horizontal view (~23 deg at fov 40): keep props >= 3 m from camera or they fill the frame.
- Check every shot in stills first; 3 cameras needed re-framing (head blocking screen, tool too close, glasses edge-on).
- Kokoro bm_george at speed 1.22 gives ~30 s for 83 words. Whisper writes numbers as digits: match on words, not numbers.
- Measured misses to fix next time: picture too bright (luma median .72 vs <=.62), too pastel (chroma p50 21 vs 28+),
  camera holds still too long (37 % moving vs 55 %); keep a slow creep on every hold.

## 2026-12-08 Theme C remake (22 s)
- Theme C is the house style (style/themes/TemplateC.dc.html). Old metric targets come from the stick-card reference and
  conflict with it: pure black (Inky, ink splash, gutters) 2.3 %, chroma p90 77 (pop yellow/red), "cuts" 32/min (the
  transitions register as cuts). Re-fit these on the user's approved Theme C render instead of "fixing" the video.
- Real misses to watch: luma median .30 (blue/night beats run dark) and camera moving 47 % (freeze + holds).
- Whisper drops/merges words ("1 .3mm"): make_captions.py aligns the script text so captions stay correct.
- Panel split: render 3D into the top panel with camera.setViewOffset (no second canvas needed).

## 2026-12-08 GitHub Actions render (repo yadhuk14/Videogen, public)
- HubbleC (668 f, 1080x1920) in 20 chunks: chunks 2-4 min each, whole run 6 min (vs ~45 min in a 4-core session).
  Cloud frames match local (mean abs diff ~2/255 = encoding noise). Always render finals on Actions.
- Session API access is REST only (`gh api repos/...`); GraphQL-backed gh commands (`gh workflow run`, `gh release
  download`) fail. Dispatch: POST actions/workflows/render.yml/dispatches; fetch: releases/assets/<id> with octet-stream.

## YouTube upload (2026-12-08)
- First upload OK: hubble-glasses-c → https://youtube.com/shorts/KISB0Xpy5N0 (private, containsSyntheticMedia=true).
- `youtubeSignupRequired` (401 on the upload call, token refresh fine) = the Google account has no YouTube channel yet.
- OAuth app is in Testing (Publish app was greyed out): refresh token expires ~7 days → needs a privacy-policy/home page to go to production.
- Re-run an upload with: POST actions/workflows/upload.yml/dispatches {ref: main, inputs: {id}}.

## Shorts 2 + 3 (2026-12-08) and the daily schedule
- Template for new Shorts: renderer/src/videos/meteorNap (uses theme/kit.tsx + theme/props.ts). Build + 2 still rounds + render ≈ 1.5 h each.
- Wikipedia/BBC/NASA etc. are blocked for curl in cloud sessions: use the web-fetch agent for Wikipedia, WebSearch for 2nd sources.
- make_timing prefix matching: "an" hits "and", "the" hits "they" -> anchor on a neighbouring word with an offset.
- 9:16 frames are narrow: long props (gun) must be scaled down and shot down their length; small characters need the camera ~5 m away.
- Inky splash starts 16 f before its cut: don't put a key moment (close-up) in that window.
- publishAt works through the API (YouTube kept privacyStatus private + publishAt). Scheduled: XCYDsyEkrRQ (20:00 IST), yi5OpPuiuqY (21:30 IST).
- Scheduled tasks: 07:22 / 14:22 / 18:52 IST fresh sessions run /make-short for 10:00 / 17:00 / 21:30.

## 2026-12-08 EarthJump (user script, 25.2 s)
- User scripts can carry wrong numbers: "285 sextillion jumpers for 1 m/s" was ~10x off (Allain: 2.6e-13 m/s per 7e9 jumpers -> ~2.7e22). Check the maths, correct it, tell the user.
- A 150-word user script needs cutting to ~80 words for a 25 s cut (Kokoro bm_george 1.32 -> 3.3 words/s).
- InstancedMesh crowds (4 colours x ~1000) render fine with ink + twoTone; whole build + render ≈ 1 h.

## 2026-12-08 GiantDrop (user script, xkcd What If #12, 22.5 s)
- Built from paperJet in ~1 h: 3 sets in one world far apart (farm / lab at x=300 / stage at x=600), toggled per beat.
- 9:16 framing again: Kai fell off-frame in 3 of 5 sets on the first stills pass; place him on the camera's sight line
  (horizontal half-width ~0.25 x distance at fov 46). Spray/flood geometry can hide Kai: cap the flood radius short of him.
- Uploaded scheduled 20:00 IST: https://youtube.com/shorts/BlfregweA90 (same slot as earth-jump, user's choice).

## 2026-12-08 WindowHole (user script, 22.4 s)
- User script said the breather hole works "between inner and middle panes"; sources: it is IN the middle pane and lets
  cabin air into the middle-outer gap (outer pane carries the load). Reworded and told the user.
- Kai "riding" a fuselage: put his y on the fuselage top + the plane's bob, or he floats. Arrows sticking out toward the
  camera read as thin lines: shoot them from the side.
- Uploaded scheduled 19:00 IST: https://youtube.com/shorts/hKiaqP1fwOg

## 2026-12-08 — YouTube upload limit (Lake/Lottery/Pump batch)
- The channel hit `uploadLimitExceeded` on the 11th upload within 24 h (10 succeeded 06:41–17:03 UTC). Treat the cap as ~10 per rolling 24 h:
  never batch-upload more than ~8 Shorts in one day, and schedule next-day Shorts the evening before only if today's count is low.
- A failed upload leaves publish/<id>.json committed; retry with `gh workflow run upload.yml -f id=<id>`. Commit publish JSONs you don't want uploaded yet with `[skip ci]`.
- Lottery stills: put background people BEHIND the table facing +z; keep trucks/props inside the camera's frustum. Check with stills before rendering.

## 2026-12-09 — Narration sounded forced (user feedback on Lake/Lottery/Pump)
- Cause 1: TTS at --speed 1.24-1.32 (~3.5-3.8 words/s) to squeeze long scripts into 22 s: rushed, robotic.
- Cause 2: uneven pauses (0.06 s after a full stop, 0.7 s after a comma) from whole-paragraph synthesis + silence capping.
- Cause 3: scripts written as caption fragments ("So he did." "Stuck." "No more air,").
- Fix: tts.py voices one sentence per call, caps comma pauses at 0.16 s, puts 0.3 s after full stops; speed 1.15;
  scripts ≤70 words of flowing spoken sentences. Check pauses with ffmpeg silencedetect (whisper tiny's word gaps lie).
