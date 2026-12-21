// Auditeur de Code IA : analyse d'un extrait soumis, rapport en streaming
// (sévérité Critique / Élevée / Moyenne + version corrigée) et sauvegarde
// de l'historique dans Neon.

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { obtenirSession } from '@/lib/auth';
import { construirePromptSysteme, promptAuditeur, streamerReponse, type MessageChat } from '@/lib/groq';

export const maxDuration = 60;

const LANGAGES = new Set(['javascript', 'typescript', 'php', 'python', 'java', 'sql', 'html']);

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
    const corps = await requete.json();
    const code: string = String(corps.code ?? '').slice(0, 12000);
    const langage: string = LANGAGES.has(String(corps.langage)) ? String(corps.langage) : 'javascript';

    if (code.trim().length < 10) {
      return NextResponse.json({ message: 'Collez un extrait de code d’au moins quelques lignes à auditer.' }, { status: 400 });
    }

    const messages: MessageChat[] = [
      { role: 'system', content: `${construirePromptSysteme({})}\n\n${promptAuditeur(langage)}` },
      {
        role: 'user',
        content: `Audite ce code ${langage} pour une application web en production :\n\n\`\`\`\n${code}\n\`\`\``,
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
                vulnerableCode: code,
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
