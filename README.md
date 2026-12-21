# FailleLab — Comprenez les failles. Blindez votre code.

Plateforme éducative francophone de cybersécurité web : labs interactifs de la vie
réelle, tuteur IA en temps réel (Groq), auditeur de code, certificats vérifiables
et portfolios SecOps publics. **Toutes les simulations sont 100 % locales et
défensives** — voir la charte sur `/ethique-securite`.

## Stack

- **Next.js 16** (App Router + Turbopack) · React 19 · TypeScript
- **Prisma 6** + PostgreSQL (Neon)
- **Tailwind CSS v4** (`@custom-variant dark`, zéro dégradé)
- **@tabler/icons-react** (unique bibliothèque d'icônes)
- Groq SDK (tuteur IA), nodemailer (e-mails), Monaco Editor (mode Défense)

## Pages publiques

| Route | Contenu |
|---|---|
| `/` | Landing enrichie : mini-lab SQLi jouable (bouton payload d'attaque), bandeau technologies, catalogue temps réel avec repli codé en dur, simulateur d'impact, arts géométriques animés |
| `/catalogue` | Catalogue complet : recherche instantanée, filtres famille/niveau, 6 labs fondamentaux + modules avancés (prérequis, compétences, XP) |
| `/simulateur` | 3 mini-failles sans inscription (SQLi, XSS réfléchie, IDOR) + inspecteur HTTP temps réel |
| `/outils` | Décodeur JWT et générateur SHA-256 interactifs (Web Crypto) + 4 outils membres Groq |
| `/certificat/[code]` | Vérification publique avec rendu imprimable — **code de démo permanent `FL-DEMO-2026`** |
| `/certificat/verifier` | Formulaire de vérification par code |
| `/u/[username]` | Portfolio SecOps public (identité, rang, XP, série, labs, badges, badge Markdown GitHub) — **profil de démo permanent `/u/demo`** |
| `/ethique-securite` | Charte éthique, cadre légal, isolation technique, bug bounty interne, Hall of Fame |

## Démarrage rapide

```bash
# 1. Dépendances
npm install

# 2. Variables d'environnement
cp .env.example .env   # puis renseigner DATABASE_URL, JWT_SECRET, GROQ_API_KEY…

# 3. Schéma + données de démonstration
npm run db:push
npm run seed

# 4. Développement
npm run dev            # http://localhost:3000

# 5. Production
npm run build && npm run start
```

## Comptes et codes de démonstration

- Compte applicatif : `demo@faillelab.fr` / `Demo1234!`
- Certificat permanent : `FL-DEMO-2026` → `/certificat/FL-DEMO-2026`
- Portfolio permanent : `/u/demo` (servi sans base de données)

## Conventions de conception

- **Palette stricte, zéro dégradé** : accent `#1769FF` (hover `#1254CC`), sombre
  `#111827` (cartes `#1F2937`, bordures `#374151`), clair `#FFFFFF`/`#F9FAFB`,
  sémantique rouge `#EF4444` / vert `#10B981` / orange `#F59E0B`.
- **Thème clair/sombre** : bascule sans dépendance (`fournisseur-theme.tsx` +
  `theme-toggle.tsx`), variante `dark:` déclarée par `@custom-variant`.
- **Icônes** : uniquement `@tabler/icons-react`.
- **Animations** : `CyberShaderArt` (canvas, aplats uniquement) respecte
  `prefers-reduced-motion` et se met en pause quand l'onglet est masqué.
- **Impression** : classe `.pas-a-imprimer` (masque la navigation) et
  `.zone-impression` (certificat) via `@media print`.

## Scripts utiles

| Commande | Rôle |
|---|---|
| `npm run db:push` | Synchronise le schéma Prisma (via `scripts/db-push.mjs`) |
| `npm run seed` | Insère les 6 leçons, quiz et défis de revue de code |
| `npm run lint` | ESLint |
| `node scripts/verifier-icones.mjs` | Vérifie que seules des icônes Tabler sont utilisées |

## Sécurité

- `.env` ne doit **jamais** être commité (utiliser `.env.example` comme modèle).
- Champs `username` / `isPublicProfile` du modèle `User` : un portfolio public
  n'est visible que si `isPublicProfile === true` (`/u/[username]`).
- Signalement de vulnérabilité : `security@faillelab.fr` (règles sur
  `/ethique-securite`).
