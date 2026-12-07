/**
 * One part of a Methodology topic. The shell requires exactly one `method` section per topic (ADR-0017 section 2.1, gate rule
 * ADR-0017.2), so a topic that treats several methods, as the learned predictors and the two proposed methods do, wraps its
 * parts in one section: each part is a headed block, and only the last carries the topic's single honest callout.
 */

import { DocSection, useShellLang } from '@fasl-work/caos-app-shell';
import type { ReactNode } from 'react';

import { SECTION_REFS } from '../../data/citations';

type Bi = { en: string; es: string };

export interface PartProps {
  /** True when the part sits inside its topic's one section: it then draws a heading, not a section. */
  embedded?: boolean;
  /** True for the last part of a topic: the one that keeps the honest callout. */
  last?: boolean;
}

export function Part({ embedded, title, refs, children }: { embedded?: boolean; title: Bi; refs: string[]; children: ReactNode }) {
  const lang = useShellLang();
  if (embedded) {
    return (
      <>
        <h3>{title[lang]}</h3>
        {children}
      </>
    );
  }
  return (
    <DocSection area="method" kind="learned" title={title} refs={refs}>
      {children}
    </DocSection>
  );
}

/** The one section of a topic that has several parts: the references are the union of the parts' lists. */
export function TopicSection({ title, keys, children }: { title: Bi; keys: string[]; children: ReactNode }) {
  const refs = [...new Set(keys.flatMap((k) => SECTION_REFS[k] ?? []))];
  return (
    <DocSection area="method" kind="learned" title={title} refs={refs}>
      {children}
    </DocSection>
  );
}
