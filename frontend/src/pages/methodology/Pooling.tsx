/**
 * Topic 6, the two methods this product proposes: the partially pooled rock factor and the site-centred residual learner, one `method`
 * section each (ADR-0017 section 2.1), under one tab.
 */

import PooledRockFactor from './PooledRockFactor';
import SiteCentredResidual from './SiteCentredResidual';
import type { TopicData } from './shared';

export default function Pooling(props: TopicData) {
  return (
    <>
      <PooledRockFactor {...props} />
      <SiteCentredResidual {...props} />
    </>
  );
}
