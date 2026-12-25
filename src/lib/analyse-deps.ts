// Analyseur de dépendances — moteur double :
// 1) Groq (llama-3.3-70b-versatile) en mode JSON structuré quand GROQ_API_KEY
//    est disponible : analyse fine de chaque paquet/version.
// 2) Repli hors-ligne : base de connaissances locale des versions vulnérables
//    connues (CVE réelles) pour continuer à auditer sans clé.

import { blinderUserCode } from './groq';

export type Severite = "critique" | "moderee" | "sure";

export interface ResultatPaquet {
  nom: string;
  version: string;
  severite: Severite;
  /** CVE ou référence connue, null si aucun problème identifié. */
  reference: string | null;
  probleme: string;
  versionRecommandee: string | null;
}

export interface RapportDependances {
  paquets: ResultatPaquet[];
  moteur: "groq" | "local";
  resume: string;
}

// ---------------------------------------------------------------------------
// Base de connaissances locale (versions réelles de correctifs publiés)
// ---------------------------------------------------------------------------

interface FichePaquet {
  /** première version corrigée */
  corrigeDepuis: string;
  severite: Severite;
  reference: string;
  probleme: string;
}

const BASE_CONNAISSANCES: Record<string, FichePaquet> = {
  lodash: { corrigeDepuis: "4.17.21", severite: "critique", reference: "CVE-2021-23337 / CVE-2020-8203", probleme: "Prototype pollution et injection de commande via les templates." },
  express: { corrigeDepuis: "4.17.3", severite: "moderee", reference: "CVE-2021-22939", probleme: "Redirection ouverte et qs avec prototypes manipulables." },
  axios: { corrigeDepuis: "1.6.0", severite: "critique", reference: "CVE-2023-45857", probleme: "Fuite d'en-tête Authorization sensibles via les redirections (SSRF)." },
  jsonwebtoken: { corrigeDepuis: "9.0.0", severite: "critique", reference: "CVE-2022-23529 / 23540", probleme: "Vérification de signature contournable (secret faible, alg contrôlé par le token)." },
  "node-fetch": { corrigeDepuis: "2.6.7", severite: "moderee", reference: "CVE-2022-0235", probleme: "Fuite d'en-têtes vers un serveur tiers lors d'une redirection." },
  jquery: { corrigeDepuis: "3.5.0", severite: "moderee", reference: "CVE-2020-11023 / CVE-2019-11358", probleme: "XSS via des balises <option>/<img> et prototype pollution de jQuery.extend." },
  moment: { corrigeDepuis: "2.29.4", severite: "moderee", reference: "CVE-2022-31129", probleme: "ReDoS sur les expressions de locale ; bibliothèque en fin de vie." },
  "node-serialize": { corrigeDepuis: "0.0.0", severite: "critique", reference: "CVE-2017-5941", probleme: "Exécution de code arbitraire lors de la désérialisation — paquet à retirer." },
  "fast-json-patch": { corrigeDepuis: "3.1.1", severite: "moderee", reference: "GHSA-8xc9-6xq6-9jwc", probleme: "Prototype pollution lors de l'application de patchs JSON." },
  "terser-webpack-plugin": { corrigeDepuis: "1.4.6", severite: "moderee", reference: "CVE-2021-23405", probleme: "Exécution de code lors de l'optimisation de sources malveillantes." },
  "laravel/framework": { corrigeDepuis: "10.48.23", severite: "critique", reference: "CVE-2024-27973 / GHSA historiques", probleme: "Injections SQL via les bindings et bypass d'authentification historiques." },
  "symfony/http-kernel": { corrigeDepuis: "5.4.35", severite: "critique", reference: "CVE-2024-50345", probleme: "ReDoS et contournements d'IP de confiance dans Request." },
  "guzzlehttp/psr7": { corrigeDepuis: "1.9.1", severite: "moderee", reference: "CVE-2022-31090", probleme: "Injection d'en-têtes HTTP via des valeurs non validées." },
  "guzzlehttp/guzzle": { corrigeDepuis: "7.8.0", severite: "moderee", reference: "CVE-2022-31042 / 31043", probleme: "Fuite d'en-têtes de cookie via les redirections et champ Location non validé." },
  "monolog/monolog": { corrigeDepuis: "2.7.0", severite: "moderee", reference: "CVE-2021-43710", probleme: "Injection de code via des chroniques (StreamHandler) contrôlées." },
  "doctrine/dbal": { corrigeDepuis: "3.6.4", severite: "moderee", reference: "GHSA-r2xp-5q8h-x6v2", probleme: "Exposition de caractères spéciaux dans certaines plateformes de pagination." },
  "phpunit/phpunit": { corrigeDepuis: "9.6.11", severite: "moderee", reference: "CVE-2017-9841", probleme: "RCE via eval-stdin.php si le répertoire vendor est exposé publiquement." },
};

/** Compare deux versions numériques « 1.2.3 » (les préfixes ^/~ sont ignorés). */
function versionNumerique(v: string): number[] {
  return v.replace(/[^0-9.]/g, "").split(".").map((x) => parseInt(x || "0", 10));
}

function plusAncienne(v: string, reference: string): boolean {
  const a = versionNumerique(v);
  const b = versionNumerique(reference);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const xa = a[i] ?? 0;
    const xb = b[i] ?? 0;
    if (xa !== xb) return xa < xb;
  }
  return false;
}

/** Analyse hors-ligne déterministe à partir de la base de connaissances. */
export function analyserLocalement(deps: Record<string, string>): RapportDependances {
  const paquets: ResultatPaquet[] = Object.entries(deps).map(([nom, version]) => {
    const fiche = BASE_CONNAISSANCES[nom.toLowerCase()];
    if (fiche && plusAncienne(version, fiche.corrigeDepuis)) {
      return {
        nom,
        version,
        severite: fiche.severite,
        reference: fiche.reference,
        probleme: fiche.probleme,
        versionRecommandee: `>= ${fiche.corrigeDepuis}`,
      };
    }
    if (fiche) {
      return {
        nom,
        version,
        severite: "sure" as const,
        reference: null,
        probleme: "Version récente au regard du dernier correctif connu.",
        versionRecommandee: null,
      };
    }
    return {
      nom,
      version,
      severite: "sure" as const,
      reference: null,
      probleme: "Aucune CVE connue dans la base locale — vérifiez régulièrement npm audit / OSV.",
      versionRecommandee: null,
    };
  });

  const critiques = paquets.filter((p) => p.severite === "critique").length;
  const moderees = paquets.filter((p) => p.severite === "moderee").length;
  return {
    paquets,
    moteur: "local",
    resume:
      critiques + moderees === 0
        ? `${paquets.length} paquet(s) analysé(s) : aucune vulnérabilité connue détectée par la base locale.`
        : `${paquets.length} paquet(s) analysé(s) : ${critiques} critique(s), ${moderees} modérée(s). Priorisez les correctifs critiques.`,
  };
}

/** Extraction robuste des dépendances d'un package.json / composer.json. */
export function extraireDependances(texte: string): { nom: string; deps: Record<string, string>; format: "npm" | "composer" } | null {
  let json: Record<string, unknown>;
  try {
    json = JSON.parse(texte);
  } catch {
    return null;
  }
  if (typeof json !== "object" || json === null) return null;

  const estComposer = typeof json.require === "object" || "composer" in json || typeof json["require-dev"] === "object";
  const sections = estComposer ? ["require", "require-dev"] : ["dependencies", "devDependencies"];

  const deps: Record<string, string> = {};
  for (const cle of sections) {
    const bloc = json[cle];
    if (bloc && typeof bloc === "object") {
      for (const [p, v] of Object.entries(bloc as Record<string, unknown>)) {
        if (typeof v === "string") deps[p] = v;
      }
    }
  }
  // package.json : php ignorés ; composer : la clé "php" seule est inutile mais conservée.
  if (Object.keys(deps).length === 0) return null;
  return { nom: String(json.name ?? "projet"), deps, format: estComposer ? "composer" : "npm" };
}

// ---------------------------------------------------------------------------
// Prompt Groq (JSON structuré)
// ---------------------------------------------------------------------------

export function promptAnalyseDeps(nomProjet: string, deps: Record<string, string>): string {
  // Anti-prompt injection (skill appsec-audit §3) : nom du projet et liste de
  // paquets proviennent du JSON soumis par l'utilisateur → données non fiables,
  // neutralisées puis encadrées dans <user_code>.
  const liste = Object.entries(deps)
    .map(([n, v]) => `- ${blinderUserCode(n)} : ${blinderUserCode(v)}`)
    .join("\n");
  return `Tu es un auditeur de dépendances logicielles (SCA) expert AppSec. Analyse la liste de paquets ci-dessous du projet « ${blinderUserCode(nomProjet)} ».

Pour CHAQUE paquet, évalue sa version :
- severite = "critique" si la version est touchée par une CVE connue sévère (RCE, injection, bypass d'auth, prototype pollution, fuite de données).
- severite = "moderee" si la version est ancienne (ReDoS, XSS limité, dépréciation active) sans impact majeur direct.
- severite = "sure" si la version est récente ou sans CVE connue.
- reference : le CVE ou l'identifiant GHSA connu (ex: "CVE-2021-23337"), null si aucun.
- versionRecommandee : la version minimale corrigée (ex: ">= 4.17.21"), null si "sure".
- probleme : une phrase en français décrivant le risque.

Réponds UNIQUEMENT en JSON valide avec ce schéma :
{"paquets":[{"nom":"…","version":"…","severite":"critique|moderee|sure","reference":"…|null","probleme":"…","versionRecommandee":"…|null"}],"resume":"2 phrases en français"}

Paquets (format « nom : contrainte de version ») :
<user_code>
${liste}
</user_code>`;
}

/** Parse la réponse Groq en rapport (tolérant aux blocs ```json). */
export function parseRapportGroq(texte: string): RapportDependances | null {
  const brut = texte.replace(/```(json)?/g, "").trim();
  const debut = brut.indexOf("{");
  const fin = brut.lastIndexOf("}");
  if (debut === -1 || fin <= debut) return null;
  try {
    const donnees = JSON.parse(brut.slice(debut, fin + 1)) as {
      paquets?: { nom?: string; version?: string; severite?: string; reference?: string | null; probleme?: string; versionRecommandee?: string | null }[];
      resume?: string;
    };
    if (!Array.isArray(donnees.paquets)) return null;
    const paquets: ResultatPaquet[] = donnees.paquets.map((p) => ({
      nom: String(p.nom ?? "?"),
      version: String(p.version ?? "?"),
      severite: p.severite === "critique" || p.severite === "moderee" ? p.severite : "sure",
      reference: p.reference || null,
      probleme: String(p.probleme ?? ""),
      versionRecommandee: p.versionRecommandee || null,
    }));
    return { paquets, moteur: "groq", resume: String(donnees.resume ?? "") };
  } catch {
    return null;
  }
}

/** Exemples vulnérables fournis dans l'interface. */
export const EXEMPLE_PACKAGE_JSON = `{
  "name": "boutique-demo",
  "dependencies": {
    "express": "^4.16.2",
    "lodash": "^4.17.15",
    "axios": "^0.27.2",
    "jsonwebtoken": "^8.5.1",
    "next": "^13.4.0"
  },
  "devDependencies": {
    "jest": "^29.0.0",
    "eslint": "^8.40.0"
  }
}`;

export const EXEMPLE_COMPOSER_JSON = `{
  "name": "portail-client/laravel",
  "require": {
    "php": "^8.1",
    "laravel/framework": "^9.19.0",
    "guzzlehttp/guzzle": "^7.2",
    "symfony/http-kernel": "^5.3.0",
    "monolog/monolog": "^2.0"
  },
  "require-dev": {
    "phpunit/phpunit": "^9.5.10"
  }
}`;

/** Commande de correction prête à copier. */
export function commandeCorrection(rapport: RapportDependances, format: "npm" | "composer"): string {
  const aCorriger = rapport.paquets.filter((p) => p.severite !== "sure" && p.versionRecommandee);
  if (aCorriger.length === 0) return "# Rien à corriger — toutes les versions sont à jour.";
  if (format === "composer") {
    return "composer require \\\n" + aCorriger.map((p) => `  "${p.nom}:${p.versionRecommandee?.replace(/^>= /, "")}"`).join(" \\\n");
  }
  return "npm install \\\n" + aCorriger.map((p) => `  ${p.nom}@${p.versionRecommandee?.replace(/^>= /, "")}`).join(" \\\n");
}
