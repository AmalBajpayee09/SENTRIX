import os, asyncio, pytest
from app.network import Network
from app.brains import decide, available


@pytest.mark.skipif(not available(), reason="Local model not configured")
@pytest.mark.parametrize("scenario", ["mission", "bad-work"])
def test_model(tmp_path, scenario):
    n = Network(tmp_path)
    n.start(scenario, use_model=True)

    async def run():
        for i in range(80):
            if n.s["status"] != "Running":
                break
            await decide(n)
            n.step()

    asyncio.run(run())
    decisions = [
        (e["actor"], e["detail"])
        for e in n.s["events"]
        if e["title"] == "Tool selected"
    ]
    print(scenario, decisions)
    assert n.s["status"] == "Verified"
    assert {"Nova", "Atlas", "Sentinel"} <= {x for x, y in decisions if "LLM ·" in y}
    assert sum(r["delta"] for r in n.s["report"]) == 11124968


def test_fallback_and_stop(tmp_path, monkeypatch):
    from app import brains

    monkeypatch.setenv("SENTRIX_GGUF", __file__)

    def fail(*args):
        raise RuntimeError()

    monkeypatch.setattr(brains, "infer", fail)
    assert asyncio.run(brains.choose("work", "Atlas", "test"))[1].startswith(
        "Policy fallback"
    )
    n = Network(tmp_path)
    n.start(use_model=True)

    async def interrupted(*args):
        n.s["halt"] = True
        n.close("Stopped")
        return "balanced", "LLM"

    monkeypatch.setattr(brains, "choose", interrupted)
    asyncio.run(brains.decide(n))
    assert not n.s["choices"] and not n.s["receipts"]


def test_both_tools():
    from app.ledger import generate, indexed, reconcile, extra_check

    for seed in range(10):
        data = generate(seed, 100)
        for i in range(0, 100, 10):
            rows = indexed(data, i, i + 10)
            assert rows == reconcile(data, i, i + 10)
            assert extra_check(data, i, i + 10, rows, "totals")
            assert extra_check(data, i, i + 10, rows, "coverage")
            rows[0]["delta"] += 500
            assert not extra_check(data, i, i + 10, rows, "totals")


def test_resume_model(tmp_path, monkeypatch):
    from app import brains

    async def local(*args):
        return "balanced", "test provider"

    monkeypatch.setattr(brains, "choose", local)
    net = Network(tmp_path)
    net.start(use_model=True)
    net.close("Paused")
    asyncio.run(brains.decide(net))
    assert net.s["choices"] == {}
    net.close("Running")
    asyncio.run(brains.decide(net))
    assert net.s["choices"] == {"plan": "balanced"}
