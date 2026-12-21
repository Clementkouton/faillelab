// Générateur de configuration sécurisée — 5 stacks de production
// (Next.js, Express, Nginx, Apache, Laravel), constructeur CSP,
// en-têtes critiques et politique CORS stricte. Score A+/B/C simulé
// localement + audit pédagogique via le tuteur Groq (/api/assistant).

export interface ChoixConfig {
  stack: "nextjs" | "express" | "nginx" | "apache" | "laravel";
  // CSP
  cspDefaultSelf: boolean;
  cspScripts: string; // domaines séparés par des espaces
  cspStyles: string;
  cspImgData: boolean;
  cspImgHttps: boolean;
  cspConnect: string;
  cspFrameAncestorsNone: boolean;
  cspUnsafeInline: boolean;
  // En-têtes
  hstsActif: boolean;
  hstsAnnees: 1 | 2;
  hstsSubdomains: boolean;
  hstsPreload: boolean;
  xfoMode: "DENY" | "SAMEORIGIN" | "aucun";
  nosniff: boolean;
  referrerPolicy: "no-referrer" | "strict-origin-when-cross-origin" | "aucun";
  permissionsPolicy: boolean;
  // CORS
  corsOrigines: string; // une par ligne
  corsCredentials: boolean;
}

export const CONFIG_PAR_DEFAUT: ChoixConfig = {
  stack: "nextjs",
  cspDefaultSelf: true,
  cspScripts: "",
  cspStyles: "",
  cspImgData: true,
  cspImgHttps: true,
  cspConnect: "",
  cspFrameAncestorsNone: true,
  cspUnsafeInline: false,
  hstsActif: true,
  hstsAnnees: 2,
  hstsSubdomains: true,
  hstsPreload: true,
  xfoMode: "DENY",
  nosniff: true,
  referrerPolicy: "strict-origin-when-cross-origin",
  permissionsPolicy: true,
  corsOrigines: "https://faillelab.fr",
  corsCredentials: false,
};

function csp(choix: ChoixConfig): string {
  const parties: string[] = [];
  if (choix.cspDefaultSelf) parties.push("default-src 'self'");
  const scripts = ["script-src 'self'", choix.cspUnsafeInline ? "'unsafe-inline'" : "", choix.cspScripts.trim()].filter(Boolean).join(" ");
  if (choix.cspDefaultSelf || choix.cspScripts.trim() || choix.cspUnsafeInline) parties.push(scripts);
  const styles = ["style-src 'self'", choix.cspUnsafeInline ? "'unsafe-inline'" : "", choix.cspStyles.trim()].filter(Boolean).join(" ");
  parties.push(styles);
  const imgs = ["img-src 'self'", choix.cspImgData ? "data:" : "", choix.cspImgHttps ? "https:" : ""].filter(Boolean).join(" ");
  parties.push(imgs);
  if (choix.cspConnect.trim()) parties.push(`connect-src 'self' ${choix.cspConnect.trim()}`);
  if (choix.cspFrameAncestorsNone) parties.push("frame-ancestors 'none'");
  return parties.join("; ") + ";";
}

function hsts(choix: ChoixConfig): string {
  if (!choix.hstsActif) return null as unknown as string;
  const maxAge = choix.hstsAnnees * 31536000;
  let h = `max-age=${maxAge}`;
  if (choix.hstsSubdomains) h += "; includeSubDomains";
  if (choix.hstsPreload) h += "; preload";
  return h;
}

export function permissionsPolicyValeur(): string {
  return "camera=(), microphone=(), geolocation=(), payment=()";
}

export function calculerScore(c: ChoixConfig): { note: "A+" | "B" | "C"; raison: string } {
  const problemes: string[] = [];
  if (!c.cspDefaultSelf) problemes.push("default-src 'self' absent");
  if (c.cspUnsafeInline) problemes.push("CSP avec 'unsafe-inline'");
  if (!c.cspFrameAncestorsNone) problemes.push("frame-ancestors non verrouillé");
  if (!c.hstsActif) problemes.push("HSTS absent");
  else if (!c.hstsPreload || !c.hstsSubdomains) problemes.push("HSTS incomplet (preload/includeSubDomains)");
  if (!c.nosniff) problemes.push("X-Content-Type-Options absent");
  if (c.xfoMode === "aucun") problemes.push("X-Frame-Options absent");
  if (c.referrerPolicy === "aucun") problemes.push("Referrer-Policy absent");
  if (!c.permissionsPolicy) problemes.push("Permissions-Policy absent");
  if (c.corsCredentials && c.corsOrigines.trim().length === 0) problemes.push("CORS credentials sans origine explicite");

  if (problemes.length === 0) return { note: "A+", raison: "Configuration durcie de bout en bout : CSP sans exception, HSTS preload, tous les en-têtes de défense en profondeur actifs." };
  if (problemes.length <= 2) return { note: "B", raison: `Correcte mais perfectible : ${problemes.join(", ")}.` };
  return { note: "C", raison: `Trop de faiblesses : ${problemes.join(", ")}.` };
}

// ------------------------------------------------------------------ générateurs

function genererNextjs(c: ChoixConfig): string {
  const entetes: string[] = [`      { key: "Content-Security-Policy", value: \`${csp(c)}\` },`];
  const hv = hsts(c);
  if (hv) entetes.push(`      { key: "Strict-Transport-Security", value: "${hv}" },`);
  if (c.xfoMode !== "aucun") entetes.push(`      { key: "X-Frame-Options", value: "${c.xfoMode}" },`);
  if (c.nosniff) entetes.push(`      { key: "X-Content-Type-Options", value: "nosniff" },`);
  if (c.referrerPolicy !== "aucun") entetes.push(`      { key: "Referrer-Policy", value: "${c.referrerPolicy}" },`);
  if (c.permissionsPolicy) entetes.push(`      { key: "Permissions-Policy", value: "${permissionsPolicyValeur()}" },`);

  return `// next.config.ts — en-têtes de sécurité de production
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
${entetes.join("\n")}
        ],
      },
    ];
  },
};

export default nextConfig;`;
}

function genererExpress(c: ChoixConfig): string {
  const lignes: string[] = [];
  lignes.push(`app.use((req, res, next) => {`);
  lignes.push(`  res.setHeader("Content-Security-Policy", "${csp(c).replace(/"/g, '\\"')}");`);
  const hv = hsts(c);
  if (hv) lignes.push(`  res.setHeader("Strict-Transport-Security", "${hv}");`);
  if (c.xfoMode !== "aucun") lignes.push(`  res.setHeader("X-Frame-Options", "${c.xfoMode}");`);
  if (c.nosniff) lignes.push(`  res.setHeader("X-Content-Type-Options", "nosniff");`);
  if (c.referrerPolicy !== "aucun") lignes.push(`  res.setHeader("Referrer-Policy", "${c.referrerPolicy}");`);
  if (c.permissionsPolicy) lignes.push(`  res.setHeader("Permissions-Policy", "${permissionsPolicyValeur()}");`);

  const origines = c.corsOrigines.split("\n").map((o) => o.trim()).filter(Boolean);
  lignes.push(``);
  lignes.push(`  // CORS strict : origine exacte, jamais "*" avec credentials`);
  lignes.push(`  const origine = req.headers.origin;`);
  lignes.push(`  if (origine && [${origines.map((o) => `"${o}"`).join(", ")}].includes(origine)) {`);
  lignes.push(`    res.setHeader("Access-Control-Allow-Origin", origine);`);
  if (c.corsCredentials) lignes.push(`    res.setHeader("Access-Control-Allow-Credentials", "true");`);
  lignes.push(`    res.setHeader("Vary", "Origin");`);
  lignes.push(`  }`);
  lignes.push(`  next();`);
  lignes.push(`});`);

  return `// middleware/security-headers.js (Express 4/5)
${lignes.join("\n")}`;
}

function genererNginx(c: ChoixConfig): string {
  const lignes: string[] = [];
  lignes.push(`server {`);
  lignes.push(`    listen 443 ssl http2;`);
  lignes.push(`    server_name faillelab.fr;`);
  lignes.push(``);
  lignes.push(`    add_header Content-Security-Policy "${csp(c)}" always;`);
  const hv = hsts(c);
  if (hv) lignes.push(`    add_header Strict-Transport-Security "${hv}" always;`);
  if (c.xfoMode !== "aucun") lignes.push(`    add_header X-Frame-Options "${c.xfoMode}" always;`);
  if (c.nosniff) lignes.push(`    add_header X-Content-Type-Options "nosniff" always;`);
  if (c.referrerPolicy !== "aucun") lignes.push(`    add_header Referrer-Policy "${c.referrerPolicy}" always;`);
  if (c.permissionsPolicy) lignes.push(`    add_header Permissions-Policy "${permissionsPolicyValeur()}" always;`);
  lignes.push(``);
  lignes.push(`    location / {`);
  lignes.push(`        proxy_pass http://127.0.0.1:3000;`);
  lignes.push(`        proxy_set_header Host $host;`);
  lignes.push(`        proxy_set_header X-Real-IP $remote_addr;`);
  lignes.push(`    }`);
  lignes.push(`}`);
  return `# /etc/nginx/conf.d/securite.conf\n${lignes.join("\n")}`;
}

function genererApache(c: ChoixConfig): string {
  const lignes: string[] = [];
  lignes.push(`<IfModule mod_headers.c>`);
  lignes.push(`    Header always set Content-Security-Policy "${csp(c)}"`);
  const hv = hsts(c);
  if (hv) lignes.push(`    Header always set Strict-Transport-Security "${hv}"`);
  if (c.xfoMode !== "aucun") lignes.push(`    Header always set X-Frame-Options "${c.xfoMode}"`);
  if (c.nosniff) lignes.push(`    Header always set X-Content-Type-Options "nosniff"`);
  if (c.referrerPolicy !== "aucun") lignes.push(`    Header always set Referrer-Policy "${c.referrerPolicy}"`);
  if (c.permissionsPolicy) lignes.push(`    Header always set Permissions-Policy "${permissionsPolicyValeur()}"`);
  lignes.push(`</IfModule>`);
  return `# .htaccess (Apache, mod_headers requis)\n${lignes.join("\n")}`;
}

function genererLaravel(c: ChoixConfig): string {
  const lignes: string[] = [];
  lignes.push(`public function handle($request, Closure $next)`);
  lignes.push(`{`);
  lignes.push(`    $response = $next($request);`);
  lignes.push(``);
  lignes.push(`    $response->headers->set('Content-Security-Policy', "${csp(c).replace(/"/g, '\\"')}");`);
  const hv = hsts(c);
  if (hv) lignes.push(`    $response->headers->set('Strict-Transport-Security', "${hv}");`);
  if (c.xfoMode !== "aucun") lignes.push(`    $response->headers->set('X-Frame-Options', "${c.xfoMode}");`);
  if (c.nosniff) lignes.push(`    $response->headers->set('X-Content-Type-Options', 'nosniff');`);
  if (c.referrerPolicy !== "aucun") lignes.push(`    $response->headers->set('Referrer-Policy', "${c.referrerPolicy}");`);
  if (c.permissionsPolicy) lignes.push(`    $response->headers->set('Permissions-Policy', "${permissionsPolicyValeur()}");`);
  lignes.push(``);
  const origines = c.corsOrigines.split("\n").map((o) => o.trim()).filter(Boolean);
  lignes.push(`    $origines = [${origines.map((o) => `'${o}'`).join(", ")}];`);
  lignes.push(`    if (in_array($request->headers->get('Origin'), $origines, true)) {`);
  lignes.push(`        $response->headers->set('Access-Control-Allow-Origin', $request->headers->get('Origin'));`);
  if (c.corsCredentials) lignes.push(`        $response->headers->set('Access-Control-Allow-Credentials', 'true');`);
  lignes.push(`    }`);
  lignes.push(``);
  lignes.push(`    return $response;`);
  lignes.push(`}`);
  return `<?php\n// app/Http/Middleware/SecurityHeaders.php\n${lignes.join("\n")}`;
}

export const NOMS_FICHIERS: Record<ChoixConfig["stack"], { fichier: string; langage: string; description: string }> = {
  nextjs: { fichier: "next.config.ts", langage: "nodejs", description: "En-têtes globaux via la configuration Next.js" },
  express: { fichier: "security-headers.js", langage: "nodejs", description: "Middleware Express appliqué avant les routes" },
  nginx: { fichier: "securite.conf", langage: "sql", description: "Bloc server Nginx (add_header … always)" },
  apache: { fichier: ".htaccess", langage: "php", description: "Directives Apache mod_headers" },
  laravel: { fichier: "SecurityHeaders.php", langage: "php", description: "Middleware Laravel PSR-15" },
};

export function genererConfig(c: ChoixConfig): string {
  switch (c.stack) {
    case "nextjs": return genererNextjs(c);
    case "express": return genererExpress(c);
    case "nginx": return genererNginx(c);
    case "apache": return genererApache(c);
    case "laravel": return genererLaravel(c);
  }
}
