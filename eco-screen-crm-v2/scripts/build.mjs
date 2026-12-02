import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { cp, mkdir, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";

await rm("dist", { recursive: true, force: true });
await mkdir("dist", { recursive: true });
await cp("index.html", "dist/index.html");
await cp("src", "dist/src", { recursive: true });
if (existsSync("public")) await cp("public", "dist/public", { recursive: true });
await writeFile("dist/src/env.js", `export const runtimeEnv = ${JSON.stringify({
  VITE_SUPABASE_URL: process.env.VITE_SUPABASE_URL || "",
  VITE_SUPABASE_ANON_KEY: process.env.VITE_SUPABASE_ANON_KEY || "",
  VITE_TIKTOK_SCAN_ENDPOINT: process.env.VITE_TIKTOK_SCAN_ENDPOINT || "",
  VITE_FACEBOOK_SCAN_ENDPOINT: process.env.VITE_FACEBOOK_SCAN_ENDPOINT || "/api/meta/comments",
  VITE_REDNOTE_SCAN_ENDPOINT: process.env.VITE_REDNOTE_SCAN_ENDPOINT || ""
}, null, 2)};\n`);


await build({entryPoints:['src/bootstrap.js'],bundle:true,format:'esm',platform:'browser',target:'es2022',outfile:'dist/src/bootstrap.js',plugins:[{name:'runtime-env',setup(b){b.onLoad({filter:/[/\\]env\.js$/},()=>({contents:readFileSync('dist/src/env.js','utf8')}));}}]});
const bundleVersion = createHash('sha256').update(readFileSync('dist/src/bootstrap.js')).digest('hex').slice(0, 12);
await writeFile('dist/index.html', readFileSync('index.html', 'utf8').replace('src="./src/bootstrap.js"', `src="./src/bootstrap.js?v=${bundleVersion}"`));
console.log('Build complete: dist/index.html');
