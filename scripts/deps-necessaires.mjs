import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, dirname, resolve } from "node:path";

const SRC = "/home/z/my-project/src";

function* walk(dir) {
  for (const e of readdirSync(dir)) {
    const p = join(dir, e);
    if (statSync(p).isDirectory()) yield* walk(p);
    else if (/\.(tsx?|jsx?)$/.test(e)) yield p;
  }
}

// 1. Graphe d'imports de tous les fichiers src/
const importsOf = new Map(); // fichier -> imports résolus internes à src/
for (const f of walk(SRC)) {
  const code = readFileSync(f, "utf8");
  const specs = [];
  for (const m of code.matchAll(/(?:from|import)\s*["']([^"']+)["']/g)) specs.push(m[1]);
  const resolved = [];
  for (const s of specs) {
    let p = null;
    if (s.startsWith("@/")) p = join(SRC, s.slice(2));
    else if (s.startsWith(".")) p = resolve(dirname(f), s);
    if (!p) continue;
    for (const ext of ["", ".ts", ".tsx", "/index.ts", "/index.tsx"]) {
      if (existsSync(p + ext) && statSync(p + ext).isFile()) { resolved.push(p + ext); break; }
      if (existsSync(join(p, "index.ts"))) { resolved.push(join(p, "index.ts")); break; }
    }
  }
  importsOf.set(f, resolved);
}

// 2. Racines : tous les fichiers app/ + components hors ui + hooks + lib importés par main pages...
const roots = [...importsOf.keys()].filter(
  (f) => f.includes("/app/") || f.includes("/components/") && !f.includes("/components/ui/") || f.includes("/hooks/") || f.includes("/lib/")
);

// 3. Fermeture transitive
const needed = new Set();
const queue = [...roots];
while (queue.length) {
  const f = queue.pop();
  if (needed.has(f)) continue;
  needed.add(f);
  for (const dep of importsOf.get(f) ?? []) if (!needed.has(dep)) queue.push(dep);
}

// 4. Résultat : composants ui nécessaires + fichiers racine orphelins (jamais importés)
const uiNeeded = [...needed].filter((f) => f.includes("/components/ui/")).map((f) => f.replace(SRC + "/", "")).sort();
const orphans = [...importsOf.keys()].filter((f) => !needed.has(f)).map((f) => f.replace(SRC + "/", "")).sort();

console.log("== Composants UI réellement nécessaires (" + uiNeeded.length + ") ==");
console.log(uiNeeded.join("\n"));
console.log("\n== Fichiers src/ non atteints par aucun import (candidats au retrait) ==");
console.log(orphans.join("\n"));
