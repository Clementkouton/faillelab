// Tentative sur un défi communautaire : validation serveur de la ligne
// proposée, incrémentation des compteurs playsCount / solvedCount.
// La ligne vulnérable n'est JAMAIS envoyée au client avant validation.

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { essayer } from '@/lib/db-securise';

export async function POST(
  requete: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const corps = await requete.json().catch(() => ({}) as Record<string, unknown>);
  const ligneProposee = Number(corps.ligne ?? 0);

  type ResultatJeu =
    | { code: 200; correct: boolean; ligneVulnerable: number; explication: string | null; indice: string; participants: number; tauxReussite: number | null }
    | { code: 404 }
    | { code: 503 };

  const resultat = await essayer<ResultatJeu>(
    async () => {
      const defi = await prisma.customChallenge.findUnique({ where: { slug } });
      if (!defi) return { code: 404 as const };

      const correct = ligneProposee === defi.vulnerableLine;

      await prisma.customChallenge.update({
        where: { slug },
        data: {
          playsCount: { increment: 1 },
          ...(correct ? { solvedCount: { increment: 1 } } : {}),
        },
      });

      return {
        code: 200 as const,
        correct,
        ligneVulnerable: defi.vulnerableLine,
        explication: correct ? defi.explanation : null,
        indice: defi.hint,
        participants: defi.playsCount + 1,
        tauxReussite:
          defi.playsCount + 1 > 0
            ? Math.round(((defi.solvedCount + (correct ? 1 : 0)) / (defi.playsCount + 1)) * 100)
            : null,
      };
    },
    { code: 503 },
  );

  if (resultat.code === 404) {
    return NextResponse.json({ message: 'Défi introuvable.' }, { status: 404 });
  }
  if (resultat.code === 503) {
    return NextResponse.json(
      { correct: false, message: 'Base de données indisponible — tentative non comptabilisée.' },
      { status: 503 },
    );
  }

  return NextResponse.json({
    correct: resultat.correct,
    ligneVulnerable: resultat.ligneVulnerable,
    explication: resultat.explication,
    indice: resultat.indice,
    participants: resultat.participants,
    tauxReussite: resultat.tauxReussite,
  });
}
