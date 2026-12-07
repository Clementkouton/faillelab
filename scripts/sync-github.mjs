// Synchronisation complète du dépôt local vers GitHub (Clementkouton/faillelab).
//
// Ce script reproduit un « git push » via l'API REST GitHub : il compare les
// SHA de blobs du suivi git local avec l'arbre distant, puis pousse en UN SEUL
// COMMIT tous les fichiers différents (créés ou modifiés). Aucune limite de
// taille MCP : les fichiers volumineux (cours de 160 Ko, lockfiles de 500 Ko+)
// passent sans problème, le contenu étant lu directement depuis le disque.
//
// Utilisation :
//   GITHUB_TOKEN=ghp_votre_token node scripts/sync-github.mjs
//
// Le token doit avoir le droit « Contents: read and write » sur le dépôt
// Clementkouton/faillelab (fine-grained token recommandé).
//
// Comportement :
//   - Ne SUPPRIME jamais de fichiers sur le distant (ajout/mise à jour seule).
//   - Synchronise aussi les modes git (100644/100755) : un changement de mode
//     seul réutilise le blob distant existant sans le recréer.
//   - Si la branche a bougé entre-temps (422), le HEAD est re-récupéré et
//     l'opération est retentée une fois.

import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const OWNER = "Clementkouton";
const REPO = "faillelab";
const BRANCH = "main";
const API = `https://api.github.com/repos/${OWNER}/${REPO}`;

const token = process.env.GITHUB_TOKEN;
if (!token) {
  console.error("Erreur : variable d'environnement GITHUB_TOKEN manquante.");
  console.error("Usage : GITHUB_TOKEN=ghp_xxx node scripts/sync-github.mjs");
  process.exit(1);
}

const entetes = {
  Authorization: `Bearer ${token}`,
  Accept: "application/vnd.github+json",
  "X-GitHub-Api-Version": "2022-11-28",
  "Content-Type": "application/json",
};

async function apiGet(chemin) {
  const reponse = await fetch(`${API}${chemin}`, { headers: entetes });
  if (!reponse.ok) {
    throw new Error(`GET ${chemin} → ${reponse.status} ${await reponse.text()}`);
  }
  return reponse.json();
}

async function apiPost(chemin, corps) {
  const reponse = await fetch(`${API}${chemin}`, {
    method: "POST",
    headers: entetes,
    body: JSON.stringify(corps),
  });
  if (!reponse.ok) {
    throw new Error(`POST ${chemin} → ${reponse.status} ${await reponse.text()}`);
  }
  return reponse.json();
}

async function apiPatch(chemin, corps) {
  const reponse = await fetch(`${API}${chemin}`, {
    method: "PATCH",
    headers: entetes,
    body: JSON.stringify(corps),
  });
  if (!reponse.ok) {
    throw new Error(`PATCH ${chemin} → ${reponse.status} ${await reponse.text()}`);
  }
  return reponse.json();
}

/** Liste {chemin: {mode, sha}} du suivi git local (git ls-files -s). */
function suiviLocal() {
  const brut = execSync("git ls-files -s", { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  const fichiers = new Map();
  for (const ligne of brut.split("\n")) {
    if (!ligne.trim()) continue;
    const [meta, chemin] = ligne.split("\t");
    // Format : <mode> <sha> <stage>\t<chemin> — le SHA est le 2e champ.
    const [mode, sha] = meta.trim().split(/\s+/);
    fichiers.set(chemin, { mode, sha });
  }
  return fichiers;
}

/** Arbre distant récursif {chemin: {sha, mode}} (blobs uniquement). */
async function arbreDistant() {
  const donnees = await apiGet(`/git/trees/${BRANCH}?recursive=1`);
  if (donnees.truncated) {
    throw new Error("Arbre distant tronqué par l'API — dépôt trop volumineux pour cette méthode.");
  }
  const blobs = new Map();
  for (const entree of donnees.tree) {
    if (entree.type === "blob") {
      blobs.set(entree.path, { sha: entree.sha, mode: entree.mode });
    }
  }
  return blobs;
}

async function synchroniser() {
  const local = suiviLocal();
  const distant = await arbreDistant();
  console.log(`Suivi local : ${local.size} fichiers · Distant : ${distant.size} blobs`);

  const a_pousser = [];
  for (const [chemin, { mode, sha }] of local) {
    const d = distant.get(chemin);
    if (!d || d.sha !== sha || d.mode !== mode) a_pousser.push({ chemin, mode, sha });
  }
  if (a_pousser.length === 0) {
    console.log("Déjà à jour : aucun fichier à pousser.");
    return;
  }
  console.log(`${a_pousser.length} fichier(s) à pousser :`);
  for (const { chemin, mode } of a_pousser) {
    console.log(`  ${mode}  ${chemin}`);
  }

  // Un seul essai de bout en bout ; en cas de branche bougée (422), on re-tente.
  for (let tentative = 1; tentative <= 2; tentative++) {
    try {
      const ref = await apiGet(`/git/ref/heads/${BRANCH}`);
      const commitHead = await apiGet(`/git/commits/${ref.object.sha}`);

      // 1) Créer les blobs ; si le contenu est déjà sur le distant (changement
      //    de mode seul), le blob existant est réutilisé tel quel.
      const entrees = [];
      for (const { chemin, mode, sha } of a_pousser) {
        const d = distant.get(chemin);
        if (d && d.sha === sha) {
          entrees.push({ path: chemin, mode, type: "blob", sha });
          console.log(`  mode mis à jour : ${chemin} → ${mode}`);
          continue;
        }
        const contenu = readFileSync(join(process.cwd(), chemin));
        const blob = await apiPost("/git/blobs", {
          content: contenu.toString("base64"),
          encoding: "base64",
        });
        entrees.push({ path: chemin, mode, type: "blob", sha: blob.sha });
        console.log(`  blob ok : ${chemin}`);
      }

      // 2) Nouvel arbre basé sur l'arbre courant (seules les entrées poussées changent).
      const arbre = await apiPost("/git/trees", {
        base_tree: commitHead.tree.sha,
        tree: entrees,
      });

      // 3) Commit unique avec message explicite.
      const messages = a_pousser.map((e) => e.chemin);
      const resume =
        `Synchronisation locale → GitHub : ${entrees.length} fichier(s)\n\n` +
        messages.map((m) => `- ${m}`).join("\n");
      const commit = await apiPost("/git/commits", {
        message: resume,
        tree: arbre.sha,
        parents: [ref.object.sha],
      });

      // 4) Avancer main (fast-forward, pas de force).
      await apiPatch(`/git/refs/heads/${BRANCH}`, { sha: commit.sha, force: false });

      console.log(`\nTerminé : commit ${commit.sha.slice(0, 8)} poussé sur ${BRANCH} (${entrees.length} fichiers).`);
      console.log("Vercel redéploiera automatiquement ; le postbuild seedera les leçons sur Neon.");
      return;
    } catch (erreur) {
      const message = String(erreur?.message ?? erreur);
      const conflit = /\b(409|422)\b/.test(message) && tentative < 2;
      if (conflit) {
        console.warn("La branche a changé pendant l'opération — nouvelle tentative…");
        continue;
      }
      throw erreur;
    }
  }
}

synchroniser().catch((erreur) => {
  console.error("Échec de la synchronisation :", erreur?.message ?? erreur);
  process.exit(1);
});
