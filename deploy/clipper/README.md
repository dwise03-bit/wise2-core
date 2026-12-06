# WISE² Clipper (wise2.net/clipper)

Production path routes on the Ubuntu `wise2` host:

| Path | Access | Backend |
|------|--------|---------|
| `/clipper/` | Public landing | `/var/www/wise2-clipper/index.html` |
| `/clipper/studio/` | Basic auth (`clipper` + token) | `127.0.0.1:8899` (`server.py`) |
| `/clipper/upload`, `/clipper/clip` | Basic auth | same studio process |
| `/clipper/studio/{thumb,strip,wave,media}` | Basic auth | ffmpeg/ffprobe previews (cached in `cache/`), range-served source/output video |
| `/clipper/assets/<name>`, `/clipper/status` | Public | landing imagery from `public/assets/`, engine/NVENC status JSON |

## Deploy on wise2

```bash
bash scripts/ops/deploy-wise2-clipper.sh
```

Requires hostname `wise2`. Syncs app files, public HTML, user systemd unit, nginx clipper locations, then verifies landing `200` and studio unauth `401` / auth `200`.

Token file: `/home/dwise/wise2-clipper/access-token` (mode `600`). Never commit it.

## Landing imagery

`public/assets/*.b64` are base64-encoded WebP stills pulled from WISE² brand footage
(`wise2-station-hero.mp4`, `wise2-official-intro.mp4`, both already published on wise2.net).
The deploy script decodes them into `/home/dwise/wise2-clipper/public/assets/`; `server.py`
serves them without auth at `/clipper/assets/<name>`. To refresh one:
`base64 -w 76 hero.webp > deploy/clipper/public/assets/hero.webp.b64`.

## Local test

```bash
WISE2_CLIPPER_BASE=/tmp/clipper-test WISE2_CLIPPER_PORT=18899 python3 deploy/clipper/server.py
```

## Origin redirects

The live `wise2-trading-proxy` vhost (not checked in as a whole file) listens on
`127.0.0.1:18081`. `deploy-wise2-clipper.sh` injects `absolute_redirect off;` and
`port_in_redirect off;` after that listen line so relative `return 301 /path/;`
rules do not advertise `http://www.wise2.net:18081`.
