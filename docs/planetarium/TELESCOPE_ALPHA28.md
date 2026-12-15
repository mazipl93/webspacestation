# ALPHA.28 – telescope render synchronization
Reported on Pixel 8: Capella reticle jumps at 600× and at 1× with 0.118° FOV. ALPHA.27 polled every 1250 ms and projected the marker with a separate React HUD pose. At 1× this can already introduce several arcseconds of stale coordinates; at 600× it can introduce 12.5 minutes of simulated time.

- Local mount exposes a synchronous sample at the render epoch and uses the exact renderer horizon basis. It stores its own fixed pointing coordinates (not the currently selected object).
- Telescope point is projected by SkyScene using the same actual Three.js camera and viewport as sky labels. During a local slew the engine requests subsequent frames even when sky time is paused. At 1×, while a demo mount is connected, the existing interpolation pipeline runs for the full 1000 ms interval; for accelerated time it runs for 100 ms. Selected fixed target is calculated geometrically at the frame time.
- Stop and abort capture current frame pointing instead of freezing an old network poll. Arcsecond deviation is measured with stable angular distance at the same epoch; external telemetry is indicative, not a calibrated measurement.
- External mounts continue read-only; there is no invented movement, smoothing or snap to selected star. Stale or mismatched telemetry is hidden. Existing safeguards retained.
- Automated regression: independent simulated coordinates at 1×, 60×, 600×, reverse, min FOV 0.001°, stop/resume and simulated browser frame-lock check. Physical Pixel 8 retest and actual Alpaca/SynScan connection still necessary.
- No production, Cloudflare or Supabase changes. No new dependencies or paid resources.
