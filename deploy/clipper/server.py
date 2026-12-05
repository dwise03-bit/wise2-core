#!/usr/bin/env python3
"""WISE² private GPU clipper studio (Basic-auth protected)."""

from __future__ import annotations

import base64
import html
import http.server
import json
import os
import pathlib
import secrets
import subprocess
import threading
import urllib.parse

BASE = pathlib.Path(os.environ.get("WISE2_CLIPPER_BASE", "/home/dwise/wise2-clipper"))
KEY = BASE / "access-token"
BIND_HOST = "127.0.0.1"
BIND_PORT = int(os.environ.get("WISE2_CLIPPER_PORT", "8899"))
MAX_UPLOAD_MB = 500

if not KEY.exists():
    KEY.write_text(secrets.token_urlsafe(32) + "\n")
    KEY.chmod(0o600)

TOKEN = KEY.read_text().strip()
LOCK = threading.Lock()
VIDEO_SUFFIXES = {".mp4", ".mov", ".mkv", ".webm"}


FAVICON = (
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E"
    "%3Crect width='64' height='64' rx='14' fill='%23061a2b'/%3E"
    "%3Ctext x='32' y='44' font-family='Arial' font-weight='700' font-size='34' "
    "text-anchor='middle' fill='%235bd3ff'%3EW%C2%B2%3C/text%3E%3C/svg%3E"
)

STUDIO_CSS = """
:root{color-scheme:dark}
*{box-sizing:border-box}
body{margin:0;min-height:100vh;font:16px/1.5 system-ui,Arial,sans-serif;color:#d9f4ff;
background:radial-gradient(ellipse at 50% 0%,#113a58,#050b16 65%) fixed}
.wrap{max-width:900px;margin:0 auto;padding:24px 16px 48px}
header{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:8px 16px;
border-bottom:1px solid #204c68;padding-bottom:12px;margin-bottom:8px}
h1{color:#74d6ff;font-size:clamp(24px,5vw,34px);margin:16px 0 4px;letter-spacing:-.5px}
h2{margin:0 0 8px;font-size:20px}
.sub{margin:0 0 16px;color:#a9c8d9}
section{background:#10263b;padding:20px;margin:16px 0;border:1px solid #2c81aa;border-radius:12px}
label{display:block;margin:12px 0 4px;color:#a9c8d9;font-size:14px}
input,select,button{font:inherit;padding:12px;background:#0b1c2b;color:#fff;border:1px solid #46a6d4;
border-radius:8px;max-width:100%}
input[type=number],select{width:100%}
input[type=file]{width:100%}
button,.btn{cursor:pointer;background:#125b85;margin-top:14px;font-weight:600;min-height:44px;
display:inline-block;text-decoration:none;color:#fff;border-radius:8px;padding:12px 18px;border:1px solid #46a6d4}
button:hover,.btn:hover{background:#1a739f}
button:disabled{opacity:.55;cursor:not-allowed}
:focus-visible{outline:2px solid #8bdfff;outline-offset:2px}
a{color:#8bdfff}
li{overflow-wrap:anywhere;margin:2px 0}
code,pre{font-family:ui-monospace,Consolas,monospace;font-size:13px}
pre{background:#0b1c2b;border:1px solid #204c68;border-radius:8px;padding:12px;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere}
progress{width:100%;height:10px;margin-top:12px;accent-color:#2fbbfa}
.status{min-height:1.5em;margin:10px 0 0;color:#a9c8d9;overflow-wrap:anywhere}
.status.err{color:#ff9d9d}.status.ok{color:#8bffb5}
.muted{color:#7094a9;font-size:13px}
.row{display:grid;grid-template-columns:1fr 1fr;gap:12px}
@media(max-width:560px){.row{grid-template-columns:1fr}section{padding:16px}}
"""


def page(title: str, body: str, script: str = "") -> str:
    """Shared dark-theme shell for every studio response (WISE² branding)."""
    return (
        '<!doctype html><html lang="en"><head><meta charset="utf-8">'
        '<meta name="viewport" content="width=device-width,initial-scale=1">'
        '<meta name="color-scheme" content="dark"><meta name="theme-color" content="#050b16">'
        f'<title>{html.escape(title)}</title>'
        f'<link rel="icon" href="{FAVICON}">'
        f"<style>{STUDIO_CSS}</style></head><body><div class=\"wrap\">"
        '<header><strong>WISE&sup2; <span style="color:#6bdcff">CLIPPER</span></strong>'
        '<nav><a href="/clipper/">Public landing</a> &middot; <a href="/clipper/studio/">Studio</a></nav></header>'
        f"{body}</div>{('<script>' + script + '</script>') if script else ''}</body></html>"
    )


STUDIO_SCRIPT = """
const MAX_BYTES = __MAX__ * 1024 * 1024;
const EXT = /\\.(mp4|mov|mkv|webm)$/i;
const msg = document.getElementById('msg');
const bar = document.getElementById('bar');
const btn = document.getElementById('uploadBtn');
function say(text, cls){ msg.textContent = text; msg.className = 'status' + (cls ? ' ' + cls : ''); }
btn.addEventListener('click', () => {
  const f = document.getElementById('media').files[0];
  if (!f) { say('Choose a video file first.', 'err'); return; }
  if (!EXT.test(f.name)) { say('Only .mp4, .mov, .mkv or .webm files are accepted.', 'err'); return; }
  if (f.size > MAX_BYTES) { say('File is larger than ' + (MAX_BYTES / 1048576) + ' MB.', 'err'); return; }
  const xhr = new XMLHttpRequest();
  xhr.open('POST', '/clipper/upload?name=' + encodeURIComponent(f.name));
  xhr.setRequestHeader('Content-Type', 'application/octet-stream');
  xhr.upload.onprogress = (e) => {
    if (e.lengthComputable) { bar.hidden = false; bar.value = e.loaded / e.total; say('Uploading… ' + Math.round(100 * e.loaded / e.total) + '%'); }
  };
  xhr.onload = () => {
    btn.disabled = false;
    if (xhr.status >= 200 && xhr.status < 300) { say('Uploaded. Refreshing…', 'ok'); location.reload(); }
    else if (xhr.status === 413) { say('Upload rejected: file too large for the server or the Cloudflare tunnel.', 'err'); bar.hidden = true; }
    else { say((xhr.responseText || 'Upload failed') + ' (HTTP ' + xhr.status + ')', 'err'); bar.hidden = true; }
  };
  xhr.onerror = () => { btn.disabled = false; bar.hidden = true; say('Network error during upload.', 'err'); };
  btn.disabled = true; bar.value = 0; bar.hidden = false; say('Uploading… 0%');
  xhr.send(f);
});
const form = document.getElementById('clipForm');
if (form) form.addEventListener('submit', () => {
  const b = document.getElementById('renderBtn');
  b.disabled = true; b.textContent = 'Rendering… keep this tab open';
});
""".replace("__MAX__", str(MAX_UPLOAD_MB))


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

    def route(self) -> str:
        """Return 'health', 'studio', 'redirect' or 'missing' for the request path."""
        path = urllib.parse.urlsplit(self.path).path
        if path == "/health":
            return "health"
        if path in ("/", "/index.html"):
            return "studio"
        if path == "/studio":
            return "redirect"
        return "missing"

    def respond_redirect(self) -> None:
        self.send_response(308)
        self.send_header("Location", "/clipper/studio/")
        self.send_header("Content-Length", "0")
        self.end_headers()

    def do_HEAD(self) -> None:
        if not self.authorized():
            return
        kind = self.route()
        if kind == "redirect":
            return self.respond_redirect()
        if kind == "missing":
            return self.respond_head(404, "text/plain", 0)
        if kind == "health":
            body = json.dumps({"status": "online", "engine": "ffmpeg", "gpu": "nvenc-available"})
            self.respond_head(200, "application/json", len(body.encode()))
            return
        self.respond_head(200)

    def do_GET(self) -> None:
        if not self.authorized():
            return
        kind = self.route()
        if kind == "redirect":
            return self.respond_redirect()
        if kind == "missing":
            return self.respond(
                page("Not found", '<h1>Not found</h1><p><a class="btn" href="/clipper/studio/">Back to studio</a></p>'),
                404,
            )
        if kind == "health":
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
        rows = "".join(f"<li>{html.escape(name)}</li>" for name in outputs) or (
            '<li class="muted">No renders yet.</li>'
        )
        if files:
            source_field = f'<label for="file">Source</label><select id="file" name="file">{opts}</select>'
            render_disabled = ""
            empty_note = ""
        else:
            source_field = ""
            render_disabled = " disabled"
            empty_note = '<p class="status err">No footage uploaded yet. Upload a video above to start clipping.</p>'
        body = f"""<h1>WISE&sup2; CLIPPER ENGINE</h1>
<p class="sub">Private server-side media production &middot; NVENC GPU with CPU fallback</p>
<section>
<h2>Upload footage</h2>
<p>Direct file upload from your device (.mp4, .mov, .mkv, .webm &middot; maximum {MAX_UPLOAD_MB} MB).</p>
<input type="file" id="media" accept="video/mp4,video/quicktime,video/x-matroska,video/webm,.mp4,.mov,.mkv,.webm" aria-label="Video file">
<button type="button" id="uploadBtn">Upload</button>
<progress id="bar" max="1" value="0" hidden></progress>
<p id="msg" class="status" role="status" aria-live="polite"></p>
</section>
<section>
<h2>Create clip</h2>
<form id="clipForm" action="/clipper/clip" method="post">
{source_field}
<div class="row">
<div><label for="start">Start (seconds)</label>
<input id="start" type="number" name="start" value="0" min="0" step=".1" required inputmode="decimal"></div>
<div><label for="duration">Duration (seconds)</label>
<input id="duration" type="number" name="duration" value="10" min=".1" max="600" step=".1" required inputmode="decimal"></div>
</div>
<button id="renderBtn"{render_disabled}>Render clip</button>
{empty_note}
</form>
</section>
<section>
<h2>Recent outputs</h2>
<ul>{rows}</ul>
<p class="muted">Outputs remain on the server under <code>/home/dwise/wise2-clipper/output/</code>.</p>
</section>"""
        self.respond(page("WISE\u00b2 Clipper Engine", body, STUDIO_SCRIPT))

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
            if not 0 < size <= MAX_UPLOAD_MB * 1024 * 1024:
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
            out_name = ""
            if ok:
                last = proc.stdout.strip().splitlines()[-1:] or [""]
                out_name = pathlib.Path(last[0]).name
            log = html.escape((proc.stdout + proc.stderr)[-2000:])
            body = (
                f"<h1>{'Render complete' if ok else 'Render failed'}</h1>"
                + (f"<p>Saved as <code>{html.escape(out_name)}</code> in the server output folder.</p>" if out_name else "")
                + f"<section><h2>Log</h2><pre>{log or 'No output.'}</pre></section>"
                + '<a class="btn" href="/clipper/studio/">Back to studio</a>'
            )
            body = page("WISE\u00b2 Clipper \u2013 " + ("Render complete" if ok else "Render failed"), body)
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
