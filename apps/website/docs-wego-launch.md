# WISE² Management site: launch notes ("We go live.")

## What this branch changes
- New homepage at `/` (route group `app/(wego)`). It replaces the old `CinematicHomepageExperience` home, which is kept in `components/` and is no longer routed.
- New pages: `/management` (8 service lines), `/records` (Wise Two Records, WISE² Studio concept preview, Studio access waitlist, music commissions), `/join` (The Hive: apply to the roster), `/talent` (two-level roster), `/podcasts` (The Station: live hub, shows, episode archive), `/podcasts/[show]` (show template; `/podcasts/preview` is noindex), `/partner` (sponsorships and Start a campaign), `/bookings`.
- `POST /api/inquiries`: a self-hosted lead inbox. It appends JSON lines to `$WISE2_INBOX_DIR` (default `apps/website/data/inbox/`, which is gitignored). It works without JavaScript. If it fails, the visitor is offered a prefilled `mailto:hello@wise2.net`.
- `GET /stills/wise2-studio-floor.webp`: the hero poster, served from a base64 text module with immutable caching.
- `.github/workflows/deploy-wise2-net.yml`: the verify step now checks for "We go live." instead of the old cinematic intro markers.

## Honest-content rule
`lib/wego/content.ts` holds `SCHEDULE`, `SHOWS`, `RELEASES` and `ROSTER`. They are all empty, so the site shows "Coming soon", "Catalog opening", "Roster opening" and "Signing now". Add real entries only.

## Going live with a stream / podcast (all self-hosted, open source)
- Live: run Owncast (MIT) and stream from OBS. Set `NEXT_PUBLIC_WISE2_LIVE_EMBED_URL=https://<owncast-host>/embed/video` and `NEXT_PUBLIC_WISE2_LIVE_STATUS_URL=https://<owncast-host>/api/status`, then rebuild. The player shows LIVE when Owncast reports `online: true`. CORS on the status endpoint must allow wise2.net, or proxy it.
- Podcasts: run Castopod (AGPL-3.0) as a separate, unmodified service and set `WISE2_PODCAST_RSS_URL=<feed url>`. The archive revalidates every 15 minutes.

## Deploy (needs Daniel's approval)
1. Review and merge the PR into `main`.
2. Actions → "Deploy to wise2.net" → Run workflow (self-hosted runner `wise2-core-primary` on host `wise2`). It fast-forwards `/home/dwise/deploy/wise2-core` to `origin/main`, runs `pnpm --filter @wise2/website build`, and restarts `wise2-website.service`.
3. Make sure `data/inbox` is writable by the service user, or set `WISE2_INBOX_DIR` in the systemd unit environment.
4. Read leads on the server with `tail -n 50 apps/website/data/inbox/inquiries-*.jsonl`.

Caution: `main` also contains other website commits that aren't deployed yet. The live site currently serves an older build (the ExperienceGate home, plus `/station` from `fix/station-audit-issues`), and `/_next/static/css/36c88b7c67231b4d.css` returns 404, which is why the live homepage renders unstyled.

## Rollback
- Revert the merge commit on `main` and re-run the workflow, or on the host run `git reset --hard <previous deployed sha>`, rebuild, and restart.
- A snapshot of the pre-launch live HTML and assets was taken on the working box: `/workspace/wise2-redesign/backup-live/`.
