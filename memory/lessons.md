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
