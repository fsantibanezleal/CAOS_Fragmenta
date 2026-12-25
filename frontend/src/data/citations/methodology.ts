/**
 * The Methodology page's references: the citations only this page uses, and the sources each of its topics lists.
 * A source several pages use sits in ../citations.ts. This file belongs to the page's own unit of work.
 */

import type { Citation } from '@fasl-work/caos-app-shell';

export const METHODOLOGY_CITATIONS: Citation[] = [
  {
    id: 'satterthwaite1946',
    label: 'Satterthwaite 1946',
    citation:
      'Satterthwaite, F. E. (1946). An approximate distribution of estimates of variance components. ' +
      'Biometrics Bulletin 2:110-114. The degrees of freedom of a sum of variance estimates, which the ' +
      'censored predictive of the shrunk anchors uses for its Student-t.',
    doi: '10.2307/3002019',
  },
  {
    id: 'dempster1977',
    label: 'Dempster et al. 1977',
    citation:
      'Dempster, A. P., Laird, N. M. and Rubin, D. B. (1977). Maximum likelihood from incomplete data via the EM ' +
      'algorithm. Journal of the Royal Statistical Society, Series B 39:1-22. The expectation maximisation that learns the ' +
      'weights of the mine hypotheses.',
    doi: '10.1111/j.2517-6161.1977.tb01600.x',
  },
  {
    id: 'babaeian2019',
    label: 'Babaeian et al. 2019',
    citation:
      'Babaeian, M., Ataei, M., Sereshki, F., Sotoudeh, F. and Mohammadi, S. (2019). A new framework ' +
      'for evaluation of rock fragmentation in open pit mines. Journal of Rock Mechanics and ' +
      'Geotechnical Engineering 11:325-336. Held. The second blastability rating table, the ' +
      'Protodyakonov lookup, and the site where the two-parameter distribution fitted better.',
    doi: '10.1016/j.jrmge.2018.11.006',
  },
  {
    id: 'ouchterlony2005',
    label: 'Ouchterlony 2005',
    citation:
      'Ouchterlony, F. (2005). The Swebrec function: linking fragmentation by blasting and crushing. ' +
      'Mining Technology 114:29-44. The three-parameter distribution; its form is used as printed in ' +
      'Amoako et al. 2022.',
    doi: '10.1179/037178405X44539',
  },
  {
    id: 'cybenko1989',
    label: 'Cybenko 1989',
    citation:
      'Cybenko, G. (1989). Approximation by superpositions of a sigmoidal function. Mathematics of ' +
      'Control, Signals and Systems 2:303-314. The universal-approximation result the 2012 network ' +
      'cites for its single hidden layer.',
    doi: '10.1007/BF02551274',
  },
  {
    id: 'marquardt1963',
    label: 'Marquardt 1963',
    citation:
      'Marquardt, D. W. (1963). An algorithm for least-squares estimation of nonlinear parameters. ' +
      'Journal of the Society for Industrial and Applied Mathematics 11:431-441. The damped ' +
      'Gauss-Newton step that trains the published network.',
    doi: '10.1137/0111030',
  },
  {
    id: 'wolpert1992',
    label: 'Wolpert 1992',
    citation:
      'Wolpert, D. H. (1992). Stacked generalization. Neural Networks 5:241-259. Stacking, which trains ' +
      'the combiner on out-of-sample predictions of the base learners; the 2025 construction trains it ' +
      'on in-sample ones.',
    doi: '10.1016/S0893-6080(05)80023-1',
  },
  {
    id: 'koenker1978',
    label: 'Koenker and Bassett 1978',
    citation:
      'Koenker, R. and Bassett, G. (1978). Regression quantiles. Econometrica 46:33-50. The pinball (quantile) loss that ' +
      'quantile gradient boosting minimises.',
    doi: '10.2307/1913643',
  },
];

/** Topic key to the ids its reference list shows, in that order (the keys are `refsKey` of pages/methodology/index.ts). */
export const METHODOLOGY_REFS: Record<string, string[]> = {
  'm-mean-size': ['kuznetsov1973', 'hudaverdi2010', 'amoako2022', 'kulatilake2012'],
  'm-fan-2023': ['sanchidrian2023'],
  'm-xpfrag-2017': ['sanchidrian2017'],
  'm-rock-factor': ['hudaverdi2010', 'babaeian2019', 'kulatilake2012', 'sui2025', 'huan2025'],
  'm-distributions': ['amoako2022', 'ouchterlony2005', 'babaeian2019', 'hudaverdi2010'],
  'm-router': ['hudaverdi2010', 'kulatilake2012'],
  'm-network': ['kulatilake2012', 'cybenko1989', 'marquardt1963'],
  'm-ensembles': ['sui2025', 'amoako2022', 'smola2004', 'breiman2001', 'chen2016', 'wolpert1992'],
  'm-gp': ['gao2018', 'gneiting2007', 'sui2025'],
  'm-quantile': ['koenker1978', 'friedman2001', 'gneiting2007'],
  'm-pooled': ['hudaverdi2010', 'kuznetsov1973', 'gelman2006', 'gneiting2007'],
  'm-residual': ['friedman2001', 'hudaverdi2010', 'gelman2006'],
  'm-shrunk': ['kuznetsov1973', 'hudaverdi2010', 'gelman2006'],
  'm-scalefree': ['kuznetsov1973', 'hudaverdi2010', 'gelman2006'],
  'm-imputed': ['kuznetsov1973', 'hudaverdi2010', 'gelman2006'],
  'm-predictive': ['gneiting2007', 'satterthwaite1946'],
  'm-mines': ['kuznetsov1973', 'dempster1977', 'gneiting2007'],
  'm-share': ['amoako2022', 'kuznetsov1973', 'gneiting2007'],
  'm-curve': ['amoako2022', 'kuznetsov1973', 'gneiting2007', 'ouchterlony2017', 'sanchidrian2022'],
};
