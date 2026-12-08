/**
 * Topic 6, the three methods this product proposes: the partially pooled rock factor, the site-centred residual learner and the shrunk Kuznetsov anchor, as three
 * parts of the topic's one `method` section (ADR-0017 section 2.1: exactly one per topic).
 */

import { TopicSection } from './Part';
import PooledRockFactor from './PooledRockFactor';
import ShrunkAnchor from './ShrunkAnchor';
import SiteCentredResidual from './SiteCentredResidual';
import type { TopicData } from './shared';

export default function Pooling(props: TopicData) {
  return (
    <TopicSection
      title={{ en: 'The partially pooled rock factor, the site-centred residual learner and the shrunk Kuznetsov anchor', es: 'El factor de roca parcialmente agrupado, el aprendiz de residuos centrado por sitio y el ancla de Kuznetsov contraída' }}
      keys={['m-pooled', 'm-residual', 'm-shrunk']}
    >
      <PooledRockFactor {...props} embedded />
      <SiteCentredResidual {...props} embedded />
      <ShrunkAnchor {...props} embedded last />
    </TopicSection>
  );
}
