import Story from "./Story";
import { useAmbience } from "./Ambience";
import "@fontsource-variable/manrope";
import "@fontsource-variable/space-grotesk";
import React, { useEffect, useState, lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import {
  ShieldCheck,
  Box,
  Users,
  Activity,
  ShieldAlert,
  OctagonX,
  Play,
  Download,
  RotateCcw,
  X,
  Bot,
} from "lucide-react";
import "./style.css";
import "./launch.css";
import { Meet, Log, Face, jobs } from "./Crew";
import "./orbit.css";
import Launch from "./Launch";
import World from "./World";
const modes = ["mission", "impersonation", "fake-reviews", "bad-work"],
  titles = [
    "Invoice reconciliation",
    "Impersonation",
    "Fake reviews",
    "Bad work",
  ];
function download(name: string, data: any) {
  const link = document.createElement("a");
  link.download = name;
  link.href = URL.createObjectURL(
    new Blob([typeof data === "string" ? data : JSON.stringify(data, null, 2)]),
  );
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
const roles: any = {
  plan: "Coordinator",
  work: "Invoice specialist",
  verify: "Independent auditor",
  review: "Reviewer",
  test: "Test account",
};
const explain: any = {
  balanced: "Review 20 invoices per checkpoint",
  frequent: "Review 10 invoices per checkpoint",
  fast: "Review 25 invoices per checkpoint",
  index: "Group invoices by order ID",
  scan: "Check invoices in sequence",
  totals: "Cross-check the payment totals",
  coverage: "Check for skipped invoice IDs",
};
function App() {
  const music = useAmbience();
  const [story, showStory] = useState(true);
  const [model, modelSet] = useState(""),
    [ai, AI] = useState(true),
    [help, Help] = useState(false);
  useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then((d) => modelSet(d.model))
      .catch(() => {});
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        P(null);
        Help(false);
        I(false);
      }
    });
  }, []);
  const [focus, Focus] = useState("Nova");
  const [frame, Frame] = useState(-1);
  const [play, PlayReplay] = useState(false);
  const [pending, pend] = useState(false);
  const [s, set] = useState<any>(),
    [tab, T] = useState(0),
    [mode, M] = useState(0),
    [panel, P] = useState<any>(),
    [online, O] = useState(false),
    [seed, S] = useState(42),
    [size, N] = useState(100),
    [heal, H] = useState(true),
    [query, Q] = useState(""),
    [graphic, G] = useState(() =>
      document.createElement("canvas").getContext("webgl2")
        ? matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "Still"
          : "Balanced"
        : "2D",
    ),
    [intro, I] = useState(true);
  useEffect(() => {
    function connect() {
      const w = new WebSocket(
        (location.protocol === "https:" ? "wss://" : "ws://") +
          location.host +
          "/live",
      );
      w.onmessage = (e) => {
        const data = JSON.parse(e.data);
        set(data);
        if (["Running", "Paused"].includes(data.status)) {
          I(false);
          M(modes.indexOf(data.scenario));
          N(data.contract.size);
          S(data.contract.seed);
          H(!!data.contract.retries);
        }
        O(true);
      };
      w.onclose = () => {
        O(false);
        setTimeout(async () => {
          try {
            const response = await fetch("/api/health");
            if (response.status === 401) {
              location.reload();
              return;
            }
          } catch {}
          connect();
        }, 2000);
      };
    }
    connect();
  }, []);
  async function post(url: string, data: any = {}) {
    try {
      let r = await fetch("/api/" + url, {
        method: "POST",
        headers: { "content-type": "application/json", "x-sentrix": "local" },
        body: JSON.stringify(data),
      });
      let v = await r.json();
      if (!r.ok)
        throw Error(
          typeof v.detail === "string"
            ? v.detail
            : "Choose 4–500 invoices and a whole-number seed.",
        );
      if (url === "check") P(v);
    } catch (e) {
      P({ error: String(e) });
    }
  }
  const ctrl = (v: string) => post("control/" + v);
  useEffect(() => {
    Frame(-1);
    PlayReplay(false);
  }, [tab, mode, s?.task]);
  useEffect(() => {
    if (!play || frame < 0) return;
    const timer = setTimeout(() => {
      if (frame === 0) {
        PlayReplay(false);
      } else Frame(frame - 1);
    }, 1450);
    return () => clearTimeout(timer);
  }, [play, frame]);
  if (!s) return <main>Connecting to SENTRIX…</main>;
  const busy = ["Running", "Paused"].includes(s.status),
    events = s.events.filter((e: any) => e.task === s.task).reverse(),
    last = events[0],
    a = s.agents,
    worker = s.team.find((n: string) => a[n].role === "work") || "Atlas";
  const preview = !busy && modes[mode] !== s.scenario;
  const names = [worker, "Nova", "Sentinel"];
  if (s.scenario === "impersonation") names[0] = "Phantom";
  if (s.scenario === "fake-reviews") names[0] = "Hydra";
  if (preview) names[0] = ["Atlas", "Phantom", "Hydra", "Rogue"][mode];
  const receipt =
    !preview && s.receipts.find((r: any) => r.body.task === s.task);
  const incident = !preview && s.incidents.find((x: any) => x.task === s.task);
  const actions = preview
    ? []
    : events.filter((e: any) => e.title === "Tool selected");
  const replay = !busy && !preview && frame >= 0 && events[frame];
  const shown = replay || last;
  const actor = shown?.actor;
  if (
    replay &&
    s.scenario === "bad-work" &&
    !events.slice(frame).some((e: any) => e.title.startsWith("Recovery"))
  )
    names[0] = "Rogue";
  if (
    !preview &&
    s.scenario === "bad-work" &&
    !s.team.some((n: string) => a[n].role === "work")
  )
    names[0] = "Rogue";
  const security = mode === 1 || mode === 2;
  const tell =
    shown?.title === "Tool selected"
      ? explain[shown.message.body.payload.action]
      : shown?.title;
  const llmCount = actions.filter((e: any) =>
    e.message.body.payload.provider.startsWith("LLM ·"),
  ).length;
  const filtered = Object.values(a).filter((u: any) =>
    (u.name + " " + u.role + " " + jobs[u.role] + " " + u.state)
      .toLowerCase()
      .includes(query.toLowerCase().trim()),
  ) as any[];
  const picked = filtered.find((u) => u.name === focus) || filtered[0];
  const facts = { events: s.events, scores: s.scores, graphic, select: P };
  const win = !!receipt && !replay;
  const breach = replay ? shown.kind === "danger" : incident && !receipt;
  const actorName = a[actor] ? actor : receipt ? "Sentinel" : "Nova";
  const headline = replay
    ? tell
    : s.halt
      ? "Network stopped"
      : s.status === "Paused"
        ? "Mission paused"
        : pending
          ? "Preparing…"
          : busy
            ? last?.title
            : receipt
              ? incident
                ? "Recovered and verified"
                : "Audit complete"
              : incident
                ? s.status
                : mode
                  ? titles[mode]
                  : receipt
                    ? "Audit complete"
                    : "Meet your crew";
  const helptext = replay
    ? shown.detail
    : s.halt
      ? "Clear stop to allow new missions."
      : busy
        ? last?.detail
        : receipt
          ? (incident
              ? incident.name + " was isolated. " + worker + " took over. "
              : "") +
            s.checkpoint +
            " invoices checked. Inspect the receipt and verify its signature."
          : incident
            ? incident.reason +
              " · " +
              incident.name +
              " was isolated. Reset the lab to repeat this test."
            : mode
              ? [
                  "",
                  "Phantom claims Atlas’s identity. Watch the signature check.",
                  "Three accounts try to boost Hydra’s score without doing any work.",
                  "Rogue submits an incorrect total. Watch the team replace it and resume.",
                ][mode]
              : receipt
                ? "Inspect the report below or try an attack in Security lab."
                : "Launch a practice audit. Nova finds the team, Atlas checks the invoices and Sentinel verifies the work.";
  if (story)
    return (
      <Story
        {...{ s, graphic, G, online, model, ai, AI, music }}
        consoleView={(i: number, n?: string) => {
          showStory(false);
          I(false);
          T(i);
          M(i === 2 ? Math.max(1, modes.indexOf(s.scenario)) : 0);
          P(n || null);
          music.cue("calm");
        }}
      />
    );
  if (intro && !busy && !panel)
    return (
      <Launch
        sound={music.enabled}
        audioButton={music.button}
        online={online}
        graphic={graphic}
        blocked={s.halt}
        exit={() => I(false)}
        begin={(lab: boolean) => {
          I(false);
          T(lab ? 2 : 0);
          M(lab ? 3 : 0);
          S(42);
          N(100);
          H(true);
          pend(true);
          post("run", {
            scenario: lab ? "bad-work" : "mission",
            seed: 42,
            size: 100,
            heal: true,
            ai,
          }).finally(() => pend(false));
        }}
      />
    );
  const agent = typeof panel === "string" ? a[panel] : null;
  return (
    <>
      <div
        className={
          "deck " +
          (mode && tab === 2 && !win ? "dangerDeck " : "") +
          (graphic === "Still" ? "staticDeck" : "")
        }
      >
        <header>
          <button
            className="word"
            title="Return to 3D city"
            onClick={() => {
              Frame(-1);
              PlayReplay(false);
              showStory(true);
            }}
          >
            <i /> SENTRIX
          </button>
          <nav>
            {["Network", "Agents", "Security lab", "Trust log"].map((n, i) => {
              let Icon = [Box, Users, ShieldAlert, Activity][i];
              return (
                <button
                  className={tab === i ? "on" : ""}
                  key={i}
                  onClick={() => {
                    T(i);
                    if (
                      !busy &&
                      (i === 0 || i === 2) &&
                      (i !== tab ||
                        (i === 0 && mode !== 0) ||
                        (i === 2 && mode === 0))
                    )
                      M(i === 2 ? Math.max(1, modes.indexOf(s.scenario)) : 0);
                  }}
                >
                  <Icon />
                  {n}
                </button>
              );
            })}
          </nav>
          <div className="sound-controls">
            {music.button}
            <button
              className="red"
              onClick={() => ctrl(s.halt ? "clear" : "stop")}
            >
              <OctagonX />
              {s.halt ? "Clear stop" : "Stop all"}
            </button>
          </div>
        </header>
        <main>
          <section className="bar">
            <div>
              <small>
                ● {online ? "CONNECTED" : "OFFLINE"}　 /　{" "}
                {!preview && actions.length
                  ? llmCount +
                    " LLM decisions" +
                    (actions.length > llmCount
                      ? " · " + (actions.length - llmCount) + " fallback"
                      : "")
                  : security && tab === 2
                    ? "Security test"
                    : busy
                      ? s.contract.provider
                      : model && ai
                        ? "LLM selected"
                        : "Local policy"}
              </small>
              <h1>
                {
                  [
                    "Mission control",
                    "Agent directory",
                    "Security lab",
                    "Trust history",
                  ][tab]
                }
              </h1>
            </div>
            <div>
              <button onClick={() => Help(true)}>How it works</button>{" "}
              <select
                aria-label="Graphics"
                value={graphic}
                onChange={(e) => G(e.target.value)}
              >
                {["Balanced", "Performance", "Still", "2D"].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>{" "}
              <button
                disabled={busy || s.halt}
                onClick={() =>
                  confirm("Erase all local demo history and scores?") &&
                  ctrl("reset")
                }
              >
                <RotateCcw /> Reset lab
              </button>
            </div>
          </section>
          {tab === 1 ? (
            <>
              {picked && <Meet {...facts} agent={picked} />}
              <div className="find">
                <h2>Crew roster · {filtered.length}</h2>
                <input
                  aria-label="Find an agent"
                  placeholder="Find by name, skill or status"
                  value={query}
                  onChange={(e) => Q(e.target.value)}
                />
              </div>
              {!filtered.length && <p>No match. Try Nova or auditor.</p>}
              <section className="cards">
                {filtered.map((u) => (
                  <button
                    className={picked === u ? "chosen" : ""}
                    key={u.name}
                    aria-pressed={picked === u}
                    onClick={() => {
                      Focus(u.name);
                      document
                        .querySelector(".meet")
                        ?.scrollIntoView({ block: "nearest" });
                    }}
                    onDoubleClick={() => P(u.name)}
                  >
                    <Face name={u.name} />
                    <strong>{u.name}</strong>
                    <span>{jobs[u.role]}</span>
                    <small>
                      {u.state} · {u.score}
                    </small>
                  </button>
                ))}
              </section>
            </>
          ) : tab === 3 ? (
            <>
              <button
                className="export"
                onClick={() => download("audit.json", s.events)}
              >
                <Download />
                Export audit
              </button>
              <Log
                {...facts}
                agents={a}
                key={s.scores.length === 0 ? "empty" : "log"}
              />
            </>
          ) : (
            <>
              {tab === 2 && (
                <nav>
                  {titles.slice(1).map((n, i) => (
                    <button
                      key={i}
                      disabled={busy}
                      className={mode === i + 1 ? "on" : ""}
                      onClick={() => M(i + 1)}
                    >
                      {n}
                    </button>
                  ))}
                </nav>
              )}
              <div className="layout">
                <article
                  className={"stage " + (breach ? "alarm" : win ? "won" : "")}
                >
                  <div className="top">
                    <small>
                      {replay ? "REPLAY" : "LIVE NETWORK"}　 /　{" "}
                      {replay
                        ? events.length - frame + " of " + events.length
                        : preview && !s.halt
                          ? "READY"
                          : s.status.toUpperCase()}
                    </small>
                    <button
                      disabled={preview || !s.ranking.length}
                      onClick={() => P(s.ranking)}
                    >
                      Discovery
                    </button>
                  </div>
                  <div className="scene">
                    <div className="limb" />
                    {graphic === "2D" ? (
                      names.map((n) => (
                        <button
                          key={n}
                          aria-label={"Meet " + n}
                          onClick={() => P(n)}
                        >
                          <Face name={n} />
                        </button>
                      ))
                    ) : (
                      <Suspense fallback={null}>
                        <World
                          names={names}
                          select={P}
                          event={busy || replay ? shown : null}
                          fast={graphic === "Performance"}
                          intro={intro}
                          alert={!!breach}
                          success={win}
                          still={
                            graphic === "Still" ||
                            s.status === "Paused" ||
                            s.halt
                          }
                        />
                      </Suspense>
                    )}
                  </div>
                  <div className="comms">
                    <div key={shown?.id + String(preview)}>
                      {busy || replay ? (
                        <>
                          <strong>
                            {actor}
                            {shown.to ? " → " + shown.to : ""}
                          </strong>
                          　{tell}
                        </>
                      ) : win ? (
                        <>
                          <strong>Sentinel</strong>　Receipt signed ·{" "}
                          {s.checkpoint} checked
                        </>
                      ) : incident ? (
                        <>
                          <strong>{incident.name}</strong>　{incident.reason}
                        </>
                      ) : (
                        <>Select a crew member to explore their role</>
                      )}
                    </div>
                  </div>
                  {replay && (
                    <div className="player">
                      <button
                        onClick={() => {
                          if (frame === 0) Frame(events.length - 1);
                          PlayReplay(!play);
                        }}
                      >
                        {play
                          ? "Pause replay"
                          : frame === 0
                            ? "Restart"
                            : "Play"}
                      </button>
                      <input
                        type="range"
                        aria-label="Replay event"
                        min={0}
                        max={events.length - 1}
                        value={events.length - 1 - frame}
                        onChange={(e) => {
                          PlayReplay(false);
                          Frame(events.length - 1 - Number(e.target.value));
                        }}
                      />
                      <button
                        onClick={() => {
                          Frame(-1);
                          PlayReplay(false);
                        }}
                      >
                        Exit replay
                      </button>
                    </div>
                  )}
                  <div className="names">
                    {names.map((n) => (
                      <button
                        className={
                          (busy || replay) && actor === n ? "speaking" : ""
                        }
                        key={n}
                        onClick={() => P(n)}
                      >
                        {n}
                        <small>
                          {a[n].state === "Available"
                            ? roles[a[n].role]
                            : a[n].state}{" "}
                          · {a[n].score}
                        </small>
                      </button>
                    ))}
                  </div>
                  <footer>
                    <div>
                      <small>{busy ? "IN PROGRESS" : "SCENARIO"}</small>
                      <h2>{titles[busy ? modes.indexOf(s.scenario) : mode]}</h2>
                    </div>
                    {busy ? (
                      <>
                        <button
                          onClick={() =>
                            ctrl(s.status === "Paused" ? "resume" : "pause")
                          }
                        >
                          {s.status === "Paused" ? "Resume" : "Pause"}
                        </button>
                        <button onClick={() => ctrl("cancel")}>Cancel</button>
                      </>
                    ) : (
                      <button
                        className="launch"
                        disabled={
                          pending || !online || s.halt || !!replay || !!incident
                        }
                        onClick={() => (
                          pend(true),
                          post("run", {
                            scenario: modes[mode],
                            seed,
                            size,
                            heal,
                            ai,
                          }).finally(() => pend(false))
                        )}
                      >
                        <Play />
                        {pending
                          ? "Planning…"
                          : mode
                            ? incident
                              ? "Reset lab to retry"
                              : "Run attack"
                            : "Launch mission"}
                      </button>
                    )}
                  </footer>
                  <details>
                    <summary>
                      Mission settings · {size} invoices ·{" "}
                      {mode === 1 || mode === 2
                        ? "Security test"
                        : ai && model
                          ? "LLM"
                          : "Local policy"}
                    </summary>
                    <div className="options">
                      <label>
                        <input
                          type="checkbox"
                          disabled={busy || !model || mode === 1 || mode === 2}
                          checked={!!model && ai}
                          onChange={(e) => AI(e.target.checked)}
                        />{" "}
                        {model || "LLM not configured"}
                      </label>
                      <label>
                        Invoices{" "}
                        <input
                          type="number"
                          disabled={busy}
                          value={size}
                          onChange={(e) => N(+e.target.value)}
                        />
                      </label>
                      <label>
                        Seed{" "}
                        <input
                          type="number"
                          disabled={busy}
                          value={seed}
                          onChange={(e) => S(+e.target.value)}
                        />
                      </label>
                      <label>
                        <input
                          type="checkbox"
                          checked={heal}
                          disabled={busy}
                          onChange={(e) => H(e.target.checked)}
                        />{" "}
                        Self-healing
                      </label>
                      <button onClick={() => P(s.contract)}>Contract</button>
                    </div>
                  </details>
                </article>
                <article className="feed">
                  <section className="coach" aria-live="polite">
                    <div className="speaker">
                      <Face name={actorName} />
                      <small>
                        {replay
                          ? "EVENT REPLAY"
                          : busy
                            ? actor
                            : "MISSION GUIDE"}
                      </small>
                    </div>
                    <h2>{headline}</h2>
                    <p>{helptext}</p>
                    {replay && (
                      <button
                        onClick={() => {
                          PlayReplay(false);
                          P(shown);
                        }}
                      >
                        Inspect event
                      </button>
                    )}
                    {!busy && !preview && events.length > 1 && !replay && (
                      <button
                        onClick={() => {
                          Frame(events.length - 1);
                          PlayReplay(true);
                          document
                            .querySelector(".stage")
                            ?.scrollIntoView({ block: "start" });
                        }}
                      >
                        <Play />
                        Replay
                      </button>
                    )}
                    {!busy && receipt && (
                      <button
                        onClick={() =>
                          document.querySelector("#report")?.scrollIntoView()
                        }
                      >
                        View results ↓
                      </button>
                    )}
                    {incident && (
                      <button onClick={() => P(incident)}>
                        {incident.name} · Trust {incident.before} →{" "}
                        {incident.after}
                      </button>
                    )}
                  </section>
                  {actions.length > 0 && (
                    <button
                      className="decisions"
                      onClick={() => P({ actions })}
                    >
                      Agent decisions ({actions.length}) →
                    </button>
                  )}
                  <h2>
                    <Activity /> Live activity
                  </h2>
                  <progress
                    max={s.contract.size || size}
                    value={preview ? 0 : s.checkpoint}
                  />
                  <p>
                    {preview ? "Ready" : s.status} ·{" "}
                    {preview ? 0 : s.checkpoint} invoices checked
                  </p>
                  <div className="scroll">
                    {(!last || preview) && (
                      <p>
                        {mode
                          ? "Run this test to see what was blocked and whose trust changed."
                          : "Click a robot to see its passport. Each handoff will appear here as the crew works."}
                      </p>
                    )}
                    {!preview &&
                      events.map((e: any) => (
                        <button
                          key={e.id}
                          className={"row " + e.kind}
                          onClick={() => P(e)}
                        >
                          <small>
                            {e.actor} {e.to ? "→ " + e.to : ""}　
                            {new Date(e.at * 1000).toLocaleTimeString()}
                          </small>
                          {e.title}
                          <span>
                            {e.title === "Tool selected"
                              ? explain[e.message.body.payload.action]
                              : e.detail}
                          </span>
                        </button>
                      ))}
                  </div>
                </article>
              </div>
              {receipt && (
                <article id="report">
                  <small>
                    <ShieldCheck /> SIGNED MISSION REPORT
                  </small>
                  <h2>
                    {s.report.filter((v: any) => v.issue !== "valid").length}{" "}
                    exceptions · ₹
                    {(
                      s.report.reduce((t: number, v: any) => t + v.delta, 0) /
                      100
                    ).toFixed(2)}{" "}
                    difference
                  </h2>
                  <p>
                    {["valid", "duplicate", "missing", "mismatch"]
                      .map(
                        (k) =>
                          k +
                          " " +
                          s.report.filter((v: any) => v.issue === k).length,
                      )
                      .join("  /  ")}
                  </p>
                  <button onClick={() => P(receipt)}>Receipt</button>{" "}
                  <button onClick={() => post("check", receipt)}>
                    Verify signature
                  </button>{" "}
                  <button
                    onClick={() =>
                      download("result.json", {
                        receipt,
                        report: s.report,
                        input: s.data,
                      })
                    }
                  >
                    JSON
                  </button>{" "}
                  <button onClick={() => download("receipt.json", receipt)}>
                    Receipt JSON
                  </button>{" "}
                  <button
                    onClick={() =>
                      download(
                        "ledger.csv",
                        [
                          "id,issue,delta_paise",
                          ...s.report.map((v: any) =>
                            [v.id, v.issue, v.delta].join(","),
                          ),
                        ].join("\n"),
                      )
                    }
                  >
                    CSV
                  </button>
                </article>
              )}
              {s.incidents
                .filter((x: any) => !preview && x.task === s.task)
                .map((x: any) => (
                  <article key={x.task}>
                    <small>INCIDENT REPORT</small>
                    <h2>
                      {x.reason} · {x.name} {x.before} → {x.after}
                    </h2>
                    <button onClick={() => P(x)}>Inspect evidence</button>
                  </article>
                ))}
            </>
          )}
        </main>
      </div>
      {panel && (
        <div className="overlay" onClick={() => P(null)}>
          <article onClick={(e) => e.stopPropagation()}>
            <button style={{ float: "right" }} onClick={() => P(null)}>
              <X />
              Close
            </button>
            <h2>
              {agent
                ? "Agent passport"
                : panel.actions
                  ? "Agent decisions"
                  : "Evidence"}
            </h2>
            {agent && <Meet {...facts} agent={agent} compact />}
            {agent &&
              ["suspend", "quarantine", "revoke"].map((x) => (
                <button
                  key={x}
                  onClick={() =>
                    confirm(
                      x +
                        " " +
                        panel +
                        "? This can cancel the current mission.",
                    ) && ctrl(x + "?name=" + panel)
                  }
                >
                  {x}
                </button>
              ))}
            {agent && (
              <>
                <p>
                  {agent.owner} · {agent.state} · Trust {agent.score}/100
                </p>
                <progress value={agent.score} max="100" />
                <p>
                  Verified runs {agent.wins} · Failures {agent.losses}
                </p>
              </>
            )}
            {panel.actions?.map((e: any) => (
              <section className="coach" key={e.id}>
                <div className="speaker">
                  <Face name={e.actor} />
                  <small>{e.actor}</small>
                </div>
                <h2>{explain[e.message.body.payload.action]}</h2>
                <p>{e.message.body.payload.provider}</p>
              </section>
            ))}
            {panel.title && (
              <>
                <h2>{panel.title}</h2>
                <p>
                  {panel.actor} · {panel.detail}
                </p>
              </>
            )}
            {panel.valid !== undefined && (
              <h2>
                {panel.valid && panel.matches
                  ? "Signature and current report match"
                  : "Check failed"}
              </h2>
            )}
            <details open={!agent && !panel.actions && !panel.title}>
              <summary>Technical details</summary>
              <pre>
                {JSON.stringify(
                  agent
                    ? {
                        ...agent,
                        history: s.scores.filter((x: any) => x.name === panel),
                      }
                    : panel,
                  null,
                  2,
                )}
              </pre>
            </details>
          </article>
        </div>
      )}
      {help && (
        <div className="overlay" onClick={() => Help(false)}>
          <article onClick={(e) => e.stopPropagation()}>
            <div className="speaker">
              <Face name="Nova" />
              <small>NOVA　 /　 GUIDED TOUR</small>
            </div>
            <h1>Your first mission</h1>
            <h2>1 · Launch a practice audit</h2>
            <p>
              Use the defaults. All invoices are fictional. Click a robot to
              inspect its role and trust score.
            </p>
            <h2>2 · Follow the crew</h2>
            <p>
              Discovery shows who qualified. Live activity reveals each signed
              handoff. Pause at any time, then inspect the verified report and
              receipt.
            </p>
            <h2>3 · Challenge the network</h2>
            <p>
              Open Security lab and try Bad work. With self-healing enabled, a
              replacement resumes from the last verified checkpoint. Reset lab
              clears all history.
            </p>
            <h2>Agent intelligence</h2>
            <p>
              {model
                ? "Model configured: " +
                  model +
                  ". Open Agent decisions to see which actions actually used inference."
                : "Running with local rules. Run Start-AI.cmd to install and use the optional model."}
            </p>
            <button
              className="launch"
              onClick={() => {
                Help(false);
                T(0);
                M(0);
              }}
            >
              Back to mission
            </button>
          </article>
        </div>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
