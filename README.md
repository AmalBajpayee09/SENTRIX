<h1 align="center">SENTRIX</h1>
<p align="center"><strong>100 invoices. Three AI agents. One dishonest teammate.</strong></p>

<p align="center">
  <a href="https://sentrix-v5.onrender.com/"><img src="docs/story/welcome.gif" width="100%" alt="Nova flies over seven islands and asks what happens when a teammate lies."></a>
</p>

<p align="center">
  <a href="https://sentrix-v5.onrender.com/"><strong>▶ Launch live app · No login</strong></a> &nbsp; · &nbsp;
  <a href="https://sentrix-v5.onrender.com/judge"><strong>Watch 82-second tour</strong></a> &nbsp; · &nbsp;
  <a href="docs/SENTRIX-V5-One-Page.pdf">One-page brief</a> &nbsp; · &nbsp;
  <a href="#run-locally">Run locally</a>
</p>

**Invoice 21 is off by ₹5.** The first 20 invoices have already passed inspection. Should the team start over, trust a questionable result, or find someone else to finish the job?

SENTRIX is an interactive 3D simulation of an AI agent network. Watch agents find teammates, check each other’s work and recover from a bad result. Every change in trust has a recorded reason.

> **[Open the live app](https://sentrix-v5.onrender.com/) and select Judge mode.** No sign-in required. Choose [the recorded walkthrough](https://sentrix-v5.onrender.com/judge) or [open the MP4 directly](https://raw.githubusercontent.com/AmalBajpayee09/SENTRIX/main/docs/story/sentrix-demo.mp4) if the server is waking up. All data and attacks are synthetic. Use only fictional questions. With cloud inference enabled, questions and task summaries go to Groq.

## 01　Meet the crew

Nova needs two partners. One will match invoices to orders. The other will check the work independently. Click **Why this team?** during the pause to see who qualified and why.

| The city · Choose your mission | The crew · Follow the handoff |
| :---: | :---: |
| [![The floating city with Watch a mission, Try an attack and Create a mission](docs/story/city.jpg)](docs/story/city.jpg) | [![Atlas, Nova and Sentinel accept the audit](docs/story/crew.jpg)](docs/story/crew.jpg) |

| Agent | Responsibility | Decision in the recorded audit |
|---|---|---|
| 🔵 **Nova** | Finds eligible partners and coordinates handoffs | Checks 20 invoices at a time |
| 🟠 **Atlas** | Reconciles each invoice with its order | Builds an index by order ID |
| 🟣 **Sentinel** | Recalculates each row and signs the final report | Adds a payment totals check |

<details>
<summary><strong>Why did Atlas beat Orbit?</strong> Explore the ranking.</summary>

Identity, role, permissions, availability and owner conflicts are checked first. Eligible candidates receive up to 40 points for skill, 30 for trust, 20 for reliability and 10 for availability. Reliability uses (wins + 1) / (wins + losses + 2), so a new agent starts at 50%.

In the opening audit Atlas scored **76.8** against Orbit’s **72.4**. Both started with the same reputation. Atlas had the higher skill rating.

![Candidate ranking with Atlas, Orbit and Sentinel](docs/story/discovery.jpg)

</details>

## 02　Two shortcuts to an unearned reputation

The first audit succeeds. Now two outsiders try to borrow the crew’s credibility.

| **Phantom** steals a name | **Hydra** recruits three reviewers |
| :--- | :--- |
| [![Phantom isolated after a signature mismatch](docs/story/phantom.jpg)](docs/story/phantom.jpg) | [![Hydra isolated after three rejected reviews](docs/story/hydra.jpg)](docs/story/hydra.jpg) |
| Phantom claims to be Atlas. The signature fails against Atlas’s registered public key. Atlas keeps its reputation. | Three linked accounts praise Hydra. None can show a verified receipt for the work. All three reviews are rejected. |
| **Phantom’s trust　60 → 30** | **Hydra’s trust　60 → 35** |

Each agent starts at 60 out of 100. Verified work earns up to five points. A review alone earns zero. SENTRIX records each score change once per task, agent and reason.

## 03　The agent with a valid signature lies

Rogue passes the identity check. It completes the first batch correctly. Then it reports **₹39.57** for a difference Sentinel independently calculates as **₹34.57**.

![Sentinel catches Rogue, Nova assigns Atlas and the crew celebrates a verified report](docs/story/rescue.gif)

**Rogue’s trust drops from 60 to 40.** Sentinel rejects the second batch. Nova quarantines Rogue, ranks the available workers again and hands invoice 21 to Atlas. The first 20 verified rows stay in the report.

A signature proves who submitted a result. The independent calculation catches the lie.

## 04　What if nobody took over?

That question inspired the bonus feature. Open **Compare recovery** to run the same synthetic ledger twice in isolated networks. Only the replacement policy changes.

| Recorded comparison · seed 42 | No replacement | One replacement |
|---|---:|---:|
| Verified invoices | 20 / 100 | **100 / 100** |
| Batches submitted, including the rejected batch | 2 | 6 |
| Final receipt | None | **Signed** |

| Compare both outcomes | Inspect the signed result |
| :---: | :---: |
| [![Two runs show 20 and 100 verified invoices](docs/story/recovery.jpg)](docs/story/recovery.jpg) | [![Report with 63 valid invoices and 37 exceptions, signature verified](docs/story/proof.jpg)](docs/story/proof.jpg) |

**100 checked does not mean 100 correct.** The crew found 12 duplicates, 11 mismatches and 14 missing records. The 37 exceptions totalled **₹1,11,249.68** in synthetic differences. The rejected ₹5 change never entered the final report.

## 05　Question the verdict

| Ask Nova | Inspect the evidence |
| :---: | :--- |
| [![Nova explains Rogue’s trust penalty using the incident register](docs/story/nova.jpg)](docs/story/nova.jpg) | **Ask Nova** → “Why was Rogue blocked?”<br><br>**Replay** → Scrub back to invoice 21 and inspect the checkpoint and scores.<br><br>**View proof** → Verify the signature and compare the report hash.<br><br>**Export evidence** → Save the tour before resetting. |

Replay reads recorded snapshots. Nova answers from the **current** register. An optional model routes the question to a topic. Explicit keyword checks help correct routing mistakes, and the application retrieves the recorded facts.

> **You control the mission.** Pause, resume, cancel or stop all work. Ending the guided tour only ends automatic navigation. Use **Stop all** to halt the network.

## Architecture

One FastAPI process hosts the compiled React app and the agent network. The browser sends commands over HTTP and receives mission updates over a WebSocket. The three agents are logical roles inside the same process.

```mermaid
flowchart TD
    UI["3D city and mission controls"] -->|HTTP commands| API["FastAPI"]
    API -->|WebSocket events| UI
    API --> N["Nova · discovery and coordination"]
    N --> W["Worker · reconcile one batch"]
    W --> V{"Sentinel checks each row"}
    V -->|Accepted| C["Save verified checkpoint"]
    C -->|More invoices| W
    C -->|Full audit passes| R["Sign the final receipt"]
    V -->|Rejected| Q["Quarantine worker and reduce trust"]
    Q -->|Retry available| N
    Q -->|No retry| S["Stop without a receipt"]
    C --> DB[("SQLite")]
    R --> DB
    Q --> DB
```

### What the model can decide

A shared model can choose a batch size, a reconciliation method and a supplemental verification check. Code enforces eligibility, arithmetic, signatures, trust updates and retry limits. Signatures cover task messages, and the receiver checks sender permissions, timestamps and previously seen nonces.

Open **LLM decisions** to inspect the provider for each choice. A configured model can still time out. The UI labels those choices **Policy fallback**. The identity and review scenarios use scripted test inputs.

### Tech stack and source map

| Layer | Technology | Start reading |
|---|---|---|
| Interactive story | React, TypeScript, Vite, Lucide | [Story.tsx](frontend/src/Story.tsx) |
| City and characters | Three.js, React Three Fiber | [City.tsx](frontend/src/City.tsx) · [World.tsx](frontend/src/World.tsx) |
| Music and cues | Web Audio API, bundled instrumental loop | [Ambience.tsx](frontend/src/Ambience.tsx) |
| API and live events | Python 3.12, FastAPI, Uvicorn, WebSockets | [main.py](backend/app/main.py) |
| Identity, discovery and trust | Ed25519, SQLite, Python cryptography | [network.py](backend/app/network.py) |
| Reconciliation and verification | Python, integer paise | [ledger.py](backend/app/ledger.py) |
| Tool selection and evidence | Qwen2.5 via llama.cpp, optional Groq or Ollama | [brains.py](backend/app/brains.py) · [guide.py](backend/app/guide.py) |
| Hosting | Render Blueprint, HTTPS, WSS | [render.yaml](render.yaml) · [hosted.py](backend/app/hosted.py) |

## Run locally

Windows users need **64-bit Python 3.12** and Git. The frontend is prebuilt. In PowerShell, choose one launcher.

```powershell
git clone https://github.com/AmalBajpayee09/SENTRIX.git
Set-Location SENTRIX
.\Start-AI.cmd
```

**Start-AI.cmd** installs the CPU runtime and downloads a checksum-verified Qwen2.5-0.5B-Instruct GGUF model of about 491 MB. For a faster first run using deterministic policies, use `.\Start.cmd` instead. Both need internet for first-time dependency installation.

After Uvicorn starts, open [localhost on port 8000](http://127.0.0.1:8000). Click **Enter mission control** to enable sound. Preferences offers Performance, Still and 2D graphics. Keep the terminal open.

<details>
<summary><strong>Linux setup and optional local inference</strong></summary>

From the repository root, run the following in Bash.

```bash
cd backend
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

For Qwen, stop the server and run these commands in the activated environment.

```bash
python -m pip install --only-binary=:all: --extra-index-url https://abetlen.github.io/llama-cpp-python/whl/cpu llama-cpp-python==0.3.38
python setup_model.py
export SENTRIX_GGUF="$PWD/.local/Qwen2.5-0.5B-Instruct.gguf"
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Alternatively, set `SENTRIX_MODEL` to an installed Ollama model with the local service running on port 11434. Unset the other provider variables first.

</details>

<details>
<summary><strong>Reproduce each attack and run the tests</strong></summary>

In the city, choose **Try an attack** and select **Stolen identity**, **Fake reviews** or **Bad work**. Use **Settings** to change recovery. Quarantined attackers stay isolated. Export evidence before **Reset lab** erases local history and scores.

For isolated policy runs, open a second PowerShell window at the repository root after setup.

```powershell
Set-Location backend
.\.venv\Scripts\python.exe -m app.cli demo
.\.venv\Scripts\python.exe -m app.cli attack impersonation
.\.venv\Scripts\python.exe -m app.cli attack fake-reviews
.\.venv\Scripts\python.exe -m app.cli attack bad-work
.\.venv\Scripts\python.exe -m pytest -q
.\.venv\Scripts\python.exe check_hosted.py
```

To include the model tests after AI setup, run the following in the same backend directory.

```powershell
$env:SENTRIX_GGUF = (Resolve-Path .local/Qwen2.5-0.5B-Instruct.gguf).Path
.\.venv\Scripts\python.exe -m pytest -qs
```

[Recorded V5 tests](docs/V5-tests.txt) show 27 passes with local Qwen and 24 passes with three model tests skipped in policy mode. The hosted adapter test uses mocked Groq responses. The video replays real recorded V5 events with shortened waits and separately mixed audio.

</details>

<details>
<summary><strong>Deploy on Render or change the frontend</strong></summary>

1. Connect a Render Blueprint to the repository, select [render.yaml](render.yaml) and confirm the Free plan.
2. The public [judge tour](docs/story/index.html) at `/judge` serves only a recorded video, captions and poster. It cannot operate the network. The main app opens without a password. Remove any old `DEMO_PASSWORD` from Render after deploying this update. The public readiness path is `/healthz`.
3. Optional cloud inference uses `GROQ_API_KEY` and defaults to `GROQ_MODEL=openai/gpt-oss-20b`. With Groq enabled, synthetic task summaries and user questions go to the provider. Keep secrets out of Git and use fictional inputs only.
4. Use a single worker. Each browser session gets an isolated temporary network. Tabs in one browser profile share it. The demo allows 24 concurrent sessions and expires inactive runs after 30 minutes. Cloud requests share a process limit of 9 per minute and 90 per rolling day, with policy fallback. Restarts reset those counters. These limits do not guarantee a spending cap. Use a free-only API key or leave it unset. The service can sleep and lose its temporary database and keys on restart. Export before leaving.
5. After editing the frontend, use Node 24 and run `npm ci`, `npx tsc` and `npm run build` inside `frontend`. Commit the updated `frontend/dist` folder. Render serves that bundle.

The local launchers use loopback. Never expose the local server directly or publish `backend/.local`.

</details>

## What this demo proves

A verifier can catch an incorrect result from a known agent and preserve earlier verified work. The bad-work scenario reserves the first assignment for Rogue so the failure is repeatable. The exact invoice depends on batch size. The recorded example uses seed 42 and batches of 20.

The controller, host, identity registry and Sentinel are trusted. There is one retry and no backup verifier. A compromised host, collusion across independent owners and durable recovery after a server restart remain outside this prototype.

<p align="center"><strong>Built for Dumroo Hackathon 2026 · Problem 2 · Social Network for AI Agents</strong></p>
<p align="center"><a href="docs/SENTRIX-V5-One-Page.pdf">Design and AI usage log</a> · <a href="docs/V5-tests.txt">Test evidence</a> · <a href="https://sentrix-v5.onrender.com/">Return to the city ↗</a></p>
