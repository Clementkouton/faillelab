// robots.txt dynamique (skill seo-optimizer, §2) : indexation des pages
// publiques autorisée, espace privé et APIs bloqués. Remplace le fichier
// statique public/robots.txt (une seule source de vérité).

import type { MetadataRoute } from "next";

const BASE_URL = (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/+$/, "");

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/dashboard/", "/api/"],
      },
    ],
    sitemap: `${BASE_URL}/sitemap.xml`,
  };
}
