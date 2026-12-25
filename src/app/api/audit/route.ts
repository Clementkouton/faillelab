// Auditeur de Code IA : analyse d'un extrait soumis, rapport en streaming
// (sévérité Critique / Élevée / Moyenne + version corrigée) et sauvegarde
// de l'historique dans Neon.

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { obtenirSession } from '@/lib/auth';
import { consommerQuotaIa } from '@/lib/subscription';
import { blinderUserCode, construirePromptSysteme, MAX_ENTREE_PROMPT, promptAuditeur, streamerReponse, type MessageChat } from '@/lib/groq';
import { logSystemEvent, obtenirIp } from '@/lib/logger';
import { z } from 'zod';

export const maxDuration = 60;

const LANGAGES = ['javascript', 'typescript', 'php', 'python', 'java', 'sql', 'html'] as const;

// Blindage entrées (skill appsec-audit §3/§6) : Zod + troncature à 4 000
// caractères de l'extrait soumis avant l'appel Groq (anti-abus & coûts).
const schemaAudit = z.object({
  code: z.string().transform((s) => blinderUserCode(s).slice(0, MAX_ENTREE_PROMPT)),
  langage: z.enum(LANGAGES).default('javascript'),
});

// Historique des audits de l'utilisateur (10 derniers).
export async function GET() {
  const session = await obtenirSession();
  if (!session) {
    return NextResponse.json({ message: 'Non authentifié.' }, { status: 401 });
  }

  const audits = await prisma.auditHistory.findMany({
    where: { userId: session.userId },
    orderBy: { createdAt: 'desc' },
    take: 10,
    select: {
      id: true,
      language: true,
      vulnerableCode: true,
      aiReport: true,
      fixedCode: true,
      createdAt: true,
    },
  });

  return NextResponse.json({ audits });
}

export async function POST(requete: NextRequest) {
  const session = await obtenirSession();
  if (!session) {
    return NextResponse.json({ message: 'Non authentifié.' }, { status: 401 });
  }

  try {
    const analyse = schemaAudit.safeParse(await requete.json());
    if (!analyse.success) {
      return NextResponse.json({ message: 'Requête invalide : « code » (texte) est requis.' }, { status: 400 });
    }
    const { code, langage } = analyse.data;

    if (code.trim().length < 10) {
      return NextResponse.json({ message: 'Collez un extrait de code d’au moins quelques lignes à auditer.' }, { status: 400 });
    }

    // Quota IA Groq : limite pilotée à chaud (SystemConfig), illimité pour PRO.
    const quota = await consommerQuotaIa(session.userId);
    if (quota.desactive) {
      await logSystemEvent({
        level: 'WARNING',
        category: 'AI_GROQ',
        message: `Audit refusé — assistant IA désactivé (coupe-circuit admin) : ${session.email}`,
        actorEmail: session.email,
        ipAddress: obtenirIp(requete),
      });
      return NextResponse.json(
        {
          message: 'L\'auditeur IA est temporairement désactivé par un administrateur.',
          iaDesactivee: true,
        },
        { status: 503 }
      );
    }
    if (!quota.autorise) {
      await logSystemEvent({
        level: 'WARNING',
        category: 'AI_GROQ',
        message: `Quota IA gratuit atteint (auditeur) : ${session.email} (${quota.utilise}/${quota.limite})`,
        actorEmail: session.email,
        ipAddress: obtenirIp(requete),
      });
      return NextResponse.json(
        {
          message: `Quota IA gratuit atteint (${quota.limite} requêtes par jour). Passez à FailleLab PRO pour un auditeur IA illimité.`,
          quotaAtteint: true,
          utilise: quota.utilise,
          limite: quota.limite,
        },
        { status: 429 }
      );
    }

    const messages: MessageChat[] = [
      { role: 'system', content: `${construirePromptSysteme({})}\n\n${promptAuditeur(langage)}` },
      {
        role: 'user',
        // Anti-prompt injection : l'extrait soumis est une DONNÉE non fiable,
        // encadrée par des balises <user_code> (cf. règles du tuteur).
        content: `Audite ce code ${langage} pour une application web en production :\n\n<user_code>\n${code}\n</user_code>`,
      },
    ];

    // Collecte du rapport complet pour l'historique, pendant le streaming.
    let rapportComplet = '';
    const flux = new ReadableStream<Uint8Array>({
      async start(controleur) {
        const encodeur = new TextEncoder();
        try {
          for await (const morceau of streamerReponse(messages)) {
            rapportComplet += morceau;
            controleur.enqueue(encodeur.encode(morceau));
          }
        } catch (erreur) {
          console.error('[api/audit] erreur de flux :', erreur);
          controleur.enqueue(encodeur.encode("L'auditeur IA a rencontré une erreur. Réessayez."));
        } finally {
          controleur.close();
          // Historique persisté après la fin du flux.
          try {
            const sectionCorrigee = rapportComplet.split(/##\s*Code corrig[ée]/i)[1] ?? '';
            await prisma.auditHistory.create({
              data: {
                userId: session.userId,
                language: langage,
                vulnerableCode: code.slice(0, 4000),
                aiReport: rapportComplet.slice(0, 20000),
                fixedCode: sectionCorrigee.slice(0, 12000).trim(),
              },
            });
          } catch (e) {
            console.error('[api/audit] sauvegarde historique :', e);
          }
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
    console.error('[api/audit]', erreur);
    return NextResponse.json({ message: 'Erreur serveur de l’auditeur.' }, { status: 500 });
  }
}
