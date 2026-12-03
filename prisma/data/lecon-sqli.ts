import type { LeconSeed } from "./types";

export const leconSqli: LeconSeed = {
  slug: "injection-sql",
  title: "Injection SQL — Contournement d'authentification",
  category: "Injections",
  difficulty: "DEBUTANT",
  xpReward: 100,
  estimatedMinutes: 15,
  order: 1,
  summary:
    "Contournez l'authentification du portail intranet d'Orion Corp avec une injection SQL classique, puis blindez le code avec des requêtes préparées.",
  content: {
    contexte:
      "Vous êtes consultant en sécurité pour Orion Corp. Leur portail intranet vient d'être redéployé et le RSSI soupçonne une faille sur la page de connexion. Votre mission : prouver qu'un attaquant peut entrer dans l'intranet sans connaître le moindre mot de passe, puis corriger le code côté serveur.",
    mission:
      "Contournez l'authentification administrateur sans connaître le mot de passe : trouvez la charge utile (payload) SQL à saisir dans le formulaire pour ouvrir la session admin.",
    simulation: {
      siteUrl: "https://intranet.orion-corp.local/connexion",
      siteTitre: "Orion Corp — Portail Intranet",
      siteDescription: "Espace sécurisé réservé aux employés. Identifiez-vous pour accéder aux ressources internes.",
      type: "connexion",
      bouton: "Se connecter",
      champs: [
        { nom: "email", label: "Adresse e-mail professionnelle", placeholder: "prenom.nom@orion-corp.fr" },
        { nom: "motdepasse", label: "Mot de passe", placeholder: "••••••••" },
      ],
      champValidation: "formulaire",
      patternsReussite: ["'(\\s*(or|ou)\\s+)", "--\\s*$", "'\\s*or\\s*1\\s*=\\s*1\\s*"],
      messageSucces: "Connexion réussie — Bienvenue sur le portail d'administration !",
      donneesExtraites: [
        "Utilisateur authentifié : admin@orion-corp.fr (ID 1, rôle : ADMIN)",
        "Session ouverte sans vérification de mot de passe",
        "Accès accordé : dossiers RH, contrats fournisseurs, base clients (12 483 fiches)",
      ],
      devtools: {
        methode: "POST",
        url: "https://intranet.orion-corp.local/api/auth",
        statutSucces: 200,
        corpsSucces:
          '{ "statut": "ok", "utilisateur": { "id": 1, "email": "admin@orion-corp.fr", "role": "ADMIN" }, "token": "eyJhbGciOi... (JWT admin)" }',
        statutEchec: 401,
        corpsEchec: '{ "statut": "erreur", "message": "Identifiants incorrects." }',
      },
    },
    sousLeCapot: {
      titreMono: "Requête SQL construite par le serveur (Node.js + mysql2)",
      explication:
        "Le serveur concatène directement les valeurs saisies dans la requête SQL. Votre apostrophe ferme la chaîne de caractères prématurément, et votre « OR '1'='1' » transforme la condition en vérité permanente : toute la table est considérée comme un identifiant valide.",
      lignes: [
        { texte: "// src/routes/auth.js — code vulnérable du serveur", type: "commentaire" },
        { texte: "const sql = \"SELECT * FROM utilisateurs", type: "normal" },
        { texte: "       WHERE email = '" + "' + email + '", type: "normal" },
        { texte: "       AND motdepasse = '" + "' + motdepasse + \"'\";", type: "normal" },
        { texte: "", type: "normal" },
        { texte: "// Valeurs reçues du formulaire :", type: "commentaire" },
        { texte: "email      = ' OR '1'='1", type: "injecte" },
        { texte: "motdepasse = (champ vide)", type: "injecte" },
        { texte: "", type: "normal" },
        { texte: "SELECT * FROM utilisateurs WHERE email = '' OR '1'='1' AND motdepasse = ''", type: "injecte" },
        { texte: "", type: "normal" },
        { texte: "1 ligne retournée → session ADMIN ouverte", type: "resultat" },
      ],
    },
    theorie: {
      titre: "L'injection SQL : quand vos données deviennent du code",
      paragraphs: [
        "Une injection SQL se produit chaque fois qu'une valeur saisie par l'utilisateur est collée directement dans une requête SQL. Le SGBD ne sait pas distinguer « la donnée » du « code » : votre apostrophe est interprétée comme une fin de chaîne SQL, et ce qui suit devient de la logique exécutable par la base.",
        "Le payload « ' OR '1'='1 » ferme la chaîne, ajoute une condition toujours vraie, et neutralise le reste de la requête. Le serveur pense recevoir un identifiant valide : la première ligne de la table est renvoyée, souvent celle du compte admin. D'autres payloads permettent de lire toute la base (UNION SELECT), d'en exfiltrer la structure (information_schema) ou même d'effacer des tables (DROP).",
        "La défense universelle est la requête préparée : la structure SQL est envoyée d'abord, les valeurs ensuite, dans des canaux séparés. La base sait alors qu'un apostrophe dans une valeur est un caractère ordinaire, jamais du code. C'est le standard à appliquer partout, sans exception.",
      ],
      impact: [
        "Fuite massive de données personnelles (clients, employés, santé, bancaire) — amende RGPD jusqu'à 20 M€ ou 4 % du chiffre d'affaires mondial.",
        "Usurpation de comptes privilégiés : l'attaquant devient administrateur de votre application.",
        "Modification ou destruction de données : requêtes UPDATE/DELETE/DROP exécutées à distance.",
        "Pivot vers l'infrastructure interne : la base de données est souvent un poste d'attaque vers le réseau interne.",
      ],
      codes: [
        {
          langage: "nodejs",
          titreVulnere: "Vulnérable — concaténation (Express + mysql2)",
          codeVulnere:
            "app.post('/api/auth', async (req, res) => {\n  const { email, motdepasse } = req.body;\n  const sql = \"SELECT * FROM utilisateurs WHERE email = '" + email +\n    "' AND motdepasse = '" + motdepasse + "'\";\n\n  const [lignes] = await db.query(sql);\n  if (lignes.length === 0) {\n    return res.status(401).json({ message: 'Identifiants incorrects.' });\n  }\n  res.json({ utilisateur: lignes[0] });\n});",
          titreSecurise: "Sécurisé — requête préparée",
          codeSecurise:
            "app.post('/api/auth', async (req, res) => {\n  const { email, motdepasse } = req.body;\n\n  // ? = emplacement des paramètres, jamais de concaténation\n  const sql = 'SELECT * FROM utilisateurs WHERE email = ? AND motdepasse = ?';\n  const [lignes] = await db.query(sql, [email, motdepasse]);\n\n  if (lignes.length === 0) {\n    return res.status(401).json({ message: 'Identifiants incorrects.' });\n  }\n  // Bonus : comparez un hash bcrypt, jamais un mot de passe en clair\n  const ok = await bcrypt.compare(motdepasse, lignes[0].motdepasse);\n  if (!ok) return res.status(401).json({ message: 'Identifiants incorrects.' });\n\n  res.json({ utilisateur: { id: lignes[0].id, email: lignes[0].email } });\n});",
        },
        {
          langage: "php",
          titreVulnere: "Vulnérable — PDO avec interpolation de chaîne",
          codeVulnere:
            "$email = $_POST['email'];\n$motdepasse = $_POST['motdepasse'];\n\n$sql = \"SELECT * FROM utilisateurs WHERE email = '$email' AND motdepasse = '$motdepasse'\";\n$resultat = $pdo->query($sql)->fetch();\n\nif (!$resultat) {\n    http_response_code(401);\n    echo json_encode(['message' => 'Identifiants incorrects.']);\n    exit;\n}\necho json_encode(['utilisateur' => $resultat]);",
          titreSecurise: "Sécurisé — PDO avec paramètres nommés",
          codeSecurise:
            "$email = $_POST['email'];\n$motdepasse = $_POST['motdepasse'];\n\n$stmt = $pdo->prepare(\n    'SELECT * FROM utilisateurs WHERE email = :email AND motdepasse = :mdp'\n);\n$stmt->execute(['email' => $email, 'mdp' => $motdepasse]);\n$resultat = $stmt->fetch();\n\nif (!$resultat || !password_verify($motdepasse, $resultat['motdepasse'])) {\n    http_response_code(401);\n    echo json_encode(['message' => 'Identifiants incorrects.']);\n    exit;\n}\necho json_encode(['utilisateur' => ['id' => $resultat['id'], 'email' => $resultat['email']]]);",
        },
        {
          langage: "python",
          titreVulnere: "Vulnérable — f-string dans la requête",
          codeVulnere:
            "@app.post('/api/auth')\ndef authentification():\n    email = request.form['email']\n    motdepasse = request.form['motdepasse']\n\n    # JAMAIS de f-string dans du SQL !\n    curseur.execute(f\"SELECT * FROM utilisateurs WHERE email = '{email}' AND motdepasse = '{motdepasse}'\")\n    utilisateur = curseur.fetchone()\n\n    if utilisateur is None:\n        return {'message': 'Identifiants incorrects.'}, 401\n    return {'utilisateur': utilisateur}",
          titreSecurise: "Sécurisé — paramètres %s de psycopg2",
          codeSecurise:
            "@app.post('/api/auth')\ndef authentification():\n    email = request.form['email']\n    motdepasse = request.form['motdepasse']\n\n    # %s = paramètre, la valeur est envoyée séparément par le driver\n    curseur.execute(\n        'SELECT * FROM utilisateurs WHERE email = %s AND motdepasse = %s',\n        (email, motdepasse),\n    )\n    utilisateur = curseur.fetchone()\n\n    if utilisateur is None or not bcrypt.checkpw(motdepasse.encode(), utilisateur['motdepasse'].encode()):\n        return {'message': 'Identifiants incorrects.'}, 401\n    return {'utilisateur': {'id': utilisateur['id'], 'email': utilisateur['email']}}",
        },
        {
          langage: "java",
          titreVulnere: "Vulnérable — Statement avec concaténation",
          codeVulnere:
            "String email = request.getParameter(\"email\");\nString motdepasse = request.getParameter(\"motdepasse\");\n\nString sql = \"SELECT * FROM utilisateurs WHERE email = '" + email\n    + "' AND motdepasse = '" + motdepasse + "'\";\nStatement stmt = connexion.createStatement();\nResultSet rs = stmt.executeQuery(sql);\n\nif (rs.next()) {\n    response.getWriter().print(\"{\" + \"utilisateur\" + \": \" + rs.getString(\"email\") + \"}\");\n} else {\n    response.sendError(401, \"Identifiants incorrects.\");\n}",
          titreSecurise: "Sécurisé — PreparedStatement",
          codeSecurise:
            "String email = request.getParameter(\"email\");\nString motdepasse = request.getParameter(\"motdepasse\");\n\nString sql = \"SELECT * FROM utilisateurs WHERE email = ? AND motdepasse = ?\";\nPreparedStatement stmt = connexion.prepareStatement(sql);\nstmt.setString(1, email);\nstmt.setString(2, motdepasse);\nResultSet rs = stmt.executeQuery();\n\nif (rs.next()) {\n    response.getWriter().print(\"{\\\"email\\\": \\\"\" + rs.getString(\"email\") + \"\\\"}\");\n} else {\n    response.sendError(401, \"Identifiants incorrects.\");\n}",
        },
      ],
    },
    remediation: {
      explication:
        "Étape Blue Team : corrigez le code du serveur dans l'éditeur. Le correctif attendu remplace la concaténation par une requête préparée avec des paramètres. Cliquez ensuite sur « Tester mon correctif » pour lancer la batterie de tests : l'attaque doit échouer et la connexion légitime doit toujours fonctionner.",
      codeVulnere: {
        nodejs:
          "app.post('/api/auth', async (req, res) => {\n  const { email, motdepasse } = req.body;\n\n  // TODO CORRIGE : cette requête est injectable\n  const sql = \"SELECT * FROM utilisateurs WHERE email = '" + email + "' AND motdepasse = '" + motdepasse + "'\";\n  const [lignes] = await db.query(sql);\n\n  if (lignes.length === 0) {\n    return res.status(401).json({ message: 'Identifiants incorrects.' });\n  }\n  res.json({ utilisateur: lignes[0] });\n});",
        php:
          "$email = $_POST['email'];\n$motdepasse = $_POST['motdepasse'];\n\n// TODO CORRIGE : cette requête est injectable\n$sql = \"SELECT * FROM utilisateurs WHERE email = '$email' AND motdepasse = '$motdepasse'\";\n$resultat = $pdo->query($sql)->fetch();\n\nif (!$resultat) {\n    http_response_code(401);\n    exit;\n}\necho json_encode(['utilisateur' => $resultat]);",
        python:
          "@app.post('/api/auth')\ndef authentification():\n    email = request.form['email']\n    motdepasse = request.form['motdepasse']\n\n    # TODO CORRIGE : cette requête est injectable\n    curseur.execute(f\"SELECT * FROM utilisateurs WHERE email = '{email}' AND motdepasse = '{motdepasse}'\")\n    utilisateur = curseur.fetchone()\n\n    if utilisateur is None:\n        return {'message': 'Identifiants incorrects.'}, 401\n    return {'utilisateur': utilisateur}",
        java:
          "String email = request.getParameter(\"email\");\nString motdepasse = request.getParameter(\"motdepasse\");\n\n// TODO CORRIGE : cette requête est injectable\nString sql = \"SELECT * FROM utilisateurs WHERE email = '" + email + "' AND motdepasse = '" + motdepasse + "'\";\nStatement stmt = connexion.createStatement();\nResultSet rs = stmt.executeQuery(sql);\n\nif (rs.next()) {\n    response.getWriter().print(\"Session ouverte\");\n} else {\n    response.sendError(401, \"Identifiants incorrects.\");\n}",
      },
      codeSolution: {
        nodejs:
          "app.post('/api/auth', async (req, res) => {\n  const { email, motdepasse } = req.body;\n\n  const sql = 'SELECT * FROM utilisateurs WHERE email = ? AND motdepasse = ?';\n  const [lignes] = await db.query(sql, [email, motdepasse]);\n\n  if (lignes.length === 0) {\n    return res.status(401).json({ message: 'Identifiants incorrects.' });\n  }\n  res.json({ utilisateur: lignes[0] });\n});",
        php:
          "$email = $_POST['email'];\n$motdepasse = $_POST['motdepasse'];\n\n$stmt = $pdo->prepare('SELECT * FROM utilisateurs WHERE email = :email AND motdepasse = :mdp');\n$stmt->execute(['email' => $email, 'mdp' => $motdepasse]);\n$resultat = $stmt->fetch();\n\nif (!$resultat) {\n    http_response_code(401);\n    exit;\n}\necho json_encode(['utilisateur' => $resultat]);",
        python:
          "@app.post('/api/auth')\ndef authentification():\n    email = request.form['email']\n    motdepasse = request.form['motdepasse']\n\n    curseur.execute(\n        'SELECT * FROM utilisateurs WHERE email = %s AND motdepasse = %s',\n        (email, motdepasse),\n    )\n    utilisateur = curseur.fetchone()\n\n    if utilisateur is None:\n        return {'message': 'Identifiants incorrects.'}, 401\n    return {'utilisateur': utilisateur}",
        java:
          "String email = request.getParameter(\"email\");\nString motdepasse = request.getParameter(\"motdepasse\");\n\nString sql = \"SELECT * FROM utilisateurs WHERE email = ? AND motdepasse = ?\";\nPreparedStatement stmt = connexion.prepareStatement(sql);\nstmt.setString(1, email);\nstmt.setString(2, motdepasse);\nResultSet rs = stmt.executeQuery();\n\nif (rs.next()) {\n    response.getWriter().print(\"Session ouverte\");\n} else {\n    response.sendError(401, \"Identifiants incorrects.\");\n}",
      },
      tests: {
        nodejs: [
          { description: "Aucune concaténation de variable d'entrée dans la requête", type: "interdit", pattern: "\\+\\s*(email|motdepasse|req\\.(body|query))" },
          { description: "Aucune interpolation de template literal dans la requête", type: "interdit", pattern: "\\$\\{\\s*(email|motdepasse|password)" },
          { description: "Utilisation d'une requête préparée (prepare/execute ou paramètres ?)", type: "requis", pattern: "prepare\\s*\\(|execute\\s*\\(|query\\s*\\(\\s*[\"'][^\"']*\\?" },
        ],
        php: [
          { description: "Aucune interpolation de superglobale dans la chaîne SQL", type: "interdit", pattern: "\\$\\{?\\s*(email|motdepasse)\\}?" },
          { description: "Utilisation de prepare() puis execute()", type: "requis", pattern: "prepare\\s*\\(" },
          { description: "Les valeurs passent par des paramètres (execute/bind_param)", type: "requis", pattern: "execute\\s*\\(|bind_param\\s*\\(" },
        ],
        python: [
          { description: "Aucune f-string contenant les entrées utilisateur", type: "interdit", pattern: "f\\s*[\"'][^\"']*\\{(email|motdepasse|password)" },
          { description: "Aucune concaténation d'entrée utilisateur", type: "interdit", pattern: "\\+\\s*(email|motdepasse|password|request\\.(form|args|json))" },
          { description: "Paramètres passés séparément à execute()", type: "requis", pattern: "execute\\s*\\([^,)]+\\s*,\\s*\\(|%s" },
        ],
        java: [
          { description: "Aucune concaténation de paramètres HTTP dans le SQL", type: "interdit", pattern: "\"\\s*\\+\\s*(email|motdepasse|password|request\\.getParameter)" },
          { description: "Utilisation de PreparedStatement", type: "requis", pattern: "prepareStatement\\s*\\(" },
          { description: "Valeurs liées via setString/setInt", type: "requis", pattern: "setString\\s*\\(|setInt\\s*\\(" },
        ],
      },
    },
    memo:
      "# Mémo — Injection SQL\n\n## Reconnaissance\n- Test rapide : apostrophe `'` dans chaque champ → erreur SQL 500 ?\n- Booléens : `' OR '1'='1`, `' OR 1=1 --`\n- Union : `' UNION SELECT null, username, password FROM users --`\n- Time-based : `'; WAITFOR DELAY '0:0:5' --` (MSSQL) / `'; SELECT pg_sleep(5) --` (PG)\n\n## Impact\n- Contournement d'authentification, exfiltration totale de la base, RGPD, pivot réseau.\n\n## Défense (à appliquer partout)\n1. **Requêtes préparées** : `?` (Node/Java), `%s` (Python), `:nom` (PHP/PDO). Jamais de concaténation.\n2. **ORM sécurisé** : Prisma, SQLAlchemy, Hibernate paramétrisent par défaut.\n3. **Validation en liste blanche** : identifiants de tri/colonnes ⇒ liste fixe autorisée.\n4. **Principe du moindre privilège** : l'app se connecte avec un compte sans DROP/ALTER.\n5. **Journalisation + WAF** : détection des payloads, mais le WAF ne remplace jamais le correctif.\n\n## Réflexe Blue Team\n> Si une chaîne SQL contient une variable, une f-string ou un `+`, c'est un bug de sécurité.",
  },
  quiz: [
    {
      question: "Qu'est-ce qui rend une requête SQL injectable ?",
      options: [
        "L'utilisation d'une base de données PostgreSQL",
        "La concaténation directe de données utilisateur dans la requête",
        "Le fait de faire plusieurs requêtes dans le même contrôleur",
        "L'absence d'un fichier .env",
      ],
      correctIndex: 1,
      explanation:
        "Une requête devient injectable dès qu'une valeur externe (formulaire, URL, en-tête) est collée dans le texte SQL. Le problème est la construction de la chaîne, pas le SGBD utilisé.",
    },
    {
      question: "Que fait le payload « ' OR '1'='1 » dans une requête de connexion ?",
      options: [
        "Il chiffre le mot de passe avant l'envoi",
        "Il vide la table utilisateurs",
        "Il ferme la chaîne SQL et ajoute une condition toujours vraie, neutralisant le reste de la requête",
        "Il déclenche une erreur 500 qui masque la connexion",
      ],
      correctIndex: 2,
      explanation:
        "L'apostrophe ferme la chaîne SQL, « OR '1'='1' » est toujours vrai, donc la clause WHERE est satisfaite sans mot de passe valide : la première ligne de la table est renvoyée.",
    },
    {
      question: "Pourquoi les requêtes préparées neutralisent-elles l'injection ?",
      options: [
        "Elles échappent tous les caractères dangereux automatiquement avec addslashes",
        "Elles envoient la structure SQL et les valeurs dans des canaux séparés : les valeurs ne sont jamais interprétées comme du code",
        "Elles limitent la longueur des champs saisis",
        "Elles sont exécutées plus vite, laissant moins de temps à l'attaquant",
      ],
      correctIndex: 1,
      explanation:
        "La requête préparée est analysée par le SGBD avant l'arrivée des valeurs. Un apostrophe dans une valeur reste un caractère ordinaire : la séparation structure/données est totale.",
    },
    {
      question: "Un WAF (pare-feu applicatif) qui bloque « OR 1=1 » suffit-il à corriger la faille ?",
      options: [
        "Oui, si le WAF est en mode blocage",
        "Oui, à condition de bloquer aussi les guillemets",
        "Non : le WAF est une couche de détection, le correctif reste la requête préparée dans le code",
        "Non : les WAF ne fonctionnent pas sur les requêtes POST",
      ],
      correctIndex: 2,
      explanation:
        "Un WAF peut être contourné (encodages, syntaxes alternatives). C'est un rempart complémentaire, jamais un substitut au correctif applicatif.",
    },
    {
      question: "Quelle pratique complémentaire limite l'impact d'une éventuelle injection réussie ?",
      options: [
        "Utiliser un compte de base de données au moindre privilège, sans droits DROP/ALTER",
        "Masquer les messages d'erreur avec un générateur de pages aléatoires",
        "Renommer les tables avec des noms secrets",
        "Augmenter la longueur minimale du mot de passe",
      ],
      correctIndex: 0,
      explanation:
        "Le moindre privilège réduit la profondeur de l'attaque : même injectée, la requête ne peut pas détruire le schéma ni accéder à d'autres bases.",
    },
  ],
};
