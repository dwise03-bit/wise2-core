# WiseSpec 3D on WISE²

Canonical public URL: https://www.wise2.net/wisespec/ (simulation-only).
Staging: https://www.wise2.net/wisespec-stage/.
Upstream: https://github.com/wisevillain86/wisespec-3d, pinned revision d8e3796b7c0a4e5b1583fe3ee34be954de71a83c.

## Reproduce
Clone the upstream repo at the pinned revision. Apply the adjacent `wise2-deployment.patch` with `git apply --check` and `git apply`. Run `npm ci` and `npm run build` (Node 22). Serve only dist via HTTPS. Preserve existing service routes and deployment backups; no credentials or hardware data in build.

## Verification
Node 01 build succeeded; nginx configuration passed; main URL and all 4 JS/CSS assets returned HTTP 200 with correct MIME types. ROG Ally, Mac and Pocket Node 5 independently fetched the main site. Windows, macOS and Pocket Node desktop launchers were created. The initial WebXR session entry capability was verified in staging on a non-XR browser; actual headset session and controller behavior are unverified. Mobile mode controls added and compiled; interaction test pending.

## Hardware integration gate
- Pocket Node 5 SSH over Tailscale verified. CYD 2.8 not enumerated as USB serial; do not flash unknown firmware or change device security. Read-only readiness script `~/wise2-command-center/wisespec/cyd-check.sh`.
- Mac: ADB installed, no Quest attached in ADB or USB registry. Use Quest Browser URL and WebXR button; native Unity project is `apps/wise2-xr`. Do not install an APK until authorized device enumerates and correct build is identified.
- Use the existing HVAC contract and authenticated read-only snapshot adapter, not demo data as live measurements. Current public API probe timed out and internal probes returned 404/400; no live telemetry connection verified. Keep simulation-only until authenticated integration is validated.
- Existing CYD integration: `.claude/edge-hub/K10_CYD_WISEPI_INTEGRATION.md`; MQTT display path needs confirmed hardware and authenticated/isolated broker.

No changes to Darrin's upstream; no purchase, no public exposure of devices, no production HVAC control. 
