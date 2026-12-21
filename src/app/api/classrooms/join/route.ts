// Rejoindre une classe via son code d'invitation (FL-XXXX).

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { obtenirSession } from '@/lib/auth';
import { essayer } from '@/lib/db-securise';

export async function POST(requete: NextRequest) {
  const session = await obtenirSession();
  if (!session) {
    return NextResponse.json({ message: 'Non authentifié.' }, { status: 401 });
  }

  const corps = await requete.json().catch(() => ({}) as Record<string, unknown>);
  const code = String(corps.code ?? '').trim().toUpperCase();

  if (!/^FL-\d{4,6}$/.test(code)) {
    return NextResponse.json({ message: 'Format de code invalide (attendu : FL-1234).' }, { status: 400 });
  }

  type ResultatAdhesion =
    | { code: 200; nom: string }
    | { code: 404 }
    | { code: 409; nom: string }
    | { code: 503 };

  const resultat = await essayer<ResultatAdhesion>(
    async () => {
      const classe = await prisma.classroom.findUnique({ where: { inviteCode: code } });
      if (!classe) return { code: 404 as const };

      const dejaMembre = await prisma.classroomMember.findUnique({
        where: { classroomId_userId: { classroomId: classe.id, userId: session.userId } },
      });
      if (dejaMembre) return { code: 409 as const, nom: classe.name };

      await prisma.classroomMember.create({
        data: { classroomId: classe.id, userId: session.userId },
      });
      return { code: 200 as const, nom: classe.name };
    },
    { code: 503 },
  );

  if (resultat.code === 404) {
    return NextResponse.json({ message: 'Aucune classe ne correspond à ce code.' }, { status: 404 });
  }
  if (resultat.code === 409) {
    return NextResponse.json({ message: `Vous êtes déjà membre de « ${resultat.nom} ».` }, { status: 409 });
  }
  if (resultat.code === 503) {
    return NextResponse.json({ message: 'Base de données indisponible — adhésion impossible.' }, { status: 503 });
  }
  return NextResponse.json({ message: `Bienvenue dans « ${resultat.nom} » !`, nomClasse: resultat.nom });
}
