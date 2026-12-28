"""Run separately with python check_hosted.py. Uses synthetic data and a mock cloud response."""

import os, tempfile, secrets, asyncio
from unittest.mock import patch
from fastapi.testclient import TestClient
import httpx

host = "demo.onrender.com"
origin = "https://" + host
folder = tempfile.TemporaryDirectory()
os.environ.update(RENDER_EXTERNAL_HOSTNAME=host, SENTRIX_HOME=folder.name)
for var in ("SENTRIX_GGUF", "GROQ_API_KEY", "DEMO_PASSWORD"):
    os.environ.pop(var, None)
from app.main import app, hosted
from app import brains, guide

headers = {"origin": origin, "x-sentrix": "local"}
with TestClient(app, base_url=origin) as c:
    assert c.get("/healthz").status_code == 200
    assert c.get("/api/state").status_code == 401
    assert c.get("/judge").status_code == 200
    page = c.get("/")
    assert 'id="root"' in page.text and "password" not in page.text
    assert "HttpOnly" in page.headers["set-cookie"]
    first = c.cookies[hosted.COOKIE]
    assert c.get("/api/state").json()["status"] == "Ready"
    assert (
        c.post(
            "/api/run", json={}, headers={**headers, "origin": "https://bad.example"}
        ).status_code
        == 403
    )
    with c.websocket_connect(
        "wss://" + host + "/live",
        headers={"origin": origin, "cookie": hosted.COOKIE + "=" + first},
    ) as w:
        assert w.receive_json()["status"] == "Ready"
        assert (
            c.post("/api/run", json={"ai": False}, headers=headers).status_code == 200
        )
        assert w.receive_json()["status"] == "Running"
        c.cookies.clear()
        assert c.get("/").status_code == 200 and c.cookies[hosted.COOKIE] != first
        assert c.get("/api/state").json()["status"] == "Ready"
        assert c.post("/api/control/stop", json={}, headers=headers).status_code == 200
        assert c.get("/api/state").json()["halt"]
        c.cookies.clear()
        c.cookies.set(hosted.COOKIE, first)
        assert not c.get("/api/state").json()["halt"]
        assert c.get("/api/state").json()["status"] == "Running"
    print(
        "PASS password-free entry, two isolated visitors, origin checks, WSS, stop isolation and tour"
    )
assert not hosted.visits
os.environ["GROQ_API_KEY"] = secrets.token_hex()


async def post(self, url, **kw):
    assert url.startswith("https://api.groq.com/")
    return httpx.Response(
        200,
        json={"choices": [{"message": {"content": label}}]},
        request=httpx.Request("POST", url),
    )


with patch.object(httpx.AsyncClient, "post", post):
    label = "balanced"
    assert asyncio.run(brains.choose("plan", "Nova", "100 invoices"))[1].startswith(
        "LLM"
    )
    label = "incident"
    assert asyncio.run(guide.topic("Why was Rogue blocked?"))[0] == "incident"
    label = "not valid"
    assert asyncio.run(brains.choose("plan", "Nova", "test"))[1].startswith(
        "Policy fallback"
    )
    print("PASS mocked Groq action, question and invalid response fallback")

folder.cleanup()
