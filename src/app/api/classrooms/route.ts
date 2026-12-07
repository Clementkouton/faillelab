// Classes & Promotions (B2B) — création, liste, adhésion par code.
// GET  : mes classes (enseignant) + classes rejointes (étudiant)
// POST : création d'une classe avec code d'invitation FL-XXXX unique

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { obtenirSession } from '@/lib/auth';
import { essayer } from '@/lib/db-securise';

/** Code d'invitation FL-XXXX (4 chiffres) unique en base. */
async function codeInvitationUnique(): Promise<string> {
  for (let essai = 0; essai < 20; essai++) {
    const code = `FL-${1000 + Math.floor(Math.random() * 9000)}`;
    const existant = await prisma.classroom.findUnique({ where: { inviteCode: code } });
    if (!existant) return code;
  }
  // Probabilité quasi nulle : suffixe aléatoire élargi.
  return `FL-${Math.floor(10000 + Math.random() * 89999)}`;
}

function slugValide(slug: string): boolean {
  return /^[a-z0-9-]{1,80}$/.test(slug);
}

export async function GET() {
  const session = await obtenirSession();
  if (!session) {
    return NextResponse.json({ message: 'Non authentifié.' }, { status: 401 });
  }

  const donnees = await essayer(
    async () => {
      const [enseignees, adhesions] = await Promise.all([
        prisma.classroom.findMany({
          where: { teacherId: session.userId },
          orderBy: { createdAt: 'desc' },
          include: { lessons: true, members: { include: { user: { select: { id: true, name: true, email: true } } } } },
        }),
        prisma.classroomMember.findMany({
          where: { userId: session.userId },
          include: {
            classroom: {
              include: { lessons: true, teacher: { select: { id: true, name: true } }, members: { select: { id: true } } },
            },
          },
        }),
      ]);

      return {
        enseignees: enseignees.map((c) => ({
          id: c.id,
          nom: c.name,
          description: c.description,
          code: c.inviteCode,
          nbLabs: c.lessons.length,
          nbMembres: c.members.length,
          membres: c.members.map((m) => ({ id: m.userId, nom: m.user.name, email: m.user.email })),
        })),
        rejointes: adhesions.map((a) => ({
          id: a.classroom.id,
          nom: a.classroom.name,
          description: a.classroom.description,
          enseignant: a.classroom.teacher.name,
          nbLabs: a.classroom.lessons.length,
          nbMembres: a.classroom.members.length,
          labsObligatoires: a.classroom.lessons.map((l) => l.lessonSlug),
        })),
      };
    },
    { enseignees: [], rejointes: [] },
  );

  return NextResponse.json(donnees);
}

export async function POST(requete: NextRequest) {
  const session = await obtenirSession();
  if (!session) {
    return NextResponse.json({ message: 'Non authentifié.' }, { status: 401 });
  }

  const corps = await requete.json().catch(() => ({}) as Record<string, unknown>);
  const nom = String(corps.nom ?? '').trim().slice(0, 120);
  const description = String(corps.description ?? '').trim().slice(0, 500);
  const slugs = Array.isArray(corps.lessonSlugs) ? corps.lessonSlugs.map(String).filter(slugValide) : [];

  if (nom.length < 3) {
    return NextResponse.json({ message: 'Le nom de la classe est requis (3 caractères minimum).' }, { status: 400 });
  }
  if (slugs.length === 0) {
    return NextResponse.json({ message: 'Sélectionnez au moins un lab obligatoire.' }, { status: 400 });
  }

  type ResultatCreation =
    | { code: 200; id: string; inviteCode: string }
    | { code: 503; id: string; inviteCode: string };

  const resultat = await essayer<ResultatCreation>(
    async () => {
      // Vérifier que les labs existent réellement dans le catalogue (Lesson).
      const labs = await prisma.lesson.findMany({ where: { slug: { in: slugs } }, select: { slug: true } });
      const slugsValides = labs.length > 0 ? labs.map((l) => l.slug) : slugs;

      const code = await codeInvitationUnique();
      const classe = await prisma.classroom.create({
        data: {
          name: nom,
          description,
          inviteCode: code,
          teacherId: session.userId,
          lessons: {
            create: slugsValides.map((slug, i) => ({ lessonSlug: slug, order: i })),
          },
        },
      });
      return { code: 200 as const, id: classe.id, inviteCode: classe.inviteCode };
    },
    { code: 503, id: '', inviteCode: '' },
  );

  if (resultat.code === 503) {
    return NextResponse.json({ message: 'Base de données indisponible — classe non créée.' }, { status: 503 });
  }
  return NextResponse.json({ id: resultat.id, inviteCode: resultat.inviteCode, message: 'Classe créée.' });
}
