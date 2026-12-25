#!/usr/bin/env python3
"""Write the report's result tables and number macros from the committed artifacts.

    python manuscripts/technical-report/scripts/make_tables.py

Reads ``data/derived/**`` and ``docs/contracts/schemas/*.json`` and writes ``booktabs`` fragments and
``numbers.tex`` (zero-argument macros that the prose uses for every figure it quotes) to
``manuscripts/technical-report/generated/``. Re-running it on unchanged artifacts changes no file.
"""

from __future__ import annotations

import json
import math
import re
import statistics
import sys

import _artifacts as A
from _artifacts import NAMES, ORDER, STEM, esc, interval, num, tabular, write

sys.path.insert(0, str(A.REPORT.parent / "shared"))
import mine_tables  # noqa: E402

#: the two published hold-out papers, by year, as letters-only macro stems (TeX names cannot hold digits)
YR = {"2010": "Hud", "2012": "Kul"}


def brk(text: str) -> str:
    """Allow a line break after a dot or a slash (identifiers such as schema names are long)."""
    return text.replace(".", ".\\allowbreak{}").replace("/", "/\\allowbreak{}")


def cite(arm: str) -> str:
    return {
        "null": "--",
        "oracle": "--",
        "kuznetsov": "\\cite{kuznetsov1973,hudaverdi2010}",
        "kuznetsov-transfer": "\\cite{hudaverdi2010}",
        "kuznetsov-capped": "declared choice",
        "group-discriminant": "\\cite{hudaverdi2010}",
        "published-regression": "\\cite{hudaverdi2010}",
        "refitted-regression": "\\cite{hudaverdi2010}",
        "published-neural-net": "\\cite{kulatilake2012}",
        "svr-rbf": "\\cite{amoako2022}",
        "svr-poly": "\\cite{sui2025}",
        "random-forest": "\\cite{sui2025}",
        "xgboost": "\\cite{sui2025}",
        "stacking": "\\cite{sui2025}",
        "gaussian-process": "\\cite{gao2018}",
        "quantile-boosting": "\\cite{wang2026,koenker1978}",
        "pooled-rock-factor": "proposed here",
        "site-centred-residual": "proposed here",
    }[arm]


def flags(p: dict) -> str:
    out = []
    if p.get("in_sample_corpus"):
        out.append("fitted by its source on the corpus")
    if p.get("router_in_sample"):
        out.append("router fitted on the corpus")
    if p.get("uses_site_constant"):
        out.append("reads a constant of the held-out site")
    if p.get("declared_not_published"):
        out.append("declared, not published")
    return "; ".join(out) if out else "fitted on each fold's training rows"


def sentence(text: str, limit: int = 96) -> str:
    text = text.replace(" -> ", " to ")
    text = text.replace("campaign", "site").replace("Campaign", "Site")
    first = re.split(r"(?<=[.;:])\s", text.strip())[0].rstrip(".")
    if len(first) > limit:
        first = first[: limit].rsplit(" ", 1)[0]
        if first.count("(") > first.count(")"):
            first = first[: first.rfind("(")].rstrip(" ,")
    return first


def main() -> None:
    b = A.benchmark()
    idx = A.index()
    R = b["protocols"]["random-8020"]["arms"]
    D = b["protocols"]["dedup-random"]["arms"]
    L = b["protocols"]["leave-one-site-out"]["arms"]
    v = b["verdict"]
    prov = b["provenance"]
    sites = b["sites"]
    meta = b["site_meta"]
    rows = b["corpus_rows"]
    macros: dict[str, str] = {}

    def m(name: str, value: str) -> None:
        macros[name] = value

    # ---------------------------------------------------------------- counts
    dup_rows = sum(len(g) for g in b["duplicate_groups"])
    holds = b["holdout_rows"]
    m("nBlasts", str(len(rows)))
    m("nSites", str(len(sites)))
    m("nGeom", str(v["supports"]["geometry"]["n_blasts"]))
    m("nNoGeom", str(len(rows) - v["supports"]["geometry"]["n_blasts"]))
    m("nHoldoutTwelve", str(sum(1 for h in holds if h["set"] == "published-2012")))
    m("nHoldoutTenOnly", str(sum(1 for h in holds if h["set"] == "published-2010-only")))
    m("nField", str(sum(1 for h in holds if h["set"] == "field-2025")))
    m("nDupRows", str(dup_rows))
    m("nDupGroups", str(len(b["duplicate_groups"])))
    m("nCases", str(idx["n_cases"]))
    m("nModelFiles", str(len(idx["models"])))
    degenerate = A.load("ctrl-degenerate/case.json")
    refusals = [cell for arm in degenerate["predictions"].values() for cell in arm.values()]
    m("degenerateArms", str(len(degenerate["predictions"])))
    m("degenerateDesigns", str(degenerate["controls"]["degenerate_negative_control"]["n_degenerate"]))
    m("degenerateCells", str(len(refusals)))
    m("degenerateRefused", str(sum(cell["abstained"] for cell in refusals)))
    m("payloadMB", num(sum(p_.stat().st_size for p_ in A.DERIVED.rglob("*.json")) / 1e6, 1))
    fx_ = [A.load("models/" + f_.name)["fixtures"] for f_ in sorted((A.DERIVED / "models").glob("*.json"))]
    m("nFixtureValues", f"{sum(len(v_) for x_ in fx_ for v_ in x_['expected'].values()):,}".replace(",", "{,}"))
    m("nShippedBlasts", str(len(fx_[0]["inputs"])))
    sm_ = b["site_meta"]
    lo_s = min(sm_, key=lambda k_: sm_[k_]["mean_x50_m"])
    hi_s = max(sm_, key=lambda k_: sm_[k_]["mean_x50_m"])
    m("siteMeanMin", num(sm_[lo_s]["mean_x50_m"], 2))
    m("siteMeanMinName", lo_s)
    m("siteMeanMax", num(sm_[hi_s]["mean_x50_m"], 2))
    m("siteMeanMaxName", hi_s)
    m("corpusMeanSize", num(sum(v_["mean_x50_m"] * v_["n_blasts"] for v_ in sm_.values()) / sum(v_["n_blasts"] for v_ in sm_.values()), 2))
    sizes_ = [p_.stat().st_size for p_ in (A.DERIVED / "models").glob("*.json")]
    m("modelFileKBMin", num(min(sizes_) / 1000, 0))
    m("modelFileKBMax", num(max(sizes_) / 1000, 0))
    m("nModelsArms", str(len(A.load("models/" + sorted(p_.name for p_ in (A.DERIVED / "models").glob("*.json"))[0])["arms"])))
    m("nDerivedJson", str(sum(1 for _ in A.DERIVED.rglob("*.json"))))
    m("nDraws", str(b["n_repeats"]))
    m("nBoot", str(b["n_boot"]))
    m("benchSeed", str(b["seed"]))
    m("appVersion", b["app_version"])
    m("engineProductVersion", b["engine_version"])
    m("corpusDigest", b["corpus_digest"][:16])
    m("nSeeds", str(b["network_seed_sweep"]["n_seeds"]))
    m("maxSiteRows", str(max(b["site_counts"].values())))

    # ---------------------------------------------------------------- variance between sites
    share, ssb, sst, site_means = A.between_site_share(rows)
    m("betweenShare", f"{100 * share:.1f}")
    m("ssBetween", f"{ssb:.2f}")
    m("ssTotal", f"{sst:.2f}")
    lo_site = min(site_means, key=site_means.get)
    hi_site = max(site_means, key=site_means.get)
    m("siteGeoMin", f"{math.exp(site_means[lo_site]):.3f}")
    m("siteGeoMax", f"{math.exp(site_means[hi_site]):.3f}")
    m("siteGeoMinName", lo_site)
    m("siteGeoMaxName", hi_site)
    e_by_site: dict[str, set[float]] = {}
    for r in rows:
        e_by_site.setdefault(r["site"], set()).add(r["features"][6])
    m("nEValues", str(len({next(iter(s)) for s in e_by_site.values()})))
    m("eOnePerSite", "yes" if all(len(s) == 1 for s in e_by_site.values()) else "no")

    # ---------------------------------------------------------------- the router, recomputed
    scores = [(A.router_score(r["features"]), r["site"]) for r in rows]
    high = [s for s, _ in scores if s > A.ROUTER_THRESHOLD]
    low = [s for s, _ in scores if s <= A.ROUTER_THRESHOLD]
    m("routerHigh", str(len(high)))
    m("routerLow", str(len(low)))
    m("routerLowMax", f"{max(low):.3f}")
    m("routerHighMin", f"{min(high):.3f}")

    # ---------------------------------------------------------------- per-arm macros
    for arm in ORDER:
        s = STEM[arm]
        g = L.get(arm)
        if not g:
            continue
        ga, gg = g["supports"]["all"], g["supports"]["geometry"]
        m(f"lso{s}", num(ga["score"]["r2_identity"]))
        ia, ig = ga["interval_95"], gg["interval_95"]
        m(f"lso{s}Lo", num(ia[0] if ia else None, 2))
        m(f"lso{s}Hi", num(ia[1] if ia else None, 2))
        m(f"lsg{s}", num(gg["score"]["r2_identity"]))
        m(f"lsg{s}Lo", num(ig[0] if ig else None, 2))
        m(f"lsg{s}Hi", num(ig[1] if ig else None, 2))
        m(f"rmse{s}", num(g.get("rmse_m")))
        m(f"cmn{s}", num(g["common"]["score"]["r2_identity"]))
        m(f"abst{s}", str(ga["score"]["n_abstained"]))
        r = R[arm]["repeats"]
        m(f"rnd{s}", num(r.get("median")) if r.get("n") else "n/a")
        m(f"rnd{s}Lo", num(r.get("p05"), 2) if r.get("n") else "n/a")
        m(f"rnd{s}Hi", num(r.get("p95"), 2) if r.get("n") else "n/a")
        d = D[arm]["repeats"]
        m(f"ddp{s}", num(d.get("median")) if d.get("n") else "n/a")
        gap = v["protocol_gap_random_minus_grouped"].get(arm)
        m(f"gap{s}", num(gap))
    sa, sg = v["supports"]["all"], v["supports"]["geometry"]
    m("marginAll", num(sa["margin_over_null"]))
    m("marginGeom", num(sg["margin_over_null"]))
    m("nullCorrAll", num(sa["null_pearson_r"], 2))
    m("nullCorrGeom", num(sg["null_pearson_r"], 2))
    m("bestAllScore", num(sa["best_learned_r2_identity"]))
    m("bestGeomScore", num(sg["best_learned_r2_identity"]))
    m("bestAllArm", NAMES[sa["best_learned_arm"]])
    m("bestGeomArm", NAMES[sg["best_learned_arm"]])
    m("bestAllLo", num(sa["best_learned_interval_95"][0], 2))
    m("bestAllHi", num(sa["best_learned_interval_95"][1], 2))
    m("bestGeomLo", num(sg["best_learned_interval_95"][0], 2))
    m("bestGeomHi", num(sg["best_learned_interval_95"][1], 2))
    m("gapMedian", num(v["median_protocol_gap"]))
    gaps = {a: v["protocol_gap_random_minus_grouped"][a] for a in v["protocol_gap_random_minus_grouped"]
            if prov.get(a, {}).get("tier") == "learned"}
    m("gapMinArm", NAMES[min(gaps, key=gaps.get)])
    m("gapMin", num(min(gaps.values())))
    m("gapMaxArm", NAMES[max(gaps, key=gaps.get)])
    m("gapMax", num(max(gaps.values())))
    pub = v["published_random_split_figures"]
    m("pubStack", num(pub["stacking"]["published"]))
    m("pubStackMedian", num(pub["stacking"]["median_draw"]))
    m("pubStackShare", f"{round(100 * pub['stacking']['share_of_draws_below'])}")
    m("pubPoly", num(pub["svr-poly"]["published"]))
    m("pubPolyMedian", num(pub["svr-poly"]["median_draw"]))
    m("pubPolyShare", f"{round(100 * pub['svr-poly']['share_of_draws_below'])}")
    m("nLearned", str(v["n_learned_arms"]))
    # full ranges over the published learned arms (the proposed residual learner is reported apart)
    pub_learned = [a for a in prov if prov[a].get("tier") == "learned" and a != "site-centred-residual"]
    rnd_med = {a: R[a]["repeats"]["median"] for a in pub_learned}
    lso_all = {a: L[a]["supports"]["all"]["score"]["r2_identity"] for a in pub_learned}
    m("nPubLearned", str(len(pub_learned)))
    m("pubRndMin", num(min(rnd_med.values())))
    m("pubRndMinArm", NAMES[min(rnd_med, key=rnd_med.get)])
    m("pubRndMax", num(max(rnd_med.values())))
    m("pubRndMaxArm", NAMES[max(rnd_med, key=rnd_med.get)])
    m("pubLsoMax", num(max(lso_all.values())))
    m("pubLsoMaxArm", NAMES[max(lso_all, key=lso_all.get)])
    m("pubLsoMin", num(min(lso_all.values())))
    m("pubLsoMinArm", NAMES[min(lso_all, key=lso_all.get)])
    # arms with an interval above zero, in-sample excluded
    m("nAboveZero", str(len(v["arms_with_interval_above_zero"])))
    m("nLearnedArms", str(v["n_learned_arms"]))
    dd_ = v["dedup_minus_random_median"]
    dd_other = {k_: x_ for k_, x_ in dd_.items() if k_ != "published-neural-net"}
    dd_max = max(dd_other, key=lambda k_: abs(dd_other[k_]))
    m("ddpShiftMax", num(abs(dd_other[dd_max]), 3))
    m("ddpShiftMaxArm", NAMES[dd_max])
    m("ddpNetDiff", num(dd_["published-neural-net"]))

    # common-support rows
    common = L["null"]["common"]
    m("commonRows", str(common["n_rows"]))
    m("commonSites", str(common["n_sites"]))
    m("commonRandomRows", num(R["null"]["common"]["n_rows"].get("median"), 0))

    # published reproductions
    arms_pub = b["published_reproduction"]["published_holdout_arms"]
    without = b["published_reproduction"]["without_the_leaked_row"]
    for key, tag in (("classical", "Class"), ("regression", "Reg"), ("neural-net", "Net"), ("null", "Null")):
        m(f"ho{tag}R", num(arms_pub[key].get("r2_identity")))
        m(f"ho{tag}Rsq", num(arms_pub[key].get("pearson_r2")))
        m(f"ho{tag}Rmse", num(arms_pub[key].get("rmse_m"), 4))
    for key, tag in (("classical", "Class"), ("regression", "Reg"), ("neural-net", "Net")):
        m(f"hoNoRc{tag}", num(without[key].get("r2_identity")))
    for yr in ("2010", "2012"):
        blk = b["published_reproduction"][yr]
        m(f"rep{YR[yr]}Paper", num(blk["as_published"]["r2_identity"]))
        m(f"rep{YR[yr]}Again", num(blk["recomputed"]["r2_identity"]))
        m(f"rep{YR[yr]}N", str(blk["n_rows"]))
    sw = b["network_seed_sweep"]
    m("seedMin", num(sw["min"]))
    m("seedMedian", num(sw["median"]))
    m("seedMax", num(sw["max"]))
    m("seedPublished", num(sw["published"]))
    ws = b["network_width_sweep"]
    loso_w = [row for row in ws["leave_one_site_out"] if not row.get("published")]

    def _w(row: dict, key: str) -> float:
        return row["supports"][key]["r2_identity"]

    pub_pair = next(row for row in ws["leave_one_site_out"] if row.get("published"))
    m("widthMin", num(min(_w(r, "all") for r in loso_w)))
    m("widthMax", num(max(_w(r, "all") for r in loso_w)))
    m("widthPubPair", num(_w(pub_pair, "all")))
    for g, tag in (("1", "One"), ("2", "Two")):
        e = ws["published_protocol"][g]
        m(f"width{tag}Pub", str(e["published_optimum"]))
        m(f"width{tag}Best", str(e["best_hidden"]))

    # transfer line
    tf = b["diagnostics"]["transfer_fit"]
    m("tlIntercept", f"{tf['intercept']:.4f}")
    m("tlSlope", f"{tf['slope']:.4f}")
    m("tlSites", str(len(tf["fit_sites"])))
    rf = [(s, meta[s]["rock_factor_recovered"]) for s in sites if meta[s]["rock_factor_recovered"] is not None]
    m("rfMin", f"{min(x for _, x in rf):.2f}")
    m("rfMax", f"{max(x for _, x in rf):.2f}")
    # correlation of recovered factor with E over the nine sites
    xs = [meta[s]["E_GPa"][0] for s, _ in rf]
    ys = [x for _, x in rf]
    mx, my = sum(xs) / len(xs), sum(ys) / len(ys)
    corr = sum((a - mx) * (c - my) for a, c in zip(xs, ys)) / math.sqrt(
        sum((a - mx) ** 2 for a in xs) * sum((c - my) ** 2 for c in ys))
    m("rfCorrE", f"{corr:.2f}")

    # outliers and importance
    out = b["diagnostics"]["outliers"]
    m("nFlagged", str(len(out["flagged"])))
    m("flaggedIds", ", ".join(out["flagged"]))
    nat = b["diagnostics"]["native_importance"]
    m("impRFE", num(nat["random-forest"]["values"]["E_GPa"]))
    m("impXGBE", num(nat["xgboost"]["values"]["E_GPa"]))
    pubimp = b["diagnostics"]["published_importance"]
    m("impPubRF", num(pubimp["random-forest"]["E_GPa"], 4))
    m("impPubXGB", num(pubimp["xgboost"]["E_GPa"], 4))

    # cases
    answered_total = abstained_total = 0
    case_rows = []
    for entry in idx["cases"]:
        c = A.load(entry["artifact_path"])
        mf = A.load(entry["manifest_path"])
        cells = [cell for arm_cells in c["predictions"].values() for cell in arm_cells.values()]
        ans = sum(1 for cell in cells if not cell["abstained"])
        ab = len(cells) - ans
        answered_total += ans
        abstained_total += ab
        controls = c.get("controls") or {}
        outcome = ", ".join(f"{k.replace('_', ' ')}: {'passed' if val.get('passed') else 'FAILED'}" for k, val in controls.items()) or "none"
        held = mf["held_out_site"] or "none"
        case_rows.append([
            f"\\texttt{{{esc(entry['case_id'])}}}", esc(entry["category"].replace("campaign", "site")), str(len(c["blasts"])), esc(held),
            str(ans), str(ab), esc(outcome)])
    m("cellsAnswered", str(answered_total))
    m("cellsAbstained", str(abstained_total))
    m("cellsTotal", str(answered_total + abstained_total))
    write("cases.tex", tabular("llrlrrp{3.6cm}", ["Case", "Category", "Blasts", "Fitted without", "Answered", "Refused", "Control"],
                               case_rows))

    # cap: rows where the capped arm differs from the uncapped one, across the real cases
    capped = []
    for entry in idx["cases"]:
        if entry["real_or_synthetic"] != "real" or not entry["site"]:
            continue
        c = A.load(entry["artifact_path"])
        for bl in c["blasts"]:
            a = c["predictions"]["kuznetsov"].get(bl["blast_id"])
            k = c["predictions"]["kuznetsov-capped"].get(bl["blast_id"])
            if a and k and not a["abstained"] and not k["abstained"] and abs(a["x50_m"] - k["x50_m"]) > 1e-9:
                capped.append([bl["blast_id"], num(a["x50_m"]), num(bl["features"]["XB_m"], 2), num(bl["x50_measured_m"], 2)])
    m("nCapBind", str(len(capped)))
    write("cap.tex", tabular("lrrr", ["Blast", "Kuznetsov $\\hat x_{50}$ (m)", "Block $X_B$ (m)", "Measured $x_{50}$ (m)"], capped))

    # ---------------------------------------------------------------- tables
    # sites
    srow = []
    for s in sites:
        mm = meta[s]
        srow.append([esc(s), esc(mm["mine"] or "-"), num(mm["E_GPa"][0], 2), num(mm["hole_diameter_mm"], 1) if mm["hole_diameter_mm"] else "n/p",
                     str(mm["n_blasts"]), num(mm["mean_x50_m"]), esc(mm["measurement"] or "not stated")])
    write("sites.tex", tabular("llrrrrp{3.1cm}", ["Site", "Mine", "$E$ (GPa)", "$D$ (mm)", "Blasts", "Mean $x_{50}$ (m)", "Size measurement"], srow))

    # features
    bound = A.schema("blast-record")["properties"]
    labels = {"S_over_B": ("$S/B$", "ratio"), "H_over_B": ("$H/B$", "ratio"), "B_over_D": ("$B/D$", "ratio"),
              "T_over_B": ("$T/B$", "ratio"), "Pf_kg_m3": ("$P_f$", "kg/m$^3$"), "XB_m": ("$X_B$", "m"),
              "E_GPa": ("$E$", "GPa")}
    frow = []
    for i, f in enumerate(A.FEATURES):
        col = [r["features"][i] for r in rows]
        mean = sum(col) / len(col)
        sd = math.sqrt(sum((x - mean) ** 2 for x in col) / (len(col) - 1))
        sym, unit = labels[f]
        frow.append([f"\\texttt{{{esc(f)}}}", sym, unit, f"{bound[f]['minimum']:g} to {bound[f]['maximum']:g}",
                     f"{min(col):.2f} to {max(col):.2f}", f"{mean:.2f}", f"{sd:.2f}"])
    xs50 = [r["x50_m"] for r in rows]
    mean50 = sum(xs50) / len(xs50)
    sd50 = math.sqrt(sum((x - mean50) ** 2 for x in xs50) / (len(xs50) - 1))
    frow.append(["\\texttt{x50\\_m}", "$x_{50}$", "m", "0.001 to 5", f"{min(xs50):.2f} to {max(xs50):.2f}", f"{mean50:.2f}", f"{sd50:.2f}"])
    m("xMeanSize", f"{mean50:.3f}")
    m("xMinSize", f"{min(xs50):.2f}")
    m("xMaxSize", f"{max(xs50):.2f}")
    write("features.tex", tabular("llllrrr", ["Field", "Symbol", "Unit", "Contract bound", "Corpus range", "Mean", "Sd"], frow))

    # variance by site
    vrow = []
    grand = sum(math.log(r["x50_m"]) for r in rows) / len(rows)
    for s in sites:
        n = meta[s]["n_blasts"]
        vrow.append([esc(s), str(n), num(meta[s]["E_GPa"][0], 2), num(math.exp(site_means[s]), 3),
                     num(n * (site_means[s] - grand) ** 2, 3)])
    vrow.append(["Total between sites", str(len(rows)), "--", "--", num(ssb, 3)])
    write("variance.tex", tabular("lrrrr", ["Site", "Blasts", "$E$ (GPa)", "Geometric mean $x_{50}$ (m)", "Between-site sum of squares"], vrow))

    # arms
    arow = []
    for arm in ORDER:
        p = prov[arm]
        arow.append([esc(NAMES[arm]), cite(arm), esc(flags(p))])
    write("arms.tex", tabular("p{4.2cm}p{3.6cm}p{5.4cm}", ["Arm", "Source", "What it was fitted on"], arow))

    # every arm, every protocol
    erow = []
    for arm in ORDER:
        if arm not in L:
            continue
        g = L[arm]
        r = R[arm]["repeats"]
        rr = "refuses" if not r.get("n") else f"{num(r['median'])} ({num(r['p05'], 2)} to {num(r['p95'], 2)})"
        ab = f" ({g['n_abstained']} refused)" if g.get("n_abstained") else ""
        ga, gg = g["supports"]["all"], g["supports"]["geometry"]
        erow.append([esc(NAMES[arm]), rr, num(D[arm]["repeats"].get("median")) if D[arm]["repeats"].get("n") else "n/a",
                     num(ga["score"]["r2_identity"]) + ab, interval(ga["interval_95"]), num(gg["score"]["r2_identity"]),
                     interval(gg["interval_95"])])
    write("every_arm.tex", tabular("lrrrrrr",
                                  ["Arm", "Random 80/20, median (5th to 95th)", "Deduplicated", "Held out by site, 97 blasts", "95\\% interval",
                                   "Held out by site, 91 blasts", "95\\% interval"], erow))

    # common rows
    crow = []
    for arm in ORDER:
        if arm not in L or arm == "group-discriminant":
            continue
        c = L[arm]["common"]
        crow.append([esc(NAMES[arm]), num(R[arm]["common"]["repeats"].get("median")), num(c["score"]["r2_identity"]), interval(c["interval_95"])])
    write("common.tex", tabular("lrrr", ["Arm", "Random 80/20, median", "Held out by site", "95\\% interval"], crow))

    # sensitivity
    shift = v["dedup_minus_random_median"]
    gp = v["protocol_gap_random_minus_grouped"]
    learned = [a for a in ORDER if L.get(a, {}).get("tier") == "learned"]
    srow2 = []
    for arm in learned + ["pooled-rock-factor", "kuznetsov", "kuznetsov-transfer", "kuznetsov-capped", "published-regression", "refitted-regression"]:
        srow2.append([esc(NAMES[arm]), num(R[arm]["r2_identity"]), num(shift.get(arm), 3, True), num(gp.get(arm))])
    write("sensitivity.tex", tabular("lrrr", ["Arm", "Random median", "Deduplicated minus random", "Random minus held out by site"], srow2))

    # per site
    ps_arms = ["null", "kuznetsov", "kuznetsov-transfer", "kuznetsov-capped", "published-regression", "refitted-regression", "pooled-rock-factor"] + learned
    short = {s: s.replace("Dongri-Buzurg", "Dongri").replace("Reocin-UG", "Reoc-UG").replace("Akdaglar", "Akdag.") for s in sites}
    prow = []
    for arm in ps_arms:
        ps = L[arm]["per_site"]
        prow.append([esc(NAMES[arm])] + ["--" if ps[s].get("rmse_m") is None else num(ps[s]["rmse_m"]) for s in sites])
    for s_, tag_ in (("Akdaglar", "Akdaglar"), ("Murgul", "Murgul")):
        cand_ = {a_: L[a_]["per_site"][s_]["rmse_m"] for a_ in ps_arms if a_ not in ("null", "published-regression") and L[a_]["per_site"][s_].get("rmse_m") is not None}
        best_ = min(cand_, key=cand_.get)
        m(f"lowestSite{tag_}Arm", NAMES[best_])
        m(f"lowestSite{tag_}Value", num(cand_[best_]))
    prow.append(["mean measured $x_{50}$"] + [num(meta[s]["mean_x50_m"]) for s in sites])
    write("per_site.tex", tabular("p{3.3cm}" + "r" * len(sites), ["Arm"] + [esc(short[s]) for s in sites], prow))

    # outcome
    vr = [["Blasts", str(sa["n_blasts"]), str(sg["n_blasts"])],
          ["Best learned arm", esc(NAMES[sa["best_learned_arm"]]), esc(NAMES[sg["best_learned_arm"]])],
          ["Its variance explained", num(sa["best_learned_r2_identity"]), num(sg["best_learned_r2_identity"])],
          ["Site-resampled 95\\% interval", interval(sa["best_learned_interval_95"]), interval(sg["best_learned_interval_95"])],
          ["Null", num(sa["null_r2_identity"]), num(sg["null_r2_identity"])],
          ["Correlation of the null with the measurements", num(sa["null_pearson_r"], 2), num(sg["null_pearson_r"], 2)],
          ["Margin over the null", num(sa["margin_over_null"]), num(sg["margin_over_null"])],
          ["Criterion met", "yes" if sa["generalises_across_sites"] else "no", "yes" if sg["generalises_across_sites"] else "no"]]
    write("outcome.tex", tabular("p{5.4cm}p{3.6cm}p{3.6cm}", ["Quantity", "Every blast", "Blasts with resolvable geometry"], vr))

    # published hold-out 2012
    hr = []
    for key, name in (("classical", "Kuznetsov equation, as printed"), ("regression", "regression, as printed"),
                      ("neural-net", "network, as printed"), ("null", "null, the training mean")):
        a = arms_pub[key]
        hr.append([name, num(a.get("r2_identity")), num(a.get("pearson_r2")), num(a.get("rmse_m"), 4), num(a.get("mape_pct"), 1)])
    write("holdout2012.tex", tabular("lrrrr", ["Model", "Variance explained", "Squared correlation", "RMSE (m)", "MAPE (\\%)"], hr))

    rc = []
    for key, name in (("classical", "Kuznetsov equation"), ("regression", "regression"), ("neural-net", "network")):
        rc.append([name, num(arms_pub[key].get("r2_identity")), num(without[key].get("r2_identity"))])
    write("rc1.tex", tabular("lrr", ["Printed model", "With the shared blast", "Without it"], rc))

    rp = []
    for yr in ("2010", "2012"):
        blk = b["published_reproduction"][yr]
        rp.append([yr, str(blk["n_rows"]), num(blk["as_published"]["r2_identity"]), num(blk["recomputed"]["r2_identity"]),
                   num(blk["gain_in_r2_identity"], 3, True)])
    write("recomputed.tex", tabular("lrrrr", ["Hold-out", "Rows", "As printed", "Recomputed", "Gain"], rp))

    # seed sweep per blast
    sr = []
    for k, row in sw["per_blast"].items():
        sr.append([k, num(row["measured_m"], 2), num(row["published_m"], 2), f"{num(row['min_m'], 3)} to {num(row['max_m'], 3)}"])
    write("seeds.tex", tabular("lrrr", ["Blast", "Measured (m)", "Printed (m)", "Range over 30 seeds (m)"], sr))

    # width sweep
    wr = []
    for g, name in (("1", "1, high modulus"), ("2", "2, low modulus")):
        e = ws["published_protocol"][g]
        at = {row["hidden"]: row["rmse"] for row in e["table"]}
        wr.append([name, str(e["published_optimum"]), str(e["best_hidden"]), num(e["best_rmse"], 3), num(at.get(e["published_optimum"]), 3)])
    write("width_protocol.tex", tabular("lrrrr", ["Group", "Printed width", "Reproduced width", "RMSE at reproduced (m)", "RMSE at printed (m)"], wr))
    wl = []
    for row in ws["leave_one_site_out"]:
        label = "9 and 7 (printed pair)" if row.get("published") else str(row["hidden"]["1"])
        wl.append([label, num(_w(row, "all")), num(_w(row, "geometry"))])
    write("width_loso.tex", tabular("lrr", ["Hidden width", "Every blast", "Blasts with geometry"], wl))

    # log-space errors on the pooled held-out predictions
    truth = {r["blast_id"]: r["x50_m"] for r in rows}
    lrow = []
    for arm in ORDER:
        if arm in ("oracle", "group-discriminant"):
            continue
        pred = L[arm]["predictions"]
        pairs = [(math.log(truth[k]), math.log(x)) for k, x in pred.items() if x is not None and x > 0 and k in truth]
        ybar = sum(y for y, _ in pairs) / len(pairs)
        sse = sum((y - p) ** 2 for y, p in pairs)
        sst2 = sum((y - ybar) ** 2 for y, _ in pairs)
        mae = sum(abs(y - p) for y, p in pairs) / len(pairs)
        lrow.append([esc(NAMES[arm]), str(len(pairs)), num(1 - sse / sst2), num(mae), num(math.exp(mae), 2)])
        m(f"logR{STEM[arm]}", num(1 - sse / sst2))
        m(f"logMae{STEM[arm]}", num(mae))
        m(f"logFactor{STEM[arm]}", num(math.exp(mae), 2))
    write("logspace.tex", tabular("lrrrr", ["Arm", "Rows scored", "Variance explained of $\\ln x_{50}$", "Mean absolute error of $\\ln x_{50}$", "Typical factor $e^{\\mathrm{MAE}}$"], lrow))

    # importance
    imp = [["random forest, mean decrease in impurity"] + [num(nat["random-forest"]["values"][k]) for k in A.FEATURES],
           ["gradient boosting, gain"] + [num(nat["xgboost"]["values"][k]) for k in A.FEATURES]]
    for arm, name in (("kuznetsov-transfer", "Kuznetsov, transferred rock factor"), ("published-neural-net", "published network"),
                      ("published-regression", "published regression"), ("random-forest", "random forest"), ("xgboost", "gradient boosting")):
        share_ = b["diagnostics"]["resampling_importance"][arm]["share"]
        imp.append([name + ", held-out resampling share"] + [num(share_.get(k)) for k in A.FEATURES])
    write("importance.tex", tabular("p{4.6cm}rrrrrrr", ["Importance"] + ["$S/B$", "$H/B$", "$B/D$", "$T/B$", "$P_f$", "$X_B$", "$E$"], imp))

    # rock factor routes
    rr_ = []
    for s in sites:
        mm = meta[s]
        rec = mm["rock_factor_recovered"]
        k_site = L["kuznetsov"]["per_site"][s].get("rmse_m")
        k_tr = L["kuznetsov-transfer"]["per_site"][s].get("rmse_m")
        rr_.append([esc(s), num(mm["E_GPa"][0], 2), num(rec, 2) if rec else "n/a", num(mm["rock_factor_transfer"], 2),
                    num(k_site) if k_site is not None else "--", num(k_tr) if k_tr is not None else "--"])
    write("rockfactor.tex", tabular("lrrrrr", ["Held-out site", "$E$ (GPa)", "Recovered $A$", "Line over all sites", "RMSE, site factor (m)", "RMSE, transferred factor (m)"], rr_))

    # field set (extrapolation control)
    gf = A.load("real-granite-ne/case.json")
    frows = []
    for arm in ["kuznetsov-transfer", "published-regression", "published-neural-net", "svr-rbf", "random-forest", "xgboost", "stacking", "null"]:
        sc = gf["scores"].get(arm) or {}
        if not sc:
            continue
        preds = [gf["predictions"][arm][k["blast_id"]]["x50_m"] for k in gf["blasts"]
                 if arm in gf["predictions"] and not gf["predictions"][arm][k["blast_id"]]["abstained"]]
        frows.append([esc(NAMES[arm]), str(sc.get("n_scored")), (num(sum(preds) / len(preds), 3) if preds else "--"),
                      num(sc.get("rmse_m")), num(sc.get("bias_m"), 3, True)])
    meas = [k["x50_measured_m"] for k in gf["blasts"]]
    m("fieldMeanMeasured", num(sum(meas) / len(meas), 3))
    m("fieldE", num(gf["blasts"][0]["features"]["E_GPa"], 1))
    m("fieldNPred", str(gf["controls"]["extrapolation_control"]["n_predictions"]))
    m("fieldUnstamped", str(gf["controls"]["extrapolation_control"]["n_unstamped"]))
    write("field.tex", tabular("lrrrr", ["Arm", "Blasts answered", "Mean prediction (m)", "RMSE (m)", "Bias (m)"], frows))

    # geometry checks
    grow = []
    for entry in idx["cases"]:
        if entry["real_or_synthetic"] != "real" or not entry["site"]:
            continue
        c = A.load(entry["artifact_path"])
        for site, g in c["geometry_report"].items():
            for ch in g.get("checks", []):
                grow.append([esc(site), esc(ch["quantity"].replace("_m", "").replace("_", " ")),
                             f"{ch['stated'][0]:g} to {ch['stated'][1]:g}", f"{ch['reconstructed'][0]:g} to {ch['reconstructed'][1]:g}",
                             "yes" if ch["ok"] else "NO"])
    m("nGeomChecks", str(len(grow)))
    m("nGeomChecksOk", str(sum(1 for r in grow if r[-1] == "yes")))
    write("geometry_checks.tex", tabular("llrrc", ["Site", "Quantity", "Stated (m)", "Reconstructed (m)", "Holds"], grow))

    # ---------------------------------------------------------------- contracts
    def describe(prop: dict, defs: dict) -> tuple[str, str]:
        ref = None
        if "$ref" in prop:
            ref = prop["$ref"].split("/")[-1]
            prop = {**defs.get(ref, {}), **{k: x for k, x in prop.items() if k != "$ref"}}
        if "const" in prop:
            return "constant", f"\\texttt{{{brk(esc(str(prop['const'])))}}}"
        kind = prop.get("type")
        if isinstance(kind, list):
            kind = " or ".join(kind)
        kind = kind or (ref and f"\\texttt{{{brk(esc(ref)).replace("Or",'\\allowbreak{}Or')}}}") or "any"
        parts = []
        if "enum" in prop:
            parts.append("one of " + ", ".join(esc(str(x)) for x in prop["enum"]))
        if "pattern" in prop:
            parts.append("pattern")
        if "minimum" in prop and "maximum" in prop:
            parts.append(f"{prop['minimum']} to {prop['maximum']}")
        elif "minimum" in prop:
            parts.append(f"at least {prop['minimum']}")
        elif "maximum" in prop:
            parts.append(f"at most {prop['maximum']}")
        if "minItems" in prop:
            parts.append(f"at least {prop['minItems']} items")
        if prop.get("type") == "array" and isinstance(prop.get("items"), dict) and "$ref" in prop["items"]:
            parts.append("items " + esc(prop["items"]["$ref"].split("/")[-1]))
        return str(kind), "; ".join(parts) if parts else "--"

    contract_stats: dict[str, int] = {}
    for cid in ("blast-record", "case-index", "case-manifest", "case-artifact", "models-file", "benchmark", "readiness"):
        sch = A.schema(cid)
        defs = sch.get("$defs", {})
        required = set(sch.get("required", []))
        crow2 = []
        for name, prop in sch["properties"].items():
            kind, cons = describe(prop, defs)
            text = sentence((prop.get("description") or defs.get(prop.get("$ref", "").split("/")[-1], {}).get("description") or "").strip()) or "--"
            line = [f"\\texttt{{{esc(name)}}}", kind, cons, "yes" if name in required else "no", esc(text.replace(" -> ", " to "))]
            crow2.append(line)
        contract_stats[cid] = len(crow2)
        body = tabular(">{\\raggedright\\arraybackslash}p{2.7cm}>{\\raggedright\\arraybackslash}p{2.5cm}>{\\raggedright\\arraybackslash}p{2.4cm}c>{\\raggedright\\arraybackslash}p{4.4cm}",
                       ["Field", "Type", "Constraint", "Req.", "Meaning"], crow2)
        body = "\n".join(l + " % voice-ok: schema field names and descriptions" if l.endswith("\\\\") and re.search(r"verdict|record|campaign", l, re.I) else l
                         for l in body.split("\n"))
        write(f"contract_{cid}.tex", body)
        m("nFields" + "".join(w.capitalize() for w in cid.split("-")), str(len(crow2)))
    api = json.loads((A.ROOT / "docs/contracts/api.openapi.json").read_text(encoding="utf-8"))
    arow2 = []
    for path, item in api["paths"].items():
        get = item.get("get", {})
        codes = ", ".join(sorted(get.get("responses", {}).keys()))
        arow2.append([f"\\texttt{{{esc(path)}}}", esc(get.get("summary", get.get("operationId", "")).strip()), codes])
    m("nApiRoutes", str(len(api["paths"])))
    write("contract_api.tex", tabular("p{4.6cm}p{6.0cm}p{2.4cm}", ["Route (GET)", "Serves", "Responses"], arow2))

    # ---------------------------------------------------------------- engine 0.5.0: interval arms, proposed methods, extensions
    ext = b["extensions"]
    pe, re_, tw = ext["pooled_rock_factor"], ext["site_centred_residual"], ext["twin_excluded"]
    pm = v["proposed_methods"]
    ks = pe["k_shot"]
    KN = {0: "Zero", 1: "One", 2: "Two", 3: "Three", 5: "Five"}

    def g_(arm: str, which: str = "geometry") -> dict:
        return L[arm]["supports"][which]

    # Gaussian process: the kernel chosen in each fold
    kernels = [fs_.get("selected_kernel") for fs_ in L["gaussian-process"]["fit_summaries"].values()]
    kname = {"rbf": "RadialBasis", "matern-3-2": "MaternThreeHalves", "matern-5-2": "MaternFiveHalves",
             "rational-quadratic": "RationalQuadratic", "dot-product": "DotProduct"}
    for key, stem in kname.items():
        m(f"gpKernel{stem}", str(sum(1 for k in kernels if k == key)))
    m("gpFolds", str(len(kernels)))
    for arm, stem in (("gaussian-process", "gp"), ("quantile-boosting", "qb"), ("pooled-rock-factor", "pool"), ("site-centred-residual", "res")):
        dist = g_(arm)["distribution"]
        m(f"{stem}Cov", num(dist["coverage_90"]))
        m(f"{stem}Width", num(dist["mean_log_width_90"], 2))
        m(f"{stem}WidthFactor", num(math.exp(dist["mean_log_width_90"]), 1))
        m(f"{stem}MaeLog", num(dist["mae_log"]))
        m(f"{stem}ScoreGeom", num(g_(arm)["score"]["r2_identity"]))
        m(f"{stem}ScoreAll", num(g_(arm, "all")["score"]["r2_identity"]))
        lo_, hi_ = g_(arm)["interval_95"]
        m(f"{stem}GeomLo", num(lo_, 2))
        m(f"{stem}GeomHi", num(hi_, 2))
        if dist.get("crps_ln") is not None:
            m(f"{stem}Crps", num(dist["crps_ln"]))
        rc = R[arm]["distribution_repeats"]["coverage_90"]
        dc = D[arm]["distribution_repeats"]["coverage_90"]
        m(f"{stem}RandCov", num(rc["median"]))
        m(f"{stem}RandCovLo", num(rc["p05"], 2))
        m(f"{stem}RandCovHi", num(rc["p95"], 2))
        m(f"{stem}DedupCov", num(dc["median"]))
    # the pooled rock factor's criterion
    pc = pm["pooled-rock-factor"]["clauses"]
    m("poolVerdict", pm["pooled-rock-factor"]["verdict"])
    m("poolDigest", pm["pooled-rock-factor"]["criterion_digest"][:12])
    m("resDigest", pm["site-centred-residual"]["criterion_digest"][:12])
    m("poolKZeroValue", num(pc["k0_score"]["value"]))
    m("poolKZeroFloor", num(pc["k0_score"]["floor"]))
    m("poolCovValue", num(pc["coverage_90"]["value"]))
    m("poolCovFloor", num(pc["coverage_90"]["floor"], 2))
    m("poolKThreeMae", num(pc["k3_gain"]["k3_median_site_mae_log"]))
    m("poolTransferMae", num(pc["k3_gain"]["transfer_k0_median_site_mae_log"]))
    m("poolGain", num(pc["k3_gain"]["value"]))
    m("poolGainFloor", num(pc["k3_gain"]["floor"], 2))
    m("poolTransferScore", num(g_("kuznetsov-transfer")["score"]["r2_identity"]))
    rs = pm["site-centred-residual"]["supports"]["geometry"]
    ra = pm["site-centred-residual"]["supports"]["all"]
    m("resBest", num(rs["best_family_score"]))
    m("resBestArm", NAMES[rs["best_family_arm"]])
    m("resDiff", num(rs["difference"]))
    m("resDiffLo", num(rs["interval_95"][0], 2))
    m("resDiffHi", num(rs["interval_95"][1], 2))
    m("resDiffAll", num(ra["difference"]))
    m("resNCompared", str(re_["comparison"]["geometry"]["n_blasts_compared"]))
    sel = re_["full_corpus_fit"]["selected"]
    m("resInnerBest", num(min(row["inner_mse"] for row in re_["search"]), 4))
    m("resInnerNone", num(re_["full_corpus_fit"]["inner_mse_without_correction"], 4))
    m("resNSettings", str(len(re_["search"])))
    fit_ = pe["full_corpus_fit"]
    m("poolTauMean", num(fit_["posterior_mean_tau"], 2))
    m("poolSigmaMean", num(fit_["posterior_mean_sigma"], 2))
    m("poolGridCells", str(fit_["n_grid_cells_kept"]))
    m("poolNSites", str(fit_["n_sites"]))
    for row in ks["by_k"]:
        k = row["k"]
        m(f"kshotPool{KN[k]}", num(row["pooled"]["r2_identity"]))
        m(f"kshotComp{KN[k]}", num(row["comparator"]["r2_identity"]))
        m(f"kshotCov{KN[k]}", num(row["pooled"]["coverage_90"]))
        m(f"kshotN{KN[k]}", str(int(row["pooled"]["n_scored"])))
        m(f"kshotSitePool{KN[k]}", num(ks["median_site_mae_log"][str(k)]["pooled"]))
        m(f"kshotSiteComp{KN[k]}", num(ks["median_site_mae_log"][str(k)]["comparator"]))
    m("poolGainBlasts", num(round(pc["k3_gain"]["transfer_k0_median_site_mae_log"], 3) - round(ks["median_site_mae_log"]["3"]["comparator"], 3)))
    m("kshotDraws", str(ks["n_draws"]))
    m("kshotSeed", str(ks["seed"]))
    m("poolPriorTau", num(ks["s_tau"], 2))
    m("poolPriorSigma", num(ks["s_sigma"], 2))
    m("engineVersionShort", ".".join(str(int(x)) for x in b["engine_version"].split(".")))
    sw_ = pe["prior_sensitivity"]
    m("sweepCovLo", num(min(r_["coverage_90"] for r_ in sw_)))
    m("sweepCovHi", num(max(r_["coverage_90"] for r_ in sw_)))
    ppc = pe["posterior_predictive_check"]
    m("ppcInside", str(sum(1 for p_ in ppc if p_["inside"])))
    m("ppcN", str(len(ppc)))
    tw_t, tw_p = tw["arms"]["pooled-rock-factor"]["supports"]["geometry"], tw["arms"]["pooled-rock-factor"]["plain_supports"]["geometry"]
    m("twinPoolPlain", num(tw_p["score"]["r2_identity"]))
    m("twinPoolOut", num(tw_t["score"]["r2_identity"]))
    m("twinTransferPlain", num(tw["arms"]["kuznetsov-transfer"]["plain_supports"]["geometry"]["score"]["r2_identity"]))
    m("twinTransferOut", num(tw["arms"]["kuznetsov-transfer"]["supports"]["geometry"]["score"]["r2_identity"]))
    m("constantMargin", num(v["margin_over_null"]))
    m("nLearnedPositive", str(v["n_learned_arms_positive"]))
    m("nPositiveVariance", str(len(v["arms_with_positive_variance_explained_across_sites"])))
    m("docSchema", b["schema"])
    m("benchDigest", b["digest"][:16])

    # table: the four arms that return an interval, on the three protocols
    irow = []
    for arm in ("gaussian-process", "quantile-boosting", "pooled-rock-factor", "site-centred-residual"):
        dist = g_(arm)["distribution"]
        rc, dc = R[arm]["distribution_repeats"]["coverage_90"], D[arm]["distribution_repeats"]["coverage_90"]
        irow.append([esc(NAMES[arm]), num(dist["coverage_90"]), num(dist["mean_log_width_90"], 2),
                     num(dist["crps_ln"]) if dist.get("crps_ln") is not None else "--",
                     f"{num(rc['median'])} ({num(rc['p05'], 2)} to {num(rc['p95'], 2)})", num(dc["median"])])
    write("interval_arms.tex", tabular("lrrrrr", ["Arm", "Held out by site: coverage", "Mean log width", "CRPS (ln)",
                                                   "Random 80/20: coverage, median (5th to 95th)", "Deduplicated: coverage"], irow))

    # table: the k-shot curve
    krow = []
    for row in ks["by_k"]:
        k = row["k"]
        pp, cc = row["pooled"], row["comparator"]
        band = (lambda x: f"{num(x['r2_identity'])} ({num(x['r2_identity_p05'], 2)} to {num(x['r2_identity_p95'], 2)})") if k else (lambda x: num(x["r2_identity"]))
        krow.append([str(k), str(int(pp["n_scored"])), band(pp), band(cc), num(pp["coverage_90"]),
                     num(ks["median_site_mae_log"][str(k)]["pooled"]), num(ks["median_site_mae_log"][str(k)]["comparator"])])
    write("kshot.tex", tabular("rrllrrr", ["Revealed blasts $k$", "Scored", "Pooled rock factor: score", "Rock factor back-solved from the $k$ blasts: score",
                                            "Pooled coverage", "Pooled median site error", "Back-solved median site error"], krow))

    # table: the declared criteria and what was measured
    crow3 = [["Pooled rock factor, no blast revealed", f"score at least {num(pc['k0_score']['floor'])}", num(pc["k0_score"]["value"]),
              "met" if pc["k0_score"]["passes"] else "not met"],
             ["Pooled rock factor, 90\\% coverage", f"at least {num(pc['coverage_90']['floor'], 2)}", num(pc["coverage_90"]["value"]),
              "met" if pc["coverage_90"]["passes"] else "not met"],
             ["Pooled rock factor, three blasts revealed", f"median site error lower by {num(pc['k3_gain']['floor'], 2)}", num(pc["k3_gain"]["value"]),
              "met" if pc["k3_gain"]["passes"] else "not met"]]
    for lab, sup_ in (("Residual learner, every blast", ra), ("Residual learner, blasts with geometry", rs)):
        crow3.append([lab, f"not refuted if the score is 0.05 above {NAMES[sup_['best_family_arm']]} or the interval of the difference excludes zero",
                      f"{num(sup_['difference'])} ({num(sup_['interval_95'][0], 2)} to {num(sup_['interval_95'][1], 2)})",
                      "refuted" if sup_["refuted"] else "not refuted"])
    write("criteria.tex", tabular("p{4.0cm}p{5.0cm}p{2.8cm}l", ["Clause", "Requirement", "Measured", "Outcome"], crow3))

    # ---------------------------------------------------------------- published models on sieved blasts
    sieved = b["published_sieved"]
    arms = sieved["arms"]
    site_names = {"Barap": "Barap", "Vandle": "Vandle", "Langasen": "L{\\aa}ng{\\aa}sen", "ElAljibe2018": "El Aljibe 2018",
                  "ElAljibe2022": "El Aljibe 2022"}
    labels = {"par-12": "fan model, par-12", "par-13": "fan model, par-13", "par-14": "fan model, par-14", None: "xP-frag"}
    srows = []
    for a in arms:
        cells = [labels[a["variant"]]]
        for x in a["sites"]:
            mark = "$^{\\dagger}$" if x["in_fit"] else ""
            cells.append(num(x["mae_log"]) + mark if x["predicted"] else "abstains")
        srows.append(cells)
    srows.append(["null: corpus mean size"] + [num(x["mae_log"]) for x in sieved["null"]["sites"]])
    write("sieved.tex", tabular("lrrrrr", ["Model"] + [site_names[s["site"]] for s in sieved["sites"]], srows))
    stems = {"par-12": "FanTwelve", "par-13": "FanThirteen", "par-14": "FanFourteen", None: "XpFrag"}
    site_stems = {"Vandle": "Vandle", "ElAljibe2018": "Early", "ElAljibe2022": "Late"}
    for a in arms:
        for x in a["sites"]:
            if x["predicted"] and x["site"] in site_stems:
                m(f"sieved{stems[a['variant']]}{site_stems[x['site']]}", num(x["mae_log"]))
                m(f"sieved{stems[a['variant']]}{site_stems[x['site']]}Signed", num(x["mean_log_error"], signed=True))
    for x in sieved["null"]["sites"]:
        if x["site"] in site_stems:
            m(f"sievedNull{site_stems[x['site']]}", num(x["mae_log"]))
    m("sievedNullSize", num(sieved["null"]["x50_m"], 4))
    m("sievedBlasts", str(sum(s["n"] for s in sieved["sites"])))
    m("sievedSites", str(len(sieved["sites"])))
    m("sievedCorpusAnswered", str(max(a["corpus"]["predicted"] for a in arms)))

    # ---------------------------------------------------------------- every arm on the external quarries
    ext = b["external_methods"]
    cases = {c["diameter"]: c for c in ext["cases"]}
    arm_names = {**NAMES, "shrunk-anchor": "shrunk anchor, site rock factor",
                 "shrunk-anchor-transfer": "shrunk anchor, transferred rock factor",
                 "scale-free-anchor": "scale-free anchor", "shrunk-anchor-imputed": "shrunk anchor, imputed diameter"}
    quarry_heads = [site_names[s["site"]] for s in ext["sites"]]
    erows = [["null: corpus mean size"] + [num(x["mae_log"]) for x in ext["null"]["sites"]]]
    for a in cases["printed"]["arms"]:
        cells = [arm_names[a["arm"]]]
        for x in a["sites"]:
            if not x["predicted"]:
                cells.append("abstains")
            else:
                cells.append(num(x["mae_log"]) + ("$^{*}$" if x["predicted"] < x["n"] else ""))
        erows.append(cells)
    write("external.tex", tabular("lrrrrr", ["Predictor"] + quarry_heads, erows))

    anchor = {d: next(x for x in c["calibration"] if x["arm"] == "shrunk-anchor-imputed") for d, c in cases.items()}
    crows = []
    for given, hidden in zip(anchor["printed"]["by_k"], anchor["withheld"]["by_k"]):
        mean, other = given["mean"], hidden["mean"]
        revealed = mean["mae_log_revealed_mean"]
        crows.append([str(given["k"]), num(mean["mae_log"]), num(mean["coverage_90"]), num(mean["width_90_ln"]),
                      num(other["mae_log"]), num(other["coverage_90"]), "--" if revealed is None else num(revealed)])
    write("external_calibration.tex", tabular(
        "rrrrrrr", ["$k$", "Error", "Inside", "Width", "Error, withheld", "Inside, withheld", "Revealed mean"], crows))

    printed = next(a for a in cases["printed"]["arms"] if a["arm"] == "shrunk-anchor-imputed")
    withheld = next(a for a in cases["withheld"]["arms"] if a["arm"] == "shrunk-anchor-imputed")
    for stem, block in (("Printed", printed), ("Withheld", withheld)):
        coarse = [x for x in block["sites"] if x["mean_log_error"] > 0]
        fine = [x for x in block["sites"] if x["mean_log_error"] <= 0]
        factors = [math.exp(x["mean_log_error"]) for x in coarse]
        m(f"external{stem}Coarse", str(len(coarse)))
        m(f"external{stem}FactorLow", f"{min(factors):.1f}")
        m(f"external{stem}FactorHigh", f"{max(factors):.1f}")
        m(f"external{stem}FineFactor", f"{math.exp(-fine[0]['mean_log_error']):.2f}")
        for x in block["sites"]:
            key = {"Barap": "Barap", "Vandle": "Vandle", "Langasen": "Langasen", "ElAljibe2018": "Early",
                   "ElAljibe2022": "Late"}[x["site"]]
            m(f"external{stem}{key}", num(x["mae_log"]))
        m(f"external{stem}CoverageLow", num(min(x["coverage_90"] for x in coarse), 2))
        m(f"external{stem}CoverageHigh", num(max(x["coverage_90"] for x in coarse), 2))
    closer = [x for x, n in zip(printed["sites"], ext["null"]["sites"]) if n["mae_log"] < x["mae_log"]]
    m("externalNullCloser", str(len(closer)))
    by_k = anchor["printed"]["by_k"]
    late = [s["site"] for s in ext["sites"]].index("ElAljibe2022")
    for word, step in zip(("Zero", "One", "Two", "Three"), by_k):
        m(f"externalError{word}", num(step["mean"]["mae_log"]))
        m(f"externalInside{word}", num(step["mean"]["coverage_90"]))
        m(f"externalLateInside{word}", num(step["sites"][late]["coverage_90"], 2))
        if step["mean"]["mae_log_revealed_mean"] is not None:
            m(f"externalRevealed{word}", num(step["mean"]["mae_log_revealed_mean"]))
    spread = {"predicted": [], "measured": []}
    for x in printed["sites"]:
        for name, key in (("predicted", "x50_predicted_m"), ("measured", "x50_measured_m")):
            spread[name].append(statistics.stdev(math.log(row[key]) for row in x["blasts"]))
    for name, stem in (("predicted", "Predicted"), ("measured", "Measured")):
        m(f"external{stem}SdLow", num(min(spread[name])))
        m(f"external{stem}SdHigh", num(max(spread[name])))
    m("externalImputedMm", num(b["extensions"]["shrunk_anchor_imputed"]["full_corpus_fit"]["imputed_diameter_mm"], 1))
    m("externalBlasts", str(sum(s["n"] for s in ext["sites"])))
    m("externalSites", str(len(ext["sites"])))
    m("externalArms", str(len(cases["printed"]["arms"])))

    # ---------------------------------------------------------------- the mine hypotheses, the percent under one size and the whole size curve, each with its declared test
    mines, shares, curve = b["mine_hypotheses"], b["share_passing"], b["size_curve"]
    drawn = mine_tables.tables(mines) | mine_tables.share_tables(shares) | mine_tables.curve_tables(curve)
    for name, (columns, header, rows) in drawn.items():
        write(f"{name}.tex", tabular(columns, header, rows))
    for name, value in (mine_tables.macros(mines) | mine_tables.share_macros(shares) | mine_tables.curve_macros(curve)).items():
        m(name[0].lower() + name[1:], value)

    # ---------------------------------------------------------------- numbers.tex
    lines = ["% Generated by scripts/make_tables.py from data/derived; do not edit by hand."]
    for name in sorted(macros):
        lines.append(f"\\newcommand{{\\{name}}}{{{macros[name]}}}")
    write("numbers.tex", "\n".join(lines))
    print(f"wrote {len(list(A.GENERATED.glob('*.tex')))} files, {len(macros)} macros")


if __name__ == "__main__":
    main()
