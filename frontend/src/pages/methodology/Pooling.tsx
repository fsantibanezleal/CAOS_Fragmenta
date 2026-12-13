/**
 * Topic 6, the four methods this product proposes: the partially pooled rock factor, the site-centred residual learner, the shrunk Kuznetsov anchor and the scale-free Kuznetsov anchor, as four
 * parts of the topic's one `method` section (ADR-0017 section 2.1: exactly one per topic).
 */

import { TopicSection } from './Part';
import PooledRockFactor from './PooledRockFactor';
import ScaleFreeAnchor from './ScaleFreeAnchor';
import ShrunkAnchor from './ShrunkAnchor';
import SiteCentredResidual from './SiteCentredResidual';
import type { TopicData } from './shared';

export default function Pooling(props: TopicData) {
  return (
    <TopicSection
      title={{ en: 'The partially pooled rock factor, the site-centred residual learner, the shrunk Kuznetsov anchor and the scale-free Kuznetsov anchor', es: 'El factor de roca parcialmente agrupado, el aprendiz de residuos centrado por sitio, el ancla de Kuznetsov contraída y el ancla de Kuznetsov sin escala' }}
      keys={['m-pooled', 'm-residual', 'm-shrunk', 'm-scalefree']}
    >
      <PooledRockFactor {...props} embedded />
      <SiteCentredResidual {...props} embedded />
      <ShrunkAnchor {...props} embedded />
      <ScaleFreeAnchor {...props} embedded last />
    </TopicSection>
  );
}
