# WISE² Field Operations Command — Quest V2

## Scope and rollout status

Draft source integration only; not a production deployment or verified APK. The native Unity project remains `apps/wise2-xr`. Existing app package and routes stay unchanged. No paid SDK or new device permissions.

## Handoff

- Browser field dashboard: `/fieldtech-command`.
- Quest Browser handoff: `/quest?surface=field-command`.
- Context-only Android route: `wise2://field-command`. The Android intent targets `com.wise2.xrcommandcenter`. No credentials, job IDs, customer details or commands are passed in the URI.
- Native field room: left read-only work order list; center four telemetry fields; right explicit unavailable status for REA/Hermes and Business Radar until those services are wired.
- Right controller secondary button (B on the intended Quest controller) is the intended room switch; physical mapping must be validated.
- The original command world, Sound Labs, Digital Twin and other routes are retained.

## Data and trust

- HVAC: existing `GET /api/v1/hvac/telemetry/:nodeId/latest`, JWT tenant boundary, server freshness plus missing-value handling. No invented delta-T channel, no automatic assessment. Configurable `WISE2_XR_HVAC_NODE_ID`; verify the registered Pocket Node 5 ID before setting it.
- Dispatch: existing `GET /api/revenue-os/service-jobs/today-jobs` with bearer authentication and tenant guard. The client presents at most three job titles/statuses, with no customer records in the room. A failed, unauthorized or malformed response clears the job list and displays unavailable.
- Browser dashboard: its existing generated sample data is clearly DEMO, not live; GPS unavailable is explicit. It does not yet consume the authenticated Quest snapshot.
- Runtime authentication still depends on an existing authorized token provider; Android credential enrollment and real data round-trip need verification. Do not embed tokens in assets or deep links.

## Verification

Run from repo root:
```bash
python3 apps/wise2-xr/scripts/test-field-command-handoff.py
```
Run the phase-1 pure C# test on a machine with PowerShell:
```powershell
powershell -File apps/wise2-xr/scripts/test-field-command-presentation.ps1
```

Before merging or installation:

- [ ] Inspect latest PR CI and verify no unrelated changed files.
- [ ] Compile canonical Unity project (see QUEST_SOURCE_OF_TRUTH.md), Android package unchanged.
- [ ] Verify cold launch and warm launch from `wise2://field-command`, original routes, and controller room switching.
- [ ] Inspect both rooms on a physical Quest, including readable panel text, comfortable head pose, no overlaps, and no unexpected camera-attached obstruction.
- [ ] Verify current, missing, stale and explicit demo telemetry, unauthenticated handling, offline/reconnect and tenant isolation.
- [ ] Verify successful empty dispatch and limited current work orders, failed auth/network and malformed response; no synthetic dispatch jobs.
- [ ] Verify responsive dashboard at handheld, tablet and desktop widths and browser handoff in Quest Browser.
- [ ] Wire and verify authorized REA/Hermes and Business Radar endpoints before enabling their panels, then test hand navigation and optional passthrough.

No production deployment or APK installation from this draft alone.
