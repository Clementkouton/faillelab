// Tuteur IA pédagogique (Groq) — route serveur sécurisée avec streaming.
// Le prompt système est strictement encadré : tuteur éthique, refuse d'aider
// à attaquer de vrais domaines externes, contexte limité aux labs FailleLab.

import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { obtenirSession } from '@/lib/auth';
import {
  construirePromptSysteme,
  promptRevueCorrectif,
  streamerReponse,
  type MessageChat,
} from '@/lib/groq';

export const maxDuration = 60;

export async function POST(requete: NextRequest) {
  const session = await obtenirSession();
  if (!session) {
    return new Response('Non authentifié.', { status: 401 });
  }

  try {
    const corps = await requete.json();
    const message: string = String(corps.message ?? '').slice(0, 4000);
    const leconSlug = corps.leconSlug ? String(corps.leconSlug) : undefined;
    const nomLecon = corps.nomLecon ? String(corps.nomLecon) : undefined;
    const etape = corps.etape ? String(corps.etape) : undefined;
    const langage = corps.langage ? String(corps.langage) : undefined;
    const payload = corps.payload ? String(corps.payload).slice(0, 2000) : undefined;
    const code = corps.code ? String(corps.code).slice(0, 6000) : undefined;

    // Contexte pédagogique issu de la base (mission + indices du lab).
    let mission: string | undefined;
    let categorie: string | undefined;
    if (leconSlug) {
      const lecon = await prisma.lesson.findUnique({
        where: { slug: leconSlug },
        select: { title: true, category: true, contentJson: true },
      });
      if (lecon) {
        categorie = lecon.category;
        const contenu = lecon.contentJson as { mission?: string };
        mission = contenu?.mission;
      }
    }

    const utilisateur = await prisma.user.findUnique({
      where: { id: session.userId },
      select: { preferredLang: true, rank: true },
    });

    const elementsContexte: string[] = [];
    if (nomLecon) elementsContexte.push(`Leçon en cours : « ${nomLecon} »${categorie ? ` (catégorie ${categorie})` : ''}.`);
    if (mission) elementsContexte.push(`Mission de l'élève : ${mission}`);
    if (etape) elementsContexte.push(`Étape du lab : ${etape}.`);
    if (langage) elementsContexte.push(`Langage choisi : ${langage}.`);
    if (utilisateur?.rank) elementsContexte.push(`Rang de l'élève : ${utilisateur.rank}.`);
    if (payload) elementsContexte.push(`Dernier payload saisi dans le simulateur :\n${payload}`);
    if (code) elementsContexte.push(`Code en cours d'édition dans l'éditeur :\n\`\`\`\n${code}\n\`\`\``);

    const messageContextualise = `${message}\n\n[Contexte FailleLab]\n${elementsContexte.join('\n') || 'Leçon générique.'}`;

    // Le code du lab est-il l'objet d'une vérification structurée ?
    const systeme = code && /vérifie|verifie|corrige|audit/i.test(message) && /correctif/i.test(message)
      ? `${construirePromptSysteme({ nomLecon, etape, langage })}\n\n${promptRevueCorrectif(langage ?? 'javascript')}`
      : construirePromptSysteme({ nomLecon, etape, langage });

    const messages: MessageChat[] = [
      { role: 'system', content: systeme },
      { role: 'user', content: messageContextualise },
    ];

    // Réponse en streaming (texte brut).
    const flux = new ReadableStream<Uint8Array>({
      async start(controleur) {
        const encodeur = new TextEncoder();
        try {
          for await (const morceau of streamerReponse(messages)) {
            controleur.enqueue(encodeur.encode(morceau));
          }
        } catch (erreur) {
          console.error('[api/assistant] erreur de flux :', erreur);
          controleur.enqueue(
            encodeur.encode('Le tuteur IA a rencontré une erreur. Réessayez dans un instant.')
          );
        } finally {
          controleur.close();
        }
      },
    });

    return new Response(flux, {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
      },
    });
  } catch (erreur) {
    console.error('[api/assistant]', erreur);
    return new Response('Erreur serveur du tuteur IA.', { status: 500 });
  }
}
