"""Synthetic ledger. All amounts in paise. Each PO authorizes one invoice."""

import random


def generate(seed, size):
    rng = random.Random(seed)
    orders = {str(i): rng.randrange(1000, 900000) for i in range(size)}
    rows = []
    for i in range(size):
        ref = str(i)
        amount = orders[ref]
        kind = rng.randrange(9) if i > 3 else i
        if kind == 1:
            amount += rng.randrange(1, 9999)
        if kind == 2:
            ref = "missing-" + ref
        if kind == 3:
            ref = "0"
        rows.append(
            dict(
                id=i,
                po=ref,
                vendor="V" + str(i % 3 if kind != 3 else 0),
                amount=amount,
                paid=amount,
            )
        )
    return dict(orders=orders, rows=rows)


def reconcile(data, start, end):
    seen = set()
    out = []
    for row in data["rows"][:end]:
        key = row["po"]
        due = data["orders"].get(key)
        issue = "valid"
        if key in seen:
            issue = "duplicate"
        elif due is None:
            issue = "missing"
        elif row["paid"] != due:
            issue = "mismatch"
        seen.add(key)
        if row["id"] >= start:
            out.append(
                dict(
                    id=row["id"],
                    issue=issue,
                    delta=row["paid"] - (due if issue in ("valid", "mismatch") else 0),
                )
            )
    return out


def verify(data, start, end, output):
    """Separate first-occurrence map and full structural comparison."""
    first = {}
    for r in data["rows"]:
        first.setdefault(r["po"], r["id"])
    errors = []
    if not isinstance(output, list) or len(output) != end - start:
        return ["coverage"]
    for r, got in zip(data["rows"][start:end], output):
        p = r["po"]
        category = (
            "missing"
            if p not in data["orders"]
            else (
                "duplicate"
                if first[p] != r["id"]
                else "valid" if data["orders"][p] == r["amount"] else "mismatch"
            )
        )
        expected = data["orders"].get(p, 0) if first[p] == r["id"] else 0
        if (
            got != dict(id=r["id"], issue=category, delta=r["amount"] - expected)
            or type(got.get("delta")) != int
            or type(got.get("id")) != int
        ):
            errors.append(r["id"])
    return errors


def indexed(data, start, end):
    by_order = {}
    for row in data["rows"]:
        by_order.setdefault(row["po"], []).append(row["id"])
    result = []
    for row in data["rows"][start:end]:
        p = row["po"]
        expected = data["orders"].get(p)
        if by_order[p][0] != row["id"]:
            issue = "duplicate"
        elif expected is None:
            issue = "missing"
        elif expected != row["amount"]:
            issue = "mismatch"
        else:
            issue = "valid"
        result.append(
            dict(
                id=row["id"],
                issue=issue,
                delta=row["amount"]
                - (expected if issue in ("valid", "mismatch") else 0),
            )
        )
    return result


def extra_check(data, start, end, batch, choice):
    if choice == "totals":
        seen = {r["po"] for r in data["rows"][:start]}
        rows = data["rows"][start:end]
        due = sum(data["orders"].get(k, 0) for k in {r["po"] for r in rows} - seen)
        return sum(r["paid"] for r in rows) - due == sum(r["delta"] for r in batch)
    return [r["id"] for r in batch] == list(range(start, end))
