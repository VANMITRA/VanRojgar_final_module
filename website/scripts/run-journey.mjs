/* Builds the journey with esbuild first, so `import.meta.env` is replaced exactly the way
   Vite replaces it in the browser, then runs the result on Node. */
import {build} from 'esbuild';
import {pathToFileURL} from 'node:url';
import {mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const out=join(mkdtempSync(join(tmpdir(),'vr-journey-')),'journey.mjs');
await build({
  entryPoints:[process.argv[2]||'scripts/journey.ts'],
  bundle:true,platform:'node',format:'esm',outfile:out,
  define:{'import.meta.env.DEV':'true','import.meta.env.VITE_SELLER_API':'""'},
  logLevel:'warning',
});
await import(pathToFileURL(out).href);
