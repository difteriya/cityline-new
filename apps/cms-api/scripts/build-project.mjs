import { build } from "esbuild";
import { resolve } from "node:path";
// This build target is developer-selected source, not an admin-provided module upload.
const entry = process.argv[2];
if (!entry)
  throw new Error("Pass a trusted project content-definition TypeScript file");
await build({
  entryPoints: [resolve(entry)],
  bundle: true,
  platform: "node",
  format: "esm",
  packages: "external",
  outfile: "dist/project/definitions.js",
  target: "node24",
  sourcemap: true,
});
console.log(
  "Trusted project content module built: dist/project/definitions.js",
);
