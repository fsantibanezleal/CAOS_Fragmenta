import { THEME_BOOT_SCRIPT } from '@fasl-work/caos-app-shell/keys';
import react from '@vitejs/plugin-react';
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { defineConfig } from 'vite';

import { manuscriptsOf, type ProductManuscript } from './src/data/manuscripts';

// The DISPLAY version (0.05.000), read from the repo's VERSION file, which is the version source of
// record. package.json carries the semver form (0.5.0) that npm requires, and showing that in the
// footer printed `v0.4.6` where every other surface said 0.04.006.
const version = readFileSync(new URL('../VERSION', import.meta.url), 'utf8').trim();

// The product's identity is product.json (one source): its name and tagline are written into index.html at build time.
const product = JSON.parse(readFileSync(new URL('../product.json', import.meta.url), 'utf8')) as { name: string; tagline: { en: string }; manuscripts?: ProductManuscript[] };

// The short commit of the build, printed beside the version so the deployed build is identifiable. dist/build.json
// carries the full commit and the version, so the live check (scripts/check_live.py) can compare them with the push.
function commit(): string {
  if (process.env.GITHUB_SHA) return process.env.GITHUB_SHA;
  try {
    return execSync('git rev-parse HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
  } catch {
    return 'unknown';
  }
}

const SHA = commit();

export default defineConfig({
  // ROOT base, and the comment it replaces was the bug. `./` makes every asset URL relative to the
  // CURRENT path, so the SPA fallback served at /focus/<case> asked for /focus/assets/index-*.js and
  // got a 404: the app never booted and the route rendered an empty body. It only ever worked when a
  // reader clicked through from `/`, which is also the only way the browser gate reached it.
  //
  // This product is served at the root of a custom domain, so `/` is correct. A project site under a
  // path would need that path here instead; relative is right for neither once the app has routes.
  // VITE_BASE moves it for a project page (the deploy sets it from the CNAME file); this product is on a custom domain, so `/`.
  base: process.env.VITE_BASE || '/',
  plugins: [
    react(),
    {
      // The shell's pre-paint script applies the stored theme and language before the first frame, on every
      // route, the App with its Focus mode included (shell defect 4, carried by 0.7.0).
      name: 'fragmenta-boot',
      transformIndexHtml: (html) =>
        html
          .replaceAll('%PRODUCT_NAME%', product.name)
          .replaceAll('%PRODUCT_TAGLINE%', product.tagline.en)
          .replace('<!--caos-boot-->', `<script>${THEME_BOOT_SCRIPT}</script>`),
    },
    {
      name: 'fragmenta-build-json',
      apply: 'build',
      // writeBundle, not closeBundle: closeBundle also runs when the build fails, and writing into a dist that was never
      // created replaced the build's own error with an ENOENT on build.json
      writeBundle() {
        writeFileSync(new URL('dist/build.json', import.meta.url), `${JSON.stringify({ version, sha: SHA, built: new Date().toISOString() }, null, 2)}
`);
      },
    },
  ],
  define: {
    'import.meta.env.VITE_APP_VERSION': JSON.stringify(version),
    __BUILD_ID__: JSON.stringify(SHA.slice(0, 7)),
    // The titles and concept DOIs of the manuscripts, from product.json, without its other keys (the method ids stay out of the bundle).
    __MANUSCRIPTS__: JSON.stringify(manuscriptsOf(product.manuscripts)),
  },
  // one React and one router in the bundle: a second copy leaves the shell outside the router (the blank site of 0.05.000)
  resolve: { dedupe: ['react', 'react-dom', 'react-router'] },
  build: { chunkSizeWarningLimit: 1200 },
});
