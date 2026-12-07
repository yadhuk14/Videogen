# Measure report: hubble-glasses.mp4

Overall: FAIL

| metric | value | target | ok | why |
|---|---|---|---|---|
| duration_s | 30.8 | 45 – 70 | ✗ | story short length |
| luma_median | 0.721 | 0.33 – 0.62 | ✗ | bright, readable picture (ref day .57, mixed .34) |
| luma_p99 | 1 | 0.78 – inf | ✓ | keep near-whites; ref .95 |
| non_ink_p5 | 0.0705 | 0.06 – inf | ✓ | no crushed blacks outside ink lines (ref .12-.23) |
| pure_black_pct | 0.669 | -inf – 0.5 | ✗ | reference has almost no pure black |
| lit_chroma_p50 | 20.7 | 28 – 42 | ✗ | saturated, not pastel (ref 33-34) |
| lit_chroma_p90 | 56 | 45 – 65 | ✓ | bold colour peaks (ref 55) |
| vignette_corner_over_centre | 0.59 | -inf – 1 | ✓ | corners no brighter than centre (ref .73-.86) |
| ink_edge_coverage_pct | 54.2 | 40 – inf | ✓ | most edges carry an ink line (ref ~50 on this metric) |
| cuts_per_min | 15.6 | -inf – 15 | ✗ | glide, don't cut (ref: most shorts 0-1 hard cuts) |
| moving_frames_pct | 37.5 | 55 – inf | ✗ | camera almost always moving (ref 65 %) |
| longest_static_hold_f | 21 | -inf – 4 | ✗ | every hold creeps; frozen holds read as glitches |
| glide_len_median_f | 35 | 12 – 40 | ✓ | eased glides ~23 f, not 3-frame snaps |
| speed_p95_px_f | 25.3 | -inf – 60 | ✓ | no whip-pans (ref peak 14-16 median, kicks excepted) |

```json
{
 "frames_sampled": 62,
 "luma_p1": 0.009343530051410198,
 "luma_p5": 0.06418196111917496,
 "luma_median": 0.7211290597915649,
 "luma_p95": 0.9963459074497223,
 "luma_p99": 1.0,
 "non_ink_p5": 0.07054902613162994,
 "lit_chroma_p50": 20.698039054870605,
 "lit_chroma_p90": 56.00892639160156,
 "black_point_rgb": [
  0.0,
  0.0,
  0.1
 ],
 "vignette_corner_over_centre": 0.5900204181671143,
 "pure_black_pct": 0.6689814814814814,
 "ink_pixels_pct": 1.4166666666666665,
 "ink_edge_coverage_pct": 54.23707972051696,
 "frames": 923,
 "duration_s": 30.77,
 "cuts": 8,
 "cuts_per_min": 15.6,
 "moving_frames_pct": 37.527352297593,
 "hold_frames_pct": 11.487964989059082,
 "speed_median_px_f": 1.5778383320685023,
 "speed_p95_px_f": 25.31595047002224,
 "glide_len_median_f": 35.0,
 "longest_static_hold_f": 21,
 "contact_sheets": 16
}
```
