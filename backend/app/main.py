import asyncio, os
from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException, WebSocket, Request
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from pydantic import BaseModel, Field
from . import hosted
from .brains import available, decide
from .network import Network, Path, digest

net = Network(os.getenv("SENTRIX_HOME", ".local"))


async def advance():
    while True:
        await asyncio.sleep(1.05)
        task = net.s["task"]
        prev = len(net.s["events"])
        await decide(net)
        if len(net.s["events"]) != prev and net.s["status"] == "Running":
            await asyncio.sleep(0.95)
        if task == net.s["task"]:
            net.step()


@asynccontextmanager
async def life(app):
    runner = asyncio.create_task(advance())
    yield
    runner.cancel()


app = FastAPI(lifespan=life)
app.add_middleware(
    TrustedHostMiddleware,
    allowed_hosts=[hosted.HOST] if hosted.HOST else ["localhost", "127.0.0.1"],
)


class Run(BaseModel):
    scenario: str = "mission"
    size: int = Field(default=100, ge=4, le=500)
    seed: int = 42
    heal: bool = True
    ai: bool = True


def origin(req):
    if hosted.HOST:
        return req.headers.get("origin") == "https://" + hosted.HOST
    return (
        req.headers.get("origin", "http://" + req.headers["host"])
        == "http://" + req.headers["host"]
    )


@app.middleware("http")
async def local(req: Request, call_next):
    from fastapi.responses import Response

    if req.method == "POST" and (
        not origin(req) or req.headers.get("x-sentrix") != "local"
    ):
        return Response(status_code=403)
    return await call_next(req)


app.middleware("http")(hosted.gate)


@app.get("/healthz")
async def readiness():
    return {"ready": True}


@app.get("/api/health")
async def health():
    return {"ready": True, "model": available()}


@app.get("/api/state")
async def state():
    return net.s


@app.post("/api/run")
async def run(r: Run):
    try:
        use = bool(r.ai and available() and r.scenario in ("mission", "bad-work"))
        net.start(**r.model_dump(exclude={"ai"}), use_model=use)
    except ValueError as exc:
        raise HTTPException(409, str(exc))
    return net.s["task"]


@app.post("/api/check")
async def check(doc: dict):
    return dict(
        valid=net.valid_receipt(doc),
        matches=doc.get("body", {}).get("output") == digest(net.s["report"]),
    )


@app.post("/api/control/{action}")
async def control(action: str, name: str = ""):
    s = net.s
    if action == "stop":
        s["halt"] = True
        net.close("Stopped")
    elif action == "clear" and s["halt"]:
        s["halt"] = False
        net.close("Ready")
    elif action == "pause" and s["status"] == "Running":
        net.close("Paused")
    elif action == "resume" and s["status"] == "Paused":
        net.close("Running")
    elif action == "cancel" and s["status"] in ("Paused", "Running"):
        net.close("Cancelled")
    elif (
        action == "reset" and not s["halt"] and s["status"] not in ("Paused", "Running")
    ):
        net.reset()
    elif action in ("suspend", "quarantine", "revoke") and name in s["agents"]:
        s["agents"][name]["state"] = (
            "Quarantined" if action == "quarantine" else "Suspended"
        )
        if action == "revoke":
            s["agents"][name]["permissions"] = []
        if name in s["team"] and s["status"] in ("Paused", "Running"):
            net.close("Cancelled")
        net.event("Control", action, name)
    else:
        raise HTTPException(409, "Action unavailable")
    return True


@app.websocket("/live")
async def live(ws: WebSocket):
    if not origin(ws) or not hosted.authorized(ws):
        return await ws.close()
    await ws.accept()
    old = None
    try:
        while True:
            marker = (net.s["task"], len(net.s["events"]), net.s["status"])
            if old != marker:
                await ws.send_json(net.s)
                old = marker
            await asyncio.sleep(0.15)
    except Exception:
        return


from . import guide


class Ask(BaseModel):
    agent: str
    question: str = Field(min_length=1, max_length=260)
    ai: bool = True


@app.post("/api/ask")
async def ask(req: Ask):
    if req.agent not in net.s["agents"]:
        raise HTTPException(404, "Unknown agent")
    if req.ai and not net.s["halt"]:
        kind, via = await guide.topic(req.question)
    else:
        kind, via = guide.related(req.question), "Local rules"
    answer, source = guide.evidence(net.s, req.agent, req.question, kind)
    return dict(answer=answer, source=source, provider=via, topic=kind)


@app.post("/api/compare")
async def compare():
    if net.s["halt"] or net.s["status"] in ("Running", "Paused"):
        raise HTTPException(409, "Finish the current run or clear stop first.")
    c = net.s["contract"]
    return await asyncio.to_thread(
        guide.compare, c.get("seed", 42), c.get("size", 100), c.get("batch", 20)
    )


dist = Path(__file__).resolve().parents[2] / "frontend" / "dist"
if dist.exists():
    app.mount("/", StaticFiles(directory=dist, html=True))
