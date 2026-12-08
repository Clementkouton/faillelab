// Défis Communauté — catalogue des énigmes des membres + créateur de défi
// (Monaco Editor) avec génération d'une URL publique /defi/[slug].

import { prisma } from "@/lib/prisma";
import { obtenirSession } from "@/lib/auth";
import { essayer } from "@/lib/db-securise";
import CatalogueDefis from "./catalogue-defis";

export const metadata = { title: "Défis Communauté" };

export default async function PageDefisCommunaute() {
  const session = await obtenirSession();
  if (!session) return null;

  const defis = await essayer(
    async () => {
      const liste = await prisma.customChallenge.findMany({
        orderBy: { createdAt: "desc" },
        take: 60,
        include: { author: { select: { name: true, username: true } } },
      });
      return liste.map((d) => ({
        slug: d.slug,
        titre: d.title,
        auteur: d.author.username ?? d.author.name,
        langage: d.language,
        nbLignes: d.code.split("\n").length,
        tauxReussite: d.playsCount > 0 ? Math.round((d.solvedCount / d.playsCount) * 100) : null,
        participants: d.playsCount,
      }));
    },
    [] as {
      slug: string; titre: string; auteur: string; langage: string;
      nbLignes: number; tauxReussite: number | null; participants: number;
    }[],
  );

  return <CatalogueDefis defis={defis} />;
}
