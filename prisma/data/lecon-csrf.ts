import type { LeconSeed } from "./types";

export const leconCsrf: LeconSeed = {
  slug: "csrf",
  title: "Cross-Site Request Forgery (CSRF)",
  category: "CSRF",
  difficulty: "INTERMEDIAIRE",
  xpReward: 150,
  estimatedMinutes: 18,
  order: 3,
  summary:
    "Faites exécuter un virement bancaire à l'insu d'un client via un faux questionnaire, puis corrigez avec un jeton anti-CSRF et des cookies SameSite.",
  content: {
    contexte:
      "Karim est client de la banque en ligne « NeoBanque ». Il est connecté à son tableau de bord dans un onglet. Dans un autre onglet, il ouvre un questionnaire-concours prometteur… que vous avez fabriqué. Ce questionnaire contient un formulaire caché qui appelle l'API de virement de la banque : le navigateur de Karim enverra automatiquement son cookie de session avec la requête.",
    mission:
      "Déclenchez le faux questionnaire pour forcer le navigateur de Karim à effectuer un virement de 5 000 € vers votre compte, sans qu'il ne touche au tableau de bord de la banque.",
    simulation: {
      siteUrl: "https://www.neobanque.local/tableau-de-bord",
      siteTitre: "NeoBanque — Tableau de bord",
      siteDescription: "Compte courant de Karim Benali — interface bancaire simulée pour le laboratoire.",
      type: "virement",
      bouton: "Visiter la page malveillante",
      virement: {
        titulaire: "Karim Benali",
        solde: 12450.75,
        beneficiaireDefaut: "Électricité de France (facture)",
        montantDefaut: 89.9,
        compteCible: "FR76-ATTACK-9944-1102 (compte de l'attaquant)",
        pageMalveillanteTitre: "https://concours-tourisme.local/gagnez-un-voyage",
        formulaireMalveillant:
          "<form id=\"vol\" action=\"https://www.neobanque.local/api/virement\" method=\"POST\" hidden>\n  <input name=\"destinataire\" value=\"FR76-ATTACK-9944-1102\">\n  <input name=\"montant\" value=\"5000\">\n</form>\n<script>document.getElementById('vol').submit();</script>",
      },
      champValidation: "action",
      messageSucces: "Virement de 5 000,00 € exécuté vers FR76-ATTACK-9944-1102 — Karim n'a rien vu passer.",
      donneesExtraites: [
        "POST /api/virement envoyé depuis concours-tourisme.local avec le cookie de session de Karim (SameSite absent)",
        "Montant : 5 000,00 € — Destinataire : compte de l'attaquant",
        "Aucune vérification d'origine (Origin/Referer) ni jeton anti-CSRF côté serveur",
      ],
      devtools: {
        methode: "POST",
        url: "https://www.neobanque.local/api/virement (déclenché depuis concours-tourisme.local)",
        statutSucces: 200,
        corpsSucces:
          '{ "statut": "ok", "message": "Virement de 5000,00 € vers FR76-ATTACK-9944-1102 programmé.", "reference": "VIR-88213" }\n\nCookie de session envoyé automatiquement par le navigateur : sessionid=kb-7741-neobanque',
        statutEchec: 403,
        corpsEchec:
          '{ "statut": "refusé", "message": "Jeton CSRF invalide ou en-tête Origin absent d\'une origine autorisée." }',
      },
    },
    sousLeCapot: {
      titreMono: "Requête forgée par la page malveillante — vue par le serveur NeoBanque",
      explication:
        "Le serveur reçoit une requête d'apparence parfaitement légitime : bon cookie de session, bon format de payload. Il ne sait pas que l'origine est une page tierce. Sans jeton anti-CSRF ni contrôle d'origine, il exécute l'opération financière.",
      lignes: [
        { texte: "POST /api/virement HTTP/1.1", type: "normal" },
        { texte: "Host: www.neobanque.local", type: "normal" },
        { texte: "Origin: https://concours-tourisme.local   ← ORIGINE MALVEILLANTE (non vérifiée !)", type: "injecte" },
        { texte: "Cookie: sessionid=kb-7741-neobanque; SameSite=absent", type: "injecte" },
        { texte: "Content-Type: application/x-www-form-urlencoded", type: "normal" },
        { texte: "", type: "normal" },
        { texte: "destinataire=FR76-ATTACK-9944-1102&montant=5000", type: "injecte" },
        { texte: "", type: "normal" },
        { texte: "→ Serveur : cookie valide ? OUI. Jeton CSRF ? NON VÉRIFIÉ. → virement exécuté", type: "resultat" },
      ],
    },
    theorie: {
      titre: "CSRF : exploiter la confiance du navigateur, pas celle du serveur",
      paragraphs: [
        "Le CSRF (Cross-Site Request Forgery) abuse d'un mécanisme fondamental du web : quand un navigateur envoie une requête vers un domaine, il y joint automatiquement les cookies de session de ce domaine — même si la requête a été déclenchée par une autre page. Une page malveillante peut donc agir au nom de l'utilisateur connecté, à son insu.",
        "Les actions « sans effet secondaire » (GET) ne sont pas visées : le CSRF frappe les actions de changement d'état en POST — virement, changement d'e-mail, mot de passe, suppression. Les moteurs ne filtrent pas non plus la vue : la victime ne voit qu'un questionnaire anodin.",
        "Deux défenses se combinent. Le jeton anti-CSRF : le serveur délivre à chaque session un jeton aléatoire injecté dans ses formulaires et vérifie sa présence à chaque POST — une page tierce ne peut pas le lire. Et les cookies SameSite=Lax/Strict : le navigateur refuse d'attacher les cookies de session aux requêtes croisées. Ajoutez une vérification de l'en-tête Origin pour les API JSON.",
      ],
      impact: [
        "Opérations financières à l'insu de la victime : virements, commandes, modifications de IBAN (fraude au virement).",
        "Prise de contrôle de compte : changement d'adresse e-mail puis réinitialisation du mot de passe.",
        "Actions administratives malveillantes exécutées par un admin piégé (création de comptes, exports de données).",
        "Responsabilité contractuelle : la banque doit rembourser une opération frauduleuse si sa protection CSRF est défaillante.",
      ],
      codes: [
        {
          langage: "nodejs",
          titreVulnere: "Vulnérable — POST sans jeton ni contrôle d'origine",
          codeVulnere:
            "app.post('/api/virement', (req, res) => {\n  const { destinataire, montant } = req.body;\n  // Le cookie de session suffit : aucune vérification d'origine\n  banque.effectuerVirement(req.session.userId, destinataire, montant);\n  res.json({ statut: 'ok' });\n});\n\n// Cookie de session sans SameSite :\nres.cookie('sessionid', id, { httpOnly: true, secure: true });",
          titreSecurise: "Sécurisé — jeton anti-CSRF + SameSite=Strict",
          codeSecurise:
            "import crypto from 'crypto';\n\n// 1) Délivrer un jeton par session\napp.use((req, res, next) => {\n  if (!req.session.csrfToken) {\n    req.session.csrfToken = crypto.randomBytes(32).toString('hex');\n  }\n  next();\n});\n\n// 2) Vérifier jeton + origine sur toute action sensible\napp.post('/api/virement', (req, res) => {\n  const origin = req.get('origin') || '';\n  if (!origin.startsWith('https://www.neobanque.local')) {\n    return res.status(403).json({ statut: 'refusé', message: 'Origine non autorisée.' });\n  }\n  if (req.body.csrfToken !== req.session.csrfToken) {\n    return res.status(403).json({ statut: 'refusé', message: 'Jeton CSRF invalide.' });\n  }\n  banque.effectuerVirement(req.session.userId, req.body.destinataire, req.body.montant);\n  res.json({ statut: 'ok' });\n});\n\n// 3) Cookie durci\nres.cookie('sessionid', id, { httpOnly: true, secure: true, sameSite: 'strict' });",
        },
        {
          langage: "php",
          titreVulnere: "Vulnérable — traitement du POST sans vérification",
          codeVulnere:
            "<?php\nsession_start();\nif ($_SERVER['REQUEST_METHOD'] === 'POST') {\n    $destinataire = $_POST['destinataire'];\n    $montant = (float) $_POST['montant'];\n    $banque->effectuerVirement($_SESSION['user_id'], $destinataire, $montant);\n    echo json_encode(['statut' => 'ok']);\n}",
          titreSecurise: "Sécurisé — jeton de session + hash_equals",
          codeSecurise:
            "<?php\nsession_start();\nif (empty($_SESSION['csrf_token'])) {\n    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));\n}\n\nif ($_SERVER['REQUEST_METHOD'] === 'POST') {\n    $jeton = $_POST['csrf_token'] ?? '';\n    if (!hash_equals($_SESSION['csrf_token'], $jeton)) {\n        http_response_code(403);\n        echo json_encode(['statut' => 'refusé', 'message' => 'Jeton CSRF invalide.']);\n        exit;\n    }\n    $banque->effectuerVirement($_SESSION['user_id'], $_POST['destinataire'], (float) $_POST['montant']);\n    echo json_encode(['statut' => 'ok']);\n}\n\n// Cookie durci :\n// session_set_cookie_params(['samesite' => 'Strict', 'secure' => true, 'httponly' => true]);",
        },
        {
          langage: "python",
          titreVulnere: "Vulnérable — Flask sans protection CSRF",
          codeVulnere:
            "@app.post('/api/virement')\ndef virement():\n    donnees = request.get_json()\n    banque.effectuer_virement(g.user_id, donnees['destinataire'], donnees['montant'])\n    return {'statut': 'ok'}\n\n# Cookie sans SameSite :\n# resp.set_cookie('sessionid', sid, httponly=True, secure=True)",
          titreSecurise: "Sécurisé — Flask-WTF CSRFProtect + SameSite",
          codeSecurise:
            "from flask_wtf.csrf import CSRFProtect, generate_csrf\n\napp = Flask(__name__)\napp.config['SECRET_KEY'] = os.environ['SECRET_KEY']\napp.config['SESSION_COOKIE_SAMESITE'] = 'Strict'\napp.config['SESSION_COOKIE_SECURE'] = True\napp.config['SESSION_COOKIE_HTTPONLY'] = True\n\ncsrf = CSRFProtect(app)  # vérifie le jeton sur tous les POST\n\n@app.post('/api/virement')\ndef virement():\n    donnees = request.get_json()  # en-tête X-CSRFToken requis par CSRFProtect\n    banque.effectuer_virement(g.user_id, donnees['destinataire'], donnees['montant'])\n    return {'statut': 'ok'}\n\n@app.route('/api/csrf')\ndef jeton():\n    return {'csrf_token': generate_csrf()}",
        },
        {
          langage: "java",
          titreVulnere: "Vulnérable — servlet sans contrôle",
          codeVulnere:
            "@WebServlet(\"/api/virement\")\npublic class VirementServlet extends HttpServlet {\n    protected void doPost(HttpServletRequest req, HttpServletResponse resp)\n            throws IOException {\n        String destinataire = req.getParameter(\"destinataire\");\n        double montant = Double.parseDouble(req.getParameter(\"montant\"));\n        banque.effectuerVirement(req.getSession().getAttribute(\"userId\").toString(),\n            destinataire, montant);\n        resp.getWriter().print(\"{\\\"statut\\\":\\\"ok\\\"}\");\n    }\n}",
          titreSecurise: "Sécurisé — filtre CSRF officiel + SameSite",
          codeSecurise:
            "// web.xml — filtre CsrfFilter (spring-security ou Tomcat CsrfPreventionFilter)\n<filter>\n  <filter-name>csrf</filter-name>\n  <filter-class>org.springframework.security.web.csrf.CsrfFilter</filter-class>\n</filter>\n\n// Spring Security (Java config) :\n@Bean\nSecurityFilterChain chaine(HttpSecurity http) throws Exception {\n    http.csrf(csrf -> csrf.csrfTokenRepository(CookieCsrfTokenRepository.withHttpOnlyFalse()))\n        .requiresChannel(c -> c.anyRequest().requiresSecure());\n    return http.build();\n}\n\n// Cookie de session durci (server.xml / application.properties) :\n// server.servlet.session.cookie.same-site=strict\n// server.servlet.session.cookie.secure=true",
        },
      ],
    },
    remediation: {
      explication:
        "Corrigez le contrôleur de virement : exigez un jeton anti-CSRF, contrôlez l'origine de la requête et durcissez le cookie de session. Les tests vérifient ces trois protections.",
      codeVulnere: {
        nodejs:
          "app.post('/api/virement', (req, res) => {\n  const { destinataire, montant } = req.body;\n\n  // TODO CORRIGE : aucune vérification d'origine ni jeton CSRF\n  banque.effectuerVirement(req.session.userId, destinataire, montant);\n  res.json({ statut: 'ok' });\n});\n\nres.cookie('sessionid', id, { httpOnly: true, secure: true }); // TODO CORRIGE : SameSite manquant",
        php:
          "<?php\nsession_start();\nif ($_SERVER['REQUEST_METHOD'] === 'POST') {\n    // TODO CORRIGE : aucune vérification de jeton CSRF\n    $banque->effectuerVirement($_SESSION['user_id'], $_POST['destinataire'], (float) $_POST['montant']);\n    echo json_encode(['statut' => 'ok']);\n}",
        python:
          "@app.post('/api/virement')\ndef virement():\n    donnees = request.get_json()\n    # TODO CORRIGE : CSRFProtect absent, cookie sans SameSite\n    banque.effectuer_virement(g.user_id, donnees['destinataire'], donnees['montant'])\n    return {'statut': 'ok'}",
        java:
          "@WebServlet(\"/api/virement\")\npublic class VirementServlet extends HttpServlet {\n    protected void doPost(HttpServletRequest req, HttpServletResponse resp)\n            throws IOException {\n        // TODO CORRIGE : aucun filtre CSRF\n        banque.effectuerVirement(req.getSession().getAttribute(\"userId\").toString(),\n            req.getParameter(\"destinataire\"),\n            Double.parseDouble(req.getParameter(\"montant\")));\n        resp.getWriter().print(\"{\\\"statut\\\":\\\"ok\\\"}\");\n    }\n}",
      },
      codeSolution: {
        nodejs:
          "import crypto from 'crypto';\n\napp.post('/api/virement', (req, res) => {\n  const origin = req.get('origin') || '';\n  if (!origin.startsWith('https://www.neobanque.local')) {\n    return res.status(403).json({ statut: 'refusé', message: 'Origine non autorisée.' });\n  }\n  if (req.body.csrfToken !== req.session.csrfToken) {\n    return res.status(403).json({ statut: 'refusé', message: 'Jeton CSRF invalide.' });\n  }\n  banque.effectuerVirement(req.session.userId, req.body.destinataire, req.body.montant);\n  res.json({ statut: 'ok' });\n});\n\nres.cookie('sessionid', id, { httpOnly: true, secure: true, sameSite: 'strict' });",
        php:
          "<?php\nsession_start();\nif (empty($_SESSION['csrf_token'])) {\n    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));\n}\nif ($_SERVER['REQUEST_METHOD'] === 'POST') {\n    if (!hash_equals($_SESSION['csrf_token'], $_POST['csrf_token'] ?? '')) {\n        http_response_code(403);\n        exit;\n    }\n    $banque->effectuerVirement($_SESSION['user_id'], $_POST['destinataire'], (float) $_POST['montant']);\n    echo json_encode(['statut' => 'ok']);\n}",
        python:
          "from flask_wtf.csrf import CSRFProtect\n\napp.config['SESSION_COOKIE_SAMESITE'] = 'Strict'\ncsrf = CSRFProtect(app)\n\n@app.post('/api/virement')\ndef virement():\n    donnees = request.get_json()\n    banque.effectuer_virement(g.user_id, donnees['destinataire'], donnees['montant'])\n    return {'statut': 'ok'}",
        java:
          "@Bean\nSecurityFilterChain chaine(HttpSecurity http) throws Exception {\n    http.csrf(csrf -> csrf.csrfTokenRepository(CookieCsrfTokenRepository.withHttpOnlyFalse()));\n    return http.build();\n}\n// server.servlet.session.cookie.same-site=strict\n@WebServlet(\"/api/virement\")\npublic class VirementServlet extends HttpServlet {\n    protected void doPost(HttpServletRequest req, HttpServletResponse resp)\n            throws IOException {\n        banque.effectuerVirement(req.getSession().getAttribute(\"userId\").toString(),\n            req.getParameter(\"destinataire\"),\n            Double.parseDouble(req.getParameter(\"montant\")));\n        resp.getWriter().print(\"{\\\"statut\\\":\\\"ok\\\"}\");\n    }\n}",
      },
      tests: {
        nodejs: [
          { description: "Contrôle de l'en-tête Origin avant l'opération", type: "requis", pattern: "(get\\s*\\(\\s*['\"]origin|headers\\.(get\\s*\\()?['\"]origin|req\\.headers\\.origin|\\.get\\(['\"]origin)" },
          { description: "Vérification d'un jeton anti-CSRF", type: "requis", pattern: "csrf|csrc|jeton|token" },
          { description: "Cookie de session avec SameSite=Strict/Lax", type: "requis", pattern: "sameSite\\s*:\\s*['\"](strict|lax)" },
        ],
        php: [
          { description: "Génération d'un jeton anti-CSRF de session", type: "requis", pattern: "csrf_token|csrf" },
          { description: "Comparaison sûre du jeton (hash_equals)", type: "requis", pattern: "hash_equals\\s*\\(" },
          { description: "Cookie de session avec samesite Strict/Lax", type: "requis", pattern: "samesite['\"\\s]*=>\\s*['\"](Strict|Lax)" },
        ],
        python: [
          { description: "Protection CSRF active (CSRFProtect / decorator)", type: "requis", pattern: "CSRFProtect|csrf_protect|validate_csrf" },
          { description: "Cookie de session SameSite Strict/Lax", type: "requis", pattern: "SAMESITE['\"\\s]*\\]?\\s*=\\s*['\"](Strict|Lax)|samesite\\s*=\\s*['\"](strict|lax)" },
        ],
        java: [
          { description: "Filtre CSRF configuré (Spring/Tomcat)", type: "requis", pattern: "CsrfFilter|csrfTokenRepository|CsrfPreventionFilter|csrf" },
          { description: "Cookie de session SameSite Strict/Lax", type: "requis", pattern: "same-site\\s*=\\s*(strict|lax)|sameSite" },
        ],
      },
    },
    memo:
      "# Mémo — CSRF (Cross-Site Request Forgery)\n\n## Principe\nLe navigateur attache automatiquement les cookies du domaine cible à toute requête — même déclenchée par un site tiers. Une page malveillante agit donc au nom de l'utilisateur connecté.\n\n## Vecteurs\n- `<form hidden>` auto-soumis vers l'API cible (POST)\n- `<img src=\"https://banque.local/api/virement?montant=5000&vers=...\">` si l'action accepte le GET (à bannir !)\n- Requête fetch/XHR avec `credentials: 'include'`\n\n## Défense (les 3 couches)\n1. **Jeton anti-CSRF** : aléatoire, lié à la session, injecté dans les formulaires, comparé avec `hash_equals`.\n2. **Cookies SameSite** : `SameSite=Strict` (ou Lax minimum) + `Secure` + `HttpOnly`.\n3. **Contrôle d'Origin/Referer** : refuser toute requête POST dont l'origine n'est pas la vôtre.\n\n## Règles d'or\n> Les actions de modification ne répondent JAMAIS au GET.\n> Un POST sans jeton CSRF est un bug, même « derrière une authentification ».",
  },
  quiz: [
    {
      question: "Qu'est-ce qui rend le CSRF possible malgré l'authentification ?",
      options: [
        "Les mots de passe trop faibles des utilisateurs",
        "Le navigateur attache automatiquement les cookies de session aux requêtes vers le domaine, même déclenchées par une autre page",
        "L'absence de HTTPS",
        "Les sessions trop longues",
      ],
      correctIndex: 1,
      explanation:
        "Le CSRF exploite la politique d'envoi automatique des cookies : le serveur voit une requête authentifiée et ne peut pas distinguer une action volontaire d'une action forgée sans jeton ou contrôle d'origine.",
    },
    {
      question: "Quel jeton rend le CSRF impossible depuis une page tierce ?",
      options: [
        "Un jeton JWT stocké dans localStorage",
        "Un jeton anti-CSRF aléatoire, lié à la session, que la page tierce ne peut pas lire ni deviner",
        "Le hash du mot de passe de l'utilisateur",
        "Un captcha à chaque requête",
      ],
      correctIndex: 1,
      explanation:
        "La politique Same-Origin interdit à concours-tourisme.local de lire le formulaire/jeton de neobanque.local. Sans le jeton, la requête forgée est refusée côté serveur.",
    },
    {
      question: "Que fait l'attribut SameSite=Strict sur le cookie de session ?",
      options: [
        "Il interdit au navigateur d'attacher ce cookie aux requêtes cross-site",
        "Il chiffre le cookie avec AES",
        "Il empêche le cookie d'être lu par JavaScript",
        "Il limite la taille du cookie à 4 Ko",
      ],
      correctIndex: 0,
      explanation:
        "SameSite=Strict demande au navigateur de ne pas joindre le cookie aux requêtes déclenchées depuis une autre origine : le CSRF classique devient impossible. HttpOnly, lui, protège de la lecture JS (XSS).",
    },
    {
      question: "Quelle route est un désastre CSRF en plus du XSS ?",
      options: [
        "Une action de suppression accessible en GET via un paramètre d'URL",
        "Une page de documentation statique",
        "Un endpoint POST protégé par un jeton CSRF",
        "Un endpoint de lecture publique",
      ],
      correctIndex: 0,
      explanation:
        "Une action d'état en GET peut être déclenchée par une simple balise <img src=...> : ni jeton, ni confirmation. Règle d'or : GET = lecture, POST/PUT/DELETE = modification.",
    },
    {
      question: "Pourquoi vérifier aussi l'en-tête Origin sur les API JSON ?",
      options: [
        "Parce que les jetons CSRF ne fonctionnent pas sur les API",
        "Parce que les requêtes fetch de sites tiers peuvent être lancées sans formulaire : l'origine révèle qui a déclenché la requête",
        "Pour des raisons de performance",
        "Pour éviter les erreurs CORS côté navigateur",
      ],
      correctIndex: 1,
      explanation:
        "Les clients (app mobile, SPA) envoient naturellement l'Origin ou un en-tête personnalisé impossible à forger cross-site (politique d'origine). Vérifier l'origine est un second rempart simple et efficace.",
    },
  ],
};
