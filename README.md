# SENTRIX V5 | Render demo edition

The source and compiled UI are both included. Use a new folder. The local Windows instructions below still apply. The hosted edition adds a password screen, WSS, HTTPS origin checks and optional Groq inference. Test results in docs/V5-tests.txt describe the original local Qwen build. The deployment adapter was tested with an HTTPS test client and mocked Groq responses. No live Render or Groq account was used.

## Deploy from GitHub

1. In this directory run git init -b main, git add ., git status, git commit -m "SENTRIX V5". Add your empty GitHub repository as origin and push main. Include frontend/dist and render.yaml. Keep secrets, generated keys, .local and model files out of Git.
2. At https://dashboard.render.com create a Blueprint, connect this repository and use the root render.yaml. Confirm Free plan. Enter a unique random DEMO_PASSWORD of at least 16 characters in the Render prompt. Share that demo password privately with judges only.
3. The service uses a single worker. The root URL opens the login screen. The public /healthz only reports readiness. Reload after restarts. Sessions expire after eight hours. All visitors with access control the same synthetic network. Only one user should operate the tour at a time.
4. Optional cloud inference requires GROQ_API_KEY in the Render service Environment settings. Save and redeploy. The default GROQ_MODEL is openai/gpt-oss-20b. Use a free-plan key. Groq receives tool selection prompts with synthetic counts and agent questions. Never enter private data. The API key stays on the server. Without a key, tools use local rules. A failed API request falls back to policy. Check individual decisions for the provider.
5. Run Judge mode. Check the signed proof and export evidence before resetting. Free instances sleep and local SQLite state and keys can disappear on restart. The hosted demo is for trusted reviewers only. No multi-user isolation or production access management. Use Start-AI.cmd for offline Qwen inference after installing locally.
6. To test hosted behavior offline run python check_hosted.py from backend with requirements installed. After frontend edits, run npm ci and npm run build in frontend. Commit the updated dist assets before pushing. Render serves the committed bundle.

# SENTRIX V5 | Who can you trust?

A local interactive 3D demo. Three agents audit synthetic invoices and expose dishonest work. Start with **Start-AI.cmd** on Windows with Python 3.12 x64. Leave the terminal open and visit http://127.0.0.1:8000. Use a fresh folder, stop V4 first and refresh with Ctrl+F5. **Start.cmd** is the faster rules-only alternative. The frontend is prebuilt.

## Your first flight

1. Click **Enter mission control** to enable audio or skip the opening. Browser audio needs a click or keypress. The speaker toggles sound and remembers mute. A single original 38-second instrumental loop made with Sound plays across screens, softens on alerts and pauses in hidden tabs. Preferences can read key lines using available browser voices. Use Performance on slower GPUs, Still for reduced motion or 2D without WebGL.
2. Pick **Judge mode** in the city for the full tour. It introduces Nova, Atlas and Sentinel, audits 100 records, demonstrates pause and resume, then runs three simulated attacks. During the automatic pause open **Why this team?** to inspect eligibility and scoring. Close the panel to let the tour continue. End tour exits guided progression. Cancel or Stop all separately to stop work.
3. In the flight report verify the receipt, compare recovery with the same ledger, ask Nova about Rogue and export evidence. Pick a flight to replay the sequence and scrub scores and checkpoints. Replay makes no changes. Agent questions consult the latest live register, even during replay. Export before navigating away. Tour history is held in this browser session. Reset lab erases local run history and scores and is required to reuse quarantined attackers.
4. Explore the seven islands or try **Create a mission** for a custom seed, invoice count and recovery setting. **Console** gives access to the earlier detailed controls, JSON, CSV and logs. Use one controlling browser tab. Demo identities, invoices and attacks are fixtures. Never upload real records or share backend/.local.
5. See docs/SENTRIX-V5-One-Page.pdf for design and limitations. The accompanying video replays real recorded model events in the app at edited speed with a separately mixed soundtrack. It skips repeated work and inference waits. The live tour runs at device speed.

## Windows with real local inference

Use 64-bit Python 3.12. Extract the whole ZIP into a new folder. Run Start-AI.cmd. The first launch installs the CPU runtime and downloads a 491 MB Qwen2.5-0.5B-Instruct Q4_K_M GGUF from the original Qwen Hugging Face repository. setup_model.py checks its SHA-256 before use. No weights or credentials are bundled. Allow extra time and disk space for dependencies. Open http://127.0.0.1:8000 when the terminal says Uvicorn is running. If another copy is already using port 8000, stop it first. Keep the terminal open.

Click Watch a mission. Open the decisions panel and check the provider on each row. Selected means configured. Only a decision marked LLM indicates successful inference. The local model is shared across roles with separate prompts and constrained actions. Nova picks a batch size. The selected worker picks scan or index. Sentinel adds a totals or coverage check. Mandatory independent row checks always run. The attack fixtures for identity and reviews require no inference. A temporary inference failure is marked Policy fallback. Stop blocks late output but cannot instantly terminate a running native model call.

The bundled CLI uses local policies for reproducible tests. For model-enabled tests run the following after AI setup in a PowerShell window in backend.

```powershell
$env:SENTRIX_GGUF = (Resolve-Path .local/Qwen2.5-0.5B-Instruct.gguf).Path
.\.venv\Scripts\python.exe -m pytest -qs
```

For Linux in the backend virtual environment, install requirements.txt then run:

```bash
python -m pip install --only-binary=:all: --extra-index-url https://abetlen.github.io/llama-cpp-python/whl/cpu llama-cpp-python==0.3.38
python setup_model.py
export SENTRIX_GGUF="$PWD/.local/Qwen2.5-0.5B-Instruct.gguf"
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

## Windows quick start without model

Install Python 3.12 with python on PATH. Extract the entire ZIP. Double-click Start.cmd, wait for Uvicorn to start and open http://127.0.0.1:8000 in Chrome or Edge. The first installation requires internet. Stop with Ctrl+C. If port 8000 is busy use 8010 below and open that port.

PowerShell from the extracted folder containing Start.cmd:

```powershell
Set-Location backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Linux from backend: create a Python 3.12 venv, activate it, run python -m pip install -r requirements.txt then python -m uvicorn app.main:app --host 127.0.0.1 --port 8000. Tested on Linux. Windows commands provided but untested. Always use a single worker.

## Reproduce locally

Second PowerShell in backend:

```powershell
.\.venv\Scripts\python.exe -m app.cli demo
.\.venv\Scripts\python.exe -m app.cli attack impersonation
.\.venv\Scripts\python.exe -m app.cli attack fake-reviews
.\.venv\Scripts\python.exe -m app.cli attack bad-work
.\.venv\Scripts\python.exe -m app.cli recovery
.\.venv\Scripts\python.exe -m pytest -q
```

Each CLI run uses its own temporary network. The browser persists state under backend/.local. Never share that folder. Clearing the stop latch does not restart a stopped mission. Reset lab deletes local history and resets scores, keeping local identity keys. Use a fresh SENTRIX_HOME directory for new identities. A restart interrupts any pending mission.

## Classic console walkthrough (Console button)

1. Network > Launch mission. Keep seed 42, 100 invoices. Inspect Discovery for ranking, Contract for input hash and the live feed for signed handoffs. Pause and resume.
2. Scroll down after Verified. Expect 37 exceptions and INR 111249.68. Verify signature and export JSON and CSV. Receipt verification separately checks signature and the current output hash.
3. Security lab > Impersonation > Run attack. Phantom's test transport signs the false claim. Profile score falls from 60 to 30, Atlas unaffected.
4. Fake reviews > Run attack. Three Echo accounts lack receipts. Hydra signs the solicitation and drops to 35.
5. Bad work > Run attack. Rogue initially has exclusive worker availability in this scenario. The first row of the second batch (index 25 with default rules and index 20 in the recorded Qwen run) is changed by 500 paise. Trust falls to 40. Recovery reopens the healthy worker pool. Inspect the recovery event and verified report. Disable self-healing after a reset to see rejection without replacement.
6. Trust log > click a change. Agents > suspend Atlas. Run another mission and observe Orbit. Start a fresh mission and click Stop all. Clear stop before resetting. Repeating an attack requires a reset because the perpetrator stays quarantined.

## Developer build

From frontend with Node 24 run npm ci, npx tsc, npm run build. Restart the server. For hot reload run npm run dev while the backend is running on port 8000 and open http://127.0.0.1:5173. The shipped production bundle needs no Node runtime. Use the 2D selector if the GPU is slow.

## Alternative local model provider

Default operation uses deterministic software agents. For optional local Ollama planning set $env:SENTRIX_MODEL to an exact locally installed model name before starting the server. The adapter calls loopback port 11434, requests schema-constrained tool choices per role, and falls back to local policy on invalid responses. No model controls permissions or arithmetic. No external provider included. An actual Ollama model was not available for live testing.

## Original local-only deployment

The bundled static build is served by FastAPI. For a private remote demo run the Linux steps on the host with loopback binding and forward the port from your own machine using ssh -L 8000:127.0.0.1:8000 user@host. Open the same local address. No public deployment was performed. Do not expose this demo publicly. Loopback and origin checks do not provide user authentication. Keep the SQLite state and test keys private. See docs for architecture, boundaries and evidence.
