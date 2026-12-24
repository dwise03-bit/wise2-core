# WISE² HVAC platform (unified URLs)

One public HVAC platform on **www.wise2.net**. WiseSpec 3D is the front door; website pages, Field Tech, and satellite demos share one navigation chrome.

## Canonical URL map

| Surface | Canonical URL | Served by |
|--------|----------------|-----------|
| WiseSpec 3D (simulation) | `/hvac/` | Static `dist` (see `integrations/wisespec/`) |
| Platform overview | `/hvac/overview` | `apps/website` |
| Field Tech web | `/hvac/field-tech` | `apps/wise-hvac-demo` (proxied) |
| Case study | `/case-studies/hvac` | `apps/website` |
| Command mockup (simulated KPIs) | `/fieldtech-command` | `apps/website` |
| Android downloads | `/fieldtech` | `apps/website` |

## Redirects (legacy, must keep working)

| Legacy URL | Redirect |
|------------|----------|
| `/hvac/wisespec/` | `/hvac/` |
| `/wisespec/`, `/wisespec-stage/` | `/hvac/` (stage may use 302 until cutover) |
| `/wise-hvac-demo/field-tech` | `/hvac/field-tech` |

Next.js mirrors these in `apps/website/next.config.js` via `@wise2/hvac-platform`. Production should apply `infrastructure/nginx/wise2.net-hvac-platform.snippet.conf` **before** the catch-all website proxy.

## Environment flags

| Variable | Where | Purpose |
|----------|--------|---------|
| `NEXT_PUBLIC_HVAC_FIELD_TECH_LIVE=true` | website | Enables Field Tech nav link (after nginx proxies `/hvac/field-tech`) |
| `NEXT_PUBLIC_BASE_PATH=/wise-hvac-demo` | wise-hvac-demo | Auto-enables Field Tech in nav when running the demo app |

## Go-live checklist (server; not automated from this repo)

1. Build WiseSpec via `bash integrations/wisespec/build-wisespec.sh`; deploy `dist` under `/var/www/wise2-static/hvac/` (see nginx snippet `root` + `/hvac/` prefix).
2. Merge nginx snippet into the active `wise2.net` vhost; `nginx -t` and reload.
3. Ensure `wise-hvac-demo` listens on `127.0.0.1:3024`.
4. Set `NEXT_PUBLIC_HVAC_FIELD_TECH_LIVE=true` on the website service and redeploy website.
5. Verify: `/hvac/` loads WiseSpec; `/hvac/overview` loads marketing page; `/hvac/field-tech` loads Field Tech; legacy `/hvac/wisespec/` 301 to `/hvac/`.
6. **hvac.wise2.net**: restore Cloudflare tunnel only if you still need a dedicated hostname; canonical entry remains **www.wise2.net/hvac/**. Do not link the subdomain until health is green.

## WiseSpec navigation

Website, Field Tech, and sign-in use `@wise2/hvac-platform` (`HvacPlatformNavPresentation`). WiseSpec embeds the same chrome via `wise2-platform-nav.patch` after `wise2-deployment.patch` (draft PR #323). See `integrations/wisespec/README.md` for patch order. Do not fork upstream.

## Optional follow-up: equipment context handoff

Deep link convention (not implemented yet): `https://www.wise2.net/hvac/field-tech?equipment=<assetId>` opened from WiseSpec inspection UI. Requires mapping asset IDs in both apps and guarding simulated vs live telemetry labels.

## Related PR merge order (recommendation)

1. **This PR** — routes, nav, nginx doc, website overview move, demos links.
2. **#323** — WiseSpec upstream patch, snapshot panel, staging labels.
3. **#319** — Field Tech local AI / controller (rebase onto main after #323 if WiseSpec touches shared env).
4. **#322** — Quest gauges (depends on telemetry snapshot contract from #323).