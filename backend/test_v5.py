import asyncio, pytest
from app import guide, brains
from app.network import Network


def test_comparison():
    off, on = guide.compare(42, 100, 20)
    assert off["checked"] == 20 and on["checked"] == 100 and on["input"] == off["input"]
    assert on["signed"] and not off["signed"]


def test_timetravel(tmp_path):
    n = Network(tmp_path)
    n.start("bad-work")
    while n.s["status"] == "Running":
        n.step()
    s = n.s
    blocked = next(e for e in s["events"] if e["title"].startswith("Blocked"))
    assert blocked["snapshot"]["checkpoint"] == 25
    assert blocked["snapshot"]["scores"]["Rogue"] == 40
    assert s["events"][0]["snapshot"]["scores"]["Rogue"] == 60
    assert s["tamper"]["submitted"] - s["tamper"]["expected"] == 500
    assert "Rogue" in guide.evidence(s, "Nova", "Why was Rogue blocked?", "incident")[0]


@pytest.mark.skipif(not brains.available(), reason="model required")
def test_ask_model():
    kind, via = asyncio.run(guide.topic("Why was Rogue blocked?"))
    print(kind, via)
    assert via.startswith("LLM") and kind == "incident"


@pytest.mark.parametrize(
    "question,expected",
    [
        ("Why was Atlas selected?", "selection"),
        ("Why was Rogue blocked?", "incident"),
        ("What if Sentinel fails?", "safety"),
        ("What was the last checkpoint?", "recovery"),
    ],
)
def test_question_guards(question, expected):
    assert guide.checked_route(question, "other") == expected
    assert guide.related(question) == expected
