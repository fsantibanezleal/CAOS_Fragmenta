"""Shared readers for the figure, table and ablation scripts of the pooled-rock-factor paper.

Every number the paper prints is read from one benchmark document through this module. The document is the
product's baked ``data/derived/benchmark.json`` when that file carries the verdicts of the two proposed methods
(``verdict.proposed_methods``); otherwise the path of the engine's benchmark document (schema
``blastfrag.benchmark/v3.1``) is passed on the command line with ``--doc``. ``generated/source.json`` records
which of the two a run read, with the digest of the file, so a regeneration can be checked against it.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import math
import sys
from pathlib import Path

PAPER = Path(__file__).resolve().parents[1]
ROOT = PAPER.parents[1]
BAKED = ROOT / "data" / "derived" / "benchmark.json"
GENERATED = PAPER / "generated"
FIGURES = PAPER / "figures"

#: arm id -> the name the paper uses
NAMES = {
    "kuznetsov-capped": "Kuznetsov, capped at block",
    "kuznetsov": "Kuznetsov, site factor",
    "kuznetsov-transfer": "Kuznetsov, transferred factor",
    "site-centred-residual": "site-centred residual",
    "pooled-rock-factor": "pooled rock factor",
    "quantile-boosting": "quantile boosting (median)",
    "gaussian-process": "Gaussian process",
    "xgboost": "gradient boosting",
    "stacking": "stacking ensemble",
    "random-forest": "random forest",
    "svr-rbf": "SVR, radial kernel",
    "published-neural-net": "published network",
    "null": "null (training mean)",
}
ORDER = list(NAMES)

#: arm id -> the name a sentence uses (a table label such as "Kuznetsov, capped at block" is not a noun)
PROSE = {
    **NAMES,
    "kuznetsov-capped": "Kuznetsov equation capped at the in-situ block size",
    "kuznetsov": "Kuznetsov equation with the site rock factor",
    "kuznetsov-transfer": "Kuznetsov equation with the transferred rock factor",
    "svr-rbf": "support vector regression with a radial kernel",
    "null": "constant predictor (the training mean)",
}


def parse_args(description: str) -> argparse.Namespace:
    ap = argparse.ArgumentParser(description=description)
    ap.add_argument("--doc", type=Path, default=None,
                    help="engine benchmark document (blastfrag.benchmark/v3.1); used only when the baked "
                         "benchmark does not carry verdict.proposed_methods")
    ap.add_argument("--engine", type=Path, default=None, help="blastfrag 0.5.0 checkout (ablation only)")
    return ap.parse_args()


def load_doc(doc: Path | None) -> tuple[dict, str, Path]:
    """The benchmark document, a label saying which source it is, and its path."""
    if BAKED.is_file():
        baked = json.loads(BAKED.read_text(encoding="utf-8"))
        if "proposed_methods" in baked.get("verdict", {}):
            return baked, "data/derived/benchmark.json", BAKED
    if doc is None:
        sys.exit("the baked benchmark has no verdict.proposed_methods: pass the engine document with --doc")
    return json.loads(doc.read_text(encoding="utf-8")), "engine benchmark document", doc


def site_context() -> dict:
    """The corpus rows and the per-site metadata of the baked benchmark (the engine document has neither)."""
    baked = json.loads(BAKED.read_text(encoding="utf-8"))
    return {"corpus_rows": baked["corpus_rows"], "site_meta": baked["site_meta"]}


def write_source_receipt(label: str, path: Path, doc: dict) -> None:
    GENERATED.mkdir(exist_ok=True)
    receipt = {
        "source": label,
        "sha256": hashlib.sha256(path.read_bytes()).hexdigest(),
        "schema": doc.get("schema"),
        "dataset_digest": doc.get("dataset_digest"),
    }
    (GENERATED / "source.json").write_text(json.dumps(receipt, indent=2) + "\n", encoding="utf-8")


def f(x: float | None, nd: int = 3) -> str:
    """A number as the paper prints it: fixed decimals, a true minus sign, '--' for undefined."""
    if x is None or (isinstance(x, float) and math.isnan(x)):
        return "--"
    s = f"{x:.{nd}f}"
    return s.replace("-", "$-$") if s.startswith("-") else s


def interval(lo: float | None, hi: float | None, nd: int = 2) -> str:
    if lo is None or hi is None:
        return "--"
    return f"[{f(lo, nd)}, {f(hi, nd)}]"


def det(entry: dict) -> dict:
    """An arm's record: the engine document nests it under ``detail``, the product's baked benchmark holds it directly."""
    return entry["detail"] if "detail" in entry else entry


def lso(doc: dict, arm: str) -> dict:
    return det(doc["protocols"]["leave-one-site-out"]["arms"][arm])


def support(doc: dict, arm: str, which: str = "geometry") -> dict:
    return lso(doc, arm)["supports"][which]


def run(main) -> None:
    """Run a script's ``main``; a field the benchmark document lacks stops it with a message that names the field."""
    import traceback

    try:
        main()
    except KeyError as err:
        frame = traceback.extract_tb(err.__traceback__)[-1]
        sys.exit(f"the benchmark document has no field {err.args[0]!r} (read at {Path(frame.filename).name}:{frame.lineno}); "
                 "no default is substituted")
