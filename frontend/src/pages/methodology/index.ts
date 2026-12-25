/**
 * The six method topics of the Methodology page, one per method family (ADR-0017 section 2.1; the engine's `docs/methods`).
 * A topic holds one `method` section per method of its family: the mean-size topic three parts (the Kuznetsov and Kuz-Ram
 * mean size, the fan size-energy model and xP-frag, the two published models fitted on sieved blasts), the learned topic four (the neural network, the kernels and
 * ensembles, the Gaussian process, the quantile boosting) and the pooling topic six (the pooled rock factor, the site-centred
 * residual, the shrunk anchor, the scale-free anchor, the imputed-diameter anchor, the censored predictive of the anchors). At most six peers (ADR-0071 rule 5).
 */

import type { ComponentType } from 'react';

import Distributions from './Distributions';
import Learned from './Learned';
import MeanSize from './MeanSize';
import Pooling from './Pooling';
import RockFactor from './RockFactor';
import Router from './Router';
import type { TopicData } from './shared';

export type { TopicData } from './shared';

export interface Topic {
  id: string;
  kind: 'classical' | 'learned';
  label: { en: string; es: string };
  /** The key of the reference list of each of the topic's method sections in `data/citations/methodology.ts`, in order. */
  refsKeys: string[];
  Body: ComponentType<TopicData>;
}

export const TOPICS: Topic[] = [
  { id: 'mean-size', kind: 'classical', label: { en: 'Kuz-Ram mean size and the sieve-fitted models', es: 'Tamaño medio Kuz-Ram y modelos ajustados por tamizado' }, refsKeys: ['m-mean-size', 'm-fan-2023', 'm-xpfrag-2017'], Body: MeanSize },
  { id: 'rock-factor', kind: 'classical', label: { en: 'Rock factor', es: 'Factor de roca' }, refsKeys: ['m-rock-factor'], Body: RockFactor },
  { id: 'distributions', kind: 'classical', label: { en: 'Distribution shapes', es: 'Formas de distribución' }, refsKeys: ['m-distributions'], Body: Distributions },
  { id: 'router', kind: 'classical', label: { en: 'Router and regressions', es: 'Enrutador y regresiones' }, refsKeys: ['m-router'], Body: Router },
  { id: 'learned', kind: 'learned', label: { en: 'Learned predictors', es: 'Predictores aprendidos' }, refsKeys: ['m-network', 'm-ensembles', 'm-gp', 'm-quantile'], Body: Learned },
  { id: 'pooling', kind: 'learned', label: { en: 'Proposed here: pooled rock factor, site-centred residual, shrunk anchor, scale-free anchor, imputed-diameter anchor, censored predictive, mine hypotheses, percent under one size and whole size curve', es: 'Propuestos aquí: factor de roca agrupado, residuo centrado por sitio, ancla contraída, ancla sin escala, ancla con diámetro imputado, predictivo censurado, hipótesis de mina, porcentaje bajo un tamaño y curva de tamaños completa' }, refsKeys: ['m-pooled', 'm-residual', 'm-shrunk', 'm-scalefree', 'm-imputed', 'm-predictive', 'm-mines', 'm-share', 'm-curve'], Body: Pooling },
];
