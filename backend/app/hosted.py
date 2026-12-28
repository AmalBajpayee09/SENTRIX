"""One isolated, ephemeral synthetic network per Render browser session."""

import asyncio, os, secrets, tempfile, time
from collections import deque
from pathlib import Path
from fastapi import Request
from fastapi.responses import FileResponse, PlainTextResponse
from .network import Network

STORY = Path(__file__).resolve().parents[2] / "docs" / "story"
PUBLIC_TOUR = {
    "/judge": STORY / "index.html",
    "/judge/film.mp4": STORY / "sentrix-demo.mp4",
    "/judge/poster.jpg": STORY / "city.jpg",
    "/judge/captions.vtt": STORY / "captions.vtt",
}

HOST = os.getenv("RENDER_EXTERNAL_HOSTNAME", "").lower()

if os.getenv("RENDER") and not HOST:
    raise RuntimeError("Missing RENDER_EXTERNAL_HOSTNAME")

COOKIE = "__Host-sentrix-demo"
visits = {}
pending = {}
MAX_VISITS = 24
IDLE = 30 * 60


class Visit:
    def __init__(self, advance):
        self.last = time.monotonic()
        self.sockets = 0
        self.folder = tempfile.TemporaryDirectory(prefix="sentrix-")
        self.network = Network(self.folder.name)
        self.runner = asyncio.create_task(advance(self.network))
        self.posts = deque()
        self.compares = deque()

    async def close(self):
        self.runner.cancel()
        await asyncio.gather(self.runner, return_exceptions=True)
        self.network.db.close()
        self.folder.cleanup()


def find(req):
    token = req.cookies.get(COOKIE, "")
    if (
        token in pending
        and req.url.path in ("/live", "/api/health", "/api/state")
        and len(visits) < MAX_VISITS
    ):
        pending.pop(token, None)
        visits[token] = Visit(req.app.state.advance)
    return visits.get(token)


def limit(queue, count, window):
    now = time.monotonic()
    while queue and now - queue[0] >= window:
        queue.popleft()
    if len(queue) >= count:
        return False
    queue.append(now)
    return True


async def shutdown():
    pending.clear()
    while visits:
        _, visitor = visits.popitem()
        await visitor.close()


async def reaper():
    while True:
        await asyncio.sleep(30)
        for key, issued in list(pending.items()):
            if time.monotonic() - issued > 180:
                pending.pop(key, None)
        for token, v in list(visits.items()):
            if time.monotonic() - v.last > IDLE:
                visits.pop(token, None)
                await v.close()


async def gate(req: Request, call_next):
    # Exact allowlist. The tour never reads agent state or calls an LLM.
    if req.method in {"GET", "HEAD"} and req.url.path in PUBLIC_TOUR:
        return FileResponse(
            PUBLIC_TOUR[req.url.path],
            headers={
                "X-Content-Type-Options": "nosniff",
                "Referrer-Policy": "no-referrer",
                "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; media-src 'self'; img-src 'self'; frame-ancestors 'none'",
            },
        )

    if not HOST or req.url.path == "/healthz":
        return await call_next(req)
    if req.headers.get("host", "").lower() != HOST:
        return PlainTextResponse("Wrong host", 400)
    visit = find(req)
    if req.url.path in ("/", "/index.html") and req.method == "GET":
        if not visit:
            if len(visits) >= MAX_VISITS:
                return PlainTextResponse(
                    "All mission slots are busy. Watch the tour at /judge or try again shortly.",
                    503,
                    headers={"Retry-After": "60"},
                )
            token = secrets.token_urlsafe(32)
            if len(pending) >= 512:
                pending.pop(next(iter(pending)))
            pending[token] = time.monotonic()
        else:
            token = req.cookies[COOKIE]
        if visit:
            visit.last = time.monotonic()
        res = await call_next(req)
        res.headers["Cache-Control"] = "private, no-store"
        res.headers["X-Frame-Options"] = "DENY"
        res.set_cookie(
            COOKIE, token, secure=True, httponly=True, samesite="lax", path="/"
        )
        return res
    if req.url.path.startswith("/api/"):
        if not visit:
            return PlainTextResponse("Reload the page to start a session", 401)
        if req.method == "POST":
            if (
                req.headers.get("origin") != "https://" + HOST
                or req.headers.get("x-sentrix") != "local"
            ):
                return PlainTextResponse("Origin rejected", 403)
            length = req.headers.get("content-length", "")
            if not length.isdecimal() or len(length) > 6 or int(length) > 16384:
                return PlainTextResponse("Invalid request size", 413)
            if not limit(visit.posts, 45, 60) or (
                req.url.path == "/api/compare" and not limit(visit.compares, 4, 60)
            ):
                return PlainTextResponse("Take a short break", 429)
        visit.last = time.monotonic()
        req.state.visit = visit
        res = await call_next(req)
        res.headers["Cache-Control"] = "private, no-store"
        return res
    return await call_next(req)
