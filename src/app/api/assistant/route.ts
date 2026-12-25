// Tuteur IA pédagogique (Groq) — route serveur sécurisée avec streaming.
// Le prompt système est strictement encadré : tuteur éthique, refuse d'aider
// à attaquer de vrais domaines externes, contexte limité aux labs FailleLab.

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { obtenirSession } from '@/lib/auth';
import { consommerQuotaIa } from '@/lib/subscription';
import { blinderUserCode, MAX_ENTREE_PROMPT, type MessageChat } from '@/lib/groq';
import { construirePromptSysteme, promptRevueCorrectif, streamerReponse } from '@/lib/groq';
import { logSystemEvent, obtenirIp } from '@/lib/logger';
import { z } from 'zod';

export const maxDuration = 60;

// Blindage entrées (skill appsec-audit §3/§6) : Zod côté serveur, troncature
// stricte de tout texte utilisateur avant qu'il n'atteigne le prompt Groq.
const tronquer = (max: number) => z.string().transform((s) => s.slice(0, max));

const schemaAssistant = z.object({
  message: tronquer(MAX_ENTREE_PROMPT),
  leconSlug: tronquer(200).optional(),
  nomLecon: tronquer(200).optional(),
  etape: tronquer(200).optional(),
  langage: tronquer(50).optional(),
  payload: tronquer(2000).optional(),
  code: tronquer(MAX_ENTREE_PROMPT).optional(),
});

export async function POST(requete: NextRequest) {
  const session = await obtenirSession();
  if (!session) {
    return new Response('Non authentifié.', { status: 401 });
  }

  // Quota IA Groq : limite du plan gratuit pilotée à chaud (SystemConfig),
  // illimité pour PRO. Coupe-circuit d'urgence si l'admin désactive l'IA.
  const quota = await consommerQuotaIa(session.userId);
  if (quota.desactive) {
    await logSystemEvent({
      level: 'WARNING',
      category: 'AI_GROQ',
      message: `Requête assistant refusée — assistant IA désactivé (coupe-circuit admin) : ${session.email}`,
      actorEmail: session.email,
      ipAddress: obtenirIp(requete),
    });
    return NextResponse.json(
      {
        message:
          'Le tuteur IA est temporairement désactivé par un administrateur. Réessayez plus tard.',
        iaDesactivee: true,
      },
      { status: 503 }
    );
  }
  if (!quota.autorise) {
    await logSystemEvent({
      level: 'WARNING',
      category: 'AI_GROQ',
      message: `Quota IA gratuit atteint : ${session.email} (${quota.utilise}/${quota.limite} requêtes du jour)`,
      actorEmail: session.email,
      ipAddress: obtenirIp(requete),
      metadata: { utilise: quota.utilise, limite: quota.limite },
    });
    return NextResponse.json(
      {
        message: `Quota IA gratuit atteint (${quota.limite} requêtes par jour). Passez à FailleLab PRO pour un tuteur IA illimité.`,
        quotaAtteint: true,
        utilise: quota.utilise,
        limite: quota.limite,
      },
      { status: 429 }
    );
  }

  try {
    const analyse = schemaAssistant.safeParse(await requete.json());
    if (!analyse.success) {
      return NextResponse.json({ message: 'Requête invalide : « message » (texte) est requis.' }, { status: 400 });
    }
    const corps = analyse.data;
    const message = corps.message;
    const leconSlug = corps.leconSlug;
    const nomLecon = corps.nomLecon;
    const etape = corps.etape;
    const langage = corps.langage;
    const payload = corps.payload;
    const code = corps.code;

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
    if (payload) elementsContexte.push(`Dernier payload saisi dans le simulateur :\n<user_code>\n${blinderUserCode(payload)}\n</user_code>`);
    if (code) elementsContexte.push(`Code en cours d'édition dans l'éditeur :\n<user_code>\n${blinderUserCode(code)}\n</user_code>`);

    // Anti-prompt injection (skill appsec-audit §3) : la question de l'élève
    // et tout son contexte sont encadrés comme données non fiables.
    const messageContextualise = `<user_code>\n${blinderUserCode(message)}\n</user_code>\n\n[Contexte FailleLab]\n${elementsContexte.join('\n') || 'Leçon générique.'}`;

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
          await logSystemEvent({
            level: 'ERROR',
            category: 'AI_GROQ',
            message: 'Erreur du flux Groq pendant une session de tutorat.',
            actorEmail: session.email,
            ipAddress: obtenirIp(requete),
            metadata: { detail: erreur instanceof Error ? erreur.message : String(erreur) },
          });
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
