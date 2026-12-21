// Sitemap dynamique FailleLab (skill seo-optimizer, §2) :
// - pages publiques statiques,
// - les 31 fiches de cours (/cours/[slug], DB + repli statique),
// - les profils publics actifs (isPublicProfile: true).

import type { MetadataRoute } from "next";
import { chargerCatalogue } from "@/lib/catalogue-cours";
import { prisma } from "@/lib/prisma";

const BASE_URL = (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/+$/, "");

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const aujourdhui = new Date();

  const statiques: MetadataRoute.Sitemap = [
    "",
    "/catalogue",
    "/simulateur",
    "/outils",
    "/tarifs",
    "/ethique-securite",
    "/certificat/verifier",
    "/inscription",
    "/connexion",
  ].map((chemin): MetadataRoute.Sitemap[number] => ({
    url: `${BASE_URL}${chemin}`,
    lastModified: aujourdhui,
    changeFrequency: "weekly",
    priority: chemin === "" ? 1 : 0.7,
  }));

  // Les 31 fiches de cours — le repli statique garantit la liste complète
  // même si la base n'est pas encore seedée.
  const lecons = await chargerCatalogue().catch(() => []);
  const fichesCours: MetadataRoute.Sitemap = lecons.map((lecon): MetadataRoute.Sitemap[number] => ({
    url: `${BASE_URL}/cours/${lecon.slug}`,
    lastModified: aujourdhui,
    changeFrequency: "monthly",
    priority: 0.8,
  }));

  // Profils publics actifs (/u/[username]).
  const profils = await prisma.user
    .findMany({
      where: { isPublicProfile: true, username: { not: null } },
      select: { username: true, updatedAt: true },
    })
    .catch(() => []);
  const fichesProfils: MetadataRoute.Sitemap = profils.map((profil): MetadataRoute.Sitemap[number] => ({
    url: `${BASE_URL}/u/${profil.username}`,
    lastModified: profil.updatedAt,
    changeFrequency: "monthly",
    priority: 0.5,
  }));

  return [...statiques, ...fichesCours, ...fichesProfils];
}
