# Measure report: hubble-glasses-c.mp4

Overall: FAIL

| metric | value | target | ok | why |
|---|---|---|---|---|
| duration_s | 22.3 | 10 – 25 | ✓ | user decision 2026-12-08: 10-25 s Shorts |
| luma_median | 0.3 | 0.33 – 0.62 | ✗ | bright, readable picture (ref day .57, mixed .34) |
| luma_p99 | 0.997 | 0.78 – inf | ✓ | keep near-whites; ref .95 |
| non_ink_p5 | 0.127 | 0.06 – inf | ✓ | no crushed blacks outside ink lines (ref .12-.23) |
| pure_black_pct | 2.3 | -inf – 0.5 | ✗ | reference has almost no pure black |
| lit_chroma_p50 | 34 | 28 – 42 | ✓ | saturated, not pastel (ref 33-34) |
| lit_chroma_p90 | 77.4 | 45 – 65 | ✗ | bold colour peaks (ref 55) |
| vignette_corner_over_centre | 0.653 | -inf – 1 | ✓ | corners no brighter than centre (ref .73-.86) |
| ink_edge_coverage_pct | 55.7 | 40 – inf | ✓ | most edges carry an ink line (ref ~50 on this metric) |
| cuts_per_min | 32.3 | -inf – 15 | ✗ | glide, don't cut (ref: most shorts 0-1 hard cuts) |
| moving_frames_pct | 47.4 | 55 – inf | ✗ | camera almost always moving (ref 65 %) |
| longest_static_hold_f | 5 | -inf – 4 | ✗ | every hold creeps; frozen holds read as glitches |
| glide_len_median_f | 16 | 12 – 40 | ✓ | eased glides ~23 f, not 3-frame snaps |
| speed_p95_px_f | 22.5 | -inf – 60 | ✓ | no whip-pans (ref peak 14-16 median, kicks excepted) |

```json
{
 "frames_sampled": 45,
 "luma_p1": 0.007843137718737125,
 "luma_p5": 0.08235294371843338,
 "luma_median": 0.30001726746559143,
 "luma_p95": 0.9949035048484802,
 "luma_p99": 0.9974517822265625,
 "non_ink_p5": 0.12733317911624908,
 "lit_chroma_p50": 34.01470184326172,
 "lit_chroma_p90": 77.42092895507812,
 "black_point_rgb": [
  0.3,
  0.0,
  0.6
 ],
 "vignette_corner_over_centre": 0.653435230255127,
 "pure_black_pct": 2.3042052469135803,
 "ink_pixels_pct": 2.13695987654321,
 "ink_edge_coverage_pct": 55.653575366867415,
 "frames": 668,
 "duration_s": 22.27,
 "cuts": 12,
 "cuts_per_min": 32.34,
 "moving_frames_pct": 47.43390357698289,
 "hold_frames_pct": 13.374805598755831,
 "speed_median_px_f": 1.786699418543391,
 "speed_p95_px_f": 22.537138314799442,
 "glide_len_median_f": 16.0,
 "longest_static_hold_f": 5,
 "contact_sheets": 12
}
```
