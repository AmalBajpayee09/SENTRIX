import React, { useState, useEffect, useRef } from "react";
import {
  Play,
  ShieldAlert,
  ChevronRight,
  ArrowRight,
  Map,
  SlidersHorizontal,
  Pause,
  ShieldCheck,
  RotateCcw,
  Send,
  Orbit,
  X,
  Square,
  FileCheck,
} from "lucide-react";
import City, { ports } from "./City";
import World from "./World";
import { Meet, Face, jobs } from "./Crew";
import "./story.css";
const cases = ["mission", "impersonation", "fake-reviews", "bad-work"];
const titles = ["Invoice audit", "Stolen identity", "Fake reviews", "Bad work"];
const targets = ["Atlas", "Phantom", "Hydra", "Rogue"];
const attempts = [
  "Match each invoice to its order.",
  "Phantom borrows Atlas’s name. Can it pass the identity check?",
  "Hydra calls in three fake reviewers. Will the votes count?",
  "Rogue alters a result. Can the crew finish without starting over?",
];
const acts = ["Plan", "Find partners", "Check invoices", "Sign report"];
const tools: any = {
  balanced: "Check 20 invoices at a time.",
  frequent: "Check 10 invoices at a time.",
  fast: "Check 25 invoices at a time.",
  scan: "Read each order in sequence.",
  index: "Group invoices by order ID.",
  coverage: "Look for missing invoice IDs.",
  totals: "Double-check the payment totals.",
};
const money = (v: number) =>
  "₹" +
  (v / 100).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
async function api(path: string, body: any = {}) {
  const r = await fetch("/api/" + path, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-sentrix": "local" },
    body: JSON.stringify(body),
  });
  const d = await r.json();
  if (!r.ok)
    throw Error(
      typeof d.detail === "string" ? d.detail : "Check the mission settings.",
    );
  return d;
}
function Ask({ name, ai }: any) {
  const [q, Q] = useState(""),
    [log, L] = useState<any[]>([]),
    [pending, wait] = useState(false);
  async function send(question: string) {
    if (pending || !question.trim()) return;
    wait(true);
    Q("");
    try {
      const r = await api("ask", { agent: name, question, ai });
      L((v) => [{ question, ...r }, ...v]);
    } catch (e) {
      L((v) => [{ question, answer: String(e) }, ...v]);
    } finally {
      wait(false);
    }
  }
  return (
    <div className="inquiry">
      <h2>Ask {name}</h2>
      <p>
        Ask about the latest live records. Replay does not change these answers.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(q);
        }}
      >
        <input
          maxLength={260}
          aria-label="Question"
          placeholder="Ask about an agent, score or task…"
          value={q}
          onChange={(e) => Q(e.target.value)}
        />
        <button className="sun" disabled={pending || !q.trim()}>
          <Send /> Ask
        </button>
      </form>
      <div className="questions">
        {[
          "Why was Atlas selected?",
          "Why was Rogue blocked?",
          "What if Sentinel fails?",
        ].map((t) => (
          <button key={t} disabled={pending} onClick={() => send(t)}>
            {t}
          </button>
        ))}
      </div>
      {pending && <p role="status">Checking the records…</p>}
      {log.map((r, i) => (
        <section className="answer" key={i}>
          <small>{r.question}</small>
          <p>{r.answer}</p>
          <span>
            {r.source} · Topic selection via {r.provider}
          </span>
        </section>
      ))}
    </div>
  );
}
function Ranking({ s }: any) {
  return (
    <>
      <h2>How Nova chose the team</h2>
      <p>
        First check identity, permission, availability and ownership. Rank
        eligible agents by skill (40%), trust (30%), reliability (20%) and
        availability (10%).
      </p>
      {!s.ranking.length && (
        <p>Start an invoice audit to see the live ranking.</p>
      )}
      {s.ranking.map((g: any, i: number) => (
        <section className="answer" key={i}>
          <small>
            {g.role === "verify"
              ? "Independent auditor"
              : i
                ? "Replacement worker"
                : "Invoice specialist"}
          </small>
          {g.candidates
            .filter((c: any) => s.agents[c.name].role === g.role)
            .map((r: any) => (
              <div className="rank" key={r.name}>
                <Face name={r.name} />
                <div>
                  <strong>{r.name}</strong> ·{" "}
                  {r.reason ||
                    (r === g.candidates[0] ? "Top choice" : "Eligible")}
                  <p>
                    Skill {r.skill} · Trust {r.trust} · Reliability{" "}
                    {r.reliability}%
                  </p>
                </div>
                <b>{r.reason ? "—" : r.score}</b>
              </div>
            ))}
        </section>
      ))}
    </>
  );
}
function Story({
  s,
  graphic,
  G,
  online,
  model,
  ai,
  AI,
  music,
  consoleView,
}: any) {
  const busy = ["Running", "Paused"].includes(s.status),
    still = graphic === "Still" || graphic === "2D";
  const [page, go] = useState(busy ? "stage" : "intro"),
    [chapter, C] = useState(0),
    [zoom, Z] = useState(-1),
    [drawer, D] = useState(""),
    [name, who] = useState("Nova"),
    [msg, error] = useState(""),
    [size, N] = useState(100),
    [seed, S] = useState(42),
    [heal, H] = useState(true),
    [pending, pend] = useState(false),
    [signed, sig] = useState<any>(),
    [compare, pair] = useState<any>(),
    [tour, guide] = useState(-1),
    [history, keep] = useState<any[]>([]),
    [past, rewind] = useState<any>(),
    [pos, seek] = useState(-1),
    [auto, run] = useState(false),
    [voice, speak] = useState(false),
    [waiting, W] = useState(""),
    [menu, B] = useState(false);
  const autoHeld = useRef("");
  const seen = useRef(""),
    beginning = useRef(false);
  const current = past || s,
    sc = Math.max(0, cases.indexOf(current.scenario)),
    evs = current.events.filter((v: any) => v.task === current.task),
    ev = evs[pos < 0 ? evs.length - 1 : pos] || {},
    snap = pos >= 0 ? ev.snapshot : null;
  const team = snap?.team || current.team,
    cp = snap?.checkpoint ?? current.checkpoint;
  const receipt = current.receipts.find(
    (r: any) => r.body.task === current.task,
  );
  const incident = current.incidents.find((i: any) => i.task === current.task);
  const worker =
    team.find((n: string) => s.agents[n].role === "work") || targets[sc];
  const names = [worker, "Nova", "Sentinel"],
    code = ev.title || "",
    danger =
      (!!incident && (!snap || snap.states[incident.name] === "Quarantined")) ||
      code.startsWith("Blocked");
  const win = !!receipt && (pos < 0 || code === "Verified");
  const alarm = danger && !win && worker === targets[sc];
  const decisions = evs.filter(
    (e: any, i: number) => e.title === "Tool selected" && (pos < 0 || i <= pos),
  );
  const active = busy && s.task === current.task && pos < 0;
  const score = (n: string) => snap?.scores[n] ?? current.agents[n].score;
  const rollback = code.startsWith("Recovery"),
    isAttack = sc === 1 || sc === 2;
  const actor =
    ev.actor && s.agents[ev.actor] ? ev.actor : alarm ? worker : "Nova";
  const stateText = win
    ? "Audit verified"
    : alarm
      ? "Threat isolated"
      : rollback
        ? "Backup arrives"
        : pos >= 0
          ? "Replay"
          : s.status;
  const header = win
    ? incident
      ? "Recovered and verified"
      : "Every invoice checked"
    : alarm
      ? worker + " blocked"
      : rollback
        ? worker + " takes over"
        : isAttack
          ? titles[sc]
          : code === "Tool selected"
            ? actor + " chose a tool"
            : code || titles[sc];
  const tamper = current.tamper;
  const detail = win
    ? (incident ? "Resumed at row " + (tamper?.row || 1) + ". " : "") +
      cp +
      " invoices checked. " +
      current.report.filter((r: any) => r.issue !== "valid").length +
      " exceptions. Receipt signed."
    : alarm
      ? [
          "",
          "The signature did not match Atlas. Phantom lost access.",
          "Three reviews had no verified receipt. No points awarded.",
          tamper
            ? "Invoice " +
              tamper.row +
              " · Correct difference " +
              money(tamper.expected) +
              " · Rogue sent " +
              money(tamper.submitted)
            : "An incorrect result was rejected.",
        ][sc]
      : rollback
        ? "Keeping " +
          cp +
          " verified invoices. " +
          worker +
          " starts at invoice " +
          (cp + 1) +
          "."
        : code === "Tool selected"
          ? tools[ev.message.body.payload.action]
          : code === "Mission started"
            ? attempts[sc]
            : code === "Team selected"
              ? worker + " checks the invoices. Sentinel verifies every row."
              : code === "Paused"
                ? tour === 0 && autoHeld.current === s.task
                  ? "Pause demo · Auto-resumes in 4 seconds. End tour to stay paused."
                  : "Work is on hold. Resume when ready."
                : code === "Running"
                  ? "The team is back at work."
                  : ev.detail || s.status;
  const noMotion = still || (pos < 0 && s.status === "Paused") || s.halt;
  function room(t: string) {
    B(false);
    error("");
    D(t);
    if (t === "Verification lab") sig(null);
  }
  function resetFilm() {
    rewind(null);
    seek(-1);
    run(false);
    sig(null);
  }
  function stage() {
    resetFilm();
    go("stage");
    room("");
  }
  function talk(n: string) {
    who(n);
    room("Agent");
  }
  async function control(action: string) {
    try {
      await api("control/" + action);
    } catch (e) {
      error(String(e));
    }
  }
  async function start(i: number, judging = false) {
    if (beginning.current || busy || s.halt || !online) return;
    beginning.current = true;
    pend(true);
    error("");
    resetFilm();
    if (!judging) {
      guide(-1);
      keep([]);
      W("");
    }
    try {
      const task = await api("run", {
        scenario: cases[i],
        seed: judging ? 42 : seed,
        size: judging ? 100 : size,
        heal: judging || heal,
        ai,
      });
      stage();
      if (judging) {
        W(task);
        guide(i);
      }
    } catch (e) {
      error(String(e));
      guide(-1);
    } finally {
      beginning.current = false;
      pend(false);
    }
  }
  function judge() {
    if (targets.slice(1).some((n) => s.agents[n].state !== "Available")) {
      room("Reset lab");
      return;
    }
    keep([]);
    seen.current = "";
    guide(0);
    W("");
    room("");
    go("brief");
  }
  async function comparison() {
    room("Recovery hangar");
    pair(null);
    try {
      pair(await api("compare"));
    } catch (e) {
      error(String(e));
    }
  }
  function dock(i: number) {
    if (zoom !== -1 || pending) return;
    Z(i);
    setTimeout(
      () => {
        Z(-1);
        if (i === 6) {
          pair(null);
          if (busy || s.halt) room("Recovery hangar");
          else comparison();
        } else room(ports[i]);
      },
      still ? 0 : 670,
    );
  }
  useEffect(() => {
    if (page !== "intro") return;
    if (still) {
      go("city");
      return;
    }
    const a = setTimeout(() => C(1), 2600),
      b = setTimeout(() => C(2), 4650),
      c = setTimeout(() => go("city"), 6900);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
      clearTimeout(c);
    };
  }, [page, still]);
  useEffect(() => {
    if (page !== "brief" || tour !== 0 || drawer || pending) return;
    const id = setTimeout(() => start(0, true), 4100);
    return () => clearTimeout(id);
  }, [page, tour, online, drawer, pending]);
  useEffect(() => {
    if (
      tour === 0 &&
      waiting === s.task &&
      code === "Team selected" &&
      autoHeld.current !== s.task &&
      s.status === "Running"
    ) {
      autoHeld.current = s.task;
      control("pause");
    }
  }, [tour, waiting, s.task, code]);
  useEffect(() => {
    if (
      tour === 0 &&
      s.status === "Paused" &&
      s.task === autoHeld.current &&
      !drawer
    ) {
      const id = setTimeout(() => {
        autoHeld.current = "";
        control("resume");
      }, 3800);
      return () => clearTimeout(id);
    }
  }, [tour, s.status, drawer]);
  useEffect(() => {
    if (tour < 0 || !waiting || s.task !== waiting || pending) return;
    if (s.halt || s.status === "Cancelled" || s.status === "Stopped") {
      guide(-1);
      return;
    }
    if (busy || seen.current === s.task) return;
    seen.current = s.task;
    keep((h) => [...h, s]);
    if (!["Blocked", "Verified"].includes(s.status)) {
      guide(-1);
      error("Guided run ended. Check the activity log.");
      return;
    }
  }, [tour, s.task, s.status, pending, waiting]);
  useEffect(() => {
    if (
      tour < 0 ||
      history.length !== tour + 1 ||
      busy ||
      drawer ||
      past ||
      pending ||
      pos >= 0 ||
      !online ||
      s.halt
    )
      return;
    const id = setTimeout(
      () => {
        if (tour < 3) start(tour + 1, true);
        else {
          guide(-1);
          go("summary");
        }
      },
      tour === 3 ? 4900 : 4400,
    );
    return () => clearTimeout(id);
  }, [tour, history.length, busy, drawer, past, pending, pos, online, s.halt]);
  useEffect(() => {
    if (!auto || pos < 0) return;
    if (pos >= evs.length - 1) {
      run(false);
      return;
    }
    const id = setTimeout(() => seek((i) => i + 1), 1250);
    return () => clearTimeout(id);
  }, [auto, pos, evs.length]);
  useEffect(() => {
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (drawer) room("");
        else if (page === "intro") go("city");
        else B(false);
      }
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [drawer, page]);
  useEffect(() => {
    if (page === "stage" && pos < 0)
      music.cue(
        win
          ? "success"
          : alarm
            ? "alarm"
            : rollback
              ? "rescue"
              : code === "Artifact submitted"
                ? "paper"
                : code === "Tool selected"
                  ? "pick"
                  : sc
                    ? "tense"
                    : "calm",
      );
    else music.cue("calm");
  }, [page, ev.id, pos, win, alarm]);
  const introLines = [
    "Hey, Commander! I’m Nova.",
    "Our crew earns trust by checking each other’s work.",
    "But what happens when one of us lies?",
  ];
  const speech =
    page === "intro"
      ? introLines[chapter]
      : page === "brief"
        ? "I find a crew. Atlas checks invoices. Sentinel checks our work."
        : page === "stage" &&
            (win || alarm || rollback || code === "Team selected")
          ? detail
          : "";
  useEffect(() => {
    if (!voice || !music.enabled || !speech || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const line = new SpeechSynthesisUtterance(speech);
    line.lang = "en-US";
    line.rate = 1.08;
    line.volume = 0.72;
    window.speechSynthesis.speak(line);
    return () => window.speechSynthesis.cancel();
  }, [voice, speech, music.enabled]);
  const storyLive = page === "stage";
  const allowed = online && !busy && !pending && !s.halt;
  const factList = history.length ? history : [s];
  const home = () => {
    guide(-1);
    resetFilm();
    go("city");
    room("");
  };
  const ghost = !!past || pos >= 0;
  return (
    <div
      className={
        "universe " +
        (still ? "frozen " : "") +
        (storyLive
          ? win
            ? "safe"
            : sc
              ? "threat"
              : ""
          : page === "intro" && chapter === 2
            ? "threat"
            : "")
      }
    >
      <div className="sky5" />
      <div className="orb5" />
      <div className="arc5" />
      <header className="hud">
        <button className="word" onClick={home}>
          <i /> SENTRIX
        </button>
        <div className="orbitNav">
          <button onClick={home} className={page === "city" ? "chosen5" : ""}>
            <Map /> City
          </button>
          <button onClick={() => room("Agent HQ")}>Crew</button>
          <button onClick={() => room("Security arena")}>Attacks</button>
          <button onClick={() => room("Trust vault")}>Trust</button>
          <button onClick={() => consoleView(0)}>Console ↗</button>
        </div>
        <div className="pilot">
          {music.button}
          <button aria-label="Preferences" onClick={() => B(!menu)}>
            <SlidersHorizontal />
          </button>
          {page === "intro" ? (
            <button onClick={home}>Skip intro</button>
          ) : (
            <button
              className="halt5"
              onClick={() => {
                guide(-1);
                control(s.halt ? "clear" : "stop");
              }}
            >
              <Square />
              {s.halt ? "Clear stop" : "Stop all"}
            </button>
          )}
        </div>
      </header>
      {menu && (
        <aside className="prefs">
          <label>
            Graphics{" "}
            <select value={graphic} onChange={(e) => G(e.target.value)}>
              {["Balanced", "Performance", "Still", "2D"].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <label>
            <input
              type="checkbox"
              checked={ai && !!model}
              disabled={busy || !model}
              onChange={(e) => AI(e.target.checked)}
            />
            {model || "Start-AI.cmd enables Qwen"}
          </label>
          <label>
            <input
              type="checkbox"
              disabled={!window.speechSynthesis}
              checked={voice}
              onChange={(e) => speak(e.target.checked)}
            />{" "}
            Read key lines aloud
          </label>
          <button
            onClick={() => {
              guide(-1);
              C(0);
              go("intro");
              B(false);
            }}
            disabled={busy || still || pending}
          >
            Play opening
          </button>
          <button disabled={busy} onClick={() => room("Reset lab")}>
            Reset lab
          </button>
        </aside>
      )}
      {msg && (
        <button role="alert" className="error5" onClick={() => error("")}>
          {msg} ×
        </button>
      )}
      {(page === "city" || page === "intro") && (
        <div className={"overview " + (page === "intro" ? "opening5" : "")}>
          <City
            select={dock}
            graphic={graphic}
            focus={zoom}
            opening={page === "intro"}
          />
          {page === "intro" ? (
            <section className="hello" key={chapter}>
              <small>NOVA　 /　 MISSION GUIDE</small>
              <h1>{introLines[chapter]}</h1>
              <button onClick={home}>
                Enter mission control <ArrowRight />
              </button>
            </section>
          ) : (
            <section className="welcome">
              <small>
                <i /> THE TRUST UNIVERSE
              </small>
              <h1>
                Who can <br />
                you <em>trust?</em>
              </h1>
              <p>
                Meet three AI agents checking 100 fictional invoices. Try to
                fool them and see who catches the mistake.
              </p>
              <div className="entry">
                {busy ? (
                  <button className="sun" onClick={stage}>
                    Return to mission
                  </button>
                ) : (
                  <button
                    className="sun"
                    disabled={!allowed}
                    onClick={() => start(0)}
                  >
                    <Play fill="currentColor" /> Watch a mission
                  </button>
                )}
                <button onClick={() => room("Security arena")}>
                  <ShieldAlert /> Try an attack
                </button>
                <button onClick={() => room("Command tower")}>
                  Create a mission <ChevronRight />
                </button>
              </div>
              <button className="judge" disabled={!allowed} onClick={judge}>
                <Orbit /> Judge mode · All three attacks
              </button>
              <small className="online5">
                {!online
                  ? "Connecting…"
                  : s.halt
                    ? "Clear stop to launch"
                    : ai && model
                      ? "Model selected · " + model
                      : "Local policy · No model selected"}
              </small>
            </section>
          )}
        </div>
      )}
      {page === "brief" && (
        <section className="brief5">
          <small>JUDGE MODE　 /　 THE CREW</small>
          <h1>One task. Three agents.</h1>
          <p>
            Check 100 fictional invoices, then defend the network against three
            attacks.
          </p>
          <div className="crewbrief">
            {["Nova", "Atlas", "Sentinel"].map((n, i) => (
              <button key={n} onClick={() => talk(n)}>
                <Face name={n} />
                <h2>{n}</h2>
                <p>
                  {["Find the team", "Match each order", "Verify the work"][i]}
                </p>
                <small>
                  {s.agents[n].owner} · {s.agents[n].permissions.join(" / ")}
                </small>
              </button>
            ))}
          </div>
          <button
            className="sun"
            disabled={!allowed}
            onClick={() => start(0, true)}
          >
            Start now <ArrowRight />
          </button>
          <button onClick={home}>Exit tour</button>
        </section>
      )}
      {storyLive && (
        <section className="theatre">
          <div className="head5">
            <div>
              <small>
                {tour >= 0
                  ? "JUDGE MODE　 /　 " + (tour + 1) + " OF 4"
                  : ghost
                    ? "EVENT REPLAY"
                    : "MISSION CONTROL"}
                　•　{online ? "CONNECTED" : "OFFLINE"}
              </small>
              <h1>{titles[sc]}</h1>
            </div>
            <div className="actions5">
              {active && (
                <>
                  <button
                    onClick={() =>
                      control(s.status === "Paused" ? "resume" : "pause")
                    }
                  >
                    {s.status === "Paused" ? <Play /> : <Pause />}
                    {s.status === "Paused" ? "Resume" : "Pause"}
                  </button>
                  <button onClick={() => control("cancel")}>Cancel</button>
                </>
              )}
              {tour >= 0 && <button onClick={() => guide(-1)}>End tour</button>}
              {!busy && tour < 0 && (
                <button
                  onClick={
                    past
                      ? () => {
                          resetFilm();
                          go("summary");
                        }
                      : home
                  }
                >
                  {past ? "Summary" : "Back to city"}
                </button>
              )}
            </div>
          </div>
          <div className="rail">
            {(tour >= 0
              ? titles
              : isAttack
                ? ["Identity", "Evidence", "Verdict"]
                : acts
            ).map((n, i) => (
              <span
                key={n}
                className={
                  i <=
                  (tour >= 0
                    ? tour
                    : isAttack
                      ? alarm
                        ? 2
                        : code === "Mission started"
                          ? 0
                          : 1
                      : win
                        ? 3
                        : cp || /Batch|Artifact/.test(code)
                          ? 2
                          : team.length > 1
                            ? 1
                            : 0)
                    ? "filled"
                    : ""
                }
              >
                {n}
              </span>
            ))}
          </div>
          <div className="cinema">
            <div className="state5">
              {stateText}　·　
              {isAttack
                ? sc === 1
                  ? "Identity check"
                  : "Receipt check"
                : cp + " / " + current.contract.size + " verified"}
            </div>
            {graphic === "2D" ? (
              <div className="flat5">
                {names.map((n) => (
                  <button key={n} onClick={() => talk(n)}>
                    <Face name={n} />
                  </button>
                ))}
              </div>
            ) : (
              <World
                names={names}
                select={talk}
                event={ev}
                fast={graphic === "Performance"}
                still={noMotion}
                alert={alarm}
                success={win}
              />
            )}
            <div className="cast5">
              {names.map((n) => (
                <button
                  key={n}
                  onClick={() => talk(n)}
                  className={actor === n ? "active5" : ""}
                >
                  {n}{" "}
                  <span>
                    {(snap?.states[n] || current.agents[n].state) ===
                    "Available"
                      ? jobs[current.agents[n].role]
                      : snap?.states[n] || current.agents[n].state}{" "}
                    · {score(n)}
                  </span>
                </button>
              ))}
            </div>
          </div>
          <div className="line5">
            <div key={ev.id} aria-live="polite">
              <small>
                {actor} {ev.to ? "→ " + ev.to : ""}
              </small>
              <h2>{header}</h2>
              <p>{detail}</p>
            </div>
            <div className="actions5">
              {danger && (
                <button onClick={() => room("Quarantine")}>
                  {incident.name} · {incident.before} → {incident.after}
                </button>
              )}
              {win && (
                <button
                  className="sun"
                  onClick={() => room("Verification lab")}
                >
                  <FileCheck /> View proof
                </button>
              )}
              {!active && tour < 0 && pos < 0 && (
                <button
                  onClick={() => {
                    seek(0);
                    run(true);
                  }}
                >
                  <RotateCcw /> Replay
                </button>
              )}
            </div>
          </div>
          {pos >= 0 && (
            <div className="scrub">
              <button
                onClick={() => {
                  if (pos === evs.length - 1) seek(0);
                  run(!auto);
                }}
              >
                {auto ? "Pause replay" : "Play"}
              </button>
              <input
                type="range"
                aria-label="Event"
                min={0}
                max={evs.length - 1}
                value={pos}
                onChange={(e) => {
                  run(false);
                  seek(+e.target.value);
                }}
              />
              <small>
                {pos + 1}/{evs.length}
              </small>
              <button
                onClick={() => {
                  seek(-1);
                  run(false);
                }}
              >
                Exit replay
              </button>
            </div>
          )}
          <div className="toolrow">
            <button
              disabled={!current.ranking.length}
              onClick={() => room("Discovery")}
            >
              Why this team?
            </button>
            <button onClick={() => room("Decisions")}>
              {decisions.filter((d: any) => d.detail.includes("LLM ·")).length}{" "}
              LLM decisions
            </button>
            <button onClick={() => room("Activity")}>Activity</button>
            <button onClick={() => talk("Nova")}>Ask Nova</button>
            {!busy && <button onClick={comparison}>Compare recovery</button>}
          </div>
        </section>
      )}
      {page === "summary" && (
        <section className="brief5 finish">
          <small>
            FLIGHT REPORT　 /　{" "}
            {
              history.filter((h) =>
                h.incidents.some((x: any) => x.task === h.task),
              ).length
            }{" "}
            INCIDENTS
          </small>
          <h1>What happened?</h1>
          <p>Choose a flight to replay its decisions and trust changes.</p>
          {factList.map((h: any) => {
            const i = cases.indexOf(h.scenario),
              bad = h.incidents.find((x: any) => x.task === h.task);
            return (
              <button
                className="finding"
                key={h.task}
                onClick={() => {
                  resetFilm();
                  rewind(h);
                  go("stage");
                }}
              >
                <Face name={targets[i]} />
                <div>
                  <strong>{titles[i]}</strong>
                  <p>
                    {bad
                      ? bad.name +
                        " · " +
                        bad.reason +
                        " · " +
                        bad.before +
                        " → " +
                        bad.after
                      : h.checkpoint + " invoices checked"}
                  </p>
                </div>
                <span>
                  {bad && h.status === "Verified" ? "Recovered" : h.status}
                </span>
                <ChevronRight />
              </button>
            );
          })}
          <div className="actions5">
            <button className="sun" onClick={() => room("Verification lab")}>
              View proof
            </button>
            <button onClick={comparison}>Compare recovery</button>
            <button onClick={() => talk("Nova")}>Ask Nova</button>
            <button
              onClick={() => {
                const a = document.createElement("a");
                a.href = URL.createObjectURL(
                  new Blob([JSON.stringify(history, null, 2)], {
                    type: "application/json",
                  }),
                );
                a.download = "sentrix-judge-evidence.json";
                a.click();
                setTimeout(() => URL.revokeObjectURL(a.href), 1000);
              }}
            >
              Export evidence
            </button>
          </div>
        </section>
      )}
      {drawer && (
        <div className="curtain" onClick={() => room("")}>
          <article
            key={drawer}
            className="panel5"
            role="dialog"
            aria-label={drawer}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="phead">
              <small>{drawer}</small>
              {busy && (
                <button
                  className="halt5"
                  onClick={() => {
                    guide(-1);
                    room("");
                    control("stop");
                  }}
                >
                  Stop all
                </button>
              )}
              <button onClick={() => room("")}>
                <X /> Close
              </button>
            </div>
            {drawer === "Command tower" && (
              <>
                <h2>Create an invoice audit</h2>
                <p>
                  Nova finds the team, a worker matches orders and Sentinel
                  checks every result. All data is synthetic.
                </p>
                <label>
                  Invoices · 4 to 500{" "}
                  <input
                    type="number"
                    value={size}
                    onChange={(e) => N(+e.target.value)}
                  />
                </label>
                <label>
                  Data seed · repeat the same ledger{" "}
                  <input
                    type="number"
                    value={seed}
                    onChange={(e) => S(+e.target.value)}
                  />
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={heal}
                    onChange={(e) => H(e.target.checked)}
                  />{" "}
                  Replace a failed worker once
                </label>
                <button
                  className="sun"
                  disabled={!allowed}
                  onClick={() => start(0)}
                >
                  Launch audit
                </button>{" "}
                <button onClick={() => room("Security arena")}>
                  Test these settings
                </button>
              </>
            )}
            {drawer === "Security arena" && (
              <>
                <h2>Can you fool the crew?</h2>
                <p>
                  Simulated attacks · {size} invoices ·{" "}
                  {heal ? "Recovery enabled" : "No replacement"}
                </p>
                {targets.slice(1).map((n, i) => (
                  <button
                    key={n}
                    disabled={!allowed || s.agents[n].state !== "Available"}
                    className="finding"
                    onClick={() => start(i + 1)}
                  >
                    <Face name={n} />
                    <div>
                      <strong>{titles[i + 1]}</strong>
                      <p>
                        {s.agents[n].state === "Available"
                          ? attempts[i + 1]
                          : "Isolated. Reset the lab before retrying."}
                      </p>
                    </div>
                    <Play />
                  </button>
                ))}
                <button onClick={() => room("Command tower")}>Settings</button>{" "}
                <button disabled={busy} onClick={() => room("Reset lab")}>
                  Reset lab
                </button>
              </>
            )}
            {drawer === "Agent HQ" && (
              <>
                <h2>Pick an agent to talk to</h2>
                {Object.values(s.agents).map((a: any) => (
                  <button
                    className="finding"
                    key={a.name}
                    onClick={() => talk(a.name)}
                  >
                    <Face name={a.name} />
                    <div>
                      {a.name}
                      <p>
                        {jobs[a.role]} · {a.state}
                      </p>
                    </div>
                    <span>{a.score} trust</span>
                  </button>
                ))}
              </>
            )}
            {drawer === "Agent" && (
              <>
                <Meet
                  key={name}
                  agent={s.agents[name]}
                  graphic={graphic}
                  compact
                  events={s.events}
                  scores={s.scores}
                  select={talk}
                />
                <p>
                  Owner {s.agents[name].owner} · Permissions{" "}
                  {s.agents[name].permissions.join(", ") || "revoked"}
                </p>
                <Ask key={"ask" + name} name={name} ai={ai} />
                <button onClick={() => consoleView(1, name)}>
                  Manage passport ↗
                </button>
              </>
            )}
            {drawer === "Verification lab" && (
              <>
                <h2>
                  {receipt
                    ? "Signed audit report"
                    : "No signed receipt for this mission"}
                </h2>
                {receipt ? (
                  <>
                    <p>
                      {current.report.length} invoices ·{" "}
                      {
                        current.report.filter((r: any) => r.issue !== "valid")
                          .length
                      }{" "}
                      exceptions ·{" "}
                      {money(
                        current.report.reduce(
                          (v: number, r: any) => v + r.delta,
                          0,
                        ),
                      )}{" "}
                      difference
                    </p>
                    {["valid", "duplicate", "mismatch", "missing"].map((k) => (
                      <div className="rank" key={k}>
                        <strong>{k}</strong>
                        <span>
                          {
                            current.report.filter((r: any) => r.issue === k)
                              .length
                          }
                        </span>
                      </div>
                    ))}
                    <button
                      className="sun"
                      onClick={async () => {
                        try {
                          const r = await api("check", receipt);
                          sig(
                            r.valid
                              ? r.matches
                                ? "Signature and current report match"
                                : "Signature valid. Current report differs."
                              : "Invalid signature",
                          );
                        } catch (e) {
                          error(String(e));
                        }
                      }}
                    >
                      <ShieldCheck /> Verify signature
                    </button>
                    <h2>{signed}</h2>
                    <details>
                      <summary>Signed receipt</summary>
                      <pre>{JSON.stringify(receipt, null, 2)}</pre>
                    </details>
                  </>
                ) : (
                  <p>
                    Only fully verified work earns a receipt. Run an audit to
                    see the report.
                  </p>
                )}
                <button onClick={() => consoleView(sc ? 2 : 0)}>
                  Detailed console & exports ↗
                </button>
              </>
            )}
            {drawer === "Trust vault" && (
              <>
                <h2>Earn trust through verified work</h2>
                <p>
                  Only a completed, verified task earns up to five points. A
                  review alone earns nothing.
                </p>
                {s.scores
                  .slice()
                  .reverse()
                  .map((r: any, i: number) => (
                    <button
                      key={i}
                      className="finding"
                      onClick={() => talk(r.name)}
                    >
                      <Face name={r.name} />
                      <div>
                        {r.name}
                        <p>{r.why}</p>
                      </div>
                      <span>
                        {r.before} → {r.after}
                      </span>
                    </button>
                  ))}
                <button onClick={() => consoleView(3)}>
                  Open full trust log ↗
                </button>
              </>
            )}
            {drawer === "Quarantine" && (
              <>
                <h2>Isolated agents</h2>
                {!s.incidents.length && (
                  <p>No incidents yet. Try an attack in the security arena.</p>
                )}
                {s.incidents
                  .slice()
                  .reverse()
                  .map((r: any, i: number) => (
                    <section className="answer" key={i}>
                      <small>
                        {r.name} · {r.before} → {r.after}
                      </small>
                      <h2>{r.reason}</h2>
                      <p>
                        {r.name === "Rogue"
                          ? "Returned an altered amount. The batch was rejected."
                          : r.name === "Phantom"
                            ? "Tried to use Atlas’s name. The signature check failed."
                            : "Three accounts submitted reviews without a signed receipt. All three were rejected."}
                      </p>
                      <details>
                        <summary>Inspect evidence</summary>
                        <pre>{JSON.stringify(r.evidence, null, 2)}</pre>
                      </details>
                    </section>
                  ))}
              </>
            )}
            {drawer === "Recovery hangar" && (
              <>
                <h2>Is a replacement worth it?</h2>
                <p>
                  Two isolated policy runs. Same synthetic ledger and batch
                  size. One altered result. Live scores stay unchanged.
                </p>
                {compare ? (
                  compare.map((r: any) => (
                    <section className="answer" key={String(r.heal)}>
                      <small>
                        {r.heal ? "Automatic replacement" : "No replacement"}
                      </small>
                      <h2>
                        {r.status} · {r.checked} verified
                      </h2>
                      <progress value={r.checked} max={compare[1].checked} />
                      <p>
                        {r.attempts} batches submitted ·{" "}
                        {r.signed ? "Signed receipt" : "No receipt"}
                      </p>
                    </section>
                  ))
                ) : (
                  <p>
                    {busy || s.halt
                      ? "Finish your mission and clear any stop before comparing runs."
                      : msg
                        ? "Comparison unavailable."
                        : "Testing both paths…"}
                  </p>
                )}
                {compare && (
                  <h2>
                    {compare[0].checked} checked rows retained ·{" "}
                    {compare[1].checked - compare[0].checked} more completed
                  </h2>
                )}
              </>
            )}
            {drawer === "Discovery" && <Ranking s={current} />}
            {drawer === "Decisions" && (
              <>
                <h2>Who decided what?</h2>
                <p>
                  One shared model can choose tools for multiple roles.
                  Code enforces permissions and checks the arithmetic. Identity
                  and review tests use fixed rules.
                </p>
                {!decisions.length && <p>No model decisions recorded here.</p>}
                {decisions.map((d: any) => (
                  <section className="answer" key={d.id}>
                    <small>
                      {d.actor} · {d.message.body.payload.provider}
                    </small>
                    <h2>{tools[d.message.body.payload.action]}</h2>
                    <p>{d.message.body.payload.context}</p>
                  </section>
                ))}
              </>
            )}
            {drawer === "Activity" && (
              <>
                <h2>Mission timeline</h2>
                {evs.map((r: any, i: number) => (
                  <button
                    key={r.id}
                    className="finding"
                    onClick={() => {
                      if (!busy) {
                        room("");
                        seek(i);
                        run(false);
                      }
                    }}
                  >
                    <div>
                      {r.actor} · {r.title}
                      <p>{r.detail}</p>
                    </div>
                    <span>{r.snapshot?.checkpoint} checked</span>
                  </button>
                ))}
              </>
            )}
            {drawer === "Reset lab" && (
              <>
                <h2>Erase local history and scores?</h2>
                <p>
                  This also releases quarantined agents. Export your evidence
                  first if you need it.
                </p>
                <button
                  disabled={busy || s.halt}
                  onClick={async () => {
                    try {
                      await api("control/reset");
                      keep([]);
                      home();
                    } catch (e) {
                      error(String(e));
                    }
                  }}
                >
                  Erase and reset
                </button>
              </>
            )}
          </article>
        </div>
      )}
    </div>
  );
}
export default Story;
