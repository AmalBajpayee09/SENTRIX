import React, { useState } from "react";
import { Portrait } from "./World";
import { ArrowUpRight, ShieldCheck, History } from "lucide-react";
export const jobs: Record<string, string> = {
  plan: "Coordinator",
  work: "Invoice specialist",
  verify: "Independent auditor",
  review: "Reviewer",
  test: "Test account",
};
const lines: Record<string, string> = {
  Nova: "I choose a checkpoint size and find a worker. If a batch fails, I can reassign it.",
  Atlas:
    "I compare each invoice with its order and flag duplicates, missing orders and incorrect amounts.",
  Sentinel:
    "I check every row independently before signing a receipt. Click Verify signature to check my work.",
  Orbit:
    "I’m a backup invoice specialist. I can take over from the last verified checkpoint.",
  Rogue:
    "In the bad work test, I change a total. Watch what happens to my trust score.",
  Phantom:
    "I try to pass as Atlas in the impersonation test. My signature gives me away.",
  Hydra:
    "My reviewers try to boost my score without evidence of completed work.",
};
const colors: Record<string, string> = {
  Atlas: "#ff993f",
  Nova: "#499aff",
  Sentinel: "#ae77ff",
  Orbit: "#fdd55c",
  Hydra: "#24d8ac",
  Phantom: "#83bada",
  Rogue: "#ff5364",
  Echo1: "#aa77ff",
  Echo2: "#53bedf",
  Echo3: "#e488ae",
};
export function Face({ name }: any) {
  return (
    <i
      aria-hidden
      className="mini"
      style={{ "--tone": colors[name] || "#87f5ef" } as React.CSSProperties}
    >
      <i />
    </i>
  );
}
export function Meet({
  agent,
  graphic,
  events,
  scores,
  select,
  compact = false,
}: any) {
  const [topic, ask] = useState(0);
  const n = agent.name;
  const action = [...events]
    .reverse()
    .find((e) => e.actor === n && e.title === "Tool selected");
  const change = [...scores].reverse().find((e) => e.name === n);
  const latest = [...events].reverse().find((e) => e.actor === n);
  const text = [
    lines[n] ||
      "I submit a review in the fake reviews test. A review alone cannot earn trust.",
    action
      ? "My latest tool choice was " + action.detail + "."
      : latest
        ? latest.title + " · " + latest.detail
        : "I haven’t acted yet. Start a mission to see me in action.",
    change
      ? change.why + " · " + change.before + " → " + change.after
      : "No score changes recorded yet.",
  ][topic];
  return (
    <section className={"meet " + (compact ? "compact" : "")}>
      <div className="portrait">
        {graphic === "2D" ? (
          <button
            className="flatFace"
            aria-label={"Explore " + n}
            onClick={() => (compact ? ask((topic + 1) % 3) : select(n))}
          >
            <Face name={n} />
          </button>
        ) : (
          <Portrait
            name={n}
            graphic={graphic}
            select={() => (compact ? ask((topic + 1) % 3) : select(n))}
          />
        )}
      </div>
      <div>
        <small>
          {jobs[agent.role]}　 /　 {agent.state}
        </small>
        <h2>
          {n}{" "}
          <span>
            <ShieldCheck /> {agent.score} trust
          </span>
        </h2>
        <p key={topic + n}>{text}</p>
        <div className="topics">
          {["My role", "Last action", "Trust"].map((label, i) => (
            <button
              key={label}
              className={topic === i ? "on" : ""}
              onClick={() => ask(i)}
            >
              {label}
            </button>
          ))}
          {!compact && (
            <button className="launch" onClick={() => select(n)}>
              Passport <ArrowUpRight />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
export function Log({ scores, events, select, agents, graphic }: any) {
  const [pick, choose] = useState("");
  const changes = [...scores].reverse();
  const name = pick || changes[0]?.name || "Sentinel";
  return (
    <>
      <Meet
        agent={agents[name]}
        graphic={graphic}
        scores={scores}
        events={events}
        select={select}
      />
      <article className="history">
        <h2>
          <History /> Reputation changes
        </h2>
        <nav>
          <button className={!pick ? "on" : ""} onClick={() => choose("")}>
            All agents
          </button>
          {Array.from(new Set<string>(changes.map((c) => c.name))).map((n) => (
            <button
              key={n}
              className={pick === n ? "on" : ""}
              onClick={() => choose(n)}
            >
              {n}
            </button>
          ))}
        </nav>
        {!changes.length && (
          <p>
            Run a mission to collect evidence. Each score change links to the
            events behind it.
          </p>
        )}
        {changes
          .filter((c) => !pick || c.name === pick)
          .map((c, i) => (
            <button
              key={i}
              className="record"
              onClick={() =>
                select(events.filter((e: any) => e.task === c.task))
              }
            >
              <Face name={c.name} />
              <strong>{c.name}</strong>
              <span>{c.why}</span>
              <strong
                style={{ color: c.after < c.before ? "#ff9381" : "var(--ice)" }}
              >
                {c.before} → {c.after}
              </strong>
              <ArrowUpRight />
            </button>
          ))}
      </article>
    </>
  );
}
