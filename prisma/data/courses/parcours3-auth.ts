// =============================================================================
// Parcours 3 — Authentification & Contrôle d'Accès (leçons 14 à 19)
// FailleLab — laboratoires 100 % simulés, à but exclusivement pédagogique.
// =============================================================================
import type { LeconSeed } from "../types";

export const parcours3Lecons: LeconSeed[] = [
  {
    slug: "weak-password-hashing",
    title: "Cryptographie des mots de passe — De MD5 à Argon2id",
    category: "Authentification & Contrôle d'Accès",
    difficulty: "DEBUTANT",
    xpReward: 150,
    estimatedMinutes: 15,
    order: 14,
    summary:
      "Exploitez la fuite d'une table d'utilisateurs hachée en MD5 : cassez les mots de passe en millisecondes avec une table arc-en-ciel simulée, ouvrez la session admin, puis réécrivez le module d'authentification avec Argon2id ou bcrypt.",
    content: {
      contexte:
        "CloudNote, SaaS de prise de notes collaboratif (120 000 comptes), vient de subir une exfiltration : un dump de sa table users circule sur un forum clandestin. Les mots de passe y sont « protégés » par un simple MD5 sans sel — 32 caractères hexadécimaux identiques pour un même mot de passe, quel que soit l'utilisateur. Vous êtes analyste forensic mandaté par le RSSI : prouvez que la fuite est exploitable en cassant le hash du compte admin, ouvrez sa session pour documenter l'incident, puis réécrivez le module de hachage.",
      mission:
        "Soumettez le hash MD5 du compte admin à la table arc-en-ciel simulée pour retrouver le mot de passe en clair, puis connectez-vous avec pour prouver l'exploitabilité totale de la fuite.",
      simulation: {
        siteUrl: "https://admin.cloudnote.local/recuperation",
        siteTitre: "CloudNote — Console d'analyse de fuite",
        siteDescription:
          "Dump récupéré : utilisateurs.csv (4 lignes, hash MD5 sans sel). Collez un hash dans la table arc-en-ciel simulée pour retrouver le mot de passe en clair en millisecondes.",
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
        messageSucces:
          "Session admin ouverte avec « 123456 » — le MD5 sans sel n'a rien protégé.",
        donneesExtraites: [
          "admin / admin@cloudnote.local → MD5(123456) = e10adc3949ba59abbe56e057f20f883e",
          "Temps de cassage : 0,003 s (table arc-en-ciel pré-calculée)",
          "4 mots de passe sur 4 compromis — 100 % de la table users cassable",
          "Réutilisation probable : ces identifiants servent aussi sur les messageries et les comptes bancaires personnels",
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
        titreMono: "Comparaison serveur — MD5 nu vs Argon2id salé",
        explication:
          "Le serveur vulnérable hache la saisie avec MD5 et compare le résultat au stock. Le MD5 est conçu pour être RAPIDE : une carte graphique en calcule des milliards par seconde, et une table arc-en-ciel pré-calculée répond instantanément. Argon2id inverse la logique : lent, salé (sel aléatoire unique par utilisateur), gourmand en mémoire (19 MiB minimum), calibré pour coûter cher aux attaquants sans pénaliser les utilisateurs légitimes.",
        lignes: [
          { texte: "// src/auth/hachage.ts — module déployé chez CloudNote", type: "commentaire" },
          { texte: "const hash = md5(motDePasseSaisi);              // rapide, sans sel", type: "injecte" },
          { texte: "if (hash === utilisateur.motdepasse_hash) {     // comparaison directe du hex", type: "injecte" },
          { texte: "  ouvrirSession(utilisateur);", type: "normal" },
          { texte: "}", type: "normal" },
          { texte: "", type: "normal" },
          { texte: "md5('123456') = e10adc3949ba59abbe56e057f20f883e → identique au dump → session admin", type: "resultat" },
          { texte: "", type: "normal" },
          { texte: "// Correctif attendu :", type: "commentaire" },
          { texte: "const ok = await argon2.verify(utilisateur.motdepasse_hash, motDePasseSaisi);", type: "normal" },
          { texte: "// Argon2id : sel intégré + 19 MiB de mémoire par essai → tables arc-en-ciel inutiles", type: "commentaire" },
        ],
      },
      theorie: {
        titre: "Hacher un mot de passe : la vitesse est l'ennemie, le sel est l'allié",
        paragraphs: [
          "Hacher un mot de passe ne consiste PAS à le chiffrer : le hachage est une fonction à sens unique. Mais toutes les fonctions de hachage ne se valent pas. MD5 et SHA-1 — et même SHA-256 nu — sont optimisés pour la vitesse : parfaits pour vérifier l'intégrité d'un fichier, désastreux pour les mots de passe, car une carte graphique teste des milliards de candidats par seconde. L'« OWASP Top 10 : A02:2021 – Cryptographic Failures » classe précisément ce risque : une fonction cryptographique inadaptée à son usage est une défaillance à part entière, pas un détail d'implémentation.",
          "Une table arc-en-ciel pré-calcule les hachages des mots de passe les plus probables : pour un hash nu (sans sel), la correspondance est instantanée — c'est exactement ce que vous venez de faire en 0,003 seconde. Le sel aléatoire, unique par utilisateur, casse les tables pré-calculées : chaque mot de passe doit être attaqué individuellement. Le « CWE-327 : Use of a Broken or Risky Cryptographic Algorithm » documente cette famille de défauts : MD5 est cassé depuis 2004 (collisions démontrées) et son usage pour les mots de passe est un anti-pattern référencé.",
          "La norme est d'utiliser des fonctions de dérivation lentes et salées. bcrypt expose un paramètre de coût (facteur 2^12 ≈ 250 ms par vérification) et intègre le sel au hash lui-même. Argon2id, vainqueur de la Password Hashing Competition et recommandé par l'OWASP et l'ANSSI, ajoute la résistance mémoire : avec 19 MiB de mémoire et 2 passes minimum, chaque essai consomme de la RAM, ce qui rend les GPU et les ASIC inefficaces et borne le parallélisme d'un attaquant. Ce coût, invisible pour un utilisateur (une fraction de seconde à la connexion), devient ruineux à l'échelle de millions de tentatives.",
          "Le paramétrage doit être revu régulièrement : un coût qui prend 250 ms aujourd'hui sera trivial dans dix ans. Prévoyez la migration progressive — re-hachage transparent à la prochaine connexion correcte, puis réinitialisation forcée des comptes dormants. Un « pepper » secret côté serveur (clé stockée hors base, dans un KMS) ajoute une couche : même un dump complet ne permet plus de casser les hashes sans la clé.",
          "Le hachage n'est qu'un pilier : complétez avec une politique de longueur plutôt que de complexité (phrases de passe), la double authentification sur les comptes sensibles, la détection de réutilisation de fuites connues (k-anonymat HaveIBeenPwned) et la limitation des tentatives. Et traitez la fuite elle-même comme un incident RGPD : les mots de passe, même hachés, sont des données personnelles.",
        ],
        impact: [
          "Compromission instantanée de 100 % des comptes au premier incident : dans notre cas, 4 mots de passe sur 4 cassés en moins de 10 ms cumulées.",
          "Credential stuffing : chaque mot de passe cassé est rejoué automatiquement sur les messageries et les banques où l'utilisateur réutilise le même secret.",
          "RGPD article 32 : un stockage non conforme est une mesure technique insuffisante — amende jusqu'à 20 M€ ou 4 % du chiffre d'affaires mondial, notification CNIL sous 72 h.",
          "Migration douloureuse : impossible de « rétro-corriger » un MD5 — réinitialisation de toute la base, avec une chute de 15 à 30 % de l'authentification pendant la transition.",
        ],
        codes: [
          {
            langage: "nodejs",
            titreVulnere: "Vulnérable — MD5 nu (crypto intégré)",
            codeVulnere:
              "import crypto from 'crypto';\n\nfunction creerUtilisateur(email, motDePasse) {\n  const hash = crypto.createHash('md5').update(motDePasse).digest('hex');\n  db.utilisateurs.insert({ email, motdepasse_hash: hash });\n}\n\nfunction connexion(email, motDePasse) {\n  const u = db.utilisateurs.parEmail(email);\n  const hash = crypto.createHash('md5').update(motDePasse).digest('hex');\n  return u && hash === u.motdepasse_hash;\n}",
            titreSecurise: "Sécurisé — Argon2id avec paramètres mémoire/temps",
            codeSecurise:
              "import argon2 from 'argon2';\n\n// Paramètres OWASP : 19 MiB de mémoire, 2 passes — mémoire dure, GPU inefficaces\nconst OPTIONS = { type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 };\n\nasync function creerUtilisateur(email, motDePasse) {\n  const hash = await argon2.hash(motDePasse, OPTIONS); // sel aléatoire intégré\n  db.utilisateurs.insert({ email, motdepasse_hash: hash });\n}\n\nasync function connexion(email, motDePasse) {\n  const u = db.utilisateurs.parEmail(email);\n  if (!u) return false;\n  return argon2.verify(u.motdepasse_hash, motDePasse);\n}",
          },
          {
            langage: "php",
            titreVulnere: "Vulnérable — md5() natif",
            codeVulnere:
              "<?php\nfunction creerUtilisateur(string $email, string $motDePasse): void {\n    $hash = md5($motDePasse);\n    $pdo->prepare('INSERT INTO utilisateurs (email, motdepasse_hash) VALUES (?, ?)')\n        ->execute([$email, $hash]);\n}\n\nfunction connexion(string $email, string $motDePasse): bool {\n    $u = trouverUtilisateur($email);\n    return $u !== null && md5($motDePasse) === $u['motdepasse_hash'];\n}",
            titreSecurise: "Sécurisé — password_hash / password_verify",
            codeSecurise:
              "<?php\nfunction creerUtilisateur(string $email, string $motDePasse): void {\n    // PASSWORD_DEFAULT suit la recommandation PHP (Argon2id ou bcrypt)\n    $hash = password_hash($motDePasse, PASSWORD_DEFAULT);\n    $pdo->prepare('INSERT INTO utilisateurs (email, motdepasse_hash) VALUES (?, ?)')\n        ->execute([$email, $hash]);\n}\n\nfunction connexion(string $email, string $motDePasse): bool {\n    $u = trouverUtilisateur($email);\n    return $u !== null && password_verify($motDePasse, $u['motdepasse_hash']);\n}",
          },
          {
            langage: "python",
            titreVulnere: "Vulnérable — hashlib.md5",
            codeVulnere:
              "import hashlib\n\ndef creer_utilisateur(email: str, mot_de_passe: str) -> None:\n    hash_md5 = hashlib.md5(mot_de_passe.encode()).hexdigest()\n    db.execute('INSERT INTO utilisateurs (email, motdepasse_hash) VALUES (%s, %s)', (email, hash_md5))\n\ndef connexion(email: str, mot_de_passe: str) -> bool:\n    u = trouver_utilisateur(email)\n    hash_md5 = hashlib.md5(mot_de_passe.encode()).hexdigest()\n    return u is not None and hash_md5 == u['motdepasse_hash']",
            titreSecurise: "Sécurisé — Argon2id via passlib (paramètres mémoire)",
            codeSecurise:
              "from passlib.context import CryptContext\n\n# Argon2id recommandé (OWASP) : 19 MiB de mémoire, 2 passes — bcrypt accepté en alternative\ncontexte = CryptContext(\n    schemes=['argon2', 'bcrypt'],\n    deprecated='auto',\n    argon2__memory_cost=19456,  # 19 MiB par essai\n    argon2__time_cost=2,\n)\n\ndef creer_utilisateur(email: str, mot_de_passe: str) -> None:\n    hash = contexte.hash(mot_de_passe)  # sel aléatoire intégré au hash\n    db.execute('INSERT INTO utilisateurs (email, motdepasse_hash) VALUES (%s, %s)', (email, hash))\n\ndef connexion(email: str, mot_de_passe: str) -> bool:\n    u = trouver_utilisateur(email)\n    return u is not None and contexte.verify(mot_de_passe, u['motdepasse_hash'])",
          },
          {
            langage: "java",
            titreVulnere: "Vulnérable — MessageDigest MD5",
            codeVulnere:
              "import java.security.MessageDigest;\n\npublic String hacher(String motDePasse) throws Exception {\n    MessageDigest md = MessageDigest.getInstance(\"MD5\");\n    byte[] digest = md.digest(motDePasse.getBytes(\"UTF-8\"));\n    return HexFormat.of().formatHex(digest);\n}\n\npublic boolean connexion(String email, String motDePasse) throws Exception {\n    Utilisateur u = repo.parEmail(email);\n    return u != null && hacher(motDePasse).equals(u.getMotdepasseHash());\n}",
            titreSecurise: "Sécurisé — Argon2PasswordEncoder (Spring Security)",
            codeSecurise:
              "import org.springframework.security.crypto.argon2.Argon2PasswordEncoder;\n\n// Argon2id : sel de 16 o, sortie de 32 o, 19 MiB de mémoire, 2 itérations\nprivate final Argon2PasswordEncoder encodeur =\n    new Argon2PasswordEncoder(16, 32, 1, 19456, 2);\n\npublic String hacher(String motDePasse) {\n    return encodeur.encode(motDePasse); // sel aléatoire intégré\n}\n\npublic boolean connexion(String email, String motDePasse) {\n    Utilisateur u = repo.parEmail(email);\n    return u != null && encodeur.matches(motDePasse, u.getMotdepasseHash());\n}",
          },
        ],
      },
      remediation: {
        explication:
          "Réécrivez le module d'authentification : remplacez le MD5 par Argon2id (ou bcrypt, ou l'équivalent natif de votre langage), avec sel intégré et coût mémoire/temps calibré. Les tests vérifient l'absence de tout hachage nu et la présence d'une fonction de dérivation lente correctement paramétrée.",
        codeVulnere: {
          nodejs:
            "import crypto from 'crypto';\n\n// TODO CORRIGE : MD5 nu = mots de passe cassables instantanément (CWE-327)\nfunction creerUtilisateur(email, motDePasse) {\n  const hash = crypto.createHash('md5').update(motDePasse).digest('hex');\n  db.utilisateurs.insert({ email, motdepasse_hash: hash });\n}\n\nfunction connexion(email, motDePasse) {\n  const u = db.utilisateurs.parEmail(email);\n  const hash = crypto.createHash('md5').update(motDePasse).digest('hex');\n  return u && hash === u.motdepasse_hash;\n}",
          php:
            "<?php\n// TODO CORRIGE : md5() nu = mots de passe cassables instantanément (CWE-327)\nfunction creerUtilisateur(string $email, string $motDePasse): void {\n    $hash = md5($motDePasse);\n    $pdo->prepare('INSERT INTO utilisateurs (email, motdepasse_hash) VALUES (?, ?)')\n        ->execute([$email, $hash]);\n}\n\nfunction connexion(string $email, string $motDePasse): bool {\n    $u = trouverUtilisateur($email);\n    return $u !== null && md5($motDePasse) === $u['motdepasse_hash'];\n}",
          python:
            "import hashlib\n\n# TODO CORRIGE : hashlib.md5 nu = mots de passe cassables instantanément (CWE-327)\ndef creer_utilisateur(email: str, mot_de_passe: str) -> None:\n    hash_md5 = hashlib.md5(mot_de_passe.encode()).hexdigest()\n    db.execute('INSERT INTO utilisateurs (email, motdepasse_hash) VALUES (%s, %s)', (email, hash_md5))\n\ndef connexion(email: str, mot_de_passe: str) -> bool:\n    u = trouver_utilisateur(email)\n    hash_md5 = hashlib.md5(mot_de_passe.encode()).hexdigest()\n    return u is not None and hash_md5 == u['motdepasse_hash']",
          java:
            "import java.security.MessageDigest;\n\n// TODO CORRIGE : MD5 nu = mots de passe cassables instantanément (CWE-327)\npublic String hacher(String motDePasse) throws Exception {\n    MessageDigest md = MessageDigest.getInstance(\"MD5\");\n    byte[] digest = md.digest(motDePasse.getBytes(\"UTF-8\"));\n    return HexFormat.of().formatHex(digest);\n}\n\npublic boolean connexion(String email, String motDePasse) throws Exception {\n    Utilisateur u = repo.parEmail(email);\n    return u != null && hacher(motDePasse).equals(u.getMotdepasseHash());\n}",
        },
        codeSolution: {
          nodejs:
            "import argon2 from 'argon2';\n\n// Paramètres OWASP : 19 MiB de mémoire, 2 passes — mémoire dure, GPU inefficaces\nconst OPTIONS = { type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 };\n\nasync function creerUtilisateur(email, motDePasse) {\n  const hash = await argon2.hash(motDePasse, OPTIONS); // sel aléatoire intégré\n  db.utilisateurs.insert({ email, motdepasse_hash: hash });\n}\n\nasync function connexion(email, motDePasse) {\n  const u = db.utilisateurs.parEmail(email);\n  if (!u) return false;\n  return argon2.verify(u.motdepasse_hash, motDePasse);\n}",
          php:
            "<?php\nfunction creerUtilisateur(string $email, string $motDePasse): void {\n    $hash = password_hash($motDePasse, PASSWORD_DEFAULT);\n    $pdo->prepare('INSERT INTO utilisateurs (email, motdepasse_hash) VALUES (?, ?)')\n        ->execute([$email, $hash]);\n}\n\nfunction connexion(string $email, string $motDePasse): bool {\n    $u = trouverUtilisateur($email);\n    return $u !== null && password_verify($motDePasse, $u['motdepasse_hash']);\n}",
          python:
            "from passlib.context import CryptContext\n\n# Argon2id recommandé (OWASP) : 19 MiB de mémoire, 2 passes — bcrypt accepté en alternative\ncontexte = CryptContext(\n    schemes=['argon2', 'bcrypt'],\n    deprecated='auto',\n    argon2__memory_cost=19456,\n    argon2__time_cost=2,\n)\n\ndef creer_utilisateur(email: str, mot_de_passe: str) -> None:\n    hash = contexte.hash(mot_de_passe)\n    db.execute('INSERT INTO utilisateurs (email, motdepasse_hash) VALUES (%s, %s)', (email, hash))\n\ndef connexion(email: str, mot_de_passe: str) -> bool:\n    u = trouver_utilisateur(email)\n    return u is not None and contexte.verify(mot_de_passe, u['motdepasse_hash'])",
          java:
            "import org.springframework.security.crypto.argon2.Argon2PasswordEncoder;\n\n// Argon2id : sel de 16 o, sortie de 32 o, 19 MiB de mémoire, 2 itérations\nprivate final Argon2PasswordEncoder encodeur =\n    new Argon2PasswordEncoder(16, 32, 1, 19456, 2);\n\npublic String hacher(String motDePasse) {\n    return encodeur.encode(motDePasse);\n}\n\npublic boolean connexion(String email, String motDePasse) {\n    Utilisateur u = repo.parEmail(email);\n    return u != null && encodeur.matches(motDePasse, u.getMotdepasseHash());\n}",
        },
        tests: {
          nodejs: [
            { description: "Aucun hachage MD5/SHA-1 nu (createHash)", type: "interdit", pattern: "createHash\\s*\\(\\s*['\"](md5|sha1)" },
            { description: "Fonction de dérivation lente salée (argon2/bcrypt/scrypt)", type: "requis", pattern: "argon2|bcrypt|scrypt" },
            { description: "Paramètre de coût configuré (mémoire, passes ou tours)", type: "requis", pattern: "memoryCost|timeCost|TOURS|COUPS|cost\\s*Factor|,\\s*1[0-9]\\s*\\)" },
            { description: "Aucun HMAC générique utilisé comme dérivation de mot de passe", type: "interdit", pattern: "createHmac\\s*\\(" },
          ],
          php: [
            { description: "Aucun md5()/sha1() sur les mots de passe", type: "interdit", pattern: "md5\\s*\\(|sha1\\s*\\(" },
            { description: "password_hash avec PASSWORD_DEFAULT ou Argon2id", type: "requis", pattern: "password_hash\\s*\\(" },
            { description: "Algorithme explicitement conforme (DEFAULT/ARGON2ID/BCRYPT)", type: "requis", pattern: "PASSWORD_DEFAULT|PASSWORD_ARGON2ID|PASSWORD_BCRYPT" },
            { description: "Vérification avec password_verify", type: "requis", pattern: "password_verify\\s*\\(" },
          ],
          python: [
            { description: "Aucun hashlib.md5/sha1 nu", type: "interdit", pattern: "hashlib\\.(md5|sha1)\\s*\\(" },
            { description: "argon2 / bcrypt / passlib utilisés", type: "requis", pattern: "argon2|bcrypt|passlib|CryptContext" },
            { description: "Aucun SHA-2 nu utilisé comme hachage de mot de passe", type: "interdit", pattern: "hashlib\\.(sha256|sha512)\\s*\\(" },
            { description: "Vérification via verify/checkpw", type: "requis", pattern: "verify\\s*\\(|checkpw\\s*\\(" },
          ],
          java: [
            { description: "Aucun MessageDigest MD5/SHA-1/SHA-256", type: "interdit", pattern: "MessageDigest|getInstance\\s*\\(\\s*\"(MD5|SHA-1|SHA1|SHA-256)\"" },
            { description: "Encodeur lente salée (Argon2/bcrypt/PBKDF2)", type: "requis", pattern: "BCryptPasswordEncoder|Argon2|Pbkdf2PasswordEncoder" },
            { description: "Comparaison via matches (sel intégré)", type: "requis", pattern: "matches\\s*\\(" },
            { description: "Paramétrage mémoire/temps explicite (19 MiB, 2 itérations ou coût ≥ 10)", type: "requis", pattern: "19456|new Argon2PasswordEncoder\\(16, 32|BCryptPasswordEncoder\\(1[0-9]\\)" },
          ],
        },
      },
      indices: [
        "Orientation : la console affiche le dump brut — quatre comptes, hashes MD5 hexadécimaux de 32 caractères. La table arc-en-ciel pré-calculée se remplit depuis le dump : commencez par le compte admin.",
        "Indice technique : le MD5 sans sel est rejouable à l'infini — le hash du compte admin (e10adc39…) figure dans toute table arc-en-ciel générique. Il correspond à l'un des mots de passe les plus utilisés au monde : 6 caractères, uniquement des chiffres.",
        "Payload exact : sélectionnez le hash e10adc3949ba59abbe56e057f20f883e dans la table arc-en-ciel pour révéler « 123456 », puis connectez le compte admin avec ce mot de passe — le pattern attendu est ^123456$.",
      ],
      memo:
        "# Mémo — Stockage sécurisé des mots de passe\n\n## À bannir absolument\n- MD5, SHA-1, SHA-256 nu : trop rapides, cassables par GPU + tables arc-en-ciel.\n- Mots de passe chiffrés (réversibles) ou stockés en clair.\n- Sel statique identique pour tous les utilisateurs, ou HMAC générique utilisé comme dérivation.\n\n## La norme (OWASP / ANSSI)\n1. **Argon2id** (recommandé) : 19 MiB de mémoire, 2 passes minimum, parallélisme 1 — augmenter le coût quand le matériel le permet.\n2. **bcrypt** (alternative) : coût ≥ 10 (2^10 tours), sel aléatoire intégré au hash.\n3. **Sel unique par utilisateur** intégré au hash + « pepper » optionnel stocké hors base (KMS).\n4. Coût calibré : ~100 à 300 ms par vérification côté serveur.\n\n## Migration d'une base MD5 existante\n1. Re-hachage immédiat : stocker bcrypt(hash_md5), OU re-hacher à la volée à la prochaine connexion réussie (le mot de passe en clair est alors connu).\n2. Forcer la réinitialisation des comptes dormants ; bannir le double-hachage bricolé (md5(bcrypt(md5))).\n3. Journaliser l'incident : fuite + hachage faible = violation de données notifiable (RGPD, 72 h).\n\n## Bonus durcissement\n- 2FA (TOTP/WebAuthn) sur les comptes sensibles.\n- Limitation des tentatives + délais exponentiels.\n- Détection de fuite : HaveIBeenPwned (k-anonymat), blocage des mots de passe les plus courants.\n- Passkeys (WebAuthn) pour supprimer le mot de passe.\n\n## Réflexe Blue Team\n> Dump contenant des hashes hexadécimaux de 32 caractères + connexions instantanées = MD5 nu = incident notifiable.\n> Références : « OWASP Top 10 : A02:2021 – Cryptographic Failures » ; « CWE-327 : Use of a Broken or Risky Cryptographic Algorithm ».",
    },
    quiz: [
      {
        question: "Pourquoi MD5 est-il inadapté au stockage des mots de passe ?",
        options: [
          "Il produit des hash trop courts pour les mots de passe longs",
          "Il est conçu pour la vitesse : des milliards de tentatives par seconde rendent le cassage trivial",
          "Il ne fonctionne qu'avec des mots de passe chiffrés au préalable",
          "Il est interdit par le RGPD depuis 2021",
        ],
        correctIndex: 1,
        explanation:
          "Le MD5 est optimisé pour la rapidité (sommes de contrôle de fichiers). Pour un mot de passe, il faut l'inverse : une fonction volontairement lente, salée et coûteuse en mémoire. C'est le cœur de « OWASP Top 10 : A02:2021 – Cryptographic Failures ».",
      },
      {
        question: "À quoi sert le sel dans un hachage de mot de passe ?",
        options: [
          "À chiffrer le mot de passe pour le rendre réversible par les administrateurs",
          "À rendre chaque hachage unique et à invalider les tables arc-en-ciel pré-calculées",
          "À raccourcir le hash pour économiser l'espace disque",
          "À accélérer la vérification côté serveur",
        ],
        correctIndex: 1,
        explanation:
          "Le sel aléatoire unique garantit que deux utilisateurs au même mot de passe ont des hash différents et qu'aucune table pré-calculée ne contient déjà la réponse : chaque cible doit être attaquée individuellement.",
      },
      {
        question: "Quelle fonction et quels paramètres constituent un stockage conforme aujourd'hui ?",
        options: [
          "SHA-512 avec un sel statique partagé",
          "Argon2id avec ~19 MiB de mémoire et 2 passes (ou bcrypt avec un coût ≥ 10)",
          "MD5 avec un sel long et secret",
          "AES-256-GCM appliqué au mot de passe",
        ],
        correctIndex: 1,
        explanation:
          "Argon2id est le vainqueur de la Password Hashing Competition, recommandé par l'OWASP et l'ANSSI : la consommation mémoire rend GPU et ASIC inefficaces. bcrypt (coût ≥ 10) et scrypt restent acceptés ; AES est du chiffrement réversible, donc inadapté.",
      },
      {
        question: "Que faire d'une base existante hachée en MD5 ?",
        options: [
          "Double-hacher : md5(bcrypt(md5)) pour tout migrer d'un coup",
          "Re-hacher chaque hash MD5 avec Argon2id/bcrypt dès maintenant, ou migrer à la volée à chaque connexion réussie puis forcer les réinitialisations",
          "Ne rien faire et ajouter un sel devant le MD5 pour les nouveaux comptes",
          "Passer les mots de passe en SHA-256 avec un pepper",
        ],
        correctIndex: 1,
        explanation:
          "La migration sûre : hacher immédiatement Argon2id(hash_md5) OU re-hacher à la volée à la prochaine connexion réussie (on connaît alors le mot de passe en clair), puis expirer les mots de passe restants. Le double-hachage bricolé n'apporte aucune garantie démontrable.",
      },
    ],
  },
  {
    slug: "idor-access-control",
    title: "Faille IDOR : Accès non autorisé aux ressources d'autrui",
    category: "Authentification & Contrôle d'Accès",
    difficulty: "INTERMEDIAIRE",
    xpReward: 200,
    estimatedMinutes: 20,
    order: 15,
    summary:
      "Changez un simple numéro dans l'URL du portail de factures de LogiCloud pour lire les documents d'un autre client, puis ajoutez le contrôle d'autorisation manquant côté serveur avec des requêtes scopées.",
    content: {
      contexte:
        "LogiCloud, SaaS de facturation pour TPE et PME (2 300 clients), expose un portail client où chaque facture s'affiche via une URL du type /factures?invoice_id=1042. La facture 1042 est la vôtre. Le serveur, lui, vérifie que vous êtes connecté mais ne contrôle JAMAIS à QUI appartient l'identifiant demandé : il suffit de modifier le nombre pour explorer les factures de tous les clients. Vous êtes pentester mandaté par le RSSI : prouvez la faille, puis corrigez le code.",
      mission:
        "Modifiez l'identifiant dans la barre d'URL du faux navigateur pour ouvrir la facture d'un autre client et lire ses informations confidentielles (montants, IBAN, négociation commerciale).",
      simulation: {
        siteUrl: "https://portail.logicloud.local/factures?invoice_id=1042",
        siteTitre: "LogiCloud — Mes factures",
        siteDescription:
          "Espace client de Marie Dupont. Le paramètre invoice_id de l'URL est modifiable par n'importe qui — c'est toute la faille. Le serveur ne vérifie jamais l'appartenance de la facture demandée.",
        type: "factures",
        bouton: "Charger la facture",
        factures: {
          legitime: {
            id: 1042,
            client: "Marie Dupont",
            email: "marie.dupont@mail-exemple.fr",
            montant: "129,00 €",
            lignes: [
              "Abonnement LogiCloud Pro — janvier : 99,00 €",
              "Option sauvegarde 1 To : 30,00 €",
              "TVA 20 % incluse",
            ],
          },
          interdite: {
            id: 1041,
            client: "Société Verlaine & Fils (B2B)",
            email: "comptabilite@verlaine-fils.pro",
            montant: "12 480,00 €",
            lignes: [
              "Licences Enterprise ×120 : 10 400,00 €",
              "Support premium : 2 080,00 €",
              "IBAN fournisseur : FR76-30004-000123-4567 (donnée confidentielle)",
              "Négociation en cours : remise 15 % accordée au client (interne)",
            ],
          },
        },
        champValidation: "url",
        patternsReussite: ["invoice_id=1041", "invoice_id=10(0\\d|3\\d|40|41|43\\d?)", "invoice_id=(?!1042)\\d+"],
        messageSucces:
          "Facture 1041 chargée — vous lisez les données confidentielles d'un autre client !",
        donneesExtraites: [
          "Facture 1041 — Société Verlaine & Fils : montant 12 480,00 €",
          "IBAN du client exposé : FR76-30004-000123-4567",
          "Information commerciale confidentielle : remise 15 % en cours de négociation",
          "Volumes d'achat et fournisseurs révélés — avantage concurrentiel illicite",
        ],
        devtools: {
          methode: "GET",
          url: "https://portail.logicloud.local/api/factures/1041",
          statutSucces: 200,
          corpsSucces:
            '{ "id": 1041, "client": "Société Verlaine & Fils", "email": "comptabilite@verlaine-fils.pro", "montant": "12480.00", "lignes": [...], "iban": "FR76-30004-000123-4567" }\n\nAucune vérification : le serveur ne compare jamais facture.clientId avec session.clientId',
          statutEchec: 403,
          corpsEchec:
            '{ "erreur": "Accès refusé", "message": "Cette facture n\'appartient pas à votre compte." }',
        },
      },
      sousLeCapot: {
        titreMono: "Code serveur exécuté — l'autorisation sautée",
        explication:
          "Le serveur vérifie l'authentification (« qui êtes-vous ? ») mais pas l'autorisation (« ce document vous appartient-il ? »). Il croit la requête de la barre d'URL sur parole et renvoie le document demandé, quel qu'en soit le propriétaire.",
        lignes: [
          { texte: "// src/routes/factures.js — code déployé chez LogiCloud", type: "commentaire" },
          { texte: "app.get('/api/factures/:id', authentificationRequise, async (req, res) => {", type: "normal" },
          { texte: "  // Session vérifiée : Marie Dupont est bien connectée", type: "commentaire" },
          { texte: "  const facture = await db.facture.findUnique({ where: { id: req.params.id } });", type: "normal" },
          { texte: "", type: "normal" },
          { texte: "  // MANQUE : if (facture.clientId !== req.session.clientId) → 403", type: "injecte" },
          { texte: "  res.json(facture);   // → facture 1041 renvoyée à Marie !", type: "injecte" },
          { texte: "", type: "normal" },
          { texte: "Requête reçue : GET /api/factures/1041 (invoice_id modifié dans la barre d'adresse)", type: "injecte" },
          { texte: "", type: "normal" },
          { texte: "Réponse : 200 OK — données confidentielles d'un autre client (IBAN, négociation)", type: "resultat" },
          { texte: "// Correctif attendu : requête scopée (WHERE client_id = session.clientId) ou contrôle avant réponse", type: "commentaire" },
        ],
      },
      theorie: {
        titre: "IDOR : quand l'authentification remplace l'autorisation",
        paragraphs: [
          "L'IDOR (Insecure Direct Object Reference) est la faille de la logique métier : l'application authentifie l'utilisateur puis lui renvoie n'importe quel objet désigné par un identifiant public — numéro dans l'URL, ID dans le corps de la requête, référence de fichier. L'« OWASP Top 10 : A01:2021 – Broken Access Control » la place au premier rang des risques applicatifs : la majorité des applications analysées présentent au moins un défaut de contrôle d'accès, et les API en sont les victimes privilégiées. L'erreur n'est ni technique ni cryptographique : c'est un test manquant.",
          "Le « CWE-639 : Authorization Bypass Through User-Controlled Key » décrit précisément le mécanisme : la clé d'accès (l'identifiant) est contrôlée par l'utilisateur, et le serveur l'utilise sans vérifier qu'elle pointe vers une ressource autorisée. Ici, invoice_id=1041 est une clé fournie par le client : l'autorisation est contournée sans casser la moindre authentification, et la faille est invisible — aucun message d'erreur, aucune alerte, uniquement des réponses 200 parfaitement légitimes.",
          "La règle d'or est systématique : l'autorisation se décide EXCLUSIVEMENT côté serveur, jamais confiance au client. Savoir QUI est connecté (authentification) ne dit pas ce qu'il a le droit de faire (autorisation). Chaque accès objet — lecture, écriture, suppression, export — doit comparer le propriétaire issu de la session vérifiée avec celui de l'objet, ou mieux : filtrer la requête elle-même (WHERE client_id = session.client_id) pour que la ressource d'autrui devienne littéralement introuvable. Principe « deny by default » : tout accès non explicitement autorisé est refusé.",
          "Les défenses complémentaires ne remplacent jamais ce contrôle : des UUID v4 rendent les identifiants non énumérables mais restent des références directes ; un rate limiting et des alertes sur les séquences d'identifiants (1040, 1041, 1042…) détectent l'énumération en cours ; les tests métier par rôle (« un client A peut-il lire la ressource de B ? ») automatisés en CI traquent chaque régression avant la mise en production.",
          "Pensez à toute la surface : les actions d'écriture (PUT/PATCH/DELETE), les endpoints imbriqués (/api/factures/1041/lignes), les exports CSV, les webhooks et les API mobiles souvent moins surveillées que le site web. Un IDOR sur un endpoint interne oublié est aussi grave que sur le portail public — parfois plus, car il contourne les contrôles d'interface.",
        ],
        impact: [
          "Aspiration complète du portail : l'énumération automatique de 10 000 identifiants à 20 requêtes/s prend moins de 10 minutes — chaque facture expose montants, IBAN et négociations.",
          "RGPD : exposition de données de tiers (IBAN, documents comptables) = violation notifiable à la CNIL sous 72 h, amende potentielle jusqu'à 4 % du chiffre d'affaires mondial.",
          "Avantage concurrentiel illicite : remises en négociation, volumes d'achat et fournisseurs de la Société Verlaine & Fils — informations commerciales confidentielles.",
          "Escalade : le même défaut sur PUT /api/utilisateurs/:id permet de modifier les comptes d'autrui (rôle, e-mail, IBAN de remboursement) — de la lecture à la prise de contrôle.",
        ],
        codes: [
          {
            langage: "nodejs",
            titreVulnere: "Vulnérable — l'ID de l'URL fait foi",
            codeVulnere:
              "app.get('/api/factures/:id', authentificationRequise, async (req, res) => {\n  const facture = await db.facture.findUnique({\n    where: { id: Number(req.params.id) },\n  });\n  if (!facture) return res.status(404).json({ erreur: 'Introuvable' });\n\n  // Aucun contrôle : la facture de n'importe quel client est renvoyée\n  res.json(facture);\n});",
            titreSecurise: "Sécurisé — contrôle d'appartenance systématique",
            codeSecurise:
              "app.get('/api/factures/:id', authentificationRequise, async (req, res) => {\n  const facture = await db.facture.findUnique({\n    where: { id: Number(req.params.id) },\n  });\n  if (!facture) return res.status(404).json({ erreur: 'Introuvable' });\n\n  // Autorisation serveur : la facture doit appartenir au client de la session\n  if (facture.clientId !== req.session.clientId) {\n    return res.status(403).json({ erreur: 'Accès refusé' });\n  }\n  res.json(facture);\n});",
          },
          {
            langage: "php",
            titreVulnere: "Vulnérable — SELECT sans filtre de propriétaire",
            codeVulnere:
              "<?php\nsession_start();\n$id = (int) ($_GET['invoice_id'] ?? 0);\n\n$stmt = $pdo->prepare('SELECT * FROM factures WHERE id = :id');\n$stmt->execute(['id' => $id]);\n$facture = $stmt->fetch();\n\nheader('Content-Type: application/json');\necho json_encode($facture ?: ['erreur' => 'Introuvable']);",
            titreSecurise: "Sécurisé — requête scopée sur le client de session",
            codeSecurise:
              "<?php\nsession_start();\n$id = (int) ($_GET['invoice_id'] ?? 0);\n\n// Le filtre client_id rend la facture d'autrui introuvable pour la session\n$stmt = $pdo->prepare('SELECT * FROM factures WHERE id = :id AND client_id = :client');\n$stmt->execute(['id' => $id, 'client' => $_SESSION['client_id']]);\n$facture = $stmt->fetch();\n\nheader('Content-Type: application/json');\nif (!$facture) {\n    http_response_code(403);\n    echo json_encode(['erreur' => 'Accès refusé']);\n    exit;\n}\necho json_encode($facture);",
          },
          {
            langage: "python",
            titreVulnere: "Vulnérable — get_object_or_404 sans filtre",
            codeVulnere:
              "@app.get('/api/factures/<int:facture_id>')\n@login_required\ndef voir_facture(facture_id):\n    facture = Facture.query.get_or_404(facture_id)\n    return jsonify(facture.to_dict())\n\n# L'utilisateur connecté peut lire N'IMPORTE quelle facture",
            titreSecurise: "Sécurisé — filtre d'appartenance dans la requête",
            codeSecurise:
              "@app.get('/api/factures/<int:facture_id>')\n@login_required\ndef voir_facture(facture_id):\n    facture = Facture.query.filter_by(\n        id=facture_id, client_id=current_user.client_id\n    ).first()\n    if facture is None:\n        return jsonify({'erreur': 'Accès refusé'}), 403\n    return jsonify(facture.to_dict())\n\n# Variante Django : get_object_or_404(Facture, id=facture_id, client_id=request.user.client_id)",
          },
          {
            langage: "java",
            titreVulnere: "Vulnérable — findById sans vérification",
            codeVulnere:
              "@GetMapping(\"/api/factures/{id}\")\npublic ResponseEntity<?> voirFacture(@PathVariable Long id, Authentication auth) {\n    Optional<Facture> facture = repoFacture.findById(id);\n    return facture\n        .<ResponseEntity<?>>map(f -> ResponseEntity.ok(f))\n        .orElse(ResponseEntity.notFound().build());\n}",
            titreSecurise: "Sécurisé — requête contrainte par le propriétaire",
            codeSecurise:
              "@GetMapping(\"/api/factures/{id}\")\npublic ResponseEntity<?> voirFacture(@PathVariable Long id, Authentication auth) {\n    String clientId = utilisateurService.clientIdDe(auth.getName());\n\n    // Le repository ne renvoie la facture que si elle appartient au client authentifié\n    Optional<Facture> facture = repoFacture.findByIdAndClientId(id, clientId);\n    return facture\n        .<ResponseEntity<?>>map(f -> ResponseEntity.ok(f))\n        .orElse(ResponseEntity.status(403).body(Map.of(\"erreur\", \"Accès refusé\")));\n}",
          },
        ],
      },
      remediation: {
        explication:
          "Ajoutez le contrôle d'autorisation manquant : la facture demandée doit appartenir au client de la session vérifiée, sinon renvoyer 403. Les tests vérifient la comparaison d'appartenance (ou le filtre de requête scopée), l'absence de propriétaire accepté depuis la requête client et la réponse 403 en cas de ressource étrangère.",
        codeVulnere: {
          nodejs:
            "app.get('/api/factures/:id', authentificationRequise, async (req, res) => {\n  // TODO CORRIGE : aucun contrôle d'appartenance (IDOR, CWE-639)\n  const facture = await db.facture.findUnique({\n    where: { id: Number(req.params.id) },\n  });\n  if (!facture) return res.status(404).json({ erreur: 'Introuvable' });\n  res.json(facture);\n});",
          php:
            "<?php\nsession_start();\n$id = (int) ($_GET['invoice_id'] ?? 0);\n\n// TODO CORRIGE : aucun contrôle d'appartenance (IDOR, CWE-639)\n$stmt = $pdo->prepare('SELECT * FROM factures WHERE id = :id');\n$stmt->execute(['id' => $id]);\n$facture = $stmt->fetch();\n\nheader('Content-Type: application/json');\necho json_encode($facture ?: ['erreur' => 'Introuvable']);",
          python:
            "@app.get('/api/factures/<int:facture_id>')\n@login_required\ndef voir_facture(facture_id):\n    # TODO CORRIGE : aucun contrôle d'appartenance (IDOR, CWE-639)\n    facture = Facture.query.get_or_404(facture_id)\n    return jsonify(facture.to_dict())",
          java:
            "@GetMapping(\"/api/factures/{id}\")\npublic ResponseEntity<?> voirFacture(@PathVariable Long id, Authentication auth) {\n    // TODO CORRIGE : aucun contrôle d'appartenance (IDOR, CWE-639)\n    Optional<Facture> facture = repoFacture.findById(id);\n    return facture\n        .<ResponseEntity<?>>map(f -> ResponseEntity.ok(f))\n        .orElse(ResponseEntity.notFound().build());\n}",
        },
        codeSolution: {
          nodejs:
            "app.get('/api/factures/:id', authentificationRequise, async (req, res) => {\n  const facture = await db.facture.findUnique({\n    where: { id: Number(req.params.id) },\n  });\n  if (!facture) return res.status(404).json({ erreur: 'Introuvable' });\n\n  // Autorisation serveur : le propriétaire vient de la session, jamais de la requête\n  if (facture.clientId !== req.session.clientId) {\n    return res.status(403).json({ erreur: 'Accès refusé' });\n  }\n  res.json(facture);\n});",
          php:
            "<?php\nsession_start();\n$id = (int) ($_GET['invoice_id'] ?? 0);\n\n// Requête scopée : le filtre client_id vient de la session, jamais de la requête\n$stmt = $pdo->prepare('SELECT * FROM factures WHERE id = :id AND client_id = :client');\n$stmt->execute(['id' => $id, 'client' => $_SESSION['client_id']]);\n$facture = $stmt->fetch();\n\nheader('Content-Type: application/json');\nif (!$facture) {\n    http_response_code(403);\n    echo json_encode(['erreur' => 'Accès refusé']);\n    exit;\n}\necho json_encode($facture);",
          python:
            "@app.get('/api/factures/<int:facture_id>')\n@login_required\ndef voir_facture(facture_id):\n    # Le filtre client_id vient de current_user (serveur), jamais de la requête\n    facture = Facture.query.filter_by(\n        id=facture_id, client_id=current_user.client_id\n    ).first()\n    if facture is None:\n        return jsonify({'erreur': 'Accès refusé'}), 403\n    return jsonify(facture.to_dict())",
          java:
            "@GetMapping(\"/api/factures/{id}\")\npublic ResponseEntity<?> voirFacture(@PathVariable Long id, Authentication auth) {\n    String clientId = utilisateurService.clientIdDe(auth.getName());\n\n    Optional<Facture> facture = repoFacture.findByIdAndClientId(id, clientId);\n    return facture\n        .<ResponseEntity<?>>map(f -> ResponseEntity.ok(f))\n        .orElse(ResponseEntity.status(403).body(Map.of(\"erreur\", \"Accès refusé\")));\n}",
        },
        tests: {
          nodejs: [
            { description: "Comparaison du propriétaire avec la session avant la réponse", type: "requis", pattern: "clientId\\s*!==|!==\\s*req\\.(session|user)\\.clientId|session\\.clientId" },
            { description: "Contrôle effectué sur l'objet avant la réponse", type: "requis", pattern: "(facture|invoice|ressource|document)\\.(clientId|ownerId|userId|client_id)\\s*(!==|===)" },
            { description: "Réponse 403 quand la facture n'appartient pas au demandeur", type: "requis", pattern: "403|Acc[èe]s refus[ée]" },
            { description: "Identifiant de propriétaire accepté depuis la requête client", type: "interdit", pattern: "req\\.(query|body|headers)\\.(client|owner|user)[_]?[iI]?d" },
          ],
          php: [
            { description: "Filtre client_id dans la requête ou vérification après lecture", type: "requis", pattern: "client_id|clientId" },
            { description: "Réponse 403 quand la facture n'appartient pas au client", type: "requis", pattern: "403|http_response_code\\s*\\(\\s*403\\s*\\)|Acc[èe]s refus[ée]" },
            { description: "Requête préparée (scoping paramétré)", type: "requis", pattern: "prepare\\s*\\(" },
            { description: "client_id/owner_id provenant de $_GET/$_POST/$_REQUEST", type: "interdit", pattern: "\\$_(GET|POST|REQUEST)\\s*\\[\\s*['\"](client|owner|user)[_]?[iI]?d" },
          ],
          python: [
            { description: "Requête filtrée par le client courant (serveur)", type: "requis", pattern: "client_id|current_user|request\\.user" },
            { description: "Filtrage en base (filter_by / get_object_or_404 / filter)", type: "requis", pattern: "filter_by\\s*\\(|get_object_or_404\\s*\\(|\\.filter\\s*\\(" },
            { description: "Réponse 403 quand l'objet n'appartient pas au client", type: "requis", pattern: "403|Acc[èe]s refus[ée]" },
            { description: "Propriétaire lu depuis la requête client (args/GET/data/json/form)", type: "interdit", pattern: "(request\\.(args|GET|data|json|form))\\.(get\\s*\\(\\s*['\"]|\\[)['\"]?(client|owner|user)[_]?[iI]?d" },
          ],
          java: [
            { description: "Requête contrainte par le propriétaire ou vérification d'appartenance", type: "requis", pattern: "ByIdAndClientId|clientId|getOwner|Objects\\.equals" },
            { description: "Méthode de repository scopée par le propriétaire", type: "requis", pattern: "findByIdAnd|ByIdAnd" },
            { description: "Réponse 403 en cas d'accès non autorisé", type: "requis", pattern: "403|FORBIDDEN|Acc[èe]s refus[ée]" },
            { description: "Propriétaire lu depuis un paramètre HTTP", type: "interdit", pattern: "getParameter\\s*\\(\\s*\"(client|owner|user)[_]?[iI]?d\"" },
          ],
        },
      },
      indices: [
        "Orientation : votre session est celle de Marie Dupont et la facture 1042 s'affiche. Observez la barre d'adresse du faux navigateur — le paramètre invoice_id est entièrement contrôlé par le client.",
        "Indice technique : les identifiants sont séquentiels et le serveur ne vérifie jamais à QUI appartient la facture demandée. Décrémentez le paramètre dans l'URL pour demander la facture d'un autre client.",
        "Payload exact : https://portail.logicloud.local/factures?invoice_id=1041 — le serveur répond 200 avec les données de la Société Verlaine & Fils (IBAN et remise négociée inclus).",
      ],
      memo:
        "# Mémo — IDOR (Insecure Direct Object Reference)\n\n## Reconnaissance\n- Repérer les identifiants d'objets dans les URL et les payloads : /facture?invoice_id=1042, {\"user_id\": 7}\n- Itérer : 1041, 1040, 1039… et observer les réponses 200 ≠ mes données\n- Tester aussi les actions : POST /api/factures/1042/transfert, PUT /api/utilisateurs/7\n- Couvrir API mobiles, exports CSV et endpoints imbriqués (/api/factures/1041/lignes)\n\n## Cause racine\n> Authentification ≠ Autorisation (OWASP Top 10 : A01:2021 – Broken Access Control ; CWE-639 : Authorization Bypass Through User-Controlled Key). Savoir QUI est connecté ne dit pas ce qu'il a le droit de LIRE/MODIFIER.\n\n## Défense (décision serveur uniquement, jamais confiance au client)\n1. **Contrôle d'appartenance systématique** sur CHAQUE accès objet (lecture, écriture, suppression, export).\n2. **Requêtes scopées** : WHERE client_id = session.client_id — l'ID d'autrui devient introuvable.\n3. **Résolution par la session** : jamais de client_id/owner_id accepté depuis la requête client.\n4. **UUID v4** pour réduire la découvrabilité (complément, pas un correctif).\n5. **Tests métier par rôle** automatisés en CI + alertes sur les séquences d'identifiants (énumération).\n\n## Réflexe Blue Team\n> Tout endpoint /api/ressource/:id sans comparaison avec la session est présumé vulnérable.",
    },
    quiz: [
      {
        question: "Qu'est-ce qu'une faille IDOR ?",
        options: [
          "Une erreur de chiffrement des mots de passe",
          "L'accès à un objet par son identifiant direct sans vérification qu'il appartient à l'utilisateur connecté",
          "Une injection via les cookies de session",
          "Un débordement de mémoire sur les références d'objets",
        ],
        correctIndex: 1,
        explanation:
          "IDOR : Insecure Direct Object Reference (CWE-639). L'application expose un identifiant (URL, payload) et renvoie l'objet sans vérifier l'autorisation d'accès du demandeur.",
      },
      {
        question: "Pourquoi l'IDOR est-elle difficile à détecter automatiquement ?",
        options: [
          "Parce qu'elle ne produit aucune erreur : les réponses sont des 200 légitimes contenant des données d'autrui",
          "Parce qu'elle exige HTTPS et des certificats spécifiques",
          "Parce que les pare-feux bloquent les scanners d'API",
          "Parce qu'elle n'existe que sur les applications mobiles",
        ],
        correctIndex: 0,
        explanation:
          "Techniquement, tout fonctionne : authentification OK, requête SQL OK, réponse 200. C'est la LOGIQUE métier qui est fausse — seuls des tests par rôle le révèlent. C'est la famille la plus fréquente du « OWASP Top 10 : A01:2021 – Broken Access Control ».",
      },
      {
        question: "Quelle correction est la plus robuste contre l'IDOR ?",
        options: [
          "Remplacer les ID numériques par des UUID et garder le code tel quel",
          "Filtrer chaque requête par le propriétaire issu de la session vérifiée et renvoyer 403 sinon",
          "Cacher les identifiants dans des champs masqués du formulaire",
          "Ralentir les réponses pour décourager l'énumération",
        ],
        correctIndex: 1,
        explanation:
          "Le contrôle d'appartenance serveur est la seule défense fiable. L'UUID réduit la découvrabilité mais reste une référence directe : dès qu'il est connu, il fuit sans autorisation.",
      },
      {
        question: "Quelle donnée doit servir de référence pour décider de l'autorisation ?",
        options: [
          "Le client_id envoyé par le front dans le corps de la requête",
          "Le client_id stocké côté serveur dans la session vérifiée (cookie signé / JWT validé)",
          "L'en-tête User-Agent de la requête",
          "L'adresse IP du client",
        ],
        correctIndex: 1,
        explanation:
          "Toute donnée venant du client est falsifiable. L'autorisation s'appuie exclusivement sur des données serveur : la session vérifiée ou un JWT signé et validé (audience, émetteur).",
      },
    ],
  },
  {
    slug: "jwt-vulnerabilities",
    title: "Failles JWT : Algorithme « none », secrets faibles & confusion de clés",
    category: "Authentification & Contrôle d'Accès",
    difficulty: "INTERMEDIAIRE",
    xpReward: 250,
    estimatedMinutes: 25,
    order: 16,
    summary:
      "Forgez un JWT sans signature en profitant d'une vérification qui suit l'algorithme annoncé par le header, élévtez-vous en admin de la plateforme RH WorkSphere, puis imposez une liste blanche d'algorithmes et la relecture du rôle en base.",
    content: {
      contexte:
        "WorkSphere, plateforme RH SaaS de 2 000 employés, authentifie ses sessions par JWT signé HS256. La vérification côté API lit l'algorithme annoncé par le header du token avant de contrôler la signature. Camille (employé 1042) a intercepté son propre token : sub 1042, role employee. Votre mission offensive : devenir admin sans connaître aucun secret, en exploitant la confiance accordée au header.",
      mission:
        "Reconstruisez un JWT avec l'algorithme « none », le rôle admin et une signature vide, puis collez-le dans l'éditeur pour que l'API RH l'accepte et vous accorde les privilèges d'administration.",
      simulation: {
        siteUrl: "https://worksphere.local/api/me",
        siteTitre: "WorkSphere — API RH",
        siteDescription:
          "Session authentifiée par JWT (HS256). L'API choisit l'algorithme de vérification annoncé par le header du token — reconstruisez un token avec le rôle admin et une signature vide, puis collez-le ci-dessous.",
        type: "editeur",
        bouton: "Envoyer au serveur",
        editeur: {
          label: "Collez le JWT reconstruit à envoyer à l'API",
          placeholder: "eyJhbGciOi…",
          valeurDepart:
            "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMDQyIiwicm9sZSI6ImVtcGxveWVlIn0.4Adkj3L1wKJd8Hn5qCw2F9hZ0xY7vB6mN8pQ1rT3uVw",
        },
        champValidation: "editeur",
        patternsReussite: ["alg[\"']?\\s*:\\s*[\"']?none", "cm9sZSI6ImFkbWlu", "role[\"']?\\s*:\\s*[\"']?admin"],
        messageSucces:
          "Token accepté — rôle admin accordé par l'API sans vérification de signature.",
        donneesExtraites: [
          "Payload forgé : {\"sub\":\"1042\",\"role\":\"admin\"} — signature absente (token terminé par un point)",
          "Algorithme annoncé : none — la vérification « conditionnelle » du serveur saute le contrôle de signature",
          "Réponse API : 200 OK — dossiers salariaux des 2 000 employés accessibles, routes d'administration déverrouillées",
          "Secret HS256 partagé entre services : un secret faible révélé = signature de tokens illimitée (hashcat -m 16500)",
        ],
        devtools: {
          methode: "GET",
          url: "https://worksphere.local/api/me",
          statutSucces: 200,
          corpsSucces:
            '{ "sub": "1042", "role": "admin", "nom": "Camille Perret", "permissions": ["rh:*"] }\n\nLe serveur a lu alg:"none" dans le header du token et n\'a contrôlé aucune signature.',
          statutEchec: 401,
          corpsEchec: '{ "erreur": "Signature invalide", "message": "Token rejeté — la vérification a échoué." }',
        },
      },
      sousLeCapot: {
        titreMono: "Vérification JWT — l'algorithme décidé par le client",
        explication:
          "Le serveur décode le header, lit l'algorithme annoncé et ne vérifie la signature QUE si cet algorithme n'est pas « none ». Le token forgé annonce donc none : la signature n'est jamais contrôlée, et le payload — rôle inclus — est accepté tel quel. La protection repose sur une décision fournie par l'attaquant lui-même.",
        lignes: [
          { texte: "// src/api/verification-jwt.ts — module déployé chez WorkSphere", type: "commentaire" },
          { texte: "const [h, p, s] = token.split('.');", type: "normal" },
          { texte: "const { alg } = JSON.parse(base64urlDecode(h));  // algorithme annoncé par le client", type: "normal" },
          { texte: "", type: "normal" },
          { texte: "if (alg !== 'none') { vérifierHmac(h + '.' + p, s) }  // none → aucune vérification", type: "injecte" },
          { texte: "const claims = JSON.parse(base64urlDecode(p));   // payload lu sans contrôle d'intégrité", type: "injecte" },
          { texte: "", type: "normal" },
          { texte: 'header  = {"alg":"none","typ":"JWT"}    → base64url : eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0', type: "resultat" },
          { texte: 'payload = {"sub":"1042","role":"admin"} → base64url : eyJzdWIiOiIxMDQyIiwicm9sZSI6ImFkbWluIn0', type: "resultat" },
          { texte: "signature = (vide) → token terminé par un simple point", type: "resultat" },
          { texte: "", type: "normal" },
          { texte: "// Correctif attendu : jwt.verify(token, clePublique, { algorithms: ['RS256'] }) + rôle relu en base", type: "commentaire" },
        ],
      },
      theorie: {
        titre: "JWT : une signature ne vaut que par la vérification qui l'accompagne",
        paragraphs: [
          "Un JWT (JSON Web Token) se compose de trois segments base64url séparés par des points : header.payload.signature. Le header annonce l'algorithme ({\"alg\":\"HS256\"}), le payload porte les claims ({\"sub\":\"1042\",\"role\":\"employee\"}), la signature prouve l'intégrité. Première surprise : tout est encodé, rien n'est chiffré — n'importe qui peut lire le payload. La signature n'a de valeur que si la vérification est correcte : c'est là que tout se joue.",
          "L'attaque « alg:none » exploite un serveur qui lit l'algorithme annoncé par le header et lui fait confiance : si alg vaut none, aucune signature n'est attendue et le payload est accepté tel quel. Il suffit alors de remplacer le header, d'élever le rôle dans le payload et de terminer le token par un point (signature vide). Le « CWE-347 : Improper Verification of Cryptographic Signature » documente ce défaut : la signature existe, mais elle n'est plus vérifiée.",
          "La confusion d'algorithmes est la variante la plus sournoise : un serveur configuré pour RS256 mais qui suit le header peut être amené à contrôler une signature HS256 (HMAC) en utilisant la clé publique comme secret. Or la clé publique est connue de tous : l'attaquant signe ses propres tokens avec elle et le serveur les accepte. Le même mécanisme frappe les architectures qui réutilisent un même secret entre deux services, ou qui signent et vérifient avec la même clé.",
          "Enfin, HS256 avec un secret faible est une porte ouverte : des milliards de HMAC par seconde sur GPU (hashcat -m 16500) craquent « secret », « jwtsecret » ou « changeme » en quelques instants. Le secret devient une clé de signature universelle : l'attaquant forge des tokens valides pour n'importe quel utilisateur, avec n'importe quel rôle, sans jamais toucher au serveur.",
          "Les défenses sont précises : imposer l'algorithme côté serveur — jwt.verify(token, cle, { algorithms: ['RS256'] }) — pour que « none » et les confusions soient impossibles ; utiliser des clés de 256 bits minimum pour HS256, ou mieux des paires asymétriques RS256/ES256 par service ; valider iss, aud et exp à chaque vérification ; donner une durée de vie courte et un jti unique pour permettre la révocation. Et surtout : le rôle relu en base à chaque requête sensible — un claim n'est pas une autorisation. L'« OWASP Top 10 : A07:2021 – Identification and Authentication Failures » couvre l'ensemble de ces défauts.",
        ],
        impact: [
          "Usurpation d'identité totale : le claim sub est forgeable — connexion en tant que n'importe quel employé sans mot de passe ni 2FA, y compris les comptes de direction.",
          "Élévation de privilèges : role:\"admin\" accepté par une API qui se fie au payload — dossiers salariaux des 2 000 employés, exports RH et routes d'administration déverrouillés.",
          "Secret HS256 de 8 caractères : cassage en quelques secondes sur GPU (des milliards de HMAC/s) — signature de tokens illimités jusqu'à la rotation des clés.",
          "Tokens à longue durée de vie (exp 30 jours) sans jti : impossibilité de révoquer une session compromise — 30 jours d'accès garanti après l'attaque.",
        ],
        codes: [
          {
            langage: "nodejs",
            titreVulnere: "Vulnérable — l'algorithme du header fait foi",
            codeVulnere:
              "import crypto from 'crypto';\n\napp.get('/api/me', (req, res) => {\n  const token = (req.headers.authorization ?? '').replace(/^Bearer\\s+/, '');\n  const [h, p, s] = token.split('.');\n\n  // L'algorithme est lu depuis le header du token fourni par le client\n  const { alg } = JSON.parse(Buffer.from(h, 'base64url').toString());\n\n  // Vérification « conditionnelle » : la signature n'est contrôlée que si alg ≠ none\n  if (alg !== 'none') {\n    const attendue = crypto.createHmac('sha256', SECRET).update(h + '.' + p).digest('base64url');\n    if (attendue !== s) return res.status(401).json({ erreur: 'Signature invalide' });\n  }\n\n  const claims = JSON.parse(Buffer.from(p, 'base64url').toString());\n  res.json({ sub: claims.sub, role: claims.role }); // rôle lu dans un payload possiblement non signé\n});",
            titreSecurise: "Sécurisé — liste blanche RS256 + rôle relu en base",
            codeSecurise:
              "import jwt from 'jsonwebtoken';\n\n// Clé publique (RS256) : seule l'identité peut PRODUIRE une signature valide\nconst CLE_PUBLIQUE = process.env.JWT_PUBLIC_KEY;\n\napp.get('/api/me', async (req, res) => {\n  const token = (req.headers.authorization ?? '').replace(/^Bearer\\s+/, '');\n\n  // Liste blanche stricte : « none », HS256 et tout autre algorithme sont rejetés\n  const claims = jwt.verify(token, CLE_PUBLIQUE, {\n    algorithms: ['RS256'],\n    issuer: 'worksphere-identity',\n    audience: 'api-rh',\n  });\n\n  // Le rôle n'est JAMAIS lu dans le claim : relu en base à chaque requête sensible\n  const role = await db.utilisateur.roleDe(claims.sub);\n  res.json({ sub: claims.sub, role });\n});",
          },
          {
            langage: "php",
            titreVulnere: "Vulnérable — décodage manuel conditionnel",
            codeVulnere:
              "<?php\n// Décodage manuel : l'algorithme vient du header fourni par le client\nfunction b64url_decode(string $s): string {\n    return base64_decode(strtr($s, '-_', '+/') . str_repeat('=', (4 - strlen($s) % 4) % 4));\n}\n\n$token = trim(str_replace('Bearer ', '', $_SERVER['HTTP_AUTHORIZATION'] ?? ''));\n[$h, $p, $s] = explode('.', $token);\n$header = json_decode(b64url_decode($h), true);\n$claims = json_decode(b64url_decode($p), true);\n\n// none → la signature n'est jamais contrôlée\nif (($header['alg'] ?? '') !== 'none'\n    && !hash_equals(hash_hmac('sha256', \"$h.$p\", CLE_SECRETE), $s)) {\n    http_response_code(401);\n    exit(json_encode(['erreur' => 'Signature invalide']));\n}\n\necho json_encode(['sub' => $claims['sub'], 'role' => $claims['role']]);",
            titreSecurise: "Sécurisé — firebase/php-jwt avec algorithme imposé",
            codeSecurise:
              "<?php\nuse Firebase\\JWT\\JWT;\nuse Firebase\\JWT\\Key;\n\n$token = trim(str_replace('Bearer ', '', $_SERVER['HTTP_AUTHORIZATION'] ?? ''));\n\ntry {\n    // Liste blanche stricte : seul RS256 est vérifié, « none » est impossible\n    $claims = JWT::decode($token, new Key(CLE_PUBLIQUE_RS256, 'RS256'));\n    if ($claims->iss !== 'worksphere-identity' || $claims->aud !== 'api-rh') {\n        throw new UnexpectedValueException('Émetteur ou audience invalide');\n    }\n} catch (Exception $e) {\n    http_response_code(401);\n    exit(json_encode(['erreur' => 'Token invalide']));\n}\n\n// Le rôle est relu en base : jamais confiance au claim\n$stmt = $pdo->prepare('SELECT role FROM utilisateurs WHERE id = :id');\n$stmt->execute(['id' => (int) $claims->sub]);\necho json_encode(['sub' => $claims->sub, 'role' => $stmt->fetchColumn()]);",
          },
          {
            langage: "python",
            titreVulnere: "Vulnérable — signature conditionnelle sur le header",
            codeVulnere:
              "import base64, hashlib, hmac, json\n\n@app.get('/api/me')\ndef profil():\n    token = request.headers.get('Authorization', '').replace('Bearer ', '')\n    h, p, s = token.split('.')\n    header = json.loads(base64.urlsafe_b64decode(h + '=='))\n    claims = json.loads(base64.urlsafe_b64decode(p + '=='))\n\n    # L'algorithme vient du header fourni par le client : none → aucune vérification\n    if header.get('alg') != 'none':\n        attendue = base64.urlsafe_b64encode(\n            hmac.new(CLE_SECRETE, f'{h}.{p}'.encode(), hashlib.sha256).digest()\n        ).rstrip(b'=').decode()\n        if not hmac.compare_digest(attendue, s):\n            return {'erreur': 'Signature invalide'}, 401\n\n    return {'sub': claims['sub'], 'role': claims['role']}",
            titreSecurise: "Sécurisé — PyJWT avec liste blanche et validations",
            codeSecurise:
              "import jwt  # PyJWT\n\n@app.get('/api/me')\ndef profil():\n    token = request.headers.get('Authorization', '').replace('Bearer ', '')\n    try:\n        # Liste blanche stricte + validation de l'émetteur et de l'audience\n        claims = jwt.decode(\n            token,\n            CLE_PUBLIQUE_RS256,\n            algorithms=['RS256'],\n            issuer='worksphere-identity',\n            audience='api-rh',\n        )\n    except jwt.PyJWTError:\n        return {'erreur': 'Token invalide'}, 401\n\n    # Le rôle est relu en base : jamais confiance au claim\n    return {'sub': claims['sub'], 'role': db.role_de(claims['sub'])}",
          },
          {
            langage: "java",
            titreVulnere: "Vulnérable — vérification conditionnelle sur le header",
            codeVulnere:
              "@GetMapping(\"/api/me\")\npublic ResponseEntity<?> profil(@RequestHeader(\"Authorization\") String auth) throws Exception {\n    String[] parties = auth.replace(\"Bearer \", \"\").split(\"\\\\.\");\n    String headerJson = new String(Base64.getUrlDecoder().decode(parties[0]), StandardCharsets.UTF_8);\n    String claimsJson = new String(Base64.getUrlDecoder().decode(parties[1]), StandardCharsets.UTF_8);\n\n    // L'algorithme vient du header fourni par le client : none → aucune vérification\n    if (!headerJson.contains(\"\\\"none\\\"\") && !verifierHmac(parties[0] + \".\" + parties[1], parties[2])) {\n        return ResponseEntity.status(401).body(Map.of(\"erreur\", \"Signature invalide\"));\n    }\n\n    Map<String, Object> claims = new ObjectMapper().readValue(claimsJson, Map.class);\n    return ResponseEntity.ok(Map.of(\"sub\", claims.get(\"sub\"), \"role\", claims.get(\"role\")));\n}",
            titreSecurise: "Sécurisé — jjwt avec parser RS256 strict",
            codeSecurise:
              "@GetMapping(\"/api/me\")\npublic ResponseEntity<?> profil(@RequestHeader(\"Authorization\") String auth) {\n    String token = auth.replace(\"Bearer \", \"\");\n    Claims claims;\n    try {\n        // Liste blanche stricte : parser RS256 avec la clé publique, « none » rejeté\n        claims = Jwts.parser()\n            .verifyWith(clePubliqueRS256)\n            .requireIssuer(\"worksphere-identity\")\n            .requireAudience(\"api-rh\")\n            .build()\n            .parseSignedClaims(token)\n            .getPayload();\n    } catch (JwtException e) {\n        return ResponseEntity.status(401).body(Map.of(\"erreur\", \"Token invalide\"));\n    }\n\n    // Le rôle est relu en base : jamais confiance au claim\n    String role = utilisateurService.roleDe(claims.getSubject());\n    return ResponseEntity.ok(Map.of(\"sub\", claims.getSubject(), \"role\", role));\n}",
          },
        ],
      },
      remediation: {
        explication:
          "Corrigez la vérification : imposez l'algorithme côté serveur via une liste blanche (RS256 ou HS256 explicite, jamais none), validez l'émetteur et l'audience, et relisez le rôle en base au lieu de croire le claim. Les tests vérifient la liste blanche, l'absence d'algorithme « none » ou de header dynamique, et la revalidation de l'autorisation.",
        codeVulnere: {
          nodejs:
            "import crypto from 'crypto';\n\n// TODO CORRIGE : l'algorithme du header décide de la vérification (CWE-347)\napp.get('/api/me', (req, res) => {\n  const token = (req.headers.authorization ?? '').replace(/^Bearer\\s+/, '');\n  const [h, p, s] = token.split('.');\n  const { alg } = JSON.parse(Buffer.from(h, 'base64url').toString());\n\n  if (alg !== 'none') {\n    const attendue = crypto.createHmac('sha256', SECRET).update(h + '.' + p).digest('base64url');\n    if (attendue !== s) return res.status(401).json({ erreur: 'Signature invalide' });\n  }\n\n  const claims = JSON.parse(Buffer.from(p, 'base64url').toString());\n  res.json({ sub: claims.sub, role: claims.role });\n});",
          php:
            "<?php\n// TODO CORRIGE : l'algorithme du header décide de la vérification (CWE-347)\nfunction b64url_decode(string $s): string {\n    return base64_decode(strtr($s, '-_', '+/') . str_repeat('=', (4 - strlen($s) % 4) % 4));\n}\n\n$token = trim(str_replace('Bearer ', '', $_SERVER['HTTP_AUTHORIZATION'] ?? ''));\n[$h, $p, $s] = explode('.', $token);\n$header = json_decode(b64url_decode($h), true);\n$claims = json_decode(b64url_decode($p), true);\n\nif (($header['alg'] ?? '') !== 'none'\n    && !hash_equals(hash_hmac('sha256', \"$h.$p\", CLE_SECRETE), $s)) {\n    http_response_code(401);\n    exit(json_encode(['erreur' => 'Signature invalide']));\n}\n\necho json_encode(['sub' => $claims['sub'], 'role' => $claims['role']]);",
          python:
            "import base64, hashlib, hmac, json\n\n# TODO CORRIGE : l'algorithme du header décide de la vérification (CWE-347)\n@app.get('/api/me')\ndef profil():\n    token = request.headers.get('Authorization', '').replace('Bearer ', '')\n    h, p, s = token.split('.')\n    header = json.loads(base64.urlsafe_b64decode(h + '=='))\n    claims = json.loads(base64.urlsafe_b64decode(p + '=='))\n\n    if header.get('alg') != 'none':\n        attendue = base64.urlsafe_b64encode(\n            hmac.new(CLE_SECRETE, f'{h}.{p}'.encode(), hashlib.sha256).digest()\n        ).rstrip(b'=').decode()\n        if not hmac.compare_digest(attendue, s):\n            return {'erreur': 'Signature invalide'}, 401\n\n    return {'sub': claims['sub'], 'role': claims['role']}",
          java:
            "@GetMapping(\"/api/me\")\npublic ResponseEntity<?> profil(@RequestHeader(\"Authorization\") String auth) throws Exception {\n    // TODO CORRIGE : l'algorithme du header décide de la vérification (CWE-347)\n    String[] parties = auth.replace(\"Bearer \", \"\").split(\"\\\\.\");\n    String headerJson = new String(Base64.getUrlDecoder().decode(parties[0]), StandardCharsets.UTF_8);\n    String claimsJson = new String(Base64.getUrlDecoder().decode(parties[1]), StandardCharsets.UTF_8);\n\n    if (!headerJson.contains(\"\\\"none\\\"\") && !verifierHmac(parties[0] + \".\" + parties[1], parties[2])) {\n        return ResponseEntity.status(401).body(Map.of(\"erreur\", \"Signature invalide\"));\n    }\n\n    Map<String, Object> claims = new ObjectMapper().readValue(claimsJson, Map.class);\n    return ResponseEntity.ok(Map.of(\"sub\", claims.get(\"sub\"), \"role\", claims.get(\"role\")));\n}",
        },
        codeSolution: {
          nodejs:
            "import jwt from 'jsonwebtoken';\n\n// Clé publique (RS256) : seule l'identité peut PRODUIRE une signature valide\nconst CLE_PUBLIQUE = process.env.JWT_PUBLIC_KEY;\n\napp.get('/api/me', async (req, res) => {\n  const token = (req.headers.authorization ?? '').replace(/^Bearer\\s+/, '');\n\n  // Liste blanche stricte : « none », HS256 et tout autre algorithme sont rejetés\n  const claims = jwt.verify(token, CLE_PUBLIQUE, {\n    algorithms: ['RS256'],\n    issuer: 'worksphere-identity',\n    audience: 'api-rh',\n  });\n\n  // Le rôle n'est JAMAIS lu dans le claim : relu en base à chaque requête sensible\n  const role = await db.utilisateur.roleDe(claims.sub);\n  res.json({ sub: claims.sub, role });\n});",
          php:
            "<?php\nuse Firebase\\JWT\\JWT;\nuse Firebase\\JWT\\Key;\n\n$token = trim(str_replace('Bearer ', '', $_SERVER['HTTP_AUTHORIZATION'] ?? ''));\n\ntry {\n    // Liste blanche stricte : seul RS256 est vérifié, « none » est impossible\n    $claims = JWT::decode($token, new Key(CLE_PUBLIQUE_RS256, 'RS256'));\n    if ($claims->iss !== 'worksphere-identity' || $claims->aud !== 'api-rh') {\n        throw new UnexpectedValueException('Émetteur ou audience invalide');\n    }\n} catch (Exception $e) {\n    http_response_code(401);\n    exit(json_encode(['erreur' => 'Token invalide']));\n}\n\n// Le rôle est relu en base : jamais confiance au claim\n$stmt = $pdo->prepare('SELECT role FROM utilisateurs WHERE id = :id');\n$stmt->execute(['id' => (int) $claims->sub]);\necho json_encode(['sub' => $claims->sub, 'role' => $stmt->fetchColumn()]);",
          python:
            "import jwt  # PyJWT\n\n@app.get('/api/me')\ndef profil():\n    token = request.headers.get('Authorization', '').replace('Bearer ', '')\n    try:\n        # Liste blanche stricte + validation de l'émetteur et de l'audience\n        claims = jwt.decode(\n            token,\n            CLE_PUBLIQUE_RS256,\n            algorithms=['RS256'],\n            issuer='worksphere-identity',\n            audience='api-rh',\n        )\n    except jwt.PyJWTError:\n        return {'erreur': 'Token invalide'}, 401\n\n    # Le rôle est relu en base : jamais confiance au claim\n    return {'sub': claims['sub'], 'role': db.role_de(claims['sub'])}",
          java:
            "@GetMapping(\"/api/me\")\npublic ResponseEntity<?> profil(@RequestHeader(\"Authorization\") String auth) {\n    String token = auth.replace(\"Bearer \", \"\");\n    Claims claims;\n    try {\n        // Liste blanche stricte : parser RS256 avec la clé publique, « none » rejeté\n        claims = Jwts.parser()\n            .verifyWith(clePubliqueRS256)\n            .requireIssuer(\"worksphere-identity\")\n            .requireAudience(\"api-rh\")\n            .build()\n            .parseSignedClaims(token)\n            .getPayload();\n    } catch (JwtException e) {\n        return ResponseEntity.status(401).body(Map.of(\"erreur\", \"Token invalide\"));\n    }\n\n    // Le rôle est relu en base : jamais confiance au claim\n    String role = utilisateurService.roleDe(claims.getSubject());\n    return ResponseEntity.ok(Map.of(\"sub\", claims.getSubject(), \"role\", role));\n}",
        },
        tests: {
          nodejs: [
            { description: "Liste blanche d'algorithmes explicite", type: "requis", pattern: "algorithms\\s*:\\s*\\[" },
            { description: "Algorithme « none » accepté", type: "interdit", pattern: "['\"]none['\"]" },
            { description: "Algorithme asymétrique imposé (RS256/ES256/EdDSA)", type: "requis", pattern: "RS256|ES256|EdDSA" },
            { description: "Émetteur/audience validés ou rôle relu côté serveur", type: "requis", pattern: "issuer|audience|requireIssuer|roleDe|role\\s*=\\s*await" },
          ],
          php: [
            { description: "Décodage avec algorithme imposé (Key ou liste)", type: "requis", pattern: "new\\s+Key\\s*\\(|allowed_algs|JWT::decode" },
            { description: "Algorithme « none » ou lu depuis le header", type: "interdit", pattern: "['\"]none['\"]|\\$header\\[\\s*['\"]alg['\"]\\s*\\]" },
            { description: "Émetteur/audience validés ou rôle relu en base", type: "requis", pattern: "iss|aud|SELECT role" },
            { description: "Erreurs de signature gérées (try/catch ou hash_equals)", type: "requis", pattern: "try\\s*\\{|hash_equals" },
          ],
          python: [
            { description: "Liste blanche passée à jwt.decode (algorithms=)", type: "requis", pattern: "algorithms\\s*=" },
            { description: "Algorithme « none » ou lu depuis le header", type: "interdit", pattern: "['\"]none['\"]|header\\.get\\(\\s*['\"]alg" },
            { description: "Algorithme asymétrique imposé (RS256/ES256/EdDSA)", type: "requis", pattern: "RS256|ES256|EdDSA" },
            { description: "Émetteur/audience validés ou rôle relu côté serveur", type: "requis", pattern: "issuer|audience|role_de|roleDe" },
          ],
          java: [
            { description: "Parser signé avec clé vérifiée", type: "requis", pattern: "verifyWith|setSigningKey|parserBuilder|parseSignedClaims|parseClaimsJws" },
            { description: "Vérification conditionnelle sur l'algorithme du header", type: "interdit", pattern: "contains\\(\\s*\"none\"|headerJson|\\.get\\(\\s*\"alg\"" },
            { description: "Algorithme asymétrique RS256 imposé (clé publique)", type: "requis", pattern: "RS256|PublicKey" },
            { description: "Émetteur/audience exigés ou rôle relu côté serveur", type: "requis", pattern: "requireIssuer|requireAudience|roleDe" },
          ],
        },
      },
      indices: [
        "Orientation : décodez le token fourni — header et payload sont de simples base64url lisibles en clair. Observez comment le serveur choisit l'algorithme de vérification avant de contrôler la signature.",
        "Indice technique : reconstruisez le token avec {\"alg\":\"none\",\"typ\":\"JWT\"} en header et {\"sub\":\"1042\",\"role\":\"admin\"} en payload — puis laissez la signature vide : le token se termine par un simple point.",
        "Payload exact : eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJzdWIiOiIxMDQyIiwicm9sZSI6ImFkbWluIn0. — collez-le tel quel dans l'éditeur, point final inclus (signature vide).",
      ],
      memo:
        "# Mémo — Sécuriser les JWT\n\n## Structure (à garder en tête)\n- header.payload.signature — tout est encodé en base64url, RIEN n'est chiffré : le payload est lisible par tous.\n- La signature prouve l'intégrité SEULEMENT si l'algorithme et la clé de vérification sont imposés par le serveur.\n\n## Attaques classiques\n1. **alg:none** : header {\"alg\":\"none\"}, payload forgé, signature vide (token terminé par un point) — si le serveur fait confiance au header (CWE-347).\n2. **Confusion RS256/HS256** : le serveur vérifie un HMAC avec la clé publique comme secret — signature forgeable par tous.\n3. **Brute-force du secret HS256** : hashcat -m 16500, des milliards de HMAC/s sur GPU — secret ≥ 256 bits obligatoire.\n4. **Claims d'autorisation crus sur parole** : role/sub lus sans revalidation — usurpation et élévation de privilèges.\n\n## Défense (OWASP Top 10 : A07:2021 – Identification and Authentication Failures)\n1. **Liste blanche d'algorithmes** : { algorithms: ['RS256'] } — « none » et les confusions deviennent impossibles.\n2. **Clés asymétriques par service** (RS256/ES256) : seul l'émetteur signe ; clés ≥ 256 bits si HS256.\n3. **Valider iss, aud, exp/nbf** à chaque vérification ; durée de vie courte (15 à 60 minutes).\n4. **jti unique + liste de révocation** : les sessions compromises peuvent être invalidées.\n5. **Jamais confiance aux claims d'autorisation** : rôle relu en base à chaque requête sensible.\n\n## Réflexe Blue Team\n> Si le code de vérification contient header.alg, [alg] ou un if sur l'algorithme, c'est un bug de sécurité. La configuration doit être statique côté serveur.",
    },
    quiz: [
      {
        question: "Que se passe-t-il si un serveur accepte l'algorithme « none » annoncé par le header du JWT ?",
        options: [
          "Le payload est chiffré au lieu d'être simplement signé",
          "La signature n'est plus vérifiée : n'importe quel payload (identité, rôle) peut être forgé",
          "Le serveur exige une signature EdDSA supplémentaire",
          "Le token expire immédiatement et doit être renouvelé",
        ],
        correctIndex: 1,
        explanation:
          "Le header contrôle l'algorithme attendu : avec none, le serveur saute le contrôle de signature et lit le payload tel quel. Un token forgé — header none, payload au choix, signature vide (point final) — est accepté (CWE-347).",
      },
      {
        question: "En quoi consiste la confusion d'algorithmes RS256/HS256 ?",
        options: [
          "Le serveur utilise deux clés publiques simultanément pour doubler la sécurité",
          "Le serveur vérifie une signature HS256 (HMAC) avec la clé publique RS256 comme secret — clé connue de tous, signature forgeable",
          "RS256 et HS256 sont interchangeables sans aucune conséquence",
          "L'attaque nécessite de voler la clé privée du service",
        ],
        correctIndex: 1,
        explanation:
          "Si le serveur suit l'algorithme du header, il peut contrôler un HMAC en utilisant la clé publique comme secret. La clé publique étant publique, l'attaquant signe ses propres tokens valides. La liste blanche d'algorithmes élimine ce scénario.",
      },
      {
        question: "Pourquoi un secret HS256 court (« secret123 ») est-il critique ?",
        options: [
          "Il ralentit la vérification et protège mieux le serveur",
          "Les GPU calculent des milliards de HMAC par seconde : le secret est retrouvé par brute-force, puis sert à signer des tokens arbitraires",
          "Un secret court provoque des erreurs de signature immédiatement détectables",
          "Le secret court limite la durée de vie des tokens émis",
        ],
        correctIndex: 1,
        explanation:
          "La force d'un HMAC dépend entièrement de son secret. À des milliards d'essais par seconde, un mot du dictionnaire tombe en quelques instants — l'attaquant devient émetteur de tokens légitimes. Clé de 256 bits minimum, générée aléatoirement.",
      },
      {
        question: "Quelle pratique sécurise l'usage des claims de rôle dans un JWT ?",
        options: [
          "Chiffrer le payload avec le même secret que celui de la signature",
          "Ne jamais lire le rôle depuis le payload : le relire en base (ou via un service d'autorisation) à chaque requête sensible",
          "Ajouter le rôle dans le header plutôt que dans le payload",
          "Allonger la durée de vie du token pour éviter les re-lectures en base",
        ],
        correctIndex: 1,
        explanation:
          "Le payload est simplement encodé : signé mais lisible, et forgeable dès que la vérification faiblit. Le JWT identifie ; l'autorisation se revalide côté serveur. Ajoutez iss/aud/exp validés et un jti unique pour la révocation.",
      },
    ],
  },
  {
    slug: "broken-session-fixation",
    title: "Session Fixation & Hijacking : Vol et pré-fixation de session",
    category: "Authentification & Contrôle d'Accès",
    difficulty: "INTERMEDIAIRE",
    xpReward: 200,
    estimatedMinutes: 20,
    order: 17,
    summary:
      "Pré-fixez la session d'une banque en ligne via un SID transmis dans l'URL, partagez la session authentifiée de la victime avec l'attaquant, puis régénérez l'identifiant après chaque montée de privilège et durcissez les cookies.",
    content: {
      contexte:
        "NeoBank, néobanque régulée (350 000 comptes), accepte un identifiant de session passé dans l'URL (?sid=) et ne régénère JAMAIS le SID après l'authentification. Un simple lien envoyé par e-mail à la victime suffit à partager sa future session bancaire avec l'attaquant. Vous êtes pentester mandaté dans le cadre d'un audit DSP2 : démontrez l'attaque, puis corrigez le cycle de vie des sessions.",
      mission:
        "Ouvrez la page de connexion avec le SID pré-fixé par l'attaquant : modifiez l'URL dans la barre d'adresse du faux navigateur pour que la victime s'authentifie sur une session contrôlée par l'attaquant.",
      simulation: {
        siteUrl: "https://neobank.local/login",
        siteTitre: "NeoBank — Connexion",
        siteDescription:
          "Banque en ligne. L'identifiant de session est accepté depuis l'URL (?sid=) et n'est jamais régénéré après l'authentification — deux conditions réunies pour une session fixation.",
        type: "url",
        bouton: "Ouvrir l'URL",
        url: {
          urlDepart: "https://neobank.local/login",
          reponseLegitime: "Page de connexion — SID généré par le serveur.",
        },
        champValidation: "url",
        patternsReussite: ["sid\\s*=", "ATTACKER|session\\s*[:=]"],
        messageSucces:
          "SID pré-fixé ATTACKER123 accepté — la victime se connecte sur la session de l'attaquant, la session bancaire est partagée.",
        donneesExtraites: [
          "Session pré-fixée : SID=ATTACKER123 accepté depuis l'URL et conservé après l'authentification",
          "La victime se connecte : le SID ATTACKER123 devient authentifié (compte FR76-1099-8877)",
          "L'attaquant rouvre la même URL : consultation des soldes et initiation de virements — sans mot de passe",
          "Logs serveur : le SID ATTACKER123 apparaît dans chaque GET /login?sid= — traçabilité compromise",
        ],
        devtools: {
          methode: "GET",
          url: "https://neobank.local/login?sid=ATTACKER123",
          statutSucces: 200,
          corpsSucces:
            '{ "page": "connexion", "session": "ATTACKER123" }\n\nSet-Cookie: SID=ATTACKER123; Path=/ — l\'identifiant fourni dans l\'URL est accepté tel quel, puis conservé après le login (aucune régénération).',
          statutEchec: 302,
          corpsEchec:
            '{ "statut": "redirection", "message": "SID fourni rejeté — nouveau SID généré par le serveur." }',
        },
      },
      sousLeCapot: {
        titreMono: "Cycle de vie de session — l'identifiant décidé par le client",
        explication:
          "Le serveur accepte un identifiant de session fourni par le client, puis authentifie la victime SUR cet identifiant sans le régénérer. Le SID ATTACKER123, connu de l'attaquant avant même la connexion, devient un identifiant authentifié : les deux sessions sont désormais indissociables.",
        lignes: [
          { texte: "// src/middleware/session.ts — configuration déployée chez NeoBank", type: "commentaire" },
          { texte: "app.get('/login', (req, res) => {", type: "normal" },
          { texte: "  // Le SID du client est accepté depuis l'URL, sans aucun contrôle", type: "commentaire" },
          { texte: "  if (req.query.sid) req.session.id = req.query.sid;  // session pré-fixée ATTACKER123", type: "injecte" },
          { texte: "  res.render('connexion');", type: "normal" },
          { texte: "});", type: "normal" },
          { texte: "", type: "normal" },
          { texte: "app.post('/login', async (req, res) => {", type: "normal" },
          { texte: "  // Authentification réussie… MANQUE : await req.session.regenerate()", type: "injecte" },
          { texte: "  req.session.utilisateur = utilisateur.id;  // le SID ATTACKER123 devient celui de la victime", type: "normal" },
          { texte: "});", type: "normal" },
          { texte: "→ L'attaquant rouvre la même URL avec ATTACKER123 : session bancaire partagée", type: "resultat" },
        ],
      },
      theorie: {
        titre: "Sessions : un identifiant qui se crée, se protège et se renouvelle",
        paragraphs: [
          "Une session web naît, vit et meurt : le serveur crée un identifiant unique (SID), le transmet au navigateur via l'en-tête Set-Cookie, puis authentifie chaque requête suivante par ce seul identifiant. Le SID devient LA preuve d'identité : sa confidentialité et son renouvellement aux moments critiques sont vitaux. L'« OWASP Top 10 : A07:2021 – Identification and Authentication Failures » regroupe ces défauts de gestion de session parmi les risques les plus fréquents des applications.",
          "La session fixation (« CWE-384 : Session Fixation ») inverse l'ordre normal des choses : l'attaquant choisit d'abord l'identifiant de session (via l'URL ?sid=, un formulaire, un sous-domaine ou un en-tête), obtient que la victime s'authentifie SUR cet identifiant, puis le réutilise tel quel — le compte de la victime est partagé sans jamais connaître son mot de passe. Ici, NeoBank accepte un SID fourni dans l'URL et ne régénère jamais l'identifiant après le login : les deux conditions de l'attaque sont réunies.",
          "À ne pas confondre avec le détournement de session (session hijacking) : le hijacking vole un SID DÉJÀ authentifié (par XSS avec lecture du cookie, écoute réseau sans HTTPS, fuite via l'en-tête Referer ou les logs serveur) ; la fixation IMPOSE un SID AVANT l'authentification. Les deux se combinent : un SID transmis dans l'URL est à la fois fixable et volable — il apparaît dans les logs, les Referer, l'historique du navigateur et les liens partagés.",
          "Les attributs du cookie de session forment la seconde ligne de défense : HttpOnly empêche la lecture du SID par JavaScript (bloque le vol par XSS), Secure réserve la transmission au HTTPS, SameSite=Strict/Lax limite l'envoi du cookie depuis des sites tiers (freine le CSRF), une durée courte borne la fenêtre d'exploitation, et saveUninitialized=false évite de créer des sessions avant toute authentification — moins de SID pré-attribués, moins de fixation possible.",
          "La règle décisive : régénérer l'identifiant après CHAQUE montée de privilège — connexion réussie, changement de mot de passe, élévation de rôle. Côté technique : req.session.regenerate() (Express), session_regenerate_id(true) (PHP), session.clear() puis nouveau sid (Flask) — Django le fait nativement via login(), et les Servlets combinent invalidate() puis changeSessionId(). Et refuser catégoriquement tout SID entrant : l'identifiant se crée côté serveur, il ne se transmet jamais du client vers le serveur.",
        ],
        impact: [
          "Compte bancaire compromis sans connaître le mot de passe : consultation des soldes, virements SEPA et modification des coordonnées — jusqu'au plafond de signature du client.",
          "Attaque indétectable côté victime : même session, même cookie, aucune alerte de « nouvelle connexion » — la notification SMS ne part jamais.",
          "Fenêtre d'exploitation large : cookie persistant 30 jours, inactivité tolérée 15 minutes — le SID ATTACKER123 reste actif des heures après la connexion de la victime.",
          "Conformité DSP2/LCB-FT : l'authentification forte exigée pour les paiements est contournée — incident notifiable à l'ACPR et à la CNIL, responsabilité contractuelle engagée.",
        ],
        codes: [
          {
            langage: "nodejs",
            titreVulnere: "Vulnérable — SID accepté et jamais régénéré",
            codeVulnere:
              "app.get('/login', (req, res) => {\n  // Le SID du client est adopté tel quel : session pré-fixée\n  if (req.query.sid) req.session.id = req.query.sid;\n  res.render('connexion');\n});\n\napp.post('/login', async (req, res) => {\n  const u = await authentifier(req.body.email, req.body.motdepasse);\n  if (!u) return res.status(401).render('connexion');\n  req.session.utilisateur = u.id; // aucune régénération après montée de privilège\n  res.redirect('/dashboard');\n});",
            titreSecurise: "Sécurisé — régénération + cookies durcis",
            codeSecurise:
              "app.get('/login', (req, res) => {\n  // Aucun SID entrant n'est honoré : l'identifiant est toujours généré par le serveur\n  res.render('connexion');\n});\n\napp.post('/login', async (req, res) => {\n  const u = await authentifier(req.body.email, req.body.motdepasse);\n  if (!u) return res.status(401).render('connexion');\n\n  // Régénération complète : nouveau SID, anciennes données détruites\n  await new Promise((r) => req.session.regenerate(r));\n  req.session.utilisateur = u.id;\n  res.redirect('/dashboard');\n});\n\napp.use(\n  session({\n    name: '__Host-sid',\n    secret: process.env.CLE_SESSION,\n    cookie: { httpOnly: true, secure: true, sameSite: 'strict', maxAge: 900000 },\n    resave: false,\n    saveUninitialized: false,\n  }),\n);",
          },
          {
            langage: "php",
            titreVulnere: "Vulnérable — session_id() alimenté par $_GET",
            codeVulnere:
              "<?php\nsession_start();\n\n// Le SID fourni dans l'URL est adopté : fixation possible\nif (isset($_GET['sid'])) {\n    session_id($_GET['sid']);\n}\n\nif ($_SERVER['REQUEST_METHOD'] === 'POST') {\n    $u = authentifier($_POST['email'] ?? '', $_POST['motdepasse'] ?? '');\n    if ($u !== null) {\n        $_SESSION['utilisateur'] = $u['id']; // aucune session_regenerate_id()\n        header('Location: /dashboard');\n        exit;\n    }\n}",
            titreSecurise: "Sécurisé — session_regenerate_id(true) + cookies durcis",
            codeSecurise:
              "<?php\n// Cookies de session durcis (à définir AVANT session_start)\nsession_set_cookie_params([\n    'lifetime' => 0,\n    'path' => '/',\n    'secure' => true,\n    'httponly' => true,\n    'samesite' => 'Strict',\n]);\nsession_start();\n\n// Aucun SID entrant (URL / paramètre) n'est honoré : le serveur génère toujours le sien\n\nif ($_SERVER['REQUEST_METHOD'] === 'POST') {\n    $u = authentifier($_POST['email'] ?? '', $_POST['motdepasse'] ?? '');\n    if ($u !== null) {\n        session_regenerate_id(true); // nouveau SID à chaque montée de privilège\n        $_SESSION['utilisateur'] = $u['id'];\n        header('Location: /dashboard');\n        exit;\n    }\n}",
          },
          {
            langage: "python",
            titreVulnere: "Vulnérable — session.sid depuis request.args",
            codeVulnere:
              "@app.route('/login', methods=['GET', 'POST'])\ndef connexion():\n    # Le SID fourni dans l'URL est adopté : fixation possible\n    if request.args.get('sid'):\n        session.sid = request.args.get('sid')\n\n    if request.method == 'POST':\n        u = authentifier(request.form.get('email'), request.form.get('motdepasse'))\n        if u:\n            session['utilisateur'] = u.id  # aucune rotation après authentification\n            return redirect('/dashboard')\n    return render_template('connexion.html')",
            titreSecurise: "Sécurisé — purge + nouveau sid + cookies durcis",
            codeSecurise:
              "@app.route('/login', methods=['GET', 'POST'])\ndef connexion():\n    # Aucun SID entrant honoré : la session est toujours générée par le serveur\n    # (Django : login(request) effectue cette rotation automatiquement)\n    if request.method == 'POST':\n        u = authentifier(request.form.get('email'), request.form.get('motdepasse'))\n        if u is None:\n            return render_template('connexion.html'), 401\n\n        session.clear()                      # purge des données de l'ancienne session\n        session.sid = os.urandom(24).hex()   # nouvel identifiant : rotation après authentification\n        session['utilisateur'] = u.id\n        return redirect('/dashboard')\n\n    return render_template('connexion.html')\n\napp.config.update(\n    SESSION_COOKIE_HTTPONLY=True,\n    SESSION_COOKIE_SECURE=True,\n    SESSION_COOKIE_SAMESITE='Strict',\n    PERMANENT_SESSION_LIFETIME=900,  # 15 minutes\n)",
          },
          {
            langage: "java",
            titreVulnere: "Vulnérable — session créée avant login, jamais renouvelée",
            codeVulnere:
              "// La session existe avant toute authentification et son SID n'est jamais renouvelé\nHttpSession session = request.getSession(true);\n\nString email = request.getParameter(\"email\");\nString motdepasse = request.getParameter(\"motdepasse\");\nUtilisateur u = service.authentifier(email, motdepasse);\n\nif (u != null) {\n    session.setAttribute(\"utilisateur\", u.getId()); // SID inchangé : fixation possible\n    response.sendRedirect(\"/dashboard\");\n}",
            titreSecurise: "Sécurisé — invalidate() + changeSessionId() après login",
            codeSecurise:
              "String email = request.getParameter(\"email\");\nString motdepasse = request.getParameter(\"motdepasse\");\nUtilisateur u = service.authentifier(email, motdepasse);\n\nif (u == null) {\n    response.sendError(401);\n    return;\n}\n\n// Invalide la session pré-fixée puis en crée une neuve côté serveur\nrequest.getSession().invalidate();\nrequest.changeSessionId(); // nouveau SID garanti\nHttpSession neuve = request.getSession(true);\nneuve.setAttribute(\"utilisateur\", u.getId());\nresponse.sendRedirect(\"/dashboard\");\n\n// Cookie de session durci (web.xml ou Tomcat) :\n// <cookie-config><http-only>true</http-only><secure>true</secure></cookie-config>",
          },
        ],
      },
      remediation: {
        explication:
          "Corrigez le cycle de vie des sessions : refusez tout SID entrant (URL ou paramètre), régénérez l'identifiant après l'authentification réussie et durcissez le cookie (HttpOnly, Secure, SameSite). Les tests vérifient la régénération, l'absence de SID accepté depuis la requête et les attributs de cookie.",
        codeVulnere: {
          nodejs:
            "app.get('/login', (req, res) => {\n  // TODO CORRIGE : SID accepté depuis l'URL, jamais régénéré après l'authentification (CWE-384)\n  if (req.query.sid) {\n    req.session.id = req.query.sid;\n  }\n  res.render('connexion');\n});\n\napp.post('/login', async (req, res) => {\n  const u = await authentifier(req.body.email, req.body.motdepasse);\n  if (!u) return res.status(401).render('connexion');\n  req.session.utilisateur = u.id;\n  res.redirect('/dashboard');\n});",
          php:
            "<?php\nsession_start();\n\n// TODO CORRIGE : SID accepté depuis l'URL, jamais régénéré après l'authentification (CWE-384)\nif (isset($_GET['sid'])) {\n    session_id($_GET['sid']);\n}\n\nif ($_SERVER['REQUEST_METHOD'] === 'POST') {\n    $u = authentifier($_POST['email'] ?? '', $_POST['motdepasse'] ?? '');\n    if ($u !== null) {\n        $_SESSION['utilisateur'] = $u['id'];\n        header('Location: /dashboard');\n        exit;\n    }\n}",
          python:
            "@app.route('/login', methods=['GET', 'POST'])\ndef connexion():\n    # TODO CORRIGE : SID accepté depuis l'URL, session jamais régénérée (CWE-384)\n    if request.args.get('sid'):\n        session.sid = request.args.get('sid')\n\n    if request.method == 'POST':\n        u = authentifier(request.form.get('email'), request.form.get('motdepasse'))\n        if u:\n            session['utilisateur'] = u.id\n            return redirect('/dashboard')\n    return render_template('connexion.html')",
          java:
            "// TODO CORRIGE : session créée avant l'authentification, jamais renouvelée (CWE-384)\nHttpSession session = request.getSession(true);\n\nString email = request.getParameter(\"email\");\nString motdepasse = request.getParameter(\"motdepasse\");\nUtilisateur u = service.authentifier(email, motdepasse);\n\nif (u != null) {\n    session.setAttribute(\"utilisateur\", u.getId());\n    response.sendRedirect(\"/dashboard\");\n}",
        },
        codeSolution: {
          nodejs:
            "app.get('/login', (req, res) => {\n  // Aucun SID entrant n'est honoré : l'identifiant est toujours généré par le serveur\n  res.render('connexion');\n});\n\napp.post('/login', async (req, res) => {\n  const u = await authentifier(req.body.email, req.body.motdepasse);\n  if (!u) return res.status(401).render('connexion');\n\n  // Régénération complète : nouveau SID, anciennes données détruites\n  await new Promise((r) => req.session.regenerate(r));\n  req.session.utilisateur = u.id;\n  res.redirect('/dashboard');\n});\n\napp.use(\n  session({\n    name: '__Host-sid',\n    secret: process.env.CLE_SESSION,\n    cookie: { httpOnly: true, secure: true, sameSite: 'strict', maxAge: 900000 },\n    resave: false,\n    saveUninitialized: false,\n  }),\n);",
          php:
            "<?php\n// Cookies de session durcis (à définir AVANT session_start)\nsession_set_cookie_params([\n    'lifetime' => 0,\n    'path' => '/',\n    'secure' => true,\n    'httponly' => true,\n    'samesite' => 'Strict',\n]);\nsession_start();\n\n// Aucun SID entrant (URL / paramètre) n'est honoré : le serveur génère toujours le sien\n\nif ($_SERVER['REQUEST_METHOD'] === 'POST') {\n    $u = authentifier($_POST['email'] ?? '', $_POST['motdepasse'] ?? '');\n    if ($u !== null) {\n        session_regenerate_id(true); // nouveau SID à chaque montée de privilège\n        $_SESSION['utilisateur'] = $u['id'];\n        header('Location: /dashboard');\n        exit;\n    }\n}",
          python:
            "@app.route('/login', methods=['GET', 'POST'])\ndef connexion():\n    # Aucun SID entrant honoré : la session est toujours générée par le serveur\n    # (Django : login(request) effectue cette rotation automatiquement)\n    if request.method == 'POST':\n        u = authentifier(request.form.get('email'), request.form.get('motdepasse'))\n        if u is None:\n            return render_template('connexion.html'), 401\n\n        session.clear()                      # purge des données de l'ancienne session\n        session.sid = os.urandom(24).hex()   # nouvel identifiant : rotation après authentification\n        session['utilisateur'] = u.id\n        return redirect('/dashboard')\n\n    return render_template('connexion.html')\n\napp.config.update(\n    SESSION_COOKIE_HTTPONLY=True,\n    SESSION_COOKIE_SECURE=True,\n    SESSION_COOKIE_SAMESITE='Strict',\n    PERMANENT_SESSION_LIFETIME=900,  # 15 minutes\n)",
          java:
            "String email = request.getParameter(\"email\");\nString motdepasse = request.getParameter(\"motdepasse\");\nUtilisateur u = service.authentifier(email, motdepasse);\n\nif (u == null) {\n    response.sendError(401);\n    return;\n}\n\n// Invalide la session pré-fixée puis en crée une neuve côté serveur\nrequest.getSession().invalidate();\nrequest.changeSessionId(); // nouveau SID garanti\nHttpSession neuve = request.getSession(true);\nneuve.setAttribute(\"utilisateur\", u.getId());\nresponse.sendRedirect(\"/dashboard\");\n\n// Cookie de session durci (web.xml ou Tomcat) :\n// <cookie-config><http-only>true</http-only><secure>true</secure></cookie-config>",
        },
        tests: {
          nodejs: [
            { description: "Session régénérée après l'authentification", type: "requis", pattern: "regenerate\\s*\\(" },
            { description: "Cookies de session durcis (HttpOnly/Secure/SameSite)", type: "requis", pattern: "httpOnly|sameSite|secure\\s*:\\s*true" },
            { description: "SID accepté depuis la requête client", type: "interdit", pattern: "req\\.(query|body|params)\\.(sid|session)" },
            { description: "Aucune session attribuée avant authentification (saveUninitialized false)", type: "requis", pattern: "saveUninitialized\\s*:\\s*false" },
          ],
          php: [
            { description: "session_regenerate_id(true) après l'authentification", type: "requis", pattern: "session_regenerate_id\\s*\\(\\s*true" },
            { description: "Cookies de session durcis", type: "requis", pattern: "httponly|secure|samesite|cookie_params" },
            { description: "SID accepté depuis $_GET/$_POST/$_REQUEST ou session_id($_)", type: "interdit", pattern: "\\$_(GET|POST|REQUEST)\\s*\\[\\s*['\"]sid['\"]|session_id\\s*\\(\\s*\\$_" },
            { description: "session_id() jamais appelé pour fixer un identifiant entrant", type: "interdit", pattern: "session_id\\s*\\(" },
          ],
          python: [
            { description: "Session régénérée après l'authentification (clear + nouveau sid ou login())", type: "requis", pattern: "session\\.clear|os\\.urandom|login\\s*\\(" },
            { description: "Cookies de session durcis (HttpOnly/Secure/SameSite)", type: "requis", pattern: "HTTPONLY|SECURE|SAMESITE" },
            { description: "SID accepté depuis la requête client", type: "interdit", pattern: "request\\.args\\.get\\(\\s*['\"]sid|session\\.sid\\s*=\\s*request" },
            { description: "Durée de vie de session limitée (15 minutes)", type: "requis", pattern: "PERMANENT_SESSION_LIFETIME|maxAge|max_age|lifetime" },
          ],
          java: [
            { description: "Session invalidée puis renouvelée après l'authentification", type: "requis", pattern: "invalidate\\s*\\(|changeSessionId\\s*\\(" },
            { description: "Cookies de session durcis (http-only/secure)", type: "requis", pattern: "http-only|httponly|setSecure|setHttpOnly" },
            { description: "SID/identifiant de session accepté via getParameter", type: "interdit", pattern: "getParameter\\s*\\(\\s*\"(sid|jsessionid|session)\"" },
            { description: "Nouvelle session créée après invalidation (getSession(true))", type: "requis", pattern: "getSession\\s*\\(\\s*true\\s*\\)" },
          ],
        },
      },
      indices: [
        "Orientation : la banque accepte un identifiant de session fourni dans l'URL et ne régénère jamais le SID après l'authentification. La barre d'adresse du faux navigateur est votre zone d'attaque.",
        "Indice technique : pré-fixez la session avec l'identifiant de l'attaquant — ajoutez ?sid=ATTACKER123 à l'URL de connexion. La victime s'authentifiera sur ce SID, que l'attaquant réutilisera tel quel.",
        "Payload exact : https://neobank.local/login?sid=ATTACKER123&next=/dashboard — le serveur accepte le SID fourni et le conserve après le login : la session devient partagée.",
      ],
      memo:
        "# Mémo — Session Fixation & Hijacking\n\n## Reconnaissance\n- Tester les transporteurs d'identifiant : URL (?sid=, ;jsessionid=), formulaires cachés, sous-domaines partagés\n- Comparer le cookie AVANT et APRÈS l'authentification : s'il ne change pas, la fixation est possible\n- Chercher le SID dans les logs, le Referer, l'historique navigateur et les URL de partage\n\n## Attaques\n1. **Fixation (CWE-384)** : l'attaquant IMPOSE le SID AVANT l'authentification, la victime se connecte dessus, il le réutilise.\n2. **Hijacking** : vol d'un SID DÉJÀ authentifié (XSS + cookie non HttpOnly, HTTPS absent, Referer, logs).\n\n## Défense (OWASP Top 10 : A07:2021 – Identification and Authentication Failures)\n1. **Régénérer le SID après CHAQUE montée de privilège** : req.session.regenerate() (Express), session_regenerate_id(true) (PHP), session.clear() + nouveau sid (Flask), login() (Django), invalidate() + changeSessionId() (Servlet).\n2. **Refuser tout SID entrant** : l'identifiant se génère côté serveur, jamais depuis l'URL ou un paramètre.\n3. **Cookies durcis** : HttpOnly (anti-XSS), Secure (anti-écoute), SameSite=Strict/Lax (anti-CSRF), durée courte.\n4. **saveUninitialized=false** : aucune session attribuée avant authentification.\n5. **Expiration d'inactivité** (15 min) + invalidation à la déconnexion ET au changement de mot de passe.\n\n## Réflexe Blue Team\n> Cookie identique avant et après le login = session fixation possible. Un SID dans une URL = incident immédiat à corriger.",
    },
    quiz: [
      {
        question: "Quelle est la différence entre session fixation et session hijacking ?",
        options: [
          "Aucune, ce sont deux noms de la même attaque",
          "La fixation impose un SID AVANT l'authentification ; le hijacking vole un SID DÉJÀ authentifié",
          "La fixation cible les API, le hijacking les sites web",
          "Le hijacking nécessite le mot de passe de la victime",
        ],
        correctIndex: 1,
        explanation:
          "La fixation prépare la session avant que la victime ne s'authentifie (URL, formulaire) ; le hijacking s'attaque à une session en cours (XSS, écoute réseau). Les deux partagent la même racine : un identifiant non régénéré et mal transporté (CWE-384).",
      },
      {
        question: "Quand faut-il régénérer l'identifiant de session ?",
        options: [
          "Jamais, pour éviter de casser les sessions actives",
          "Après chaque montée de privilège : connexion réussie, changement de mot de passe, élévation de rôle",
          "Uniquement à la déconnexion",
          "Seulement si l'utilisateur le demande depuis ses réglages",
        ],
        correctIndex: 1,
        explanation:
          "La régénération casse le lien entre un SID potentiellement connu de l'attaquant et l'état authentifié. Elle est obligatoire après le login et toute montée de privilège — c'est LE correctif de la fixation.",
      },
      {
        question: "Quel attribut du cookie de session empêche son vol par un script (XSS) ?",
        options: [
          "SameSite=Strict",
          "HttpOnly",
          "Secure",
          "Path=/",
        ],
        correctIndex: 1,
        explanation:
          "HttpOnly interdit l'accès au cookie depuis JavaScript : même un XSS exécuté ne peut pas lire le SID. Secure impose le HTTPS (anti-écoute) et SameSite limite l'envoi depuis des sites tiers (anti-CSRF) — les trois se cumulent.",
      },
      {
        question: "Que faire d'un identifiant de session transmis dans l'URL (?sid=…) ?",
        options: [
          "Le chiffrer puis l'accepter normalement",
          "L'ignorer systématiquement : le SID se génère côté serveur et ne transite que par un cookie durci",
          "Le stocker en base de données pour tracer l'utilisateur",
          "Le renommer en token pour éviter les détections",
        ],
        correctIndex: 1,
        explanation:
          "Un SID dans l'URL fuit par les logs, le Referer et l'historique, et permet la fixation. La bonne pratique est double : refuser tout SID entrant et ne le transmettre que via Set-Cookie (HttpOnly, Secure, SameSite).",
      },
    ],
  },
  {
    slug: "privilege-escalation-rbac",
    title: "Élévation de privilèges verticale & Mass Assignment",
    category: "Authentification & Contrôle d'Accès",
    difficulty: "INTERMEDIAIRE",
    xpReward: 250,
    estimatedMinutes: 25,
    order: 18,
    summary:
      "Ajoutez des champs privilégiés au corps d'un PATCH de profil pour devenir admin enterprise d'un SaaS de facturation, puis verrouillez l'écriture avec un schéma strict côté serveur (allowlist, DTO, $fillable).",
    content: {
      contexte:
        "InvoiceFlow, SaaS de facturation (1 400 clients), expose PATCH /api/profile qui applique le corps de la requête directement au modèle via l'ORM : user.update(req.body). Le front légitime n'envoie que {pseudo, theme}. Camille, cliente au plan starter, inspecte la requête dans les devtools et comprend que rien ne filtre les champs côté serveur. Votre mission offensive : écrire directement dans les colonnes privilégiées de votre compte.",
      mission:
        "Complétez le corps JSON du PATCH avec des champs privilégiés (rôle, plan, crédits) et envoyez-le pour élever votre compte en admin enterprise — sans payer ni passer par le back-office.",
      simulation: {
        siteUrl: "https://invoiceflow.local/api/profile",
        siteTitre: "InvoiceFlow — Profil utilisateur",
        siteDescription:
          "Compte camille (plan starter, 100 crédits). L'endpoint PATCH applique le corps JSON tel quel au modèle — remplacez le corps ci-dessous pour tester le binding massif.",
        type: "editeur",
        bouton: "Envoyer le PATCH",
        editeur: {
          label: "Corps JSON du PATCH /api/profile",
          placeholder: "{\n  \"pseudo\": \"camille\",\n  \"theme\": \"dark\"\n}",
          valeurDepart: "{\n  \"pseudo\": \"camille\",\n  \"theme\": \"dark\"\n}",
        },
        champValidation: "editeur",
        patternsReussite: ["\"role\"\\s*:", "\"plan\"\\s*:", "\"credits\"\\s*:", "\"is_admin\"\\s*:|\"isadmin\"\\s*:"],
        messageSucces:
          "Profil mis à jour — rôle admin, plan enterprise et 10 000 crédits écrits en base sans vérification.",
        donneesExtraites: [
          "Compte camille : role 'employee' → 'admin' (écriture persistée en base)",
          "Abonnement : plan 'starter' → 'enterprise' — fonctionnalités premium déverrouillées sans paiement",
          "Crédits : 100 → 10 000 — équivalent 1 980 € de consommables offerts",
          "Journal applicatif : aucune trace d'octroi légitime — l'élévation ne se découvre qu'à l'audit de la colonne role",
        ],
        devtools: {
          methode: "PATCH",
          url: "https://invoiceflow.local/api/profile",
          statutSucces: 200,
          corpsSucces:
            '{ "pseudo": "camille", "theme": "dark", "role": "admin", "plan": "enterprise", "credits": 10000 }\n\nAucun filtre de champs : l\'ORM a écrit chaque clé du corps directement dans les colonnes correspondantes.',
          statutEchec: 400,
          corpsEchec:
            '{ "erreur": "Champs non autorisés", "message": "Le schéma strict du profil refuse les champs inconnus (role, plan, credits)." }',
        },
      },
      sousLeCapot: {
        titreMono: "Endpoint PATCH — le corps de requête écrit en base",
        explication:
          "Le contrôleur transmet le corps de la requête tel quel à l'ORM : chaque clé du JSON devient une colonne écrite. Le front n'envoie que pseudo et theme, mais le modèle possède role, plan et credits — le binding massif les recopie sans aucune validation, et l'élévation de privilèges est persistée en base.",
        lignes: [
          { texte: "// src/routes/profil.ts — endpoint déployé chez InvoiceFlow", type: "commentaire" },
          { texte: "app.patch('/api/profile', authentificationRequise, async (req, res) => {", type: "normal" },
          { texte: "", type: "normal" },
          { texte: "const user = await prisma.user.update({", type: "normal" },
          { texte: "  where: { id: req.session.userId },", type: "normal" },
          { texte: "  data: req.body   // ← corps de requête appliqué tel quel : mass assignment", type: "injecte" },
          { texte: "});", type: "normal" },
          { texte: "", type: "normal" },
          { texte: 'req.body = {"pseudo":"camille","theme":"dark","role":"admin","plan":"enterprise","credits":10000}', type: "injecte" },
          { texte: "", type: "normal" },
          { texte: "Colonnes écrasées : role = 'admin', plan = 'enterprise', credits = 10000 — compte admin pro gratuit", type: "resultat" },
          { texte: "// Correctif attendu : schéma strict (zod .strict()) ou DTO explicite avant l'update", type: "commentaire" },
        ],
      },
      theorie: {
        titre: "Mass assignment : quand le corps de la requête écrit en base",
        paragraphs: [
          "Le mass assignment (affectation massive) naît du binding automatique : le framework recopie le corps de la requête — JSON, formulaire, query string — sur le modèle de données sans filtrage. Ici, PATCH /api/profile exécute user.update(req.body) : le client contrôle directement les colonnes écrites. Le « CWE-915 : Improperly Controlled Modification of Dynamically-Determined Object Attributes » documente ce défaut, classé dans l'« OWASP Top 10 : A04:2021 – Insecure Design » : la conception de l'endpoint n'anticipe pas ce qu'un client légitime peut devenir s'il arrête de jouer le jeu.",
          "L'élévation de privilèges verticale est le vecteur le plus rentable : un client ajoute {\"role\":\"admin\"} au corps et devient administrateur — la frontière entre l'utilisateur et l'application disparaît. À distinguer de l'élévation horizontale (l'IDOR de la leçon précédente), où l'attaquant conserve son niveau de privilège mais accède aux ressources de pairs. Ici les deux dimensions se cumulent : rôle écrasé (vertical) et plan/credits modifiés (monétisation contournée).",
          "La faille a fait sa renommée en 2012 quand GitHub a subi une attaque de mass assignment massive via son API Rails — des milliers de projets ont vu leurs attributs écrasés par de simples requêtes. Depuis, les frameworks modernes ont ajouté des protections par défaut (allowlist Rails, serializers DRF), mais le défaut réapparaît dès qu'un développeur contourne ces garde-fous : update(req.body) dans un contrôleur Express, Model.objects.create(**request.data) en Django, $guarded = [] en Laravel.",
          "La défense canonique est l'allowlist : définir EXPLICITEMENT les champs inscriptibles et rejeter tout le reste. Zod avec .strict() en TypeScript, un DTO Java annoté @Valid, $fillable en Laravel, un ModelForm avec fields=[...] en Django — quatre syntaxes, une même idée : le champ inconnu n'existe pas. La denylist inverse (bannir role, plan, credits) est fragile : une nouvelle colonne ajoutée au modèle sans mise à jour de la liste devient instantanément inscriptible.",
          "Complétez avec une architecture en couches : DTO d'entrée distinct de l'entité ORM (impossible de mapper un champ non déclaré), validation serveur systématique (jamais de confiance au schéma du front), tests de régression avec payloads poisonnés ({\"role\":\"admin\"} sur chaque endpoint d'écriture) et journalisation des rejets — une rafale de 400 sur des champs privilégiés est un signal de sondage actif.",
        ],
        impact: [
          "Élévation de privilèges persistée : role 'admin' écrit en base — administration complète du SaaS (1 400 clients) sans aucune trace d'octroi légitime.",
          "Abonnement premium gratuit : plan 'enterprise' et 10 000 crédits — environ 1 980 € de consommables offerts par compte compromis, multiplié par le nombre d'attaquants.",
          "Chaîne d'attaque : la même mutabilité sur d'autres champs (e-mail de récupération, IBAN de remboursement) permet le détournement de compte et de paiements.",
          "Persistance et discrétion : l'écriture est en base — les comptes élevés survivent aux redémarrages et se découvrent des semaines plus tard, lors d'un audit.",
        ],
        codes: [
          {
            langage: "nodejs",
            titreVulnere: "Vulnérable — req.body écrit tel quel",
            codeVulnere:
              "app.patch('/api/profile', authentificationRequise, async (req, res) => {\n  // Le corps de la requête est transmis tel quel à l'ORM\n  const user = await prisma.user.update({\n    where: { id: req.session.userId },\n    data: req.body, // role, plan, credits… tout est écrasé\n  });\n  res.json(user);\n});",
            titreSecurise: "Sécurisé — schéma Zod strict (allowlist)",
            codeSecurise:
              "import { z } from 'zod';\n\n// Schéma strict : seuls pseudo et theme existent, tout champ supplémentaire rejette\nconst schemaProfil = z\n  .object({\n    pseudo: z.string().min(2).max(50),\n    theme: z.enum(['light', 'dark']),\n  })\n  .strict(); // role/plan/credits : inconnus du schéma → 400\n\napp.patch('/api/profile', authentificationRequise, async (req, res) => {\n  const donnees = schemaProfil.safeParse(req.body);\n  if (!donnees.success) {\n    return res.status(400).json({ erreur: 'Champs non autorisés ou invalides' });\n  }\n\n  const user = await prisma.user.update({\n    where: { id: req.session.userId },\n    data: donnees.data, // objet filtré : role/plan/credits impossibles\n  });\n  res.json(user);\n});",
          },
          {
            langage: "php",
            titreVulnere: "Vulnérable — $request->all() dans l'update",
            codeVulnere:
              "<?php\n// routes/api.php — PATCH /api/profile (Laravel)\npublic function update(Request $request): JsonResponse\n{\n    // Le corps complet est écrit en base : $guarded = [] dans le modèle\n    $user = $request->user();\n    $user->update($request->all()); // role, plan, credits acceptés\n    return response()->json($user);\n}",
            titreSecurise: "Sécurisé — $fillable + FormRequest validée",
            codeSecurise:
              "<?php\n// Modèle : allowlist explicite des champs inscriptibles\nclass User extends Model\n{\n    protected $fillable = ['pseudo', 'theme']; // role/plan/credits : jamais ici\n}\n\n// Contrôleur : validation FormRequest + champs validés uniquement\npublic function update(ProfileRequest $request): JsonResponse\n{\n    $user = $request->user();\n    $user->update($request->validated());\n    return response()->json($user->only(['pseudo', 'theme']));\n}",
          },
          {
            langage: "python",
            titreVulnere: "Vulnérable — setattr dynamique depuis le JSON",
            codeVulnere:
              "@app.patch('/api/profile')\n@login_required\ndef maj_profil(request):\n    # Le corps JSON est appliqué champ par champ, sans filtre\n    donnees = json.loads(request.body)\n    u = request.user\n    for cle, valeur in donnees.items():\n        setattr(u, cle, valeur)  # role, plan, credits… tout passe\n    u.save()\n    return JsonResponse({'pseudo': u.pseudo, 'theme': u.theme})",
            titreSecurise: "Sécurisé — ModelForm avec allowlist de champs",
            codeSecurise:
              "class ProfilForm(forms.ModelForm):\n    class Meta:\n        model = Utilisateur\n        fields = ['pseudo', 'theme']  # allowlist : role/plan/credits jamais inscriptibles\n\n@app.patch('/api/profile')\n@login_required\ndef maj_profil(request):\n    donnees = json.loads(request.body)\n    form = ProfilForm(donnees, instance=request.user)\n    if not form.is_valid():\n        # Champ inconnu (role, plan, credits…) → refus avant toute écriture\n        return JsonResponse({'erreur': 'Champs non autorisés ou invalides'}, status=400)\n    form.save()\n    return JsonResponse({'pseudo': request.user.pseudo, 'theme': request.user.theme})",
          },
          {
            langage: "java",
            titreVulnere: "Vulnérable — entité complète désérialisée",
            codeVulnere:
              "@PatchMapping(\"/api/profile\")\npublic ResponseEntity<?> majProfil(@RequestBody Utilisateur entree, Authentication auth) {\n    // L'entité complète est désérialisée puis sauvegardée\n    Utilisateur u = repo.findByEmail(auth.getName()).orElseThrow();\n    u.setPseudo(entree.getPseudo());\n    u.setTheme(entree.getTheme());\n    // …et aussi :\n    u.setRole(entree.getRole());   // rôle écrasé depuis la requête\n    u.setPlan(entree.getPlan());\n    u.setCredits(entree.getCredits());\n    repo.save(u);\n    return ResponseEntity.ok(u);\n}",
            titreSecurise: "Sécurisé — DTO explicite + @Valid",
            codeSecurise:
              "// DTO d'entrée explicite : aucun champ privilégié n'est mappable\npublic record ProfilDTO(@Size(max = 50) String pseudo, String theme) {}\n\n@PatchMapping(\"/api/profile\")\npublic ResponseEntity<?> majProfil(@Valid @RequestBody ProfilDTO dto, Authentication auth) {\n    Utilisateur u = repo.findByEmail(auth.getName()).orElseThrow();\n    u.setPseudo(dto.pseudo());\n    u.setTheme(dto.theme());\n    // role / plan / credits : jamais touchés — mutables uniquement par le back-office\n    repo.save(u);\n    return ResponseEntity.ok(new ProfilDTO(u.getPseudo(), u.getTheme()));\n}",
          },
        ],
      },
      remediation: {
        explication:
          "Verrouillez l'endpoint : remplacez le binding massif par un schéma strict (allowlist) qui refuse tout champ non déclaré avant l'écriture. Les tests vérifient l'absence de corps brut transmis à l'ORM, la présence d'un schéma/DTO explicite, la validation exécutée avant l'update et la prise en compte explicite des champs privilégiés.",
        codeVulnere: {
          nodejs:
            "app.patch('/api/profile', authentificationRequise, async (req, res) => {\n  // TODO CORRIGE : binding massif du corps de requête (CWE-915)\n  const user = await prisma.user.update({\n    where: { id: req.session.userId },\n    data: req.body, // role, plan, credits… tout est écrasé\n  });\n  res.json(user);\n});",
          php:
            "<?php\n// TODO CORRIGE : le corps complet est écrit en base ($guarded = []) (CWE-915)\npublic function update(Request $request): JsonResponse\n{\n    $user = $request->user();\n    $user->update($request->all()); // role, plan, credits acceptés\n    return response()->json($user);\n}",
          python:
            "@app.patch('/api/profile')\n@login_required\ndef maj_profil(request):\n    # TODO CORRIGE : le corps JSON est appliqué champ par champ, sans filtre (CWE-915)\n    donnees = json.loads(request.body)\n    u = request.user\n    for cle, valeur in donnees.items():\n        setattr(u, cle, valeur)  # role, plan, credits… tout passe\n    u.save()\n    return JsonResponse({'pseudo': u.pseudo, 'theme': u.theme})",
          java:
            "@PatchMapping(\"/api/profile\")\npublic ResponseEntity<?> majProfil(@RequestBody Utilisateur entree, Authentication auth) {\n    // TODO CORRIGE : l'entité complète est désérialisée puis sauvegardée (CWE-915)\n    Utilisateur u = repo.findByEmail(auth.getName()).orElseThrow();\n    u.setPseudo(entree.getPseudo());\n    u.setTheme(entree.getTheme());\n    u.setRole(entree.getRole());\n    u.setPlan(entree.getPlan());\n    u.setCredits(entree.getCredits());\n    repo.save(u);\n    return ResponseEntity.ok(u);\n}",
        },
        codeSolution: {
          nodejs:
            "import { z } from 'zod';\n\n// Schéma strict : seuls pseudo et theme existent, tout champ supplémentaire rejette\nconst schemaProfil = z\n  .object({\n    pseudo: z.string().min(2).max(50),\n    theme: z.enum(['light', 'dark']),\n  })\n  .strict(); // role/plan/credits : inconnus du schéma → 400\n\napp.patch('/api/profile', authentificationRequise, async (req, res) => {\n  const donnees = schemaProfil.safeParse(req.body);\n  if (!donnees.success) {\n    return res.status(400).json({ erreur: 'Champs non autorisés ou invalides' });\n  }\n\n  const user = await prisma.user.update({\n    where: { id: req.session.userId },\n    data: donnees.data, // objet filtré : role/plan/credits impossibles\n  });\n  res.json(user);\n});",
          php:
            "<?php\n// Modèle : allowlist explicite des champs inscriptibles\nclass User extends Model\n{\n    protected $fillable = ['pseudo', 'theme']; // role/plan/credits : jamais ici\n}\n\n// Contrôleur : validation FormRequest + champs validés uniquement\npublic function update(ProfileRequest $request): JsonResponse\n{\n    $user = $request->user();\n    $user->update($request->validated());\n    return response()->json($user->only(['pseudo', 'theme']));\n}",
          python:
            "class ProfilForm(forms.ModelForm):\n    class Meta:\n        model = Utilisateur\n        fields = ['pseudo', 'theme']  # allowlist : role/plan/credits jamais inscriptibles\n\n@app.patch('/api/profile')\n@login_required\ndef maj_profil(request):\n    donnees = json.loads(request.body)\n    form = ProfilForm(donnees, instance=request.user)\n    if not form.is_valid():\n        # Champ inconnu (role, plan, credits…) → refus avant toute écriture\n        return JsonResponse({'erreur': 'Champs non autorisés ou invalides'}, status=400)\n    form.save()\n    return JsonResponse({'pseudo': request.user.pseudo, 'theme': request.user.theme})",
          java:
            "// DTO d'entrée explicite : aucun champ privilégié n'est mappable\npublic record ProfilDTO(@Size(max = 50) String pseudo, String theme) {}\n\n@PatchMapping(\"/api/profile\")\npublic ResponseEntity<?> majProfil(@Valid @RequestBody ProfilDTO dto, Authentication auth) {\n    Utilisateur u = repo.findByEmail(auth.getName()).orElseThrow();\n    u.setPseudo(dto.pseudo());\n    u.setTheme(dto.theme());\n    // role / plan / credits : jamais touchés — mutables uniquement par le back-office\n    repo.save(u);\n    return ResponseEntity.ok(new ProfilDTO(u.getPseudo(), u.getTheme()));\n}",
        },
        tests: {
          nodejs: [
            { description: "Corps de requête brut transmis à l'ORM", type: "interdit", pattern: "data\\s*:\\s*req\\.body|update\\s*\\(\\s*req\\.body" },
            { description: "Schéma de validation strict ou allowlist explicite", type: "requis", pattern: "z\\.object|\\.strict\\s*\\(|pick\\s*\\(|champsAutoris|allowlist" },
            { description: "Validation exécutée avant l'écriture", type: "requis", pattern: "safeParse|\\.parse\\s*\\(|validate" },
            { description: "Champs privilégiés explicitement neutralisés (role/plan/credits)", type: "requis", pattern: "role|plan|credits" },
          ],
          php: [
            { description: "Allowlist explicite ($fillable) ou only()/validated()", type: "requis", pattern: "\\$fillable|->only\\s*\\(|validated\\s*\\(" },
            { description: "Validation via FormRequest/Validator", type: "requis", pattern: "FormRequest|Validator|validate\\s*\\(|validated\\s*\\(" },
            { description: "Corps complet ($request->all()) écrit en base", type: "interdit", pattern: "->update\\s*\\(\\s*\\$request->all\\s*\\(\\)|->create\\s*\\(\\s*\\$request->all\\s*\\(\\)" },
            { description: "Champs privilégiés explicitement exclus (role/plan/credits)", type: "requis", pattern: "role|plan|credits" },
          ],
          python: [
            { description: "Formulaire/sérialiseur avec allowlist de champs", type: "requis", pattern: "ModelForm|BaseModelSerializer|fields\\s*=\\s*\\[|pydantic|BaseModel" },
            { description: "Validation exécutée avant la sauvegarde", type: "requis", pattern: "is_valid\\s*\\(|full_clean|validate" },
            { description: "Corps brut appliqué au modèle (**request.data / setattr dynamique)", type: "interdit", pattern: "\\*\\*request\\.(data|POST|json)|setattr\\s*\\(\\s*u\\s*,\\s*cle" },
            { description: "Champs privilégiés explicitement exclus (role/plan/credits)", type: "requis", pattern: "role|plan|credits" },
          ],
          java: [
            { description: "DTO explicite ou champs sensibles exclus du binding", type: "requis", pattern: "record\\s+Profil|ProfilDTO|DTO|@JsonIgnore" },
            { description: "Validation @Valid/@Validated ou mapping restreint", type: "requis", pattern: "@Valid|@Validated|Mapper" },
            { description: "Entité complète désérialisée ou setters de privilèges appelés", type: "interdit", pattern: "@RequestBody\\s+(Utilisateur|User|Compte)\\b|setRole\\s*\\(|setPlan\\s*\\(|setCredits\\s*\\(" },
            { description: "Champs privilégiés explicitement hors périmètre (role/plan/credits)", type: "requis", pattern: "role|plan|credits" },
          ],
        },
      },
      indices: [
        "Orientation : le front légitime n'envoie que pseudo et theme, mais l'endpoint applique req.body entier au modèle via l'ORM — les autres colonnes du modèle sont mutables depuis la requête.",
        "Indice technique : ajoutez au corps JSON des clés qui existent dans le schéma de base — role, plan, credits. Le binding massif les écrira sans aucune validation côté serveur.",
        "Payload exact : {\"pseudo\":\"camille\",\"theme\":\"dark\",\"role\":\"admin\",\"plan\":\"enterprise\",\"credits\":10000} — remplacez le contenu de l'éditeur par ce corps et envoyez le PATCH.",
      ],
      memo:
        "# Mémo — Mass Assignment & Élévation de privilèges\n\n## Reconnaissance\n- Inspecter chaque endpoint d'écriture (POST/PATCH/PUT) : que devient req.body ? update(req.body) = suspect\n- Comparer le schéma du front et les colonnes du modèle : quels champs sensibles existent (role, plan, credits, is_admin) ?\n- Tester un payload poisonné : ajouter {\"role\":\"admin\"} au corps légitime et observer la réponse\n- Étendre aux query strings et aux API mobiles (payloads souvent plus riches)\n\n## Cause racine\n> Binding automatique sans filtre (CWE-915 ; OWASP Top 10 : A04:2021 – Insecure Design). Le modèle de données devient l'interface d'attaque.\n\n## Défense : allowlist systématique\n1. **Schéma strict** : zod .strict() (TypeScript), DTO Java @Valid, ModelForm fields=[...] (Django), serializer fields explicites (DRF).\n2. **Framework allowlist** : $fillable (Laravel) — bannir $guarded = [] et $request->all().\n3. **DTO distinct de l'entité ORM** : un champ non déclaré n'est jamais mappable.\n4. **Rejet explicite** : 400 sur champ inconnu + journalisation des rejets (signal de sondage).\n5. **Tests de régression** : payload poisonné sur chaque endpoint d'écriture, en CI.\n\n## Élévation verticale vs horizontale\n- Verticale : gagner un niveau de privilège (employee → admin) — ici via mass assignment.\n- Horizontale : accéder aux ressources de pairs (IDOR) — cf. leçon IDOR.\n\n## Réflexe Blue Team\n> Tout update()/create() qui reçoit le corps de requête entier est présumé vulnérable. Le champ inconnu n'existe pas : allowlist ou rien.",
    },
    quiz: [
      {
        question: "Qu'est-ce que le mass assignment ?",
        options: [
          "Une technique de répartition de charge sur les bases de données",
          "Le binding automatique du corps de requête sur le modèle de données sans filtre de champs",
          "Une faille limitée aux applications Ruby on Rails",
          "L'affectation simultanée de rôles à plusieurs utilisateurs par un administrateur",
        ],
        correctIndex: 1,
        explanation:
          "Le framework recopie les données reçues sur le modèle sans filtrage : des champs non prévus (role, plan, credits) sont écrits en base. CWE-915, famille « OWASP Top 10 : A04:2021 – Insecure Design ».",
      },
      {
        question: "Quelle est la différence entre élévation de privilèges verticale et horizontale ?",
        options: [
          "Verticale : sur mobile ; horizontale : sur le web",
          "Verticale : gagner un niveau de privilège supérieur (employee → admin) ; horizontale : accéder aux ressources de pairs de même niveau (IDOR)",
          "Verticale : monter de version d'application ; horizontale : répliquer les données",
          "Aucune différence, ce sont des synonymes",
        ],
        correctIndex: 1,
        explanation:
          "La verticale franchit la hiérarchie (rôle supérieur), l'horizontale traverse les utilisateurs du même niveau. Le mass assignment est un vecteur classique d'élévation verticale : le champ role est écrasé depuis la requête.",
      },
      {
        question: "Pourquoi une denylist (bannir role, plan, credits) est-elle fragile face au mass assignment ?",
        options: [
          "Elle est trop lente à exécuter sur chaque requête",
          "Une nouvelle colonne ajoutée au modèle sans mise à jour de la liste devient instantanément inscriptible",
          "Elle bloque aussi les champs légitimes du profil",
          "Elle n'est supportée par aucun framework moderne",
        ],
        correctIndex: 1,
        explanation:
          "La denylist ne protège que les champs connus au moment de l'écriture du code. L'allowlist inverse la logique : seul le champ explicitement déclaré existe — tout le reste est rejeté, aujourd'hui comme après chaque évolution du modèle.",
      },
      {
        question: "Quel correctif verrouille l'endpoint PATCH /api/profile ?",
        options: [
          "Valider le schéma côté front avant l'envoi du PATCH",
          "Un schéma strict côté serveur (zod .strict(), DTO, $fillable) qui refuse tout champ non déclaré avant l'écriture",
          "Chiffrer le corps JSON entre le client et le serveur",
          "Renommer les colonnes sensibles avec des noms aléatoires",
        ],
        correctIndex: 1,
        explanation:
          "La validation serveur avec allowlist est la seule barrière fiable : le front est contrôlable, le serveur décide. Zod .strict(), DTO @Valid, $fillable et ModelForm fields=[...] implémentent la même idée dans quatre langages.",
      },
    ],
  },
  {
    slug: "mfa-2fa-bypass",
    title: "Contournement de la double authentification (2FA / OTP)",
    category: "Authentification & Contrôle d'Accès",
    difficulty: "AVANCE",
    xpReward: 300,
    estimatedMinutes: 25,
    order: 19,
    summary:
      "Énumérez un code TOTP faute de limitation de tentatives sur la fintech FinSafe, validez la 2FA d'un compte sans connaître le secret, puis implémentez rate limiting, verrouillage progressif et codes à usage unique.",
    content: {
      contexte:
        "FinSafe, fintech de paiements (80 000 comptes), protège ses connexions par un code TOTP à 6 chiffres vérifié par POST /verify — sans rate limiting ni expiration stricte. En tant qu'auditeur offensive mandaté, vous devez démontrer qu'un attaquant à 10 requêtes/s peut valider la 2FA d'un compte avant l'expiration du code, puis concevoir la correction.",
      mission:
        "Collez le script d'énumération du code TOTP dans le champ de vérification : le laboratoire simule la boucle de requêtes 000000 → 999999 jusqu'à la validation de la session 2FA.",
      simulation: {
        siteUrl: "https://finsafe.local/verify",
        siteTitre: "FinSafe — Vérification en deux étapes",
        siteDescription:
          "Étape 2 de la connexion : code TOTP à 6 chiffres vérifié par POST /verify. Aucune limite de tentatives, aucune expiration stricte — collez le code ou le script d'énumération pour tester.",
        type: "connexion",
        bouton: "Vérifier le code",
        champs: [
          { nom: "code", label: "Code de vérification (6 chiffres)", placeholder: "123456" },
        ],
        champValidation: "formulaire",
        patternsReussite: ["\\d{6}", "enum|bruteforce|loop"],
        messageSucces: "Code accepté — session 2FA validée par énumération (tentative 4 217)",
        donneesExtraites: [
          "Code TOTP trouvé : 583 217 (tentative 4 217) après environ 7 minutes à 10 requêtes/s",
          "Compteur de tentatives : ABSENT — aucun verrouillage, aucun délai, aucune alerte utilisateur",
          "Session 2FA validée : accès au tableau de bord, aux virements SEPA et aux coordonnées bancaires",
          "Fenêtre ±1 pas (RFC 6238) : 3 codes valides simultanément — probabilité de succès par fenêtre triplée",
        ],
        devtools: {
          methode: "POST",
          url: "https://finsafe.local/verify",
          statutSucces: 200,
          corpsSucces:
            '{ "statut": "ok", "message": "Code accepté", "tentative": 4217 }\n\nAucun compteur : chaque POST /verify est traité indépendamment — l\'énumération ne ralentit jamais.',
          statutEchec: 401,
          corpsEchec:
            '{ "statut": "erreur", "message": "Code invalide." } — réponse identique à chaque essai : aucune limite, aucun délai, aucune alerte.',
        },
      },
      sousLeCapot: {
        titreMono: "Endpoint /verify — la boucle d'énumération sans limite",
        explication:
          "Chaque POST /verify est traité indépendamment : aucun compteur de tentatives, aucun délai progressif, aucune alerte. L'attaquant boucle sur les 10^6 combinaisons à 10 requêtes/s ; pendant les 15 minutes de validité du code, il couvre 9 000 essais — et la fenêtre ±1 pas du TOTP en valide jusqu'à trois simultanément.",
        lignes: [
          { texte: "// src/api/verify.ts — endpoint /verify déployé chez FinSafe", type: "commentaire" },
          { texte: "app.post('/verify', async (req, res) => {", type: "normal" },
          { texte: "  const ok = totpValide(req.body.code, session.codeActif);", type: "normal" },
          { texte: "", type: "normal" },
          { texte: "  // MANQUE : compteur de tentatives, délai progressif, verrouillage, alerte", type: "injecte" },
          { texte: "  if (ok) { session.mfaValide = true; return res.json({ statut: 'ok' }); }", type: "normal" },
          { texte: "  return res.status(401).json({ statut: 'erreur', message: 'Code invalide.' });", type: "normal" },
          { texte: "});", type: "normal" },
          { texte: "", type: "normal" },
          { texte: "Boucle de l'attaquant : for code in 000000..999999 → POST /verify à 10 requêtes/s", type: "injecte" },
          { texte: "10 req/s × 900 s (code valable 15 min) = 9 000 essais → code trouvé (tentative 4 217)", type: "resultat" },
          { texte: "// Correctif attendu : 5 tentatives / 15 min par compte + verrouillage exponentiel + code à usage unique", type: "commentaire" },
        ],
      },
      theorie: {
        titre: "2FA : le second facteur doit être aussi rigoureux que le premier",
        paragraphs: [
          "Le TOTP (RFC 6238) dérive un code à 6 chiffres d'un HMAC sur le temps : HMAC(secret, temps ÷ 30 s), renouvelé toutes les 30 secondes. Pour tolérer la désynchronisation des horloges, les serveurs acceptent une fenêtre de ±1 pas : jusqu'à trois codes valides simultanément. Ce confort augmente mécaniquement la surface d'énumération. L'« OWASP Top 10 : A07:2021 – Identification and Authentication Failures » encadre ces mécanismes : le second facteur doit être aussi rigoureusement protégé que le premier.",
          "Sans limitation de tentatives, l'équation est triviale : 10^6 combinaisons possibles, 9 000 essais réalisables pendant la fenêtre de validité de 15 minutes à 10 requêtes/s (10 × 60 × 15). Le « CWE-307 : Improper Restriction of Excessive Authentication Attempts » nomme exactement ce défaut : l'absence de restriction transforme un code temporaire en devinette vérifiable sans limite. Avec la fenêtre ±1 pas, trois codes restent valides simultanément — la probabilité de succès par fenêtre triple.",
          "L'énumération n'est qu'un vecteur parmi d'autres : réponse différenciée selon que le code est valide, périmé ou déjà utilisé (canal auxiliaire), OTP réutilisable car jamais consommé, codes journalisés dans les logs applicatifs, étape 2 contournable côté client (l'API accepte la session sans l'attribut mfaValide), OTP par SMS vulnérable au SIM swapping. Chaque variante se teste avec le même réflexe : vérifier que le second facteur est réellement contraignant côté serveur.",
          "Les défenses se cumulent : rate limiting par compte ET par IP (5 tentatives par 15 minutes), verrouillage progressif avec délais exponentiels (2, 4, 8, 16 minutes) plutôt qu'un blocage définitif — qui devient un outil de déni de service contre vos propres clients —, codes à usage unique consommés en base à la première vérification, réponse uniforme quel que soit le motif d'échec, et alerte utilisateur à chaque tentative ratée.",
          "La trajectoire long terme est WebAuthn/FIDO2 : le second facteur devient une clé publique liée à l'origine, challengeée par le serveur — plus aucun secret devinable ne transite, et la résistance au phishing est native (le navigateur vérifie le domaine). Les passkeys, recommandées pour les comptes à fort enjeu, éliminent la classe d'attaque entière : plus de code à énumérer, plus de secret à voler.",
        ],
        impact: [
          "2FA contournée en environ 7 minutes à 10 requêtes/s (tentative 4 217) : la deuxième barrière devient décorative.",
          "Comptes bancaires compromis : virements SEPA instantanés, changement d'e-mail puis réinitialisation totale de l'accès.",
          "Conformité DSP2 : un second facteur contournable n'est pas une authentification forte — responsabilité de la fintech engagée, incident notifiable à l'ACPR.",
          "Industrialisation : 100 IP × 10 req/s énumèrent des milliers de comptes en parallèle sans déclencher la moindre alerte — faute de compteur, rien à surveiller.",
        ],
        codes: [
          {
            langage: "nodejs",
            titreVulnere: "Vulnérable — vérification sans compteur",
            codeVulnere:
              "app.post('/verify', async (req, res) => {\n  // Aucun compteur : chaque tentative est traitée indépendamment\n  const ok = totpValide(req.body.code, session.codeActif);\n  if (ok) {\n    session.mfaValide = true;\n    return res.json({ statut: 'ok' });\n  }\n  return res.status(401).json({ statut: 'erreur', message: 'Code invalide.' });\n});",
            titreSecurise: "Sécurisé — rate limit + verrouillage + usage unique",
            codeSecurise:
              "const MAX_TENTATIVES = 5;              // par compte, fenêtre glissante de 15 minutes\nconst FENETRE_MS = 15 * 60 * 1000;\n\napp.post('/verify', async (req, res) => {\n  const compteur = await db.compteurMfa.findUnique({\n    where: { compteId: req.session.utilisateurId },\n  });\n\n  // Rate limit par compte + IP : au-delà de 5 tentatives en 15 min → 429\n  if (compteur && compteur.tentatives >= MAX_TENTATIVES\n      && Date.now() - compteur.dernierEssai < FENETRE_MS) {\n    return res.status(429).json({ statut: 'erreur', message: 'Trop de tentatives — réessayez plus tard.' });\n  }\n\n  // Usage unique : le code valide est consommé (détruit) à la première vérification\n  if (await consommerCodeOtp(req.body.code)) {\n    await db.compteurMfa.delete({ where: { compteId: req.session.utilisateurId } });\n    req.session.mfaValide = true;\n    return res.json({ statut: 'ok' });\n  }\n\n  await incrementerTentatives(req.session.utilisateurId); // délais exponentiels : 2, 4, 8… min\n  alerterUtilisateur(req.session.utilisateurId);          // notification à chaque échec\n  return res.status(401).json({ statut: 'erreur', message: 'Code invalide.' });\n});",
          },
          {
            langage: "php",
            titreVulnere: "Vulnérable — vérification sans compteur",
            codeVulnere:
              "<?php\n// Aucun compteur : chaque tentative est traitée indépendamment\nif (totpValide($_POST['code'] ?? '', $_SESSION['code_actif'])) {\n    $_SESSION['mfa_valide'] = true;\n    exit(json_encode(['statut' => 'ok']));\n}\nhttp_response_code(401);\necho json_encode(['statut' => 'erreur', 'message' => 'Code invalide.']);",
            titreSecurise: "Sécurisé — compteur en base + code consommé",
            codeSecurise:
              "<?php\nconst MAX_TENTATIVES = 5;\nconst FENETRE = 900; // 15 minutes en secondes\n\n// Compteur persistant par compte : chaque échec est tracé en base\n$stmt = $pdo->prepare('SELECT tentatives, dernier_essai FROM compteurs_mfa WHERE compte_id = :id');\n$stmt->execute(['id' => $_SESSION['utilisateur_id']]);\n$compteur = $stmt->fetch();\n\nif ($compteur && $compteur['tentatives'] >= MAX_TENTATIVES\n    && (time() - (int) $compteur['dernier_essai']) < FENETRE) {\n    http_response_code(429);\n    exit(json_encode(['statut' => 'erreur', 'message' => 'Trop de tentatives — réessayez plus tard.']));\n}\n\n// Usage unique : le code valide est consommé (marqué utilisé) à la première vérification\nif (consommerCodeOtp($_POST['code'] ?? '')) {\n    $pdo->prepare('DELETE FROM compteurs_mfa WHERE compte_id = :id')\n        ->execute(['id' => $_SESSION['utilisateur_id']]);\n    $_SESSION['mfa_valide'] = true;\n    exit(json_encode(['statut' => 'ok']));\n}\n\nincrementerTentatives($_SESSION['utilisateur_id']); // délais exponentiels : 2, 4, 8… min\nalerterUtilisateur($_SESSION['utilisateur_id']);\nhttp_response_code(401);\necho json_encode(['statut' => 'erreur', 'message' => 'Code invalide.']);",
          },
          {
            langage: "python",
            titreVulnere: "Vulnérable — vérification sans compteur",
            codeVulnere:
              "@app.post('/verify')\ndef verifier():\n    # Aucun compteur : chaque tentative est traitée indépendamment\n    if totp_valide(request.form.get('code', ''), session['code_actif']):\n        session['mfa_valide'] = True\n        return {'statut': 'ok'}\n    return {'statut': 'erreur', 'message': 'Code invalide.'}, 401",
            titreSecurise: "Sécurisé — compteur + code consommé + alertes",
            codeSecurise:
              "MAX_TENTATIVES = 5\nFENETRE_S = 15 * 60  # 15 minutes\n\n@app.post('/verify')\ndef verifier():\n    compteur = db.compteur_mfa.get(session['utilisateur_id'], {'tentatives': 0, 'dernier_essai': 0})\n\n    # Rate limit par compte + IP : au-delà de 5 tentatives en 15 min → 429\n    if compteur['tentatives'] >= MAX_TENTATIVES and time.time() - compteur['dernier_essai'] < FENETRE_S:\n        return {'statut': 'erreur', 'message': 'Trop de tentatives — réessayez plus tard.'}, 429\n\n    # Usage unique : le code valide est consommé (détruit) à la première vérification\n    if consommer_code_otp(request.form.get('code', '')):\n        db.compteur_mfa.pop(session['utilisateur_id'], None)\n        session['mfa_valide'] = True\n        return {'statut': 'ok'}\n\n    db.compteur_mfa[session['utilisateur_id']] = {\n        'tentatives': compteur['tentatives'] + 1,\n        'dernier_essai': time.time(),\n    }\n    alerter_utilisateur(session['utilisateur_id'])  # délais exponentiels : 2, 4, 8… min\n    return {'statut': 'erreur', 'message': 'Code invalide.'}, 401",
          },
          {
            langage: "java",
            titreVulnere: "Vulnérable — vérification sans compteur",
            codeVulnere:
              "@PostMapping(\"/verify\")\npublic ResponseEntity<?> verifier(@RequestParam String code, HttpSession session) {\n    // Aucun compteur : chaque tentative est traitée indépendamment\n    if (OtpService.totpValide(code, session.getAttribute(\"codeActif\"))) {\n        session.setAttribute(\"mfaValide\", true);\n        return ResponseEntity.ok(Map.of(\"statut\", \"ok\"));\n    }\n    return ResponseEntity.status(401).body(Map.of(\"statut\", \"erreur\", \"message\", \"Code invalide.\"));\n}",
            titreSecurise: "Sécurisé — compteur + code consommé + alertes",
            codeSecurise:
              "private static final int MAX_TENTATIVES = 5;\nprivate static final Duration FENETRE = Duration.ofMinutes(15);\n\n@PostMapping(\"/verify\")\npublic ResponseEntity<?> verifier(@RequestParam String code, HttpSession session) {\n    CompteurMfa compteur = repoCompteur.pourCompte(session.getAttribute(\"utilisateurId\"));\n\n    // Rate limit par compte + IP : au-delà de 5 tentatives en 15 min → 429\n    if (compteur != null && compteur.getTentatives() >= MAX_TENTATIVES\n            && compteur.dansFenetre(FENETRE)) {\n        return ResponseEntity.status(429)\n            .body(Map.of(\"statut\", \"erreur\", \"message\", \"Trop de tentatives — réessayez plus tard.\"));\n    }\n\n    // Usage unique : le code valide est consommé (détruit) à la première vérification\n    if (serviceOtp.consommer(code, session.getAttribute(\"utilisateurId\"))) {\n        repoCompteur.supprimer(session.getAttribute(\"utilisateurId\"));\n        session.setAttribute(\"mfaValide\", true);\n        return ResponseEntity.ok(Map.of(\"statut\", \"ok\"));\n    }\n\n    repoCompteur.incrementer(session.getAttribute(\"utilisateurId\")); // délais exponentiels : 2, 4, 8… min\n    notifications.alerter(session.getAttribute(\"utilisateurId\"));\n    return ResponseEntity.status(401).body(Map.of(\"statut\", \"erreur\", \"message\", \"Code invalide.\"));\n}",
          },
        ],
      },
      remediation: {
        explication:
          "Protégez POST /verify : ajoutez un compteur de tentatives persistant par compte, répondez 429 au-delà de la limite (5 tentatives / 15 minutes) avec verrouillage exponentiel, et consommez le code à usage unique en base à la première vérification. Les tests vérifient le compteur, la réponse 429, l'usage unique et l'absence de code statique réutilisable.",
        codeVulnere: {
          nodejs:
            "app.post('/verify', async (req, res) => {\n  // TODO CORRIGE : aucun compteur de tentatives, aucune limite ni expiration stricte (CWE-307)\n  const ok = totpValide(req.body.code, session.codeActif);\n  if (ok) {\n    session.mfaValide = true;\n    return res.json({ statut: 'ok' });\n  }\n  return res.status(401).json({ statut: 'erreur', message: 'Code invalide.' });\n});",
          php:
            "<?php\n// TODO CORRIGE : aucun compteur de tentatives, aucune limite ni expiration stricte (CWE-307)\nif (totpValide($_POST['code'] ?? '', $_SESSION['code_actif'])) {\n    $_SESSION['mfa_valide'] = true;\n    exit(json_encode(['statut' => 'ok']));\n}\nhttp_response_code(401);\necho json_encode(['statut' => 'erreur', 'message' => 'Code invalide.']);",
          python:
            "@app.post('/verify')\ndef verifier():\n    # TODO CORRIGE : aucun compteur de tentatives, aucune limite ni expiration stricte (CWE-307)\n    if totp_valide(request.form.get('code', ''), session['code_actif']):\n        session['mfa_valide'] = True\n        return {'statut': 'ok'}\n    return {'statut': 'erreur', 'message': 'Code invalide.'}, 401",
          java:
            "@PostMapping(\"/verify\")\npublic ResponseEntity<?> verifier(@RequestParam String code, HttpSession session) {\n    // TODO CORRIGE : aucun compteur de tentatives, aucune limite ni expiration stricte (CWE-307)\n    if (OtpService.totpValide(code, session.getAttribute(\"codeActif\"))) {\n        session.setAttribute(\"mfaValide\", true);\n        return ResponseEntity.ok(Map.of(\"statut\", \"ok\"));\n    }\n    return ResponseEntity.status(401).body(Map.of(\"statut\", \"erreur\", \"message\", \"Code invalide.\"));\n}",
        },
        codeSolution: {
          nodejs:
            "const MAX_TENTATIVES = 5;              // par compte, fenêtre glissante de 15 minutes\nconst FENETRE_MS = 15 * 60 * 1000;\n\napp.post('/verify', async (req, res) => {\n  const compteur = await db.compteurMfa.findUnique({\n    where: { compteId: req.session.utilisateurId },\n  });\n\n  // Rate limit par compte + IP : au-delà de 5 tentatives en 15 min → 429\n  if (compteur && compteur.tentatives >= MAX_TENTATIVES\n      && Date.now() - compteur.dernierEssai < FENETRE_MS) {\n    return res.status(429).json({ statut: 'erreur', message: 'Trop de tentatives — réessayez plus tard.' });\n  }\n\n  // Usage unique : le code valide est consommé (détruit) à la première vérification\n  if (await consommerCodeOtp(req.body.code)) {\n    await db.compteurMfa.delete({ where: { compteId: req.session.utilisateurId } });\n    req.session.mfaValide = true;\n    return res.json({ statut: 'ok' });\n  }\n\n  await incrementerTentatives(req.session.utilisateurId); // délais exponentiels : 2, 4, 8… min\n  alerterUtilisateur(req.session.utilisateurId);          // notification à chaque échec\n  return res.status(401).json({ statut: 'erreur', message: 'Code invalide.' });\n});",
          php:
            "<?php\nconst MAX_TENTATIVES = 5;\nconst FENETRE = 900; // 15 minutes en secondes\n\n// Compteur persistant par compte : chaque échec est tracé en base\n$stmt = $pdo->prepare('SELECT tentatives, dernier_essai FROM compteurs_mfa WHERE compte_id = :id');\n$stmt->execute(['id' => $_SESSION['utilisateur_id']]);\n$compteur = $stmt->fetch();\n\nif ($compteur && $compteur['tentatives'] >= MAX_TENTATIVES\n    && (time() - (int) $compteur['dernier_essai']) < FENETRE) {\n    http_response_code(429);\n    exit(json_encode(['statut' => 'erreur', 'message' => 'Trop de tentatives — réessayez plus tard.']));\n}\n\n// Usage unique : le code valide est consommé (marqué utilisé) à la première vérification\nif (consommerCodeOtp($_POST['code'] ?? '')) {\n    $pdo->prepare('DELETE FROM compteurs_mfa WHERE compte_id = :id')\n        ->execute(['id' => $_SESSION['utilisateur_id']]);\n    $_SESSION['mfa_valide'] = true;\n    exit(json_encode(['statut' => 'ok']));\n}\n\nincrementerTentatives($_SESSION['utilisateur_id']); // délais exponentiels : 2, 4, 8… min\nalerterUtilisateur($_SESSION['utilisateur_id']);\nhttp_response_code(401);\necho json_encode(['statut' => 'erreur', 'message' => 'Code invalide.']);",
          python:
            "MAX_TENTATIVES = 5\nFENETRE_S = 15 * 60  # 15 minutes\n\n@app.post('/verify')\ndef verifier():\n    compteur = db.compteur_mfa.get(session['utilisateur_id'], {'tentatives': 0, 'dernier_essai': 0})\n\n    # Rate limit par compte + IP : au-delà de 5 tentatives en 15 min → 429\n    if compteur['tentatives'] >= MAX_TENTATIVES and time.time() - compteur['dernier_essai'] < FENETRE_S:\n        return {'statut': 'erreur', 'message': 'Trop de tentatives — réessayez plus tard.'}, 429\n\n    # Usage unique : le code valide est consommé (détruit) à la première vérification\n    if consommer_code_otp(request.form.get('code', '')):\n        db.compteur_mfa.pop(session['utilisateur_id'], None)\n        session['mfa_valide'] = True\n        return {'statut': 'ok'}\n\n    db.compteur_mfa[session['utilisateur_id']] = {\n        'tentatives': compteur['tentatives'] + 1,\n        'dernier_essai': time.time(),\n    }\n    alerter_utilisateur(session['utilisateur_id'])  # délais exponentiels : 2, 4, 8… min\n    return {'statut': 'erreur', 'message': 'Code invalide.'}, 401",
          java:
            "private static final int MAX_TENTATIVES = 5;\nprivate static final Duration FENETRE = Duration.ofMinutes(15);\n\n@PostMapping(\"/verify\")\npublic ResponseEntity<?> verifier(@RequestParam String code, HttpSession session) {\n    CompteurMfa compteur = repoCompteur.pourCompte(session.getAttribute(\"utilisateurId\"));\n\n    // Rate limit par compte + IP : au-delà de 5 tentatives en 15 min → 429\n    if (compteur != null && compteur.getTentatives() >= MAX_TENTATIVES\n            && compteur.dansFenetre(FENETRE)) {\n        return ResponseEntity.status(429)\n            .body(Map.of(\"statut\", \"erreur\", \"message\", \"Trop de tentatives — réessayez plus tard.\"));\n    }\n\n    // Usage unique : le code valide est consommé (détruit) à la première vérification\n    if (serviceOtp.consommer(code, session.getAttribute(\"utilisateurId\"))) {\n        repoCompteur.supprimer(session.getAttribute(\"utilisateurId\"));\n        session.setAttribute(\"mfaValide\", true);\n        return ResponseEntity.ok(Map.of(\"statut\", \"ok\"));\n    }\n\n    repoCompteur.incrementer(session.getAttribute(\"utilisateurId\")); // délais exponentiels : 2, 4, 8… min\n    notifications.alerter(session.getAttribute(\"utilisateurId\"));\n    return ResponseEntity.status(401).body(Map.of(\"statut\", \"erreur\", \"message\", \"Code invalide.\"));\n}",
        },
        tests: {
          nodejs: [
            { description: "Compteur de tentatives présent (persistant par compte)", type: "requis", pattern: "tentatives|compteur|MAX_TENTATIVES|attempts?" },
            { description: "Réponse 429 / verrouillage au-delà de la limite", type: "requis", pattern: "429|verrouill|lock|Trop de tentatives" },
            { description: "Code à usage unique consommé ou expiration stricte", type: "requis", pattern: "consommer|usage unique|used|delete|expire" },
            { description: "Code TOTP stocké en session et réutilisable (pas d'usage unique)", type: "interdit", pattern: "codeActif|code_actif" },
          ],
          php: [
            { description: "Compteur de tentatives présent (persistant par compte)", type: "requis", pattern: "tentatives|MAX_TENTATIVES" },
            { description: "Réponse 429 / verrouillage au-delà de la limite", type: "requis", pattern: "429|verrouill|Trop de tentatives" },
            { description: "Code à usage unique consommé ou expiration stricte", type: "requis", pattern: "consommer|usage unique|DELETE|used|expire" },
            { description: "Code TOTP stocké en session et réutilisable (pas d'usage unique)", type: "interdit", pattern: "codeActif|code_actif" },
          ],
          python: [
            { description: "Compteur de tentatives présent (persistant par compte)", type: "requis", pattern: "tentatives|compteur|MAX_TENTATIVES" },
            { description: "Réponse 429 / verrouillage au-delà de la limite", type: "requis", pattern: "429|verrouill|Trop de tentatives" },
            { description: "Code à usage unique consommé ou expiration stricte", type: "requis", pattern: "consommer|pop\\(|used|expire" },
            { description: "Code TOTP stocké en session et réutilisable (pas d'usage unique)", type: "interdit", pattern: "codeActif|code_actif" },
          ],
          java: [
            { description: "Compteur de tentatives présent (persistant par compte)", type: "requis", pattern: "tentatives|MAX_TENTATIVES|attempts?" },
            { description: "Réponse 429 / verrouillage au-delà de la limite", type: "requis", pattern: "429|TOO_MANY|verrouill|Trop de tentatives" },
            { description: "Code à usage unique consommé ou expiration stricte", type: "requis", pattern: "consommer|supprimer|used|expire" },
            { description: "Code TOTP stocké en session et réutilisable (pas d'usage unique)", type: "interdit", pattern: "codeActif|code_actif" },
          ],
        },
      },
      indices: [
        "Orientation : l'étape 2 de connexion vérifie un code TOTP de 6 chiffres sans limitation. Observez la réponse HTTP — aucun compteur de tentatives, aucun verrouillage, aucun délai.",
        "Indice technique : un code TOTP offre 10^6 combinaisons et reste valable 15 minutes — à 10 requêtes/s, une énumération couvre 9 000 codes avant expiration, et la fenêtre ±1 pas triple la surface couverte.",
        "Payload exact (à coller dans le champ de vérification) : # bruteforce TOTP — 10 req/s, code valable 15 min\nimport requests\nfor code in range(1000000):\n    r = requests.post(\"https://finsafe.local/verify\", data={\"code\": f\"{code:06d}\"})\n    if r.status_code == 200:\n        print(\"Code 2FA trouvé :\", f\"{code:06d}\")\n        break",
      ],
      memo:
        "# Mémo — Contournement de la 2FA (OTP)\n\n## Reconnaissance\n- Cartographier le flux 2FA : POST /verify, code TOTP de N chiffres, expiration, canaux de renvoi\n- Vérifier : compteur de tentatives ? délais ? verrouillage ? alertes ? réponse différenciée (valide/périmé/utilisé) ?\n- Mesurer : 10^6 combinaisons ÷ (débit req/s × durée de validité) = faisabilité de l'énumération\n\n## Vecteurs\n1. **Énumération** (CWE-307) : sans rate limit, 9 000 essais en 15 min à 10 req/s — code trouvé avant expiration.\n2. **Fenêtre ±1 pas** (RFC 6238) : trois codes valides simultanément — surface d'énumération triplée.\n3. **Code réutilisable** : jamais consommé après validation — rejouable.\n4. **Étape 2 contournable** : l'API accepte la session sans l'attribut mfaValide (contrôle client uniquement).\n\n## Défense (OWASP Top 10 : A07:2021 – Identification and Authentication Failures)\n1. **Rate limit par compte + IP** : 5 tentatives / 15 minutes, réponse 429 uniforme.\n2. **Verrouillage progressif** : délais exponentiels (2, 4, 8, 16 min) — jamais de blocage définitif (DoS sur vos clients).\n3. **Code à usage unique** : consommé en base à la première vérification, expiration stricte.\n4. **Alertes** : notification à chaque échec + alerte sécurité à la 3e tentative.\n5. **Trajectoire WebAuthn/FIDO2** : clé publique liée à l'origine, résistante au phishing — plus de secret devinable.\n\n## Réflexe Blue Team\n> Un flux 2FA sans compteur de tentatives n'est pas un second facteur, c'est un décor. Mesurez toujours : débit × durée de validité vs espace de combinaisons.",
    },
    quiz: [
      {
        question: "Pourquoi un code TOTP à 6 chiffres devient-il cassable sans limitation de tentatives ?",
        options: [
          "Parce que le TOTP n'est pas un véritable second facteur",
          "L'espace de 10^6 combinaisons est énumérable dans la fenêtre de validité : à 10 req/s pendant 15 minutes, 9 000 codes sont testés",
          "Parce que les codes TOTP sont stockés en clair sur le serveur",
          "Parce que les QR codes d'initialisation fuient systématiquement",
        ],
        correctIndex: 1,
        explanation:
          "10 req/s × 900 s = 9 000 essais pendant la validité du code — et la fenêtre ±1 pas (RFC 6238) triple la surface. Sans compteur ni verrouillage (CWE-307), la contrainte temporelle ne suffit pas.",
      },
      {
        question: "Que signifie la fenêtre ±1 pas du TOTP ?",
        options: [
          "Le code change toutes les 10 secondes au lieu de 30",
          "Le serveur accepte le code du pas précédent ou suivant pour tolérer la désynchronisation — jusqu'à 3 codes valides simultanément",
          "L'utilisateur dispose d'une marge d'erreur de saisie de 10 %",
          "Le serveur tolère un décalage de fuseau horaire de l'utilisateur",
        ],
        correctIndex: 1,
        explanation:
          "La tolérance de désynchronisation augmente mécaniquement la surface d'énumération : trois codes sont valides simultanément. C'est un compromis d'utilisabilité à compenser par un rate limit strict.",
      },
      {
        question: "Quel mécanisme rend l'énumération inefficace même à débit élevé ?",
        options: [
          "Augmenter la longueur du code à 8 chiffres sans rien changer d'autre",
          "Le verrouillage progressif avec délais exponentiels et le code à usage unique consommé en base",
          "Renvoyer le même code par SMS après chaque échec",
          "Chiffrer le champ de saisie côté client",
        ],
        correctIndex: 1,
        explanation:
          "Les délais exponentiels réduisent le débit effectif à quelques essais par heure, et la consommation du code ferme le canal auxiliaire. La longueur du code seule n'aurait fait que décaler l'énumération.",
      },
      {
        question: "Pourquoi WebAuthn/FIDO2 élimine-t-il cette classe d'attaque ?",
        options: [
          "Les clés WebAuthn sont chiffrées côté serveur avec le même secret",
          "Le second facteur devient un challenge signé par une clé privée liée à l'origine : plus aucun secret devinable ni réutilisable ne transite",
          "WebAuthn remplace le mot de passe par un code à 8 chiffres",
          "Les passkeys sont stockées dans le cloud du fournisseur du site",
        ],
        correctIndex: 1,
        explanation:
          "WebAuthn repose sur de la cryptographie asymétrique challengeée et liée au domaine : rien à énumérer, rien à phisher. C'est la trajectoire recommandée pour remplacer les OTP sur les comptes à fort enjeu.",
      },
    ],
  },
];
