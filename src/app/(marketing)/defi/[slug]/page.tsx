// Page publique de jeu d'un défi communautaire — accessible SANS connexion.
// L'extrait est affiché avec numéros de lignes cliquables ; la validation se
// fait côté serveur (la ligne vulnérable n'est jamais exposée au client).

import { prisma } from "@/lib/prisma";
import { essayer } from "@/lib/db-securise";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import JeuPublicDefi from "./jeu-public";

interface Params {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const defi = await essayer(
    () => prisma.customChallenge.findUnique({ where: { slug }, select: { title: true, language: true } }),
    null,
  );
  return {
    title: defi ? `${defi.title} — Défi communautaire (${defi.language})` : "Défi communautaire",
  };
}

export default async function PageDefiPublic({ params }: Params) {
  const { slug } = await params;

  const defi = await essayer(
    () =>
      prisma.customChallenge.findUnique({
        where: { slug },
        select: {
          slug: true,
          title: true,
          language: true,
          code: true,
          hint: true,
          playsCount: true,
          solvedCount: true,
          createdAt: true,
          author: { select: { name: true, username: true, isPublicProfile: true } },
        },
      }),
    null,
  );

  if (!defi) notFound();

  return (
    <div className="container mx-auto max-w-4xl px-4 py-10">
      <JeuPublicDefi
        defi={{
          slug: defi.slug,
          titre: defi.title,
          langage: defi.language,
          code: defi.code,
          indice: defi.hint,
          participants: defi.playsCount,
          tauxReussite: defi.playsCount > 0 ? Math.round((defi.solvedCount / defi.playsCount) * 100) : null,
          auteur: defi.author.username ?? defi.author.name,
        }}
      />
    </div>
  );
}
