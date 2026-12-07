// Export CSV d'une classe (UTF-8 avec BOM pour Excel) : Nom ; E-mail ; Rang ;
// XP ; Labs assignés complétés (X/Y) ; Score moyen aux quiz ; Dernière activité.

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { obtenirSession } from '@/lib/auth';
import { essayer } from '@/lib/db-securise';

function echapperCsv(valeur: string | number | null): string {
  const s = String(valeur ?? '');
  return `"${s.replace(/"/g, '""')}"`;
}

export async function GET(
  _requete: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await obtenirSession();
  if (!session) {
    return new Response('Non authentifié.', { status: 401 });
  }
  const { id } = await params;

  type ResultatExport =
    | { code: 200; contenu: string; nom: string }
    | { code: 403 }
    | { code: 404 }
    | { code: 503 };

  const donnees = await essayer<ResultatExport>(
    async () => {
      const classe = await prisma.classroom.findUnique({
        where: { id },
        include: {
          lessons: { select: { lessonSlug: true } },
          members: { include: { user: { select: { id: true, name: true, email: true, rank: true, xp: true } } } },
        },
      });
      if (!classe) return { code: 404 };
      if (classe.teacherId !== session.userId && session.role !== 'ADMIN') {
        return { code: 403 };
      }

      const slugs = classe.lessons.map((l) => l.lessonSlug);
      const idsMembres = classe.members.map((m) => m.userId);
      const progres =
        idsMembres.length > 0 && slugs.length > 0
          ? await prisma.userProgress.findMany({
              where: { userId: { in: idsMembres }, lesson: { slug: { in: slugs } } },
              select: { userId: true, completed: true, quizScore: true, updatedAt: true, lesson: { select: { slug: true } } },
            })
          : [];

      const lignes: string[][] = classe.members.map((m) => {
        const perso = progres.filter((p) => p.userId === m.userId);
        const complets = new Set(perso.filter((p) => p.completed).map((p) => p.lesson.slug));
        const scores = perso.filter((p) => p.completed && typeof p.quizScore === 'number').map((p) => p.quizScore as number);
        const moyenne = scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null;
        const activites = perso.map((p) => p.updatedAt.getTime());
        const derniere = activites.length > 0 ? new Date(Math.max(...activites)) : null;
        return [
          m.user.name,
          m.user.email,
          m.user.rank,
          String(m.user.xp),
          `${complets.size}/${slugs.length}`,
          moyenne === null ? '' : String(moyenne),
          derniere ? derniere.toLocaleString('fr-FR') : '',
        ];
      });

      const contenu =
        '\uFEFF' +
        ['Nom', 'E-mail', 'Rang', 'Total XP', 'Labs complétés', 'Score moyen quiz', 'Dernière activité']
          .map(echapperCsv)
          .join(';') +
        '\n' +
        lignes.map((l) => l.map(echapperCsv).join(';')).join('\n');

      return { code: 200, contenu, nom: classe.name };
    },
    { code: 503 },
  );

  if (donnees.code === 404) return new Response('Classe introuvable.', { status: 404 });
  if (donnees.code === 403) return new Response('Accès réservé à l\'enseignant.', { status: 403 });
  if (donnees.code === 503) return new Response('Base de données indisponible.', { status: 503 });

  return new Response(donnees.contenu, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${donnees.nom.replace(/[^\w-]+/g, '_')}-export.csv"`,
    },
  });
}
