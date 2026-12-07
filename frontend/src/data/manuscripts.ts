/**
 * The product's manuscripts on Zenodo, read from `product.json` (the one source of their titles and concept DOIs): the technical
 * report and the manuscript of the methods the product proposes. A manuscript without a concept DOI is not listed.
 */

import product from '../../../product.json';

export interface Manuscript {
  kind: string;
  /** The publication title, in English in both interface languages. */
  title: string;
  doi: string;
  url: string;
}

export const MANUSCRIPTS: Manuscript[] = (product.manuscripts ?? [])
  .filter((m) => typeof m.concept_doi === 'string' && m.concept_doi.length > 0)
  .map((m) => ({ kind: m.kind, title: m.title, doi: m.concept_doi, url: `https://doi.org/${m.concept_doi}` }));
