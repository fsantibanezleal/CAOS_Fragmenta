"""Shared readers and formatters for the report's table and figure scripts.

Every number the report prints is read from the committed artifacts under ``data/derived`` (and, for the
contract tables, from the schema files under ``docs/contracts/schemas``) through this module. Nothing is typed.
"""

from __future__ import annotations

import json
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
DERIVED = ROOT / "data" / "derived"
SCHEMAS = ROOT / "docs" / "contracts" / "schemas"
REPORT = Path(__file__).resolve().parents[1]
GENERATED = REPORT / "generated"
FIGURES = REPORT / "figures"

#: arm id -> the name the report uses, in the order the report lists them
NAMES = {
    "null": "null (training mean)",
    "oracle": "oracle (measurement)",
    "kuznetsov": "Kuznetsov, site rock factor",
    "kuznetsov-transfer": "Kuznetsov, transferred rock factor",
    "kuznetsov-capped": "Kuznetsov, capped at block",
    "group-discriminant": "group router",
    "published-regression": "published regression",
    "refitted-regression": "refitted regression",
    "published-neural-net": "published network",
    "svr-rbf": "SVR, radial kernel",
    "svr-poly": "SVR, polynomial kernel",
    "random-forest": "random forest",
    "xgboost": "gradient boosting",
    "stacking": "stacking ensemble",
    "gaussian-process": "Gaussian process",
    "quantile-boosting": "quantile gradient boosting",
    "pooled-rock-factor": "partially pooled rock factor",
    "site-centred-residual": "site-centred residual learner",
}
ORDER = list(NAMES)
#: camel-case stems for the TeX macros (letters only)
STEM = {
    "null": "Null",
    "oracle": "Oracle",
    "kuznetsov": "KuzSite",
    "kuznetsov-transfer": "KuzTransfer",
    "kuznetsov-capped": "KuzCapped",
    "group-discriminant": "Router",
    "published-regression": "PubReg",
    "refitted-regression": "RefReg",
    "published-neural-net": "PubNet",
    "svr-rbf": "SvrRbf",
    "svr-poly": "SvrPoly",
    "random-forest": "RandForest",
    "xgboost": "Boost",
    "stacking": "Stack",
    "gaussian-process": "GaussProc",
    "quantile-boosting": "QuantBoost",
    "pooled-rock-factor": "Pooled",
    "site-centred-residual": "Resid",
}
FEATURES = ["S_over_B", "H_over_B", "B_over_D", "T_over_B", "Pf_kg_m3", "XB_m", "E_GPa"]


def load(rel: str) -> dict:
    return json.loads((DERIVED / rel).read_text(encoding="utf-8"))


def benchmark() -> dict:
    return load("benchmark.json")


def index() -> dict:
    return load("manifests/index.json")


def schema(name: str) -> dict:
    return json.loads((SCHEMAS / f"{name}.schema.json").read_text(encoding="utf-8"))


def num(value: float | None, digits: int = 3, signed: bool = False) -> str:
    """A number for a TeX table or sentence: a real minus sign in math mode, ``n/a`` for none."""
    if value is None or (isinstance(value, float) and math.isnan(value)):
        return "n/a"
    text = f"{value:.{digits}f}"
    if text.startswith("-"):
        return "$-$" + text[1:]
    return ("+" if signed and value > 0 else "") + text


def interval(pair: list[float] | None, digits: int = 2) -> str:
    if not pair:
        return "n/a"
    return f"{num(pair[0], digits)} to {num(pair[1], digits)}"


_ESCAPES = {"\\": r"\textbackslash{}", "&": r"\&", "%": r"\%", "_": r"\_\allowbreak{}", "#": r"\#", "$": r"\$",
            "{": r"\{", "}": r"\}"}


def esc(text: str) -> str:
    """Escape the characters of plain text that LaTeX treats as commands (one pass, so no escape is escaped twice)."""
    return "".join(_ESCAPES.get(ch, ch) for ch in text)


def write(name: str, text: str) -> None:
    GENERATED.mkdir(parents=True, exist_ok=True)
    (GENERATED / name).write_text(text.rstrip("\n") + "\n", encoding="utf-8", newline="\n")


def tabular(columns: str, header: list[str], rows: list[list[str]], *, small: bool = True) -> str:
    """A booktabs tabular, the body of a table float the caller wraps."""
    size = "\\small\n" if small else ""
    lines = [size + f"\\begin{{tabular}}{{{columns}}}", "\\toprule", " & ".join(header) + " \\\\", "\\midrule"]
    lines += [" & ".join(r) + " \\\\" for r in rows]
    lines += ["\\bottomrule", "\\end{tabular}"]
    return "\n".join(lines)


def corpus_rows() -> list[dict]:
    return benchmark()["corpus_rows"]


def ln(x: float) -> float:
    return math.log(x)


def between_site_share(rows: list[dict]) -> tuple[float, float, float, dict[str, float]]:
    """Share of the variance of ln x50 that lies between sites, with the two sums of squares and the site means."""
    values = [(r["site"], ln(r["x50_m"])) for r in rows]
    grand = sum(v for _, v in values) / len(values)
    by_site: dict[str, list[float]] = {}
    for site, v in values:
        by_site.setdefault(site, []).append(v)
    means = {s: sum(v) / len(v) for s, v in by_site.items()}
    ss_total = sum((v - grand) ** 2 for _, v in values)
    ss_between = sum(len(by_site[s]) * (means[s] - grand) ** 2 for s in by_site)
    return ss_between / ss_total, ss_between, ss_total, means


#: the discriminant of Hudaverdi et al. 2010 Eq. 8 (coefficients as printed in docs/methods/05_router-and-regressions.md)
ROUTER = {"S_over_B": 4.467, "H_over_B": -0.551, "B_over_D": -0.123, "T_over_B": 1.642, "Pf_kg_m3": -3.005,
          "XB_m": 0.309, "E_GPa": 0.208}
ROUTER_INTERCEPT = 3.577
ROUTER_THRESHOLD = 11.821


def router_score(features: list[float]) -> float:
    return sum(ROUTER[k] * v for k, v in zip(FEATURES, features)) + ROUTER_INTERCEPT
