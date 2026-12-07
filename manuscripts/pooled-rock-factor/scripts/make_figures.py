"""Vector figures of the pooled-rock-factor paper, from the benchmark document.

Writes ``figures/fig-*.pdf``. Usage:  python make_figures.py [--doc <engine benchmark document>]
Colours are paired with markers and line styles so every figure reads in grayscale.
"""

from __future__ import annotations

import math
import os

# a fixed timestamp keeps the PDF bytes identical between runs
os.environ.setdefault("SOURCE_DATE_EPOCH", "1796515200")

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import matplotlib.ticker  # noqa: E402
import numpy as np  # noqa: E402

from _source import FIGURES, NAMES, ORDER, load_doc, parse_args, site_context, support  # noqa: E402

plt.rcParams.update({
    "pdf.fonttype": 42, "font.size": 8.5, "axes.titlesize": 9, "axes.labelsize": 8.5, "legend.fontsize": 7.5,
    "axes.spines.top": False, "axes.spines.right": False, "figure.dpi": 150, "savefig.bbox": "tight",
    "axes.grid": True, "grid.alpha": 0.25, "grid.linewidth": 0.5,
})
BLUE, ORANGE, GREY, GREEN, RED = "#1f4e9c", "#d9741a", "#6b6b6b", "#2a7f62", "#b0302a"


def ols(x, y):
    A = np.vstack([np.ones(len(x)), x]).T
    coef = np.linalg.lstsq(A, y, rcond=None)[0]
    return coef


def site_rows(doc, ctx):
    ppc = {p["site"]: p for p in doc["extensions"]["pooled_rock_factor"]["posterior_predictive_check"]}
    rows = []
    for site, meta in sorted(ctx["site_meta"].items(), key=lambda kv: kv[1]["E_GPa"][0]):
        p = ppc.get(site)
        rows.append({"site": site, "E": meta["E_GPa"][0], "n": p["n"] if p else 0, "d": p["observed_mean_d"] if p else None,
                     "rec": meta.get("rock_factor_recovered"), "ppc": p})
    return rows


def fig_sites(ctx, rows):
    by_site: dict[str, list[float]] = {}
    for r in ctx["corpus_rows"]:
        by_site.setdefault(r["site"], []).append(math.log(r["x50_m"]))
    order = [r["site"] for r in rows]
    fig, ax = plt.subplots(figsize=(6.4, 2.9))
    rng = np.random.default_rng(0)
    for i, s in enumerate(order):
        y = np.array(by_site[s])
        ax.scatter(i + rng.uniform(-0.18, 0.18, len(y)), y, s=14, color=BLUE, alpha=0.75, edgecolor="none", zorder=3)
        ax.hlines(y.mean(), i - 0.32, i + 0.32, color=ORANGE, lw=2, zorder=4)
    ax.set_xticks(range(len(order)))
    ax.set_xticklabels([f"{r['site'].replace('-', '-' + chr(10))}\n{r['E']:g} GPa" for r in rows], fontsize=6.8)
    ax.set_ylabel("ln $x_{50}$  ($x_{50}$ in m)")
    ax.set_xlabel("Site, in increasing Young modulus")
    ax.scatter([], [], s=14, color=BLUE, label="blast")
    ax.plot([], [], color=ORANGE, lw=2, label="site mean")
    ax.legend(loc="lower right", frameon=False)
    fig.savefig(FIGURES / "fig-sites.pdf")


def fig_lines(rows):
    use = [r for r in rows if r["d"] is not None]
    x = np.log([r["E"] for r in use])
    d = np.array([r["d"] for r in use])
    rec = np.log([r["rec"] for r in use])
    fig, ax = plt.subplots(figsize=(4.6, 3.3))
    xs = np.linspace(x.min() - 0.1, x.max() + 0.1, 50)
    for y, marker, color, label in ((d, "o", BLUE, "implied by the measured sizes, $\\bar d_j$"),
                                     (rec, "s", ORANGE, "recovered from published predictions, $\\ln A_j$")):
        a, b = ols(x, y)
        ax.scatter(x, y, marker=marker, s=24, color=color, label=label, zorder=3)
        ax.plot(xs, a + b * xs, color=color, lw=1.2, ls="-" if marker == "o" else "--")
    for r, xi, di, ri in zip(use, x, d, rec):
        if r["site"] in ("Dongri-Buzurg", "Mrica", "Soma", "Reocin"):
            ax.annotate(r["site"], (xi, di), textcoords="offset points", xytext=(4, 4), fontsize=6.5, color=BLUE)
    ax.set_xlabel("ln $E$  ($E$ in GPa)")
    ax.set_ylabel("log rock factor of the site")
    ax.legend(loc="lower left", bbox_to_anchor=(0.0, 1.0), frameon=False, fontsize=6.8, ncol=1)
    fig.savefig(FIGURES / "fig-lines.pdf")


def fig_shrinkage(doc, rows):
    fit = doc["extensions"]["pooled_rock_factor"]["full_corpus_fit"]
    tau, sigma = fit["posterior_mean_tau"], fit["posterior_mean_sigma"]
    use = [r for r in rows if r["d"] is not None]
    n = np.array([r["n"] for r in use], float)
    y = np.array([r["d"] for r in use])
    x = np.log([r["E"] for r in use])
    X = np.vstack([np.ones(len(x)), x]).T
    v = tau**2 + sigma**2 / n
    W = np.diag(1 / v)
    beta = np.linalg.solve(X.T @ W @ X, X.T @ W @ y)
    w = tau**2 / v
    theta = w * y + (1 - w) * (X @ beta)
    fig, (a, b) = plt.subplots(1, 2, figsize=(6.6, 3.0), gridspec_kw={"width_ratios": [1.5, 1]})
    xs = np.linspace(x.min() - 0.1, x.max() + 0.1, 50)
    a.plot(xs, beta[0] + beta[1] * xs, color=GREY, lw=1.2, label="line, spreads at their posterior means")
    for xi, yi, ti in zip(x, y, theta):
        a.annotate("", xy=(xi, ti), xytext=(xi, yi), arrowprops=dict(arrowstyle="->", color=GREY, lw=0.8))
    a.scatter(x, y, facecolor="white", edgecolor=BLUE, s=26, zorder=3, label="site mean of the signal, $\\bar d_j$")
    a.scatter(x, theta, color=BLUE, s=20, zorder=4, label="shrunk estimate")
    a.set_xlabel("ln $E$  ($E$ in GPa)")
    a.set_ylabel("log rock factor")
    a.legend(loc="lower left", bbox_to_anchor=(0.0, 1.0), frameon=False, fontsize=6.3, ncol=1)
    fig.subplots_adjust(wspace=0.35)
    ns = np.arange(1, 26)
    b.plot(ns, tau**2 / (tau**2 + sigma**2 / ns), color=BLUE, lw=1.2)
    b.scatter(n, w, color=ORANGE, marker="s", s=22, zorder=3)
    b.set_xlabel("blasts at the site, $n_j$")
    b.set_ylabel("weight on the site's own mean, $w_j$")
    b.set_ylim(0.8, 1.01)
    fig.savefig(FIGURES / "fig-shrinkage.pdf")


def fig_loso(doc):
    arms = [a for a in ORDER if a in doc["protocols"]["leave-one-site-out"]["arms"]]
    fig, ax = plt.subplots(figsize=(6.2, 3.7))
    for i, arm in enumerate(arms[::-1]):
        s = support(doc, arm)
        lo, hi = s["interval_95"]
        score = s["score"]["r2_identity"]
        proposed = arm in ("pooled-rock-factor", "site-centred-residual")
        color = BLUE if arm == "pooled-rock-factor" else ORANGE if arm == "site-centred-residual" else GREY
        ax.hlines(i, max(lo, -3.7), hi, color=color, lw=1.4)
        ax.scatter([score], [i], color=color, marker="D" if proposed else "o", s=28, zorder=3)
    ax.axvline(0, color="black", lw=0.8)
    ax.set_yticks(range(len(arms)))
    ax.set_yticklabels([NAMES[a] for a in arms[::-1]])
    ax.set_xlim(-3.7, 1.0)
    ax.set_xlabel("variance explained about the identity line, whole-site hold-out, 91 blasts (95% site-resampled interval)")
    fig.savefig(FIGURES / "fig-loso.pdf")


def fig_kshot(doc):
    ks = doc["extensions"]["pooled_rock_factor"]["k_shot"]
    fit = doc["extensions"]["pooled_rock_factor"]["full_corpus_fit"]
    tau, sigma = fit["posterior_mean_tau"], fit["posterior_mean_sigma"]
    kk = [r["k"] for r in ks["by_k"]]
    fig, (a, b) = plt.subplots(1, 2, figsize=(6.8, 3.0))
    for key, color, marker, label in (("pooled", BLUE, "o", "pooled rock factor"), ("comparator", GREY, "s", "factor back-solved from the $k$ blasts")):
        med = [r[key]["r2_identity"] for r in ks["by_k"]]
        lo = [r[key]["r2_identity_p05"] for r in ks["by_k"]]
        hi = [r[key]["r2_identity_p95"] for r in ks["by_k"]]
        a.plot(kk, med, color=color, marker=marker, ms=4, label=label)
        a.fill_between(kk, lo, hi, color=color, alpha=0.15, lw=0)
    a.set_xlabel("blasts revealed at the held-out site, $k$")
    a.set_ylabel("variance explained about the identity line")
    a.set_ylim(-1.3, 0.8)
    a.legend(loc="lower right", frameon=False, fontsize=6.5)
    kf = np.linspace(0.0, 5.0, 101)
    t2, s2 = tau**2, sigma**2
    pooled_curve = math.sqrt(2 / math.pi) * np.sqrt(s2 + t2 * s2 / (kf * t2 + s2))
    back = math.sqrt(2 / math.pi) * np.sqrt(s2 * (1 + 1 / np.maximum(kf, 1e-9)))
    b.plot(kf, pooled_curve, color=BLUE, lw=1.2, label="theory, pooled")
    b.plot(kf[kf >= 0.5], back[kf >= 0.5], color=GREY, lw=1.2, ls="--", label="theory, back-solved")
    b.scatter(kk, [r["pooled"]["mae_log"] for r in ks["by_k"]], color=BLUE, marker="o", s=22, zorder=3, label="measured, pooled")
    b.scatter(kk, [r["comparator"]["mae_log"] for r in ks["by_k"]], color=GREY, marker="s", s=22, zorder=3, label="measured, back-solved")
    b.set_xlabel("blasts revealed at the held-out site, $k$")
    b.set_ylabel("mean absolute error of ln $x_{50}$")
    b.set_ylim(0.2, 0.55)
    b.legend(loc="upper right", frameon=False, fontsize=6.5)
    fig.savefig(FIGURES / "fig-kshot.pdf")


def fig_coverage(doc):
    arms = ("pooled-rock-factor", "site-centred-residual", "gaussian-process", "quantile-boosting")
    P = doc["protocols"]
    fig, (a, b) = plt.subplots(1, 2, figsize=(6.8, 2.9), gridspec_kw={"width_ratios": [1.3, 1]})
    x = np.arange(len(arms))
    held = [support(doc, arm)["distribution"]["coverage_90"] for arm in arms]
    rand = [P["random-8020"]["arms"][arm]["detail"]["distribution_repeats"]["coverage_90"]["median"] for arm in arms]
    a.bar(x - 0.18, held, 0.34, color=BLUE, label="whole-site hold-out")
    a.bar(x + 0.18, rand, 0.34, color="white", edgecolor=GREY, hatch="//", label="random 80/20, median")
    a.axhline(0.9, color="black", lw=0.8, ls=":")
    a.set_xticks(x)
    a.set_xticklabels(["pooled", "residual", "Gaussian\nprocess", "quantile\nboosting"])
    a.set_ylim(0.6, 1.0)
    a.set_ylabel("coverage of the 90% interval")
    a.legend(loc="lower left", bbox_to_anchor=(0.0, 1.0), frameon=False, fontsize=6.5, ncol=2)
    sweep = doc["extensions"]["pooled_rock_factor"]["prior_sensitivity"]
    s = [r["s_tau"] for r in sweep]
    b.plot(s, [r["coverage_90"] for r in sweep], color=BLUE, marker="o", ms=4, label="coverage")
    b.axhline(0.9, color="black", lw=0.8, ls=":")
    b.set_xscale("log")
    b.xaxis.set_minor_locator(matplotlib.ticker.NullLocator())
    b.set_xticks(s)
    b.set_xticklabels([f"{v:g}" for v in s])
    b.set_xlabel("prior scale of the between-site spread, $s_\\tau$")
    b.set_ylabel("coverage of the 90% interval")
    b.set_ylim(0.85, 0.95)
    fig.savefig(FIGURES / "fig-coverage.pdf")


def fig_ppc(doc, rows):
    use = [r for r in rows if r["ppc"] is not None]
    fig, ax = plt.subplots(figsize=(5.6, 3.3))
    for i, r in enumerate(use):
        p = r["ppc"]
        lo, hi = p["interval_90"]
        ax.hlines(i, lo, hi, color=GREY, lw=3, alpha=0.6)
        ax.scatter([p["predictive_median"]], [i], marker="|", color="black", s=60, zorder=3)
        ax.scatter([p["observed_mean_d"]], [i], color=BLUE if p["inside"] else RED, marker="o" if p["inside"] else "X", s=34, zorder=4)
        ax.scatter([math.log(r["rec"])], [i], color=ORANGE, marker="s", s=22, zorder=4)
    ax.set_yticks(range(len(use)))
    ax.set_yticklabels([f"{r['site']} ($E$ = {r['E']:g})" for r in use], fontsize=7)
    ax.scatter([], [], color=BLUE, marker="o", s=34, label="observed site mean, $\\bar d_j$ (inside)")
    ax.scatter([], [], color=RED, marker="X", s=34, label="observed site mean (outside)")
    ax.scatter([], [], color=ORANGE, marker="s", s=22, label="factor recovered from published predictions")
    ax.plot([], [], color=GREY, lw=3, alpha=0.6, label="90% predictive interval, site left out")
    ax.legend(loc="lower left", frameon=False, fontsize=6.3, bbox_to_anchor=(0.0, 1.0), ncol=2)
    ax.set_xlabel("log rock factor of the left-out site")
    fig.savefig(FIGURES / "fig-ppc.pdf")


def fig_pd(doc):
    pdp = doc["extensions"]["site_centred_residual"]["partial_dependence"]
    names = {"S_over_B": "$S/B$", "H_over_B": "$H/B$", "B_over_D": "$B/D$", "T_over_B": "$T/B$", "Pf_kg_m3": "$P_f$ (kg m$^{-3}$)", "XB_m": "$X_B$ (m)"}
    fig, axes = plt.subplots(2, 3, figsize=(6.8, 3.6), sharey=True)
    for ax, (key, label) in zip(axes.ravel(), names.items()):
        e = pdp[key]
        ax.plot(e["grid"], e["g"], color=BLUE, lw=1.3)
        ax.axhline(0, color="black", lw=0.6)
        sign = {1: "increasing", -1: "decreasing", 0: "free"}[e["sign"]]
        ax.set_title(f"{label}, {sign}", fontsize=7.5)
        ax.set_xlabel("deviation from the site mean", fontsize=7)
    for ax in axes[:, 0]:
        ax.set_ylabel("correction $g$ (ln $x_{50}$)")
    fig.tight_layout()
    fig.savefig(FIGURES / "fig-pd.pdf")


def fig_persite(doc):
    arms = ("pooled-rock-factor", "kuznetsov-transfer", "site-centred-residual", "kuznetsov-capped")
    colors = {"pooled-rock-factor": BLUE, "kuznetsov-transfer": GREY, "site-centred-residual": ORANGE, "kuznetsov-capped": GREEN}
    hatch = {"pooled-rock-factor": "", "kuznetsov-transfer": "//", "site-centred-residual": "..", "kuznetsov-capped": "xx"}
    sites = [s for s in doc["protocols"]["leave-one-site-out"]["arms"]["pooled-rock-factor"]["detail"]["per_site"] if s != "Miami"]
    sites.sort(key=lambda s: -lso_rmse(doc, "kuznetsov-transfer", s))
    fig, ax = plt.subplots(figsize=(6.6, 3.0))
    x = np.arange(len(sites))
    for j, arm in enumerate(arms):
        ax.bar(x + (j - 1.5) * 0.2, [lso_rmse(doc, arm, s) for s in sites], 0.2, color=colors[arm] if not hatch[arm] else "white",
               edgecolor=colors[arm], hatch=hatch[arm], label=NAMES[arm])
    ax.set_xticks(x)
    ax.set_xticklabels(sites, rotation=30, ha="right", fontsize=7)
    ax.set_ylabel("root mean squared error of $x_{50}$ (m)")
    ax.legend(frameon=False, fontsize=6.5, ncol=2)
    fig.savefig(FIGURES / "fig-persite.pdf")


def lso_rmse(doc, arm, site):
    return doc["protocols"]["leave-one-site-out"]["arms"][arm]["detail"]["per_site"][site]["rmse_m"]


def main() -> None:
    args = parse_args(__doc__)
    doc, label, _ = load_doc(args.doc)
    ctx = site_context()
    FIGURES.mkdir(exist_ok=True)
    rows = site_rows(doc, ctx)
    fig_sites(ctx, rows)
    fig_lines(rows)
    fig_shrinkage(doc, rows)
    fig_loso(doc)
    fig_kshot(doc)
    fig_coverage(doc)
    fig_ppc(doc, rows)
    fig_pd(doc)
    fig_persite(doc)
    print(f"9 figures, source: {label}")


if __name__ == "__main__":
    main()
