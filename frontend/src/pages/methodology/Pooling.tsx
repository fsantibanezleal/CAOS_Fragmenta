/**
 * Topic 6, the nine methods this product proposes: the partially pooled rock factor, the site-centred residual learner, the shrunk Kuznetsov anchor, the scale-free Kuznetsov anchor, the shrunk anchor with an imputed diameter, the censored predictive of the shrunk anchors, the mine hypotheses, the percent under one size and the whole size curve, as nine
 * parts of the topic's one `method` section (ADR-0017 section 2.1: exactly one per topic).
 */

import { TopicSection } from './Part';
import PooledRockFactor from './PooledRockFactor';
import AnchorPredictive from './AnchorPredictive';
import ImputedAnchor from './ImputedAnchor';
import MineHypotheses from './MineHypotheses';
import SharePassing from './SharePassing';
import SizeCurve from './SizeCurve';
import ScaleFreeAnchor from './ScaleFreeAnchor';
import ShrunkAnchor from './ShrunkAnchor';
import SiteCentredResidual from './SiteCentredResidual';
import type { TopicData } from './shared';

export default function Pooling(props: TopicData) {
  return (
    <TopicSection
      title={{ en: 'The partially pooled rock factor, the site-centred residual learner, the shrunk Kuznetsov anchor, the scale-free Kuznetsov anchor, the shrunk anchor with an imputed diameter, the censored predictive of the shrunk anchors, the mine hypotheses, the percent under one size and the whole size curve', es: 'El factor de roca parcialmente agrupado, el aprendiz de residuos centrado por sitio, el ancla de Kuznetsov contraída, el ancla de Kuznetsov sin escala, el ancla contraída con diámetro imputado, el predictivo censurado de las anclas contraídas, las hipótesis de mina, el porcentaje bajo un tamaño y la curva de tamaños completa' }}
      keys={['m-pooled', 'm-residual', 'm-shrunk', 'm-scalefree', 'm-imputed', 'm-predictive', 'm-mines', 'm-share', 'm-curve']}
    >
      <PooledRockFactor {...props} embedded />
      <SiteCentredResidual {...props} embedded />
      <ShrunkAnchor {...props} embedded />
      <ScaleFreeAnchor {...props} embedded />
      <ImputedAnchor {...props} embedded />
      <AnchorPredictive {...props} embedded />
      <MineHypotheses {...props} embedded />
      <SharePassing {...props} embedded />
      <SizeCurve {...props} embedded last />
    </TopicSection>
  );
}
