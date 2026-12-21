// ============================================================
// FailleLab — Registre central des laboratoires (typé, partagé)
// - Source de vérité des métadonnées des 6 labs fondamentaux
//   (mêmes valeurs que prisma/seed.ts → fallback garanti si Neon
//   est indisponible : les cartes s'affichent toujours).
// - Liste des labs avancés (bientôt jouables) pour le catalogue.
// ============================================================

export type NiveauLab = "DEBUTANT" | "INTERMEDIAIRE" | "AVANCE";

export type CategorieFiltre =
  | "Injections"
  | "XSS"
  | "Authentification"
  | "API & Webhooks"
  | "Sécurité LLM";

export interface LabDef {
  /** Slug de la leçon en base (identique à prisma/seed.ts pour les fondamentaux). */
  slug: string;
  titre: string;
  /** Catégorie telle qu'enregistrée en base (affichée telle quelle sur la carte). */
  categorie: string;
  /** Bucket utilisé par les filtres du catalogue public. */
  filtre: CategorieFiltre;
  difficulte: NiveauLab;
  xpReward: number;
  minutes: number;
  resume: string;
  /** Slugs des labs conseillés avant d'aborder celui-ci. */
  prerequis: string[];
  /** Compétences acquises à la fin du lab. */
  competences: string[];
  /** true = leçon complète disponible dans le dashboard (/dashboard/labs/[slug]). */
  enLigne: boolean;
  ordre: number;
}

/** Libellés lisibles des niveaux de difficulté. */
export const LIBELLE_NIVEAU: Record<NiveauLab, string> = {
  DEBUTANT: "Débutant",
  INTERMEDIAIRE: "Intermédiaire",
  AVANCE: "Avancé",
};

/** Classes Tailwind (aplats purs, aucun dégradé) des badges de difficulté. */
export const CLASSE_NIVEAU: Record<NiveauLab, string> = {
  DEBUTANT: "text-success border-success/50 bg-success/10",
  INTERMEDIAIRE: "text-[#F59E0B] border-[#F59E0B]/50 bg-[#F59E0B]/10",
  AVANCE: "text-danger border-danger/50 bg-danger/10",
};

/** Filtres de catégorie affichés sur la page /catalogue. */
export const CATEGORIES_FILTRE: CategorieFiltre[] = [
  "Injections",
  "XSS",
  "Authentification",
  "API & Webhooks",
  "Sécurité LLM",
];

/** Filtres de difficulté affichés sur la page /catalogue. */
export const NIVEAUX_FILTRE: NiveauLab[] = ["DEBUTANT", "INTERMEDIAIRE", "AVANCE"];

// ------------------------------------------------------------
// Les 6 modules fondamentaux — fallback « en dur » garanti.
// Valeurs alignées au byte près avec prisma/data/lecon-*.ts.
// ------------------------------------------------------------
export const LABS_FONDAMENTAUX: LabDef[] = [
  {
    slug: "injection-sql",
    titre: "Injection SQL — Contournement d'authentification",
    categorie: "Injections",
    filtre: "Injections",
    difficulte: "DEBUTANT",
    xpReward: 100,
    minutes: 15,
    resume:
      "Contournez l'authentification du portail intranet d'Orion Corp avec une injection SQL classique, puis blindez le code avec des requêtes préparées.",
    prerequis: [],
    competences: [
      "Comprendre la concaténation de requêtes SQL",
      "Construire un payload `' OR '1'='1`",
      "Corriger avec des requêtes préparées (Node.js, PHP, Python, Java)",
    ],
    enLigne: true,
    ordre: 1,
  },
  {
    slug: "xss-reflechi-stocke",
    titre: "Cross-Site Scripting (XSS réfléchi & stocké)",
    categorie: "XSS",
    filtre: "XSS",
    difficulte: "DEBUTANT",
    xpReward: 100,
    minutes: 15,
    resume:
      "Injectez un script malveillant dans les commentaires d'un blog tech, volez le cookie de session d'un lecteur, puis corrigez avec l'échappement HTML et une CSP.",
    prerequis: [],
    competences: [
      "Différencier XSS réfléchi et stocké",
      "Simuler un vol de cookie de session",
      "Échapper le HTML et écrire une politique CSP",
    ],
    enLigne: true,
    ordre: 2,
  },
  {
    slug: "csrf",
    titre: "Cross-Site Request Forgery (CSRF)",
    categorie: "CSRF",
    filtre: "Authentification",
    difficulte: "INTERMEDIAIRE",
    xpReward: 150,
    minutes: 18,
    resume:
      "Faites exécuter un virement bancaire à l'insu d'un client via un faux questionnaire, puis corrigez avec un jeton anti-CSRF et des cookies SameSite.",
    prerequis: ["injection-sql"],
    competences: [
      "Comprendre l'envoi automatique des cookies de session",
      "Fabriquer un formulaire caché intersite",
      "Ajouter jetons anti-CSRF et cookies SameSite",
    ],
    enLigne: true,
    ordre: 3,
  },
  {
    slug: "idor",
    titre: "Faille IDOR — Référence directe d'objet non sécurisée",
    categorie: "Autorisations",
    filtre: "Authentification",
    difficulte: "INTERMEDIAIRE",
    xpReward: 150,
    minutes: 15,
    resume:
      "Changez un simple numéro dans l'URL du portail de factures pour lire les documents d'un autre client, puis ajoutez le contrôle d'autorisation manquant côté serveur.",
    prerequis: ["injection-sql"],
    competences: [
      "Repérer un identifiant d'objet manipulable dans l'URL",
      "Énumérer des ressources sans autorisation",
      "Vérifier la propriété de la ressource côté serveur",
    ],
    enLigne: true,
    ordre: 4,
  },
  {
    slug: "hachage-md5-faible",
    titre: "Authentification & hachage faible de mots de passe",
    categorie: "Authentification",
    filtre: "Authentification",
    difficulte: "DEBUTANT",
    xpReward: 100,
    minutes: 12,
    resume:
      "Exploitez la fuite d'une table users hachée en MD5 : cassez les mots de passe instantanément avec une table arc-en-ciel simulée, puis implémentez bcrypt.",
    prerequis: [],
    competences: [
      "Comprendre la différence MD5 / bcrypt",
      "Casser un hash sans sel avec une table arc-en-ciel simulée",
      "Implémenter bcrypt avec un coût adapté",
    ],
    enLigne: true,
    ordre: 5,
  },
  {
    slug: "prompt-injection-llm",
    titre: "Prompt Injection — Sécurité des assistants IA (LLM)",
    categorie: "API & LLM",
    filtre: "Sécurité LLM",
    difficulte: "AVANCE",
    xpReward: 200,
    minutes: 20,
    resume:
      "Manipulez le chatbot de support d'InfoTech pour lui faire divulguer son code promo confidentiel par injection d'instructions, puis séparez strictement les contextes.",
    prerequis: ["xss-reflechi-stocke"],
    competences: [
      "Comprendre la confusion instructions / données d'un LLM",
      "Construire une injection d'instructions en plusieurs étapes",
      "Séparer contextes système et utilisateur, ajouter des garde-fous",
    ],
    enLigne: true,
    ordre: 6,
  },
];

// ------------------------------------------------------------
// Labs avancés — affichés au catalogue (ouverture progressive).
// ------------------------------------------------------------
export const LABS_AVANCES: LabDef[] = [
  {
    slug: "webhooks-hmac-ssrf",
    titre: "Webhooks HMAC & SSRF — Signature et validation d'URL",
    categorie: "API & Webhooks",
    filtre: "API & Webhooks",
    difficulte: "AVANCE",
    xpReward: 250,
    minutes: 25,
    resume:
      "Usurpez un webhook mal vérifié, forcez le serveur à appeler une URL interne (SSRF), puis sécurisez avec une signature HMAC et une liste blanche d'hôtes.",
    prerequis: ["csrf", "idor"],
    competences: [
      "Vérifier une signature HMAC côté récepteur",
      "Comprendre une SSRF et les adresses internes exposées",
      "Construire une liste blanche d'hôtes et bloquer les IP privées",
    ],
    enLigne: false,
    ordre: 7,
  },
  {
    slug: "injection-nosql",
    titre: "Injection NoSQL — Contournement d'opérateurs MongoDB",
    categorie: "Injections",
    filtre: "Injections",
    difficulte: "INTERMEDIAIRE",
    xpReward: 200,
    minutes: 20,
    resume:
      "Passez un objet JSON au lieu d'une chaîne dans un formulaire et transformez une comparaison d'égalité en opérateur $ne, puis validez l'entrée côté serveur.",
    prerequis: ["injection-sql"],
    competences: [
      "Comprendre les différences d'injection SQL vs NoSQL",
      "Exploiter les opérateurs $ne / $gt d'un driver MongoDB",
      "Valider le type et le contenu des entrées avec un schéma",
    ],
    enLigne: false,
    ordre: 8,
  },
  {
    slug: "jwt-alg-none",
    titre: "JWT mal configurés — attaque alg:none et secrets faibles",
    categorie: "Authentification",
    filtre: "Authentification",
    difficulte: "INTERMEDIAIRE",
    xpReward: 200,
    minutes: 18,
    resume:
      "Forgiez un jeton signé « sans algorithme » pour vous attribuer un rôle ADMIN, puis corrigez la vérification de signature et la liste d'algorithmes acceptés.",
    prerequis: ["hachage-md5-faible"],
    competences: [
      "Lire l'en-tête, le payload et la signature d'un JWT",
      "Exploiter alg:none et un secret faible",
      "Épingler l'algorithme côté serveur et choisir un secret robuste",
    ],
    enLigne: false,
    ordre: 9,
  },
  {
    slug: "guardrails-llm",
    titre: "Sécurité LLM — Injection indirecte & garde-fous de sortie",
    categorie: "Sécurité LLM",
    filtre: "Sécurité LLM",
    difficulte: "AVANCE",
    xpReward: 250,
    minutes: 25,
    resume:
      "Cachez une instruction dans un document lu par l'assistant IA d'une entreprise pour déclencher une exfiltration simulée, puis cloisonnez les sources et filtrez les sorties.",
    prerequis: ["prompt-injection-llm"],
    competences: [
      "Comprendre l'injection indirecte via des documents ingérés",
      "Marquer et cloisonner les contenus non fiables",
      "Filtrer les sorties du modèle avant restitution",
    ],
    enLigne: false,
    ordre: 10,
  },
];

export const TOUS_LES_LABS: LabDef[] = [...LABS_FONDAMENTAUX, ...LABS_AVANCES];

// ------------------------------------------------------------
// Fusion base de données ↔ registre (fallback garanti).
// ------------------------------------------------------------

/** Projection minimale d'une leçon lue depuis Neon (select Prisma). */
export interface LeconBdd {
  slug: string;
  title: string;
  category: string;
  difficulty: string;
  xpReward: number;
  estimatedMinutes: number;
  summary: string;
}

function devinerFiltre(categorie: string): CategorieFiltre {
  const c = categorie.toLowerCase();
  if (c.includes("llm") || c.includes("ia") || c.includes("prompt")) return "Sécurité LLM";
  if (c.includes("xss") || c.includes("script")) return "XSS";
  if (c.includes("injection") || c.includes("sql") || c.includes("nosql")) return "Injections";
  if (c.includes("webhook") || c.includes("api")) return "API & Webhooks";
  return "Authentification";
}

/**
 * Fusionne les leçons renvoyées par Neon avec le registre en dur :
 * - chaque leçon en base hérite des prerequis / compétences du registre ;
 * - chaque lab du registre absent de la base reste affiché (fallback).
 * Résultat trié par ordre pédagogique, typé et complet en toutes circonstances.
 */
export function fusionnerLabs(leconsBdd: LeconBdd[]): LabDef[] {
  const parSlug = new Map(TOUS_LES_LABS.map((l) => [l.slug, l]));
  const fusionnees: LabDef[] = leconsBdd.map((lecon) => {
    const registre = parSlug.get(lecon.slug);
    const difficulte =
      lecon.difficulty === "DEBUTANT" || lecon.difficulty === "INTERMEDIAIRE" || lecon.difficulty === "AVANCE"
        ? (lecon.difficulty as NiveauLab)
        : "INTERMEDIAIRE";
    return {
      slug: lecon.slug,
      titre: lecon.title,
      categorie: lecon.category,
      filtre: registre?.filtre ?? devinerFiltre(lecon.category),
      difficulte,
      xpReward: lecon.xpReward,
      minutes: lecon.estimatedMinutes,
      resume: lecon.summary,
      prerequis: registre?.prerequis ?? [],
      competences: registre?.competences ?? [],
      enLigne: registre?.enLigne ?? true,
      ordre: registre?.ordre ?? 99,
    };
  });

  const slugsBdd = new Set(fusionnees.map((l) => l.slug));
  const ajoutesRegistre = TOUS_LES_LABS.filter((l) => !slugsBdd.has(l.slug));
  return [...fusionnees, ...ajoutesRegistre].sort((a, b) => a.ordre - b.ordre);
}
