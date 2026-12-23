"""Facts that prose states by hand, held to the file each one comes from.

A version, a count or a computed weight written in a document goes stale without any gate noticing: the
notebook count, the pinned engine and the calibration weight of the shrunk anchor all did. Each test reads the
source and fails with the document that disagrees.
"""

from __future__ import annotations

import json
import re
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
WORDS = {
    20: "Twenty",
    21: "Twenty-one",
    22: "Twenty-two",
    23: "Twenty-three",
    24: "Twenty-four",
    25: "Twenty-five",
    26: "Twenty-six",
    27: "Twenty-seven",
    28: "Twenty-eight",
    29: "Twenty-nine",
    30: "Thirty",
}
TOPICS = {6: "six", 7: "seven", 8: "eight", 9: "nine"}
#: the name a row of docs/frameworks.md uses -> its package in frontend/package.json
NPM = {
    "React, react-dom": "react",
    "react-router": "react-router",
    "@fasl-work/caos-app-shell": "@fasl-work/caos-app-shell",
    "uPlot": "uplot",
    "three.js": "three",
    "KaTeX": "katex",
    "Vite": "vite",
    "TypeScript": "typescript",
    "Vitest": "vitest",
    "Playwright": "playwright",
}
CALIBRATION_NOTEBOOK = "07-learning-at-a-new-mine/04-a-learned-correction-inside-a-campaign.ipynb"


def read(rel: str) -> str:
    return (ROOT / rel).read_text(encoding="utf-8")


def python_pins() -> dict[str, str]:
    return dict(
        re.findall(r"^([\w-]+)(?:\[\w+\])?==([\d.]+)", read("requirements-precompute.txt"), re.MULTILINE)
    )


def npm_pins() -> dict[str, str]:
    package = json.loads(read("frontend/package.json"))
    return {**package["dependencies"], **package["devDependencies"]}


def calibrations() -> tuple[dict, list[dict]]:
    """The variance components of the transfer form: on the whole corpus, and of each held-out fit."""
    b = json.loads(read("data/derived/benchmark.json"))
    arm = b["protocols"]["leave-one-site-out"]["arms"]["shrunk-anchor-transfer"]
    whole = b["extensions"]["shrunk_anchor"]["full_corpus_fit"]["shrunk-anchor-transfer"]["calibration"]
    return whole, [s["calibration"] for s in arm["fit_summaries"].values()]


def weight(c: dict, k: int) -> float:
    """The weight of the calibration on the mean log error of k revealed blasts."""
    return k * c["tau2"] / (k * c["tau2"] + c["sig2"])


def test_the_readme_counts_the_notebooks_and_topics_there_are():
    trees = {
        lang: sorted(
            p.relative_to(ROOT / "notebooks" / lang).as_posix()
            for p in (ROOT / "notebooks" / lang).glob("*/*.ipynb")
        )
        for lang in ("en", "es")
    }
    assert trees["en"] == trees["es"]
    row = next(line for line in read("README.md").splitlines() if line.startswith("| Notebooks |"))
    topics = {path.split("/")[0] for path in trees["en"]}
    assert f"| {WORDS[len(trees['en'])]} didactic notebooks" in row
    assert f"in {TOPICS[len(topics)]} topics" in row


def test_every_stated_version_of_the_engine_is_the_pinned_one():
    pin = python_pins()["blastfrag"]
    files = [
        p
        for base in ("docs/frameworks", "docs/guides")
        for p in (ROOT / base).rglob("*")
        if p.suffix in (".md", ".py")
    ]
    files += [
        ROOT / "docs/frameworks.md",
        ROOT / "README.md",
        *(ROOT / "notebooks").glob("*.md"),
        *(ROOT / "notebooks").glob("e[ns]/README.md"),
    ]
    stated = re.compile(
        r"blastfrag(?:\[\w+\])?==([\d.]+\d)|(?:pinned|fijado en) `([\d.]+)`"
        r"|pinned here at ([\d.]+\d)|`blastfrag` ([\d.]+\d)"
    )
    found, wrong = 0, []
    for path in files:
        for m in stated.finditer(path.read_text(encoding="utf-8")):
            found += 1
            version = next(g for g in m.groups() if g)
            if version != pin:
                wrong.append(f"{path.relative_to(ROOT).as_posix()}: {m.group(0)!r}, the pin is {pin}")
    assert found >= 12, "the pattern no longer finds the stated versions"
    assert not wrong, "\n".join(wrong)


def test_the_version_table_of_the_frameworks_page_is_the_pin_files():
    rows = dict(
        re.findall(
            r"^\| ([^|]+) \| ([\d.]+) \| "
            r"`(?:requirements-precompute\.txt|frontend/package\.json)` \(exact\) \|$",
            read("docs/frameworks.md"),
            re.MULTILINE,
        )
    )
    py, npm = python_pins(), npm_pins()
    expected = {
        **{name: py[name] for name in ("blastfrag", "numpy", "scikit-learn", "xgboost")},
        **{name: npm[package] for name, package in NPM.items()},
    }
    assert rows == expected


def test_the_paper_prints_the_calibration_weights_of_the_benchmark():
    whole, held_out = calibrations()
    macros = dict(
        re.findall(
            r"\\newcommand\{\\N(\w+)\}\{([^}]*)\}",
            read("manuscripts/pooled-rock-factor/generated/numbers.tex"),
        )
    )
    for k, name in ((1, "One"), (5, "Five")):
        weights = [weight(c, k) for c in held_out]
        assert macros[f"AnchorWeight{name}Lo"] == f"{min(weights):.2f}"
        assert macros[f"AnchorWeight{name}Hi"] == f"{max(weights):.2f}"
    assert (macros["AnchorTauSq"], macros["AnchorSigSq"]) == (f"{whole['tau2']:.3f}", f"{whole['sig2']:.3f}")
    # the paper says that the first blast moves the level most of the way: a weight above one half in every
    # held-out fit
    assert min(weight(c, 1) for c in held_out) > 0.5


@pytest.mark.parametrize(
    ("rel", "comma"),
    [
        ("docs/methods/17_shrunk-anchor.md", False),
        (f"notebooks/en/{CALIBRATION_NOTEBOOK}", False),
        (f"notebooks/es/{CALIBRATION_NOTEBOOK}", True),
    ],
)
def test_the_calibration_weight_is_stated_as_the_fit_gives_it(rel, comma):
    whole, _ = calibrations()
    text = read(rel)
    if rel.endswith(".ipynb"):
        text = "\n".join(
            "".join(c["source"]) for c in json.loads(text)["cells"] if c["cell_type"] == "markdown"
        )
    for k in (1, 5):
        number = f"{weight(whole, k):.2f}"
        assert (number.replace(".", ",") if comma else number) in text, (
            f"{rel} does not state {number} at {k} blasts"
        )


def test_no_document_says_one_blast_moves_the_level_a_little():
    phrases = ("moves the level a little", "mueve el nivel poco")
    files = [
        *(ROOT / "docs/methods").glob("*.md"),
        *(ROOT / "manuscripts").rglob("*.tex"),
        *(ROOT / "notebooks").rglob("*.ipynb"),
        *(ROOT / "frontend/src/pages").rglob("*.tsx"),
    ]
    assert [
        p.relative_to(ROOT).as_posix()
        for p in files
        if any(s in p.read_text(encoding="utf-8") for s in phrases)
    ] == []


def test_the_controls_page_prints_the_counts_of_the_artifacts():
    degenerate = json.loads(read("data/derived/ctrl-degenerate/case.json"))
    cells = [cell for arm in degenerate["predictions"].values() for cell in arm.values()]
    assert all(cell["abstained"] for cell in cells)
    designs = degenerate["controls"]["degenerate_negative_control"]["n_degenerate"]
    field = json.loads(read("data/derived/real-granite-ne/case.json"))
    stamped = field["controls"]["extrapolation_control"]["n_predictions"]
    page = read("docs/cases/02_the-controls.md")
    arms = len(degenerate["predictions"])
    assert f"all {arms} arms refused all {designs} designs ({len(cells)} of {len(cells)} cells)" in page
    assert f"| {stamped} predictions, none unstamped |" in page


#: the predictors of the ladder before engine 0.5.0; the notebooks that run "the earlier ladder" run these
EARLIER = {
    "null", "oracle", "kuznetsov", "kuznetsov-transfer", "kuznetsov-capped", "group-discriminant",
    "published-regression", "refitted-regression", "published-neural-net", "svr-rbf", "svr-poly",
    "random-forest", "xgboost", "stacking",
}  # fmt: skip


def benchmark_arms() -> set[str]:
    return set(json.loads(read("data/derived/benchmark.json"))["protocols"]["leave-one-site-out"]["arms"])


def notebook_cells(kind: str) -> dict[str, str]:
    return {
        p.relative_to(ROOT).as_posix(): "\n".join(
            "".join(c["source"])
            for c in json.loads(p.read_text(encoding="utf-8"))["cells"]
            if c["cell_type"] == kind
        )
        for p in sorted((ROOT / "notebooks").glob("e[ns]/*/*.ipynb"))
    }


def test_a_notebook_of_the_earlier_ladder_leaves_out_every_newer_predictor():
    """Their text counts fourteen predictors; an arm added later joined the run without joining the text."""
    listed = {
        rel: set(re.findall(r'"([\w-]+)"', m.group(1)))
        for rel, code in notebook_cells("code").items()
        if (m := re.search(r"^NEWER = \(([^)]*)\)", code, re.MULTILINE))
    }
    assert len(listed) == 8, sorted(listed)
    newer = benchmark_arms() - EARLIER
    assert {rel: sorted(newer - names) for rel, names in listed.items() if newer - names} == {}


def test_a_notebook_cites_the_engine_version_it_installs():
    pin = python_pins()["blastfrag"]
    cited = {
        rel: re.findall(r"- `blastfrag` ([\d.]+\d), (?:the engine|el motor)", text)
        for rel, text in notebook_cells("markdown").items()
    }
    assert sum(map(len, cited.values())) >= 40, "the pattern no longer finds the engine in the references"
    assert {rel: versions for rel, versions in cited.items() if set(versions) - {pin}} == {}


def test_the_methods_index_counts_the_predictors_of_the_benchmark():
    predictors = len(benchmark_arms() - {"null", "oracle"})
    opening = f"# Methods\n\n{WORDS[predictors]} predictors of the mean fragment size"
    assert read("docs/methods.md").startswith(opening)
