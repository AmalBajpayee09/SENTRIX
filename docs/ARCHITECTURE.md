# V5 architecture

Story.tsx is the default React view. City.tsx and World.tsx render the interactive islands and mission stage using Three.js. Ambience.tsx owns the persistent local track. The earlier console is still available. FastAPI serves the compiled build and updates clients through /live. Network events retain compact per-event checkpoint, team, score and availability snapshots. Browser playback reads these without writing to the ledger.

POST /api/ask accepts agent, question and ai. A constrained local classifier and explicit keyword checks route the request. Read-only handlers retrieve facts from the current register. The classifier can misunderstand questions. POST /api/compare runs two temporary networks with the same synthetic input and batch size, with and without one retry. These are independent policy runs with isolated keys. They cannot alter live scores. The three attack scenarios are controlled test inputs. Decision providers are recorded per tool.

The remaining notes describe older releases. Use the README for V5 setup and the current walkthrough.

# Live round guide

React and Three.js render local robot geometry. Lucide supplies icons. No downloaded character assets or music. World.tsx maps signed activity to gestures and packet paths. main.tsx presents the most recent run. One shared scene and four tabs cover the demo. The intro is a short animated title, without a cinematic city or bespoke attack cutscenes.

FastAPI app/main.py drives one generator at 650 ms intervals so control requests can intervene between work units. GET /api/state and WS /live return current snapshots, GET /api/health reports readiness. POST /api/run takes scenario, size, seed and heal. POST /api/check accepts a receipt. POST /api/control/{action} supports pause, resume, cancel, stop, clear, reset, suspend, quarantine and revoke. Individual controls take a name query parameter. Send X-Sentrix: local on POST. See /docs for schemas.

app/network.py contains the registry, signed envelopes, decision policy, incident attribution, receipts and SQLite snapshot store. The three policies share one process and call the broker synchronously. Each key signs canonical sorted JSON with Ed25519. The message nonce, task, sender, permission, expiry and payload are checked. Review history is informational only. Score updates are deduplicated by task, agent and reason. Each agent has one specialty, so the score describes that role. There is no separate multi-skill history. A new agent starts at 60 with no wins.

To demonstrate a live change, adjust the +5 verified award in run and update the corresponding test. rank scores capability at 40%, reputation at 30%, smoothed reliability at 20% and 10 points for availability after eligibility checks. Change Orbit's skill in reset and reset lab to observe a different selection. Add a candidate in the same list. The verifier must be Sentinel in this build. For a new invoice check update ledger.py and add an independent test. The retry budget is zero or one. Only accepted batches advance the checkpoint.

The ledger assumes one invoice per order and payment equals invoice amount. It flags missing, duplicate and mismatched amounts. Missing orders and repeats contribute their full paid amount. The test generator includes known discrepancies. The independent verification code builds a first-occurrence index and checks all row values. Both implementations share a single data source and policy. This is a bounded demonstration, not financial advice or a general accounting system.

Trust boundary: local controller, operating system, owner registry and verifier are trusted. A local administrator can modify keys and history. The hash chain can expose accidental changes but has no externally anchored head. Review collusion across owners, compromised controllers, untrusted external agents, key rotation, public user authentication and durable cross-restart recovery are outside scope. Full snapshots are for short demos. Export before reset.

AI log: the user set the cinematic robot direction and selected a hackathon-first approach. AI developed the architecture, implementation, local tests and report. The test client originally used an unapproved hostname. Using a loopback test host fixed HTTP 400 without weakening the policy. The initial recording timed out opening Trust log. The capture workflow was revised. The sample scoring and batch rules are engineering choices. The default demonstration uses no generative inference.

## V2 changes

Sky station adds a procedural island environment, an orbiting camera, expressive robots, animated invoice handoffs, a guided mission, extra performance settings and a role-by-role decision inspector. Original geometry and CSS skies are generated locally. The first release PDF, demo fixture and tests describe the deterministic baseline only. See llm-tests.txt for V2. The Qwen model is a separate runtime download, governed by its publisher's terms at https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF.

The new brains.py calls one shared local model for constrained actions. Each choice is signed and recorded. Agent code executes only allowlisted functions. Atlas has scan and indexed implementations in ledger.py. Sentinel always checks every record regardless of which supplemental check the model picks. The fallback policy is visible. The model does not handle general conversation. Security simulation identities remain scripted. A slow native call can delay processing, even after cancellation. The command line examples intentionally remain deterministic.

AI usage update: AI assisted with visual direction, Three.js scene code, inference adapters and test runs. The original single planning call was replaced because the other roles had no inference. Chose bounded tool selection to preserve reproducible accounting. Windows launchers and optional Ollama transport require verification on the target machine.
