"""Single shared, password-protected Render demo. No public write access."""

import os
import secrets
from urllib.parse import parse_qs
from fastapi import Request
from pathlib import Path
from fastapi.responses import HTMLResponse, RedirectResponse, PlainTextResponse, FileResponse

STORY = Path(__file__).resolve().parents[2] / "docs" / "story"
PUBLIC_TOUR = {
    "/judge": STORY / "index.html",
    "/judge/film.mp4": STORY / "sentrix-demo.mp4",
    "/judge/poster.jpg": STORY / "city.jpg",
    "/judge/captions.vtt": STORY / "captions.vtt",
}

HOST = os.getenv("RENDER_EXTERNAL_HOSTNAME", "").lower()
PASSWORD = os.getenv("DEMO_PASSWORD", "")
TOKEN = secrets.token_urlsafe(32)
if os.getenv("RENDER") and not HOST:
    raise RuntimeError("Missing RENDER_EXTERNAL_HOSTNAME")
if HOST and len(PASSWORD) < 16:
    raise RuntimeError(
        "Set DEMO_PASSWORD to a unique secret of at least 16 characters."
    )

LOGIN = """<!doctype html><html lang="en"><meta charset="utf-8">
<meta name=viewport content="width=device-width,initial-scale=1">
<title>SENTRIX | Judge access</title>
<style>body{background:radial-gradient(ellipse at top,#224988,#081329 75%);color:white;
display:grid;place-items:center;margin:0;min-height:100svh;font:16px system-ui}
form{background:#0b193acc;padding:32px;border-radius:24px;border:1px solid #5478a8;width:min(76vw,370px)}
b{letter-spacing:.22em;color:#75efda}p{color:#c6d7ee;line-height:1.5}
input,button{box-sizing:border-box;width:100%;border-radius:14px;padding:14px;margin-top:12px;
font:inherit;border:none}button{background:#ffdc76;cursor:pointer;font-weight:bold}</style>
<form method=post action="/login"><b>SENTRIX</b><h1>Enter mission control</h1>
<p><a href="/judge" style="color:#75efda">▶ Watch the 82-second tour without signing in</a></p><p>Shared judge demo. Use fictional data only. When Groq is enabled, task summaries and questions go to Groq.</p>
<label>Demo password<input required type=password name=password autocomplete=current-password></label>
<button>Enter the city</button></form></html>"""


def authorized(req):
    return not HOST or secrets.compare_digest(
        req.cookies.get("sentrix", "").encode(), TOKEN.encode()
    )


async def gate(req: Request, call_next):
    # Exact allowlist. The tour never reads agent state or calls an LLM.
    if req.method in {"GET", "HEAD"} and req.url.path in PUBLIC_TOUR:
        return FileResponse(PUBLIC_TOUR[req.url.path], headers={
            "X-Content-Type-Options": "nosniff",
            "Referrer-Policy": "no-referrer",
            "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; media-src 'self'; img-src 'self'; frame-ancestors 'none'",
        })
    if not HOST or req.url.path == "/healthz":
        return await call_next(req)
    if req.headers.get("host", "").lower() != HOST:
        return PlainTextResponse("Wrong host", 400)
    if req.url.path == "/login" and req.method == "POST":
        if req.headers.get("origin") != "https://" + HOST:
            return PlainTextResponse("Origin rejected", 403)
        if int(req.headers.get("content-length") or 0) > 4096:
            return PlainTextResponse("Too large", 413)
        value = parse_qs((await req.body()).decode(errors="replace")).get(
            "password", [""]
        )[0]
        if not secrets.compare_digest(value.encode(), PASSWORD.encode()):
            return HTMLResponse(
                LOGIN.replace("Demo password", "Incorrect password. Try again"), 401
            )
        response = RedirectResponse("/", 303)
        response.set_cookie(
            "sentrix", TOKEN, secure=True, httponly=True, samesite="lax", max_age=28800
        )
        return response
    if not authorized(req):
        if req.method == "GET" and req.url.path == "/":
            return HTMLResponse(LOGIN, headers={"Cache-Control": "no-store"})
        return PlainTextResponse("Sign in to the demo", 401)
    return await call_next(req)
