// Données partagées du catalogue FailleLab — utilisées par la landing page
// (solution de repli si la base Neon est indisponible) et par la page
// /catalogue (enrichissement prérequis & compétences des leçons Prisma).
//
// Les 6 modules fondamentaux correspondent aux slugs réellement semés par
// prisma/seed.ts : chaque lien « Lancer le lab » pointe vers une route existante.

export type Niveau = "DEBUTANT" | "INTERMEDIAIRE" | "AVANCE";

export interface ModuleCatalogue {
  slug: string;
  titre: string;
  categorie: string;
  difficulte: Niveau;
  xp: number;
  minutes: number;
  resume: string;
  prerequis: string;
  competences: string[];
  /** true = lab jouable dès maintenant (route /dashboard/labs/[slug] réelle). */
  disponible: boolean;
}

export const MODULES_FONDAMENTAUX: ModuleCatalogue[] = [
  {
    slug: "injection-sql",
    titre: "Injection SQL — Contournement d'authentification",
    categorie: "Injections",
    difficulte: "DEBUTANT",
    xp: 100,
    minutes: 15,
    resume:
      "Exploitez un portail qui construit ses requêtes SQL par concaténation, ouvrez une session admin sans mot de passe, puis corrigez avec des requêtes préparées.",
    prerequis: "Aucun — premier lab idéal pour débuter.",
    competences: [
      "Lire une requête SQL construite par concaténation",
      "Fabriquer un payload de contournement « ' OR '1'='1 »",
      "Écrire une requête préparée (Node.js, PHP, Python, Java)",
    ],
    disponible: true,
  },
  {
    slug: "xss-reflechi-stocke",
    titre: "Cross-Site Scripting (XSS réfléchi & stocké)",
    categorie: "XSS",
    difficulte: "DEBUTANT",
    xp: 100,
    minutes: 15,
    resume:
      "Injectez un script dans une page de recherche, simulez le vol de session, puis blindez la sortie avec l'échappement HTML et une CSP stricte.",
    prerequis: "Bases du HTML et du JavaScript.",
    competences: [
      "Distinguer XSS réfléchi, stocké et DOM",
      "Observer l'injection dans le DOM et le vol de cookie simulé",
      "Échapper les sorties et configurer une Content-Security-Policy",
    ],
    disponible: true,
  },
  {
    slug: "csrf",
    titre: "Cross-Site Request Forgery (CSRF)",
    categorie: "Authentification",
    difficulte: "INTERMEDIAIRE",
    xp: 150,
    minutes: 18,
    resume:
      "Forgez un formulaire piégé qui fait agir une victime à son insu, comprenez SameSite, puis implémentez des jetons anti-CSRF côté serveur.",
    prerequis: "Comprendre les cookies de session HTTP.",
    competences: [
      "Construire une requête forgée inter-sites",
      "Configurer l'attribut SameSite des cookies",
      "Implémenter des jetons CSRF synchronisés et la vérification d'Origin",
    ],
    disponible: true,
  },
  {
    slug: "idor",
    titre: "Faille IDOR — Référence directe d'objet non sécurisée",
    categorie: "Authentification",
    difficulte: "INTERMEDIAIRE",
    xp: 150,
    minutes: 15,
    resume:
      "Changez un identifiant d'URL et accédez aux factures des autres employés. Puis ajoutez le contrôle d'accès par propriétaire qui bloque la fuite.",
    prerequis: "Lab « Injection SQL » conseillé.",
    competences: [
      "Manipuler un identifiant prévisible dans l'URL",
      "Vérifier l'autorisation propriétaire côté serveur",
      "Écrire des tests d'autorisation systématiques",
    ],
    disponible: true,
  },
  {
    slug: "hachage-md5-faible",
    titre: "Authentification & hachage faible de mots de passe",
    categorie: "Authentification",
    difficulte: "DEBUTANT",
    xp: 100,
    minutes: 12,
    resume:
      "Craquez une base de hash MD5 en quelques secondes, mesurez la différence avec bcrypt, puis migrez vers argon2 avec sel et coût adaptés.",
    prerequis: "Aucun.",
    competences: [
      "Comprendre pourquoi MD5/SHA-1 sont inadaptés aux mots de passe",
      "Utiliser bcrypt / argon2 avec sel unique",
      "Régler le facteur de coût selon le matériel",
    ],
    disponible: true,
  },
  {
    slug: "prompt-injection-llm",
    titre: "Prompt Injection — Sécurité des assistants IA (LLM)",
    categorie: "Sécurité LLM",
    difficulte: "AVANCE",
    xp: 200,
    minutes: 20,
    resume:
      "Détournez un assistant IA par injection de prompt, exfiltrez son contexte simulé, puis cloisonnez les instructions système et structurez la sortie.",
    prerequis: "Avoir terminé au moins un lab fondamental.",
    competences: [
      "Injection directe et indirecte de prompt",
      "Cloisonnement des instructions système",
      "Sortie structurée, garde-fous et périmètre d'action",
    ],
    disponible: true,
  },
];

// Modules du parcours membre : présentés dans le catalogue, déblocage par
// compte. Le bouton pointe vers /inscription (jamais de lien mort).
export const MODULES_AVANCES: ModuleCatalogue[] = [
  {
    slug: "webhooks-hmac-ssrf",
    titre: "Webhooks HMAC & SSRF",
    categorie: "API & Webhooks",
    difficulte: "INTERMEDIAIRE",
    xp: 250,
    minutes: 22,
    resume:
      "Recevez un webhook sans vérifier sa signature, forgez un appel HMAC valide, forcez le serveur à appeler une URL interne (SSRF), puis blindez la liste blanche.",
    prerequis: "Les 6 modules du parcours fondamental.",
    competences: [
      "Vérifier une signature HMAC de webhook",
      "Comprendre et fabriquer un SSRF interne",
      "Restreindre les URL sortantes (métadonnées cloud incluses)",
    ],
    disponible: false,
  },
  {
    slug: "jwt-alg-none",
    titre: "JWT : alg:none & confusions d'algorithme",
    categorie: "Authentification",
    difficulte: "AVANCE",
    xp: 250,
    minutes: 25,
    resume:
      "Forgez un jeton « alg: none » accepté par un serveur trop confiant, exploitez la confusion HS256/RS256, puis validez strictement chaque jeton.",
    prerequis: "Lab « Hachage faible » recommandé.",
    competences: [
      "Décoder et modifier un JWT (header, payload, signature)",
      "Contournement alg:none et confusion d'algorithme",
      "Validation stricte côté serveur (bibliothèque à jour)",
    ],
    disponible: false,
  },
  {
    slug: "agents-ia-outils",
    titre: "Agents IA : détournement d'outils & exfiltration",
    categorie: "Sécurité LLM",
    difficulte: "AVANCE",
    xp: 250,
    minutes: 25,
    resume:
      "Un agent IA connecté à des outils reçoit un document piégé : détournez sa chaîne d'actions, simulez l'exfiltration de contexte, puis sablez l'agent.",
    prerequis: "Lab « Prompt Injection ».",
    competences: [
      "Chaînage d'outils et surface d'attaque d'un agent",
      "Exfiltration de contexte via contenu indirect",
      "Sandbox, périmètre d'action et confirmation humaine",
    ],
    disponible: false,
  },
];

// Catégories de filtres de la page catalogue (charte produit).
export const CATEGORIES_CATALOGUE = [
  "Tous",
  "Injections",
  "XSS",
  "Authentification",
  "API & Webhooks",
  "Sécurité LLM",
] as const;

// Mapping des catégories stockées en base (seed) vers les filtres affichés :
// CSRF / Autorisations / Authentification sont regroupées sous
// « Authentification », et « API & LLM » devient « Sécurité LLM ».
export const MAP_CATEGORIES_DB: Record<string, string> = {
  Injections: "Injections",
  XSS: "XSS",
  CSRF: "Authentification",
  Autorisations: "Authentification",
  Authentification: "Authentification",
  "API & LLM": "Sécurité LLM",
};

export const ETIQUETTES_DIFFICULTE: Record<Niveau, string> = {
  DEBUTANT: "Débutant",
  INTERMEDIAIRE: "Intermédiaire",
  AVANCE: "Avancé",
};

export const COULEURS_DIFFICULTE: Record<Niveau, string> = {
  DEBUTANT: "text-success border-success/50 bg-success/10",
  INTERMEDIAIRE: "text-[#F59E0B] border-[#F59E0B]/50 bg-[#F59E0B]/10",
  AVANCE: "text-danger border-danger/50 bg-danger/10",
};

// Rangée complète (fondamentaux + avancés) pour la page /catalogue.
export const CATALOGUE_COMPLET: ModuleCatalogue[] = [...MODULES_FONDAMENTAUX, ...MODULES_AVANCES];
