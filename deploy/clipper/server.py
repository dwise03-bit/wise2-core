#!/usr/bin/env python3
"""WISE² private GPU clipper studio (Basic-auth protected)."""

from __future__ import annotations

import base64
import html
import http.server
import json
import pathlib
import secrets
import subprocess
import threading
import urllib.parse

BASE = pathlib.Path("/home/dwise/wise2-clipper")
KEY = BASE / "access-token"
BIND_HOST = "127.0.0.1"
BIND_PORT = 8899

if not KEY.exists():
    KEY.write_text(secrets.token_urlsafe(32) + "\n")
    KEY.chmod(0o600)

TOKEN = KEY.read_text().strip()
LOCK = threading.Lock()
VIDEO_SUFFIXES = {".mp4", ".mov", ".mkv", ".webm"}


class Handler(http.server.BaseHTTPRequestHandler):
    def authorized(self) -> bool:
        auth = self.headers.get("Authorization", "")
        expected = "Basic " + base64.b64encode(("clipper:" + TOKEN).encode()).decode()
        if secrets.compare_digest(auth, expected):
            return True
        self.send_response(401)
        self.send_header("WWW-Authenticate", 'Basic realm="WISE2 Clipper"')
        self.send_header("Content-Length", "0")
        self.end_headers()
        return False

    def respond(self, body: str, code: int = 200, typ: str = "text/html; charset=utf-8") -> None:
        data = body.encode()
        self.send_response(code)
        self.send_header("Content-Type", typ)
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def respond_head(self, code: int = 200, typ: str = "text/html; charset=utf-8", length: int = 0) -> None:
        self.send_response(code)
        self.send_header("Content-Type", typ)
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Content-Length", str(length))
        self.end_headers()

    def do_HEAD(self) -> None:
        if not self.authorized():
            return
        if self.path == "/health":
            body = json.dumps({"status": "online", "engine": "ffmpeg", "gpu": "nvenc-available"})
            self.respond_head(200, "application/json", len(body.encode()))
            return
        self.respond_head(200)

    def do_GET(self) -> None:
        if not self.authorized():
            return
        if self.path == "/health":
            self.respond(
                json.dumps({"status": "online", "engine": "ffmpeg", "gpu": "nvenc-available"}),
                typ="application/json",
            )
            return

        files = sorted(
            (
                x.name
                for x in (BASE / "input").iterdir()
                if x.is_file() and x.suffix.lower() in VIDEO_SUFFIXES
            ),
            reverse=True,
        )
        outputs = sorted((x.name for x in (BASE / "output").glob("*.mp4")), reverse=True)[:20]
        opts = "".join(
            f'<option value="{html.escape(name, quote=True)}">{html.escape(name)}</option>'
            for name in files
        )
        rows = "".join(f"<li>{html.escape(name)}</li>" for name in outputs)
        self.respond(
            f"""<!doctype html><html><meta name="viewport" content="width=device-width,initial-scale=1">
<title>WISE² Clipper Engine</title>
<style>
body{{font:16px system-ui;background:#06111f;color:#d9f4ff;max-width:900px;margin:35px auto;padding:20px}}
section{{background:#10263b;padding:24px;margin:18px 0;border:1px solid #2c81aa;border-radius:12px}}
h1{{color:#74d6ff}}input,select,button{{padding:12px;margin:6px;background:#0b1c2b;color:white;border:1px solid #46a6d4}}
button{{cursor:pointer;background:#125b85}}li{{overflow-wrap:anywhere}}a{{color:#8bdfff}}
</style>
<h1>WISE² CLIPPER ENGINE</h1>
<p>Private server-side media production · NVENC GPU with CPU fallback</p>
<section>
<h2>Upload footage</h2>
<p>Use a direct file upload from your computer (maximum 500 MB).</p>
<input type="file" id="media" accept="video/*">
<button type="button" onclick="upload()">Upload</button>
<p id="msg"></p>
</section>
<section>
<h2>Create clip</h2>
<form action="/clipper/clip" method="post">
<label>Source <select name="file">{opts}</select></label>
<label>Start (seconds) <input type="number" name="start" value="0" min="0" step=".1" required></label>
<label>Duration (seconds) <input type="number" name="duration" value="10" min=".1" max="600" step=".1" required></label>
<button>Render clip</button>
</form>
</section>
<section>
<h2>Recent outputs</h2>
<ul>{rows}</ul>
<p>Outputs remain on the server under <code>/home/dwise/wise2-clipper/output/</code>.</p>
<p><a href="/clipper/">Public landing</a> · <a href="/clipper/studio/">Studio home</a></p>
</section>
<script>
async function upload(){{
  const f=document.getElementById('media').files[0];
  if(!f) return;
  const m=document.getElementById('msg');
  m.textContent='Uploading…';
  try {{
    const r=await fetch('/clipper/upload?name='+encodeURIComponent(f.name),{{
      method:'POST',
      headers:{{'Content-Type':'application/octet-stream'}},
      body:f
    }});
    m.textContent=await r.text();
    if(r.ok) location.reload();
  }} catch(e) {{
    m.textContent=String(e);
  }}
}}
</script>
</html>"""
        )

    def do_POST(self) -> None:
        if not self.authorized():
            return
        if self.path.startswith("/upload?"):
            name = urllib.parse.parse_qs(urllib.parse.urlsplit(self.path).query).get("name", [""])[0]
            if (
                not name
                or pathlib.Path(name).name != name
                or pathlib.Path(name).suffix.lower() not in VIDEO_SUFFIXES
            ):
                return self.respond("Invalid filename", 400, "text/plain")
            try:
                size = int(self.headers.get("Content-Length", "0"))
            except ValueError:
                size = 0
            if not 0 < size <= 500 * 1024 * 1024:
                return self.respond("Invalid file size", 413, "text/plain")
            dest = BASE / "input" / name
            if dest.exists():
                return self.respond("Filename exists; rename your file", 409, "text/plain")
            temp = dest.with_suffix(dest.suffix + ".uploading")
            try:
                with temp.open("xb") as handle:
                    remaining = size
                    while remaining:
                        data = self.rfile.read(min(1024 * 1024, remaining))
                        if not data:
                            raise ConnectionError("Incomplete upload")
                        handle.write(data)
                        remaining -= len(data)
                temp.rename(dest)
                self.respond("Uploaded", 200, "text/plain")
            except Exception:
                temp.unlink(missing_ok=True)
                self.respond("Upload failed", 500, "text/plain")
            return

        if self.path != "/clip":
            return self.respond("Not found", 404, "text/plain")

        try:
            size = int(self.headers.get("Content-Length", "0"))
            if not 0 < size < 4096:
                raise ValueError()
            parsed = urllib.parse.parse_qs(self.rfile.read(size).decode())
            name = parsed["file"][0]
            start = float(parsed["start"][0])
            duration = float(parsed["duration"][0])
            if (
                pathlib.Path(name).name != name
                or not (BASE / "input" / name).is_file()
                or not (0 <= start <= 86400 and 0 < duration <= 600)
            ):
                raise ValueError()
        except (ValueError, KeyError):
            return self.respond("Invalid request", 400, "text/plain")

        if not LOCK.acquire(blocking=False):
            return self.respond("Renderer busy", 409, "text/plain")
        try:
            proc = subprocess.run(
                [str(BASE / "clip.sh"), name, str(start), str(duration)],
                capture_output=True,
                text=True,
                timeout=900,
                check=False,
            )
            ok = proc.returncode == 0
            body = (
                "<h1>"
                + ("Render complete" if ok else "Render failed")
                + "</h1><pre>"
                + html.escape((proc.stdout + proc.stderr)[-2000:])
                + '</pre><a href="/clipper/studio/">Return</a>'
            )
            self.respond(body, 200 if ok else 500)
        except subprocess.TimeoutExpired:
            self.respond("Render timed out", 504, "text/plain")
        finally:
            LOCK.release()

    def log_message(self, fmt: str, *args) -> None:
        super().log_message(fmt, *args)


if __name__ == "__main__":
    for folder in ("input", "output", "inbox", "clips", "archive", "logs", "review", "public"):
        (BASE / folder).mkdir(parents=True, exist_ok=True)
    http.server.ThreadingHTTPServer((BIND_HOST, BIND_PORT), Handler).serve_forever()
