// Pousse les 5 fichiers de contenu des cours (prisma/data/courses/) vers
// GitHub via l'API REST. Les fichiers (137–168 Ko chacun) dépassent ce qu'un
// client MCP peut transmettre en une requête : ce script lit le contenu depuis
// le disque et utilise un GITHUB_TOKEN classique.
//
// Utilisation :
//   GITHUB_TOKEN=ghp_votre_token node scripts/push-contenu-courses.mjs
//
// Le token doit avoir le droit « Contents: read and write » sur le dépôt
// Clementkouton/faillelab (fine-grained token recommandé).
//
// Comportement : pour chaque fichier, le SHA-1 Git local est comparé au SHA du
// blob distant — seuls les fichiers réellement différents sont poussés, dans
// un commit séparé par fichier (messages explicites dans l'historique).

import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";

const OWNER = "Clementkouton";
const REPO = "faillelab";
const BRANCH = "main";
const API = `https://api.github.com/repos/${OWNER}/${REPO}`;

const FICHIERS = [
  "prisma/data/courses/parcours1-injections.ts",
  "prisma/data/courses/parcours2-frontend.ts",
  "prisma/data/courses/parcours3-auth.ts",
  "prisma/data/courses/parcours4-api.ts",
  "prisma/data/courses/parcours5-llm.ts",
];

const MESSAGES = {
  "parcours1-injections.ts": "Contenu complet Parcours 1 : Injections & Fondamentaux (7 leçons)",
  "parcours2-frontend.ts": "Contenu complet Parcours 2 : Sécurité Frontend & Navigateur (6 leçons)",
  "parcours3-auth.ts": "Contenu complet Parcours 3 : Authentification & Contrôle d'Accès (6 leçons)",
  "parcours4-api.ts": "Contenu complet Parcours 4 : API, Fichiers & Cloud (6 leçons)",
  "parcours5-llm.ts": "Contenu complet Parcours 5 : Sécurité IA & LLM (6 leçons)",
};

const token = process.env.GITHUB_TOKEN;
if (!token) {
  console.error("Erreur : variable d'environnement GITHUB_TOKEN manquante.");
  console.error("Usage : GITHUB_TOKEN=ghp_xxx node scripts/push-contenu-courses.mjs");
  process.exit(1);
}

const entetes = {
  Authorization: `Bearer ${token}`,
  Accept: "application/vnd.github+json",
  "X-GitHub-Api-Version": "2022-11-28",
  "Content-Type": "application/json",
};

/** SHA-1 Git d'un contenu (identique à `git hash-object`). */
function shaGit(contenu) {
  const donnees = Buffer.from(contenu, "utf8");
  const entete = Buffer.from(`blob ${donnees.length}\0`, "utf8");
  return createHash("sha1").update(Buffer.concat([entete, donnees])).digest("hex");
}

async function apiGet(chemin) {
  const reponse = await fetch(`${API}${chemin}`, { headers: entetes });
  if (reponse.status === 404) return null;
  if (!reponse.ok) {
    throw new Error(`GET ${chemin} → ${reponse.status} ${await reponse.text()}`);
  }
  return reponse.json();
}

async function apiPut(chemin, corps) {
  const reponse = await fetch(`${API}${chemin}`, {
    method: "PUT",
    headers: entetes,
    body: JSON.stringify(corps),
  });
  if (!reponse.ok) {
    throw new Error(`PUT ${chemin} → ${reponse.status} ${await reponse.text()}`);
  }
  return reponse.json();
}

// SHA courant de la branche main (pour les commits).
const ref = await apiGet(`/git/ref/heads/${BRANCH}`);
if (!ref) {
  console.error(`Branche ${BRANCH} introuvable sur ${OWNER}/${REPO}.`);
  process.exit(1);
}
console.log(`Branche ${BRANCH} @ ${ref.object.sha.slice(0, 8)}`);

let pousses = 0;
let identiques = 0;

for (const chemin of FICHIERS) {
  const nomCourt = chemin.split("/").pop();
  const contenuLocal = readFileSync(join(process.cwd(), chemin), "utf8");
  const shaLocal = shaGit(contenuLocal);

  const distant = await apiGet(`/contents/${chemin}?ref=${BRANCH}`);
  if (distant && distant.sha === shaLocal) {
    identiques += 1;
    console.log(`= ${nomCourt} déjà à jour (${shaLocal.slice(0, 8)})`);
    continue;
  }

  const corps = {
    message: MESSAGES[nomCourt] ?? `Mise à jour de ${nomCourt}`,
    content: contenuLocal.toString("base64"),
    branch: BRANCH,
    sha: distant?.sha, // obligatoire si le fichier existe (remplacement)
  };
  const resultat = await apiPut(`/contents/${chemin}`, corps);
  pousses += 1;
  console.log(`↑ ${nomCourt} poussé → commit ${resultat.commit.sha.slice(0, 8)}`);
}

console.log(`\nTerminé : ${pousses} fichier(s) poussé(s), ${identiques} déjà à jour.`);
if (pousses > 0) {
  console.log("Vercel redéploiera automatiquement ; le postbuild seedera les 31 leçons sur Neon.");
}
