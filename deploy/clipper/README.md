# WISE² Clipper (wise2.net/clipper)

Production path routes on the Ubuntu `wise2` host:

| Path | Access | Backend |
|------|--------|---------|
| `/clipper/` | Public landing | `/var/www/wise2-clipper/index.html` |
| `/clipper/studio/` | Basic auth (`clipper` + token) | `127.0.0.1:8899` (`server.py`) |
| `/clipper/upload`, `/clipper/clip` | Basic auth | same studio process |

## Deploy on wise2

```bash
bash scripts/ops/deploy-wise2-clipper.sh
```

Requires hostname `wise2`. Syncs app files, public HTML, user systemd unit, nginx clipper locations, then verifies landing `200` and studio unauth `401` / auth `200`.

Token file: `/home/dwise/wise2-clipper/access-token` (mode `600`). Never commit it.
