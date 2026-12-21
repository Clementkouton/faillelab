import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const SRC = "/home/z/my-project/src";
const ICONS_DIR = "/home/z/my-project/node_modules/@tabler/icons-react/dist/esm/icons";

// 1. Icônes réellement disponibles dans la version installée (1 fichier .mjs par icône)
const exports = new Set();
for (const f of readdirSync(ICONS_DIR)) {
  const m = f.match(/^(Icon\w+)\.mjs$/);
  if (m) exports.add(m[1]);
}
console.log(`Exports Icon* trouvés dans le paquet installé : ${exports.size}`);

// 2. Parcourir tous les fichiers de src/
function* walk(dir) {
  for (const entry of readdirSync(dir)) {
    const p = join(dir, entry);
    const s = statSync(p);
    if (s.isDirectory()) yield* walk(p);
    else if (/\.(tsx?|jsx?)$/.test(entry)) yield p;
  }
}

const missing = new Map(); // icône -> [fichiers]
let totalImports = 0;

for (const file of walk(SRC)) {
  const code = readFileSync(file, "utf8");
  // imports nommés multi-lignes ou mono-ligne depuis @tabler/icons-react
  const re = /import\s*\{([^}]*)\}\s*from\s*["']@tabler\/icons-react["']/g;
  for (const m of code.matchAll(re)) {
    for (const raw of m[1].split(",")) {
      const line = raw.trim();
      if (!line) continue;
      // gérer "IconX as IconY"
      const mm = line.match(/^(Icon\w+)/);
      if (!mm) continue;
      const name = mm[1];
      totalImports++;
      if (!exports.has(name)) {
        if (!missing.has(name)) missing.set(name, []);
        missing.get(name).push(file.replace(SRC + "/", ""));
      }
    }
  }
}

console.log(`Icônes importées au total : ${totalImports}`);
if (missing.size === 0) {
  console.log("OK : toutes les icônes importées existent dans @tabler/icons-react@3.55.0");
} else {
  console.log("ICÔNES MANQUANTES :");
  for (const [name, files] of missing) {
    console.log(`  ${name}  ->  ${files.join(", ")}`);
  }
  process.exitCode = 1;
}
