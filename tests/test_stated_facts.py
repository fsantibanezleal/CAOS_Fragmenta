"""Facts that prose states by hand, held to the file each one comes from.

A version, a count or a computed weight written in a document goes stale without any gate noticing: the
notebook count, the pinned engine and the calibration weight of the shrunk anchor all did. Each test reads the
source and fails with the document that disagrees.
"""

from __future__ import annotations

import json
import math
import re
import statistics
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


# ---------------------------------------------------------- the product's predictors at the external quarries
QUARRIES = ("Barap", "Vandle", "Langasen", "ElAljibe2018", "ElAljibe2022")
EXTERNAL_PAGE = "docs/methods/22_external-quarries.md"


def external() -> dict:
    return json.loads(read("data/derived/benchmark.json"))["external_methods"]


def external_arm(diameter: str, arm: str) -> list[dict]:
    """The five quarry blocks of one predictor in one diameter case."""
    case = next(c for c in external()["cases"] if c["diameter"] == diameter)
    sites = next(a for a in case["arms"] if a["arm"] == arm)["sites"]
    assert tuple(s["site"] for s in sites) == QUARRIES
    return sites


def external_calibration(diameter: str) -> list[dict]:
    case = next(c for c in external()["cases"] if c["diameter"] == diameter)
    return next(c for c in case["calibration"] if c["arm"] == "shrunk-anchor-imputed")["by_k"]


def flat(rel: str) -> str:
    """The text of a document on one line, so a sentence is found however it is wrapped."""
    return re.sub(r"\s+", " ", read(rel))


def holds(rel: str, *sentences: str) -> None:
    text = flat(rel)
    missing = [s for s in sentences if s not in text]
    assert not missing, f"{rel} does not say, as the artifact does: {missing}"


def quarry_factors(diameter: str) -> tuple[list[float], list[float]]:
    """The factors of the anchor at the quarries where it is too coarse, and where it is too fine."""
    sites = external_arm(diameter, "shrunk-anchor-imputed")
    return (
        [math.exp(s["mean_log_error"]) for s in sites if s["mean_log_error"] > 0],
        [math.exp(-s["mean_log_error"]) for s in sites if s["mean_log_error"] <= 0],
    )


def test_the_external_page_prints_every_predictor_at_every_quarry():
    null = " | ".join(f"{s['mae_log']:.3f} ({s['mean_log_error']:+.3f})" for s in external()["null"]["sites"])
    rows = [f"| null (corpus mean size) | {null} |"]
    for arm in next(c for c in external()["cases"] if c["diameter"] == "printed")["arms"]:
        cells = []
        for s in arm["sites"]:
            if s["mae_log"] is None:
                cells.append("-")
                continue
            part = f", {s['predicted']} of {s['n']}" if s["predicted"] < s["n"] else ""
            cells.append(f"{s['mae_log']:.3f} ({s['mean_log_error']:+.3f}){part}")
        rows.append(f"| `{arm['arm']}` | {' | '.join(cells)} |")
    assert len(rows) == 21
    holds(EXTERNAL_PAGE, *rows)


def test_the_external_page_prints_the_anchor_in_both_cases_and_its_calibration():
    rows = []
    for diameter in ("printed", "withheld"):
        sites = external_arm(diameter, "shrunk-anchor-imputed")
        for label, values in (
            ("mean absolute log error", [f"{s['mae_log']:.3f}" for s in sites]),
            ("predicted over measured", [f"{math.exp(s['mean_log_error']):.2f}" for s in sites]),
            ("inside the 90 percent interval", [f"{s['coverage_90']:.2f}" for s in sites]),
        ):
            rows.append(f"| {diameter}: {label} | {' | '.join(values)} |")
    for given, hidden in zip(external_calibration("printed"), external_calibration("withheld")):
        mean, other = given["mean"], hidden["mean"]
        revealed = mean["mae_log_revealed_mean"]
        rows.append(
            f"| {given['k']} | {mean['mae_log']:.3f} | {mean['coverage_90']:.3f} | {mean['width_90_ln']:.3f} "
            f"| {other['mae_log']:.3f} | {other['coverage_90']:.3f} | "
            f"{'-' if revealed is None else f'{revealed:.3f}'} |"
        )
    for index, name in enumerate(("Barap", "Vandle", "Langasen", "El Aljibe 2018", "El Aljibe 2022")):
        cells = []
        for k in (1, 2, 3):
            s = external_calibration("printed")[k]["sites"][index]
            cells.append(f"{s['mae_log']:.3f}, {s['mae_log_revealed_mean']:.3f}, {s['coverage_90']:.2f}")
        rows.append(f"| {name} | {' | '.join(cells)} |")
    holds(EXTERNAL_PAGE, *rows)


def test_the_external_page_reads_its_tables_as_they_are():
    coarse, fine = quarry_factors("printed")
    zero, one = external_calibration("printed")[:2]
    late = one["sites"][-1]["coverage_90"]
    spread = {"x50_predicted_m": [], "x50_measured_m": []}
    for s in external_arm("printed", "shrunk-anchor-imputed"):
        for key, values in spread.items():
            values.append(statistics.stdev(math.log(b[key]) for b in s["blasts"]))
    predicted, measured = spread["x50_predicted_m"], spread["x50_measured_m"]
    assert len(coarse) == 4 and len(fine) == 1
    closer = sum(
        n["mae_log"] < s["mae_log"]
        for n, s in zip(external()["null"]["sites"], external_arm("printed", "shrunk-anchor-imputed"))
    )
    assert closer == 4
    # the revealed mean is closer than the calibrated anchor at every count and every quarry
    assert all(
        s["mae_log_revealed_mean"] < s["mae_log"]
        for step in external_calibration("printed")[1:]
        for s in step["sites"]
    )
    holds(
        EXTERNAL_PAGE,
        f"it is {min(coarse):.1f} to {max(coarse):.1f} times too coarse at four of the five quarries "
        f"and {fine[0]:.1f} times too fine at Barap",
        f"from {zero['mean']['mae_log']:.3f} to {one['mean']['mae_log']:.3f}",
        f"to {one['mean']['coverage_90']:.3f}, except at El Aljibe 2022, where it is {late:.2f}",
        f"is {min(predicted):.3f} to {max(predicted):.3f} per quarry, against {min(measured):.3f} to "
        f"{max(measured):.3f}",
        f"(the corpus mean size, {external()['null']['x50_m']:.4f} m)",
    )


def test_the_limits_of_the_anchor_pages_say_what_the_quarries_gave():
    coarse, fine = quarry_factors("printed")
    hidden, _ = quarry_factors("withheld")
    printed = [f"{s['mae_log']:.3f}" for s in external_arm("printed", "shrunk-anchor-imputed")]
    withheld = [f"{s['mae_log']:.3f}" for s in external_arm("withheld", "shrunk-anchor-imputed")]
    zero, one = external_calibration("printed")[:2]
    holds(
        "docs/methods/17_shrunk-anchor.md",
        f"{min(coarse):.1f} to {max(coarse):.1f} times too coarse at four "
        f"and {fine[0]:.1f} times too fine at Barap",
        f"from {zero['mean']['mae_log']:.3f} to {one['mean']['mae_log']:.3f}",
    )
    scale_free = external_arm("printed", "scale-free-anchor")
    mae = [f"{s['mae_log']:.3f}" for s in scale_free]
    cover = [f"{s['coverage_90']:.2f}" for s in scale_free]
    holds(
        "docs/methods/18_scale-free-anchor.md",
        f"is {mae[0]} at Barap, {mae[1]} at Vandle, {mae[2]} at Langasen, "
        f"{mae[3]} at El Aljibe 2018 and {mae[4]} "
        "at El Aljibe 2022",
        f"holds {cover[0]}, {cover[1]}, {cover[2]}, {cover[3]} and {cover[4]} of the blasts",
    )
    holds(
        "docs/methods/19_imputed-anchor.md",
        f"of {withheld[0]} at Barap, {withheld[1]} at Vandle, {withheld[2]} at Langasen, {withheld[3]} at "
        f"El Aljibe 2018 and {withheld[4]} at El Aljibe 2022, "
        f"against {printed[0]}, {printed[1]}, {printed[2]}, "
        f"{printed[3]} and {printed[4]} with the printed one",
        f"{min(coarse):.1f} to {max(coarse):.1f} times too coarse at four with the printed diameter and "
        f"{min(hidden):.1f} to {max(hidden):.1f} times with it withheld",
    )
    cover = [f"{s['coverage_90']:.2f}" for s in external_arm("printed", "shrunk-anchor-imputed")]
    holds(
        "docs/methods/20_anchor-predictive.md",
        f"holds {zero['mean']['coverage_90']:.3f} of the blasts (the mean of "
        f"the quarry shares: {cover[0]} at Barap, "
        f"{cover[1]}, {cover[2]}, {cover[3]} and {cover[4]} at the others)",
        f"it holds {one['mean']['coverage_90']:.3f}, "
        f"and {one['sites'][-1]['coverage_90']:.2f} at El Aljibe 2022",
    )


def test_the_readme_sdd_and_pooled_manuscript_state_the_quarries_as_the_artifact_does():
    coarse, fine = quarry_factors("printed")
    printed = [s["mae_log"] for s in external_arm("printed", "shrunk-anchor-imputed")]
    withheld = [s["mae_log"] for s in external_arm("withheld", "shrunk-anchor-imputed")]
    zero, one = external_calibration("printed")[:2]
    holds(
        "README.md",
        f"was {min(coarse):.1f} to {max(coarse):.1f} times too coarse at four "
        f"and {fine[0]:.1f} times too fine at "
        "the fifth",
        f"from {zero['mean']['mae_log']:.3f} to {one['mean']['mae_log']:.3f}",
    )
    others = (
        f"{min(withheld[1:]):.3f} to {max(withheld[1:]):.3f} at the other four, against {printed[0]:.3f} and "
        f"{min(printed[1:]):.3f} to {max(printed[1:]):.3f}"
    )
    holds("docs/design/SDD.md", f"{withheld[0]:.3f} at Barap and {others}")
    holds(
        "manuscripts/pooled-rock-factor/sections/05d-imputed.tex",
        f"{withheld[0]:.3f} at Barap and of {others}",
    )


@pytest.mark.parametrize("lang", ("en", "es"))
def test_the_sieved_notebook_reads_only_numbers_its_cells_printed(lang):
    """The words under a table quote it: each three-decimal number of a reading is in the output above it."""
    path = f"notebooks/{lang}/05-learned-arms/05-two-published-models-fitted-on-sieved-blasts.ipynb"
    cells = {c["id"]: c for c in json.loads(read(path))["cells"]}
    number = re.compile(r"(?<![\d.,])\d\.\d{3}(?!\d)")
    for reading, sources in (
        ("c28", ("c27",)),
        ("c33", ("c27", "c37")),
        ("c38", ("c37",)),
        ("c43", ("c42",)),
    ):
        printed = set()
        for source in sources:
            for output in cells[source]["outputs"]:
                data = output.get("data", {})
                printed |= set(number.findall("".join(output.get("text") or data.get("text/markdown", ""))))
        quoted = set(
            number.findall(
                "".join(cells[reading]["source"]).replace(",", ".")
                if lang == "es"
                else "".join(cells[reading]["source"])
            )
        )
        assert quoted and quoted <= printed, f"{path} {reading}: {sorted(quoted - printed)} not in {sources}"


@pytest.mark.parametrize("lang", ("en", "es"))
def test_the_sieved_notebook_reads_its_interval_figure_from_the_artifact(lang):
    """The shares the words read off the figure are in no printed output, so they are held to the artifact."""
    path = f"notebooks/{lang}/05-learned-arms/05-two-published-models-fitted-on-sieved-blasts.ipynb"
    text = "".join(next(c for c in json.loads(read(path))["cells"] if c["id"] == "c40")["source"])
    steps = external_calibration("printed")
    late = [f"{step['sites'][-1]['coverage_90']:.2f}" for step in steps[1:]]
    lowest = min(s["coverage_90"] for s in steps[1]["sites"][:-1])
    expected = (
        ("0.83 or more after one blast", f"at {late[0]}, {late[1]} and {late[2]}")
        if lang == "en"
        else ("0,83 o más tras una voladura", f"en {late[0]}, {late[1]} y {late[2]}".replace(".", ","))
    )
    assert f"{lowest:.2f}" == "0.83"
    assert all(part in text for part in expected), f"{path} c40 does not say {expected}"
