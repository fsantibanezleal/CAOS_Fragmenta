"""The tables and number macros of the mine hypotheses, the same in both manuscripts.

Read from the ``mine_hypotheses`` object of ``data/derived/benchmark.json``. Each manuscript's ``make_tables.py``
writes them with its own file names; nothing is typed.
"""

from __future__ import annotations

AGAINST = {
    "mean-of-measured": "the mean of the measured sizes",
    "back-solved-rock-factor": "the rock factor solved from the measured blasts",
    "mine-hypotheses-without-the-facts": "the same method without the rock and the country",
    "shrunk-anchor-imputed": "the shrunk anchor with an imputed diameter",
}
QUESTIONS = {
    "predictive": ("The stated uncertainty after one to three measured blasts", "Predictive"),
    "none": ("The rock and the country with nothing measured", "Nothing"),
    "few": ("The size after one to three measured blasts", "Few"),
    "many": ("The size after five to twenty measured blasts", "Many"),
}
OUTCOMES = {"supported": "supported", "refuted": "refuted", "partial": "supported in part"}
METHODS = ("mine-hypotheses", "mean-of-measured", "back-solved-rock-factor")
ROWS = {"mine-hypotheses": "the mine hypotheses", **{k: AGAINST[k] for k in METHODS[1:]}}


def number(value: float | None, digits: int = 3) -> str:
    """Fixed decimals with a true minus sign; a dash where nothing is defined."""
    if value is None:
        return "--"
    text = f"{value:.{digits}f}"
    return "$-$" + text[1:] if text.startswith("-") else text


def between(pair: list[float]) -> str:
    return f"{number(pair[0], 4)} to {number(pair[1], 4)}"


def tables(mine: dict) -> dict[str, tuple[str, list[str], list[list[str]]]]:
    """Name of the table -> its column specification, its header and its rows."""
    test = mine["test"]
    questions = []
    for q in test["questions"]:
        title = (f"{QUESTIONS[q['id']][0]} ({q['sites']} sites): {OUTCOMES[q['outcome']]} with sites resampled, "
                 f"{OUTCOMES[q['outcome_by_paper']]} with papers")
        questions.append([f"\\multicolumn{{5}}{{l}}{{\\emph{{{title}}}}}"])
        for c in q["comparisons"]:
            if c["rule"] == "interval below zero":
                questions.append(["\\quad " + AGAINST[c["method"]], "CRPS" if c["score"] == "crps" else "error",
                                  number(c["difference"], 4), between(c["interval"]), between(c["interval_by_paper"])])
    measured = [["sites", *(str(n) for n in test["sites"])]]
    for score, key in (("error", "errors"), ("CRPS", "crps")):
        measured += [[f"{score}, {ROWS[m]}", *(number(v) for v in test[key][m])] for m in METHODS]
    measured.append(["inside the 90 percent interval", *(number(v) for v in test["coverage"])])
    return {
        "mine_questions": ("llrll", ["Against", "Score", "Difference", "Interval, sites", "Interval, papers"], questions),
        "mine_measured": ("l" + "r" * len(test["measured"]), ["Measured blasts", *(str(k) for k in test["measured"])], measured),
    }


def macros(mine: dict) -> dict[str, str]:
    """The numbers the prose quotes, by a letters-only stem that starts with ``Mine``."""
    test, prior = mine["test"], mine["prior"]
    declared, released = test["declared"], test["released_prior"]
    out = {
        "MineTestSites": str(declared["test"]["sites"]), "MineTestBlasts": str(declared["test"]["blasts"]),
        "MineTestPapers": str(declared["test"]["papers"]), "MineTrainSites": str(declared["training"]["sites"]),
        "MineTrainBlasts": str(declared["training"]["blasts"]), "MinePriorSites": str(prior["meta"]["n_mines"]),
        "MinePriorBlasts": f"{prior['meta']['n_blasts']:,}", "MineDigest": declared["sha256"][:16],
        "MineReleasedSites": str(released["sites"][0]),
    }
    for q in test["questions"]:
        stem = "Mine" + QUESTIONS[q["id"]][1]
        out[stem + "Sites"] = str(q["sites"])
        if "coverage" in q:
            out[stem + "Coverage"] = number(q["coverage"])
        for word, c in zip(("First", "Second"), q["comparisons"]):
            out[stem + word] = number(c["difference"], 4)
            out[stem + word + "Interval"] = between(c["interval"])
            out[stem + word + "Papers"] = between(c["interval_by_paper"])
    for stem, method in (("", "mine-hypotheses"), ("Plain", "mine-hypotheses-without-the-facts"), ("Forest", "random-forest"),
                         ("Boosting", "gradient-boosting"), ("Process", "gaussian-process"), ("Factor", "mean-rock-factor"),
                         ("Anchor", "shrunk-anchor-imputed")):
        out[f"MineZero{stem}"] = number(test["errors"][method][0])
    one = test["measured"].index(1)
    out["MineReleasedOne"], out["MineReleasedMeanOne"] = (number(released["crps"][m][one]) for m in METHODS[:2])
    out["MineReleasedOneSites"], out["MineReleasedFiveSites"] = (str(released["sites"][test["measured"].index(k)]) for k in (1, 5))
    rows = [s for s in test["by_site"] if s["size"] == 50 and "after_1" in s]
    if len(rows) != test["sites"][one]:
        raise SystemExit(f"{len(rows)} sites with one measured blast in by_site, {test['sites'][one]} in the table")
    out["MineZeroSame"] = number(sum(s["nothing_measured"] for s in rows) / len(rows))
    out["MineOne"] = number(test["errors"]["mine-hypotheses"][one])
    own = {c["method"]: c["difference"] for q in test["questions"] if q["id"] == "many" for c in q["comparisons"]}
    out["MineOwnForest"], out["MineOwnProcess"] = (number(own[m]) for m in ("random-forest-own-blasts", "gaussian-process-own-blasts"))
    out["MineReleasedInside"] = number(min(released["coverage"])) + " to " + number(max(released["coverage"]))
    return out
