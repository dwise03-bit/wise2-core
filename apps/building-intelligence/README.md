# WISE² Building Intelligence — MVP R2
Original read-only browser-based demonstration for WISE² / Mathis Electric and WiseSpec integration. User files are processed in the browser; no subscriptions required.
## Run
```sh
npm ci
npm run build
npm run preview -- --host 127.0.0.1 --port 5199 --strictPort
```
Install Chromium using `npx playwright install chromium` if needed, then run `npm run test:smoke` in a second terminal.
## Scope
- Original three-story illustrative model, solid/X-ray/wireframe/system isolation, six demonstration MEP layers, floor and shell controls.
- IFC import: 60 MB/2 million triangles maximum; entity-type and explicit distribution-system classification, storey containment, unclassified fallback. Counts represent rendered meshes. Unassigned storeys show in All levels. No assertion of as-built accuracy.
- PDF: local page viewer, calibrated two-point measurements in feet, observation pins, per-page undo and JSON markup export. Calibration requires a known reference on each page; re-calibration clears that page's prior measurements. Export does not modify the source PDF. Markup is session-local and downloadable, not automatically retained after reload.
- Sensor CSV import with exact header timestamp,temperatureF,humidity; read-only gateway snapshots and age/quality labels; local inspection drafts and JSON export.
## Gateway: test only
```sh
node --test tests/gateway.test.mjs
WISE2_TELEMETRY_SNAPSHOT="$PWD/gateway/fixture.json" PORT=5200 node gateway/server.mjs
```
Then visit http://127.0.0.1:5200. The fixture is explicitly marked **not live**. Run `node tests/next-gate.cjs` with the gateway and built app running. The server binds loopback only; do not expose it publicly. It supports GET/HEAD only and reads a configured local snapshot. Production must be behind an authenticated authorized gateway, with client scopes, TLS, retention and monitoring.
## Authorized BACnet installation (not enabled by default)
A site engineer must install and verify BACnet Stack's `bacrp` at /usr/local/bin/bacrp, explicitly configure device IP, device instance, object type (analog-input or analog-value), object instance, point ID, unit and name, and validate actual units/permissions. Supply WISE2_BACNET_CONFIG (local JSON path), WISE2_TELEMETRY_SNAPSHOT (local snapshot output path), WISE2_BACNET_AUTHORIZED=YES and execute `node gateway/collect.mjs`. Do not configure broadcast targets or unauthorized devices. Example schema: `gateway/config.example.json` uses TEST-NET documentation addresses only. Never execute example against a real network. Collector uses fixed present-value ReadProperty and explicit MAC/IP targeting, no write operation or UI-provided commands. Runtime response format against real devices remains unverified; mocked invocation only. Scheduled collection is intentionally not configured.
## Remaining production gates
No actual BACnet equipment, live sensor stream, multi-client auth/permissions, WebXR headset validation, real building files or actual Ally runtime test. Use only authorized project files. Do not use demonstration geometry or estimated measurements for installation or safety decisions. Browser storage is not a backup. Dependency bundle size still needs profiling on mobile hardware.
Integrator: copy src/building into WiseSpec (existing React/Three versions), add PDF.js and web-ifc dependencies, mount BuildingMVP on a dedicated route. No proprietary source reused here. Review dependency notices and license obligations before redistribution. Three.js and React MIT; PDF.js Apache-2.0; web-ifc MPL-2.0.
