// Certificats : génération du certificat officiel lorsque les 6 modules du
// parcours fondamental sont terminés + liste des certificats obtenus.

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { obtenirSession } from '@/lib/auth';
import { envoyerNotificationCertificat } from '@/lib/mail';
import crypto from 'crypto';

export async function GET() {
  const session = await obtenirSession();
  if (!session) {
    return NextResponse.json({ message: 'Non authentifié.' }, { status: 401 });
  }

  const certificats = await prisma.certificate.findMany({
    where: { userId: session.userId },
    orderBy: { issuedAt: 'desc' },
  });

  return NextResponse.json({ certificats });
}

export async function POST(requete: NextRequest) {
  const session = await obtenirSession();
  if (!session) {
    return NextResponse.json({ message: 'Non authentifié.' }, { status: 401 });
  }

  try {
    const corps = await requete.json().catch(() => ({}));
    const titreDemande = corps.titre ? String(corps.titre) : null;

    // Vérification : les 6 modules du parcours fondamental doivent être terminés.
    const lecons = await prisma.lesson.findMany({ where: { isPublished: true }, select: { id: true, title: true, category: true, order: true } });
    const completions = await prisma.userProgress.findMany({
      where: { userId: session.userId, completed: true },
      select: { lessonId: true },
    });

    const ensembleFait = new Set(completions.map((c) => c.lessonId));
    const manquantes = lecons.filter((l) => !ensembleFait.has(l.id));

    if (manquantes.length > 0) {
      return NextResponse.json(
        {
          message: `Certificat verrouillé : ${manquantes.length} module(s) restant(s) — commencez par « ${manquantes[0].title} ».`,
          restants: manquantes.map((m) => m.title),
        },
        { status: 403 }
      );
    }

    const utilisateur = await prisma.user.findUnique({ where: { id: session.userId } });
    if (!utilisateur) {
      return NextResponse.json({ message: 'Utilisateur introuvable.' }, { status: 404 });
    }

    // Un certificat par titre : re-générer le même est sans effet.
    const titre = titreDemande ?? 'Certificat FailleLab — Parcours Fondamental Cybersécurité';
    const existant = await prisma.certificate.findFirst({
      where: { userId: session.userId, title: titre },
    });
    if (existant) {
      return NextResponse.json({ ok: true, certificat: existant, message: 'Ce certificat a déjà été généré.' });
    }

    const certificat = await prisma.certificate.create({
      data: {
        userId: session.userId,
        certificateCode: `FLL-${crypto.randomBytes(4).toString('hex').toUpperCase()}-${new Date().getFullYear()}`,
        title: titre,
      },
    });

    await envoyerNotificationCertificat(utilisateur.email, utilisateur.name, certificat.title, certificat.certificateCode);

    return NextResponse.json({ ok: true, certificat, message: 'Certificat généré avec succès !' }, { status: 201 });
  } catch (erreur) {
    console.error('[api/certificat]', erreur);
    return NextResponse.json({ message: 'Erreur serveur.' }, { status: 500 });
  }
}
