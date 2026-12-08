// Simulateur de crise SOC — 3 scénarios jouables. Chaque scénario définit
// son générateur de logs HTTP (flux réaliste mêlant trafic légitime et
// requêtes d'attaque), les contre-mesures qui l'arrêtent et la fenêtre de
// compromission (90 s : la jauge monte de 0 % à 100 %).

export interface LogHttp {
  id: number;
  horodatage: string;
  ip: string;
  methode: "GET" | "POST";
  route: string;
  code: 200 | 401 | 403 | 429 | 500;
  userAgent: string;
  /** true si la requête participe à l'attaque */
  attaque: boolean;
}

export type RegleDefense =
  | { type: "BANNIR_IP"; ip: string }
  | { type: "RATE_LIMIT"; route: string; seuil: number }
  | { type: "WAF"; regle: string };

export interface ScenarioSoc {
  id: string;
  titre: string;
  description: string;
  routeAttaquee: string;
  /** IPl des machines d'attaque (visibles dans les logs). */
  ipsAttaquantes: string[];
  /** Contre-mesure(s) qui stoppent réellement la crise (une suffit). */
  solutions: RegleDefense[];
  /** Explication pédagogique affichée après la victoire. */
  lecon: string;
  /** Générateur de log pour un tick (mix attaque / trafic légitime). */
  genererLog: (tick: number) => Omit<LogHttp, "id" | "horodatage">;
}

const UAGENTS_LEGITIMES = [
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/126.0",
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) Safari/17.4",
  "Mozilla/5.0 (X11; Linux x86_64) Firefox/128.0",
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5) Mobile Safari",
];

function ipLegitime(tick: number): string {
  const pool = ["52.14.22.9", "93.28.101.44", "178.62.201.7", "104.28.215.3", "82.65.10.120", "212.47.234.11"];
  return pool[tick % pool.length];
}

function horodate(): string {
  return new Date().toLocaleTimeString("fr-FR", { hour12: false }) + "." + String(Date.now() % 1000).padStart(3, "0");
}

// ---------------------------------------------------------------------------
// Crise #1 — Brute force / credential stuffing sur /api/auth/login
// ---------------------------------------------------------------------------

const SCENARIO_BRUTEFORCE: ScenarioSoc = {
  id: "bruteforce-login",
  titre: "Crise #1 — Credential stuffing sur /api/auth/login",
  description:
    "Un botnet teste des milliers de couples e-mail/mot-de-passe fuités sur votre endpoint d'authentification. Les erreurs 401 explosent depuis 3 IP suspectes.",
  routeAttaquee: "/api/auth/login",
  ipsAttaquantes: ["45.155.205.80", "185.220.101.34", "91.240.118.172"],
  solutions: [
    { type: "BANNIR_IP", ip: "45.155.205.80" },
    { type: "BANNIR_IP", ip: "185.220.101.34" },
    { type: "BANNIR_IP", ip: "91.240.118.172" },
    { type: "RATE_LIMIT", route: "/api/auth/login", seuil: 10 },
  ],
  lecon:
    "Le credential stuffing se reconnaît à un taux d'erreur 401 anormal depuis quelques IP sources et des User-Agents répétitifs. Défenses : rate-limiting serré sur /api/auth/login (5-10 req/min), bannissement des IP offensives et détection des échecs répétés par compte (délai exponentiel + captcha).",
  genererLog: (tick) => {
    // 4 tentatives d'attaque sur 6 (401 massifs), le reste du trafic respire.
    const attaque = tick % 3 !== 2;
    if (attaque) {
      const ip = SCENARIO_BRUTEFORCE.ipsAttaquantes[tick % SCENARIO_BRUTEFORCE.ipsAttaquantes.length];
      return {
        ip,
        methode: "POST",
        route: "/api/auth/login",
        code: 401,
        userAgent: "python-requests/2.31.0",
        attaque: true,
      };
    }
    return {
      ip: ipLegitime(tick),
      methode: tick % 5 === 0 ? "POST" : "GET",
      route: tick % 5 === 0 ? "/api/progression" : "/dashboard/labs",
      code: 200,
      userAgent: UAGENTS_LEGITIMES[tick % UAGENTS_LEGITIMES.length],
      attaque: false,
    };
  },
};

// ---------------------------------------------------------------------------
// Crise #2 — Exfiltration par injection SQL sur /api/catalog/search
// ---------------------------------------------------------------------------

const SCENARIO_SQLI: ScenarioSoc = {
  id: "sqli-exfiltration",
  titre: "Crise #2 — Exfiltration SQLi sur /api/catalog/search",
  description:
    "Une sonde automatique tente d'exfiltrer la base clients via des payloads UNION SELECT dans le paramètre q du catalogue. Les réponses 500 puis 200 anormalement grossières trahissent l'extraction.",
  routeAttaquee: "/api/catalog/search",
  ipsAttaquantes: ["203.0.113.66", "198.51.100.23"],
  solutions: [
    { type: "BANNIR_IP", ip: "203.0.113.66" },
    { type: "BANNIR_IP", ip: "198.51.100.23" },
    { type: "WAF", regle: "Bloquer patterns SQLi UNION/OR" },
    { type: "RATE_LIMIT", route: "/api/catalog/search", seuil: 20 },
  ],
  lecon:
    "Les payloads `' UNION SELECT`, `OR 1=1` et `--` dans les logs WAF doivent être bloqués à la passerelle ; mais la vraie correction durable est côté code : requêtes préparées. En incident, la règle WAF SQLi + bannissement des IP sources coupe l'exfiltration immédiatement.",
  genererLog: (tick) => {
    const attaque = tick % 2 === 0;
    if (attaque) {
      const ip = SCENARIO_SQLI.ipsAttaquantes[tick % SCENARIO_SQLI.ipsAttaquantes.length];
      const payloads = [
        "/api/catalog/search?q=' UNION SELECT email, password FROM users--",
        "/api/catalog/search?q=' OR '1'='1",
        "/api/catalog/search?q=admin'--",
        "/api/catalog/search?q=1 UNION SELECT version(), database()--",
      ];
      return {
        ip,
        methode: "GET",
        route: payloads[tick % payloads.length],
        code: tick % 4 === 1 ? 500 : 200,
        userAgent: "sqlmap/1.8",
        attaque: true,
      };
    }
    return {
      ip: ipLegitime(tick),
      methode: "GET",
      route: "/api/catalog/search?q=" + ["ecran", "clavier", "routeur", "vpn"][tick % 4],
      code: 200,
      userAgent: UAGENTS_LEGITIMES[tick % UAGENTS_LEGITIMES.length],
      attaque: false,
    };
  },
};

// ---------------------------------------------------------------------------
// Crise #3 — DDoS applicatif & scraping massif sur /api/v1/prices
// ---------------------------------------------------------------------------

const SCENARIO_DDOS: ScenarioSoc = {
  id: "ddos-scraping",
  titre: "Crise #3 — DDoS applicatif & scraping sur /api/v1/prices",
  description:
    "Des dizaines d'IP différentes martèlent /api/v1/prices (route SANS rate limiting) pour scraper vos tarifs en temps réel. Le backend sature : latence explosive, réponses 500.",
  routeAttaquee: "/api/v1/prices",
  ipsAttaquantes: ["103.4.217.10", "14.192.34.88", "43.243.12.7", "27.122.14.250", "116.31.255.9", "77.91.78.50"],
  solutions: [
    { type: "RATE_LIMIT", route: "/api/v1/prices", seuil: 60 },
    { type: "RATE_LIMIT", route: "/api/v1/prices", seuil: 30 },
    { type: "WAF", regle: "Bloquer User-Agent automatisé" },
  ],
  lecon:
    "Une route publique sans rate limiting est une invitation au scraping et au DDoS applicatif. Quand les IP sources sont nombreuses (botnet), bannir à l'unité est inefficace : la bonne contre-mesure est le rate-limiting par IP (30-60 req/min) complété d'un blocage des User-Agents automatisés (curl, python-requests, scrapy).",
  genererLog: (tick) => {
    const attaque = tick % 4 !== 3;
    if (attaque) {
      const ip = SCENARIO_DDOS.ipsAttaquantes[tick % SCENARIO_DDOS.ipsAttaquantes.length];
      return {
        ip,
        methode: "GET",
        route: "/api/v1/prices",
        code: tick % 3 === 1 ? 500 : 200,
        userAgent: tick % 2 === 0 ? "curl/8.4.0" : "Scrapy/2.11 (+https://scrapy.org)",
        attaque: true,
      };
    }
    return {
      ip: ipLegitime(tick),
      methode: "GET",
      route: "/api/v1/prices",
      code: 200,
      userAgent: UAGENTS_LEGITIMES[tick % UAGENTS_LEGITIMES.length],
      attaque: false,
    };
  },
};

export const SCENARIOS_SOC: ScenarioSoc[] = [SCENARIO_BRUTEFORCE, SCENARIO_SQLI, SCENARIO_DDOS];

export const REGLES_WAF = [
  "Bloquer patterns SQLi UNION/OR",
  "Bloquer User-Agent automatisé",
] as const;

export const ROUTES_FILTRE = ["/api/auth/login", "/api/catalog/search", "/api/v1/prices", "/api/progression"];

/** Vérifie si une règle appliquée fait partie des solutions du scénario. */
export function solutionAcceptee(scenario: ScenarioSoc, regle: RegleDefense): boolean {
  return scenario.solutions.some((s) => {
    if (s.type !== regle.type) return false;
    if (s.type === "BANNIR_IP" && regle.type === "BANNIR_IP") return s.ip === regle.ip;
    if (s.type === "RATE_LIMIT" && regle.type === "RATE_LIMIT")
      return s.route === regle.route && regle.seuil <= s.seuil;
    if (s.type === "WAF" && regle.type === "WAF") return s.regle === regle.regle;
    return false;
  });
}

export const XP_SOC_VICTOIRE = 150;
