import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

// Hôte du widget de paiement Saspay (iframe de checkout) — piloté par la
// variable d'environnement SASPAY_API_URL, avec repli sur le domaine public.
const hoteSaspay = (() => {
  try {
    return new URL(process.env.SASPAY_API_URL ?? "https://saspay.me").origin;
  } catch {
    return "https://saspay.me";
  }
})();

// Content-Security-Policy stricte (skill appsec-audit, §6) :
// - la seule iframe tierce autorisée est le widget de paiement Saspay
//   (frame-src) ; la simulation sandbox est same-origin ('self') ;
// - 'unsafe-inline' sur script-src reste nécessaire au bootstrap
//   d'hydratation de Next.js (aucune clé secrète n'y transite — §1) ;
// - 'unsafe-eval' est réservé au développement (React Refresh, HMR).
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  `frame-src 'self' ${hoteSaspay}`,
  `connect-src 'self'${isDev ? " ws:" : ""}`,
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  output: "standalone",
  /* config options here */
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          { key: "Content-Security-Policy", value: csp },
        ],
      },
    ];
  },
};

export default nextConfig;
