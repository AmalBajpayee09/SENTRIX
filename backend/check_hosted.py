"""Run separately with python check_hosted.py. Uses synthetic data and a mock cloud response."""

import os, tempfile, secrets, asyncio
from unittest.mock import patch
from fastapi.testclient import TestClient
import httpx

host = "demo.onrender.com"
origin = "https://" + host
folder = tempfile.TemporaryDirectory()
password = secrets.token_urlsafe()
os.environ.update(
    RENDER_EXTERNAL_HOSTNAME=host, DEMO_PASSWORD=password, SENTRIX_HOME=folder.name
)
os.environ.pop("SENTRIX_GGUF", None)
os.environ.pop("GROQ_API_KEY", None)
from app.main import app, net
from app import brains, guide

with TestClient(app, base_url=origin) as c:
    assert c.get("/healthz").status_code == 200
    assert c.get("/api/state").status_code == 401
    assert "Demo password" in c.get("/").text
    assert (
        c.post(
            "/login", headers={"origin": origin}, data={"password": "wrong"}
        ).status_code
        == 401
    )
    assert (
        'id="root"'
        in c.post(
            "/login", headers={"origin": origin}, data={"password": password}
        ).text
    )
    assert c.get("/api/state").status_code == 200
    assert (
        c.post(
            "/api/run",
            json={},
            headers={"origin": "https://bad.example", "x-sentrix": "local"},
        ).status_code
        == 403
    )
    with c.websocket_connect(
        "wss://" + host + "/live",
        headers={"origin": origin, "cookie": "sentrix=" + c.cookies["sentrix"]},
    ) as w:
        assert w.receive_json()["status"] == "Ready"
        assert (
            c.post(
                "/api/run",
                json={"ai": False},
                headers={"origin": origin, "x-sentrix": "local"},
            ).status_code
            == 200
        )
        assert w.receive_json()["status"] == "Running"
    print("PASS hosted access, static UI, origin, secure websocket and launch")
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
net.db.close()
folder.cleanup()
