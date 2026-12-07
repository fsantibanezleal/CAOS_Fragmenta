/**
 * The product's manuscripts on Zenodo: the technical report and the manuscript of the methods the product proposes. Their titles
 * and concept DOIs live in `product.json` (the one source); `vite.config.ts` writes them into the bundle as `__MANUSCRIPTS__` at
 * build time, through `manuscriptsOf`, so no other key of that file (the method ids) reaches the app. A manuscript without a
 * concept DOI is not listed.
 */

export interface ProductManuscript {
  kind: string;
  title: string;
  concept_doi?: string;
}

export interface Manuscript {
  kind: string;
  /** The publication title, in English in both interface languages. */
  title: string;
  doi: string;
  url: string;
}

/** The listed manuscripts of a `product.json` `manuscripts` array. */
export function manuscriptsOf(manuscripts: ProductManuscript[] | undefined): Manuscript[] {
  return (manuscripts ?? [])
    .filter((m) => typeof m.concept_doi === 'string' && m.concept_doi.length > 0)
    .map((m) => ({ kind: m.kind, title: m.title, doi: m.concept_doi as string, url: `https://doi.org/${m.concept_doi}` }));
}

/** The manuscripts of this build; empty where the build did not define them (a test sets `globalThis.__MANUSCRIPTS__`). */
export const manuscripts = (): Manuscript[] => (typeof __MANUSCRIPTS__ === 'undefined' ? [] : (__MANUSCRIPTS__ ?? []));
