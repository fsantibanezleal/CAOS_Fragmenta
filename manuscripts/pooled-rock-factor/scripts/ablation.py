"""Ablations of the two proposed methods, computed with the engine's own pieces.

The pooled rock factor is scored with its quadrature grid collapsed to the mode of the posterior of
(tau, sigma), and without the line in ln E; the residual learner without centring and without monotone
constraints. Every variant runs under the engine's leave-one-site-out protocol and scoring (variance explained
about the identity line, 91 blasts with resolvable geometry, 2,000 site resamples, seed 0), so the full
variants reproduce the benchmark document and the script checks that they do. Nothing is tuned: each variant
is the engine's method with one component removed. Output: ``generated/ablation.json``.

Run with BLAS pinned to one thread:
    python ablation.py   (the installed blastfrag==0.5.0; --engine <checkout> only to run a source tree instead)
"""

from __future__ import annotations

import dataclasses
import json
import math
import os
import sys
import time

for var in ("OPENBLAS_NUM_THREADS", "OMP_NUM_THREADS", "MKL_NUM_THREADS"):
    os.environ.setdefault(var, "1")

from _source import GENERATED, det, load_doc, parse_args, run  # noqa: E402


def main() -> None:
    args = parse_args(__doc__)
    if args.engine is not None:
        sys.path.insert(0, str(args.engine))
    import blastfrag as bf
    if bf.__version__ != "0.05.000":
        sys.exit(f"the ablation needs the engine blastfrag 0.5.0 (version string 0.05.000); found {bf.__version__}")
    from blastfrag import pooling, residual
    from blastfrag.geometry import has_absolute_geometry
    from blastfrag.metrics import bootstrap_difference_interval, bootstrap_interval, distribution_score
    from blastfrag.splits import leave_one_site_out

    doc, label, _path = load_doc(args.doc)
    blasts = bf.load_training_corpus()

    class Mode(pooling.PooledRockFactor):
        """The grid collapsed to the cell of largest posterior mass: plug-in spreads, no mixture."""

        name = "pooled-rock-factor-mode"

        def fit(self, rows):
            sites = pooling.site_data(rows)
            full = pooling.fit_posterior(sites, s_tau=self.s_tau, s_sigma=self.s_sigma, grid_n=self.grid_n)
            i = int(full.weights.argmax())
            self.posterior = pooling.fit_posterior(
                sites, s_tau=self.s_tau, s_sigma=self.s_sigma,
                tau_grid=[float(full.tau[i])], sigma_grid=[float(full.sigma[i])],
            )
            self._index = {s.name: j for j, s in enumerate(sites)}
            self.thin_sites = [s.name for s in sites if s.n < 2]
            self._cache, self._anchors = {}, {}
            return self

    class NoLine(pooling.PooledRockFactor):
        """No line in ln E: every site's modulus is mapped to 1 GPa, so ln E = 0 and the slope drops out."""

        name = "pooled-rock-factor-no-line"

        @staticmethod
        def _flat(b):
            return dataclasses.replace(b, E_GPa=1.0)

        def fit(self, rows):
            return super().fit([self._flat(b) for b in rows])

        def predict_one(self, blast):
            return super().predict_one(self._flat(blast))

    kept: dict = {}

    def loso(factory):
        tested, preds = [], []
        for split in leave_one_site_out(blasts):
            arm = factory().fit(split.train)
            tested.extend(split.test)
            preds.extend(arm.predict(split.test))
        by_id = {p.blast_id: p for p in preds}
        rows = [b for b in tested if has_absolute_geometry(b)]
        ps = [by_id[b.blast_id] for b in rows]
        d = distribution_score(rows, ps)
        _pt, lo, hi = bootstrap_interval(rows, ps, unit="site", n_boot=2000, seed=0)
        kept[id(factory)] = (rows, ps)
        return {"r2_identity": d["r2_identity"], "interval_95": [lo, hi], "coverage_90": d["coverage_90"],
                "crps_ln": d["crps_ln"], "mae_log": d["mae_log"], "n_scored": d["n_scored"]}

    def k3(cls):
        original = pooling.PooledRockFactor
        pooling.PooledRockFactor = cls
        try:
            curve = pooling.k_shot_curve(blasts, ks=(3,), n_draws=100, seed=0)
        finally:
            pooling.PooledRockFactor = original
        row = curve["by_k"][0]
        return {"k3_median_site_mae_log": curve["median_site_mae_log"]["3"]["pooled"],
                "k3_r2_identity": row["pooled"]["r2_identity"], "k3_coverage_90": row["pooled"]["coverage_90"]}

    def show(key, row):
        print(key, {k: (round(v, 4) if isinstance(v, float) else v) for k, v in row.items() if k != "interval_95"},
              flush=True)

    out: dict = {"engine_version": bf.__version__, "benchmark_source": label, "variants": {}}
    handles: dict = {}
    for key, cls in (("pooled-full", pooling.PooledRockFactor), ("pooled-mode", Mode), ("pooled-no-line", NoLine)):
        t0 = time.process_time()
        row = loso(cls)
        handles[key] = kept[id(cls)]
        row.update(k3(cls))
        row["process_seconds"] = time.process_time() - t0
        out["variants"][key] = row
        show(key, row)

    # residual variants: the centring rule and the monotone signs are module-level, so each is swapped for the
    # duration of one run and restored afterwards
    cls = residual.SiteCentredResidual
    saved_centre, saved_signs = cls.__dict__["centre"], residual.MONOTONE_SIGNS

    def raw_centre(blast, site_mean):
        return [float(v) for v in residual._z(blast)]

    plan = [("residual-full", None, None), ("residual-no-centring", raw_centre, None),
            ("residual-no-monotone", None, (0, 0, 0, 0, 0, 0))]
    try:
        for key, centre, signs in plan:
            cls.centre = staticmethod(centre) if centre else saved_centre
            residual.MONOTONE_SIGNS = signs if signs else saved_signs
            t0 = time.process_time()
            row = loso(cls)
            handles[key] = kept[id(cls)]
            row["process_seconds"] = time.process_time() - t0
            out["variants"][key] = row
            show(key, row)
    finally:
        cls.centre = saved_centre
        residual.MONOTONE_SIGNS = saved_signs

    # the difference to the full method of the same family, with a site-resampled 95 percent interval
    pairs = {"pooled-mode": "pooled-full", "pooled-no-line": "pooled-full", "residual-no-centring": "residual-full",
             "residual-no-monotone": "residual-full", "residual-full": "pooled-full"}
    for key, ref in pairs.items():
        rows, ps = handles[key]
        _rows, ref_ps = handles[ref]
        point, lo, hi = bootstrap_difference_interval(rows, ps, ref_ps, n_boot=2000, seed=0)
        out["variants"][key]["difference_to"] = {"reference": ref, "point": point, "interval_95": [lo, hi]}
    arms = doc["protocols"]["leave-one-site-out"]["arms"]
    reference = {
        "pooled-full": det(arms["pooled-rock-factor"])["supports"]["geometry"]["score"]["r2_identity"],
        "residual-full": det(arms["site-centred-residual"])["supports"]["geometry"]["score"]["r2_identity"],
    }
    out["reference_check"] = {
        k: {"document": v, "recomputed": out["variants"][k]["r2_identity"],
            "agree": math.isclose(v, out["variants"][k]["r2_identity"], abs_tol=1e-9)}
        for k, v in reference.items()
    }
    GENERATED.mkdir(exist_ok=True)
    (GENERATED / "ablation.json").write_text(json.dumps(out, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(out["reference_check"]))


if __name__ == "__main__":
    run(main)
