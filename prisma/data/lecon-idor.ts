import type { LeconSeed } from "./types";

export const leconIdor: LeconSeed = {
  slug: "idor",
  title: "Faille IDOR — Référence directe d'objet non sécurisée",
  category: "Autorisations",
  difficulty: "INTERMEDIAIRE",
  xpReward: 150,
  estimatedMinutes: 15,
  order: 4,
  summary:
    "Changez un simple numéro dans l'URL du portail de factures pour lire les documents d'un autre client, puis ajoutez le contrôle d'autorisation manquant côté serveur.",
  content: {
    contexte:
      "Le portail de factures de « LogiCloud » affiche vos documents via une URL du type /facture?invoice_id=1042. La facture 1042 est la vôtre. Le serveur, lui, ne vérifie jamais à QUI appartient l'identifiant demandé : il suffit de modifier le nombre pour explorer les factures de tous les clients.",
    mission:
      "Modifiez l'identifiant dans la barre d'URL du faux navigateur pour ouvrir la facture d'un autre client et lire ses informations confidentielles.",
    simulation: {
      siteUrl: "https://portail.logicloud.local/factures?invoice_id=1042",
      siteTitre: "LogiCloud — Mes factures",
      siteDescription:
        "Espace client de Marie Dupont. Le paramètre invoice_id de l'URL est modifiable par n'importe qui — c'est toute la faille.",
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
      messageSucces: "Facture 1041 chargée — vous lisez les données d'un autre client !",
      donneesExtraites: [
        "Facture 1041 — Société Verlaine & Fils : montant 12 480,00 €",
        "IBAN du client exposé : FR76-30004-000123-4567",
        "Information commerciale confidentielle : remise 15 % en cours de négociation",
      ],
      devtools: {
        methode: "GET",
        url: "https://portail.logicloud.local/api/factures/1041",
        statutSucces: 200,
        corpsSucces:
          '{ "id": 1041, "client": "Société Verlaine & Fils", "email": "comptabilite@verlaine-fils.pro", "montant": "12480.00", "lignes": [...], "iban": "FR76-30004-000123-4567" }\n\nAucune vérification : le serveur ne compare jamais facture.clientId avec session.userId',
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
        { texte: "// src/routes/factures.js", type: "commentaire" },
        { texte: "app.get('/api/factures/:id', authentificationRequise, async (req, res) => {", type: "normal" },
        { texte: "  // Session vérifiée : Marie Dupont est bien connectée", type: "commentaire" },
        { texte: "  const facture = await db.facture.findUnique({ where: { id: req.params.id } });", type: "normal" },
        { texte: "  // MANQUE : if (facture.clientId !== req.session.clientId) → 403", type: "injecte" },
        { texte: "", type: "normal" },
        { texte: "  res.json(facture);  // → facture 1041 renvoyée à Marie !", type: "injecte" },
        { texte: "", type: "normal" },
        { texte: "Réponse : 200 OK — données confidentielles d'un autre client", type: "resultat" },
      ],
    },
    theorie: {
      titre: "IDOR : quand l'authentification remplace l'autorisation",
      paragraphs: [
        "L'IDOR (Insecure Direct Object Reference) est la faille de la logique métier : l'application authentifie l'utilisateur puis lui renvoie n'importe quel objet désigné par un identifiant public — numéro dans l'URL, ID dans le corps de la requête, référence de fichier. L'erreur n'est ni technique ni cryptographique : c'est un test manquant.",
        "Elle est redoutable parce qu'elle est invisible : aucun message d'erreur, aucune alerte. Un attaquant itère simplement les identifiants (1041, 1040, 1039…) et aspire la base entière, client par client. Les tests automatisés ne la détectent pas toujours : seul un test métier par rôle peut la révéler.",
        "La correction est systématique : après l'authentification, chaque accès à une ressource doit vérifier l'appartenance (l'ID du propriétaire dans la session comparé à celui de l'objet) ou passer par des requêtes scopées (WHERE client_id = session.clientId). Les UUID aléatoires réduisent la découvrabilité mais ne remplacent jamais le contrôle.",
      ],
      impact: [
        "Violation massive de confidentialité : factures, dossiers médicaux, documents RH de tous les clients itérables un par un.",
        "RGPD : violation notifiable à la CNIL sous 72 h, amende potentielle, obligation d'information des personnes.",
        "Fraude : exposition d'IBAN, de contrats et de négociations commerciales exploitable par des concurrents ou des fraudeurs.",
        "Escalade : le même schéma sur /api/utilisateurs/:id peut permettre la modification de comptes (rôles, e-mails).",
      ],
      codes: [
        {
          langage: "nodejs",
          titreVulnere: "Vulnérable — l'ID de l'URL fait foi",
          codeVulnere:
            "app.get('/api/factures/:id', authentificationRequise, async (req, res) => {\n  const facture = await db.facture.findUnique({\n    where: { id: Number(req.params.id) },\n  });\n  if (!facture) return res.status(404).json({ erreur: 'Introuvable' });\n\n  // Aucun contrôle : la facture de n'importe quel client est renvoyée\n  res.json(facture);\n});",
          titreSecurise: "Sécurisé — contrôle d'appartenance",
          codeSecurise:
            "app.get('/api/factures/:id', authentificationRequise, async (req, res) => {\n  const facture = await db.facture.findUnique({\n    where: { id: Number(req.params.id) },\n  });\n  if (!facture) return res.status(404).json({ erreur: 'Introuvable' });\n\n  // Autorisation : la facture doit appartenir au client de la session\n  if (facture.clientId !== req.session.clientId && req.session.role !== 'ADMIN') {\n    return res.status(403).json({ erreur: 'Accès refusé' });\n  }\n  res.json(facture);\n});",
        },
        {
          langage: "php",
          titreVulnere: "Vulnérable — SELECT sans filtre de propriétaire",
          codeVulnere:
            "<?php\nsession_start();\n$id = (int) ($_GET['invoice_id'] ?? 0);\n\n$stmt = $pdo->prepare('SELECT * FROM factures WHERE id = :id');\n$stmt->execute(['id' => $id]);\n$facture = $stmt->fetch();\n\nheader('Content-Type: application/json');\necho json_encode($facture ?: ['erreur' => 'Introuvable']);",
          titreSecurise: "Sécurisé — requête scopée sur le client de session",
          codeSecurise:
            "<?php\nsession_start();\n$id = (int) ($_GET['invoice_id'] ?? 0);\n\n// Le filtre client_id rend l'ID d'autrui introuvable pour la session\n$stmt = $pdo->prepare('SELECT * FROM factures WHERE id = :id AND client_id = :client');\n$stmt->execute(['id' => $id, 'client' => $_SESSION['client_id']]);\n$facture = $stmt->fetch();\n\nheader('Content-Type: application/json');\nif (!$facture) {\n    http_response_code(403);\n    echo json_encode(['erreur' => 'Accès refusé']);\n    exit;\n}\necho json_encode($facture);",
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
            "@GetMapping(\"/api/factures/{id}\")\npublic ResponseEntity<?> voirFacture(@PathVariable Long id, Authentication auth) {\n    String clientId = utilisateurService.clientIdDe(auth.getName());\n\n    Optional<Facture> facture = repoFacture.findByIdAndClientId(id, clientId);\n    return facture\n        .<ResponseEntity<?>>map(f -> ResponseEntity.ok(f))\n        .orElse(ResponseEntity.status(403).body(Map.of(\"erreur\", \"Accès refusé\")));\n}",
        },
      ],
    },
    remediation: {
      explication:
        "Ajoutez le contrôle d'autorisation manquant : la facture demandée doit appartenir au client de la session, sinon renvoyer 403. Les tests vérifient la comparaison d'appartenance ou le filtre de requête scopée.",
      codeVulnere: {
        nodejs:
          "app.get('/api/factures/:id', authentificationRequise, async (req, res) => {\n  // TODO CORRIGE : aucun contrôle d'appartenance (IDOR)\n  const facture = await db.facture.findUnique({\n    where: { id: Number(req.params.id) },\n  });\n  if (!facture) return res.status(404).json({ erreur: 'Introuvable' });\n  res.json(facture);\n});",
        php:
          "<?php\nsession_start();\n$id = (int) ($_GET['invoice_id'] ?? 0);\n\n// TODO CORRIGE : aucun contrôle d'appartenance (IDOR)\n$stmt = $pdo->prepare('SELECT * FROM factures WHERE id = :id');\n$stmt->execute(['id' => $id]);\n$facture = $stmt->fetch();\n\nheader('Content-Type: application/json');\necho json_encode($facture ?: ['erreur' => 'Introuvable']);",
        python:
          "@app.get('/api/factures/<int:facture_id>')\n@login_required\ndef voir_facture(facture_id):\n    # TODO CORRIGE : aucun contrôle d'appartenance (IDOR)\n    facture = Facture.query.get_or_404(facture_id)\n    return jsonify(facture.to_dict())",
        java:
          "@GetMapping(\"/api/factures/{id}\")\npublic ResponseEntity<?> voirFacture(@PathVariable Long id, Authentication auth) {\n    // TODO CORRIGE : aucun contrôle d'appartenance (IDOR)\n    Optional<Facture> facture = repoFacture.findById(id);\n    return facture\n        .<ResponseEntity<?>>map(f -> ResponseEntity.ok(f))\n        .orElse(ResponseEntity.notFound().build());\n}",
      },
      codeSolution: {
        nodejs:
          "app.get('/api/factures/:id', authentificationRequise, async (req, res) => {\n  const facture = await db.facture.findUnique({\n    where: { id: Number(req.params.id) },\n  });\n  if (!facture) return res.status(404).json({ erreur: 'Introuvable' });\n  if (facture.clientId !== req.session.clientId) {\n    return res.status(403).json({ erreur: 'Accès refusé' });\n  }\n  res.json(facture);\n});",
        php:
          "<?php\nsession_start();\n$id = (int) ($_GET['invoice_id'] ?? 0);\n$stmt = $pdo->prepare('SELECT * FROM factures WHERE id = :id AND client_id = :client');\n$stmt->execute(['id' => $id, 'client' => $_SESSION['client_id']]);\n$facture = $stmt->fetch();\n\nheader('Content-Type: application/json');\nif (!$facture) {\n    http_response_code(403);\n    echo json_encode(['erreur' => 'Accès refusé']);\n    exit;\n}\necho json_encode($facture);",
        python:
          "@app.get('/api/factures/<int:facture_id>')\n@login_required\ndef voir_facture(facture_id):\n    facture = Facture.query.filter_by(\n        id=facture_id, client_id=current_user.client_id\n    ).first()\n    if facture is None:\n        return jsonify({'erreur': 'Accès refusé'}), 403\n    return jsonify(facture.to_dict())",
        java:
          "@GetMapping(\"/api/factures/{id}\")\npublic ResponseEntity<?> voirFacture(@PathVariable Long id, Authentication auth) {\n    String clientId = utilisateurService.clientIdDe(auth.getName());\n    Optional<Facture> facture = repoFacture.findByIdAndClientId(id, clientId);\n    return facture\n        .<ResponseEntity<?>>map(f -> ResponseEntity.ok(f))\n        .orElse(ResponseEntity.status(403).body(Map.of(\"erreur\", \"Accès refusé\")));\n}",
      },
      tests: {
        nodejs: [
          { description: "Comparaison du propriétaire avec la session avant la réponse", type: "requis", pattern: "(clientId\\s*!==\\s*req\\.(session|user)|userId\\s*!==|session\\.clientId)" },
          { description: "Réponse 403 ou erreur d'accès en cas de propriétaire différent", type: "requis", pattern: "403|Acc[èe]s refus[ée]" },
        ],
        php: [
          { description: "Filtre client_id dans la requête ou vérification après lecture", type: "requis", pattern: "client_id|clientId" },
          { description: "Réponse 403 quand la facture n'appartient pas au client", type: "requis", pattern: "403|Acc[èe]s refus[ée]" },
        ],
        python: [
          { description: "Requête filtrée par le client courant (filter_by / get_object_or_404 avec client_id)", type: "requis", pattern: "client_id|current_user|request\\.user" },
          { description: "Réponse 403 quand l'objet n'appartient pas au client", type: "requis", pattern: "403|Acc[èe]s refus[ée]" },
        ],
        java: [
          { description: "Requête contrainte par le propriétaire (findByIdAndClientId) ou vérification", type: "requis", pattern: "AndClientId|clientId|getOwner|equals\\s*\\(" },
          { description: "Réponse 403 en cas d'accès non autorisé", type: "requis", pattern: "403|FORBIDDEN|Acc[èe]s refus[ée]" },
        ],
      },
    },
    memo:
      "# Mémo — IDOR (Insecure Direct Object Reference)\n\n## Reconnaissance\n- Repérer les identifiants d'objets dans les URL et les payloads : /facture?invoice_id=1042, {\"user_id\": 7}\n- Itérer : 1041, 1040, 1039… et observer les réponses 200 ≠ mes données\n- Tester aussi les actions : POST /api/factures/1042/transfert\n\n## Cause racine\n> Authentification ≠ Autorisation. Savoir QUI est connecté ne dit pas ce qu'il a le droit de LIRE/MODIFIER.\n\n## Défense\n1. **Contrôle d'appartenance systématique** après authentification, sur CHAQUE accès objet (lecture, écriture, suppression).\n2. **Requêtes scopées** : WHERE client_id = session.client_id — l'ID d'autrui devient introuvable.\n3. **Résolution par la session** : jamais de client_id/owner_id accepté depuis la requête client.\n4. **UUID v4** pour réduire la découvrabilité (complément, pas un correctif).\n5. **Tests métier par rôle** : « un client A peut-il lire la ressource de B ? » automatisé en CI.\n\n## Réflexe Blue Team\n> Tout endpoint /api/ressource/:id sans comparaison avec la session est présumé vulnérable.",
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
        "IDOR : Insecure Direct Object Reference. L'application expose un identifiant (URL, payload) et renvoie l'objet sans vérifier l'autorisation d'accès du demandeur.",
    },
    {
      question: "Pourquoi l'IDOR est-elle difficile à détecter automatiquement ?",
      options: [
        "Parce qu'elle ne produit aucune erreur : les réponses sont des 200 légitimes avec des données d'autrui",
        "Parce qu'elle exige HTTPS",
        "Parce que les pare-feux bloquent les scanners",
        "Parce qu'elle n'existe que sur les API mobiles",
      ],
      correctIndex: 0,
      explanation:
        "Techniquement, tout fonctionne : authentification OK, requête SQL OK, réponse 200. C'est la LOGIQUE métier qui est fausse — seuls des tests par rôle le révèlent.",
    },
    {
      question: "Quelle correction est la plus robuste contre l'IDOR ?",
      options: [
        "Remplacer les ID numériques par des UUID et garder le code tel quel",
        "Filtrer chaque requête par le propriétaire issu de la session et renvoyer 403 sinon",
        "Cacher les identifiants dans des champs masqués du formulaire",
        "Ralentir les réponses pour décourager l'énumération",
      ],
      correctIndex: 1,
      explanation:
        "Le contrôle d'appartenance serveur est la seule défense fiable. L'UUID réduit la découvrabilité mais reste une référence directe : sans autorisation, il reste fuite dès qu'il est connu.",
    },
    {
      question: "Quelle donnée de session doit servir de référence pour l'autorisation ?",
      options: [
        "Le client_id envoyé par le front dans le corps de la requête",
        "Le client_id stocké côté serveur dans la session vérifiée (cookie/JWT signé)",
        "L'en-tête User-Agent",
        "L'adresse IP du client",
      ],
      correctIndex: 1,
      explanation:
        "Toute donnée venant du client est falsifiable. L'autorisation s'appuie exclusivement sur des données serveur : la session vérifiée ou un JWT signé validé.",
    },
    {
      question: "L'IDOR touche uniquement la lecture ?",
      options: [
        "Oui, seuls les documents peuvent être lus à tort",
        "Non : elle s'applique aussi aux modifications et suppressions d'objets d'autres utilisateurs",
        "Oui, c'est une faille de confidentialité pure",
        "Non, mais seulement sur les bases NoSQL",
      ],
      correctIndex: 1,
      explanation:
        "Le même schéma frappe PUT/DELETE : modifier le profil d'un autre utilisateur, supprimer ses documents… Chaque accès objet (R/W/D) exige son contrôle d'autorisation.",
    },
  ],
};
