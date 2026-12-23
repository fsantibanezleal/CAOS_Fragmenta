# Vite and the tests: installation

All three are development dependencies in `frontend/package.json`, installed by `npm ci`.

```bash
cd frontend
npm ci
npm test          # the script tests, then every test/**/*.test.ts on node:test through tsx, then the data-copy boundary on Vitest
npm run build     # scripts/copy-data.mjs, the contract types check, tsc --noEmit, vite build, then scripts/materialize-routes.mjs
npm run preview   # serve the build on http://localhost:4173
```
