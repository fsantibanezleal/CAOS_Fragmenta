/**
 * What every topic of the Benchmark page reads: the committed benchmark (the page shows its loading state until it has
 * arrived) and the corpus-scope models file, which may not have loaded yet (the live panel then says so, and its controls
 * stay). Also the arm order, the arm labels and the verdict text the topics share.
 */

import type { BenchmarkArtifact, Lang, ModelsFile } from '../../lib/contract.types';
import { ARM_BY_ID } from '../../lib/artifacts';
import { f, facts, iv } from '../../lib/facts';

export interface TopicData {
  b: BenchmarkArtifact;
  corpus: ModelsFile | null;
}

export const tr = (es: boolean) => (en: string, sp: string) => (es ? sp : en);

export const label = (arm: string, lang: Lang) => ARM_BY_ID.get(arm)?.label[lang] ?? arm;

/** The arms of the benchmark in the order every table of the page lists them. */
export const ORDER = [
  'kuznetsov',
  'kuznetsov-transfer',
  'kuznetsov-capped',
  'published-regression',
  'refitted-regression',
  'published-neural-net',
  'svr-rbf',
  'svr-poly',
  'random-forest',
  'xgboost',
  'stacking',
  'gaussian-process',
  'quantile-boosting',
  'pooled-rock-factor',
  'site-centred-residual',
  'shrunk-anchor',
  'shrunk-anchor-transfer',
  'scale-free-anchor',
  'shrunk-anchor-imputed',
  'null',
];

/**
 * The verdict callout's variant: a plain note only when the criterion is met on both row sets, the interval of the best arm
 * clears zero and the null is not anti-correlated with the measurements; otherwise a strong, honest caveat (every
 * qualification the artifact carries is then written beside the figure).
 */
export function verdictVariant(b: BenchmarkArtifact): 'note' | 'strong' {
  const v = b.verdict;
  const all = v.supports.all;
  const clears = !!all.best_learned_interval_95 && all.best_learned_interval_95[0] > 0;
  const nullOk = all.null_pearson_r === null || all.null_pearson_r >= 0;
  return v.generalises_across_sites && !v.depends_on_support && clears && nullOk ? 'note' : 'strong';
}

/**
 * The verdict in the reader's language. Both languages are composed from the structured
 * fields, so the two languages derive from the numbers and cannot drift apart.
 */
export function verdictText(b: BenchmarkArtifact, lang: Lang): string {
  const v = b.verdict;
  const all = v.supports.all;
  const geo = v.supports.geometry;
  if (lang !== 'es') {
    const arm = (id: string) => label(id, 'en');
    const en: string[] = [];
    if (v.depends_on_support) {
      en.push(
        `THE VERDICT DEPENDS ON THE ROW SET. Over all ${all.n_blasts} blasts the best learned arm under leave-one-site-out, ${arm(all.best_learned_arm)}, scores ${f(all.best_learned_r2_identity)} and the learned group ${all.generalises_across_sites ? 'meets' : 'does not meet'} the criterion. Over the ${geo.n_blasts} blasts whose pattern geometry is resolvable, the rows on which the Kuznetsov predictors are also scored, ${arm(geo.best_learned_arm)} scores ${f(geo.best_learned_r2_identity)}, ${f(geo.margin_over_null)} above the null, and the group ${geo.generalises_across_sites ? 'meets' : 'does not meet'} it. The blasts that separate the two row sets come from ${v.sites_outside_geometry_support.join(', ')}.`,
      );
    } else if (all.generalises_across_sites) {
      en.push(`The learned group meets the criterion as written: ${arm(all.best_learned_arm)} explains ${f(all.best_learned_r2_identity)} of the variance and exceeds a constant predictor by ${f(all.margin_over_null)}.`);
      if (all.best_learned_interval_95 && all.best_learned_interval_95[0] <= 0) {
        en.push(`Its site-resampled 95 percent interval runs from ${iv(all.best_learned_interval_95, 2)} and so spans zero.`);
      }
      const F = facts(b);
      const capped = F.site('kuznetsov-capped', 'geometry');
      if (capped !== null && F.learned.every((a) => (F.site(a, 'geometry') ?? -Infinity) < capped)) en.push(`The Kuznetsov mean size capped at the in-situ block (${f(capped)} on the rows it answers) scores above every learned arm.`);
    } else {
      en.push(`THE LEARNED GROUP DOES NOT GENERALISE ACROSS SITES: the best learned arm, ${arm(all.best_learned_arm)}, scores ${f(all.best_learned_r2_identity)} under leave-one-site-out.`);
    }
    if (!v.arms_with_interval_above_zero.length) {
      en.push('Apart from arms whose source fitted them on this corpus, no arm has a site-resampled 95 percent interval above zero: with ten sites, none of them is distinguishable from predicting the corpus mean.');
    }
    if (all.null_pearson_r !== null && all.null_pearson_r < 0) {
      en.push(`The null's held-out predictions correlate with the measurements at ${f(all.null_pearson_r, 2)}: holding out a coarse site lowers the training mean, so any margin over the null under this protocol is larger than the skill it measures.`);
    }
    return en.join(' ');
  }
  const name = (arm: string) => label(arm, 'es');
  const parts: string[] = [];
  if (v.depends_on_support) {
    parts.push(
      `EL VEREDICTO DEPENDE DE QUÉ FILAS SE PUNTÚAN. Sobre las ${all.n_blasts} voladuras, el mejor predictor aprendido con cada sitio excluido, ${name(all.best_learned_arm)}, explica ${f(all.best_learned_r2_identity)} y el nivel aprendido ${all.generalises_across_sites ? 'cumple' : 'no cumple'} el criterio. Sobre las ${geo.n_blasts} voladuras con geometría resoluble, las filas donde también se puntúan los predictores de Kuznetsov, ${name(geo.best_learned_arm)} explica ${f(geo.best_learned_r2_identity)} (${f(geo.margin_over_null)} sobre el nulo) y el nivel ${geo.generalises_across_sites ? 'lo cumple' : 'no lo cumple'}. Las voladuras que separan los dos conjuntos son de ${v.sites_outside_geometry_support.join(', ')}.`,
    );
  } else if (all.generalises_across_sites) {
    parts.push(`El nivel aprendido cumple el criterio tal como está escrito: ${name(all.best_learned_arm)} explica ${f(all.best_learned_r2_identity)} de la varianza y supera a un predictor constante por ${f(all.margin_over_null)}.`);
    if (all.best_learned_interval_95 && all.best_learned_interval_95[0] <= 0) {
      parts.push(`Su intervalo al 95 por ciento por remuestreo de sitios va de ${iv(all.best_learned_interval_95, 2, true)} y por lo tanto contiene el cero.`);
    }
    const F = facts(b);
    const capped = F.site('kuznetsov-capped', 'geometry');
    if (capped !== null && F.learned.every((a) => (F.site(a, 'geometry') ?? -Infinity) < capped)) parts.push(`El tamaño medio de Kuznetsov limitado al bloque in situ (${f(capped)} sobre las filas que responde) puntúa por encima de todo predictor aprendido.`);
  } else {
    parts.push(`EL NIVEL APRENDIDO NO GENERALIZA ENTRE SITIOS: el mejor predictor aprendido, ${name(all.best_learned_arm)}, explica ${f(all.best_learned_r2_identity)} con cada sitio excluido.`);
  }
  if (!v.arms_with_interval_above_zero.length) {
    parts.push('Fuera de los predictores que su fuente ajustó sobre este corpus, ningún predictor tiene un intervalo al 95 por ciento por remuestreo de sitios por encima de cero: con diez sitios, ninguno se distingue de predecir la media del corpus.');
  }
  if (all.null_pearson_r !== null && all.null_pearson_r < 0) {
    parts.push(`Las predicciones del nulo con el sitio excluido se correlacionan con las mediciones en ${f(all.null_pearson_r, 2)}: excluir un sitio grueso baja la media de entrenamiento, así que todo margen sobre el nulo en este protocolo es mayor que la destreza que mide.`);
  }
  return parts.join(' ');
}
