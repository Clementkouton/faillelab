// Programme Bug Bounty interne — POST : dépôt d'un signalement (sauvegarde
// Neon + e-mail de confirmation via Gmail SMTP + notification de l'équipe) ;
// GET : suivi de mes signalements ; PATCH : qualification réservée à l'ADMIN
// (Validé → +500 XP et badge Hall of Fame « Chasseur Éthique », ou Rejeté).

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { obtenirSession, accorderXp } from '@/lib/auth';
import { essayer } from '@/lib/db-securise';
import { envoyerAccuseSignalement, envoyerNotificationSignalement } from '@/lib/mail';

const CATEGORIES = ['XSS', 'IDOR', 'Authentification', 'Logique métier', 'UI', 'Autre'];
const SEVERITES = ['Faible', 'Moyenne', 'Élevée', 'Critique'];
const STATUTS = ['EN_ATTENTE', 'VALIDE', 'REJETE'] as const;
const XP_BOUNTY_VALIDE = 500;

function referenceUnique(): string {
  return `FLBB-${Date.now().toString(36).toUpperCase().slice(-5)}${Math.floor(Math.random() * 90 + 10)}`;
}

type RapportSuivi = {
  id: string;
  title: string;
  category: string;
  severity: string;
  status: string;
  createdAt: Date;
};

export async function GET() {
  const session = await obtenirSession();
  if (!session) {
    return NextResponse.json({ message: 'Non authentifié.' }, { status: 401 });
  }

  const rapports = await essayer<RapportSuivi[]>(
    () =>
      prisma.bugReport.findMany({
        where: { userId: session.userId },
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          title: true,
          category: true,
          severity: true,
          status: true,
          createdAt: true,
        },
      }),
    [] as RapportSuivi[],
  );

  return NextResponse.json({
    rapports: rapports.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() })),
  });
}

export async function POST(requete: NextRequest) {
  const session = await obtenirSession();
  if (!session) {
    return NextResponse.json({ message: 'Non authentifié.' }, { status: 401 });
  }

  const corps = await requete.json().catch(() => ({}) as Record<string, unknown>);
  const titre = String(corps.titre ?? '').trim().slice(0, 140);
  const categorie = String(corps.categorie ?? '');
  const severite = String(corps.severite ?? '');
  const description = String(corps.description ?? '').trim().slice(0, 4000);
  const etapes = String(corps.etapes ?? '').trim().slice(0, 4000);

  if (titre.length < 8) {
    return NextResponse.json({ message: 'Le titre du rapport est requis (8 caractères minimum).' }, { status: 400 });
  }
  if (!CATEGORIES.includes(categorie)) {
    return NextResponse.json({ message: `Catégorie invalide (choix : ${CATEGORIES.join(', ')}).` }, { status: 400 });
  }
  if (!SEVERITES.includes(severite)) {
    return NextResponse.json({ message: `Sévérité invalide (choix : ${SEVERITES.join(', ')}).` }, { status: 400 });
  }
  if (description.length < 30) {
    return NextResponse.json({ message: 'Décrivez la vulnérabilité en détail (30 caractères minimum).' }, { status: 400 });
  }
  if (etapes.length < 15) {
    return NextResponse.json({ message: 'Détaillez les étapes pour reproduire (15 caractères minimum).' }, { status: 400 });
  }

  type ResultatCreation =
    | { code: 200; reference: string; id: string; mailConfirme: boolean }
    | { code: 503 };

  const resultat = await essayer<ResultatCreation>(
    async () => {
      const reference = referenceUnique();
      const rapport = await prisma.bugReport.create({
        data: {
          userId: session.userId,
          title: titre,
          category: categorie,
          severity: severite,
          description,
          steps: etapes,
          status: 'EN_ATTENTE',
        },
      });

      // E-mails (Gmail SMTP) : accusé au chasseur + notification équipe.
      const utilisateur = await prisma.user.findUnique({
        where: { id: session.userId },
        select: { name: true, email: true },
      });
      const eMails = await Promise.all([
        utilisateur
          ? envoyerAccuseSignalement(utilisateur.email, utilisateur.name, reference, titre, severite)
          : Promise.resolve({ envoye: false }),
        envoyerNotificationSignalement(reference, titre, categorie, severite, session.name, session.email),
      ]);

      return {
        code: 200 as const,
        reference,
        id: rapport.id,
        mailConfirme: eMails[0].envoye,
      };
    },
    { code: 503 },
  );

  if (resultat.code === 503) {
    return NextResponse.json({ message: 'Base de données indisponible — signalement non enregistré.' }, { status: 503 });
  }

  return NextResponse.json({
    id: resultat.id,
    reference: resultat.reference,
    mailConfirme: resultat.mailConfirme,
    message: 'Signalement enregistré. Vous recevrez un e-mail de confirmation.',
  });
}

export async function PATCH(requete: NextRequest) {
  const session = await obtenirSession();
  if (!session || session.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Action réservée aux administrateurs.' }, { status: 403 });
  }

  const corps = await requete.json().catch(() => ({}) as Record<string, unknown>);
  const id = String(corps.id ?? '');
  const statut = String(corps.statut ?? '') as (typeof STATUTS)[number];

  if (!id || !STATUTS.includes(statut)) {
    return NextResponse.json({ message: 'id et statut (EN_ATTENTE / VALIDE / REJETE) requis.' }, { status: 400 });
  }

  type ResultatQualif =
    | { code: 200; statut: string; xpGagne: number; email: string }
    | { code: 404 }
    | { code: 503 };

  const resultat = await essayer<ResultatQualif>(
    async () => {
      const rapport = await prisma.bugReport.findUnique({
        where: { id },
        include: { user: { select: { id: true, email: true, name: true } } },
      });
      if (!rapport) return { code: 404 as const };

      const maj = await prisma.bugReport.update({
        where: { id },
        data: { status: statut },
        select: { status: true },
      });

      let xpGagne = 0;
      if (statut === 'VALIDE' && rapport.status !== 'VALIDE') {
        const accord = await accorderXp(rapport.userId, XP_BOUNTY_VALIDE);
        xpGagne = XP_BOUNTY_VALIDE;
        await prisma.user.update({ where: { id: rapport.userId }, data: { hallOfFame: true } });
        void accord;
      }
      return { code: 200 as const, statut: maj.status, xpGagne, email: rapport.user.email };
    },
    { code: 503 },
  );

  if (resultat.code === 404) {
    return NextResponse.json({ message: 'Signalement introuvable.' }, { status: 404 });
  }
  if (resultat.code === 503) {
    return NextResponse.json({ message: 'Base de données indisponible.' }, { status: 503 });
  }

  return NextResponse.json({
    statut: resultat.statut,
    xpGagne: resultat.xpGagne,
    message:
      resultat.statut === 'VALIDE'
        ? `Rapport validé : +500 XP accordés et badge « Chasseur Éthique » ajouté au Hall of Fame.`
        : `Rapport qualifié : ${resultat.statut}.`,
  });
}
