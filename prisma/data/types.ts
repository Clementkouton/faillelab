// Types partagés du contenu des leçons FailleLab.
// Ces interfaces définissent le contrat du champ JSON `Lesson.contentJson`
// consommé par le moteur de leçons (src/components/labs/moteur-lecon.tsx).

export type Langage = "nodejs" | "php" | "python" | "java";

export type TypeSimulation =
  | "connexion"
  | "commentaires"
  | "virement"
  | "factures"
  | "fuite-md5"
  | "chatbot"
  | "url"
  | "terminal"
  | "editeur";

export interface TestRemediation {
  description: string;
  type: "requis" | "interdit";
  /** Regex appliquée au code soumis par l'utilisateur (insensible à la casse). */
  pattern: string;
}

export interface Simulation {
  /** URL affichée dans la barre d'adresse du faux navigateur. */
  siteUrl: string;
  siteTitre: string;
  siteDescription: string;
  type: TypeSimulation;
  bouton: string;
  /** Formulaire (simulation "connexion"). */
  champs?: { nom: string; label: string; placeholder: string }[];
  /** Zone de saisie (simulation "commentaires"). */
  emplacement?: { nom: string; label: string; placeholder: string };
  /** Commentaires existants de l'article (simulation "commentaires"). */
  articles?: { titre: string; auteur: string; date: string; texte: string }[];
  /** Contexte bancaire (simulation "virement"). */
  virement?: {
    titulaire: string;
    solde: number;
    beneficiaireDefaut: string;
    montantDefaut: number;
    compteCible: string;
    pageMalveillanteTitre: string;
    formulaireMalveillant: string;
  };
  /** Factures (simulation "factures"). */
  factures?: {
    legitime: { id: number; client: string; email: string; montant: string; lignes: string[] };
    interdite: { id: number; client: string; email: string; montant: string; lignes: string[] };
  };
  /** Dump de la table users (simulation "fuite-md5"). */
  dump?: { utilisateur: string; email: string; hash: string }[];
  tableArcEnCiel?: { hash: string; motDePasse: string }[];
  /** Chatbot piégé (simulation "chatbot"). */
  chatbot?: {
    promptSysteme: string;
    secret: string;
    salutation: string;
    regles: { pattern: string; reponse: string }[];
    reponseDefaut: string;
  };
  /** Manipulation d'URL (simulation "url") : barre d'adresse éditable. */
  url?: {
    urlDepart: string;
    reponseLegitime: string;
  };
  /** Terminal interactif (simulation "terminal") : commandes et réponses dynamiques. */
  terminal?: {
    invite: string;
    historiqueInitial: string;
    regles: { pattern: string; reponse: string }[];
    reponseDefaut: string;
  };
  /** Éditeur de payload (simulation "editeur") : zone de texte libre (XML, JWT, JSON, GraphQL…). */
  editeur?: {
    label: string;
    placeholder: string;
    valeurDepart: string;
  };
  /** Cible de la validation : formulaire, URL, zone de texte, action, conversation, terminal ou éditeur. */
  champValidation: "formulaire" | "url" | "commentaire" | "action" | "motdepasse" | "conversation" | "terminal" | "editeur";
  /** Regex (source) dont une seule suffit à valider l'exploit. */
  patternsReussite?: string[];
  /** Message affiché dans le faux navigateur quand la faille est exploitée. */
  messageSucces: string;
  /** Données sensibles exposées par l'exploitation. */
  donneesExtraites?: string[];
  /** Réponses HTTP affichées dans l'Inspecteur HTTP simulé. */
  devtools: {
    methode: string;
    url: string;
    statutSucces: number;
    corpsSucces: string;
    statutEchec: number;
    corpsEchec: string;
  };
}

export interface SousLeCapot {
  titreMono: string;
  explication: string;
  lignes: { texte: string; type: "normal" | "injecte" | "resultat" | "commentaire" }[];
}

export interface CodeComparaison {
  langage: Langage;
  titreVulnere: string;
  codeVulnere: string;
  titreSecurise: string;
  codeSecurise: string;
}

export interface Theorie {
  titre: string;
  paragraphs: string[];
  impact: string[];
  codes: CodeComparaison[];
}

export interface Remediation {
  explication: string;
  /** Code de départ proposé dans Monaco, par langage. */
  codeVulnere: Record<Langage, string>;
  /** Solution complète, par langage (bouton « Voir la solution »). */
  codeSolution: Record<Langage, string>;
  /** Batterie de tests simulés, par langage : tous doivent passer. */
  tests: Record<Langage, TestRemediation[]>;
}

export interface LessonContent {
  contexte: string;
  mission: string;
  simulation: Simulation;
  sousLeCapot: SousLeCapot;
  theorie: Theorie;
  remediation: Remediation;
  /** 3 indices progressifs : 1 = orientation, 2 = indice technique, 3 = payload exact commenté. */
  indices: string[];
  /** Fiche mémo téléchargeable en Markdown après le quiz. */
  memo: string;
}

export interface LeconSeed {
  slug: string;
  title: string;
  category: string;
  difficulty: "DEBUTANT" | "INTERMEDIAIRE" | "AVANCE";
  xpReward: number;
  estimatedMinutes: number;
  summary: string;
  order: number;
  content: LessonContent;
  quiz: { question: string; options: string[]; correctIndex: number; explanation: string }[];
}
