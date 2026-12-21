// Défis Communauté — GET : catalogue des défis publiés (sans la solution) ;
// POST : création d'un défi (Monaco Editor, 5 à 40 lignes, ligne vulnérable,
// indice + explication). Un slug public unique est généré (/defi/[slug]).

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { obtenirSession } from '@/lib/auth';
import { essayer } from '@/lib/db-securise';

const LANGAGES = ['javascript', 'php', 'python', 'sql'];

function slugifier(titre: string): string {
  return titre
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'defi';
}

export async function GET() {
  const session = await obtenirSession();
  if (!session) {
    return NextResponse.json({ message: 'Non authentifié.' }, { status: 401 });
  }

  const donnees = await essayer(
    async () => {
      const defis = await prisma.customChallenge.findMany({
        orderBy: { createdAt: 'desc' },
        take: 60,
        include: { author: { select: { name: true, username: true } } },
      });
      return defis.map((d) => ({
        id: d.id,
        slug: d.slug,
        titre: d.title,
        auteur: d.author.username ?? d.author.name,
        langage: d.language,
        nbLignes: d.code.split('\n').length,
        tauxReussite: d.playsCount > 0 ? Math.round((d.solvedCount / d.playsCount) * 100) : null,
        participants: d.playsCount,
        createdAt: d.createdAt.toISOString(),
      }));
    },
    [] as {
      id: string; slug: string; titre: string; auteur: string; langage: string;
      nbLignes: number; tauxReussite: number | null; participants: number; createdAt: string;
    }[],
  );

  return NextResponse.json({ defis: donnees });
}

export async function POST(requete: NextRequest) {
  const session = await obtenirSession();
  if (!session) {
    return NextResponse.json({ message: 'Non authentifié.' }, { status: 401 });
  }

  const corps = await requete.json().catch(() => ({}) as Record<string, unknown>);
  const titre = String(corps.titre ?? '').trim().slice(0, 120);
  const langage = String(corps.langage ?? 'javascript').toLowerCase();
  const code = String(corps.code ?? '').replace(/\r\n/g, '\n').replace(/\n$/, '');
  const ligneVulnerable = Number(corps.ligneVulnerable ?? 0);
  const indice = String(corps.indice ?? '').trim().slice(0, 400);
  const explication = String(corps.explication ?? '').trim().slice(0, 2000);

  if (titre.length < 5) {
    return NextResponse.json({ message: 'Titre requis (5 caractères minimum).' }, { status: 400 });
  }
  if (!LANGAGES.includes(langage)) {
    return NextResponse.json({ message: `Langage non supporté (choix : ${LANGAGES.join(', ')}).` }, { status: 400 });
  }
  const nbLignes = code.split('\n').length;
  if (nbLignes < 5 || nbLignes > 40) {
    return NextResponse.json({ message: `L'extrait doit compter entre 5 et 40 lignes (actuellement : ${nbLignes}).` }, { status: 400 });
  }
  if (!Number.isInteger(ligneVulnerable) || ligneVulnerable < 1 || ligneVulnerable > nbLignes) {
    return NextResponse.json({ message: `Le numéro de la ligne vulnérable doit être compris entre 1 et ${nbLignes}.` }, { status: 400 });
  }
  if (indice.length < 10) {
    return NextResponse.json({ message: 'Rédigez un indice utile (10 caractères minimum).' }, { status: 400 });
  }
  if (explication.length < 20) {
    return NextResponse.json({ message: 'Rédigez l\'explication de la correction (20 caractères minimum).' }, { status: 400 });
  }

  type ResultatPublication =
    | { code: 200; slug: string }
    | { code: 503; slug: string };

  const resultat = await essayer<ResultatPublication>(
    async () => {
      // Slug public unique : titre + suffixe court aléatoire.
      let slug = slugifier(titre);
      for (let i = 0; i < 10; i++) {
        const candidat = i === 0 ? slug : `${slug}-${Math.random().toString(36).slice(2, 7)}`;
        const existe = await prisma.customChallenge.findUnique({ where: { slug: candidat } });
        if (!existe) {
          slug = candidat;
          break;
        }
        if (i === 9) slug = `${slug}-${Date.now().toString(36)}`;
      }

      const defi = await prisma.customChallenge.create({
        data: {
          slug,
          title: titre,
          authorId: session.userId,
          language: langage,
          code,
          vulnerableLine: ligneVulnerable,
          hint: indice,
          explanation: explication,
        },
      });
      return { code: 200 as const, slug: defi.slug };
    },
    { code: 503, slug: '' },
  );

  if (resultat.code === 503) {
    return NextResponse.json({ message: 'Base de données indisponible — défi non enregistré.' }, { status: 503 });
  }
  return NextResponse.json({ slug: resultat.slug, url: `/defi/${resultat.slug}`, message: 'Défi publié !' });
}
