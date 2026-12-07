/**
 * Topic 5, learned predictors: the published neural network, the kernels and ensembles, the Gaussian process and the quantile
 * gradient boosting, as four parts of the topic's one `method` section (ADR-0017 section 2.1: exactly one per topic).
 */

import Ensembles from './Ensembles';
import GaussianProcess from './GaussianProcess';
import Network from './Network';
import { TopicSection } from './Part';
import QuantileBoosting from './QuantileBoosting';
import type { TopicData } from './shared';

export default function Learned(props: TopicData) {
  return (
    <TopicSection title={{ en: 'Learned predictors', es: 'Predictores aprendidos' }} keys={['m-network', 'm-ensembles', 'm-gp', 'm-quantile']}>
      <Network {...props} embedded />
      <Ensembles {...props} embedded />
      <GaussianProcess {...props} embedded />
      <QuantileBoosting {...props} embedded last />
    </TopicSection>
  );
}
