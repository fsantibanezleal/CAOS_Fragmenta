"""The tables and number macros of the mine hypotheses, of the percent under one size and of the whole size curve, the same in both manuscripts.

Read from the ``mine_hypotheses``, ``share_passing`` and ``size_curve`` objects of ``data/derived/benchmark.json``. Each manuscript's ``make_tables.py``
writes them with its own file names; nothing is typed.
"""

from __future__ import annotations

from decimal import ROUND_HALF_UP, Decimal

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


# ---- the percent under one size: the ``share_passing`` object of the same document, in points of percent

SHARE_AGAINST = {
    "mean-of-measured": "the mean of the measured percents",
    "back-solved-rock-factor": "the rock factor solved from them",
    "back-solved-rock-factor-cunningham": "the same with Cunningham's uniformity index",
    "random-forest": "a random forest",
    "random-forest-third": "a random forest, a third of the inputs per split",
    "gradient-boosting": "gradient boosting",
}
SHARE_ROWS = {"mine-hypotheses": "the method", **SHARE_AGAINST}
SHARE_WHERE = {
    "test": "the mines of the test",
    "open-80": "mines the method learned from, near 80 percent",
    "open-95": "those of them read near 95 percent",
}


def points(share: float, digits: int = 1) -> str:
    """A share in points of percent, rounded from its printed decimals (0.01105 is 1.11 and not 1.10)."""
    value = (Decimal(str(share)) * 100).quantize(Decimal(1).scaleb(-digits), ROUND_HALF_UP)
    return number(float(value), digits)


def spanned(pair: list[float], digits: int = 2) -> str:
    return f"{points(pair[0], digits)} to {points(pair[1], digits)}"


def share_tables(report: dict) -> dict[str, tuple[str, list[str], list[list[str]]]]:
    """Name of the table -> its column specification, its header and its rows."""
    test = report["test"]
    titles = {"share": "The percent after one to three measured blasts", "predictive": "The uncertainty as it was tested"}
    questions = []
    for q in test["questions"]:
        title = (f"{titles[q['id']]}: {OUTCOMES[q['outcome']]} with mines resampled, "
                 f"{OUTCOMES[q['outcome_by_cluster']]} with clusters")
        questions.append([f"\\multicolumn{{5}}{{l}}{{\\emph{{{title}}}}}"])
        for c in q["comparisons"]:
            questions.append(["\\quad " + SHARE_AGAINST[c["method"]], "CRPS" if c["score"] == "crps" else "error",
                              points(c["difference"], 2), spanned(c["interval"]), spanned(c["interval_by_cluster"])])
    measured = [["mines", *(str(n) for n in test["sites"])]]
    measured += [[f"error, {SHARE_ROWS[m]}", *(points(v) for v in test["errors"][m])] for m in SHARE_ROWS]
    measured += [[f"CRPS, {SHARE_ROWS[m]}", *(points(v) for v in test["crps"][m])] for m in METHODS]
    measured.append(["blasts inside the tested interval, percent", *(points(v) for v in test["coverage"])])
    after = [[SHARE_WHERE[w["id"]], str(w["sites"]), points(w["coverage_as_tested"]), points(w["coverage"]),
              points(w["crps_as_tested"], 2), points(w["crps"], 2)] for w in test["after_the_test"]["where"]]
    return {
        "share_questions": ("llrll", ["Against", "Score", "Difference", "Interval, mines", "Interval, clusters"], questions),
        "share_measured": ("l" + "r" * len(test["measured"]), ["Measured blasts", *(str(k) for k in test["measured"])], measured),
        "share_after": ("lrrrrr", ["Where", "Mines", "Inside, tested", "Inside, widened", "CRPS, tested", "CRPS, widened"], after),
    }


def share_macros(report: dict) -> dict[str, str]:
    """The numbers the prose quotes, by a letters-only stem that starts with ``Share``."""
    line, test = report["line"], report["test"]
    declared = test["declared"]["test"]
    errors = [s["error"]["mine-hypotheses"] for s in test["by_site"]]
    where = {w["id"]: w for w in test["after_the_test"]["where"]}
    out = {
        "ShareSites": str(declared["sites"]), "ShareBlasts": str(declared["blasts"]), "SharePapers": str(declared["papers"]),
        "ShareClusters": str(declared["clusters"]), "ShareCountrySites": str(max(declared["countries"].values())),
        "ShareDigest": test["declared"]["sha256"][:16], "ShareError": points(test["error"]),
        "ShareErrorLow": points(min(errors)), "ShareErrorHigh": points(max(errors)),
        "ShareSpread": number(line["spread"]), "ShareIndex": number(1 / line["spread"], 2),
        "ShareSpreadBetween": number(line["spread_sd_between_mines"], 2),
        "ShareSpreadWithin": number(line["spread_sd_within_a_mine"], 2), "ShareCurves": str(where["open-80"]["sites"]),
        "ShareReadAs": points(line["readable"][1]),
        "ShareTestedAgain": points(where["test"]["coverage_as_tested"]), "ShareWidened": points(where["test"]["coverage"]),
        "ShareWidenedOpen": points(where["open-80"]["coverage"]), "ShareWidenedHigh": points(where["open-95"]["coverage"]),
        "ShareHighMines": str(where["open-95"]["sites"]),
    }
    three = [sum(test["errors"][m]) / len(test["measured"]) for m in ("mean-of-measured",)]
    questions = {q["id"]: q for q in test["questions"]}
    share = {c["method"]: c for c in questions["share"]["comparisons"]}
    out["ShareMeanError"] = points(round(test["error"] - share["mean-of-measured"]["difference"], 5))
    if abs(three[0] - (test["error"] - share["mean-of-measured"]["difference"])) > 0.005:
        raise SystemExit("the error of the mean of the measured percents does not follow from the test's difference")
    out["ShareCoverage"] = points(questions["predictive"]["coverage"])
    unseen = [s["error"] for s in test["by_site"] if not s["partly_read"]]
    out["ShareUnseen"] = str(len(unseen))
    for stem, method in (("Mean", "mean-of-measured"), ("Factor", "back-solved-rock-factor")):
        out[f"ShareUnseen{stem}"] = points(sum(e["mine-hypotheses"] - e[method] for e in unseen) / len(unseen), 2)
    for stem, c in (("Mean", share["mean-of-measured"]), ("Factor", share["back-solved-rock-factor"]),
                    ("Index", share["back-solved-rock-factor-cunningham"])):
        out[f"ShareLess{stem}"] = points(c["difference"], 2)
        out[f"ShareLess{stem}Interval"] = spanned(c["interval"])
        out[f"ShareLess{stem}Clusters"] = spanned(c["interval_by_cluster"])
        out[f"ShareLess{stem}At"] = str(c["lower_at"])
    for stem, c in zip(("Mean", "Factor"), questions["predictive"]["comparisons"], strict=True):
        out[f"ShareCrps{stem}"] = points(c["difference"], 2)
        out[f"ShareCrps{stem}Interval"] = spanned(c["interval"])
    fixtures = {f["name"]: f["answer"] for f in report["fixtures"]}
    for stem, name in (("Alike", "shares-alike"), ("Differ", "shares-that-differ"), ("Nothing", "nothing-measured")):
        out[f"Share{stem}"] = points(fixtures[name]["passing"])
        out[f"Share{stem}Interval"] = spanned(fixtures[name]["interval_90"], 1)
        out[f"Share{stem}Chance"] = points(fixtures[name]["chance"][fixtures[name]["at_least"].index(0.8)], 0)
    return out


# ---- the whole size curve: the ``size_curve`` object of the same document

CURVE_AGAINST = {
    "mean-of-measured-curves": "the mean of the measured curves",
    "back-solved-rock-factor-cunningham": "the solved rock factor, Cunningham's index",
    "back-solved-rock-factor-measured-index": "the solved rock factor, the measured index",
    "mean-rock-factor": "the solved rock factor, the mean measured shape",
    "random-forest": "a random forest, the measured shape",
    "random-forest-third": "a random forest, a third of the inputs per split",
    "gradient-boosting": "gradient boosting, the measured shape",
}
CURVE_CLAIMS = {
    "predictive": "The distribution over the whole curve",
    "size": "The size over the whole curve",
    "coarse-end": "The distribution at 80 and 90 percent",
}
CURVE_STATED = ("size-curve", *list(CURVE_AGAINST)[:3])


def printed(value: float, digits: int = 3, *, signed: bool = False) -> str:
    """Half up from the printed decimals, with more of them where fewer would hide on which side of zero it lies."""
    for places in range(digits, 6):
        text = str(Decimal(str(value)).quantize(Decimal(1).scaleb(-places), ROUND_HALF_UP))
        if value == 0 or float(text) != 0:
            break
    if text.startswith("-"):
        return "$-$" + text[1:]
    return "$+$" + text if signed and value > 0 else text


def ends(pair: list[float]) -> str:
    return f"{printed(pair[0], 4, signed=True)} to {printed(pair[1], 4, signed=True)}"


def curve_weight(side: dict, curves: int) -> float:
    """What ``curves`` measured curves count for against the mean of the other mines."""
    return curves * side["between"] / (curves * side["between"] + side["within"])


def curve_tables(report: dict) -> dict[str, tuple[str, list[str], list[list[str]]]]:
    """Name of the table -> its column specification, its header and its rows."""
    shape, test = report["shape"], report["test"]
    spreads = [[name, *(printed(shape[side][k]) for k in ("mean", "between", "within", "covariance")),
                *(printed(curve_weight(shape[side], n), 2) for n in (1, 3))]
               for side, name in (("coarse", "above the mean size, $\\mathrm c$"), ("fine", "under it, $\\mathrm f$"))]
    claims = []
    for q in test["claims"]:
        title = f"{CURVE_CLAIMS[q['id']]}: {OUTCOMES[q['outcome']]} with mines resampled, {q['outcome_by_paper']} with papers"
        claims.append([f"\\multicolumn{{5}}{{l}}{{\\emph{{{title}}}}}"])
        for c in q["comparisons"]:
            claims.append(["\\quad " + CURVE_AGAINST[c["method"]], "CRPS" if c["score"] == "crps" else "error",
                           printed(c["difference"], 4), ends(c["interval"]), ends(c["interval_by_paper"])])
    shares = [["mines", *(str(n) for n in test["sites_by_share"]), str(test["declared"]["test"]["sites"])]]
    for method in CURVE_STATED:
        score = test["crps"][method]
        shares.append([CURVE_AGAINST.get(method, "the method"), *(printed(v) for v in score["by_share"]), printed(score["curve"])])
    held = test["coverage"]["size-curve"]
    shares.append(["inside its interval, percent", *(points(v, 0) for v in held["by_share"]), points(held["curve"], 0)])
    return {
        "curve_spreads": ("lrrrrrr", ["Side", "$m_s$", "$b_s^2$", "$w_s^2$", "$c_s$", "$\\lambda_{s1}$", "$\\lambda_{s3}$"], spreads),
        "curve_claims": ("llrll", ["Against", "Score", "Difference", "Interval, mines", "Interval, papers"], claims),
        "curve_shares": ("l" + "r" * (len(test["shares"]) + 1), ["Share passing, percent", *(points(p, 0) for p in test["shares"]), "All"], shares),
    }


def curve_macros(report: dict) -> dict[str, str]:
    """The numbers the prose quotes, by a letters-only stem that starts with ``Curve``."""
    test, after = report["test"], report["test"]["after_the_test"]
    declared = test["declared"]["test"]
    claims = {q["id"]: {c["method"]: c for c in q["comparisons"]} for q in test["claims"]}
    main = claims["predictive"]
    mean = main["mean-of-measured-curves"]
    firm = next(b for b in after["bounds_below_zero"] if (b["claim"], b["method"]) == ("predictive", "mean-of-measured-curves"))
    groups = {g["id"]: g for g in after["groups"]}
    fines = next(c for e in after["ends"] if e["id"] == "fines" for c in e["comparisons"] if c["method"] == "mean-of-measured-curves")
    fourth = after["fourth_practice"]
    whole = next(c for c in fourth["comparisons"] if c["id"] == "whole")
    chosen, sieved = fourth["where_the_method_was_chosen"], fourth["at_sieved_quarries"]
    if len({c["lower_at"] for c in main.values()}) != 1:
        raise SystemExit("the prose says that the method is lower at the same number of mines against each of the three practices")
    if not mean["interval"][1] < 0 < mean["interval_by_paper"][1] or whole["interval"][1] < 0:
        raise SystemExit("the prose says that the main claim holds with mines, not with papers, and that the fourth practice is level")
    own, rule = "size-curve", "mean-rock-factor"
    unseen, held = groups["not-opened"], sorted(points(test["coverage"][m]["curve"], 0) for m in main)
    if not all(unseen["crps"][own] < unseen["crps"]["mean-of-measured-curves"] <= unseen["crps"][m] for m in main):
        raise SystemExit("the prose says that the guard is met and that the mean of the measured curves is the closest rival there")
    out = {
        "CurveSites": str(declared["sites"]), "CurveBlasts": str(declared["blasts"]), "CurvePapers": str(declared["papers"]),
        "CurveClusters": str(declared["clusters"]), "CurveSeen": str(declared["one_share_scored_before"]),
        "CurveFilled": str(declared["design_partly_filled"]), "CurveCountrySites": str(max(declared["countries"].values())),
        "CurveDigest": test["declared"]["sha256"][:16], "CurveCrps": printed(test["crps"][own]["curve"]),
        "CurveCrpsLong": printed(test["crps"][own]["curve"], 4), "CurveError": printed(test["error"][own]["curve"]),
        "CurveCoverage": points(test["coverage"][own]["curve"]), "CurveLessMeanAt": str(mean["lower_at"]),
        "CurveLessMeanPapersEnd": printed(mean["interval_by_paper"][1], 4, signed=True),
        "CurveSeeds": str(firm["seeds"]), "CurveSeedsMines": str(firm["below_zero"]["mines"]), "CurveSeedsPapers": str(firm["below_zero"]["clusters"]),
        "CurveReread": str(test["first_run"]["blasts_read_otherwise"]), "CurveCoarseMines": str(chosen["sites"]),
        "CurveFines": printed(fines["difference"], 4, signed=True), "CurveFinesInterval": ends(fines["interval"]), "CurveFinesSites": str(fines["sites"]),
        "CurveFourth": printed(whole["crps"][rule], 4), "CurveLessFourth": printed(whole["difference"], 4), "CurveLessFourthInterval": ends(whole["interval"]),
        "CurveOpen": printed(chosen["crps"][own]), "CurveOpenFourth": printed(chosen["crps"][rule]),
        "CurveLessOpen": printed(chosen["difference"], 4), "CurveLessOpenInterval": ends(chosen["interval"]),
        "CurveSievedError": printed(sieved["error"][own]), "CurveSievedFourthError": printed(sieved["error"][rule]),
        "CurveSieved": printed(sieved["crps"][own]), "CurveSievedFourth": printed(sieved["crps"][rule]), "CurveSievedMean": printed(sieved["crps"]["mean-of-measured-curves"]),
        "CurveSievedSites": str(sieved["sites"]), "CurveSievedBlasts": str(sieved["blasts"]), "CurveSievedBehind": str(sieved["sites"] - sieved["lower_at"]),
        "CurveThreeSites": str(groups["three-curves"]["sites"]), "CurveCoverageRivals": f"{held[0]} to {held[-1]}",
        "CurveUnseenSites": str(unseen["sites"]), "CurveUnseen": printed(unseen["crps"][own]), "CurveUnseenMean": printed(unseen["crps"]["mean-of-measured-curves"]),
    }
    for stem, method in (("Mean", "mean-of-measured-curves"), ("Cunningham", "back-solved-rock-factor-cunningham"), ("Index", "back-solved-rock-factor-measured-index")):
        out[f"CurveLess{stem}"] = printed(main[method]["difference"], 4)
        out[f"CurveLess{stem}Interval"] = ends(main[method]["interval"])
    for stem, group in (("One", "one-curve"), ("Three", "three-curves")):
        out[f"Curve{stem}"] = printed(groups[group]["crps"][own])
        out[f"Curve{stem}Mean"] = printed(groups[group]["crps"]["mean-of-measured-curves"])
    return out
