import { registerHooks, stripTypeScriptTypes } from "node:module";
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {transformSync} from 'esbuild';
registerHooks({
  resolve(specifier, context, next) {
    try {
      return next(specifier, context);
    } catch (error) {
      if (specifier.startsWith(".") && context.parentURL) {
        const url = new URL(specifier, context.parentURL);
        for (const suffix of [".ts", ".tsx", ".json"])
          if (existsSync(fileURLToPath(url) + suffix))
            return { url: url.href + suffix, shortCircuit: true };
      }
      throw error;
    }
  },
  load(url, context, next) {
    if(url.endsWith('.tsx'))return {
      format:'module',shortCircuit:true,
      source:transformSync(readFileSync(new URL(url),'utf8'),{loader:'tsx',format:'esm',jsx:'automatic',target:'es2022'}).code,
    };
    if (url.endsWith(".ts"))
      return {
        format: "module",
        source: stripTypeScriptTypes(readFileSync(new URL(url), "utf8"), {
          mode: "strip",
        }),
        shortCircuit: true,
      };
    // Only adapt project fixtures. Package JSON may be loaded with createRequire;
    // keep Node's JSON loader for dependencies such as the CSS AST parser.
    if (url.endsWith(".json") && !url.includes('/node_modules/'))
      return {
        format: "module",
        source:
          "export default " +
          readFileSync(new URL(url), "utf8").replace(/^\uFEFF/, ""),
        shortCircuit: true,
      };
    return next(url, context);
  },
});
