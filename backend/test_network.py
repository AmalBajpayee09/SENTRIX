import pytest
from app.network import Network, digest


@pytest.fixture
def n(tmp_path):
    return Network(tmp_path)


def finish(n):
    for i in range(200):
        if n.s["status"] != "Running":
            return n.s
        n.step()
    assert False


@pytest.mark.parametrize(
    "mode", ["mission", "impersonation", "fake-reviews", "bad-work"]
)
def test_run(n, mode):
    n.start(mode)
    s = finish(n)
    if mode in ("mission", "bad-work"):
        assert s["status"] == "Verified" and len(s["report"]) == 100
        assert len(set(s["team"])) == 3
        r = s["receipts"][0]
        assert n.valid_receipt(r) and r["body"]["output"] == digest(s["report"])
        r["body"]["rows"] = 12
        assert not n.valid_receipt(r)
        if mode == "bad-work":
            assert s["incidents"][0]["after"] == 40 and any(
                "row 25" in e["detail"] for e in s["events"]
            )
    else:
        assert s["status"] == "Blocked" and s["incidents"][0]["after"] == (
            30 if mode == "impersonation" else 35
        )
        assert s["agents"]["Atlas"]["score"] == 60 and not s["reviews"]


def test_replay(n):
    n.start()
    x = n.envelope("Nova", "Atlas", "plan", {})
    assert not n.check(x) and n.check(x) == "Replay"
    x["body"]["payload"] = 3
    assert n.check(x) == "Signature mismatch"


def test_rank(n):
    n.start()
    assert n.rank("work") == "Atlas"
    n.s["agents"]["Atlas"]["score"] = 5
    assert n.rank("work") == "Orbit"
    n.s["agents"]["Orbit"]["permissions"] = []
    assert n.rank("work") == "Atlas"


def test_bounded(n):
    n.start("bad-work", heal=False)
    assert finish(n)["status"] == "Rejected" and not n.s["receipts"]


def test_stop(n):
    n.start()
    n.step()
    n.s["halt"] = True
    n.close("Stopped")
    n.step()
    assert not n.s["scores"]
    with pytest.raises(ValueError):
        n.start()


def test_review(n):
    n.start()
    s = finish(n)
    task = s["task"]
    n.start()

    def attempt():
        return n.review(
            n.envelope("Atlas", "Nova", "review", dict(target="Nova", task=task))
        )

    assert not attempt() and attempt() == "Duplicate"


@pytest.mark.parametrize("size,seed", [(4, 0), (26, 42), (500, 52)])
def test_compare(size, seed, n):
    n.start(size=size, seed=seed)
    assert finish(n)["checkpoint"] == size


def test_no_worker(n):
    for k in ("Atlas", "Orbit"):
        n.s["agents"][k]["state"] = "Suspended"
    n.start()
    assert finish(n)["status"].startswith("Review required")


def test_reward_once(n):
    n.start()
    finish(n)
    n.adjust("Nova", 5, "Verified work")
    assert n.s["agents"]["Nova"]["score"] == 65


def test_controls(tmp_path, monkeypatch):
    monkeypatch.setenv("SENTRIX_HOME", str(tmp_path))
    monkeypatch.delenv("SENTRIX_MODEL", raising=False)
    from fastapi.testclient import TestClient
    from app.main import app

    with TestClient(app, base_url="http://127.0.0.1", headers={"X-Sentrix": "local"}) as c:
        assert c.post("/api/run", json={}).status_code == 200
        for op in ("pause", "resume", "stop"):
            assert c.post("/api/control/" + op).status_code == 200
        assert c.post("/api/run", json={}).status_code == 409
        assert c.get("/api/state").json()["halt"]
        assert c.post("/api/control/clear").status_code == 200
        assert c.post("/api/control/reset").status_code == 200
