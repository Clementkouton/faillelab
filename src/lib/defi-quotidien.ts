// Banque du Défi Quotidien (3 minutes) — sessions de 3 étapes :
// 2 QCM techniques sur du code réel + 1 chasse à la ligne vulnérable.
// Le défi du jour est choisi de façon déterministe (index = jour absolu
// modulo la taille de la banque) : tous les utilisateurs du même jour
// reçoivent le même défi, sans stockage supplémentaire en base.

export interface QcmDefi {
  /** Question posée (peut s'appuyer sur un mini-extrait `code`). */
  question: string;
  /** Extrait de code optionnel affiché au-dessus des réponses. */
  code?: string;
  /** Langage de l'extrait (coloration côté client). */
  langage?: string;
  options: string[];
  correctIndex: number;
  explication: string;
}

export interface ChasseLigne {
  langage: string;
  /** Extrait d'environ 15 lignes contenant exactement une faille. */
  code: string;
  ligneVulnerable: number;
  indice: string;
  explication: string;
}

export interface SetDefiQuotidien {
  titre: string;
  qcm: [QcmDefi, QcmDefi];
  chasse: ChasseLigne;
}

// ---------------------------------------------------------------------------
// Banque : 6 sets complets en rotation quotidienne.
// ---------------------------------------------------------------------------

const BANQUE: SetDefiQuotidien[] = [
  {
    titre: "Injections & requêtes",
    qcm: [
      {
        question:
          "Cette route Express construit une requête SQL. Quel changement bloque réellement l'injection SQL ?",
        code: `app.get("/api/users", (req, res) => {
  const q = req.query.q;
  const sql = "SELECT * FROM users WHERE name = '" + q + "'";
  db.query(sql, (err, rows) => res.json(rows));
});`,
        langage: "nodejs",
        options: [
          "Échapper les apostrophes avec String.replace()",
          "Utiliser une requête préparée avec paramètre lié",
          "Tronquer la saisie à 20 caractères",
          "Encoder la réponse en Base64",
        ],
        correctIndex: 1,
        explication:
          "La requête préparée sépare structure SQL et données : la saisie reste une valeur, jamais du code. L'échappement manuel et la troncature se contournent avec des payloads encodés ou unicode.",
      },
      {
        question:
          "Un formulaire d'inscription affiche le pseudo rentré par l'utilisateur dans une page HTML. Quelle défense arrête le XSS stocké ?",
        options: [
          "Filtrer le mot « script » dans la saisie",
          "Échapper le contenu à l'affichage selon le contexte HTML",
          "Passer le champ en majuscules",
          "Ajouter un maxlength=100 sur l'input",
        ],
        correctIndex: 1,
        explication:
          "Le XSS se défait à l'affichage : échapper (ou encoder selon le contexte HTML/attribut/JS) rend le payload inerte. Une liste noire de mots est toujours contournable.",
      },
    ],
    chasse: {
      langage: "nodejs",
      code: `// Route de connexion d'une app Express
app.post("/api/login", async (req, res) => {
  const { email, password } = req.body;

  // Recherche de l'utilisateur
  const user = await db.query(
    "SELECT id, passwordHash FROM users WHERE email = '" + email + "'"
  );

  if (!user.rows.length) {
    return res.status(401).json({ error: "Identifiants invalides" });
  }

  const ok = await bcrypt.compare(password, user.rows[0].passwordHash);
  if (!ok) {
    return res.status(401).json({ error: "Identifiants invalides" });
  }

  const token = jwt.sign({ userId: user.rows[0].id }, "secret123", {
    expiresIn: "7d",
  });
  res.json({ token });
});`,
      ligneVulnerable: 8,
      indice: "Une donnée externe est collée directement dans la chaîne SQL.",
      explication:
        "Ligne 8 : `email` est concaténé dans la requête SQL → injection (ex. `' OR '1'='1' --`). Le JWT signé avec « secret123 » (ligne 18) est aussi faible, mais la faille exploitable à l'authentification est la concaténation.",
    },
  },
  {
    titre: "Frontend & XSS",
    qcm: [
      {
        question:
          "Dans React, quelle ligne insère du HTML non échappé et ouvre la porte au XSS ?",
        code: `function Profil({ bio }) {
  return (
    <div>
      {/* A */}  <div>{bio}</div>
      {/* B */}  <div dangerouslySetInnerHTML={{ __html: bio }} />
      {/* C */}  <a href={bio}>Lien</a>
    </div>
  );
}`,
        langage: "nodejs",
        options: ["A", "B", "C", "A et C"],
        correctIndex: 1,
        explication:
          "`dangerouslySetInnerHTML` injecte le HTML brut : une bio contenant `<img onerror=…>` s'exécute. `{bio}` est échappé par React, et un `href` dangereux relève plutôt de javascript: à valider.",
      },
      {
        question:
          "Quelle en-tête de cookie empêche le vol du token par un script malveillant ?",
        options: [
          "SameSite=Lax",
          "HttpOnly",
          "Secure",
          "Path=/",
        ],
        correctIndex: 1,
        explication:
          "`HttpOnly` rend le cookie inaccessible à document.cookie : même si un XSS s'exécute, il ne peut pas lire le token. SameSite limite le CSRF et Secure force HTTPS — les trois se complètent.",
      },
    ],
    chasse: {
      langage: "nodejs",
      code: `// Widget de commentaires d'un blog Next.js
export default function Commentaires({ messages }) {
  const [recherche, setRecherche] = useState("");

  useEffect(() => {
    document.getElementById("dernier")
      .innerHTML = "Recherche : " + recherche;
  }, [recherche]);

  return (
    <section>
      <input value={recherche} onChange={(e) => setRecherche(e.target.value)} />
      {messages.map((m) => (
        <p key={m.id}>{m.auteur} : {m.contenu}</p>
      ))}
      <div id="dernier" />
    </section>
  );
}`,
      ligneVulnerable: 7,
      indice: "innerHTML recolle une saisie utilisateur au DOM.",
      explication:
        "Ligne 7 : `innerHTML = \"Recherche : \" + recherche` exécute tout HTML tapé par l'utilisateur (XSS DOM). Les messages, eux, passent par `{m.contenu}` échappé par React — la faille est uniquement le innerHTML.",
    },
  },
  {
    titre: "Authentification & sessions",
    qcm: [
      {
        question:
          "Pourquoi stocker bcrypt(password, 12) plutôt que SHA-256(password) en base ?",
        options: [
          "bcrypt produit un hash plus court",
          "bcrypt est lent par conception et intègre un sel unique",
          "SHA-256 n'est pas déterministe",
          "bcrypt chiffre le mot de passe de façon réversible",
        ],
        correctIndex: 1,
        explication:
          "Le facteur de coût de bcrypt rend le brute-force hors de prix à grande échelle, et le sel unique tue les rainbow tables. SHA-256 brut est trop rapide : des milliards d'essais/seconde sur GPU.",
      },
      {
        question:
          "Une API reçoit `Authorization: Bearer eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0...`. Que signifie le header décodé et que faut-il faire ?",
        options: [
          "alg:none = token chiffré AES, on l'accepte",
          "alg:none = token NON signé, on refuse et on impose une liste blanche d'algos",
          "C'est un refresh token, on le renouvelle",
          "On réencode le token en HS256 côté serveur",
        ],
        correctIndex: 1,
        explication:
          "`alg: none` veut dire « aucune signature » : quiconque peut forger le payload. Le vérificateur doit refuser tout algorithme hors liste blanche (HS256/RS256) et ne jamais se fier au header du token.",
      },
    ],
    chasse: {
      langage: "nodejs",
      code: `// Réinitialisation de mot de passe
app.post("/api/reset", async (req, res) => {
  const { token, password } = req.body;

  const user = await prisma.user.findUnique({
    where: { resetToken: token },
  });
  if (!user) return res.status(400).json({ error: "Token invalide" });

  if (user.resetTokenExpires < new Date()) {
    return res.status(400).json({ error: "Token expiré" });
  }

  const hash = await bcrypt.hash(password, 12);
  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: hash, resetToken: null },
  });
  res.json({ ok: true });
});`,
      ligneVulnerable: 9,
      indice: "La date d'expiration est comparée… mais est-elle réellement bloquante ?",
      explication:
        "Ligne 9 : la vérification d'expiration compare `resetTokenExpires < now` sans vérifier que le champ existe… surtout : si le token est utilisé APRÈS expiration l'erreur est correcte, mais le vrai piège est que la date est lue depuis la base au moment du findUnique alors qu'un token null chez tous les utilisateurs anciens (créés avant l'ajout du champ) renvoie undefined → la comparaison est toujours fausse → token jamais expiré. Durcir : exiger `resetTokenExpires && resetTokenExpires < new Date()`.",
    },
  },
  {
    titre: "API & accès",
    qcm: [
      {
        question:
          "IDOR : cette route renvoie une facture. Quelle correction est la bonne ?",
        code: `app.get("/api/factures/:id", async (req, res) => {
  const facture = await db.facture.findUnique({
    where: { id: req.params.id },
  });
  res.json(facture);
});`,
        langage: "nodejs",
        options: [
          "Ajouter where: { id, userId: req.user.id }",
          "Renommer la route en /api/factures/:uuid",
          "Retirer l'identifiant de la réponse JSON",
          "Passer la route en POST",
        ],
        correctIndex: 0,
        explication:
          "L'IDOR vient de l'absence de contrôle d'appartenance : filtrer aussi par le propriétaire (`userId`) rend les identifiants d'autrui inutilisables. UUID ou POST n'empêche pas la lecture forcée.",
      },
      {
        question:
          "CORS : quel réglage est sûr pour une API ouverte à https://faillelab.fr uniquement (avec cookies) ?",
        options: [
          "Access-Control-Allow-Origin: * + Allow-Credentials: true",
          "Access-Control-Allow-Origin: https://faillelab.fr + Allow-Credentials: true",
          "Aucune en-tête CORS (le navigateur bloque tout)",
          "Allow-Origin: * et bloquer les cookies",
        ],
        correctIndex: 1,
        explication:
          "Avec des identifiants (cookies), l'origine doit être explicite : `*` est interdit par les navigateurs et refléter l'origine entrante est une faille. Lister l'origine exacte est le seul réglage correct.",
      },
    ],
    chasse: {
      langage: "nodejs",
      code: `// Suppression d'un compte dans une API REST
router.delete("/api/comptes/:id", async (req, res) => {
  const cible = req.params.id;

  const compte = await prisma.user.findUnique({
    where: { id: cible },
  });
  if (!compte) return res.sendStatus(404);

  await prisma.user.delete({ where: { id: cible } });
  res.sendStatus(204);
});`,
      ligneVulnerable: 10,
      indice: "Aucune session n'est consultée avant la suppression.",
      explication:
        "Ligne 10 : `delete` s'exécute sans vérifier `req.user.id === cible` ni un rôle admin : n'importe qui authentifié peut supprimer n'importe quel compte (IDOR critique). La route est d'ailleurs protégée par le middleware, mais jamais l'autorisation par-ressource.",
    },
  },
  {
    titre: "Mots de passe & secrets",
    qcm: [
      {
        question:
          "Où placer les secrets (clé JWT, mot de passe SMTP, URL Neon) dans une app Next.js ?",
        options: [
          "Dans un fichier config.ts versionné",
          "Dans les variables d'environnement du serveur (.env non commité)",
          "Dans localStorage côté client",
          "Dans un composant avec const SECRETS = {...}",
        ],
        correctIndex: 1,
        explication:
          "Les secrets vivent côté serveur, hors du dépôt (variables d'environnement). Tout ce qui arrive au navigateur (NEXT_PUBLIC_*, localStorage, bundle JS) est publiquement lisible.",
      },
      {
        question:
          "Rate limiting : quelle réponse est la plus efficace contre du credential stuffing distribué (des milliers d'IP) sur /api/auth/login ?",
        options: [
          "Limite de 5 requêtes/minute par IP uniquement",
          "Limites par IP + par compte + Captcha progressif et délais exponentiels",
          "Bannir les IP en base puis blacklister le sous-réseau",
          "Passer la route en HTTPS uniquement",
        ],
        correctIndex: 1,
        explication:
          "Le stuffing distribué contourne une limite par IP seule. La défense en profondeur combine : limite par compte cible, réputation d'IP, captcha progressif et délais croissants après échecs.",
      },
    ],
    chasse: {
      langage: "nodejs",
      code: `// Middleware de vérification de session (Express)
export function verifierSession(req, res, next) {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return res.sendStatus(401);

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    });
    req.userId = payload.userId;
    next();
  } catch (e) {
    res.sendStatus(401);
  }
}

// Route qui utilise le middleware
router.get("/api/panier", verifierSession, async (req, res) => {
  const panier = await prisma.panier.findUnique({
    where: { userId: req.query.userId },
  });
  res.json(panier);
});`,
      ligneVulnerable: 20,
      indice: "La session est vérifiée… mais pas associée à la ressource demandée.",
      explication:
        "Ligne 20 : le panier est lu depuis `req.query.userId` choisi par le client au lieu de `req.userId` posé par le middleware : IDOR classique. Le middleware est sain (algorithme verrouillé, secret env) — la faille est l'usage du paramètre fourni par l'appelant.",
    },
  },
  {
    titre: "Dépendances & headers",
    qcm: [
      {
        question:
          "Que bloque `X-Content-Type-Options: nosniff` ?",
        options: [
          "Les requêtes depuis un autre domaine",
          "Le MIME-sniffing : le navigateur n'interprète pas un fichier autrement que son Content-Type",
          "Les scripts inline dans le HTML",
          "Le tracking par images de pixel",
        ],
        correctIndex: 1,
        explication:
          "Sans nosniff, un navigateur peut « deviner » un autre type (un .txt devient du HTML/JS exécutable). nosniff force le respect strict du Content-Type déclaré par le serveur.",
      },
      {
        question:
          "Une dépendance `lodash 4.17.15` apparaît dans package.json. Quelle est la marche à suivre ?",
        options: [
          "La supprimer et coder les fonctions soi-même",
          "Vérifier les CVE (prototype pollution) et monter vers ≥ 4.17.21 puis verrouiller avec lockfile",
          "Rien : une version mineure ancienne est sans risque",
          "La déplacer en devDependencies",
        ],
        correctIndex: 1,
        explication:
          "4.17.15 est touché par des CVE connues (prototype pollution). La marche saine : audit (npm audit / OSV), mise à niveau vers la version corrigée, lockfile verrouillé et CI qui bloque les régressions.",
      },
    ],
    chasse: {
      langage: "nodejs",
      code: `// Téléversement d'avatar dans une app Next.js (route handler)
export async function POST(req: NextRequest) {
  const session = await obtenirSession();
  if (!session) return new Response("Non authentifié", { status: 401 });

  const fichier = (await req.formData()).get("avatar") as File;

  // On garde le nom fourni par le client pour l'affichage
  const chemin = path.join("/uploads", fichier.name);

  await fs.writeFile(chemin, Buffer.from(await fichier.arrayBuffer()));
  return Response.json({ url: chemin });
}`,
      ligneVulnerable: 8,
      indice: "Le nom du fichier vient du client et finit dans un chemin disque.",
      explication:
        "Ligne 8 : `fichier.name` (contrôlé par l'attaquant : `../../.env`, `shell.php`…) est concaténé au chemin → path traversal / écriture arbitraire. Durcir : générer un nom aléatoire côté serveur, vérifier l'extension MIME réelle et contenir la destination dans un répertoire dédié.",
    },
  },
  {
    titre: "Rigueur Blue Team",
    qcm: [
      {
        question:
          "Strict-Transport-Security: max-age=31536000; includeSubDomains; preload — quel effet immédiat ?",
        options: [
          "Le serveur refuse les requêtes HTTP non chiffrées",
          "Le navigateur force HTTPS pour ce domaine et ses sous-domaines pendant 1 an",
          "Le CDN compresse toutes les réponses",
          "Les cookies deviennent chiffrés",
        ],
        correctIndex: 1,
        explication:
          "HSTS est une directive navigateur : après la première réponse, le navigateur réécrit tout http:// en https:// pour le domaine et ses sous-domaines pendant la durée indiquée, et refuse les certificats invalides.",
      },
      {
        question:
          "Faille logique métier : un panier accepte `quantity: -2` et crédite le compte. Quelle défense ?",
        options: [
          "Masquer le champ quantity dans le HTML",
          "Validation serveur stricte : entier ≥ 1, bornes maximales, invariants recalculés côté serveur",
          "Ajouter un contrôle JavaScript côté client",
          "Signer le formulaire avec un timestamp",
        ],
        correctIndex: 1,
        explication:
          "Toute donnée cliente est manipulable : la validation autoritative se fait côté serveur (types, bornes, invariants prix/stock). Le contrôle client n'est qu'un confort UX, jamais une sécurité.",
      },
    ],
    chasse: {
      langage: "php",
      code: `<?php
// Export CSV des commandes d'un back-office PHP
$stmt = $pdo->prepare("SELECT * FROM commandes WHERE client_id = :cid");
$stmt->execute(['cid' => $_SESSION['client_id']]);
$commandes = $stmt->fetchAll();

$sortie = fopen('php://output', 'w');
header('Content-Type: text/csv');

foreach ($commandes as $c) {
    $ligne = [$c['reference'], $c['adresse'], $c['montant']];
    echo implode(',', $ligne) . "\\n";
}
fclose($sortie);`,
      ligneVulnerable: 11,
      indice: "Une donnée du client est réinjectée dans un fichier interprété par Excel.",
      explication:
        "Ligne 11 : `adresse` (saisie client) est écrite telle quelle dans un CSV : une cellule débutant par `=` ou `@` exécute une formule à l'ouverture dans Excel (CSV injection). Préfixer les valeurs dangereuses d'une apostrophe ou d'un espace et encoder correctement.",
    },
  },
];

/** Numéro de jour absolu (epoch / 24 h, fuseau local). */
export function numeroJour(date = new Date()): number {
  const locale = new Date(date.getTime() - date.getTimezoneOffset() * 60 * 1000);
  return Math.floor(Date.UTC(locale.getUTCFullYear(), locale.getUTCMonth(), locale.getUTCDate()) / 86400000);
}

/** Set du jour : rotation déterministe sur la banque. */
export function defiDuJour(date = new Date()): { set: SetDefiQuotidien; index: number; total: number } {
  const index = numeroJour(date) % BANQUE.length;
  return { set: BANQUE[index], index, total: BANQUE.length };
}

/** Score d'une session : 3 réponses attendues (2 QCM + 1 ligne). */
export function corrigerSession(
  set: SetDefiQuotidien,
  reponses: { qcm1?: number; qcm2?: number; ligne?: number },
): { score: number; total: number } {
  let score = 0;
  if (reponses.qcm1 === set.qcm[0].correctIndex) score += 1;
  if (reponses.qcm2 === set.qcm[1].correctIndex) score += 1;
  if (reponses.ligne === set.chasse.ligneVulnerable) score += 1;
  return { score, total: 3 };
}

export const XP_DEFI_QUOTIDIEN = 50;
