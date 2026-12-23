# WiseSpec platform navigation shell

Apply after the main `wise2-deployment.patch` from this integration folder.

## Goal

Render the same WISE² HVAC platform links as `@wise2/hvac-platform` on the static WiseSpec app:

- WiseSpec 3D → `/hvac/` (active)
- Field Tech → `/hvac/field-tech` (or degraded label until hosted)
- Platform overview → `/hvac/overview`
- Case study, Command demo, Downloads → same paths as website

## Implementation options

1. **React (recommended)** — Copy `HvacPlatformNav.tsx` from `packages/hvac-platform/src/` into upstream `src/components/Wise2HvacPlatformNav.tsx` and mount it above `SpatialShell` in `App.tsx`. Set `import.meta.env.BASE_URL` to `/hvac/`.
2. **Static inject** — Mount `platform-nav.html` via `index.html` before `#root` for quick verification; replace with React for parity.

Always keep the simulation disclaimer visible. Never present simulated readings as live telemetry.

## Base URL

Production canonical base is **`/hvac/`** (not `/wisespec/`). Set Vite `base: '/hvac/'` in the upstream build used for www deployment.