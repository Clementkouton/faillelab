// Analyse IA des dépendances : POST { json } → rapport structuré.
// Groq (llama-3.3-70b-versatile, JSON mode) si la clé est configurée,
// sinon repli déterministe sur la base de connaissances locale (CVE réelles).

import { NextRequest, NextResponse } from 'next/server';
import { obtenirSession } from '@/lib/auth';
import {
  extraireDependances,
  analyserLocalement,
  promptAnalyseDeps,
  parseRapportGroq,
} from '@/lib/analyse-deps';

export const maxDuration = 60;

export async function POST(requete: NextRequest) {
  const session = await obtenirSession();
  if (!session) {
    return NextResponse.json({ message: 'Non authentifié.' }, { status: 401 });
  }

  const corps = await requete.json().catch(() => ({}) as Record<string, unknown>);
  const texte = String(corps.json ?? '').slice(0, 20000);

  const extraction = extraireDependances(texte);
  if (!extraction) {
    return NextResponse.json(
      { message: 'JSON invalide — vérifiez la syntaxe (virgules, guillemets) et la présence de "dependencies" / "require".' },
      { status: 400 },
    );
  }

  // ------- 1) Groq en JSON structuré quand la clé est disponible -------
  if (process.env.GROQ_API_KEY) {
    try {
      const { default: Groq } = await import('groq-sdk');
      const client = new Groq({ apiKey: process.env.GROQ_API_KEY });
      const completion = await client.chat.completions.create({
        model: process.env.GROQ_MODEL ?? 'llama-3.3-70b-versatile',
        messages: [
          {
            role: 'system',
            content:
              'Tu es un moteur SCA (Software Composition Analysis). Tu réponds UNIQUEMENT avec un objet JSON valide, sans texte autour, sans markdown.',
          },
          { role: 'user', content: promptAnalyseDeps(extraction.nom, extraction.deps) },
        ],
        temperature: 0.1,
        max_tokens: 3000,
        response_format: { type: 'json_object' },
      });
      const brut = completion.choices[0]?.message?.content ?? '';
      const rapport = parseRapportGroq(brut);
      if (rapport) {
        return NextResponse.json({ ...rapport, format: extraction.format, nomProjet: extraction.nom });
      }
      // JSON non parsable → on retombe sur l'analyse locale.
    } catch (erreur) {
      console.error('[deps] Échec Groq, repli local :', erreur instanceof Error ? erreur.message : erreur);
    }
  }

  // ------- 2) Repli hors-ligne déterministe -------
  const rapport = analyserLocalement(extraction.deps);
  return NextResponse.json({ ...rapport, format: extraction.format, nomProjet: extraction.nom });
}
