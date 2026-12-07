/**
 * Topic 5, learned predictors: the published neural network, the kernels and ensembles, the Gaussian process and the quantile
 * gradient boosting, one `method` section each (ADR-0017 section 2.1), under one tab.
 */

import Ensembles from './Ensembles';
import GaussianProcess from './GaussianProcess';
import Network from './Network';
import QuantileBoosting from './QuantileBoosting';
import type { TopicData } from './shared';

export default function Learned(props: TopicData) {
  return (
    <>
      <Network {...props} />
      <Ensembles {...props} />
      <GaussianProcess {...props} />
      <QuantileBoosting {...props} />
    </>
  );
}
