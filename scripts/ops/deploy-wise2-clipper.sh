#!/usr/bin/env bash
# Deploy public + private clipper stack on the wise2 production host.
set -euo pipefail

test "$(hostname -s)" = wise2 || {
  echo "Run this on the wise2 server." >&2
  exit 1
}

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
SRC="$REPO_ROOT/deploy/clipper"
NGINX_SNIPPET="$REPO_ROOT/deploy/nginx/wise2-clipper-path.snippet.conf"
APP_DIR=/home/dwise/wise2-clipper
WEB_DIR=/var/www/wise2-clipper
NGINX_ENABLED=/etc/nginx/sites-enabled/wise2-trading-proxy
NGINX_AVAILABLE=/etc/nginx/sites-available/wise2-trading-proxy
UNIT_DIR=/home/dwise/.config/systemd/user

test -d "$SRC" || {
  echo "Missing deploy package at $SRC" >&2
  exit 1
}
test -f "$NGINX_SNIPPET" || {
  echo "Missing nginx snippet at $NGINX_SNIPPET" >&2
  exit 1
}

echo "Deploying WISE² clipper from $SRC"

mkdir -p "$APP_DIR"/{input,output,inbox,clips,archive,logs,review,public,cache}
install -m 755 "$SRC/clip.sh" "$APP_DIR/clip.sh"
install -m 644 "$SRC/server.py" "$APP_DIR/server.py"
install -m 644 "$SRC/public/index.html" "$APP_DIR/public/index.html"

# Landing-page imagery: stored base64 in git (deploy/clipper/public/assets/*.b64),
# decoded here and served publicly by server.py at /clipper/assets/<name>.
ASSET_SRC="$SRC/public/assets"
ASSET_DIR="$APP_DIR/public/assets"
mkdir -p "$ASSET_DIR"
shopt -s nullglob
for encoded in "$ASSET_SRC"/*.b64; do
  name="$(basename "$encoded" .b64)"
  if [[ ! "$name" =~ ^[a-z0-9][a-z0-9-]*\.(webp|jpg|png|svg)$ ]]; then
    echo "Skipping unexpected asset name: $name" >&2
    continue
  fi
  base64 -d "$encoded" >"$ASSET_DIR/$name.tmp"
  chmod 644 "$ASSET_DIR/$name.tmp"
  mv -f "$ASSET_DIR/$name.tmp" "$ASSET_DIR/$name"
done
shopt -u nullglob
mkdir -p "$UNIT_DIR"
install -m 644 "$SRC/wise2-clipper.service" "$UNIT_DIR/wise2-clipper.service"

# Public landing page (nginx serves /var/www/wise2-clipper/index.html)
if command -v sudo >/dev/null 2>&1; then
  sudo mkdir -p "$WEB_DIR"
  sudo install -m 644 "$SRC/public/index.html" "$WEB_DIR/index.html"
else
  mkdir -p "$WEB_DIR"
  install -m 644 "$SRC/public/index.html" "$WEB_DIR/index.html"
fi

# Keep access token if present; otherwise server.py creates one on start.
if [ ! -f "$APP_DIR/access-token" ]; then
  umask 077
  openssl rand -base64 32 >"$APP_DIR/access-token"
  chmod 600 "$APP_DIR/access-token"
fi

# Move stale nginx backup vhosts out of sites-enabled so they cannot steal :18081.
if [ -d /etc/nginx/sites-enabled ]; then
  sudo mkdir -p /etc/nginx/sites-disabled
  shopt -s nullglob
  for stale in /etc/nginx/sites-enabled/wise2-trading-proxy.*; do
    echo "Disabling stale nginx vhost: $stale"
    sudo mv "$stale" /etc/nginx/sites-disabled/
  done
  shopt -u nullglob
fi

# Replace the clipper location block in the live trading-proxy config.
TMP_CONF="$(python3 - "$NGINX_ENABLED" "$NGINX_SNIPPET" <<'PY'
import pathlib
import re
import sys
import tempfile

nginx_path = pathlib.Path(sys.argv[1])
snippet = pathlib.Path(sys.argv[2]).read_text()
locations = "\n".join(
    line for line in snippet.splitlines() if line.strip() and not line.lstrip().startswith("#")
)
text = nginx_path.read_text()
pattern = re.compile(
    r"\n\s*location = /CLIPPER \{.*?\n\s*location \^~ /clipper/ \{.*?\n\s*\}",
    re.S,
)
replacement = "\n" + locations
if not pattern.search(text):
    raise SystemExit("Could not locate existing /clipper nginx block to replace")
updated = pattern.sub(replacement, text, count=1)
# Keep `return 301 /path/;` from emitting http://www.wise2.net:18081/... on this
# Cloudflare origin (HTTP listener on 18081, Host without a port).
listen = "listen 127.0.0.1:18081;"
if listen not in updated:
    raise SystemExit("Could not find listen 127.0.0.1:18081; to attach redirect flags")
updated = re.sub(r"\n\s*absolute_redirect off;", "", updated)
updated = re.sub(r"\n\s*port_in_redirect off;", "", updated)
updated = updated.replace(
    listen,
    listen + "\n absolute_redirect off;\n port_in_redirect off;",
    1,
)
_fd, name = tempfile.mkstemp(prefix="wise2-clipper-nginx-", suffix=".conf")
pathlib.Path(name).write_text(updated)
print(name)
PY
)"

# Never leave backups inside sites-enabled — nginx loads every file there.
sudo mkdir -p /etc/nginx/sites-disabled
sudo cp "$NGINX_ENABLED" "/etc/nginx/sites-disabled/wise2-trading-proxy.bak-clipper-$(date +%Y%m%d%H%M%S)"
sudo install -m 644 "$TMP_CONF" "$NGINX_AVAILABLE"
rm -f "$TMP_CONF"
sudo ln -sfn "$NGINX_AVAILABLE" "$NGINX_ENABLED"

sudo nginx -t
sudo systemctl reload nginx

systemctl --user daemon-reload
systemctl --user enable --now wise2-clipper.service
systemctl --user restart wise2-clipper.service

# Give the studio a moment to bind. /health requires auth, so 401 means ready.
for _ in $(seq 1 40); do
  code="$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:8899/health || true)"
  case "$code" in
    401|200) break ;;
  esac
  sleep 0.25
done

echo "Verifying clipper endpoints"
landing_code="$(curl -sS -o /dev/null -w '%{http_code}' -H 'Host: www.wise2.net' http://127.0.0.1:18081/clipper/)"
redirect_loc="$(curl -sSI -H 'Host: www.wise2.net' http://127.0.0.1:18081/clipper | awk 'tolower($1)=="location:"{print $2}' | tr -d '\r')"
bare_studio_code="$(curl -sS -o /dev/null -w '%{http_code}' -H 'Host: www.wise2.net' http://127.0.0.1:18081/clipper/studio)"
bare_studio_loc="$(curl -sSI -H 'Host: www.wise2.net' http://127.0.0.1:18081/clipper/studio | awk 'tolower($1)=="location:"{print $2}' | tr -d '\r')"
studio_head="$(curl -sSI -H 'Host: www.wise2.net' http://127.0.0.1:18081/clipper/studio/ | awk 'NR==1{print $2}' | tr -d '\r')"
studio_get="$(curl -sS -o /dev/null -w '%{http_code}' -H 'Host: www.wise2.net' http://127.0.0.1:18081/clipper/studio/)"

asset_code="$(curl -sS -o /dev/null -w '%{http_code}' -H 'Host: www.wise2.net' http://127.0.0.1:18081/clipper/assets/hero.webp)"
status_code="$(curl -sS -o /dev/null -w '%{http_code}' -H 'Host: www.wise2.net' http://127.0.0.1:18081/clipper/status)"

test "$landing_code" = 200
test "$asset_code" = 200
test "$status_code" = 200
test "$redirect_loc" = "https://www.wise2.net/clipper/"
test "$bare_studio_code" = 308
test "$bare_studio_loc" = "https://www.wise2.net/clipper/studio/"
test "$studio_head" = 401
test "$studio_get" = 401

# Slash redirects on this vhost must not leak the origin port.
radio_loc="$(curl -sSI -H 'Host: www.wise2.net' http://127.0.0.1:18081/radio | awk 'tolower($1)=="location:"{print $2}' | tr -d '\r')"
visions_loc="$(curl -sSI -H 'Host: www.wise2.net' http://127.0.0.1:18081/wisevisions | awk 'tolower($1)=="location:"{print $2}' | tr -d '\r')"
case "$radio_loc" in /radio/|https://www.wise2.net/radio/) ;; *) echo "Bad /radio Location: $radio_loc" >&2; exit 1 ;; esac
case "$visions_loc" in /wisevisions/|https://www.wise2.net/wisevisions/) ;; *) echo "Bad /wisevisions Location: $visions_loc" >&2; exit 1 ;; esac
case "$radio_loc$visions_loc" in
  *:18081*) echo "Redirect still leaks :18081: radio=$radio_loc wisevisions=$visions_loc" >&2; exit 1 ;;
esac

TOKEN="$(cat "$APP_DIR/access-token")"
AUTH="$(printf 'clipper:%s' "$TOKEN" | base64 -w0)"
auth_get="$(curl -sS -o /dev/null -w '%{http_code}' -H "Authorization: Basic $AUTH" -H 'Host: www.wise2.net' http://127.0.0.1:18081/clipper/studio/)"
auth_head="$(curl -sSI -H "Authorization: Basic $AUTH" -H 'Host: www.wise2.net' http://127.0.0.1:18081/clipper/studio/ | awk 'NR==1{print $2}' | tr -d '\r')"
auth_health="$(curl -sS -H "Authorization: Basic $AUTH" http://127.0.0.1:8899/health)"

test "$auth_get" = 200
test "$auth_head" = 200
printf '%s\n' "$auth_health" | grep -q '"status": "online"'

echo "Clipper deploy verified:"
echo "  landing=$landing_code redirect=$redirect_loc asset=$asset_code status=$status_code"
echo "  radio=$radio_loc wisevisions=$visions_loc"
echo "  studio_unauth GET/HEAD=$studio_get/$studio_head"
echo "  studio_auth GET/HEAD=$auth_get/$auth_head"
echo "  health=$auth_health"
