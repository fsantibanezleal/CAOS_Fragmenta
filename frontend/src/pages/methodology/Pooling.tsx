/**
 * Topic 6, the six methods this product proposes: the partially pooled rock factor, the site-centred residual learner, the shrunk Kuznetsov anchor, the scale-free Kuznetsov anchor, the shrunk anchor with an imputed diameter and the censored predictive of the shrunk anchors, as six
 * parts of the topic's one `method` section (ADR-0017 section 2.1: exactly one per topic).
 */

import { TopicSection } from './Part';
import PooledRockFactor from './PooledRockFactor';
import AnchorPredictive from './AnchorPredictive';
import ImputedAnchor from './ImputedAnchor';
import ScaleFreeAnchor from './ScaleFreeAnchor';
import ShrunkAnchor from './ShrunkAnchor';
import SiteCentredResidual from './SiteCentredResidual';
import type { TopicData } from './shared';

export default function Pooling(props: TopicData) {
  return (
    <TopicSection
      title={{ en: 'The partially pooled rock factor, the site-centred residual learner, the shrunk Kuznetsov anchor, the scale-free Kuznetsov anchor, the shrunk anchor with an imputed diameter and the censored predictive of the shrunk anchors', es: 'El factor de roca parcialmente agrupado, el aprendiz de residuos centrado por sitio, el ancla de Kuznetsov contraída, el ancla de Kuznetsov sin escala, el ancla contraída con diámetro imputado y el predictivo censurado de las anclas contraídas' }}
      keys={['m-pooled', 'm-residual', 'm-shrunk', 'm-scalefree', 'm-imputed', 'm-predictive']}
    >
      <PooledRockFactor {...props} embedded />
      <SiteCentredResidual {...props} embedded />
      <ShrunkAnchor {...props} embedded />
      <ScaleFreeAnchor {...props} embedded />
      <ImputedAnchor {...props} embedded />
      <AnchorPredictive {...props} embedded last />
    </TopicSection>
  );
}
