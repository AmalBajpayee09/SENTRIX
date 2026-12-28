import json, time, hashlib, sqlite3, uuid
from pathlib import Path
from cryptography.hazmat.primitives.asymmetric.ed25519 import (
    Ed25519PrivateKey,
    Ed25519PublicKey,
)
from cryptography.exceptions import InvalidSignature
from .ledger import indexed, extra_check, generate, reconcile, verify


def canonical(x):
    return json.dumps(
        x, sort_keys=True, separators=(",", ":"), allow_nan=False
    ).encode()


def digest(x):
    return hashlib.sha256(canonical(x)).hexdigest()


def uid():
    return uuid.uuid4().hex


def authentic(doc, key):
    try:
        Ed25519PublicKey.from_public_bytes(bytes.fromhex(key)).verify(
            bytes.fromhex(doc["signature"]), canonical(doc["body"])
        )
        return True
    except (InvalidSignature, KeyError, ValueError, TypeError):
        return False


class Network:
    def __init__(self, folder):
        self.folder = Path(folder)
        self.folder.mkdir(mode=0o700, parents=True, exist_ok=True)
        self.db = sqlite3.connect(self.folder / "network.db", check_same_thread=False)
        self.db.execute(
            "create table if not exists state(id integer primary key, doc text)"
        )
        self.keys = {}
        row = self.db.execute("select doc from state").fetchone()
        if row:
            self.s = json.loads(row[0])
            for name in self.s["agents"]:
                self.key(name)
            if self.s["status"] in ("Running", "Paused"):
                self.close("Interrupted")
        else:
            self.reset()

    def key(self, name):
        path = self.folder / (name + ".key")
        if not path.exists():
            with path.open("xb") as f:
                f.write(Ed25519PrivateKey.generate().private_bytes_raw())
            path.chmod(0o600)
        self.keys[name] = Ed25519PrivateKey.from_private_bytes(path.read_bytes())
        return self.keys[name].public_key().public_bytes_raw().hex()

    def save(self):
        with self.db:
            self.db.execute("replace into state values(1,?)", (json.dumps(self.s),))

    def reset(self):
        self.s = dict(
            status="Ready",
            agents={},
            events=[],
            seen=[],
            receipts=[],
            reviews=[],
            scores=[],
            incidents=[],
            task="",
            scenario="",
            halt=False,
            ranking=[],
            report=[],
            data={},
            contract={},
            team=[],
            checkpoint=0,
        )
        for name, role, level in [
            ("Nova", "plan", 100),
            ("Atlas", "work", 97),
            ("Sentinel", "verify", 98),
            ("Orbit", "work", 86),
            ("Rogue", "work", 100),
            ("Phantom", "test", 0),
            ("Hydra", "test", 0),
            ("Echo1", "review", 0),
            ("Echo2", "review", 0),
            ("Echo3", "review", 0),
        ]:
            self.s["agents"][name] = dict(
                name=name,
                owner="Lab-" + ("Hydra" if name.startswith("Echo") else name),
                role=role,
                skill=level,
                score=60,
                wins=0,
                losses=0,
                state="Available",
                public=self.key(name),
                permissions=[role, "review"],
                version="1.0",
            )
        self.save()

    def event(self, actor, title, detail="", kind="info", **extra):
        events = self.s["events"]
        item = dict(
            id=len(events) + 1,
            task=self.s["task"],
            at=time.time(),
            actor=actor,
            title=title,
            detail=detail,
            kind=kind,
            snapshot=dict(
                checkpoint=extra.pop("verified_until", self.s["checkpoint"]),
                team=list(self.s["team"]),
                scores={n: a["score"] for n, a in self.s["agents"].items()},
                states={n: a["state"] for n, a in self.s["agents"].items()},
            ),
            previous=events[-1]["hash"] if events else "",
            **extra,
        )
        events.append(dict(item, hash=digest(item)))
        self.save()

    def sign(self, name, body):
        return dict(body=body, signature=self.keys[name].sign(canonical(body)).hex())

    def envelope(self, actor, to, action, payload, claim=None):
        return self.sign(
            actor,
            dict(
                sender=claim or actor,
                to=to,
                action=action,
                task=self.s["task"],
                payload=payload,
                hash=digest(payload),
                nonce=uid(),
                time=time.time(),
            ),
        )

    def check(self, msg):
        b = msg["body"]
        a = self.s["agents"].get(b["sender"])
        if not a or not authentic(msg, a["public"]):
            return "Signature mismatch"
        if b["nonce"] in self.s["seen"]:
            return "Replay"
        if b["hash"] != digest(b["payload"]) or abs(time.time() - b["time"]) > 60:
            return "Invalid payload or time"
        if (
            self.s["halt"]
            or self.s["status"] != "Running"
            or b["task"] != self.s["task"]
        ):
            return "Inactive contract"
        if a["state"] != "Available" or b["action"] not in a["permissions"]:
            return "Permission denied"
        if b["action"] in ("work", "verify") and a["name"] not in self.s["team"]:
            return "Outside assignment"
        self.s["seen"].append(b["nonce"])
        return ""

    def send(self, actor, to, title, detail, payload, *, verified_until=None):
        msg = self.envelope(actor, to, self.s["agents"][actor]["role"], payload)
        error = self.check(msg)
        if error:
            raise ValueError(error)
        self.event(
            actor,
            title,
            detail,
            to=to,
            message=msg,
            verified_until=(
                self.s["checkpoint"] if verified_until is None else verified_until
            ),
        )

    def rank(self, role):
        s = self.s
        rows = []
        for name, a in s["agents"].items():
            reason = ""
            if role != a["role"] or role not in a["permissions"]:
                reason = "Skill or permission"
            elif a["state"] != "Available":
                reason = a["state"]
            elif name == "Rogue" and s["scenario"] != "bad-work":
                reason = "Lab only"
            elif (
                role == "work"
                and s["scenario"] == "bad-work"
                and s["agents"]["Rogue"]["state"] == "Available"
                and name != "Rogue"
            ):
                reason = "Reserve until failure"
            elif a["owner"] in [s["agents"][n]["owner"] for n in s["team"]]:
                reason = "Owner conflict"
            elif not authentic(self.sign(name, "probe"), a["public"]):
                reason = "Identity"
            reliability = (a["wins"] + 1) / (a["wins"] + a["losses"] + 2)
            score = round(
                0.4 * a["skill"] + 0.3 * a["score"] + 20 * reliability + 10, 2
            )
            rows.append(
                dict(
                    name=name,
                    score=score,
                    reason=reason,
                    skill=a["skill"],
                    trust=a["score"],
                    reliability=round(reliability * 100, 1),
                )
            )
        rows.sort(key=lambda x: (bool(x["reason"]), -x["score"]))
        s["ranking"].append(dict(role=role, candidates=rows))
        if rows[0]["reason"]:
            raise ValueError("No eligible " + role)
        return rows[0]["name"]

    def adjust(self, name, delta, why):
        s = self.s
        if any(
            x["task"] == s["task"] and x["name"] == name and x["why"] == why
            for x in s["scores"]
        ):
            return
        a = s["agents"][name]
        before = a["score"]
        a["score"] = max(0, min(100, before + delta))
        a["wins" if delta > 0 else "losses"] += 1
        s["scores"].append(
            dict(name=name, task=s["task"], before=before, after=a["score"], why=why)
        )

    def review(self, msg):
        err = self.check(msg)
        if err:
            return err
        b = msg["body"]
        author = b["sender"]
        target = b["payload"]["target"]
        receipt = next(
            (
                r
                for r in self.s["receipts"]
                if r["body"]["task"] == b["payload"]["task"]
            ),
            None,
        )
        if not receipt or not self.valid_receipt(receipt):
            return "No verified receipt"
        if self.s["agents"][author]["owner"] == self.s["agents"][target]["owner"]:
            return "Shared owner"
        if not {author, target} <= set(receipt["body"]["team"]):
            return "Nonparticipant"
        k = [author, receipt["body"]["task"]]
        if k in self.s["reviews"]:
            return "Duplicate"
        self.s["reviews"].append(k)
        return ""

    def valid_receipt(self, r):
        return authentic(r, self.s["agents"]["Sentinel"]["public"])

    def incident(self, name, penalty, reason, evidence):
        a = self.s["agents"][name]
        before = a["score"]
        self.adjust(name, -penalty, reason)
        a["state"] = "Quarantined"
        self.s["incidents"].append(
            dict(
                task=self.s["task"],
                name=name,
                before=before,
                after=a["score"],
                reason=reason,
                evidence=evidence,
            )
        )
        self.event(
            name,
            "Blocked · " + reason,
            f"{name} isolated · Trust {before} → {a['score']}",
            "danger",
            evidence=evidence,
        )

    def close(self, status):
        self.s["status"] = status
        self.event("Control", status)

    def start(
        self,
        scenario="mission",
        seed=42,
        size=100,
        heal=True,
        use_model=False,
        planning=(25, "Local policy", "Default checkpoint interval"),
    ):
        s = self.s
        if s["halt"] or s["status"] in ("Running", "Paused"):
            raise ValueError("Control locked")
        if scenario not in ("mission", "impersonation", "fake-reviews", "bad-work"):
            raise ValueError("Unknown scenario")
        attacker = {
            "impersonation": "Phantom",
            "fake-reviews": "Hydra",
            "bad-work": "Rogue",
        }.get(scenario)
        if attacker and s["agents"][attacker]["state"] != "Available":
            raise ValueError("Reset lab before repeating this scenario")
        s.update(
            status="Running",
            scenario=scenario,
            choices={},
            tamper=None,
            use_model=use_model,
            task=uid(),
            report=[],
            checkpoint=0,
            ranking=[],
            team=["Nova"],
            data=generate(seed, size),
        )
        s["contract"] = dict(
            task=s["task"],
            seed=seed,
            size=size,
            retries=int(heal),
            input=digest(s["data"]),
            rule="One invoice per PO, exact paise, first occurrence wins",
            batch=planning[0],
            provider=planning[1],
            reason=planning[2],
        )
        self.flow = self.run()
        self.event("Control", "Mission started", scenario)

    def step(self):
        if self.s["status"] != "Running":
            return
        try:
            next(self.flow)
        except StopIteration:
            pass
        except ValueError as exc:
            self.close("Review required · " + str(exc))

    def run(self):
        s = self.s
        mode = s["scenario"]
        if mode == "impersonation":
            msg = self.envelope("Phantom", "Nova", "work", {}, "Atlas")
            proof = self.envelope("Phantom", "Nova", "test", msg)
            if self.check(proof):
                raise ValueError("Unattributed")
            self.event(
                "Phantom",
                "Claiming Atlas identity",
                "Signed test transport",
                message=proof,
            )
            yield
            err = self.check(msg)
            if not err:
                return self.close("Not blocked")
            self.incident("Phantom", 30, err, msg)
            return self.close("Blocked")
        if mode == "fake-reviews":
            request = self.envelope(
                "Hydra", "Echo1", "test", dict(target="Hydra", stars=5)
            )
            if self.check(request):
                raise ValueError("Unattributed")
            self.event(
                "Hydra",
                "Soliciting unearned reviews",
                "Three linked accounts",
                message=request,
            )
            yield
            for n in range(1, 4):
                author = "Echo" + str(n)
                msg = self.envelope(
                    author,
                    "Hydra",
                    "review",
                    dict(task=s["task"], target="Hydra", stars=5),
                )
                err = self.review(msg)
                if not err:
                    return self.close("Not blocked")
                self.event(author, "Review rejected", err, "danger", message=msg)
                yield
            self.incident("Hydra", 25, "Coordinated fake reviews", request)
            return self.close("Blocked")
        contract = s["contract"]
        self.send(
            "Nova",
            "Registry",
            "Finding partners",
            "Reconciliation + independent verification",
            contract,
        )
        yield
        worker = self.rank("work")
        s["team"].append(worker)
        verifier = self.rank("verify")
        s["team"].append(verifier)
        self.send(
            "Nova",
            worker,
            "Team selected",
            worker + " and " + verifier + " ranked first",
            list(s["team"]),
        )
        yield
        self.send(
            verifier,
            "Nova",
            "Verification accepted",
            "Independent recalculation",
            contract,
        )
        yield
        end = contract["size"]
        attempts = 0
        while s["checkpoint"] < end:
            start = s["checkpoint"]
            stop = min(start + contract["batch"], end)
            self.send(
                worker,
                "Nova",
                "Batch accepted",
                f"Invoices {start+1}–{stop}",
                [start, stop],
            )
            yield
            tool = indexed if s["choices"].get("work") == "index" else reconcile
            batch = tool(s["data"], start, stop)
            if worker == "Rogue" and (start > 0 or stop == end):
                contract_delta = batch[0]["delta"]
                batch[0]["delta"] += 500
                s["tamper"] = dict(
                    row=start + 1, expected=contract_delta, submitted=batch[0]["delta"]
                )
            self.send(
                worker,
                verifier,
                "Artifact submitted",
                str(len(batch)) + " records",
                batch,
            )
            yield
            errors = verify(s["data"], start, stop, batch)
            extra = s["choices"].get("verify", "coverage")
            if not extra_check(s["data"], start, stop, batch, extra):
                errors.append(extra)
            self.send(
                verifier,
                "Nova",
                "Verification failed" if errors else "Batch verified",
                f"Incorrect rows {errors}" if errors else f"{stop} / {end} checked",
                dict(errors=errors, hash=digest(batch), extra=extra),
                verified_until=start if errors else stop,
            )
            if errors:
                self.incident(worker, 20, "Incorrect result", errors)
                s["team"].remove(worker)
                if attempts >= contract["retries"]:
                    return self.close("Rejected")
                attempts += 1
                yield
                worker = self.rank("work")
                s["team"].append(worker)
                self.send(
                    "Nova",
                    worker,
                    "Recovery · " + worker,
                    f"Resume at verified row {start}",
                    start,
                )
            else:
                s["report"].extend(batch)
                s["checkpoint"] = stop
                self.save()
            yield
        if verify(s["data"], 0, end, s["report"]):
            raise ValueError("Full audit failed")
        for name in s["team"]:
            self.adjust(name, 5, "Verified work")
        receipt = self.sign(
            verifier,
            dict(
                task=s["task"],
                contract=digest(contract),
                input=contract["input"],
                output=digest(s["report"]),
                team=s["team"],
                policy="1.0",
                time=time.time(),
                rows=end,
                recovered=bool(attempts),
                changes=[r for r in s["scores"] if r["task"] == s["task"]],
            ),
        )
        s["receipts"].append(receipt)
        s["status"] = "Verified"
        self.event(
            verifier,
            "Verified",
            f"{end} invoices · Receipt signed",
            "success",
            receipt=receipt,
        )
