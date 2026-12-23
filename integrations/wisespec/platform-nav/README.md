# WiseSpec platform navigation

The live integration is in the parent folder:

- `../Wise2HvacPlatformNav.tsx` — React chrome (apply via `wise2-platform-nav.patch` after `wise2-deployment.patch`)
- `../build-wisespec.sh` — reproducible build at upstream pin `d8e3796`

Website and Field Tech use the same layout via `@wise2/hvac-platform` (`HvacPlatformNavPresentation`).

Do not inject `platform-nav.html` in production; it was a one-off reference only.