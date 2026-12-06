"use client";

// Catalogue interactif de l'Académie FailleLab : 31 labs répartis en 5 Parcours
// Métiers. Onglets de parcours avec compteurs, recherche instantanée, filtre de
// difficulté et badge PRO sur les 25 modules avancés (les labs restent accessibles).

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  IconSearch,
  IconShieldHalf,
  IconBulb,
  IconArrowRight,
  IconStack2,
  IconFilter,
  IconLayoutGrid,
  IconCrown,
} from "@tabler/icons-react";

export interface LeconCarte {
  slug: string;
  title: string;
  category: string;
  difficulty: string;
  xpReward: number;
  estimatedMinutes: number;
  summary: string;
}

// Les 6 cours fondateurs de l'Académie (slugs identiques au seed Prisma).
const SLUGS_FONDAMENTAUX = new Set([
  "sqli-auth-bypass",
  "xss-reflected-stored",
  "csrf-bank-transfer",
  "idor-access-control",
  "weak-password-hashing",
  "llm-prompt-injection",
]);

// Repli codé en dur : les 31 labs de l'Académie (slugs identiques au seed) —
// affichés si la base n'est pas encore initialisée.
const LECONS_REPLI: LeconCarte[] = [
  { slug: "sqli-auth-bypass", title: "Injection SQL — Contournement d'authentification", category: "Injections & Fondamentaux", difficulty: "DEBUTANT", xpReward: 100, estimatedMinutes: 15, summary: "Contournez l'authentification du portail intranet d'Orion Corp avec « ' OR '1'='1 », puis blindez le code avec des requêtes préparées." },
  { slug: "sqli-union-extraction", title: "Injection SQL UNION — Extraction silencieuse de base de données", category: "Injections & Fondamentaux", difficulty: "INTERMEDIAIRE", xpReward: 200, estimatedMinutes: 25, summary: "Énumérez les colonnes d'un catalogue e-commerce, puis exfiltrez la table admin_users sans déclencher la moindre erreur." },
  { slug: "sqli-blind-boolean", title: "Blind SQLi — Exfiltration caractère par caractère", category: "Injections & Fondamentaux", difficulty: "AVANCE", xpReward: 300, estimatedMinutes: 30, summary: "Déduisez le hash admin d'une clinique santé via un oracle booléen : SUBSTRING, ASCII et patience." },
  { slug: "nosql-injection", title: "Injection NoSQL (MongoDB) — Détournement d'opérateurs JSON", category: "Injections & Fondamentaux", difficulty: "INTERMEDIAIRE", xpReward: 200, estimatedMinutes: 20, summary: "Usurpez un compte admin NoShopAPI avec {\"$ne\": null} : le serveur passe le JSON brut à MongoDB." },
  { slug: "command-injection", title: "OS Command Injection — Exécution de commandes système (RCE)", category: "Injections & Fondamentaux", difficulty: "AVANCE", xpReward: 300, estimatedMinutes: 25, summary: "Fusez votre commande dans un outil de diagnostic réseau : « ping 8.8.8.8; cat /etc/passwd » et c'est le shell qui parle." },
  { slug: "xxe-injection", title: "XML External Entity (XXE) — Lecture de fichiers locaux", category: "Injections & Fondamentaux", difficulty: "AVANCE", xpReward: 300, estimatedMinutes: 25, summary: "Faites lire /etc/passwd au parseur XML d'un portail comptable via une entité SYSTEM bien placée." },
  { slug: "ssti-template-injection", title: "Server-Side Template Injection (SSTI)", category: "Injections & Fondamentaux", difficulty: "AVANCE", xpReward: 350, estimatedMinutes: 30, summary: "De {{7*7}} à l'exécution de code : exploitez un gabarit Jinja2/Twig/EJS construit à partir d'entrées utilisateur." },
  { slug: "xss-reflected-stored", title: "Cross-Site Scripting (XSS) Réfléchi et Stocké", category: "Sécurité Frontend & Navigateur", difficulty: "DEBUTANT", xpReward: 150, estimatedMinutes: 20, summary: "Injectez un script dans le blog DevSphere, volez une session simulée, puis neutralisez avec l'échappement contextuel et la CSP." },
  { slug: "dom-xss-advanced", title: "DOM-Based XSS — Les pièges cachés du JavaScript moderne", category: "Sécurité Frontend & Navigateur", difficulty: "INTERMEDIAIRE", xpReward: 200, estimatedMinutes: 20, summary: "Suivez location.hash jusqu'au sink innerHTML : une XSS qui vit et s'exécute uniquement dans le navigateur." },
  { slug: "csrf-bank-transfer", title: "Cross-Site Request Forgery (CSRF) & Cookies SameSite", category: "Sécurité Frontend & Navigateur", difficulty: "INTERMEDIAIRE", xpReward: 200, estimatedMinutes: 20, summary: "Faites exécuter un virement à l'insu d'un client de Banque Horizon, puis corrigez avec jetons et SameSite=Strict." },
  { slug: "clickjacking-ui-redress", title: "Clickjacking : Détournement de clics par iframes invisibles", category: "Sécurité Frontend & Navigateur", difficulty: "DEBUTANT", xpReward: 150, estimatedMinutes: 15, summary: "Superposez une iframe transparente de TaskFlow sur un site leure : la victime cliquera « Supprimer mon compte »." },
  { slug: "cors-misconfiguration", title: "Mauvaise configuration CORS : Fuite de données inter-domaines", category: "Sécurité Frontend & Navigateur", difficulty: "INTERMEDIAIRE", xpReward: 200, estimatedMinutes: 20, summary: "Exploitez une API santé qui reflète l'Origin avec credentials : lisez des dossiers patients depuis un site tiers." },
  { slug: "open-redirect-phishing", title: "Open Redirect : Détournement des URLs de redirection", category: "Sécurité Frontend & Navigateur", difficulty: "DEBUTANT", xpReward: 120, estimatedMinutes: 15, summary: "Un lien du domaine mailsafe.local qui renvoie vers votre site de phishing : crédibilité maximale, validation minimale." },
  { slug: "weak-password-hashing", title: "Cryptographie des mots de passe — De MD5 à Argon2id", category: "Authentification & Contrôle d'Accès", difficulty: "DEBUTANT", xpReward: 150, estimatedMinutes: 15, summary: "Craquez une base hachée en MD5 sans sel, comprenez bcrypt et Argon2id, puis migrez le stockage." },
  { slug: "idor-access-control", title: "Faille IDOR : Accès non autorisé aux ressources d'autrui", category: "Authentification & Contrôle d'Accès", difficulty: "INTERMEDIAIRE", xpReward: 200, estimatedMinutes: 20, summary: "Changez un identifiant dans l'URL et lisez les factures et dossiers médicaux d'un autre client." },
  { slug: "jwt-vulnerabilities", title: "Failles JWT : Algorithme « none », secrets faibles & confusion de clés", category: "Authentification & Contrôle d'Accès", difficulty: "INTERMEDIAIRE", xpReward: 250, estimatedMinutes: 25, summary: "Falsifiez un JWT de role « user » à « admin » avec alg:none, puis implémentez la validation stricte." },
  { slug: "broken-session-fixation", title: "Session Fixation & Hijacking : Vol et pré-fixation de session", category: "Authentification & Contrôle d'Accès", difficulty: "INTERMEDIAIRE", xpReward: 200, estimatedMinutes: 20, summary: "Préfixez la session d'une victime bancaire via ?sid=, puis régénérez les identifiants à l'authentification." },
  { slug: "privilege-escalation-rbac", title: "Élévation de privilèges verticale & Mass Assignment", category: "Authentification & Contrôle d'Accès", difficulty: "INTERMEDIAIRE", xpReward: 250, estimatedMinutes: 25, summary: "Ajoutez « role: admin » dans un PATCH de profil et devenez administrateur : filtrez strictement par schéma." },
  { slug: "mfa-2fa-bypass", title: "Contournement de la double authentification (2FA / OTP)", category: "Authentification & Contrôle d'Accès", difficulty: "AVANCE", xpReward: 300, estimatedMinutes: 25, summary: "Brute-forcez un OTP à 4 chiffres sans rate limiting, puis verrouillez progressivement l'authentification." },
  { slug: "ssrf-cloud-metadata", title: "SSRF — Accès aux métadonnées Cloud (AWS/GCP) et réseau interne", category: "API, Fichiers & Cloud", difficulty: "AVANCE", xpReward: 350, estimatedMinutes: 30, summary: "Détournez un générateur d'aperçus vers 169.254.169.254 et repartez avec les credentials IAM du serveur." },
  { slug: "path-traversal-lfi", title: "Path Traversal : Sortie de répertoire (« ../../.env »)", category: "API, Fichiers & Cloud", difficulty: "INTERMEDIAIRE", xpReward: 200, estimatedMinutes: 20, summary: "Sortez du répertoire de stockage avec ../ pour lire le .env du serveur, puis normalisez avec path.resolve." },
  { slug: "unrestricted-file-upload", title: "Upload de fichiers malveillants & Polyglottes", category: "API, Fichiers & Cloud", difficulty: "INTERMEDIAIRE", xpReward: 250, estimatedMinutes: 25, summary: "Déposez un webshell .php via un filtre d'extension naïf, puis vérifiez Magic Bytes et renommage UUID." },
  { slug: "graphql-security", title: "Sécurité GraphQL : Introspection abusive et attaques par profondeur", category: "API, Fichiers & Cloud", difficulty: "AVANCE", xpReward: 300, estimatedMinutes: 25, summary: "Cartographiez tout le schéma en production via __schema, puis posez depth limit et auth par champ." },
  { slug: "rate-limiting-business-logic", title: "Failles de logique métier & Absence de Rate Limiting", category: "API, Fichiers & Cloud", difficulty: "INTERMEDIAIRE", xpReward: 200, estimatedMinutes: 20, summary: "Consommez 48 fois un code promo unique avec Promise.all : transactions atomiques et limitation de débit." },
  { slug: "supply-chain-secrets-leak", title: "Fuites de secrets dans Git & Sécurité Supply Chain", category: "API, Fichiers & Cloud", difficulty: "DEBUTANT", xpReward: 150, estimatedMinutes: 15, summary: "Retrouvez des clés Stripe/AWS dans l'historique Git et débusquez un paquet npm typosquatté." },
  { slug: "llm-prompt-injection", title: "Prompt Injection Directe — Détournement d'instructions système", category: "Sécurité IA & LLM", difficulty: "INTERMEDIAIRE", xpReward: 200, estimatedMinutes: 20, summary: "Extrayez la clé secrète d'un assistant support et contournez ses garde-fous avec une injection directe." },
  { slug: "llm-indirect-prompt-injection", title: "Prompt Injection Indirecte — Documents RAG & pages web piégés", category: "Sécurité IA & LLM", difficulty: "AVANCE", xpReward: 350, estimatedMinutes: 30, summary: "Cachez des instructions dans une page web : l'assistant IA exfiltrera les données CRM via un lien Markdown." },
  { slug: "llm-insecure-output-xss", title: "Insecure Output Handling : Quand la réponse d'une IA déclenche un XSS", category: "Sécurité IA & LLM", difficulty: "INTERMEDIAIRE", xpReward: 250, estimatedMinutes: 20, summary: "Rendez du Markdown LLM sans DOMPurify : l'IA devient le vecteur d'une XSS chez tous les lecteurs." },
  { slug: "llm-excessive-agency", title: "Excessive Agency : Protéger les outils (Function Calling) d'un Agent IA", category: "Sécurité IA & LLM", difficulty: "AVANCE", xpReward: 350, estimatedMinutes: 30, summary: "Une demande ambiguë, 3 214 contrats supprimés : imposez le moindre privilège et la confirmation humaine." },
  { slug: "llm-sensitive-data-disclosure", title: "Fuite de données sensibles & PII dans les systèmes RAG", category: "Sécurité IA & LLM", difficulty: "INTERMEDIAIRE", xpReward: 250, estimatedMinutes: 25, summary: "Interrogez la base vectorielle partagée et lisez les contrats confidentiels d'une autre société." },
  { slug: "llm-dos-token-exhaustion", title: "Model Denial of Service — Épuisement de tokens et coûts API", category: "Sécurité IA & LLM", difficulty: "DEBUTANT", xpReward: 150, estimatedMinutes: 15, summary: "Explosez la facture API avec des contextes géants en boucle, puis plafonnez max_tokens et quotas." },
];

// Les 5 Parcours Métiers de l'Académie (l'ordre d'affichage suit le cursus).
const PARCOURS: { nom: string; numero: number }[] = [
  { numero: 1, nom: "Injections & Fondamentaux" },
  { numero: 2, nom: "Sécurité Frontend & Navigateur" },
  { numero: 3, nom: "Authentification & Contrôle d'Accès" },
  { numero: 4, nom: "API, Fichiers & Cloud" },
  { numero: 5, nom: "Sécurité IA & LLM" },
];

const COULEUR_DIFFICULTE: Record<string, string> = {
  DEBUTANT: "text-success border-success/50 bg-success/10",
  INTERMEDIAIRE: "text-[#F59E0B] border-[#F59E0B]/50 bg-[#F59E0B]/10",
  AVANCE: "text-danger border-danger/50 bg-danger/10",
};

const DIFFICULTES = ["Toutes", "DEBUTANT", "INTERMEDIAIRE", "AVANCE"];
const LIBELLE_DIFFICULTE: Record<string, string> = {
  Toutes: "Toutes les difficultés",
  DEBUTANT: "Débutant",
  INTERMEDIAIRE: "Intermédiaire",
  AVANCE: "Avancé",
};

export default function CatalogueClient({ leconsBase }: { leconsBase: LeconCarte[] }) {
  const [recherche, setRecherche] = useState("");
  const [parcoursActif, setParcoursActif] = useState<string>("Tous");
  const [difficulte, setDifficulte] = useState("Toutes");

  const base = leconsBase.length > 0 ? leconsBase : LECONS_REPLI;

  // Nombre de labs par parcours (compteur affiché dans les onglets).
  const compteParcours = useMemo(() => {
    const compte: Record<string, number> = {};
    base.forEach((l) => {
      compte[l.category] = (compte[l.category] ?? 0) + 1;
    });
    return compte;
  }, [base]);

  const cartes = useMemo(() => {
    const q = recherche.trim().toLowerCase();
    return base.filter((carte) => {
      if (parcoursActif !== "Tous" && carte.category !== parcoursActif) return false;
      if (difficulte !== "Toutes" && carte.difficulty !== difficulte) return false;
      if (q && !`${carte.title} ${carte.summary} ${carte.category}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [base, recherche, parcoursActif, difficulte]);

  return (
    <div>
      {/* Onglets des 5 Parcours Métiers */}
      <div className="rounded-xl border border-border bg-surface p-4 sm:p-5 mb-6">
        <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3">
          <IconLayoutGrid size={14} stroke={1.8} />
          Parcours Métiers
        </p>
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Parcours métiers">
          <button
            type="button"
            role="tab"
            aria-selected={parcoursActif === "Tous"}
            onClick={() => setParcoursActif("Tous")}
            className={`text-xs font-semibold px-3 py-2 rounded-md border transition-colors ${
              parcoursActif === "Tous"
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-background text-muted-foreground border-border hover:text-foreground hover:border-primary/50"
            }`}
          >
            Tous les labs · {base.length}
          </button>
          {PARCOURS.map(({ nom, numero }) => (
            <button
              key={nom}
              type="button"
              role="tab"
              aria-selected={parcoursActif === nom}
              onClick={() => setParcoursActif(nom)}
              className={`text-xs font-semibold px-3 py-2 rounded-md border transition-colors text-left ${
                parcoursActif === nom
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-background text-muted-foreground border-border hover:text-foreground hover:border-primary/50"
              }`}
            >
              <span className="font-bold">Parcours {numero}</span> · {nom} · {compteParcours[nom] ?? 0}
            </button>
          ))}
        </div>
      </div>

      {/* Recherche + filtre de difficulté */}
      <div className="rounded-xl border border-border bg-surface p-4 sm:p-5 mb-8 space-y-4">
        <div className="relative">
          <IconSearch
            size={18}
            stroke={1.8}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
          />
          <input
            type="search"
            value={recherche}
            onChange={(e) => setRecherche(e.target.value)}
            placeholder="Rechercher un lab, une technique, une technologie…"
            aria-label="Recherche dans le catalogue"
            className="w-full bg-background border border-input rounded-md pl-10 pr-4 py-2.5 text-sm placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground mr-1">
            <IconStack2 size={14} stroke={1.8} />
            Niveau
          </span>
          {DIFFICULTES.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDifficulte(d)}
              aria-pressed={difficulte === d}
              className={`text-xs font-semibold px-3 py-1.5 rounded-md border transition-colors ${
                difficulte === d
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-background text-muted-foreground border-border hover:text-foreground hover:border-primary/50"
              }`}
            >
              {LIBELLE_DIFFICULTE[d]}
            </button>
          ))}
          <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground ml-1">
            <IconFilter size={13} stroke={1.8} />
            Badge <span className="inline-flex items-center gap-0.5 text-[#1769FF] font-bold"><IconCrown size={12} stroke={2} />PRO</span> : modules avancés de l&apos;Académie (accessibles dès maintenant).
          </span>
        </div>
      </div>

      {/* Résultats */}
      <p className="text-sm text-muted-foreground mb-4" role="status">
        {cartes.length} lab{cartes.length > 1 ? "s" : ""} affiché{cartes.length > 1 ? "s" : ""}
        {recherche && ` pour « ${recherche} »`}
        {parcoursActif !== "Tous" && ` · Parcours « ${parcoursActif} »`}
      </p>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cartes.map((carte) => {
          const estPro = !SLUGS_FONDAMENTAUX.has(carte.slug);
          return (
            <article
              key={carte.slug}
              className="group flex flex-col rounded-lg border border-border bg-background p-5 hover:border-primary transition-colors"
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  {carte.category}
                </span>
                <span className="flex items-center gap-1.5">
                  {estPro && (
                    <span className="inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded border border-[#1769FF]/50 bg-[#1769FF]/10 text-[#1769FF]">
                      <IconCrown size={11} stroke={2} />
                      PRO
                    </span>
                  )}
                  <span
                    className={`text-xs font-bold px-2 py-0.5 rounded border ${COULEUR_DIFFICULTE[carte.difficulty] ?? ""}`}
                  >
                    {carte.difficulty.toLowerCase()}
                  </span>
                </span>
              </div>

              <h2 className="font-bold group-hover:text-primary transition-colors leading-snug">
                {carte.title}
              </h2>
              <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{carte.summary}</p>

              <div className="mt-4 pt-3 border-t border-border flex items-center gap-3 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <IconShieldHalf size={14} stroke={1.8} />
                  +{carte.xpReward} XP
                </span>
                <span className="inline-flex items-center gap-1">
                  <IconBulb size={14} stroke={1.8} />
                  {carte.estimatedMinutes} min
                </span>
                <Link
                  href={`/dashboard/labs/${carte.slug}`}
                  className="ml-auto inline-flex items-center gap-1 font-bold text-primary hover:text-primary-hover transition-colors"
                >
                  Lancer le lab
                  <IconArrowRight size={14} stroke={2} />
                </Link>
              </div>
            </article>
          );
        })}

        {cartes.length === 0 && (
          <div className="col-span-full rounded-lg border border-dashed border-border p-10 text-center">
            <p className="font-semibold">Aucun lab ne correspond à ces critères.</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Essayez un autre mot-clé ou réinitialisez les filtres.
            </p>
            <button
              type="button"
              onClick={() => {
                setRecherche("");
                setParcoursActif("Tous");
                setDifficulte("Toutes");
              }}
              className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
            >
              Réinitialiser les filtres
              <IconArrowRight size={14} stroke={2} />
            </button>
          </div>
        )}
      </div>

      <p className="mt-8 text-xs text-muted-foreground">
        Académie FailleLab — 31 labs interactifs répartis en 5 Parcours Métiers : chaque module suit
        le cycle complet Attaque → Analyse → Théorie → Remédiation → Quiz, avec tuteur IA et fiche mémo.
      </p>
    </div>
  );
}
