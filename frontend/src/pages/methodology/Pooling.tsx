/**
 * Topic 6, the two methods this product proposes: the partially pooled rock factor and the site-centred residual learner, as two
 * parts of the topic's one `method` section (ADR-0017 section 2.1: exactly one per topic).
 */

import { TopicSection } from './Part';
import PooledRockFactor from './PooledRockFactor';
import SiteCentredResidual from './SiteCentredResidual';
import type { TopicData } from './shared';

export default function Pooling(props: TopicData) {
  return (
    <TopicSection
      title={{ en: 'The partially pooled rock factor and the site-centred residual learner', es: 'El factor de roca parcialmente agrupado y el aprendiz de residuos centrado por sitio' }}
      keys={['m-pooled', 'm-residual']}
    >
      <PooledRockFactor {...props} embedded />
      <SiteCentredResidual {...props} embedded last />
    </TopicSection>
  );
}
