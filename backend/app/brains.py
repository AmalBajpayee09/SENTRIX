"""Local inference with finite action sets. Models cannot authorize work."""

import asyncio, os, json, threading
from pathlib import Path
import httpx
from functools import lru_cache

OPTIONS = {
    "plan": ["balanced", "frequent", "fast"],
    "work": ["index", "scan"],
    "verify": ["totals", "coverage"],
}
GOALS = {
    "plan": "Choose checkpoints: balanced (20 rows), frequent (10 for safer recovery) or fast (25 for throughput).",
    "work": "Choose an invoice tool: index for many repeated PO identifiers or scan for sequential reconciliation.",
    "verify": "Choose one EXTRA test before the mandatory full audit: totals checks payment conservation, coverage checks exact invoice identifiers.",
}
DEFAULT = {"plan": "fast", "work": "scan", "verify": "coverage"}
LOCK = threading.Lock()


def available():
    p = os.getenv("SENTRIX_GGUF")
    if p and Path(p).is_file():
        return Path(p).name
    if os.getenv("GROQ_API_KEY"):
        return "Groq / " + os.getenv("GROQ_MODEL", "openai/gpt-oss-20b")
    return os.getenv("SENTRIX_MODEL", "")


from collections import deque
import time

cloud_calls = deque()


async def cloud_choice(prompt, options):
    # Across all visitors of the single Render process. Fallback remains visible.
    now = time.monotonic()
    while cloud_calls and now - cloud_calls[0] >= 86400:
        cloud_calls.popleft()
    if len(cloud_calls) >= 90 or (len(cloud_calls) >= 9 and now - cloud_calls[-9] < 60):
        raise RuntimeError("Demo inference budget used")
    cloud_calls.append(now)
    async with httpx.AsyncClient(timeout=25, trust_env=False) as client:
        response = await client.post(
            "https://api.groq.com/openai/v1/chat/completions",
            headers={"Authorization": "Bearer " + os.environ["GROQ_API_KEY"]},
            json={
                "model": os.getenv("GROQ_MODEL", "openai/gpt-oss-20b"),
                "messages": [
                    {
                        "role": "system",
                        "content": "Return only one label, exactly as written, without explanation. Allowed labels: "
                        + ", ".join(options),
                    },
                    {"role": "user", "content": prompt},
                ],
                "max_completion_tokens": 1024,
                "temperature": 0,
            },
        )
        response.raise_for_status()
        label = (
            response.json()["choices"][0]["message"]["content"]
            .strip()
            .strip('"')
            .lower()
        )
        if label not in options:
            raise ValueError("Invalid model label")
        return label


@lru_cache(maxsize=1)
def load(path):
    from llama_cpp import Llama

    return Llama(
        model_path=path,
        n_ctx=1024,
        n_threads=2,
        n_threads_batch=2,
        verbose=False,
        seed=42,
    )


def infer(path, prompt, options):
    from llama_cpp import LlamaGrammar

    with LOCK:
        grammar = LlamaGrammar.from_string(
            "root ::= " + " | ".join(map(json.dumps, options)), verbose=False
        )
        reply = load(path).create_chat_completion(
            messages=[dict(role="user", content=prompt)],
            grammar=grammar,
            temperature=0,
            max_tokens=12,
        )
        return reply["choices"][0]["message"]["content"].strip()


async def choose(role, name, context):
    options = OPTIONS[role]
    prompt = f"You are {name}, an invoice audit agent. {GOALS[role]} Current job: {context}. Answer with exactly one of {options}."
    try:
        path = os.getenv("SENTRIX_GGUF")
        if path and Path(path).is_file():
            answer = await asyncio.wait_for(
                asyncio.to_thread(infer, path, prompt, options), 55
            )
        elif os.getenv("GROQ_API_KEY"):
            answer = await cloud_choice(prompt, options)
        else:
            async with httpx.AsyncClient(
                base_url="http://127.0.0.1:11434", timeout=25, trust_env=False
            ) as client:
                r = await client.post(
                    "/api/generate",
                    json=dict(
                        model=available(),
                        prompt=prompt,
                        format={
                            "type": "object",
                            "properties": {
                                "action": {"type": "string", "enum": options}
                            },
                            "required": ["action"],
                        },
                        options={"temperature": 0},
                        stream=False,
                    ),
                )
                r.raise_for_status()
                answer = json.loads(r.json()["response"])["action"]
        if answer not in options:
            raise ValueError("Invalid action")
        return answer, "LLM · " + available()
    except Exception as error:
        return DEFAULT[role], "Policy fallback · " + type(error).__name__


async def decide(net):
    s = net.s
    if s["status"] != "Running" or not s.get("use_model"):
        return
    last = next(
        e for e in reversed(s["events"]) if e["title"] not in ("Paused", "Running")
    )
    stage = last["title"]
    if stage == "Mission started":
        role, name = "plan", "Nova"
    elif stage == "Team selected" or stage.startswith("Recovery ·"):
        role, name = "work", last["to"]
    elif stage == "Artifact submitted" and "verify" not in s["choices"]:
        role, name = "verify", "Sentinel"
    else:
        return
    context = f"{s['contract']['size']} invoices, {s['checkpoint']} already verified. Retry budget {s['contract']['retries']}."
    if role == "work":
        context += f" {len(set(r['po'] for r in s['data']['rows']))} distinct orders."
    if role == "verify":
        rows = last["message"]["body"]["payload"]
        context += f" First submitted batch has {len(rows)} rows and {sum(r['issue']!='valid' for r in rows)} exceptions."
    action, provider = await choose(role, name, context)
    if (
        net.s is not s
        or s["status"] != "Running"
        or s["halt"]
        or s["task"] != last["task"]
    ):
        return
    if role == "plan":
        s["contract"].update(
            batch={"fast": 25, "frequent": 10, "balanced": 20}[action],
            provider=provider,
            reason=action,
        )
    s["choices"][role] = action
    try:
        net.send(
            name,
            "Registry",
            "Tool selected",
            action + " · " + provider,
            dict(action=action, provider=provider, role=role, context=context),
        )
    except ValueError as exc:
        net.close("Review required · " + str(exc))
