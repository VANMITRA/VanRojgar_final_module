/* Builds the journey with esbuild first, so `import.meta.env` is replaced exactly the way
   Vite replaces it in the browser, then runs the result on Node. */
import {build} from 'esbuild';
import {pathToFileURL} from 'node:url';
import {mkdirSync} from 'node:fs';
import {join} from 'node:path';

/* The build is written inside the project, not in the system temp folder, so Node can
   find react and the other packages next to it. */
const dir=join('node_modules','.vr-journey');
mkdirSync(dir,{recursive:true});
const out=join(dir,'journey.mjs');
await build({
  entryPoints:[process.argv[2]||'scripts/journey.ts'],
  bundle:true,platform:'node',format:'esm',outfile:out,
  define:{'import.meta.env.DEV':'true','import.meta.env.VITE_SELLER_API':'""',
    'import.meta.env.VITE_API_URL':'""','import.meta.env.VITE_APK_URL':'""'},
  /* React stays outside the bundle: Node loads it the usual way, so the bits of it
     written for Node keep working. A script that never draws a page is unaffected. */
  external:['react','react-dom','react/jsx-runtime','react-dom/server'],
  jsx:'automatic',
  logLevel:'warning',
});
await import(pathToFileURL(out).href);
