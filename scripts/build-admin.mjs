import { build } from "esbuild";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

await build({
  entryPoints: [path.join(root, "admin", "src", "blob-client-entry.js")],
  outfile: path.join(root, "admin", "js", "blob-client.js"),
  bundle: true,
  format: "esm",
  platform: "browser",
  target: ["es2020"],
  minify: true,
  legalComments: "none",
  logLevel: "info"
});

console.log("Bundle do cliente de upload gerado em admin/js/blob-client.js");
