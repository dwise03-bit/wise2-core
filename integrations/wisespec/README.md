# WiseSpec 3D on WISE² HVAC

**Upstream:** https://github.com/wisevillain86/wisespec-3d  
**Pinned commit:** `d8e3796b7c0a4e5b1583fe3ee34be954de71a83c` (same pin as draft PR #323).

**Canonical public URL:** https://www.wise2.net/hvac/ (simulation labels required).

## Patch order (do not reorder)

| Step | Artifact | Owner |
|------|----------|--------|
| 1 | `wise2-deployment.patch` + copy `HvacSnapshotPanel.tsx`, `hvacSnapshotAdapter.ts` | Draft PR **#323** (simulation copy, WebXR, snapshot panel) |
| 2 | `wise2-platform-nav.patch` + copy `Wise2HvacPlatformNav.tsx`, `hvacPlatformNavData.ts` | PR **#325** (Vite `base: '/hvac/'`, shared platform menu) |

After step 1, `src/App.tsx` already includes `HvacSnapshotPanel` imports from #323. Step 2 only adds the layout wrapper and platform nav import; patches do not overlap the same lines.

```bash
bash integrations/wisespec/build-wisespec.sh
```

Deploy the `dist/` folder so nginx `root` can serve files at **`/var/www/wise2-static/hvac/`** (see `infrastructure/nginx/wise2.net-hvac-platform.snippet.conf`).

## Environment

| Variable | Purpose |
|----------|---------|
| `VITE_HVAC_FIELD_TECH_LIVE=true` | Enable Field Tech tab link after `/hvac/field-tech` is proxied |

## Tests in this repo

```bash
node --experimental-strip-types --test integrations/wisespec/hvacSnapshotAdapter.test.mjs
```

## Related PR merge order

1. **#325** — unified routes, nginx snippet, website nav, platform nav patch (this folder).
2. **#323** — `wise2-deployment.patch` and snapshot panel (merge or cherry-pick so step 1 files exist on `main`).
3. **#319** / **#322** — Field Tech and Quest gauges after snapshot contract is on `main`.