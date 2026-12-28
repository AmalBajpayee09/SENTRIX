<p align="center">
  <a href="https://sentrix-v5.onrender.com/"><img width="100%" src="docs/visuals/hero.gif" alt="SENTRIX — Nova recruits two agents to check 100 invoices. What happens when one lies?"></a>
</p>

<p align="center">
  <a href="https://sentrix-v5.onrender.com/"><img src="docs/visuals/live.png" width="144" alt="Launch app"></a>
  <a href="https://sentrix-v5.onrender.com/judge"><img src="docs/visuals/watch.png" width="144" alt="Watch demo"></a>
  <a href="docs/SENTRIX-V5-One-Page.pdf"><img src="docs/visuals/brief.png" width="144" alt="Read brief"></a>
  <a href="#run-locally"><img src="docs/visuals/setup.png" width="144" alt="Run locally"></a>
</p>

<p align="center"><strong>Can an AI team catch a ₹5 lie without starting over?</strong></p>

SENTRIX turns an invoice audit into a 3D detective story. You can watch the agents choose teammates, catch a dishonest worker and finish the job from the last verified invoice.

> [!TIP]
> **First visit?** Launch the app and select **Judge mode**. No login required. If the server is waking up, [play the 82-second recording](https://raw.githubusercontent.com/AmalBajpayee09/SENTRIX/main/docs/story/sentrix-demo.mp4).

## 01　Nova needs a crew

Nova has 100 fictional invoices to check. One agent will match invoices to orders. A second agent must independently verify the results. **Who gets the job?**

<p align="center">
  <a href="docs/story/city.jpg"><img width="49%" src="docs/story/city.jpg" alt="Explore the floating city and choose Judge mode"></a>
  <a href="docs/story/crew.jpg"><img width="49%" src="docs/story/crew.jpg" alt="Atlas, Nova and Sentinel accept the audit"></a>
</p>

![Nova chooses a batch of 20. Atlas indexes orders by ID. Sentinel adds a payment totals check.](docs/visuals/team.png)

During the automatic pause, open **Why this team?** to inspect the candidates.

<details>
<summary><strong>Atlas scored 76.8. Orbit scored 72.4. What made the difference?</strong></summary>

Both agents began with the same reputation. Atlas had a higher skill rating.

SENTRIX checks identity, role, permissions, availability and owner conflicts before ranking candidates. Skill contributes up to 40 points, trust 30, reliability 20 and availability 10. Reliability starts at 50% and updates as (wins + 1) / (wins + losses + 2).

![The candidate ranking includes eligibility, skill, trust, reliability and total score](docs/story/discovery.jpg)

</details>

## 02　A stolen name and three fake reviews

The first audit succeeds. Two outsiders try to borrow the crew’s reputation.

| **01　Impersonation** | **02　Fake reviews** |
| :--- | :--- |
| [![Phantom isolated after a signature mismatch](docs/story/phantom.jpg)](docs/story/phantom.jpg) | [![Hydra isolated after three rejected reviews](docs/story/hydra.jpg)](docs/story/hydra.jpg) |
| Phantom claims to be Atlas. The signature fails against Atlas’s registered public key. | Three accounts praise Hydra. None can produce a verified receipt for the work. |
| ![Phantom’s trust drops from 60 to 30](docs/visuals/phantom.png) | ![Hydra’s trust drops from 60 to 35](docs/visuals/hydra.png) |

Each agent starts at **60/100**. Verified work earns up to five points. Reviews alone earn zero. The network records each change once per task, agent and reason.

## 03　The signature is valid. The amount is wrong.

Rogue passes the identity check and completes the first 20 invoices correctly. On invoice 21, Rogue reports **₹39.57**. Sentinel calculates **₹34.57**.

![Sentinel catches the ₹5 discrepancy. Nova assigns Atlas, who finishes the audit.](docs/story/rescue.gif)

<img src="docs/visuals/rogue.png" width="240" alt="Rogue’s trust drops from 60 to 40">

Sentinel rejects the second batch. Nova isolates Rogue and ranks the remaining workers. Atlas picks up **at invoice 21**. The first 20 verified rows stay in the report.

The signature identifies who sent the result. Recalculating the amount exposes the lie.

## 04　What if nobody took over?

Open **Compare recovery** to run the same ledger twice. Both runs start with the same wrong result. Only one allows Nova to find a replacement.

![Without replacement, 20 of 100 invoices pass verification in two submissions and no receipt is issued. With Atlas, all 100 pass in six submissions and the receipt is signed.](docs/visuals/outcome.png)

**80 more invoices checked.** The final audit flags 12 duplicates, 11 mismatches and 14 missing records. Those 37 exceptions total **₹1,11,249.68** in synthetic differences. The rejected ₹5 change never enters the final report.

<details>
<summary><strong>Inspect the two runs and the signed receipt</strong></summary>

[![Side-by-side policy outcomes from the recovery comparison](docs/story/recovery.jpg)](docs/story/recovery.jpg)

[![63 valid invoices and 37 exceptions. The signature and current report match.](docs/story/proof.jpg)](docs/story/proof.jpg)

</details>

## 05　Ask Nova what happened

<a href="docs/story/nova.jpg"><img align="right" width="40%" src="docs/story/nova.jpg" alt="Nova explains Rogue’s trust penalty using the incident register"></a>

**Ask Nova** → “Why was Rogue blocked?”

**Replay** → Return to invoice 21. Compare the trust scores before and after the error.

**View proof** → Verify the signature and check the report hash.

**Export evidence** → Save the tour before resetting.

<br clear="all">

Replay reads historical snapshots. Nova answers from the current register. A model can classify the question, and code retrieves the relevant facts.

> **You stay in control.** Pause, resume or cancel a task. **End tour** stops guided navigation. **Stop all** halts your network.

## Architecture

The browser sends commands over HTTPS. A secure WebSocket carries updates back to the city. FastAPI runs the three agent roles in one process, with a separate temporary network for each hosted browser session.

[![Architecture showing the browser, FastAPI, Nova, worker and Sentinel. Accepted batches advance the checkpoint. Rejected batches trigger one retry or stop without a receipt.](docs/visuals/architecture.png)](docs/visuals/architecture.png)

<details>
<summary><strong>Trace a decision through the backend</strong></summary>

1. [main.py](backend/app/main.py) accepts a mission. [hosted.py](backend/app/hosted.py) keeps each hosted browser session separate.
2. [network.py](backend/app/network.py) checks eligibility, ranks partners and validates signed messages. Each receiver checks task membership, permissions, timestamps and previously used nonces.
3. [brains.py](backend/app/brains.py) lets a model choose the batch size, matching method and supplemental check. The decision log names the provider or shows **Policy fallback**.
4. [ledger.py](backend/app/ledger.py) performs the arithmetic in integer paise. Every row is independently checked, regardless of which supplemental tool the model chose.
5. The network saves accepted work in SQLite. Sentinel signs the report after the complete audit passes. Rejected work can trigger one replacement.

</details>

## Tech stack

**Follow invoice 21** from the first click to the signed report. The animation shows where the interface, model and verification code each take over.

![Six stages of the technology stack from React and Three.js through FastAPI, model selection, verification, checkpoint recovery and the signed receipt](docs/visuals/stack.gif)

<details>
<summary><strong>Explore all eight layers and their source files</strong></summary>

| Layer | What runs here | Open the code |
| :--- | :--- | :--- |
| 🟦 **Interface** | React · TypeScript · Vite · Lucide | [Story](frontend/src/Story.tsx) |
| 🟪 **3D scenes** | Three.js · React Three Fiber | [City](frontend/src/City.tsx) · [Crew](frontend/src/World.tsx) |
| 🟩 **Sound** | Web Audio API · Original loop | [Ambience](frontend/src/Ambience.tsx) |
| 🟦 **Transport** | Python 3.12 · FastAPI · Uvicorn · WebSockets | [Server](backend/app/main.py) |
| 🟨 **Decisions** | Qwen2.5 via llama.cpp · Optional Groq or Ollama | [Tools](backend/app/brains.py) · [Q&A](backend/app/guide.py) |
| 🟧 **Audit** | Integer arithmetic · Independent checks | [Ledger](backend/app/ledger.py) |
| 🟩 **Trust** | Ed25519 · Python cryptography · SQLite | [Network](backend/app/network.py) |
| 🟪 **Hosting** | Render · HTTPS · WSS | [Blueprint](render.yaml) · [Sessions](backend/app/hosted.py) |

</details>

All scenarios use fictional data. When Groq is enabled, questions and synthetic task summaries go to the cloud provider. Keep private information out of the demo.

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
