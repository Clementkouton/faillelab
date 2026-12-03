import type { LeconSeed } from "./types";

export const leconMd5: LeconSeed = {
  slug: "hachage-md5-faible",
  title: "Authentification & hachage faible de mots de passe",
  category: "Authentification",
  difficulty: "DEBUTANT",
  xpReward: 100,
  estimatedMinutes: 12,
  order: 5,
  summary:
    "Exploitez la fuite d'une table users hachée en MD5 : cassez les mots de passe instantanément avec une table arc-en-ciel simulée, puis implémentez bcrypt.",
  content: {
    contexte:
      "Une base d'utilisateurs de « CloudNote » vient de fuiter sur un forum pirate : 4 comptes, mots de passe « protégés » par un simple MD5 sans sel. Le MD5 est si rapide qu'une table arc-en-ciel pré-calculée retrouve les mots de passe en millisecondes. Vous jouez le rôle de l'analyste forensic : vérifiez que la fuite est exploitable, puis réécrivez le module d'authentification.",
    mission:
      "Utilisez la table arc-en-ciel simulée pour casser le hash MD5 du compte admin, puis ouvrez sa session avec le mot de passe retrouvé.",
    simulation: {
      siteUrl: "https://admin.cloudnote.local/recuperation",
      siteTitre: "CloudNote — Console d'analyse de fuite",
      siteDescription:
        "Dump récupéré : utilisateurs.csv (4 lignes, hash MD5 sans sel). Collez un hash dans la table arc-en-ciel pour retrouver le mot de passe en clair.",
      type: "fuite-md5",
      bouton: "Tester la connexion",
      dump: [
        { utilisateur: "admin", email: "admin@cloudnote.local", hash: "e10adc3949ba59abbe56e057f20f883e" },
        { utilisateur: "claire", email: "claire@cloudnote.local", hash: "5f4dcc3b5aa765d61d8327deb882cf99" },
        { utilisateur: "thomas", email: "thomas@cloudnote.local", hash: "25d55ad283aa400af464c76d713c07ad" },
        { utilisateur: "support", email: "support@cloudnote.local", hash: "0d107d09f5bbe40cade3de5c71e9e9b7" },
      ],
      tableArcEnCiel: [
        { hash: "e10adc3949ba59abbe56e057f20f883e", motDePasse: "123456" },
        { hash: "5f4dcc3b5aa765d61d8327deb882cf99", motDePasse: "password" },
        { hash: "25d55ad283aa400af464c76d713c07ad", motDePasse: "123456789" },
        { hash: "0d107d09f5bbe40cade3de5c71e9e9b7", motDePasse: "letmein" },
      ],
      champValidation: "motdepasse",
      patternsReussite: ["^123456$"],
      messageSucces: "Session admin ouverte avec « 123456 » — le MD5 sans sel n'a rien protégé.",
      donneesExtraites: [
        "admin / admin@cloudnote.local → MD5(123456) = e10adc3949ba59abbe56e057f20f883e",
        "Temps de cassage : 0,003 s (table arc-en-ciel pré-calculée)",
        "4 mots de passe sur 4 compromis",
      ],
      devtools: {
        methode: "POST",
        url: "https://admin.cloudnote.local/api/connexion",
        statutSucces: 200,
        corpsSucces:
          '{ "statut": "ok", "message": "Connexion réussie pour admin." }\n\nLe serveur compare : md5(saisie) === hash_stocké — sans sel, donc rejouable à l\'infini.',
        statutEchec: 401,
        corpsEchec: '{ "statut": "erreur", "message": "Mot de passe incorrect." }',
      },
    },
    sousLeCapot: {
      titreMono: "Comparaison serveur — MD5 nu vs bcrypt salé",
      explication:
        "Le serveur vulnérable hash la saisie avec MD5 et compare au stock. Le MD5 est conçu pour être RAPIDE : une carte graphique en calcule des milliards par seconde, et une table arc-en-ciel pré-calculée répond instantanément. bcrypt inverse la logique : lent, salé (sel aléatoire unique par utilisateur), calibré pour coûter cher aux attaquants, pas aux utilisateurs.",
      lignes: [
        { texte: "// Code vulnérable de CloudNote", type: "commentaire" },
        { texte: "const hash = md5(motDePasseSaisi);          // rapide, sans sel", type: "injecte" },
        { texte: "if (hash === utilisateur.motdepasse_hash) {  // comparaison directe", type: "injecte" },
        { texte: "  ouvrirSession(utilisateur);", type: "normal" },
        { texte: "}", type: "normal" },
        { texte: "", type: "normal" },
        { texte: "md5('123456') = e10adc3949ba59abbe56e057f20f883e  → identique au dump → session admin", type: "resultat" },
        { texte: "", type: "normal" },
        { texte: "// Correctif attendu :", type: "commentaire" },
        { texte: "const ok = await bcrypt.compare(motDePasseSaisi, utilisateur.motdepasse_hash);", type: "normal" },
        { texte: "// bcrypt : sel intégré + coût calibré (~100 ms) → table arc-en-ciel inutile", type: "commentaire" },
      ],
    },
    theorie: {
      titre: "Hacher un mot de passe : vitesse est l'ennemie, sel est l'allié",
      paragraphs: [
        "Hacher un mot de passe ne consiste PAS à le chiffrer : le hachage est une fonction à sens unique. Mais toutes les fonctions de hachage ne se valent pas. MD5 et SHA-1 (et même SHA-256 nu) sont optimisés pour la vitesse : parfaits pour vérifier l'intégrité d'un fichier, désastreux pour les mots de passe, car un attaquant peut tester des milliards de candidats par seconde avec des GPU.",
        "Une table arc-en-ciel pré-calcul les hachages des mots de passe les plus probables : pour un hash nu (sans sel), la correspondance est instantanée. Le sel aléatoire, unique par utilisateur, casse les tables pré-calculées : chaque mot de passe doit être attaqué individuellement. Un « pepper » secret côté serveur ajoute une couche.",
        "La norme est d'utiliser des fonctions de dérivation lentes et salées : bcrypt, scrypt ou Argon2id (recommandé par l'ANSSI et l'OWASP). Elles exposent un paramètre de coût à augmenter avec le matériel. Ajoutez toujours : politique de mots de passe longue plutôt que complexe, double authentification (2FA), détection de fuite (k-anonymat HIBP) et limitation des tentatives.",
      ],
      impact: [
        "Compromission instantanée de tous les comptes au premier incident de sécurité (fuite, sauvegarde perdue, ex-employé).",
        "Reuse des mots de passe : les comptes professionnels compromis servent sur Gmail, bancaire, cloud personnel.",
        "RGPD : les mots de passe sont des données personnelles — un stockage non conforme aggrave la sanction.",
        "Impossible de « rétro-corriger » : il faut réinitialiser toute la base et migrer progressivement.",
      ],
      codes: [
        {
          langage: "nodejs",
          titreVulnere: "Vulnérable — MD5 nu (crypto intégré)",
          codeVulnere:
            "import crypto from 'crypto';\n\nfunction creerUtilisateur(email, motDePasse) {\n  const hash = crypto.createHash('md5').update(motDePasse).digest('hex');\n  db.utilisateurs.insert({ email, motdepasse_hash: hash });\n}\n\nfunction connexion(email, motDePasse) {\n  const u = db.utilisateurs.parEmail(email);\n  const hash = crypto.createHash('md5').update(motDePasse).digest('hex');\n  return u && hash === u.motdepasse_hash;\n}",
          titreSecurise: "Sécurisé — bcrypt avec sel automatique",
          codeSecurise:
            "import bcrypt from 'bcryptjs';\n\nconst COUPS = 12; // 2^12 tours : ~250 ms par hachage sur CPU moderne\n\nasync function creerUtilisateur(email, motDePasse) {\n  const hash = await bcrypt.hash(motDePasse, COUPS); // sel aléatoire intégré\n  db.utilisateurs.insert({ email, motdepasse_hash: hash });\n}\n\nasync function connexion(email, motDePasse) {\n  const u = db.utilisateurs.parEmail(email);\n  if (!u) return false;\n  return bcrypt.compare(motDePasse, u.motdepasse_hash); // sel extrait du hash\n}",
        },
        {
          langage: "php",
          titreVulnere: "Vulnérable — md5() natif",
          codeVulnere:
            "<?php\nfunction creerUtilisateur(string $email, string $motDePasse): void {\n    $hash = md5($motDePasse);\n    $pdo->prepare('INSERT INTO utilisateurs (email, motdepasse_hash) VALUES (?, ?)')\n        ->execute([$email, $hash]);\n}\n\nfunction connexion(string $email, string $motDePasse): bool {\n    $u = trouverUtilisateur($email);\n    return $u !== null && md5($motDePasse) === $u['motdepasse_hash'];\n}",
          titreSecurise: "Sécurisé — password_hash / password_verify",
          codeSecurise:
            "<?php\nfunction creerUtilisateur(string $email, string $motDePasse): void {\n    // PASSWORD_DEFAULT suit les recommandations PHP (Argon2id ou bcrypt)\n    $hash = password_hash($motDePasse, PASSWORD_DEFAULT);\n    $pdo->prepare('INSERT INTO utilisateurs (email, motdepasse_hash) VALUES (?, ?)')\n        ->execute([$email, $hash]);\n}\n\nfunction connexion(string $email, string $motDePasse): bool {\n    $u = trouverUtilisateur($email);\n    return $u !== null && password_verify($motDePasse, $u['motdepasse_hash']);\n}",
        },
        {
          langage: "python",
          titreVulnere: "Vulnérable — hashlib.md5",
          codeVulnere:
            "import hashlib\n\ndef creer_utilisateur(email: str, mot_de_passe: str) -> None:\n    hash_md5 = hashlib.md5(mot_de_passe.encode()).hexdigest()\n    db.execute('INSERT INTO utilisateurs (email, motdepasse_hash) VALUES (%s, %s)', (email, hash_md5))\n\ndef connexion(email: str, mot_de_passe: str) -> bool:\n    u = trouver_utilisateur(email)\n    hash_md5 = hashlib.md5(mot_de_passe.encode()).hexdigest()\n    return u is not None and hash_md5 == u['motdepasse_hash']",
          titreSecurise: "Sécurisé — bcrypt ou Argon2id (passlib)",
          codeSecurise:
            "from passlib.context import CryptContext\n\n# Argon2id recommandé ; bcrypt accepté — les deux sont salés et lents\ncontexte = CryptContext(schemes=['argon2', 'bcrypt'], deprecated='auto')\n\ndef creer_utilisateur(email: str, mot_de_passe: str) -> None:\n    hash = contexte.hash(mot_de_passe)\n    db.execute('INSERT INTO utilisateurs (email, motdepasse_hash) VALUES (%s, %s)', (email, hash))\n\ndef connexion(email: str, mot_de_passe: str) -> bool:\n    u = trouver_utilisateur(email)\n    return u is not None and contexte.verify(mot_de_passe, u['motdepasse_hash'])",
        },
        {
          langage: "java",
          titreVulnere: "Vulnérable — MessageDigest MD5",
          codeVulnere:
            "import java.security.MessageDigest;\n\npublic String hacher(String motDePasse) throws Exception {\n    MessageDigest md = MessageDigest.getInstance(\"MD5\");\n    byte[] digest = md.digest(motDePasse.getBytes(\"UTF-8\"));\n    return HexFormat.of().formatHex(digest);\n}\n\npublic boolean connexion(String email, String motDePasse) throws Exception {\n    Utilisateur u = repo.parEmail(email);\n    return u != null && hacher(motDePasse).equals(u.getMotdepasseHash());\n}",
          titreSecurise: "Sécurisé — BCryptPasswordEncoder (Spring Security)",
          codeSecurise:
            "import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;\n\nprivate final BCryptPasswordEncoder encodeur = new BCryptPasswordEncoder(12);\n\npublic String hacher(String motDePasse) {\n    return encodeur.encode(motDePasse); // sel aléatoire intégré\n}\n\npublic boolean connexion(String email, String motDePasse) {\n    Utilisateur u = repo.parEmail(email);\n    return u != null && encodeur.matches(motDePasse, u.getMotdepasseHash());\n}",
        },
      ],
    },
    remediation: {
      explication:
        "Réécrivez le module d'authentification : remplacez le MD5 par bcrypt (ou l'équivalent natif de votre langage), avec sel et coût calibré. Les tests vérifient l'absence de MD5 et la présence d'un hachage lent salé.",
      codeVulnere: {
        nodejs:
          "import crypto from 'crypto';\n\n// TODO CORRIGE : MD5 nu = mots de passe cassables instantanément\nfunction creerUtilisateur(email, motDePasse) {\n  const hash = crypto.createHash('md5').update(motDePasse).digest('hex');\n  db.utilisateurs.insert({ email, motdepasse_hash: hash });\n}\n\nfunction connexion(email, motDePasse) {\n  const u = db.utilisateurs.parEmail(email);\n  const hash = crypto.createHash('md5').update(motDePasse).digest('hex');\n  return u && hash === u.motdepasse_hash;\n}",
        php:
          "<?php\n// TODO CORRIGE : md5() nu = mots de passe cassables instantanément\nfunction creerUtilisateur(string $email, string $motDePasse): void {\n    $hash = md5($motDePasse);\n    $pdo->prepare('INSERT INTO utilisateurs (email, motdepasse_hash) VALUES (?, ?)')\n        ->execute([$email, $hash]);\n}\n\nfunction connexion(string $email, string $motDePasse): bool {\n    $u = trouverUtilisateur($email);\n    return $u !== null && md5($motDePasse) === $u['motdepasse_hash'];\n}",
        python:
          "import hashlib\n\n# TODO CORRIGE : hashlib.md5 nu = mots de passe cassables instantanément\ndef creer_utilisateur(email: str, mot_de_passe: str) -> None:\n    hash_md5 = hashlib.md5(mot_de_passe.encode()).hexdigest()\n    db.execute('INSERT INTO utilisateurs (email, motdepasse_hash) VALUES (%s, %s)', (email, hash_md5))\n\ndef connexion(email: str, mot_de_passe: str) -> bool:\n    u = trouver_utilisateur(email)\n    hash_md5 = hashlib.md5(mot_de_passe.encode()).hexdigest()\n    return u is not None and hash_md5 == u['motdepasse_hash']",
        java:
          "import java.security.MessageDigest;\n\n// TODO CORRIGE : MD5 nu = mots de passe cassables instantanément\npublic String hacher(String motDePasse) throws Exception {\n    MessageDigest md = MessageDigest.getInstance(\"MD5\");\n    byte[] digest = md.digest(motDePasse.getBytes(\"UTF-8\"));\n    return HexFormat.of().formatHex(digest);\n}\n\npublic boolean connexion(String email, String motDePasse) throws Exception {\n    Utilisateur u = repo.parEmail(email);\n    return u != null && hacher(motDePasse).equals(u.getMotdepasseHash());\n}",
      },
      codeSolution: {
        nodejs:
          "import bcrypt from 'bcryptjs';\n\nasync function creerUtilisateur(email, motDePasse) {\n  const hash = await bcrypt.hash(motDePasse, 12);\n  db.utilisateurs.insert({ email, motdepasse_hash: hash });\n}\n\nasync function connexion(email, motDePasse) {\n  const u = db.utilisateurs.parEmail(email);\n  if (!u) return false;\n  return bcrypt.compare(motDePasse, u.motdepasse_hash);\n}",
        php:
          "<?php\nfunction creerUtilisateur(string $email, string $motDePasse): void {\n    $hash = password_hash($motDePasse, PASSWORD_DEFAULT);\n    $pdo->prepare('INSERT INTO utilisateurs (email, motdepasse_hash) VALUES (?, ?)')\n        ->execute([$email, $hash]);\n}\n\nfunction connexion(string $email, string $motDePasse): bool {\n    $u = trouverUtilisateur($email);\n    return $u !== null && password_verify($motDePasse, $u['motdepasse_hash']);\n}",
        python:
          "from passlib.context import CryptContext\n\ncontexte = CryptContext(schemes=['argon2', 'bcrypt'], deprecated='auto')\n\ndef creer_utilisateur(email: str, mot_de_passe: str) -> None:\n    hash = contexte.hash(mot_de_passe)\n    db.execute('INSERT INTO utilisateurs (email, motdepasse_hash) VALUES (%s, %s)', (email, hash))\n\ndef connexion(email: str, mot_de_passe: str) -> bool:\n    u = trouver_utilisateur(email)\n    return u is not None and contexte.verify(mot_de_passe, u['motdepasse_hash'])",
        java:
          "import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;\n\nprivate final BCryptPasswordEncoder encodeur = new BCryptPasswordEncoder(12);\n\npublic String hacher(String motDePasse) {\n    return encodeur.encode(motDePasse);\n}\n\npublic boolean connexion(String email, String motDePasse) {\n    Utilisateur u = repo.parEmail(email);\n    return u != null && encodeur.matches(motDePasse, u.getMotdepasseHash());\n}",
      },
      tests: {
        nodejs: [
          { description: "Aucun hachage MD5/SHA1 nu", type: "interdit", pattern: "createHash\\s*\\(\\s*['\"](md5|sha1)|\\.update\\s*\\(\\s*motdePasse" },
          { description: "Utilisation de bcrypt (ou scrypt/argon2) pour hacher", type: "requis", pattern: "bcrypt\\.(hash|compare)|argon2|scrypt" },
          { description: "Coût/tours configurés (>= 10) ou défaut de la bibliothèque", type: "requis", pattern: "(hash|encode)\\s*\\(\\s*[^)]*,\\s*(1[0-9]|[1-9][0-9])|bcrypt\\.hash\\s*\\(\\s*motDePasse" },
        ],
        php: [
          { description: "Aucun md5()/sha1() sur les mots de passe", type: "interdit", pattern: "md5\\s*\\(|sha1\\s*\\(" },
          { description: "password_hash avec PASSWORD_DEFAULT/ARGON2ID", type: "requis", pattern: "password_hash\\s*\\(" },
          { description: "Vérification avec password_verify", type: "requis", pattern: "password_verify\\s*\\(" },
        ],
        python: [
          { description: "Aucun hashlib.md5/sha1 nu", type: "interdit", pattern: "hashlib\\.(md5|sha1)\\s*\\(" },
          { description: "bcrypt / argon2 / passlib utilisés", type: "requis", pattern: "bcrypt|argon2|passlib|CryptContext" },
          { description: "Vérification via verify/compare", type: "requis", pattern: "verify\\s*\\(|checkpw\\s*\\(|compare" },
        ],
        java: [
          { description: "Aucun MessageDigest MD5/SHA-1", type: "interdit", pattern: "getInstance\\s*\\(\\s*\"(MD5|SHA-1|SHA1)\"" },
          { description: "BCryptPasswordEncoder ou Argon2 utilisé", type: "requis", pattern: "BCryptPasswordEncoder|Argon2|Pbkdf2PasswordEncoder" },
          { description: "Comparaison via matches (sel intégré)", type: "requis", pattern: "matches\\s*\\(" },
        ],
      },
    },
    memo:
      "# Mémo — Stockage sécurisé des mots de passe\n\n## À bannir absolument\n- MD5, SHA-1, SHA-256 nu : trop rapides, cassables par GPU + tables arc-en-ciel.\n- Mots de passe chiffrés (réversibles) ou en clair.\n- Le même sel statique pour tous les utilisateurs.\n\n## La norme (OWASP / ANSSI)\n1. **Argon2id** (recommandé), **bcrypt** (coût ≥ 10) ou **scrypt**.\n2. **Sel aléatoire unique par utilisateur**, intégré au hash (bcrypt le fait automatiquement).\n3. **Coût calibré** : ~100-300 ms par vérification côté serveur.\n4. Migration progressive : re-hachage transparent à la prochaine connexion correcte.\n\n## Bonus durcissement\n- 2FA (TOTP/WebAuthn) sur les comptes sensibles.\n- Limitation des tentatives + délais exponentiels.\n- Vérification contre les fuites connues (HaveIBeenPwned, k-anonymat).\n- Passkeys (WebAuthn) pour éliminer le mot de passe.\n\n## Réflexe Blue Team\n> Dans le dump : hash hexadécimal de 32 caractères et connexions instantanées = MD5 nu = incident notifiable.",
  },
  quiz: [
    {
      question: "Pourquoi MD5 est-il inadapté aux mots de passe ?",
      options: [
        "Il produit des hash trop longs",
        "Il est conçu pour la vitesse : des milliards de tentatives par seconde rendent le cassage trivial",
        "Il ne fonctionne qu'avec des mots de passe courts",
        "Il est illégal dans l'Union européenne",
      ],
      correctIndex: 1,
      explanation:
        "Le MD5 est optimisé pour la rapidité (somme de contrôle de fichiers). Pour un mot de passe, il faut l'inverse : une fonction volontairement lente et salée (bcrypt/Argon2id).",
    },
    {
      question: "À quoi sert le sel dans un hachage de mot de passe ?",
      options: [
        "À chiffrer le mot de passe pour le rendre réversible par les admins",
        "À rendre chaque hachage unique et à invalider les tables arc-en-ciel pré-calculées",
        "À raccourcir le hash pour économiser l'espace disque",
        "À accélérer la vérification côté serveur",
      ],
      correctIndex: 1,
      explanation:
        "Le sel aléatoire unique garantit que deux utilisateurs au même mot de passe ont des hash différents et qu'aucune table pré-calculée ne contient déjà la réponse : chaque cible doit être attaquée individuellement.",
    },
    {
      question: "Quelle est la fonction actuellement recommandée (OWASP/ANSSI) pour les mots de passe ?",
      options: [
        "SHA-512",
        "Argon2id (ou bcrypt/scrypt en alternative)",
        "MD5 avec un sel long",
        "AES-256",
      ],
      correctIndex: 1,
      explanation:
        "Argon2id est le vainqueur de la Password Hashing Competition, recommandé par l'OWASP. bcrypt (coût ≥ 10) et scrypt restent acceptés. AES est du chiffrement : réversible, donc inadapté.",
    },
    {
      question: "Une table arc-en-ciel fonctionne-t-elle contre bcrypt bien configuré ?",
      options: [
        "Oui, elle contient tous les hash bcrypt",
        "Non : le sel aléatoire par utilisateur rend toute pré-calculabilité inutile et le coût rend le recalcul prohibitif",
        "Oui, mais seulement pour les mots de passe courts",
        "Seulement si le serveur est lent",
      ],
      correctIndex: 1,
      explanation:
        "Une table doit être pré-calculée AVANT l'attaque. Avec un sel unique par utilisateur, aucune table générique ne correspond, et le coût (des centaines de ms par essai) rend le recalcul massif prohibitif.",
    },
    {
      question: "Que faire d'une base existante hachée en MD5 ?",
      options: [
        "Double-hacher : md5(bcrypt(md5)) pour tout migrer d'un coup",
        "Re-hacher chaque hash MD5 avec bcrypt dès maintenant, ou migrer à la volée à chaque connexion réussie puis forcer les réinitialisations",
        "Rien, ajouter juste un sel devant le MD5 pour les nouveaux comptes",
        "Passer les mots de passe en SHA-256",
      ],
      correctIndex: 1,
      explanation:
        "La migration sûre : hacher bcrypt(md5_hash) immédiatement OU re-hacher à la volée à la prochaine connexion (on connaît le clair), puis expirer les mots de passe. Bannir le double-hachage bricolé.",
    },
  ],
};
