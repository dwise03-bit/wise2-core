#!/usr/bin/env bash
# Local smoke test for wise2.net-hvac-platform.snippet.conf (no TLS).
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
STATIC_ROOT="${STATIC_ROOT:-/tmp/wise2-nginx-static}"
WISESPEC_DIST="${WISESPEC_DIST:-$REPO_ROOT/.cache/wisespec-3d/dist}"
WEB_PORT="${WEB_PORT:-3001}"
DEMO_PORT="${DEMO_PORT:-3024}"
NGINX_PORT="${NGINX_PORT:-8765}"

if [[ ! -f "$WISESPEC_DIST/index.html" ]]; then
  echo "Missing $WISESPEC_DIST — run integrations/wisespec/build-wisespec.sh first" >&2
  exit 1
fi

mkdir -p "$STATIC_ROOT/hvac"
rm -rf "$STATIC_ROOT/hvac"/*
cp -a "$WISESPEC_DIST/." "$STATIC_ROOT/hvac/"

CONF_DIR="/tmp/wise2-nginx-test-$$"
mkdir -p "$CONF_DIR" "$CONF_DIR/body" "$CONF_DIR/proxy" "$CONF_DIR/fastcgi" "$CONF_DIR/uwsgi" "$CONF_DIR/scgi"
cat >"$CONF_DIR/nginx.conf" <<EOF
worker_processes 1;
events { worker_connections 64; }
http {
  include /etc/nginx/mime.types;
  default_type application/octet-stream;
  client_body_temp_path $CONF_DIR/body;
  proxy_temp_path $CONF_DIR/proxy;
  fastcgi_temp_path $CONF_DIR/fastcgi;
  uwsgi_temp_path $CONF_DIR/uwsgi;
  scgi_temp_path $CONF_DIR/scgi;
  access_log $CONF_DIR/access.log;
  error_log $CONF_DIR/error.log;
  server {
    listen $NGINX_PORT;
    server_name localhost;
    $(sed "s|/var/www/wise2-static|$STATIC_ROOT|g" "$REPO_ROOT/infrastructure/nginx/wise2.net-hvac-platform.snippet.conf")
    location / {
      proxy_pass http://127.0.0.1:$WEB_PORT;
    }
  }
}
EOF

NGINX_GLOBAL="pid $CONF_DIR/nginx.pid;"
nginx -t -c "$CONF_DIR/nginx.conf" -g "$NGINX_GLOBAL"
nginx -c "$CONF_DIR/nginx.conf" -g "$NGINX_GLOBAL"

cleanup() {
  nginx -s stop -c "$CONF_DIR/nginx.conf" -g "$NGINX_GLOBAL" 2>/dev/null || true
  rm -rf "$CONF_DIR"
}
if [[ "${KEEP_NGINX:-}" != "1" ]]; then
  trap cleanup EXIT
fi

check() {
  local label="$1" url="$2" expect="${3:-200}"
  code=$(curl -sS -o /dev/null -w '%{http_code}' "$url")
  if [[ "$code" != "$expect" ]]; then
    echo "FAIL $label ($code != $expect) $url" >&2
    exit 1
  fi
  echo "OK $label $code $url"
}

check "wisespec index" "http://127.0.0.1:$NGINX_PORT/hvac/" 200
check "wisespec asset" "http://127.0.0.1:$NGINX_PORT/hvac/assets/$(basename "$(ls "$STATIC_ROOT/hvac/assets"/index-*.js | head -1)")" 200
check "legacy wisespec" "http://127.0.0.1:$NGINX_PORT/hvac/wisespec/" 301
check "overview" "http://127.0.0.1:$NGINX_PORT/hvac/overview" 200
check_follow() {
  local label="$1" url="$2"
  code=$(curl -sS -o /dev/null -w '%{http_code}' -L "$url")
  if [[ "$code" != "200" ]]; then
    echo "FAIL $label ($code) $url" >&2
    exit 1
  fi
  echo "OK $label $code $url"
}

check_follow "field-tech" "http://127.0.0.1:$NGINX_PORT/hvac/field-tech"
code=$(curl -sS -o /dev/null -w '%{http_code}' "http://127.0.0.1:$NGINX_PORT/wise-hvac-demo/")
[[ "$code" == "307" || "$code" == "308" ]] || { echo "FAIL wise-hvac-demo proxy ($code)" >&2; exit 1; }
echo "OK wise-hvac-demo proxy $code"
check "wisespec spa fallback" "http://127.0.0.1:$NGINX_PORT/hvac/equipment/demo" 200
body=$(curl -sS "http://127.0.0.1:$NGINX_PORT/hvac/equipment/demo")
echo "$body" | grep -q '/hvac/assets/' || { echo "FAIL spa fallback not WiseSpec index" >&2; exit 1; }
echo "OK wisespec spa fallback body references /hvac/assets"

echo "All nginx smoke checks passed on port $NGINX_PORT"