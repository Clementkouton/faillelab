// Détail d'une classe : membres + statistiques (labs assignés complétés X/Y,
// score moyen aux quiz, dernière activité). Accès réservé à l'enseignant.

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { obtenirSession } from '@/lib/auth';
import { essayer } from '@/lib/db-securise';

interface MembreStats {
  nom: string;
  email: string;
  rang: string;
  xp: number;
  labsCompletes: number;
  labsAssignes: number;
  scoreMoyen: number | null;
  derniereActivite: string | null;
}

type ResultatDetail =
  | {
      code: 200;
      classe: { id: string; nom: string; description: string; code: string; labsObligatoires: string[] };
      membres: MembreStats[];
    }
  | { code: 403 }
  | { code: 404 }
  | { code: 503 };

export async function GET(
  _requete: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await obtenirSession();
  if (!session) {
    return NextResponse.json({ message: 'Non authentifié.' }, { status: 401 });
  }
  const { id } = await params;

  const donnees = await essayer<ResultatDetail>(
    async () => {
      const classe = await prisma.classroom.findUnique({
        where: { id },
        include: {
          lessons: { orderBy: { order: 'asc' }, select: { lessonSlug: true } },
          members: {
            include: { user: { select: { id: true, name: true, email: true, rank: true, xp: true, updatedAt: true } } },
            orderBy: { joinedAt: 'asc' },
          },
        },
      });
      if (!classe) return { code: 404 };

      // L'enseignant (ou un ADMIN) consulte les statistiques détaillées.
      const estEnseignant = classe.teacherId === session.userId || session.role === 'ADMIN';
      if (!estEnseignant) {
        const estMembre = classe.members.some((m) => m.userId === session.userId);
        if (!estMembre) return { code: 403 };
      }

      const slugs = classe.lessons.map((l) => l.lessonSlug);
      const idsMembres = classe.members.map((m) => m.userId);

      const progres =
        idsMembres.length > 0 && slugs.length > 0
          ? await prisma.userProgress.findMany({
              where: { userId: { in: idsMembres }, lesson: { slug: { in: slugs } } },
              select: {
                userId: true,
                completed: true,
                quizScore: true,
                updatedAt: true,
                lesson: { select: { slug: true } },
              },
            })
          : [];

      const membres: MembreStats[] = classe.members.map((m) => {
        const lignes = progres.filter((p) => p.userId === m.userId);
        const complets = new Set(lignes.filter((p) => p.completed).map((p) => p.lesson.slug));
        const scores = lignes
          .filter((p) => p.completed && typeof p.quizScore === 'number')
          .map((p) => p.quizScore as number);
        const scoreMoyen = scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null;
        const activites = lignes.map((p) => p.updatedAt.getTime());
        const derniereActivite = activites.length > 0 ? new Date(Math.max(...activites)) : null;

        return {
          nom: m.user.name,
          email: m.user.email,
          rang: m.user.rank,
          xp: m.user.xp,
          labsCompletes: complets.size,
          labsAssignes: slugs.length,
          scoreMoyen,
          derniereActivite: derniereActivite ? derniereActivite.toISOString() : null,
        };
      });

      return {
        code: 200,
        classe: {
          id: classe.id,
          nom: classe.name,
          description: classe.description,
          code: classe.inviteCode,
          labsObligatoires: slugs,
        },
        membres,
      };
    },
    { code: 503 },
  );

  if (donnees.code === 404) {
    return NextResponse.json({ message: 'Classe introuvable.' }, { status: 404 });
  }
  if (donnees.code === 403) {
    return NextResponse.json({ message: "Accès réservé à l'enseignant de cette classe." }, { status: 403 });
  }
  if (donnees.code === 503) {
    return NextResponse.json({ message: 'Base de données indisponible.' }, { status: 503 });
  }
  return NextResponse.json({ classe: donnees.classe, membres: donnees.membres });
}
