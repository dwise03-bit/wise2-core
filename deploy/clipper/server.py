#!/usr/bin/env python3
"""WISE² private GPU clipper studio (Basic-auth protected).

Stdlib only. Public routes: /assets/<file> (landing page imagery) and /status.
Everything else requires Basic auth (user "clipper" + access-token).
"""

from __future__ import annotations

import base64
import hashlib
import html
import http.server
import json
import os
import pathlib
import re
import secrets
import shutil
import subprocess
import threading
import time
import urllib.parse

BASE = pathlib.Path(os.environ.get("WISE2_CLIPPER_BASE", "/home/dwise/wise2-clipper"))
KEY = BASE / "access-token"
BIND_HOST = "127.0.0.1"
BIND_PORT = int(os.environ.get("WISE2_CLIPPER_PORT", "8899"))
MAX_UPLOAD_MB = 500
MAX_CLIP_SECONDS = 600
ASSETS = BASE / "public" / "assets"
CACHE = BASE / "cache"

if not KEY.exists():
    KEY.write_text(secrets.token_urlsafe(32) + "\n")
    KEY.chmod(0o600)

TOKEN = KEY.read_text().strip()
LOCK = threading.Lock()
MEDIA_LOCK = threading.Lock()
VIDEO_SUFFIXES = {".mp4", ".mov", ".mkv", ".webm"}
VIDEO_TYPES = {".mp4": "video/mp4", ".mov": "video/quicktime", ".mkv": "video/x-matroska", ".webm": "video/webm"}
ASSET_TYPES = {".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png", ".svg": "image/svg+xml"}
ASSET_NAME = re.compile(r"^[a-z0-9][a-z0-9-]{0,63}\.(webp|jpg|png|svg)$")
SOURCES = {"input": "input", "output": "output"}

_probe_cache: dict[tuple, dict] = {}
_nvenc: dict = {"checked": 0.0, "ok": False}


# --------------------------------------------------------------------------- media helpers

def media_path(src: str, name: str) -> pathlib.Path | None:
    """Resolve a media file inside input/ or output/; None if invalid or missing."""
    folder = SOURCES.get(src)
    if not folder or not name or pathlib.Path(name).name != name or name.startswith("."):
        return None
    if pathlib.Path(name).suffix.lower() not in VIDEO_SUFFIXES:
        return None
    path = BASE / folder / name
    return path if path.is_file() else None


def file_key(path: pathlib.Path) -> str:
    st = path.stat()
    return hashlib.sha1(f"{path}|{st.st_mtime_ns}|{st.st_size}".encode()).hexdigest()[:16]


def probe(path: pathlib.Path) -> dict:
    """ffprobe metadata (cached by path+mtime+size)."""
    st = path.stat()
    key = (str(path), st.st_mtime_ns, st.st_size)
    if key in _probe_cache:
        return _probe_cache[key]
    info = {"duration": 0.0, "width": 0, "height": 0, "fps": 0.0, "vcodec": "", "audio": False, "size": st.st_size}
    try:
        out = subprocess.run(
            ["ffprobe", "-v", "error", "-print_format", "json", "-show_entries",
             "format=duration:stream=codec_type,codec_name,width,height,r_frame_rate", str(path)],
            capture_output=True, text=True, timeout=20, check=False,
        ).stdout
        data = json.loads(out or "{}")
        info["duration"] = float(data.get("format", {}).get("duration") or 0)
        for stream in data.get("streams", []):
            if stream.get("codec_type") == "video" and not info["vcodec"]:
                info["vcodec"] = stream.get("codec_name", "")
                info["width"] = int(stream.get("width") or 0)
                info["height"] = int(stream.get("height") or 0)
                num, _, den = str(stream.get("r_frame_rate", "0/1")).partition("/")
                try:
                    info["fps"] = round(float(num) / float(den or 1), 3)
                except (ValueError, ZeroDivisionError):
                    info["fps"] = 0.0
            elif stream.get("codec_type") == "audio":
                info["audio"] = True
    except (OSError, ValueError, subprocess.TimeoutExpired):
        pass
    _probe_cache[key] = info
    return info


def cached_image(kind: str, path: pathlib.Path, build) -> pathlib.Path | None:
    """Return a cached JPEG for (kind, file); build it with ffmpeg on first request."""
    out = CACHE / kind / f"{file_key(path)}.jpg"
    if out.is_file():
        return out
    out.parent.mkdir(parents=True, exist_ok=True)
    tmp = out.with_suffix(".tmp.jpg")
    with MEDIA_LOCK:
        if out.is_file():
            return out
        try:
            subprocess.run(build(path, tmp), capture_output=True, timeout=90, check=False)
        except (OSError, subprocess.TimeoutExpired):
            tmp.unlink(missing_ok=True)
            return None
        if tmp.is_file() and tmp.stat().st_size > 0:
            tmp.rename(out)
            return out
        tmp.unlink(missing_ok=True)
    return None


def thumb_cmd(path: pathlib.Path, tmp: pathlib.Path) -> list[str]:
    dur = probe(path)["duration"]
    at = f"{min(1.0, dur * 0.25):.3f}" if dur else "0"
    return ["ffmpeg", "-nostdin", "-v", "error", "-y", "-ss", at, "-i", str(path), "-frames:v", "1",
            "-vf", "scale=320:-2", "-q:v", "5", str(tmp)]


def strip_cmd(path: pathlib.Path, tmp: pathlib.Path) -> list[str]:
    dur = max(probe(path)["duration"], 0.1)
    rate = f"{10 / dur:.6f}"
    return ["ffmpeg", "-nostdin", "-v", "error", "-y", "-i", str(path), "-vf",
            f"fps={rate},scale=128:72:force_original_aspect_ratio=increase,crop=128:72,tile=10x1",
            "-frames:v", "1", "-q:v", "6", str(tmp)]


def wave_cmd(path: pathlib.Path, tmp: pathlib.Path) -> list[str]:
    return ["ffmpeg", "-nostdin", "-v", "error", "-y", "-i", str(path), "-filter_complex",
            "aformat=channel_layouts=mono,showwavespic=s=1200x56:colors=0x3fd39a:scale=sqrt,"
            "format=yuv420p", "-frames:v", "1", "-q:v", "4", str(tmp)]


def nvenc_available() -> bool:
    """Same probe clip.sh uses, cached for 5 minutes."""
    now = time.time()
    if now - _nvenc["checked"] > 300:
        try:
            ok = subprocess.run(
                ["ffmpeg", "-nostdin", "-hide_banner", "-loglevel", "error", "-f", "lavfi", "-i",
                 "color=size=64x64:rate=1", "-frames:v", "1", "-c:v", "h264_nvenc", "-gpu", "0", "-f", "null", "-"],
                capture_output=True, timeout=15, check=False,
            ).returncode == 0
        except (OSError, subprocess.TimeoutExpired):
            ok = False
        _nvenc.update(checked=now, ok=ok)
    return bool(_nvenc["ok"])


def fmt_size(n: int) -> str:
    for unit in ("B", "KB", "MB", "GB"):
        if n < 1024 or unit == "GB":
            return f"{n:.0f} {unit}" if unit == "B" else f"{n:.1f} {unit}"
        n /= 1024
    return f"{n:.1f} GB"


def fmt_tc(seconds: float, fps: float) -> str:
    fps_i = max(1, round(fps or 30))
    total = int(round(max(seconds, 0) * fps_i))
    f = total % fps_i
    s = total // fps_i
    return f"{s // 3600:02d}:{s // 60 % 60:02d}:{s % 60:02d}:{f:02d}"


def list_media(src: str, limit: int | None = None) -> list[dict]:
    folder = BASE / SOURCES[src]
    files = [x for x in folder.iterdir() if x.is_file() and x.suffix.lower() in VIDEO_SUFFIXES and not x.name.startswith(".")]
    files.sort(key=lambda x: x.stat().st_mtime, reverse=True)
    if limit:
        files = files[:limit]
    items = []
    for f in files:
        meta = probe(f)
        items.append({"name": f.name, "key": file_key(f), **meta})
    return items


# --------------------------------------------------------------------------- page shell

FAVICON = (
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E"
    "%3Crect width='64' height='64' rx='12' fill='%23111316'/%3E"
    "%3Crect x='10' y='40' width='44' height='6' rx='1' fill='%233fd39a'/%3E"
    "%3Ctext x='32' y='34' font-family='Arial' font-weight='700' font-size='24' "
    "text-anchor='middle' fill='%23e6e8eb'%3EW%C2%B2%3C/text%3E%3C/svg%3E"
)

GRAIN = (
    "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E"
    "%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E"
    "%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .55 0'/%3E%3C/filter%3E"
    "%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")"
)

BASE_CSS = """
:root{color-scheme:dark;--bg:#0b0c0e;--p:#131518;--p2:#181b1f;--p3:#1e2227;--ln:#24282e;--ln2:#30353c;
--tx:#d9dde2;--mu:#8b939d;--dim:#5d646d;--ac:#3fd39a;--ac2:#2a9c71;--amb:#e5a13a;--red:#e5484d;
--mono:"JetBrains Mono","SF Mono",ui-monospace,Menlo,Consolas,monospace;
--sans:Inter,"SF Pro Text",-apple-system,"Segoe UI",Roboto,system-ui,sans-serif}
*{box-sizing:border-box}
html,body{margin:0;background:var(--bg);color:var(--tx);font:13px/1.45 var(--sans);-webkit-font-smoothing:antialiased}
body::after{content:"";position:fixed;inset:0;pointer-events:none;background-image:__GRAIN__;opacity:.035;z-index:50}
a{color:var(--tx)}
:focus-visible{outline:2px solid var(--ac);outline-offset:2px}
.mono{font-family:var(--mono);font-variant-numeric:tabular-nums;letter-spacing:0}
.lbl{font-size:10.5px;letter-spacing:.09em;text-transform:uppercase;color:var(--mu);font-weight:600}
.bar{display:flex;align-items:center;gap:14px;height:44px;padding:0 14px;background:linear-gradient(#17191d,#121417);
border-bottom:1px solid #000;box-shadow:inset 0 -1px 0 var(--ln)}
.brand{display:flex;align-items:center;gap:10px;font-weight:700;letter-spacing:.02em;font-size:13px;white-space:nowrap}
.brand b{display:inline-grid;place-items:center;height:22px;padding:0 6px;border-radius:3px;background:#e6e8eb;color:#0b0c0e;font-size:12px}
.brand span{color:var(--mu);font-weight:500}
.sep{width:1px;height:20px;background:var(--ln2)}
.grow{flex:1}
.leds{display:flex;gap:14px;align-items:center}
.led{display:flex;align-items:center;gap:6px;font:600 10.5px/1 var(--mono);letter-spacing:.06em;color:var(--mu);white-space:nowrap}
.led i{width:7px;height:7px;border-radius:50%;background:#3a3f45;box-shadow:inset 0 0 0 1px rgba(0,0,0,.5)}
.led.on i{background:var(--ac);box-shadow:0 0 6px rgba(63,211,154,.7),inset 0 0 0 1px rgba(0,0,0,.3)}
.led.warn i{background:var(--amb);box-shadow:0 0 6px rgba(229,161,58,.6)}
.led.off i{background:var(--red);box-shadow:0 0 6px rgba(229,72,77,.6)}
.panel{background:var(--p);border:1px solid #000;box-shadow:inset 0 1px 0 rgba(255,255,255,.03),0 0 0 1px var(--ln);border-radius:4px;min-width:0}
.ph{display:flex;align-items:center;gap:10px;height:32px;padding:0 10px;border-bottom:1px solid #000;
box-shadow:0 1px 0 var(--ln);background:var(--p2);border-radius:4px 4px 0 0}
.btn,button{font:600 12px/1 var(--sans);color:var(--tx);background:linear-gradient(#2a2e34,#22262b);border:1px solid #0a0b0d;
box-shadow:inset 0 1px 0 rgba(255,255,255,.06);border-radius:3px;padding:0 12px;height:30px;display:inline-flex;align-items:center;
gap:6px;cursor:pointer;text-decoration:none;white-space:nowrap}
.btn:hover,button:hover{background:linear-gradient(#32373e,#292d33)}
.btn.pri,button.pri{background:linear-gradient(#45d9a1,#2fb784);color:#06140e;border-color:#0f3b2a}
.btn.pri:hover,button.pri:hover{background:linear-gradient(#5be3ae,#39c690)}
button:disabled{opacity:.45;cursor:not-allowed}
input,select{font:12px var(--mono);color:var(--tx);background:#0d0f11;border:1px solid #000;box-shadow:0 0 0 1px var(--ln) ;
border-radius:3px;height:30px;padding:0 8px;min-width:0}
pre{font:12px/1.5 var(--mono);background:#0d0f11;border:1px solid var(--ln);border-radius:3px;padding:12px;margin:0;
white-space:pre-wrap;overflow-wrap:anywhere;color:#b9c0c8;max-height:50vh;overflow:auto}
.msg{padding:28px 20px;max-width:760px;margin:0 auto}
.msg h1{font-size:20px;margin:0 0 6px;letter-spacing:-.01em}
.msg p{color:var(--mu)}
.row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
@media(max-width:720px){.hide-sm{display:none!important}}
""".replace("__GRAIN__", GRAIN)


def appbar(leds: str = "", right: str = "") -> str:
    return (
        '<header class="bar"><a class="brand" href="/clipper/" style="text-decoration:none">'
        '<b>WISE&sup2;</b>Clipper<span class="hide-sm">Studio</span></a><div class="sep hide-sm"></div>'
        f'<div class="leds">{leds}</div><div class="grow"></div>{right}</header>'
    )


def page(title: str, body: str, script: str = "", css: str = "", leds: str = "", right: str = "") -> str:
    """Shared dark shell for every studio response (WISE² branding)."""
    right = right or '<a class="btn" href="/clipper/studio/">Studio</a>'
    return (
        '<!doctype html><html lang="en"><head><meta charset="utf-8">'
        '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
        '<meta name="color-scheme" content="dark"><meta name="theme-color" content="#121417">'
        '<meta name="robots" content="noindex">'
        f"<title>{html.escape(title)}</title>"
        f'<link rel="icon" href="{FAVICON}">'
        f"<style>{BASE_CSS}{css}</style></head><body>"
        f"{appbar(leds, right)}{body}"
        f"{('<script>' + script + '</script>') if script else ''}</body></html>"
    )


def message_page(title: str, heading: str, text: str, extra: str = "") -> str:
    body = (
        f'<main class="msg"><div class="lbl">WISE&sup2; Clipper</div><h1>{html.escape(heading)}</h1>'
        f"<p>{text}</p>{extra}"
        '<p><a class="btn" href="/clipper/studio/">Back to studio</a></p></main>'
    )
    return page(title, body)


# --------------------------------------------------------------------------- studio UI

STUDIO_CSS = """
body{min-height:100vh}
.ws{display:grid;gap:6px;padding:6px;grid-template-columns:280px minmax(0,1fr) 280px;
grid-template-areas:"pool view insp" "tl tl tl" "outs outs outs"}
.pool{grid-area:pool;display:flex;flex-direction:column;min-height:0}
.view{grid-area:view}
.insp{grid-area:insp}
.tl{grid-area:tl}
.outs{grid-area:outs}
.ph .lbl{flex:1}
.ph .count{font:11px var(--mono);color:var(--dim)}
.plist{list-style:none;margin:0;padding:4px;overflow:auto;max-height:520px}
.pitem{display:grid;grid-template-columns:96px 1fr;gap:10px;padding:6px;border-radius:3px;cursor:pointer;align-items:center;
border:1px solid transparent;position:relative}
.pitem:hover{background:var(--p3)}
.pitem input{position:absolute;opacity:0;pointer-events:none}
.pitem:has(input:checked){background:#1b2a24;border-color:#24533f}
.pitem:has(input:focus-visible){outline:2px solid var(--ac)}
.th{display:block;width:96px;aspect-ratio:16/9;background:#000 center/cover;border-radius:2px;box-shadow:0 0 0 1px #000,0 0 0 2px var(--ln);
position:relative;overflow:hidden}
.th img{width:100%;height:100%;object-fit:cover;display:block}
.th .d{position:absolute;right:3px;bottom:3px;font:600 9.5px/1 var(--mono);background:rgba(0,0,0,.75);padding:2px 3px;border-radius:2px}
.pn{font-weight:600;font-size:12px;overflow-wrap:anywhere;line-height:1.3}
.pm{font:10.5px/1.5 var(--mono);color:var(--mu)}
.empty{padding:18px 14px;color:var(--mu);font-size:12px}
.imp{padding:8px 10px;border-top:1px solid #000;box-shadow:inset 0 1px 0 var(--ln);margin-top:auto}
.imp input[type=file]{position:absolute;width:1px;height:1px;opacity:0}
progress{width:100%;height:4px;appearance:none;border:0;background:#0d0f11;border-radius:2px;margin-top:8px;display:block}
progress::-webkit-progress-bar{background:#0d0f11}
progress::-webkit-progress-value{background:var(--ac)}
progress::-moz-progress-bar{background:var(--ac)}
.status{font:11px/1.5 var(--mono);color:var(--mu);margin-top:6px;min-height:16px;overflow-wrap:anywhere}
.status.err{color:#ff8b8f}.status.ok{color:var(--ac)}
.screen{position:relative;background:#000;aspect-ratio:16/9;max-height:62vh;width:100%;overflow:hidden}
.screen video{width:100%;height:100%;display:block;object-fit:contain;background:#000}
.screen::after{content:"";position:absolute;inset:0;pointer-events:none;
background:radial-gradient(ellipse at center,transparent 60%,rgba(0,0,0,.35));}
.safe{position:absolute;inset:5% 5%;border:1px solid rgba(255,255,255,.10);pointer-events:none}
.safe::before{content:"";position:absolute;inset:5.5%;border:1px dashed rgba(255,255,255,.07)}
.ovl{position:absolute;top:8px;left:10px;right:10px;display:flex;justify-content:space-between;pointer-events:none;
font:600 11px/1 var(--mono);text-shadow:0 1px 2px #000;z-index:2}
.ovl .tag{background:rgba(0,0,0,.55);padding:3px 5px;border-radius:2px;color:#cfd4da}
.slate{position:absolute;inset:0;display:grid;place-items:center;text-align:center;color:var(--dim);
background:repeating-linear-gradient(90deg,rgba(255,255,255,.025) 0 1px,transparent 1px 64px),
repeating-linear-gradient(0deg,rgba(255,255,255,.025) 0 1px,transparent 1px 64px),#08090a}
.slate b{display:block;font:600 12px var(--mono);letter-spacing:.2em;color:var(--mu);margin-bottom:6px}
.transport{display:flex;align-items:center;gap:6px;padding:8px 10px;border-top:1px solid #000;box-shadow:inset 0 1px 0 var(--ln);flex-wrap:wrap}
.transport button{width:34px;padding:0;justify-content:center}
.transport button.wide{width:auto;padding:0 10px}
.transport svg{width:14px;height:14px;fill:currentColor}
.tcbig{font:600 18px/1 var(--mono);color:#f0f2f4;background:#0a0b0c;border:1px solid #000;box-shadow:0 0 0 1px var(--ln);
padding:6px 10px;border-radius:3px;letter-spacing:.02em}
.kv{display:grid;grid-template-columns:72px 1fr;gap:6px 12px;padding:12px;align-items:center}
.kv .v{font:12px var(--mono);color:var(--tx);text-align:right;overflow-wrap:anywhere}
.fld{display:grid;gap:4px;padding:0 12px 10px}
.fld input{width:100%}
.tcf{font:11px var(--mono);color:var(--amb)}
.rbox{padding:12px;border-top:1px solid #000;box-shadow:inset 0 1px 0 var(--ln)}
.rbox button{width:100%;height:38px;justify-content:center;font-size:13px}
.note{font-size:11.5px;color:var(--mu);margin:8px 0 0}
.ruler{position:relative;height:22px;margin-left:56px;border-bottom:1px solid #000;
background:repeating-linear-gradient(90deg,var(--ln2) 0 1px,transparent 1px 10%) bottom/100% 8px no-repeat,
repeating-linear-gradient(90deg,var(--ln) 0 1px,transparent 1px 2%) bottom/100% 4px no-repeat}
.ruler span{position:absolute;top:3px;font:10px var(--mono);color:var(--dim);transform:translateX(3px)}
.tracks{position:relative}
.trk{display:grid;grid-template-columns:56px 1fr;height:58px;border-bottom:1px solid #000;box-shadow:0 1px 0 var(--ln)}
.trk.a{height:34px}
.thd{display:flex;align-items:center;justify-content:center;font:700 11px var(--mono);color:var(--mu);background:var(--p2);
border-right:1px solid #000}
.lane{position:relative;background:#0e1012;overflow:hidden;touch-action:none;cursor:pointer}
.clipv{position:absolute;inset:4px 0;border-radius:2px;background:#26313a center/100% 100% no-repeat;box-shadow:inset 0 0 0 1px rgba(0,0,0,.6)}
.clipv .nm{position:absolute;left:0;top:0;font:600 10px/1 var(--sans);background:rgba(20,40,60,.85);color:#d8e6f2;padding:3px 5px;
border-bottom-right-radius:2px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.clipa{position:absolute;inset:3px 0;border-radius:2px;background:#0f241d center/100% 100% no-repeat;box-shadow:inset 0 0 0 1px rgba(0,0,0,.6)}
.clipa.mute{background-image:none!important;background:repeating-linear-gradient(90deg,#15191d 0 6px,#111417 6px 12px)}
.shade{position:absolute;top:0;bottom:0;background:rgba(0,0,0,.6);pointer-events:none}
.rng{position:absolute;top:0;bottom:0;border-top:2px solid var(--amb);border-bottom:2px solid var(--amb);pointer-events:none}
.hdl{position:absolute;top:0;bottom:0;width:14px;margin-left:-7px;cursor:ew-resize;z-index:3;touch-action:none}
.hdl::before{content:"";position:absolute;left:5px;top:0;bottom:0;width:4px;background:var(--amb);border-radius:1px}
.hdl.in::after,.hdl.out::after{content:"";position:absolute;top:0;width:0;height:0;border:6px solid transparent;border-top-color:var(--amb)}
.hdl.in::after{left:5px}.hdl.out::after{left:-3px}
.ph-line{position:absolute;top:0;bottom:0;width:1px;background:var(--red);pointer-events:none;z-index:4}
.ph-line::before{content:"";position:absolute;top:-1px;left:-5px;border:5px solid transparent;border-top:7px solid var(--red)}
.tlwrap{position:relative}
.ovr{position:absolute;top:0;bottom:0;left:56px;right:0}
.tlwrap.empty .clipv,.tlwrap.empty .clipa,.tlwrap.empty .ovr{display:none}
.tlbar{display:flex;gap:16px;align-items:center;padding:6px 10px;font:11px var(--mono);color:var(--mu);flex-wrap:wrap}
.tlbar b{color:var(--tx);font-weight:600}
.tlbar .in b,.tlbar .out b{color:var(--amb)}
.ogrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:8px;padding:8px}
.ocard{background:var(--p2);border:1px solid #000;box-shadow:0 0 0 1px var(--ln);border-radius:3px;overflow:hidden}
.ocard .th{width:100%;border-radius:0;box-shadow:none}
.ocard .b{padding:8px}
.ocard .row{margin-top:6px}
.ocard .btn{height:26px;font-size:11px}
@media(max-width:1100px){.ws{grid-template-columns:240px minmax(0,1fr);grid-template-areas:"pool view" "insp insp" "tl tl" "outs outs"}}
@media(max-width:760px){
.ws{grid-template-columns:1fr;grid-template-areas:"view" "tl" "insp" "pool" "outs";padding:4px;gap:4px}
.plist{max-height:none}.screen{max-height:none}.tcbig{font-size:15px}
.transport{gap:4px}.transport button{width:38px;height:38px}.transport button.wide{height:38px}
.rbox button{height:44px}.leds .led.hide-xs{display:none}
.trk{grid-template-columns:40px 1fr}.ruler,.ovr{margin-left:0}.ruler{margin-left:40px}.ovr{left:40px}
.ruler span:nth-child(even){display:none}.trk{height:52px}.trk.a{height:32px}
}
"""

ICONS = {
    "toin": '<svg viewBox="0 0 16 16"><path d="M3 2h2v12H3zM14 2v12L6 8z"/></svg>',
    "back": '<svg viewBox="0 0 16 16"><path d="M8 2v12L1 8zM15 2v12L8 8z"/></svg>',
    "play": '<svg viewBox="0 0 16 16"><path d="M4 2l10 6-10 6z"/></svg>',
    "fwd": '<svg viewBox="0 0 16 16"><path d="M1 2l7 6-7 6zM8 2l7 6-7 6z"/></svg>',
    "toout": '<svg viewBox="0 0 16 16"><path d="M2 2l8 6-8 6zM11 2h2v12h-2z"/></svg>',
}


def leds_html(nvenc: bool, free: str) -> str:
    return (
        '<span class="led on" title="Clipper engine process"><i></i>ENGINE</span>'
        + (f'<span class="led {"on" if nvenc else "warn"}" title="GPU encoder probe (same check as clip.sh)"><i></i>'
           f'{"NVENC" if nvenc else "CPU x264"}</span>')
        + f'<span class="led on hide-sm hide-xs" title="Free space on the media volume"><i></i>DISK {html.escape(free)}</span>'
    )


def esc(value) -> str:
    return html.escape(str(value), quote=True)


def media_url(src: str, name: str, key: str, kind: str = "media") -> str:
    return f"/clipper/studio/{kind}?src={src}&name={urllib.parse.quote(name)}&v={key}"


def render_studio() -> str:
    nvenc = nvenc_available()
    try:
        free = fmt_size(shutil.disk_usage(BASE).free)
    except OSError:
        free = "n/a"
    sources = list_media("input")
    outputs = list_media("output", 24)

    items = []
    for i, m in enumerate(sources):
        res = f'{m["width"]}&times;{m["height"]}' if m["width"] else "&mdash;"
        fps = f'{m["fps"]:g}p' if m["fps"] else ""
        items.append(
            f'<li><label class="pitem"><input type="radio" name="file" form="clipForm" value="{esc(m["name"])}"'
            f'{" checked" if i == 0 else ""} data-media="{esc(media_url("input", m["name"], m["key"]))}"'
            f' data-thumb="{esc(media_url("input", m["name"], m["key"], "thumb"))}"'
            f' data-strip="{esc(media_url("input", m["name"], m["key"], "strip"))}"'
            f' data-wave="{esc(media_url("input", m["name"], m["key"], "wave"))}"'
            f' data-dur="{m["duration"]:.3f}" data-fps="{m["fps"] or 30:g}" data-w="{m["width"]}" data-h="{m["height"]}"'
            f' data-codec="{esc(m["vcodec"])}" data-size="{esc(fmt_size(m["size"]))}" data-audio="{1 if m["audio"] else 0}">'
            f'<span class="th"><img loading="lazy" alt="" src="{esc(media_url("input", m["name"], m["key"], "thumb"))}">'
            f'<span class="d">{fmt_tc(m["duration"], m["fps"])}</span></span>'
            f'<span><span class="pn">{esc(m["name"])}</span><span class="pm"><br>{res} {fps} &middot; {esc(m["vcodec"] or "?")}'
            f'<br>{esc(fmt_size(m["size"]))}{" &middot; AAC" if m["audio"] else ""}</span></span></label></li>'
        )
    pool = "".join(items) or '<li class="empty">No media yet. Import a clip to start cutting.</li>'

    cards = []
    for m in outputs:
        res = f'{m["width"]}&times;{m["height"]}' if m["width"] else "&mdash;"
        cards.append(
            f'<div class="ocard"><span class="th"><img loading="lazy" alt="" src="{esc(media_url("output", m["name"], m["key"], "thumb"))}">'
            f'<span class="d">{fmt_tc(m["duration"], m["fps"])}</span></span><div class="b"><div class="pn">{esc(m["name"])}</div>'
            f'<div class="pm">{res} &middot; {esc(fmt_size(m["size"]))}</div><div class="row">'
            f'<a class="btn" target="_blank" rel="noopener" href="{esc(media_url("output", m["name"], m["key"]))}">Preview</a>'
            f'<a class="btn" href="{esc(media_url("output", m["name"], m["key"]))}&amp;dl=1">Download</a></div></div></div>'
        )
    outs = "".join(cards) or '<div class="empty">No renders yet. Finished clips land here with a download link.</div>'

    encoder = "h264_nvenc &middot; p4 &middot; CQ 22" if nvenc else "libx264 &middot; veryfast &middot; CRF 21"
    disabled = "" if sources else " disabled"
    first = sources[0] if sources else None
    screen = (
        f'<video id="viewer" preload="metadata" playsinline controlslist="nodownload" poster="{esc(media_url("input", first["name"], first["key"], "thumb"))}"'
        f' src="{esc(media_url("input", first["name"], first["key"]))}"></video>'
        if first else '<div class="slate"><div><b>NO SOURCE</b>Import footage from the Media Pool</div></div>'
    )
    strip_bg = f' style="background-image:url(\'{esc(media_url("input", first["name"], first["key"], "strip"))}\')"' if first else ""
    first_name = esc(first["name"]) if first else "&mdash;"

    body = f"""
<main class="ws">
<section class="panel pool" aria-label="Media pool">
 <div class="ph"><span class="lbl">Media Pool</span><span class="count">{len(sources)} clip{"" if len(sources) == 1 else "s"}</span></div>
 <ul class="plist" id="pool">{pool}</ul>
 <div class="imp">
  <div class="row"><label class="btn pri" for="media">Import&hellip;</label>
  <input type="file" id="media" accept="video/mp4,video/quicktime,video/x-matroska,video/webm,.mp4,.mov,.mkv,.webm">
  <span class="pm">mp4 mov mkv webm &middot; &le; {MAX_UPLOAD_MB} MB</span></div>
  <progress id="bar" max="1" value="0" hidden></progress>
  <div id="msg" class="status" role="status" aria-live="polite"></div>
 </div>
</section>

<section class="panel view" aria-label="Source viewer">
 <div class="ph"><span class="lbl">Source Viewer</span><span class="count mono" id="vname">{first_name}</span></div>
 <div class="screen">{screen}<div class="safe"></div>
  <div class="ovl"><span class="tag">SRC</span><span class="tag" id="ovtc">00:00:00:00</span></div></div>
 <div class="transport">
  <button type="button" id="bIn" title="Go to In (Shift+I)" aria-label="Go to In"{disabled}>{ICONS["toin"]}</button>
  <button type="button" id="bBack" title="Back 1 frame (&larr;)" aria-label="Back one frame"{disabled}>{ICONS["back"]}</button>
  <button type="button" id="bPlay" title="Play / pause (Space)" aria-label="Play"{disabled}>{ICONS["play"]}</button>
  <button type="button" id="bFwd" title="Forward 1 frame (&rarr;)" aria-label="Forward one frame"{disabled}>{ICONS["fwd"]}</button>
  <button type="button" id="bOut" title="Go to Out (Shift+O)" aria-label="Go to Out"{disabled}>{ICONS["toout"]}</button>
  <span class="grow"></span>
  <button type="button" class="wide" id="mIn" title="Mark In (I)"{disabled}>Mark In</button>
  <button type="button" class="wide" id="mOut" title="Mark Out (O)"{disabled}>Mark Out</button>
  <span class="tcbig" id="tc" aria-live="off">00:00:00:00</span>
 </div>
</section>

<section class="panel insp" aria-label="Inspector">
 <div class="ph"><span class="lbl">Inspector</span></div>
 <div class="kv">
  <span class="lbl">Clip</span><span class="v" id="iName">{first_name}</span>
  <span class="lbl">Format</span><span class="v" id="iFmt">&mdash;</span>
  <span class="lbl">Length</span><span class="v" id="iLen">&mdash;</span>
  <span class="lbl">Size</span><span class="v" id="iSize">&mdash;</span>
  <span class="lbl">Encoder</span><span class="v">{encoder}</span>
  <span class="lbl">Audio</span><span class="v">AAC &middot; MP4 faststart</span>
 </div>
 <form id="clipForm" action="/clipper/clip" method="post">
  <div class="fld"><label class="lbl" for="start">In (seconds) <span class="tcf" id="tIn"></span></label>
   <input id="start" type="number" name="start" value="0" min="0" step="any" required inputmode="decimal"></div>
  <div class="fld"><label class="lbl" for="duration">Duration (seconds) <span class="tcf" id="tDur"></span></label>
   <input id="duration" type="number" name="duration" value="10" min=".1" max="{MAX_CLIP_SECONDS}" step="any" required inputmode="decimal"></div>
  <div class="rbox"><button class="pri" id="renderBtn"{disabled}>Render clip</button>
  <p class="note" id="rnote">{"Renders one clip at a time on the station. Keep this tab open until it finishes." if sources else "Import footage first &mdash; there is nothing to render yet."}</p></div>
 </form>
</section>

<section class="panel tl" aria-label="Timeline">
 <div class="ph"><span class="lbl">Timeline</span><span class="count hide-sm">{"drag the amber handles or press I / O" if sources else "empty sequence"}</span></div>
 <div class="tlbar"><span class="in">IN <b id="lIn">00:00:00:00</b></span><span class="out">OUT <b id="lOut">00:00:00:00</b></span>
  <span>DUR <b id="lDur">00:00:00:00</b></span><span class="hide-sm">MAX <b>{MAX_CLIP_SECONDS} s</b></span></div>
 <div class="tlwrap{"" if sources else " empty"}" id="tl">
  <div class="ruler" id="ruler"></div>
  <div class="tracks">
   <div class="trk"><div class="thd">V1</div><div class="lane" id="laneV"><div class="clipv" id="clipv"{strip_bg}><span class="nm" id="clipnm">{first_name}</span></div></div></div>
   <div class="trk a"><div class="thd">A1</div><div class="lane" id="laneA"><div class="clipa" id="clipa"></div></div></div>
   <div id="ov" class="ovr">
    <div class="shade" id="shL" style="left:0"></div><div class="shade" id="shR" style="right:0"></div>
    <div class="rng" id="rng"></div>
    <div class="hdl in" id="hIn" role="slider" aria-label="In point" tabindex="0"></div>
    <div class="hdl out" id="hOut" role="slider" aria-label="Out point" tabindex="0"></div>
    <div class="ph-line" id="phl" style="left:0"></div>
   </div>
  </div>
 </div>
</section>

<section class="panel outs" aria-label="Renders">
 <div class="ph"><span class="lbl">Renders</span><span class="count">{len(outputs)} latest &middot; stored on the station</span></div>
 <div class="ogrid">{outs}</div>
</section>
</main>"""
    return page("WISE\u00b2 Clipper \u2014 Studio", body, STUDIO_SCRIPT, STUDIO_CSS, leds_html(nvenc, free),
                '<a class="btn" href="/clipper/">Public page</a>')


STUDIO_SCRIPT = r"""
(() => {
const $ = (id) => document.getElementById(id);
const MAX_BYTES = __MAX__ * 1024 * 1024, MAX_CLIP = __CLIP__;
const EXT = /\.(mp4|mov|mkv|webm)$/i;
const msg = $('msg'), bar = $('bar'), fileIn = $('media');
function say(t, c) { msg.textContent = t; msg.className = 'status' + (c ? ' ' + c : ''); }

/* ---------- import / upload ---------- */
fileIn.addEventListener('change', () => {
  const f = fileIn.files[0];
  if (!f) return;
  if (!EXT.test(f.name)) { say('Only .mp4, .mov, .mkv or .webm files.', 'err'); return; }
  if (!/^[A-Za-z0-9_.-]+$/.test(f.name)) { say('Rename the file to letters, numbers, dot, dash or underscore first.', 'err'); return; }
  if (f.size > MAX_BYTES) { say('File is over ' + (MAX_BYTES / 1048576) + ' MB.', 'err'); return; }
  const xhr = new XMLHttpRequest();
  xhr.open('POST', '/clipper/upload?name=' + encodeURIComponent(f.name));
  xhr.setRequestHeader('Content-Type', 'application/octet-stream');
  xhr.upload.onprogress = (e) => {
    if (e.lengthComputable) { bar.value = e.loaded / e.total;
      say('Uploading ' + f.name + ' … ' + Math.round(100 * e.loaded / e.total) + '%'); }
  };
  xhr.onload = () => {
    fileIn.value = '';
    if (xhr.status >= 200 && xhr.status < 300) { say('Imported. Refreshing pool…', 'ok'); location.reload(); return; }
    bar.hidden = true;
    if (xhr.status === 413) say('Rejected: too large for the server or the Cloudflare tunnel.', 'err');
    else say((xhr.responseText || 'Upload failed') + ' (HTTP ' + xhr.status + ')', 'err');
  };
  xhr.onerror = () => { bar.hidden = true; fileIn.value = ''; say('Network error during upload.', 'err'); };
  bar.value = 0; bar.hidden = false; say('Uploading ' + f.name + ' … 0%');
  xhr.send(f);
});

/* ---------- viewer / trim ---------- */
const v = $('viewer');
const startIn = $('start'), durIn = $('duration');
let dur = 0, fps = 30, tin = 0, tout = 0;
const tc = (s) => {
  const r = Math.max(1, Math.round(fps)), tot = Math.round(Math.max(0, s) * r);
  const f = tot % r, x = Math.floor(tot / r), p = (n) => String(n).padStart(2, '0');
  return p(Math.floor(x / 3600)) + ':' + p(Math.floor(x / 60) % 60) + ':' + p(x % 60) + ':' + p(f);
};
const pct = (t) => (dur ? (100 * t / dur) : 0) + '%';
function ruler() {
  const r = $('ruler'); r.innerHTML = '';
  if (!dur) return;
  for (let i = 0; i < 10; i++) {
    const s = document.createElement('span'); s.style.left = (i * 10) + '%'; s.textContent = tc(dur * i / 10).slice(3, 8);
    r.appendChild(s);
  }
}
function paint() {
  $('shL').style.width = pct(tin); $('shR').style.width = dur ? (100 - 100 * tout / dur) + '%' : '0';
  $('rng').style.left = pct(tin); $('rng').style.width = dur ? (100 * (tout - tin) / dur) + '%' : '0';
  $('hIn').style.left = pct(tin); $('hOut').style.left = pct(tout);
  $('hIn').setAttribute('aria-valuetext', tc(tin)); $('hOut').setAttribute('aria-valuetext', tc(tout));
  $('lIn').textContent = tc(tin); $('lOut').textContent = tc(tout); $('lDur').textContent = tc(tout - tin);
  $('tIn').textContent = tc(tin); $('tDur').textContent = tc(tout - tin);
  startIn.value = +tin.toFixed(3); durIn.value = +(tout - tin).toFixed(3);
}
function setRange(a, b, which) {
  a = Math.max(0, Math.min(a, dur)); b = Math.max(0, Math.min(b, dur));
  if (b - a < 0.1) { if (which === 'in') a = Math.max(0, b - 0.1); else b = Math.min(dur, a + 0.1); }
  if (b - a > MAX_CLIP) { if (which === 'in') b = a + MAX_CLIP; else a = b - MAX_CLIP; }
  tin = a; tout = b; paint();
}
function head() {
  if (!v) return;
  const t = v.currentTime || 0;
  $('tc').textContent = tc(t); $('ovtc').textContent = tc(t); $('phl').style.left = pct(t);
}
function select(radio) {
  if (!radio) return;
  const d = radio.dataset;
  dur = parseFloat(d.dur) || 0; fps = parseFloat(d.fps) || 30;
  $('vname').textContent = radio.value; $('iName').textContent = radio.value; $('clipnm').textContent = radio.value;
  $('iFmt').textContent = (d.w > 0 ? d.w + '×' + d.h + ' · ' : '') + (+fps).toFixed(fps % 1 ? 2 : 0) + 'p · ' + (d.codec || '?');
  $('iLen').textContent = tc(dur); $('iSize').textContent = d.size + (d.audio === '1' ? ' · audio' : ' · no audio');
  $('clipv').style.backgroundImage = "url('" + d.strip + "')";
  const ca = $('clipa');
  ca.classList.toggle('mute', d.audio !== '1');
  ca.style.backgroundImage = d.audio === '1' ? "url('" + d.wave + "')" : 'none';
  if (v && v.getAttribute('src') !== d.media) { v.poster = d.thumb; v.src = d.media; }
  ruler(); setRange(0, Math.min(dur, 10)); head();
}
const radios = [...document.querySelectorAll('input[name=file]')];
radios.forEach((r) => r.addEventListener('change', () => select(r)));
select(radios.find((r) => r.checked));
if (v) {
  v.addEventListener('loadedmetadata', () => { if (!dur && v.duration) { dur = v.duration; ruler(); setRange(0, Math.min(dur, 10)); } head(); });
  v.addEventListener('timeupdate', head); v.addEventListener('seeked', head);
  v.addEventListener('play', () => { $('bPlay').setAttribute('aria-label', 'Pause'); (function loop() { head(); if (!v.paused) requestAnimationFrame(loop); })(); });
  v.addEventListener('pause', () => $('bPlay').setAttribute('aria-label', 'Play'));
}
const seek = (t) => { if (v) { v.currentTime = Math.max(0, Math.min(t, dur || v.duration || 0)); head(); } };
const step = (n) => { if (v) { v.pause(); seek(v.currentTime + n / fps); } };
const toggle = () => { if (v) { v.paused ? v.play() : v.pause(); } };
const markIn = () => { if (v) setRange(v.currentTime, Math.max(tout, v.currentTime + 0.1), 'in'); };
const markOut = () => { if (v) setRange(Math.min(tin, v.currentTime - 0.1), v.currentTime, 'out'); };
const on = (id, fn) => { const el = $(id); if (el) el.addEventListener('click', fn); };
on('bPlay', toggle); on('bBack', () => step(-1)); on('bFwd', () => step(1));
on('bIn', () => seek(tin)); on('bOut', () => seek(tout)); on('mIn', markIn); on('mOut', markOut);
startIn.addEventListener('change', () => setRange(parseFloat(startIn.value) || 0, (parseFloat(startIn.value) || 0) + (parseFloat(durIn.value) || 0.1), 'in'));
durIn.addEventListener('change', () => setRange(tin, tin + (parseFloat(durIn.value) || 0.1), 'out'));

const ov = $('ov');
const tAt = (x) => { const r = ov.getBoundingClientRect(); return dur * Math.max(0, Math.min(1, (x - r.left) / r.width)); };
function drag(el, which) {
  el.addEventListener('pointerdown', (e) => {
    if (!dur) return; e.preventDefault(); e.stopPropagation(); el.setPointerCapture(e.pointerId);
    const move = (ev) => { const t = tAt(ev.clientX); which === 'in' ? setRange(t, tout, 'in') : setRange(tin, t, 'out'); seek(t); };
    const up = () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); };
    el.addEventListener('pointermove', move); el.addEventListener('pointerup', up);
  });
  el.addEventListener('keydown', (e) => {
    const d = (e.shiftKey ? 1 : 1 / fps) * (e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0);
    if (!d) return; e.preventDefault();
    which === 'in' ? setRange(tin + d, tout, 'in') : setRange(tin, tout + d, 'out');
  });
}
drag($('hIn'), 'in'); drag($('hOut'), 'out');
['laneV', 'laneA'].forEach((id) => $(id).addEventListener('pointerdown', (e) => { if (dur) seek(tAt(e.clientX)); }));
ov.style.pointerEvents = 'none'; $('hIn').style.pointerEvents = $('hOut').style.pointerEvents = 'auto';

document.addEventListener('keydown', (e) => {
  if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName) && e.target.type !== 'radio') return;
  if (e.target.classList && e.target.classList.contains('hdl')) return;
  const k = e.key.toLowerCase();
  if (k === ' ') { e.preventDefault(); toggle(); }
  else if (k === 'i') { e.shiftKey ? seek(tin) : markIn(); }
  else if (k === 'o') { e.shiftKey ? seek(tout) : markOut(); }
  else if (k === 'arrowleft') { e.preventDefault(); step(-1); }
  else if (k === 'arrowright') { e.preventDefault(); step(1); }
});

const form = $('clipForm');
form.addEventListener('submit', (e) => {
  if (!radios.some((r) => r.checked)) { e.preventDefault(); $('rnote').textContent = 'Pick a source in the Media Pool first.'; return; }
  const b = $('renderBtn'); b.disabled = true; b.textContent = 'Rendering…';
  $('rnote').textContent = 'Encoding on the station. Keep this tab open — the result page loads when it is done.';
});
})();
""".replace("__MAX__", str(MAX_UPLOAD_MB)).replace("__CLIP__", str(MAX_CLIP_SECONDS))


# --------------------------------------------------------------------------- HTTP handler

class Handler(http.server.BaseHTTPRequestHandler):
    server_version = "WISE2Clipper/2"
    sys_version = ""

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

    def respond(self, body: str, code: int = 200, typ: str = "text/html; charset=utf-8", head: bool = False) -> None:
        data = body.encode()
        self.send_response(code)
        self.send_header("Content-Type", typ)
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        if not head:
            self.wfile.write(data)

    def respond_redirect(self) -> None:
        self.send_response(308)
        self.send_header("Location", "/clipper/studio/")
        self.send_header("Content-Length", "0")
        self.end_headers()

    def send_file(self, path: pathlib.Path, typ: str, cache: str, head: bool, download: bool = False) -> None:
        """Serve a file with single-range support (needed for <video> seeking)."""
        size = path.stat().st_size
        start, end, code = 0, size - 1, 200
        rng = self.headers.get("Range", "")
        m = re.fullmatch(r"bytes=(\d*)-(\d*)", rng.strip()) if rng else None
        if m and size:
            a, b = m.groups()
            if a == "" and b:
                start = max(0, size - int(b))
            elif a:
                start = int(a)
                end = min(int(b), size - 1) if b else size - 1
            if start > end or start >= size:
                self.send_response(416)
                self.send_header("Content-Range", f"bytes */{size}")
                self.send_header("Content-Length", "0")
                self.end_headers()
                return
            code = 206
        length = end - start + 1 if size else 0
        self.send_response(code)
        self.send_header("Content-Type", typ)
        self.send_header("Cache-Control", cache)
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Content-Length", str(length))
        if code == 206:
            self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
        if download:
            self.send_header("Content-Disposition", f'attachment; filename="{path.name}"')
        self.end_headers()
        if head or not length:
            return
        try:
            with path.open("rb") as handle:
                handle.seek(start)
                remaining = length
                while remaining:
                    chunk = handle.read(min(256 * 1024, remaining))
                    if not chunk:
                        break
                    self.wfile.write(chunk)
                    remaining -= len(chunk)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def not_found(self, head: bool) -> None:
        self.respond(message_page("Not found", "Not found", "That studio page does not exist."), 404, head=head)

    def handle_get(self, head: bool) -> None:
        url = urllib.parse.urlsplit(self.path)
        path, query = url.path, urllib.parse.parse_qs(url.query)

        # Public routes (landing-page imagery and a minimal status for its LEDs).
        if path.startswith("/assets/"):
            name = path[len("/assets/"):]
            target = ASSETS / name
            if not ASSET_NAME.fullmatch(name) or not target.is_file():
                return self.respond("Not found", 404, "text/plain", head)
            return self.send_file(target, ASSET_TYPES[target.suffix], "public, max-age=86400", head)
        if path == "/status":
            body = json.dumps({"status": "online", "nvenc": nvenc_available()})
            return self.respond(body, typ="application/json", head=head)

        if not self.authorized():
            return
        if path == "/health":
            body = json.dumps({"status": "online", "engine": "ffmpeg", "gpu": "nvenc-available"})
            return self.respond(body, typ="application/json", head=head)
        if path in ("/", "/index.html"):
            return self.respond(render_studio(), head=head)
        if path == "/studio":
            return self.respond_redirect()
        if path in ("/media", "/thumb", "/strip", "/wave"):
            src = query.get("src", ["input"])[0]
            name = query.get("name", [""])[0]
            target = media_path(src, name)
            if not target:
                return self.respond("Not found", 404, "text/plain", head)
            if path == "/media":
                download = query.get("dl", [""])[0] == "1"
                return self.send_file(target, VIDEO_TYPES[target.suffix.lower()], "private, max-age=3600", head, download)
            kind, build = {"/thumb": ("thumbs", thumb_cmd), "/strip": ("strips", strip_cmd),
                           "/wave": ("waves", wave_cmd)}[path]
            image = cached_image(kind, target, build)
            if not image:
                return self.respond("Preview unavailable", 404, "text/plain", head)
            return self.send_file(image, "image/jpeg", "private, max-age=86400", head)
        return self.not_found(head)

    def do_HEAD(self) -> None:
        self.handle_get(head=True)

    def do_GET(self) -> None:
        self.handle_get(head=False)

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
                or not (0 <= start <= 86400 and 0 < duration <= MAX_CLIP_SECONDS)
            ):
                raise ValueError()
        except (ValueError, KeyError):
            return self.respond(
                message_page("Invalid request", "Can't render that", "Pick a source and a valid In / Duration (max "
                             f"{MAX_CLIP_SECONDS} s), then try again."), 400)

        if not LOCK.acquire(blocking=False):
            return self.respond(message_page("Renderer busy", "Renderer busy",
                                             "Another clip is encoding right now. Try again when it finishes."), 409)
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
            log = html.escape((proc.stdout + proc.stderr)[-2000:]) or "No output."
            extra = f'<div class="panel" style="margin:16px 0"><div class="ph"><span class="lbl">Encoder log</span></div><pre>{log}</pre></div>'
            out_path = media_path("output", out_name) if out_name else None
            if out_path:
                url = media_url("output", out_name, file_key(out_path))
                extra = (
                    f'<div class="panel" style="margin:16px 0;overflow:hidden"><video controls playsinline preload="metadata" '
                    f'style="display:block;width:100%;background:#000;aspect-ratio:16/9" src="{esc(url)}"></video></div>'
                    f'<p class="row"><a class="btn pri" href="{esc(url)}&amp;dl=1">Download {esc(out_name)}</a></p>' + extra
                )
            text = (f"Saved as <code class=\"mono\">{esc(out_name)}</code> in the station output folder."
                    if ok else "The encoder exited with an error. The log is below.")
            self.respond(message_page("WISE\u00b2 Clipper \u2013 " + ("Render complete" if ok else "Render failed"),
                                      "Render complete" if ok else "Render failed", text, extra), 200 if ok else 500)
        except subprocess.TimeoutExpired:
            self.respond(message_page("Render timed out", "Render timed out", "The encoder ran past 15 minutes."), 504)
        finally:
            LOCK.release()

    def log_message(self, fmt: str, *args) -> None:
        super().log_message(fmt, *args)


if __name__ == "__main__":
    for folder in ("input", "output", "inbox", "clips", "archive", "logs", "review", "public", "cache"):
        (BASE / folder).mkdir(parents=True, exist_ok=True)
    http.server.ThreadingHTTPServer((BIND_HOST, BIND_PORT), Handler).serve_forever()
