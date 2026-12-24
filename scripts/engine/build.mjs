/**
 * Brings the PDF editor's converter and compressor into this site.
 *
 * The code lives in the editor's repository only. This script takes a clean copy
 * of it at one commit and builds the files in public/engine, which are committed
 * so the site can be built without the editor. Run it again when the editor
 * improves:
 *
 *   npm run engine:update                     the editor's upstream/main, next to this folder
 *   EDITOR_REPO=../editor EDITOR_REF=main npm run engine:update
 */
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, "../../public/engine");
const repo = process.env.EDITOR_REPO ?? join(here, "../../../bloom-pdf-editor");
const ref = process.env.EDITOR_REF ?? "upstream/main";
const run = (cmd, args, cwd) => execFileSync(cmd, args, { cwd, stdio: ["ignore", "pipe", "inherit"], maxBuffer: 1 << 30 });

const commit = run("git", ["rev-parse", ref], repo).toString().trim();
// The real path: esbuild reports files by it, and macOS keeps /var behind a link.
const editor = realpathSync(mkdtempSync(join(tmpdir(), "bloom-editor-")));
try {
  console.log(`Copying the editor at ${commit.slice(0, 7)}`);
  execFileSync("tar", ["-x", "-C", editor], { input: run("git", ["archive", commit], repo) });
  console.log("Installing its packages");
  run("npm", ["ci", "--no-audit", "--no-fund"], editor);
  run("npm", ["run", "server:build"], editor);

  const esbuild = createRequire(join(editor, "package.json"))("esbuild");
  const src = join(editor, "src");
  rmSync(out, { recursive: true, force: true });
  await esbuild.build({
    entryPoints: {
      "word.worker": join(here, "word.worker.ts"),
      compress: join(here, "compress.ts"),
      "compress.worker": join(src, "workers/compress/compress.worker.ts"),
      "picture.worker": join(src, "workers/compress/picture.worker.ts"),
      "tables.worker": join(src, "lib/bloom-engine/bloom.worker.ts"),
    },
    outdir: out,
    bundle: true,
    splitting: true,
    minify: true,
    format: "esm",
    target: "es2020",
    platform: "browser",
    chunkNames: "chunk-[hash]",
    legalComments: "eof",
    alias: { "@": src },
    nodePaths: [join(editor, "node_modules")],
    define: { "process.env.NODE_ENV": '"production"' },
    plugins: [{
      name: "bloom-site",
      setup(build) {
        // Everything the engine loads later lives in /engine as well.
        build.onLoad({ filter: /\.ts$/ }, async ({ path }) => path.startsWith(src)
          ? {
              loader: "ts",
              contents: (await readFile(path, "utf8"))
                .replace(/new URL\('\.\/(\w+\.worker)\.ts', import\.meta\.url\)/g, "new URL('./$1.js', import.meta.url)")
                .replace(/(['"`])\/(codecs|fonts)\//g, "$1/engine/$2/"),
            }
          : undefined);
        // Node's own crypto is only a fallback for browsers' crypto.
        build.onResolve({ filter: /^(node:)?crypto$/ }, ({ path }) => ({ path, namespace: "node-only" }));
        build.onLoad({ filter: /.*/, namespace: "node-only" }, () => ({ contents: "module.exports = {}" }));
      },
    }],
  });

  // A missed address wouldn't fail loudly: the engine would use weaker fallbacks.
  const built = readdirSync(out).filter((f) => f.endsWith(".js")).map((f) => readFileSync(join(out, f), "utf8")).join("\n");
  const missed = built.match(/\w+\.worker\.ts|["'`]\/(codecs|fonts)\//g);
  if (missed) throw new Error(`Addresses still point at the editor: ${[...new Set(missed)].join(", ")}`);

  mkdirSync(join(out, "codecs"));
  for (const f of ["jbig2.wasm", "openjpeg.wasm", "mozjpeg_enc.wasm"]) cpSync(join(editor, "public/codecs", f), join(out, "codecs", f));
  // Letter widths of Word's usual fonts, to keep lines breaking where they did.
  mkdirSync(join(out, "fonts"));
  for (const family of ["sans", "serif", "mono", "carlito", "caladea"]) {
    for (const style of ["", "-bold", "-italic", "-bolditalic"]) cpSync(join(editor, "public/fonts", `${family}${style}.ttf`), join(out, "fonts", `${family}${style}.ttf`));
  }
  cpSync(join(editor, "public/fonts/LICENSE.txt"), join(out, "fonts/LICENSE.txt"));
  if (existsSync(join(editor, "LICENSE"))) writeFileSync(join(out, "LICENSE.txt"), readFileSync(join(editor, "LICENSE")));
  writeFileSync(join(out, "SOURCE.txt"), `Built from github.com/stemlen/bloom-pdf-editor at ${commit}\nby scripts/engine/build.mjs. Don't edit these files: change the editor, then run\n"npm run engine:update".\n`);
  console.log(`Built public/engine from ${commit.slice(0, 7)}`);
} finally {
  rmSync(editor, { recursive: true, force: true });
}
