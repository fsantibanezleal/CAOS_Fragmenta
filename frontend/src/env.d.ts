/** The short commit of the build (vite.config.ts), printed in the footer beside the version. */
declare const __BUILD_ID__: string;
/** The manuscripts of product.json (kind, title, concept DOI), written into the bundle at build time by vite.config.ts. */
declare const __MANUSCRIPTS__: import('./data/manuscripts').Manuscript[] | undefined;
