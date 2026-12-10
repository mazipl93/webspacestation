# ALPHA.10 desktop validation — 2026-12-10
Tested code: 30eec9abbaaf46aa952a07f74de0e4f801853b4f, branch experiment/observatory-2. Evidence supplied by user from private Codespaces laboratory on port 3001. Browser/OS/GPU exact specifications not recorded in report. No independent execution by assistant.
## Integration
- Base catalogue 5,070; total 117,929. Startup asset errors 0. First WebGL frame and single canvas confirmed.
- Manifest 10 fields, 10 pyramids, 10 WCS. M42 preview 512 x 492 decoded; active photo and 4 active detail tiles reported. End sample 1 active field, 32 cached detail tiles, 10,258 streamed star rows.
- Estimated peak 325 MiB, max sampled 71 GPU geometries. Pool limits, suspend/resume, optical release, double-dispose and recreation passed.
- Earlier ALPHA.9.2 report explicitly confirmed WebGL loss/restore; not explicitly repeated in this ALPHA.10 report.
## Live IR and resource test
- 2MASS: 1 active tile, 4/72 entries in pool at checked sample; optical photos released. IR pool emptied on return to optical.
| Round | Estimated MiB (rounded) | GPU geometries | GPU textures |
|---|---:|---:|---:|
| 1 | 324 | 66 | 43 |
| 2 | 325 | 73 | 44 |
| 3 | 325 | 74 | 45 |
| 4 | 325 | 73 | 44 |
| 5 | 325 | 74 | 45 |
Estimated peak 326 MiB. Lab reports rounded final-minus-initial difference 0 MiB (individual displayed samples are separately rounded). Five rounds without exceeding checked pool limits.
## Decision
Accept desktop baseline to proceed with a separate mobile prototype. This is not a production certification, exact VRAM measurement, proof of no leaks, visual validation of all WCS solutions, or evidence that all IR tiles cover the viewport. No external IR data copied. No deployment or production modifications.
## Remaining gates
1. Capture full npm run observatory:check output; repair failures before release.
2. Independent touch-first shell using the existing engine entry, no portal DB dependence; Android first, then iOS. Keep native wrappers separate from current web deployment.
3. Native foreground/background, permission-controlled location and orientation, manual fallback; verify on real devices, including low-memory hardware.
4. Versioned asset staging, rights/attribution review, offline strategy, visual astrometric check of all plates, longer soak and performance measurements.
5. Expand photographic library and Gaia pilot only with provenance, crossmatch and epoch handling; public staging and release after verification.
