// npm run verify — compares the code giwadex.com serves right now with the code in this folder
import { readFileSync } from "node:fs";
import { build, transform } from "esbuild";
const SITE = "https://giwadex.com", here = (f) => new URL(f, import.meta.url);
const get = async (path) => { const r = await fetch(SITE + path); if (!r.ok) throw new Error(`${path}: HTTP ${r.status}`); return r.text(); };
let ok = true;
const say = (what, same) => { ok &&= same; console.log(`${same ? "same     " : "DIFFERENT"}  ${what}`); };

// 1. the X-Wing bundle is what esbuild makes from the published npm packages
const vendor = readFileSync(here("vendor/pq2.js"), "utf8");
const made = await build({ entryPoints: [here("vendor/entry.mjs").pathname], bundle: true, minify: true, format: "esm", platform: "neutral", target: "es2020", legalComments: "eof", write: false });
say("vendor/pq2.js and a fresh build of @noble/post-quantum 0.8.0", made.outputFiles[0].text === vendor);

// 2. the site serves that same bundle
say("vendor/pq2.js and giwadex.com/vendor/pq2.js", (await get("/vendor/pq2.js")) === vendor);

// 3. the site serves these two files, minified the way our build does it
const live = await get("/sw.js");
for (const f of ["dmcrypto", "dmtrust"]) {
  const path = live.match(new RegExp(`/h/${f}\\.[0-9a-f]+\\.js`))?.[0];
  if (!path) throw new Error(`the live file list names no ${f}.js`);
  const mine = readFileSync(here(f + ".js"), "utf8").replace('"./vendor/', '"/vendor/');
  const min = (await transform(mine, { loader: "js", minify: true, format: "esm", target: "es2020", legalComments: "inline", charset: "utf8" })).code;
  say(`${f}.js and giwadex.com${path}`, (await get(path)) === min);
}
process.exit(ok ? 0 : 1);
