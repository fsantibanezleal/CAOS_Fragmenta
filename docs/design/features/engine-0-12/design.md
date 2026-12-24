# Design: the product on blastfrag 0.12.0

- **Pins.** `requirements-precompute.txt` and `notebooks/requirements.txt` move to `blastfrag==0.12.0`; the engine stamp of every artifact is 0.12.000. The engine's default arms do not change, so no corpus number moves.
- **What is baked.** A reader's mine is in no artifact, so its answer is computed in the browser ([`next-blast`](../next-blast/requirements.md)). `stages/mine_hypotheses.py` writes what that port reads and what holds it to the engine: the prior learned from 1,058 blasts of 139 sites (no row of them), the figures and outcomes of the declared test, the facts of the sites with a case, and eight fixtures with the engine's answers. The product computes no score of the method.
- **The outcomes are data.** The four questions of the test carry the outcome with sites resampled and with papers resampled. A page reads them; none is written in a text.
- **The method is not an arm of the benchmark.** It asks for the measured blasts of the same mine, and the three protocols of the benchmark hand an arm none, so no protocol row or score is added.
- **Contract.** benchmark 2.8.0 (minor): `mine_hypotheses` is optional at the top level; every 2.7.0 field keeps its place. The fixture tree keeps the prior whole and two fixtures.
