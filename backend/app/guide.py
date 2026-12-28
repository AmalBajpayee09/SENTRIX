"""Read-only evidence retrieval. The model selects a topic, never a score."""

import asyncio
import os
import tempfile
from pathlib import Path
import httpx
import json
from . import brains
from .network import Network

TOPICS = {
    "selection": "choose, selected, picked, highest rank, partner, why Atlas",
    "trust": "trust, score, reputation, points, rating",
    "incident": "blocked, attack, isolated, wrong, fake, impersonation, rogue",
    "recovery": "recover, resume, checkpoint, replacement, retry",
    "audit": "invoice, exceptions, report, results, money, difference",
    "tool": "tool, model, llm, decision, technique, scan, index",
    "identity": "who, role, allowed, permissions, owner, skill",
    "safety": "stop, cancel, pause, fails, failure, offline, unavailable",
    "other": "unrelated, unknown",
}


def checked_route(question, choice):
    # Correct ambiguous predictions from small local models with explicit terms.
    q = question.lower()
    for label, terms in (
        (
            "safety",
            ("sentinel fails", "if sentinel", "stop all", "pause", "unavailable"),
        ),
        ("recovery", ("recover", "took over", "resum", "checkpoint")),
        (
            "selection",
            (
                "chosen",
                "chose atlas",
                "selected",
                "select atlas",
                "picked",
                "ranking",
                "why atlas",
                "choose atlas",
            ),
        ),
        ("trust", ("trust", "score", "reputation", "points")),
        ("incident", ("blocked", "isolated", "quarantin", "fake review", "impersonat")),
        ("audit", ("how many invoices", "discrepanc", "exceptions")),
    ):
        if any(t in q for t in terms):
            return label
    return choice


def related(question):
    q = question.lower()
    return checked_route(
        question,
        max(
            TOPICS,
            key=lambda k: (
                sum(len(x) for x in TOPICS[k].split(", ") if x in q)
                if k != "other"
                else 1
            ),
        ),
    )


async def topic(question):
    fallback = related(question)
    if not brains.available():
        return fallback, "Local rules"
    prompt = (
        "Route the question to one topic only. "
        + "\n".join(k + " = " + v for k, v in TOPICS.items())
        + "\nQuestion: "
        + question
        + "\nTopic:"
    )
    try:
        path = os.getenv("SENTRIX_GGUF")
        if path and Path(path).is_file():
            choice = await asyncio.wait_for(
                asyncio.to_thread(brains.infer, path, prompt, list(TOPICS)), 35
            )
        elif os.getenv("GROQ_API_KEY"):
            choice = await brains.cloud_choice(prompt, list(TOPICS))
        else:
            async with httpx.AsyncClient(timeout=30, trust_env=False) as c:
                r = await c.post(
                    "http://127.0.0.1:11434/api/generate",
                    json={
                        "model": brains.available(),
                        "stream": False,
                        "prompt": prompt,
                        "format": {"type": "string", "enum": list(TOPICS)},
                    },
                )
                choice = json.loads(r.json()["response"])
        if choice in TOPICS:
            return checked_route(question, choice), "LLM · " + brains.available()
    except Exception:
        pass
    return fallback, "Policy fallback"


def evidence(s, name, question, kind):
    q = question.lower()
    target = next((n for n in s["agents"] if n.lower() in q), name)
    a = s["agents"][target]
    source = "Agent register"
    if kind == "selection":
        group = next(
            (
                g
                for g in reversed(s["ranking"])
                if g["role"] == ("verify" if target == "Sentinel" else "work")
            ),
            None,
        )
        if not group:
            return "Run an audit to see candidate scores.", "No ranking"
        qualified = [r for r in group["candidates"] if not r["reason"]]
        if not qualified:
            return "No candidate met all requirements.", "Discovery"
        text = (
            "Nova assigned the highest eligible score: "
            + ", ".join(f'{r["name"]} {r["score"]}' for r in qualified)
            + ". Skill counts for 40 points, trust 30, reliability 20 and availability 10."
        )
        source = "Current discovery ranking"
    elif kind == "trust":
        x = next((v for v in reversed(s["scores"]) if v["name"] == target), None)
        text = (
            f'{target} has {a["score"]}/100. '
            + (
                f'Last change: {x["before"]} → {x["after"]} ({x["why"]}).'
                if x
                else "No score change yet."
            )
            + " A verified task earns up to 5 points. Reviews alone earn none."
        )
        source = "Trust log"
    elif kind == "incident":
        x = next(
            (
                v
                for v in reversed(s["incidents"])
                if v["name"] == target or not any(n.lower() in q for n in s["agents"])
            ),
            None,
        )
        text = (
            f'{x["name"]} was isolated. {x["reason"]}. Trust went from {x["before"]} to {x["after"]}.'
            if x
            else "No matching incident was recorded."
        )
        source = "Incident register"
    elif kind == "recovery":
        ev = next(
            (e for e in reversed(s["events"]) if e["title"].startswith("Recovery")),
            None,
        )
        text = (
            ev["title"]
            + ". "
            + ev["detail"]
            + ". Already checked invoices stayed in the report."
            if ev
            else "No replacement yet. With recovery enabled, Nova can retry once, from the last verified batch."
        )
        source = "Handoff log and retry policy"
    elif kind == "audit":
        text = f'{s["checkpoint"]} invoices checked. {sum(r["issue"]!="valid" for r in s["report"])} exceptions. Difference ₹{sum(r["delta"] for r in s["report"])/100:,.2f}. Status: {s["status"]}.'
        source = "Current synthetic ledger"
    elif kind == "tool":
        ev = next(
            (
                e
                for e in reversed(s["events"])
                if e["actor"] == target and e["title"] == "Tool selected"
            ),
            None,
        )
        text = (
            f'{target} chose {ev["detail"]}.'
            if ev
            else f"No model tool choice recorded for {target}."
        )
        source = "Decision log"
    elif kind == "identity":
        text = f'{target} belongs to {a["owner"]}. Status: {a["state"]}. Permissions: {", ".join(a["permissions"]) or "none"}.'
    elif kind == "safety":
        text = "Stop all prevents new work until cleared. If Sentinel is unavailable, the audit cannot be certified. No backup verifier is configured."
        source = "Control policy"
    else:
        text = "I can explain agent selection, tools, scores, incidents, recovery or the audit. Try “Why was Rogue blocked?”"
        source = "Scope"
    return text, source


def compare(seed, size, batch):
    results = []
    with tempfile.TemporaryDirectory() as folder:
        for heal in (False, True):
            n = Network(Path(folder) / str(heal))
            try:
                n.start(
                    "bad-work",
                    seed=seed,
                    size=size,
                    heal=heal,
                    planning=(batch, "Local policy", "Paired run"),
                )
                while n.s["status"] == "Running":
                    n.step()
                results.append(
                    dict(
                        heal=heal,
                        checked=n.s["checkpoint"],
                        status=n.s["status"],
                        attempts=sum(
                            e["title"] == "Artifact submitted" for e in n.s["events"]
                        ),
                        input=n.s["contract"]["input"],
                        signed=bool(n.s["receipts"])
                        and n.valid_receipt(n.s["receipts"][-1]),
                    )
                )
            finally:
                n.db.close()
    return results
