// Run before every commit that changes js/ or css/: node tools/stamp.mjs
// It puts a version on the file links in index.html, writes every page again (tools/pages.mjs), so browsers never mix new pages with old saved files.
import fs from "node:fs"; import crypto from "node:crypto";
const root = new URL("../", import.meta.url), h = crypto.createHash("sha256");
for (const d of ["css/", "js/", "js/vendor/"]) for (const f of fs.readdirSync(new URL(d, root)).sort()) if (/\.(js|css)$/.test(f)) h.update(d + f).update(fs.readFileSync(new URL(d + f, root)));
const v = h.digest("hex").slice(0, 8), at = new URL("index.html", root), old = fs.readFileSync(at, "utf8"), now = old.replace(/((?:src|href)="(?:js|css)\/[\w./-]+\.(?:js|css))(?:\?v=\w+)?"/g, `$1?v=${v}"`);
if (now !== old) fs.writeFileSync(at, now);
console.log(`version ${v}`);
await import("./pages.mjs");
