#!/usr/bin/env python3
"""Write the report's vector figures from the committed artifacts.

    python manuscripts/technical-report/scripts/make_figures.py

Reads ``data/derived/**`` and writes one PDF per figure to ``manuscripts/technical-report/figures/``. Every figure is
readable in grayscale (marker shape and line style carry the distinction, never colour alone), has labelled axes with
units, and is byte-stable: the PDF carries no creation date, so a re-run on unchanged artifacts changes no file.
"""

from __future__ import annotations

import math
import os

os.environ.setdefault("SOURCE_DATE_EPOCH", "0")

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
from matplotlib.patches import FancyArrowPatch, FancyBboxPatch  # noqa: E402

import _artifacts as A  # noqa: E402
from _artifacts import NAMES, ORDER  # noqa: E402

plt.rcParams.update({
    "font.family": "serif", "font.size": 8, "axes.labelsize": 8, "axes.titlesize": 8.5, "legend.fontsize": 7,
    "xtick.labelsize": 7, "ytick.labelsize": 7, "pdf.fonttype": 42, "axes.spines.top": False, "axes.spines.right": False,
    "axes.grid": True, "grid.color": "0.88", "grid.linewidth": 0.5, "figure.dpi": 150,
})
INK, MID, LIGHT = "0.08", "0.45", "0.75"
SHORT = {
    "null": "null", "kuznetsov": "Kuznetsov, site factor", "kuznetsov-transfer": "Kuznetsov, transferred factor",
    "kuznetsov-capped": "Kuznetsov, capped", "published-regression": "published regression",
    "refitted-regression": "refitted regression", "published-neural-net": "published network",
    "svr-rbf": "SVR radial", "svr-poly": "SVR polynomial", "random-forest": "random forest",
    "xgboost": "gradient boosting", "stacking": "stacking ensemble", "gaussian-process": "Gaussian process",
    "quantile-boosting": "quantile boosting", "pooled-rock-factor": "pooled rock factor",
    "site-centred-residual": "site-centred residual",
}
ARMS = [a for a in ORDER if a in SHORT]


def save(fig, name: str) -> None:
    A.FIGURES.mkdir(parents=True, exist_ok=True)
    fig.savefig(A.FIGURES / f"{name}.pdf", metadata={"Creator": "", "Producer": "", "CreationDate": None, "ModDate": None},
                bbox_inches="tight")
    plt.close(fig)


def pipeline(b: dict) -> None:
    idx = A.index()
    fig, ax = plt.subplots(figsize=(6.6, 3.5))
    ax.set_xlim(0, 100)
    ax.set_ylim(0, 56)
    ax.axis("off")
    ax.grid(False)

    def box(x, y, w, h, text, fc="0.93", lw=0.8, bold=False, fs=6.6):
        ax.add_patch(FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0.25,rounding_size=1.2", fc=fc, ec=INK, lw=lw))
        ax.text(x + w / 2, y + h / 2, text, ha="center", va="center", fontsize=fs, weight="bold" if bold else "normal")

    def arrow(x1, y1, x2, y2, style="-"):
        ax.add_patch(FancyArrowPatch((x1, y1), (x2, y2), arrowstyle="-|>", mutation_scale=7, lw=0.8, color=INK, linestyle=style))

    ax.text(1, 54, "Offline lane (developer workstation)", fontsize=7.5, weight="bold")
    stages = ["ingest", "preprocess", "dataset", "features", "train", "infer", "evaluate", "export", "validate"]
    for i, s in enumerate(stages):
        box(1 + i * 10.9, 41, 9.4, 7, s, fs=5.4)
        if i:
            arrow(1 + i * 10.9 - 1.5, 44.5, 1 + i * 10.9 - 0.1, 44.5)
    engine_version = ".".join(str(int(part)) for part in b["engine_version"].split("."))
    box(1, 27, 22, 8, f"blastfrag {engine_version}\n(engine, PyPI)", fc="0.85", bold=True)
    box(27, 27, 22, 8, "benchmark stage\n3 protocols, intervals", fc="0.85")
    box(53, 27, 22, 8, f"portable models\n{len(idx['models'])} scopes", fc="0.85")
    box(79, 27, 20, 8, "release gate\ndigests, controls", fc="0.85")
    arrow(12, 35.4, 12, 40.4)
    arrow(38, 35.4, 38, 40.4)
    box(1, 20.6, 98, 4.6, "Committed artifacts (data/derived): case artifacts, manifests, index, models files, benchmark, readiness", fc="1.0", fs=6.2)
    arrow(12, 26.6, 12, 25.6)
    arrow(38, 26.6, 38, 25.6)
    arrow(64, 26.6, 64, 25.6)
    box(1, 12, 30, 5.6, "static site (GitHub Pages)", fc="0.93")
    box(35, 12, 30, 5.6, "browser: closed forms (TS)", fc="0.93")
    box(69, 12, 30, 5.6, "browser: model walker", fc="0.93")
    arrow(16, 20.2, 16, 18.2)
    arrow(50, 20.2, 50, 18.2)
    arrow(84, 20.2, 84, 18.2)
    ax.text(1, 6.5, "Live lanes recompute on a design the reader changes; parity tests hold them to the baked numbers.",
            fontsize=6.8)
    ax.text(1, 2.5, "Replay lane: the site reads the committed documents and computes nothing from raw data.", fontsize=6.8)
    save(fig, "fig-pipeline")


def between_site(b: dict) -> None:
    rows = b["corpus_rows"]
    share, _, _, means = A.between_site_share(rows)
    order = sorted(means, key=means.get)
    fig, ax = plt.subplots(figsize=(6.2, 3.0))
    markers = ["o", "s", "^", "D", "v", "P", "X", "<", ">", "*"]
    for i, s in enumerate(order):
        ys = [r["x50_m"] for r in rows if r["site"] == s]
        jitter = [(-0.2 + 0.4 * k / max(1, len(ys) - 1)) for k in range(len(ys))]
        ax.scatter([i + j for j in jitter], ys, s=11, marker=markers[i], facecolor="0.7", edgecolor=INK, lw=0.5, zorder=3)
        ax.hlines(math.exp(means[s]), i - 0.38, i + 0.38, color=INK, lw=1.4, zorder=4)
        e = next(r["features"][6] for r in rows if r["site"] == s)
        ax.text(i, 0.0118, f"E = {e:g}", ha="center", va="bottom", fontsize=6)
    ax.set_yscale("log")
    ax.set_ylim(0.01, 1.4)
    ax.set_xticks(range(len(order)))
    ax.set_xticklabels([f"{s}\n(n = {b['site_counts'][s]})" for s in order], fontsize=6, rotation=30, ha="right")
    ax.set_ylabel("measured $x_{50}$ (m, log scale)")
    ax.set_title(f"{100 * share:.1f} percent of the variance of ln $x_{{50}}$ lies between the ten sites")
    save(fig, "fig-between-site")


def protocol_gap(b: dict) -> None:
    R = b["protocols"]["random-8020"]["arms"]
    L = b["protocols"]["leave-one-site-out"]["arms"]
    arms = [a for a in ARMS if a not in ("null",)]
    fig, ax = plt.subplots(figsize=(6.2, 3.6))
    for i, a in enumerate(arms):
        r = R[a]["repeats"]
        g = L[a]["supports"]["all"]
        ax.plot([r["p05"], r["p95"]], [i + 0.12, i + 0.12], color=MID, lw=2.2, solid_capstyle="butt", zorder=2)
        ax.plot(r["median"], i + 0.12, "o", color=INK, ms=4.5, zorder=3)
        lo, hi = g["interval_95"]
        ax.plot([max(lo, -4.2), min(hi, 1.0)], [i - 0.12, i - 0.12], color=LIGHT, lw=2.2, solid_capstyle="butt", zorder=2)
        ax.plot(g["score"]["r2_identity"], i - 0.12, "s", mfc="white", mec=INK, ms=4.5, zorder=3)
    nullv = L["null"]["supports"]["all"]["score"]["r2_identity"]
    ax.axvline(0, color=INK, lw=0.7)
    ax.axvline(nullv, color=INK, lw=0.7, ls="--")
    ax.text(nullv, len(arms) - 0.35, " null", fontsize=6.5, ha="left")
    ax.set_yticks(range(len(arms)))
    ax.set_yticklabels([SHORT[a] for a in arms])
    ax.invert_yaxis()
    ax.set_xlim(-4.3, 1.05)
    ax.set_xlabel("variance explained about the identity line (axis cut at $-4.3$; longer intervals run off the left edge)")
    ax.plot([], [], "o", color=INK, ms=4.5, label="random 80/20: median and 5th to 95th percentile")
    ax.plot([], [], "s", mfc="white", mec=INK, ms=4.5, label="held out by site: pooled score and site-resampled 95% interval")
    ax.legend(loc="lower center", bbox_to_anchor=(0.5, 1.0), frameon=False)
    save(fig, "fig-protocol-gap")


def intervals(b: dict) -> None:
    L = b["protocols"]["leave-one-site-out"]["arms"]
    arms = [a for a in ARMS]
    fig, axes = plt.subplots(1, 2, figsize=(6.4, 5.0), sharey=True)
    sv = b["verdict"]["supports"]
    for ax, key, title in ((axes[0], "all", f"every blast ({sv['all']['n_blasts']})"), (axes[1], "geometry", f"blasts with geometry ({sv['geometry']['n_blasts']})")):
        for i, a in enumerate(arms):
            g = L[a]["supports"][key]
            lo, hi = g["interval_95"]
            ax.plot([max(lo, -5), min(hi, 1.0)], [i, i], color=MID, lw=2.0, solid_capstyle="butt")
            ax.plot(g["score"]["r2_identity"], i, "o", color=INK, ms=4)
        ax.axvline(0, color=INK, lw=0.7)
        ax.set_xlim(-5.2, 1.05)
        ax.set_title(title)
        ax.set_xlabel("held-out variance explained")
    axes[0].set_yticks(range(len(arms)))
    axes[0].set_yticklabels([SHORT[a] for a in arms])
    axes[0].invert_yaxis()
    save(fig, "fig-intervals")


def parity(b: dict) -> None:
    L = b["protocols"]["leave-one-site-out"]["arms"]
    truth = {r["blast_id"]: r for r in b["corpus_rows"]}
    shown = ["kuznetsov-transfer", "published-regression", "stacking", "null"]
    fig, axes = plt.subplots(1, len(shown), figsize=(6.6, 2.5), sharex=True, sharey=True)
    emin, emax = 9.0, 60.0
    for ax, a in zip(axes, shown):
        pred = L[a]["predictions"]
        for k, x in pred.items():
            if x is None:
                continue
            e = truth[k]["features"][6]
            shade = 0.1 + 0.8 * (math.log(e) - math.log(emin)) / (math.log(emax) - math.log(emin))
            ax.scatter(truth[k]["x50_m"], x, s=9, color=str(1 - shade * 0.9), edgecolor=INK, lw=0.4, zorder=3)
        ax.plot([0.01, 1.2], [0.01, 1.2], color=INK, lw=0.8)
        ax.set_xscale("log")
        ax.set_yscale("log")
        ax.set_xlim(0.015, 1.3)
        ax.set_ylim(0.015, 1.3)
        ax.set_title(SHORT[a], fontsize=7)
        ax.set_xlabel("measured $x_{50}$ (m)")
    axes[0].set_ylabel("held-out prediction (m)")
    save(fig, "fig-parity")


def per_site(b: dict) -> None:
    L = b["protocols"]["leave-one-site-out"]["arms"]
    sites = b["sites"]
    arms = [a for a in ARMS if a != "null"]
    data = [[L[a]["per_site"][s].get("rmse_m") for s in sites] for a in arms]
    fig, ax = plt.subplots(figsize=(6.4, 3.4))
    import numpy as np
    arr = np.array([[math.nan if v is None else v for v in row] for row in data])
    ax.grid(False)
    im = ax.imshow(np.clip(arr, 0, 0.6), cmap="Greys", aspect="auto", vmin=0, vmax=0.6)
    for i in range(arr.shape[0]):
        for j in range(arr.shape[1]):
            v = arr[i, j]
            txt = "--" if math.isnan(v) else f"{v:.2f}"
            ax.text(j, i, txt, ha="center", va="center", fontsize=5.8, color="white" if (not math.isnan(v) and min(v, 0.6) > 0.33) else INK)
    ax.set_xticks(range(len(sites)))
    ax.set_xticklabels(sites, rotation=35, ha="right", fontsize=6.5)
    ax.set_yticks(range(len(arms)))
    ax.set_yticklabels([SHORT[a] for a in arms])
    for sp in ax.spines.values():
        sp.set_visible(False)
    cb = fig.colorbar(im, ax=ax, fraction=0.03, pad=0.02)
    cb.set_label("RMSE on the held-out site (m, shade capped at 0.6)")
    save(fig, "fig-per-site")


def distributions() -> None:
    c = A.load("real-murgul/case.json")
    d = c["distributions"]
    rep = c["representative_blast_id"]
    fig, ax = plt.subplots(figsize=(5.4, 3.0))
    styles = {"kuz-ram": ("-", INK, "Rosin-Rammler (Kuz-Ram)"), "swebrec": ("--", INK, "Swebrec"), "crush-zone": (":", INK, "crush-zone composition")}
    for key, (ls, col, label) in styles.items():
        ax.plot([s * 1000 for s in d[key]["sizes_m"]], [p * 100 if max(d[key]["passing"]) <= 1.0001 else p for p in d[key]["passing"]],
                ls=ls, color=col, lw=1.3, label=label)
    x50 = d["kuz-ram"]["x50_m"] * 1000
    ax.axvline(x50, color=MID, lw=0.7)
    ax.axhline(50, color=MID, lw=0.7)
    ax.text(x50 * 1.05, 6, f"$x_{{50}}$ = {x50:.0f} mm", fontsize=6.5)
    ax.set_xscale("log")
    ax.set_xlim(1, 3000)
    ax.set_ylim(0, 100)
    ax.set_xlabel("size (mm, log scale)")
    ax.set_ylabel("cumulative mass passing (percent)")
    ax.set_title(f"Three curves through one mean size, blast {rep} at Murgul")
    ax.legend(loc="upper left", frameon=False)
    save(fig, "fig-distributions")


def rock_factor(b: dict) -> None:
    meta = b["site_meta"]
    tf = b["diagnostics"]["transfer_fit"]
    fig, ax = plt.subplots(figsize=(4.8, 3.2))
    es = [meta[s]["E_GPa"][0] for s in b["sites"] if meta[s]["rock_factor_recovered"]]
    grid = [8 + i * 0.5 for i in range(0, 110)]
    ax.plot(grid, [math.exp(tf["intercept"] + tf["slope"] * math.log(e)) for e in grid], color=INK, lw=1.2,
            label=r"fitted line $\ln A = a + b\,\ln E$")
    for s in b["sites"]:
        rf = meta[s]["rock_factor_recovered"]
        if not rf:
            continue
        e = meta[s]["E_GPa"][0]
        ax.plot(e, rf, "o", mfc="0.7", mec=INK, ms=5)
        ax.annotate(s, (e, rf), textcoords="offset points", xytext=(4, -9 if s in ("Reocin-UG", "Ozmert") else 3), fontsize=6)
    ax.set_xscale("log")
    ax.set_yscale("log")
    ax.set_xlabel("Young's modulus $E$ (GPa, log scale)")
    ax.set_ylabel("rock factor $A$ (dimensionless)")
    ax.set_xticks([10, 20, 30, 50])
    ax.set_xticklabels(["10", "20", "30", "50"])
    ax.set_yticks([4, 6, 8, 12])
    ax.set_yticklabels(["4", "6", "8", "12"])
    ax.legend(frameon=False, loc="upper left")
    save(fig, "fig-rock-factor")


def network(b: dict) -> None:
    sw = b["network_seed_sweep"]
    ws = b["network_width_sweep"]
    fig, axes = plt.subplots(1, 2, figsize=(6.4, 2.8), gridspec_kw={"wspace": 0.38})
    ax = axes[0]
    ax.hist(sw["r2_identity"], bins=10, color="0.7", edgecolor=INK, lw=0.5)
    ax.axvline(sw["published"], color=INK, lw=1.2, ls="--")
    ax.text(sw["published"], ax.get_ylim()[1] * 0.92, " printed", fontsize=6.5, ha="right", bbox={"fc": "white", "ec": "none", "pad": 0.5})
    ax.set_xlabel("variance explained on the 12-blast hold-out")
    ax.set_ylabel(f"seeds (of {sw['n_seeds']})")
    ax.set_title("Reproduced network across seeds")
    ax.set_xlim(0.1, 1.0)
    ax = axes[1]
    widths = [row["hidden"]["1"] for row in ws["leave_one_site_out"] if not row.get("published")]
    scores = [row["supports"]["all"]["r2_identity"] for row in ws["leave_one_site_out"] if not row.get("published")]
    ax.plot(widths, scores, "o-", color=INK, ms=3.5, lw=0.9)
    pub = next(row for row in ws["leave_one_site_out"] if row.get("published"))
    ax.plot([9], [pub["supports"]["all"]["r2_identity"]], "s", mfc="white", mec=INK, ms=6, label="printed widths 9 and 7")
    nullv = b["protocols"]["leave-one-site-out"]["arms"]["null"]["supports"]["all"]["score"]["r2_identity"]
    ax.axhline(nullv, color=MID, ls="--", lw=0.9, label="null")
    ax.set_xlabel("hidden units, same in both groups")
    ax.set_ylabel("held-out variance explained")
    ax.set_title("Hidden width held out by site")
    ax.legend(frameon=False, loc="lower left")
    save(fig, "fig-network")


def published_draws(b: dict) -> None:
    R = b["protocols"]["random-8020"]["arms"]
    L = b["protocols"]["leave-one-site-out"]["arms"]
    pub = b["verdict"]["published_random_split_figures"]
    fig, axes = plt.subplots(1, 2, figsize=(6.4, 2.7), sharey=True)
    for ax, arm, title in ((axes[0], "stacking", "stacking ensemble"), (axes[1], "svr-poly", "SVR, polynomial kernel")):
        ax.hist(R[arm]["draws"], bins=14, color="0.75", edgecolor=INK, lw=0.5)
        ax.axvline(pub[arm]["published"], color=INK, lw=1.3, ls="--", label="printed, one split")
        ax.axvline(L[arm]["supports"]["all"]["score"]["r2_identity"] if arm == "stacking" else -0.0, color=INK, lw=1.3, ls=":",
                   label="held out by site" if arm == "stacking" else None)
        ax.set_title(title)
        ax.set_xlabel("variance explained, 100 random 80/20 draws")
        if arm == "svr-poly":
            ax.text(0.03, 0.62, f"held out by site: {L[arm]['supports']['all']['score']['r2_identity']:.2f}\n(off the axis)",
                    transform=ax.transAxes, ha="left", fontsize=6.5)
    axes[0].set_ylabel("draws")
    axes[0].legend(frameon=False, loc="upper left")
    save(fig, "fig-published-draws")


def importance(b: dict) -> None:
    d = b["diagnostics"]
    feats = A.FEATURES
    labels = ["$S/B$", "$H/B$", "$B/D$", "$T/B$", "$P_f$", "$X_B$", "$E$"]
    series = [("random forest, impurity", d["native_importance"]["random-forest"]["values"], "0.25"),
              ("gradient boosting, gain", d["native_importance"]["xgboost"]["values"], "0.55"),
              ("gradient boosting, held-out resampling", d["resampling_importance"]["xgboost"]["share"], "0.85")]
    fig, ax = plt.subplots(figsize=(5.8, 2.8))
    w = 0.26
    for i, (name, vals, col) in enumerate(series):
        ax.bar([j + (i - 1) * w for j in range(len(feats))], [vals.get(f, 0) for f in feats], w, color=col, edgecolor=INK, lw=0.5, label=name)
    ax.set_xticks(range(len(feats)))
    ax.set_xticklabels(labels)
    ax.set_ylabel("share of importance")
    ax.legend(frameon=False)
    save(fig, "fig-importance")


def router(b: dict) -> None:
    rows = b["corpus_rows"]
    scores = sorted([(A.router_score(r["features"]), r["site"]) for r in rows])
    fig, ax = plt.subplots(figsize=(5.6, 2.6))
    for i, (s, _) in enumerate(scores):
        high = s > A.ROUTER_THRESHOLD
        ax.plot(i, s, "o" if high else "s", mfc="0.3" if high else "white", mec=INK, ms=3.2)
    ax.axhline(A.ROUTER_THRESHOLD, color=INK, ls="--", lw=0.9)
    ax.text(2, A.ROUTER_THRESHOLD + 1.2, f"threshold {A.ROUTER_THRESHOLD}", fontsize=6.5)
    ax.set_xlabel("corpus blasts sorted by discriminant value")
    ax.set_ylabel("discriminant $L$")
    ax.plot([], [], "o", mfc="0.3", mec=INK, label="group 1, high modulus")
    ax.plot([], [], "s", mfc="white", mec=INK, label="group 2, low modulus")
    ax.legend(frameon=False, loc="upper left")
    save(fig, "fig-router")


def cases(b: dict) -> None:
    idx = A.index()
    names, ans, ref = [], [], []
    for e in idx["cases"]:
        c = A.load(e["artifact_path"])
        cells = [x for arm in c["predictions"].values() for x in arm.values()]
        names.append(e["case_id"])
        ans.append(sum(1 for x in cells if not x["abstained"]))
        ref.append(sum(1 for x in cells if x["abstained"]))
    fig, ax = plt.subplots(figsize=(5.8, 3.2))
    y = range(len(names))
    ax.barh(y, ans, color="0.75", edgecolor=INK, lw=0.5, label="answered")
    ax.barh(y, ref, left=ans, color="0.2", edgecolor=INK, lw=0.5, label="refused with a reason")
    ax.set_yticks(list(y))
    ax.set_yticklabels(names, fontsize=6.5)
    ax.invert_yaxis()
    ax.set_xlabel("prediction cells (arms times blasts)")
    ax.legend(frameon=False, loc="lower right")
    save(fig, "fig-cases")


def field(b: dict) -> None:
    gf = A.load("real-granite-ne/case.json")
    arms = ["kuznetsov-transfer", "published-regression", "published-neural-net", "svr-rbf", "random-forest", "xgboost", "stacking"]
    fig, ax = plt.subplots(figsize=(5.4, 2.8))
    meas = [k["x50_measured_m"] for k in gf["blasts"]]
    ax.axvspan(min(meas), max(meas), color="0.85")
    ax.text(sum(meas) / len(meas), -0.62, "measured range", ha="center", fontsize=6.5)
    for i, a in enumerate(arms):
        vals = [gf["predictions"][a][k["blast_id"]]["x50_m"] for k in gf["blasts"] if not gf["predictions"][a][k["blast_id"]]["abstained"]]
        ax.plot(vals, [i] * len(vals), "o", mfc="0.6", mec=INK, ms=4)
    ax.set_yticks(range(len(arms)))
    ax.set_yticklabels([SHORT[a] for a in arms])
    ax.invert_yaxis()
    ax.set_xlabel("predicted $x_{50}$ for the five granite blasts (m)")
    save(fig, "fig-field")


def geometry(b: dict) -> None:
    idx = A.index()
    rows = []
    for e in idx["cases"]:
        if e["real_or_synthetic"] != "real" or not e["site"]:
            continue
        c = A.load(e["artifact_path"])
        for site, g in c["geometry_report"].items():
            for ch in g.get("checks", []):
                rows.append((site, ch["quantity"], ch["stated"], ch["reconstructed"]))
    fig, ax = plt.subplots(figsize=(5.8, 3.6))
    for i, (site, q, st, rc) in enumerate(rows):
        ax.plot(st, [i + 0.15, i + 0.15], color=LIGHT, lw=4, solid_capstyle="butt")
        ax.plot(rc, [i - 0.15, i - 0.15], color=INK, lw=2.2, solid_capstyle="butt")
    ax.set_yticks(range(len(rows)))
    ax.set_yticklabels([f"{s}, {q.replace('_m', '').replace('_', ' ')}" for s, q, _, _ in rows], fontsize=6)
    ax.invert_yaxis()
    ax.set_xscale("log")
    ax.set_xlabel("dimension (m, log scale): stated range (light) and reconstructed range (dark)")
    ax.set_xticks([2, 3, 5, 10, 15])
    ax.set_xticklabels(["2", "3", "5", "10", "15"])
    save(fig, "fig-geometry")


def interval_arms(b: dict) -> None:
    arms = ["gaussian-process", "quantile-boosting", "pooled-rock-factor", "site-centred-residual"]
    P = b["protocols"]
    fig, axes = plt.subplots(1, 2, figsize=(6.4, 2.9))
    marks = {"gaussian-process": "s", "quantile-boosting": "^", "pooled-rock-factor": "o", "site-centred-residual": "D"}
    for arm in arms:
        g = P["leave-one-site-out"]["arms"][arm]["supports"]["geometry"]["distribution"]
        axes[0].plot(g["mean_log_width_90"], g["coverage_90"], marks[arm], color=INK, ms=5, label=SHORT[arm])
    axes[0].axhline(0.9, color=INK, lw=0.7, ls=":")
    axes[0].set_xlabel("mean log width of the 90% interval")
    axes[0].set_ylabel("coverage held out by site")
    axes[0].set_title("held out by site, blasts with geometry")
    axes[0].legend(loc="lower right", frameon=False)
    labels = ["held out\nby site", "random\n80/20", "deduplicated"]
    for j, arm in enumerate(arms):
        vals = [P["leave-one-site-out"]["arms"][arm]["supports"]["geometry"]["distribution"]["coverage_90"],
                P["random-8020"]["arms"][arm]["distribution_repeats"]["coverage_90"]["median"],
                P["dedup-random"]["arms"][arm]["distribution_repeats"]["coverage_90"]["median"]]
        axes[1].plot(range(3), vals, marks[arm] + "-", color=MID if j % 2 else INK, ms=4, lw=0.9)
    axes[1].axhline(0.9, color=INK, lw=0.7, ls=":")
    axes[1].set_xticks(range(3))
    axes[1].set_xticklabels(labels)
    axes[1].set_ylabel("coverage of the 90% interval")
    axes[1].set_title("coverage under each protocol")
    save(fig, "fig-interval-arms")


def kshot(b: dict) -> None:
    ks = b["extensions"]["pooled_rock_factor"]["k_shot"]
    fig, axes = plt.subplots(1, 2, figsize=(6.4, 2.9))
    k = [row["k"] for row in ks["by_k"]]
    for key, style, lab in (("pooled", "o-", "pooled rock factor"), ("comparator", "s--", "back-solved from the k blasts")):
        med = [row[key]["r2_identity"] for row in ks["by_k"]]
        axes[0].plot(k, med, style, color=INK if key == "pooled" else MID, ms=4, lw=1.0, label=lab)
        if key == "pooled":
            axes[0].fill_between(k, [row[key]["r2_identity_p05"] for row in ks["by_k"]],
                                 [row[key]["r2_identity_p95"] for row in ks["by_k"]], color=LIGHT, alpha=0.5, lw=0)
    axes[0].set_xlabel("revealed blasts k")
    axes[0].set_ylabel("variance explained (median of draws)")
    axes[0].legend(loc="lower right", frameon=False)
    for key, style, lab in (("pooled", "o-", "pooled rock factor"), ("comparator", "s--", "back-solved")):
        axes[1].plot(k, [ks["median_site_mae_log"][str(x)][key] for x in k], style, color=INK if key == "pooled" else MID,
                     ms=4, lw=1.0, label=lab)
    axes[1].set_xlabel("revealed blasts k")
    axes[1].set_ylabel("median site error of ln x50")
    save(fig, "fig-kshot")


def sieved(b: dict) -> None:
    arms = b["published_sieved"]["arms"]
    null = b["published_sieved"]["null"]["x50_m"]
    markers = {"Vandle": ("^", "Vandle"), "ElAljibe2018": ("o", "El Aljibe 2018"), "ElAljibe2022": ("s", "El Aljibe 2022")}
    fig, axes = plt.subplots(1, 4, figsize=(6.8, 2.2), sharex=True, sharey=True)
    for ax, a in zip(axes, arms):
        for x in a["sites"]:
            pts = [(p["x50_measured_m"], p["x50_predicted_m"]) for p in x["blasts"] if p["x50_predicted_m"] is not None]
            if pts:
                marker, label = markers[x["site"]]
                face = INK if x["in_fit"] else "white"
                ax.scatter(*zip(*pts), marker=marker, s=16, facecolors=face, edgecolors=INK, linewidths=0.8, label=label)
        ax.plot([0.07, 0.6], [0.07, 0.6], color=MID, lw=0.8)
        ax.axhline(null, color=MID, lw=0.8, ls=":")
        ax.set_xscale("log")
        ax.set_yscale("log")
        ax.set_title("xP-frag" if a["variant"] is None else f"fan model, {a['variant']}")
        ax.set_xticks([0.1, 0.2, 0.4], ["0.1", "0.2", "0.4"])
        ax.set_yticks([0.1, 0.2, 0.4], ["0.1", "0.2", "0.4"])
        ax.minorticks_off()
    axes[0].set_ylabel("predicted x50 (m)")
    fig.supxlabel("measured x50 (m)", fontsize=8, y=-0.06)
    handles = {}
    for ax in axes:
        handles.update({lab: h for h, lab in zip(*ax.get_legend_handles_labels())})
    fig.legend(handles.values(), handles.keys(), loc="upper center", ncols=3, frameon=False, bbox_to_anchor=(0.5, 1.09))
    save(fig, "fig-sieved")


def external(b: dict) -> None:
    """The anchor on the external quarries: error and share inside the interval against the measured blasts."""
    ext = b["external_methods"]
    anchor = {c["diameter"]: next(x for x in c["calibration"] if x["arm"] == "shrunk-anchor-imputed")
              for c in ext["cases"]}
    names = {"Barap": "Barap", "Vandle": "Vandle", "Langasen": "L\u00e5ng\u00e5sen", "ElAljibe2018": "El Aljibe 2018",
             "ElAljibe2022": "El Aljibe 2022"}
    steps = anchor["printed"]["by_k"]
    k = [s["k"] for s in steps]
    fig, (left, right) = plt.subplots(1, 2, figsize=(6.4, 2.9))
    left.plot(k, [s["mean"]["mae_log"] for s in steps], "o-", color=INK, ms=4, lw=1.0, label="anchor, diameter printed")
    left.plot(k, [s["mean"]["mae_log"] for s in anchor["withheld"]["by_k"]], "s--", color=MID, ms=4, lw=1.0,
              label="anchor, diameter withheld")
    left.plot(k[1:], [s["mean"]["mae_log_revealed_mean"] for s in steps[1:]], "^:", color=INK, ms=4, lw=1.0,
              label="mean of the measured sizes")
    left.set_ylabel("mean absolute log error, mean of quarries")
    left.legend(frameon=False)
    styles = (("o", "-"), ("s", "--"), ("^", "-."), ("D", ":"), ("v", "-"))
    for position, (site, (marker, line)) in enumerate(zip(ext["sites"], styles)):
        right.plot(k, [s["sites"][position]["coverage_90"] for s in steps], marker=marker, ls=line,
                   color=INK if position % 2 == 0 else MID, ms=4 if position != 3 else 3, lw=1.0, label=names[site["site"]])
    right.axhline(0.9, color=LIGHT, lw=0.8)
    right.set_ylim(0.15, 1.04)  # the legend sits under the lines, which start at 0.50
    right.set_ylabel("share inside the 90 percent interval")
    right.legend(frameon=False, loc="lower right", fontsize=6)
    for ax in (left, right):
        ax.set_xticks(k)
        ax.set_xlabel("measured blasts of the quarry")
    fig.tight_layout()
    save(fig, "fig-external")


def main() -> None:
    b = A.benchmark()
    pipeline(b)
    between_site(b)
    protocol_gap(b)
    intervals(b)
    parity(b)
    per_site(b)
    distributions()
    rock_factor(b)
    network(b)
    published_draws(b)
    importance(b)
    router(b)
    cases(b)
    field(b)
    geometry(b)
    interval_arms(b)
    kshot(b)
    sieved(b)
    external(b)
    print(f"wrote {len(list(A.FIGURES.glob('*.pdf')))} figures")


if __name__ == "__main__":
    main()
