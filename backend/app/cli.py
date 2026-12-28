import sys, tempfile, json
from .network import Network

with tempfile.TemporaryDirectory() as d:
    n = Network(d)
    n.start({"demo": "mission", "recovery": "bad-work"}.get(sys.argv[-1], sys.argv[-1]))
    while n.s["status"] == "Running":
        n.step()
    print(
        json.dumps(
            {k: n.s[k] for k in ["status", "scores", "incidents", "receipts"]}, indent=2
        )
    )
    n.db.close()
