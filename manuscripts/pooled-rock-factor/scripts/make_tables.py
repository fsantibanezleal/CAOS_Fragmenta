"""Tables and the number macros of the pooled-rock-factor paper, from the benchmark document.

Writes ``generated/numbers.tex`` (every number the prose quotes, as a macro) and one ``generated/tab_*.tex`` per
table. Reads ``generated/ablation.json`` for the ablation table. Usage:
    python make_tables.py [--doc <engine benchmark document>]
"""

from __future__ import annotations

import hashlib
import json
import math
import sys
from pathlib import Path

import numpy as np

from _source import (GENERATED, NAMES, ORDER, PAPER, PROSE, det, f, interval, load_doc, lso, parse_args, run, site_context, support,
                     write_source_receipt)

sys.path.insert(0, str(PAPER.parent / "shared"))
import mine_tables  # noqa: E402

K_LABELS = ("Zero", "One", "Two", "Three", "Five")


def ols(x: np.ndarray, y: np.ndarray) -> dict:
    A = np.vstack([np.ones(len(x)), x]).T
    coef = np.linalg.lstsq(A, y, rcond=None)[0]
    pred = A @ coef
    ss = float(((y - pred) ** 2).sum())
    return {"a": float(coef[0]), "b": float(coef[1]), "r2": 1.0 - ss / float(((y - y.mean()) ** 2).sum()),
            "sd": math.sqrt(ss / (len(x) - 2))}


def site_table(doc: dict, ctx: dict) -> list[dict]:
    """One row per site with a recoverable geometry: modulus, blasts, implied and recovered factor."""
    ppc = {p["site"]: p for p in doc["extensions"]["pooled_rock_factor"]["posterior_predictive_check"]}
    rows = []
    for site, meta in sorted(ctx["site_meta"].items(), key=lambda kv: kv[1]["E_GPa"][0]):
        p = ppc.get(site)
        rows.append({
            "site": site, "E": meta["E_GPa"][0], "n": meta["n_blasts"], "mean_x50": meta["mean_x50_m"],
            "n_res": p["n"] if p else None, "d": p["observed_mean_d"] if p else None,
            "recovered": meta.get("rock_factor_recovered"),
        })
    return rows


def tex_table(path: Path, header: str, body: list[str], colspec: str, size: str = "\\small") -> None:
    lines = [size, f"\\begin{{tabular}}{{{colspec}}}", "\\toprule", header + " \\\\", "\\midrule", *body, "\\bottomrule",
             "\\end{tabular}"]
    path.write_text("\n".join(lines) + "\n", encoding="utf-8")


def main() -> None:
    args = parse_args(__doc__)
    doc, label, path = load_doc(args.doc)
    write_source_receipt(label, path, doc)
    ctx = site_context()
    ext = doc["extensions"]
    pooled_ext, res_ext, twin = ext["pooled_rock_factor"], ext["site_centred_residual"], ext["twin_excluded"]
    verdict = doc["verdict"]["proposed_methods"]
    pv, rv = verdict["pooled-rock-factor"], verdict["site-centred-residual"]
    P = doc["protocols"]
    N: dict[str, str] = {}

    # ---- the site-level lines: the factors the measured sizes imply against the factors recovered from the
    # published predictions
    sites = [r for r in site_table(doc, ctx) if r["d"] is not None]
    lnE = np.log([r["E"] for r in sites])
    implied = ols(lnE, np.array([r["d"] for r in sites]))
    recovered = ols(lnE, np.log([r["recovered"] for r in sites]))
    N.update({"ImpliedSlope": f(implied["b"]), "ImpliedIntercept": f(implied["a"]), "ImpliedRsq": f(implied["r2"]),
              "ImpliedSd": f(implied["sd"]), "RecoveredSlope": f(recovered["b"], 4), "RecoveredIntercept": f(recovered["a"], 4),
              "RecoveredRsq": f(recovered["r2"]), "RecoveredSd": f(recovered["sd"]), "NSitesLine": str(len(sites))})
    worst = max(sites, key=lambda r: abs(math.log(math.exp(r["d"]) / r["recovered"])))
    N.update({"WorstSite": worst["site"], "WorstImplied": f(math.exp(worst["d"]), 2), "WorstRecovered": f(worst["recovered"], 2)})
    tex_table(GENERATED / "tab_lines.tex", "Line through the nine sites & Intercept & Slope in $\\ln E$ & $R^2$ & Residual sd",
              [f"Factors implied by the measured sizes, $\\bar d_j$ & {f(implied['a'])} & {f(implied['b'])} & {f(implied['r2'])} & {f(implied['sd'])} \\\\",
               f"Factors recovered from published predictions, $\\ln A_j$ & {f(recovered['a'])} & {f(recovered['b'])} & {f(recovered['r2'])} & {f(recovered['sd'])} \\\\"],
              "lrrrr")

    # ---- the corpus table
    body = []
    for r in site_table(doc, ctx):
        imp = f"{math.exp(r['d']):.2f}" if r["d"] is not None else "--"
        rec = f"{r['recovered']:.2f}" if r["recovered"] is not None else "--"
        body.append(f"{r['site']} & {r['E']:g} & {r['n']} & {r['n_res'] if r['n_res'] else 0} & {r['mean_x50']:.3f} & {imp} & {rec} \\\\")
    tex_table(GENERATED / "tab_corpus.tex", "Site & $E$ (GPa) & Blasts & Resolvable & Mean $x_{50}$ (m) & $\\exp\\bar d_j$ & $A_j$ recovered",
              body, "lrrrrrr")

    # ---- the kill criteria and what was measured
    c = pv["clauses"]
    body = [
        f"Pooled, no blast revealed & score at least {f(c['k0_score']['floor'])} & {f(c['k0_score']['value'])} & {'met' if c['k0_score']['passes'] else 'not met'} \\\\",
        f"Pooled, 90\\% coverage & at least {f(c['coverage_90']['floor'], 2)} & {f(c['coverage_90']['value'])} & {'met' if c['coverage_90']['passes'] else 'not met'} \\\\",
        f"Pooled, three blasts revealed & median site error lower by {f(c['k3_gain']['floor'], 2)} & {f(c['k3_gain']['value'])} & {'met' if c['k3_gain']['passes'] else 'not met'} \\\\",
    ]
    for support_name, label_ in (("all", "all 97 blasts"), ("geometry", "91 blasts with geometry")):
        s = rv["supports"][support_name]
        body.append(f"Residual, {label_} & refuted if the score is not {f(0.05, 2)} above the best Kuznetsov-family arm ({NAMES[s['best_family_arm']]}) and the interval of the difference includes zero & "
                    f"{f(s['difference'])} {interval(*s['interval_95'])} & {'refuted' if s['refuted'] else 'met'} \\\\")
    tex_table(GENERATED / "tab_criteria.tex", "Clause & Requirement & Measured & Outcome", body, "p{3.7cm}p{5.6cm}p{3.2cm}l")
    N["PoolDigest"] = pv["criterion_digest"][:12]
    N["ResDigest"] = rv["criterion_digest"][:12]

    # ---- the main leave-one-site-out comparison
    body = []
    for arm in ORDER:
        if arm not in P["leave-one-site-out"]["arms"]:
            continue
        a, g = support(doc, arm, "all"), support(doc, arm, "geometry")
        dist = g.get("distribution", {})
        bold = arm in ("pooled-rock-factor", "site-centred-residual")
        name = NAMES[arm]
        name = f"\\textbf{{{name}}}" if bold else name
        body.append(" & ".join([
            name, f(a["score"]["r2_identity"]), interval(*(a["interval_95"] or (None, None))),
            f(g["score"]["r2_identity"]), interval(*(g["interval_95"] or (None, None))),
            f(dist.get("coverage_90")) if dist else "--", f(dist.get("crps_ln")) if dist.get("crps_ln") is not None else "--",
        ]) + " \\\\")
    tex_table(GENERATED / "tab_main.tex",
              "Arm & \\multicolumn{2}{c}{All 97 blasts} & \\multicolumn{2}{c}{91 blasts with geometry} & 90\\% coverage & CRPS (ln)",
              body, "lrlrlrr", "\\footnotesize")

    # ---- the k-shot table
    ks = pooled_ext["k_shot"]
    body = []
    for row in ks["by_k"]:
        k = str(row["k"])
        pm, cm = row["pooled"], row["comparator"]
        site_mae = ks["median_site_mae_log"][k]
        def band(x):
            return f"{f(x['r2_identity'])} [{f(x['r2_identity_p05'], 2)}, {f(x['r2_identity_p95'], 2)}]" if row["k"] else f(x["r2_identity"])
        body.append(" & ".join([k, str(int(pm["n_scored"])), band(pm), band(cm), f(pm["coverage_90"]), f(pm["crps_ln"]),
                                f(site_mae["pooled"]), f(site_mae["comparator"])]) + " \\\\")
        for key, name in (("r2_identity", "R"), ):
            pass
        N[f"KShotPool{K_LABELS[ks['ks'].index(row['k'])]}"] = f(pm["r2_identity"])
        N[f"KShotComp{K_LABELS[ks['ks'].index(row['k'])]}"] = f(cm["r2_identity"])
        N[f"KShotSiteMaePool{K_LABELS[ks['ks'].index(row['k'])]}"] = f(site_mae["pooled"])
        N[f"KShotSiteMaeComp{K_LABELS[ks['ks'].index(row['k'])]}"] = f(site_mae["comparator"])
        N[f"KShotCov{K_LABELS[ks['ks'].index(row['k'])]}"] = f(pm["coverage_90"])
        N[f"KShotN{K_LABELS[ks['ks'].index(row['k'])]}"] = str(int(pm["n_scored"]))
        N[f"KShotMae{K_LABELS[ks['ks'].index(row['k'])]}"] = f(pm["mae_log"])
        N[f"KShotMaeComp{K_LABELS[ks['ks'].index(row['k'])]}"] = f(cm["mae_log"])
    one = next(r for r in ks["by_k"] if r["k"] == 1)
    N["KOnePoolPfive"] = f(one["pooled"]["r2_identity_p05"])
    N["KOneCompPfive"] = f(one["comparator"]["r2_identity_p05"])
    N["KOnePoolPninetyfive"] = f(one["pooled"]["r2_identity_p95"], 2)
    N["KOneCompPninetyfive"] = f(one["comparator"]["r2_identity_p95"], 2)
    tex_table(GENERATED / "tab_kshot.tex",
              "$k$ & Scored & Pooled score & Back-solved score & Pooled coverage & Pooled CRPS & Pooled site error & Back-solved site error",
              body, "rrllrrrr", "\\scriptsize")

    # ---- prior sweep
    body = []
    for row in pooled_ext["prior_sensitivity"]:
        body.append(" & ".join([f(row["s_tau"], 2), f(row["r2_identity_geometry"]), f(row["coverage_90"]), f(row["crps_ln"]),
                                f(row["k3_median_site_mae_log"]), f(row["posterior_mean_tau"]), f(row["posterior_mean_sigma"])]) + " \\\\")
    tex_table(GENERATED / "tab_sweep.tex",
              "Prior scale $s_\\tau$ & Score, $k=0$ & Coverage & CRPS (ln) & Site error, $k=3$ & Posterior mean $\\tau$ & Posterior mean $\\sigma$",
              body, "rrrrrrr")
    sweep = pooled_ext["prior_sensitivity"]
    N.update({"SweepCovLo": f(min(r["coverage_90"] for r in sweep)), "SweepCovHi": f(max(r["coverage_90"] for r in sweep)),
              "SweepScoreLo": f(min(r["r2_identity_geometry"] for r in sweep)), "SweepScoreHi": f(max(r["r2_identity_geometry"] for r in sweep)),
              "SweepTauLo": f(min(r["posterior_mean_tau"] for r in sweep), 2), "SweepTauHi": f(max(r["posterior_mean_tau"] for r in sweep), 2),
              "SweepKthreeLo": f(min(r["k3_median_site_mae_log"] for r in sweep)), "SweepKthreeHi": f(max(r["k3_median_site_mae_log"] for r in sweep))})
    N["SweepKthreeCentral"] = f(next(r for r in sweep if r["s_tau"] == pooled_ext["k_shot"]["s_tau"])["k3_median_site_mae_log"])
    fit = pooled_ext["full_corpus_fit"]
    N.update({"TauMean": f(fit["posterior_mean_tau"]), "SigmaMean": f(fit["posterior_mean_sigma"]), "GridCells": str(fit["n_grid_cells_kept"]),
              "NSites": str(fit["n_sites"])})

    # ---- posterior predictive check
    body = []
    inside = 0
    for p in pooled_ext["posterior_predictive_check"]:
        inside += bool(p["inside"])
        site_cov = pooled_ext["k_shot"]["per_site"][p["site"]]["0"]["pooled_coverage_90"]
        body.append(" & ".join([p["site"], str(p["n"]), f(p["observed_mean_d"], 2), f(p["predictive_median"], 2),
                                interval(*p["interval_90"]), f(p["pit"], 2), "yes" if p["inside"] else "no", f(site_cov, 2)]) + " \\\\")
    tex_table(GENERATED / "tab_ppc.tex", "Held-out site & Blasts & Observed $\\bar d$ & Predictive median & 90\\% interval & PIT & Inside & Blast coverage",
              body, "lrrrlrlr")
    N["PpcInside"] = str(inside)
    out_site = next(p for p in pooled_ext["posterior_predictive_check"] if not p["inside"])
    N["PpcOutSite"], N["PpcOutPit"] = out_site["site"], f(out_site["pit"], 3)
    N["PpcOutObserved"], N["PpcOutHi"] = f(out_site["observed_mean_d"], 2), f(out_site["interval_90"][1], 2)

    # ---- random protocols and the gap
    def rep(arm: str, proto: str) -> str:
        r = det(P[proto]["arms"][arm])["repeats"]
        return f"{f(r['median'])} [{f(r['p05'], 2)}, {f(r['p95'], 2)}]"

    gap = doc["verdict"]["protocol_gap_random_minus_grouped"]
    body = []
    for arm in ("pooled-rock-factor", "site-centred-residual", "quantile-boosting", "gaussian-process", "random-forest", "xgboost",
                "stacking", "kuznetsov-capped", "kuznetsov-transfer", "null"):
        coverage = det(P["random-8020"]["arms"][arm]).get("distribution_repeats", {})
        cov = f(coverage["coverage_90"]["median"]) if coverage else "--"
        if arm == "pooled-rock-factor" and coverage:
            N["PoolRandomCov"] = cov
        body.append(" & ".join([NAMES[arm], rep(arm, "random-8020"), rep(arm, "dedup-random"), f(support(doc, arm, "all")["score"]["r2_identity"]),
                                f(gap[arm]), cov]) + " \\\\")
    tex_table(GENERATED / "tab_random.tex",
              "Arm & Random 80/20, median [5th, 95th] & Deduplicated, median [5th, 95th] & Whole site, 97 blasts & Gap & Random 90\\% coverage",
              body, "lllrrr", "\\footnotesize")

    # ---- twin-excluded run
    body = []
    for arm in ("kuznetsov-transfer", "pooled-rock-factor", "site-centred-residual"):
        t, p = twin["arms"][arm]["supports"]["geometry"], twin["arms"][arm]["plain_supports"]["geometry"]
        cov_t = t.get("distribution", {}).get("coverage_90")
        cov_p = p.get("distribution", {}).get("coverage_90")
        body.append(" & ".join([NAMES[arm], f(p["score"]["r2_identity"]), interval(*p["interval_95"]), f(t["score"]["r2_identity"]),
                                interval(*t["interval_95"]), f(cov_p) if cov_p is not None else "--", f(cov_t) if cov_t is not None else "--"]) + " \\\\")
        key = {"kuznetsov-transfer": "Transfer", "pooled-rock-factor": "Pool", "site-centred-residual": "Res"}[arm]
        N[f"Twin{key}"] = f(t["score"]["r2_identity"])
        N[f"Plain{key}"] = f(p["score"]["r2_identity"])
    tex_table(GENERATED / "tab_twin.tex",
              "Arm & Score, every site & Interval & Score, twin removed & Interval & Coverage, every site & Coverage, twin removed",
              body, "lrlrlrr", "\\footnotesize")

    # ---- the residual learner's search
    body = []
    for row in res_ext["search"]:
        p = row["params"]
        body.append(f"{p['max_depth']} & {p['l2_regularization']:g} & {p['learning_rate']:g} & {p['max_iter']} & {f(row['inner_mse'], 4)} \\\\")
    tex_table(GENERATED / "tab_search.tex", "Depth & $\\ell_2$ penalty & Learning rate & Iterations & Inner error (mean squared, ln)",
              body, "rrrrr")
    counts = det(P["leave-one-site-out"]["arms"]["site-centred-residual"])["selection_counts"]
    parts = []
    for key, n in sorted(counts.items(), key=lambda kv: -kv[1]):
        kv = dict(item.split("=") for item in key.split(", "))
        parts.append(f"depth {kv['max_depth']}, penalty {float(kv['l2_regularization']):g} and {kv['max_iter']} iterations in {n} fold{'s' if n != 1 else ''}")
    N["SelectionText"] = ", ".join(parts[:-1]) + ", and " + parts[-1]
    N["SelectionFolds"] = str(sum(counts.values()))
    pd_all = res_ext["partial_dependence"]
    worst_input = max(pd_all, key=lambda k: max(abs(v) for v in pd_all[k]["g"]))
    N["PdMaxAbs"] = f(max(abs(v) for v in pd_all[worst_input]["g"]), 2)
    N["PdMaxSigned"] = f(min(pd_all[worst_input]["g"], key=lambda v: -abs(v)), 2)
    symbols = {"S_over_B": "$S/B$", "H_over_B": "$H/B$", "B_over_D": "$B/D$", "T_over_B": "$T/B$", "Pf_kg_m3": "$P_f$", "XB_m": "$X_B$"}
    N["PdMaxInput"] = symbols[worst_input]
    n_con = sum(1 for e in pd_all.values() if e["sign"] != 0)
    N["NConstrainedInputs"] = {1: "one", 2: "two", 3: "three", 4: "four", 5: "five", 6: "six"}[n_con]
    unc = {k: max(abs(v) for v in e["g"]) for k, e in pd_all.items() if e["sign"] == 0}
    N["PdMaxUnconstrainedOther"] = f(max(v for k, v in unc.items() if k != worst_input), 3)
    N["PdMaxAbsConstrained"] = f(max(max(abs(v) for v in e["g"]) for k, e in pd_all.items() if e["sign"] != 0), 3)
    fs = res_ext["full_corpus_fit"]
    N.update({"InnerNoCorrection": f(fs["inner_mse_without_correction"], 4), "InnerBest": f(min(r["inner_mse"] for r in res_ext["search"]), 4),
              "InnerWorst": f(max(r["inner_mse"] for r in res_ext["search"]), 4)})

    # ---- the ablation (computed by ablation.py, written before this script runs)
    ab_path = GENERATED / "ablation.json"
    if ab_path.is_file():
        ab = json.loads(ab_path.read_text(encoding="utf-8"))["variants"]
        full = ab["pooled-full"]
        body = []

        def row(name: str, v: dict, show_k3: bool = True) -> str:
            k3 = f(v.get("k3_median_site_mae_log")) if show_k3 and "k3_median_site_mae_log" in v else "--"
            dd = v.get("difference_to")
            diff = "--" if dd is None else f"{f(dd['point'])} {interval(*dd['interval_95'], 3)}"
            return " & ".join([name, f(v["r2_identity"]), interval(*v["interval_95"]), diff, f(v["coverage_90"]), f(v["crps_ln"]), k3]) + " \\\\"

        body.append("\\multicolumn{7}{l}{\\emph{Pooled rock factor}} \\\\")
        body.append(row("Full model", ab["pooled-full"]))
        body.append(row("Grid collapsed to its mode", ab["pooled-mode"]))
        body.append(row("Without the line in $\\ln E$", ab["pooled-no-line"]))
        body.append("\\multicolumn{7}{l}{\\emph{Site-centred residual learner}} \\\\")
        body.append(row("Anchor alone (the pooled rock factor)", ab["pooled-full"], False))
        body.append(row("Full model", ab["residual-full"], False))
        body.append(row("Without centring", ab["residual-no-centring"], False))
        body.append(row("Without monotone constraints", ab["residual-no-monotone"], False))
        tex_table(GENERATED / "tab_ablation.tex",
                  "Variant & Score, $k=0$ & Site interval & Difference to the reference & Coverage & CRPS (ln) & Site error, $k=3$", body, "lrlrrrr", "\\footnotesize")
        for key, stem in (("pooled-mode", "Mode"), ("pooled-no-line", "NoLine"), ("residual-no-centring", "NoCentre"),
                          ("residual-no-monotone", "NoMono"), ("residual-full", "ResFull"), ("pooled-full", "PoolFull")):
            v = ab[key]
            N[f"Abl{stem}Score"] = f(v["r2_identity"])
            N[f"Abl{stem}Cov"] = f(v["coverage_90"])
            N[f"Abl{stem}Lo"], N[f"Abl{stem}Hi"] = f(v["interval_95"][0], 2), f(v["interval_95"][1], 2)
            if v.get("difference_to"):
                dd = v["difference_to"]
                N[f"Abl{stem}Diff"] = f(dd["point"])
                N[f"Abl{stem}DiffLo"], N[f"Abl{stem}DiffHi"] = f(dd["interval_95"][0], 3), f(dd["interval_95"][1], 3)
            if "k3_median_site_mae_log" in v:
                N[f"Abl{stem}Kthree"] = f(v["k3_median_site_mae_log"])
        N["AblPoolFullSeconds"] = f"{ab['pooled-full']['process_seconds']:.0f}"
        N["AblProcessSeconds"] = f"{sum(v['process_seconds'] for v in ab.values()):.0f}"

    # ---- headline numbers of the two methods and their comparators
    pg, rg = support(doc, "pooled-rock-factor"), support(doc, "site-centred-residual")
    pa, ra = support(doc, "pooled-rock-factor", "all"), support(doc, "site-centred-residual", "all")
    tr, cp, kz = support(doc, "kuznetsov-transfer"), support(doc, "kuznetsov-capped"), support(doc, "kuznetsov")
    qb, gp = support(doc, "quantile-boosting"), support(doc, "gaussian-process")
    qba, gpa = support(doc, "quantile-boosting", "all"), support(doc, "gaussian-process", "all")
    nl = support(doc, "null")
    N.update({
        "PoolScore": f(pg["score"]["r2_identity"]), "PoolLo": f(pg["interval_95"][0], 2), "PoolHi": f(pg["interval_95"][1], 2),
        "PoolAllLo": f(pa["interval_95"][0], 2), "PoolAllHi": f(pa["interval_95"][1], 2),
        "PoolCov": f(pg["distribution"]["coverage_90"]), "PoolCrps": f(pg["distribution"]["crps_ln"]),
        "PoolMae": f(pg["distribution"]["mae_log"]), "PoolWidth": f(pg["distribution"]["mean_log_width_90"], 2),
        "PoolFloor": f(c["k0_score"]["floor"]), "KThreeGain": f(c["k3_gain"]["value"]),
        "KThreeSiteMae": f(c["k3_gain"]["k3_median_site_mae_log"]), "TransferKZeroSiteMae": f(c["k3_gain"]["transfer_k0_median_site_mae_log"]),
        "ResScore": f(rg["score"]["r2_identity"]), "ResLo": f(rg["interval_95"][0], 2), "ResHi": f(rg["interval_95"][1], 2),
        "ResCov": f(rg["distribution"]["coverage_90"]), "ResCrps": f(rg["distribution"]["crps_ln"]),
        "ResDiff": f(rv["supports"]["geometry"]["difference"]), "ResDiffLo": f(rv["supports"]["geometry"]["interval_95"][0], 2),
        "ResDiffHi": f(rv["supports"]["geometry"]["interval_95"][1], 2), "ResBest": f(rv["supports"]["geometry"]["best_family_score"]),
        "TransferScore": f(tr["score"]["r2_identity"]), "TransferLo": f(tr["interval_95"][0], 2), "TransferHi": f(tr["interval_95"][1], 2),
        "CappedScore": f(cp["score"]["r2_identity"]), "KuzScore": f(kz["score"]["r2_identity"]),
        "QbScoreAll": f(qba["score"]["r2_identity"]), "QbScoreGeo": f(qb["score"]["r2_identity"]), "QbCov": f(qb["distribution"]["coverage_90"]),
        "QbMarginNull": f(doc["verdict"]["margin_over_null"]), "QbLo": f(qba["interval_95"][0], 2), "QbHi": f(qba["interval_95"][1], 2),
        "GpScoreGeo": f(gp["score"]["r2_identity"]), "GpCov": f(gp["distribution"]["coverage_90"]), "GpCrps": f(gp["distribution"]["crps_ln"]),
        "GpScoreAll": f(gpa["score"]["r2_identity"]), "GpLo": f(gpa["interval_95"][0], 2), "GpHi": f(gpa["interval_95"][1], 2),
        "NullScoreAll": f(support(doc, "null", "all")["score"]["r2_identity"]), "NullPearson": f(doc["verdict"]["null_pearson_r"], 2),
        "PoolRandomMedian": f(det(P["random-8020"]["arms"]["pooled-rock-factor"])["repeats"]["median"]),
        "ResRandomMedian": f(det(P["random-8020"]["arms"]["site-centred-residual"])["repeats"]["median"]),
        "PoolDedupMedian": f(det(P["dedup-random"]["arms"]["pooled-rock-factor"])["repeats"]["median"]),
        "ResDedupMedian": f(det(P["dedup-random"]["arms"]["site-centred-residual"])["repeats"]["median"]),
        "NRepeats": str(doc["n_repeats"]),
        "KHalf": f(float(fit["posterior_mean_sigma"]) ** 2 / float(fit["posterior_mean_tau"]) ** 2, 2),
        "WeightOne": f(float(fit["posterior_mean_tau"]) ** 2 / (float(fit["posterior_mean_tau"]) ** 2 + float(fit["posterior_mean_sigma"]) ** 2), 2),
    })
    # the curves of Proposition 2, evaluated at the posterior means of the spreads (a plug-in)
    t2, s2 = float(fit["posterior_mean_tau"]) ** 2, float(fit["posterior_mean_sigma"]) ** 2
    for key, k in zip(K_LABELS, ks["ks"]):
        N[f"TheoryMae{key}"] = f(math.sqrt(2 / math.pi) * math.sqrt(s2 + t2 * s2 / (k * t2 + s2)))
        if k:
            N[f"TheoryBackMae{key}"] = f(math.sqrt(2 / math.pi) * math.sqrt(s2 * (1 + 1 / k)))
            N[f"WeightK{key}"] = f(k * t2 / (k * t2 + s2), 2)
    n_min = min(p["n"] for p in pooled_ext["posterior_predictive_check"])
    # the constants of the protocol, as the benchmark document records them
    N.update({"NBoot": str(doc["n_boot"]), "BenchSeed": str(doc["seed"]), "KDraws": str(ks["n_draws"]), "KSeed": str(ks["seed"]),
              "PriorTau": f(ks["s_tau"], 2), "PriorSigma": f(ks["s_sigma"], 2),
              "NSiteFolds": str(P["leave-one-site-out"]["n_folds"]),
              "NRandomDraws": str(det(P["random-8020"]["arms"]["pooled-rock-factor"])["repeats"]["n"]),
              "FloorZero": f(c["k0_score"]["floor"])})
    N["MinSiteBlasts"] = str(n_min)
    N["WeightRatio"] = f(t2 / (s2 / n_min), 1)
    N["SigmaSqOverNmin"] = f(s2 / n_min, 4)
    N["TauSq"] = f(t2, 3)
    N["SigmaSq"] = f(s2, 4)
    rows = ctx["corpus_rows"]
    by_site: dict[str, list[float]] = {}
    for r in rows:
        by_site.setdefault(r["site"], []).append(math.log(r["x50_m"]))
    allv = [v for l in by_site.values() for v in l]
    mean = sum(allv) / len(allv)
    total = sum((v - mean) ** 2 for v in allv)
    within = sum(sum((v - sum(l) / len(l)) ** 2 for v in l) for l in by_site.values())
    N["BetweenShare"] = f"{100 * (1 - within / total):.1f}"
    # the weight k tau2 / (k tau2 + sig2) the calibration puts on the mean error of k revealed blasts, over the held-out
    # fits of the form it is scored on (the transfer form)
    parts = [s["calibration"] for s in lso(doc, "shrunk-anchor-transfer")["fit_summaries"].values()]
    for k, name in ((1, "One"), (5, "Five")):
        weights = [k * c["tau2"] / (k * c["tau2"] + c["sig2"]) for c in parts]
        N[f"AnchorWeight{name}Lo"], N[f"AnchorWeight{name}Hi"] = f(min(weights), 2), f(max(weights), 2)
    whole = doc["extensions"]["shrunk_anchor"]["full_corpus_fit"]["shrunk-anchor-transfer"]["calibration"]
    N["AnchorTauSq"], N["AnchorSigSq"] = f(whole["tau2"]), f(whole["sig2"])
    N["NBlasts"] = str(len(rows))
    N["NAllSites"] = str(len(by_site))
    # the tail of the corpus-wide leave-one-site-out table of the learned arms
    N["XgbScoreAll"] = f(support(doc, "xgboost", "all")["score"]["r2_identity"])
    N["RfScoreAll"] = f(support(doc, "random-forest", "all")["score"]["r2_identity"])
    N["StackScoreAll"] = f(support(doc, "stacking", "all")["score"]["r2_identity"])
    N["StackRandom"] = f(det(P["random-8020"]["arms"]["stacking"])["repeats"]["median"])
    N["RfRandom"] = f(det(P["random-8020"]["arms"]["random-forest"])["repeats"]["median"])
    N["XgbRandom"] = f(det(P["random-8020"]["arms"]["xgboost"])["repeats"]["median"])

    # the share of the variance of every input that lies between sites
    feats = ["$S/B$", "$H/B$", "$B/D$", "$T/B$", "$P_f$", "$X_B$", "$E$"]
    shares = []
    body = []
    arr = np.array([r["features"] for r in rows])
    for j, name in enumerate(feats):
        total = float(((arr[:, j] - arr[:, j].mean()) ** 2).sum())
        within_j = 0.0
        for site_name in by_site:
            sel = np.array([r["features"][j] for r in rows if r["site"] == site_name])
            within_j += float(((sel - sel.mean()) ** 2).sum())
        share = 100.0 * (1.0 - within_j / total)
        shares.append(share)
        body.append(f"{name} & {share:.1f} \\\\")
    tex_table(GENERATED / "tab_between.tex", "Input & Share of its variance between sites (percent)", body, "lr")
    N["DesignShareLo"] = f"{min(shares[:6]):.0f}"
    N["DesignShareHi"] = f"{max(shares[:6]):.0f}"
    if ab_path.is_file():
        N["ResFullSeconds"] = f"{json.loads(ab_path.read_text(encoding='utf-8'))['variants']['residual-full']['process_seconds']:.0f}"

    # ---- the identity of the document every number was read from
    N["BenchSha"] = hashlib.sha256(path.read_bytes()).hexdigest()[:12]
    N["CorpusDigest"] = doc["corpus_digest"][:12]
    N["DocSchema"] = doc["schema"]
    N["EngineBaked"] = ".".join(str(int(x)) for x in doc["engine_version"].split("."))
    N["EngineSchema"], N["EngineSchemaRevision"] = doc["engine_schema"].split("/v")
    N["AppVersion"] = doc["app_version"]

    # ---- the numbers the prose quotes beside the tables (every one is read from the document, none typed)
    for key, arm in (("Xgb", "xgboost"), ("Stack", "stacking"), ("Rf", "random-forest"), ("Svr", "svr-rbf"), ("Net", "published-neural-net")):
        N[f"{key}ScoreGeo"] = f(support(doc, arm)["score"]["r2_identity"])
    for key, arm in (("Pool", "pooled-rock-factor"), ("Res", "site-centred-residual"), ("Rf", "random-forest"), ("Xgb", "xgboost"),
                     ("Stack", "stacking"), ("Capped", "kuznetsov-capped"), ("Transfer", "kuznetsov-transfer")):
        N[f"Gap{key}"] = f(gap[arm])
    theory = {k: math.sqrt(2 / math.pi) * math.sqrt(s2 + t2 * s2 / (k * t2 + s2)) for k in ks["ks"]}
    measured = {row["k"]: row["pooled"]["mae_log"] for row in ks["by_k"]}
    # the difference of the values as printed in the text and the tables (three decimals), not of the unrounded ones
    N["AgreeAll"] = f(max(abs(round(theory[k], 3) - round(measured[k], 3)) for k in ks["ks"]))
    N["AgreePos"] = f(max(abs(round(theory[k], 3) - round(measured[k], 3)) for k in ks["ks"] if k >= 1))
    three = ks["median_site_mae_log"]["3"]
    N["PoolingGain"] = f(three["comparator"] - three["pooled"])
    N["PoolWidthFactor"] = f(math.exp(pg["distribution"]["mean_log_width_90"]), 1)
    shifts = []
    for arm in ("pooled-rock-factor", "site-centred-residual", "quantile-boosting", "gaussian-process", "random-forest", "xgboost",
                "stacking", "kuznetsov-capped", "kuznetsov-transfer", "null"):
        shifts.append(abs(det(P["random-8020"]["arms"][arm])["repeats"]["median"] - det(P["dedup-random"]["arms"][arm])["repeats"]["median"]))
    N["DedupMaxShift"] = f(max(shifts))
    tw = twin["arms"]
    for key, arm in (("Pool", "pooled-rock-factor"), ("Res", "site-centred-residual")):
        dist = tw[arm]["supports"]["geometry"]["distribution"]
        N[f"TwinCov{key}"] = f(dist["coverage_90"])
        N[f"TwinInside{key}"] = str(round(dist["coverage_90"] * dist["n_with_interval"]))
        N[f"TwinN{key}"] = str(dist["n_with_interval"])
    for key, arm in (("Pool", "pooled-rock-factor"), ("Res", "site-centred-residual"), ("Transfer", "kuznetsov-transfer")):
        N[f"TwinDrop{key}"] = f(tw[arm]["plain_supports"]["geometry"]["score"]["r2_identity"] - tw[arm]["supports"]["geometry"]["score"]["r2_identity"])
    pd_max = max(max(abs(v) for v in e["g"]) for e in pd_all.values())
    pd_con = max(max(abs(v) for v in e["g"]) for e in pd_all.values() if e["sign"] != 0)
    N["PdMaxPercent"] = f"{100 * (math.exp(pd_max) - 1):.0f}"
    N["PdConstrainedPercent"] = f"{100 * (math.exp(pd_con) - 1):.0f}"
    N["InnerGain"] = f(fs["inner_mse_without_correction"] - min(r["inner_mse"] for r in res_ext["search"]), 3)
    N["SweepTauSpan"] = f(max(r["posterior_mean_tau"] for r in sweep) - min(r["posterior_mean_tau"] for r in sweep), 2)
    N["SweepScoreSpan"] = f(max(r["r2_identity_geometry"] for r in sweep) - min(r["r2_identity_geometry"] for r in sweep), 3)
    N["PriorFactor"] = f(max(r["s_tau"] for r in sweep) / min(r["s_tau"] for r in sweep), 0)
    if ab_path.is_file():
        ab_all = json.loads(ab_path.read_text(encoding="utf-8"))["variants"]
        N["AblCovPoints"] = f(100 * (ab_all["pooled-full"]["coverage_90"] - ab_all["pooled-mode"]["coverage_90"]), 1)
        N["AblCovBlasts"] = str(round((ab_all["pooled-full"]["coverage_90"] - ab_all["pooled-mode"]["coverage_90"]) * ab_all["pooled-full"]["n_scored"]))

    # ---- ranges over the published learned arms (the two proposed methods are reported apart)
    prov = doc["provenance"]
    pub = [a for a in prov if prov[a].get("tier") == "learned" and a in NAMES and a != "site-centred-residual"]
    rnd = {a: det(P["random-8020"]["arms"][a])["repeats"]["median"] for a in pub}
    held = {a: support(doc, a, "all")["score"]["r2_identity"] for a in pub}
    N.update({"NPubLearned": str(len(pub)),
              "PubN": str(len(rnd)), "PubRndMin": f(min(rnd.values())), "PubRndMinArm": PROSE[min(rnd, key=rnd.get)],
              "PubRndMax": f(max(rnd.values())), "PubRndMaxArm": PROSE[max(rnd, key=rnd.get)],
              "PubLsoMax": f(max(held.values())), "PubLsoMaxArm": PROSE[max(held, key=held.get)],
              "PubLsoMin": f(min(held.values())), "PubLsoMinArm": PROSE[min(held, key=held.get)]})

    # ---- log-scale error and CRPS of the arms on the blasts with geometry, held out by site
    truth = {r["blast_id"]: r["x50_m"] for r in doc["corpus_rows"]}
    geo_ids = {k for k, v in lso(doc, "pooled-rock-factor")["predictions"].items() if v is not None}
    mae_ln = {}
    for arm, entry in P["leave-one-site-out"]["arms"].items():
        if arm not in NAMES:
            continue
        pr = det(entry)["predictions"]
        errs = [abs(math.log(truth[k]) - math.log(v)) for k, v in pr.items() if v is not None and v > 0 and k in geo_ids]
        if len(errs) == len(geo_ids):
            mae_ln[arm] = sum(errs) / len(errs)
    N["MaeLnPool"] = f(mae_ln["pooled-rock-factor"])
    N["MaeLnRes"] = f(mae_ln["site-centred-residual"])
    better = [a for a in mae_ln if mae_ln[a] < mae_ln["site-centred-residual"] and a != "pooled-rock-factor"]
    N["NMaeBeatRes"] = str(len(better))
    N["MaeLnBestArm"] = PROSE[min(mae_ln, key=mae_ln.get)]
    N["MaeLnBest"] = f(min(mae_ln.values()))
    for key, arm in (("Pool", "pooled-rock-factor"), ("Res", "site-centred-residual"), ("Gp", "gaussian-process")):
        N[f"Crps{key}"] = f(support(doc, arm)["distribution"]["crps_ln"])

    # ---- per-site coverage of the 90 percent interval, no blast revealed
    ps = pooled_ext["k_shot"]["per_site"]
    cov_sites = {s: v["0"] for s, v in ps.items()}
    N["SiteCovMin"] = f(min(v["pooled_coverage_90"] for v in cov_sites.values()), 2)
    N["SiteCovMinSite"] = min(cov_sites, key=lambda s: cov_sites[s]["pooled_coverage_90"])
    n_full = sum(1 for v in cov_sites.values() if v["pooled_coverage_90"] >= 1.0)
    N["NSitesFullCov"] = {0: "no", 1: "one", 2: "two", 3: "three", 4: "four", 5: "five", 6: "six", 7: "seven", 8: "eight", 9: "nine"}[n_full]
    try:
        from blastfrag.benchmark import PRIOR_SWEEP_DRAWS
    except ImportError as exc:
        raise SystemExit("make_tables.py needs the pinned engine to read the draw count of the prior sweep: " + str(exc))
    N["PriorSweepDraws"] = str(PRIOR_SWEEP_DRAWS)

    # ---- the mine hypotheses, the percent under one size and the whole size curve, each with its declared test
    mines, shares, curve = doc["mine_hypotheses"], doc["share_passing"], doc["size_curve"]
    drawn = mine_tables.tables(mines) | mine_tables.share_tables(shares) | mine_tables.curve_tables(curve)
    for name, (columns, header, rows) in drawn.items():
        tex_table(GENERATED / f"tab_{name}.tex", " & ".join(header), [" & ".join(r) + " \\\\" for r in rows], columns)
    N.update(mine_tables.macros(mines) | mine_tables.share_macros(shares) | mine_tables.curve_macros(curve))

    with open(GENERATED / "numbers.tex", "w", encoding="utf-8", newline="\n") as fh:
        fh.write("% generated by scripts/make_tables.py from the benchmark document; do not edit\n")
        for key, value in N.items():
            fh.write(f"\\newcommand{{\\N{key}}}{{{value}}}\n")
    print(f"{len(N)} macros, source: {label}")


if __name__ == "__main__":
    run(main)
