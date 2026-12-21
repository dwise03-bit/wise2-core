# WiseSpec 3D on WISE²

Canonical public URL: https://www.wise2.net/wisespec/ (simulation with optional authenticated read-only snapshot panel).
Staging: https://www.wise2.net/wisespec-stage/.
Upstream: https://github.com/wisevillain86/wisespec-3d, pinned revision d8e3796b7c0a4e5b1583fe3ee34be954de71a83c.

## Reproduce
Clone the upstream repo at the pinned revision. Apply the adjacent `wise2-deployment.patch` with `git apply --check` and `git apply`. Copy the adjacent `HvacSnapshotPanel.tsx` to `src/components/HvacSnapshotPanel.tsx` and `hvacSnapshotAdapter.ts` to `src/lib/hvacSnapshotAdapter.ts` in the upstream checkout before building. Run `npm ci` and `npm run build` (Node 22). Serve only dist via HTTPS. Preserve existing service routes and deployment backups; no credentials or hardware data in build.

## Verification
Node 01 build succeeded; nginx configuration passed; main URL and all 4 JS/CSS assets returned HTTP 200 with correct MIME types. ROG Ally, Mac and Pocket Node 5 independently fetched the main site. Windows, macOS and Pocket Node desktop launchers were created. The initial WebXR session entry capability was verified in staging on a non-XR browser; actual headset session and controller behavior are unverified. Mobile mode controls added and compiled; interaction test pending. On 2026-12-20, the snapshot adapter passed 10/10 fixture tests (`node --experimental-strip-types --test hvacSnapshotAdapter.test.mjs` in this integration directory). New bundle deployed to both staging and production; all four JS/CSS assets returned HTTP 200. Independent browser inspection confirmed the physical telemetry panel opens, defaults to pocket-node-05, and requires an existing read token.

## Hardware integration gate
- Pocket Node 5 SSH over Tailscale verified. CYD 2.8 not enumerated as USB serial; do not flash unknown firmware or change device security. Read-only readiness script `~/wise2-command-center/wisespec/cyd-check.sh`.
- Mac: Quest 3S enumerated over USB and authorized in ADB on 2026-12-20; Android 14. ADB VIEW intent for canonical WiseSpec URL returned Status: ok via Meta Quest Browser. The headset was asleep; actual rendering and immersive session remain unverified. Existing installed WISE² packages: XR Command Center 0.1.0, FieldTech 1.1.0-quest, MECapture 1.0.0, SoundLabs 1.0. Native Unity project is `apps/wise2-xr`; preserve installed packages and do not install an APK until the correct build is identified.
- Use the existing HVAC contract and authenticated read-only snapshot adapter, not demo data as live measurements. Current probes: public www snapshot route returned 404, HVAC subdomain 530, API subdomain previously timed out. Port 3010 is Jarvis, not the HVAC service; leave it unchanged. No live telemetry connection verified. The optional panel rejects invalid snapshots and does not bind measurements into simulated parts or diagnostics. Keep 3D diagnostics simulation-only until the authenticated backend and asset binding are independently verified.
- Existing CYD integration: `.claude/edge-hub/K10_CYD_WISEPI_INTEGRATION.md`; MQTT display path needs confirmed hardware and authenticated/isolated broker.

No changes to Darrin's upstream; no purchase, no public exposure of devices, no production HVAC control. 
