// POST /api/admin/operations/broadcast — diffusion d'un e-mail officiel
// HTML (Gmail SMTP / Nodemailer) aux membres ciblés :
//   cible = "TOUS" | "PRO" | "GRATUIT", mode = "apercu" | "envoyer".
// Le corps est échappé (anti-injection HTML) puis habillé du gabarit officiel
// FailleLab. L'aperçu retourne le nombre de destinataires + le rendu HTML ;
// l'envoi est journalisé dans SystemLog (ADMIN_ACTION).

import { NextRequest, NextResponse } from 'next/server';
import { exigerAdmin } from '@/lib/admin-guard';
import { prisma } from '@/lib/prisma';
import { logSystemEvent, obtenirIp } from '@/lib/logger';
import { envoyerDiffusionGroupe } from '@/lib/mail';
import { z } from 'zod';

export const maxDuration = 300; // vague d'envois séquentiels anti-throttling.

const schemaDiffusion = z
  .object({
    cible: z.enum(['TOUS', 'PRO', 'GRATUIT']),
    sujet: z.string().min(3).max(150),
    message: z.string().min(10).max(10000),
    mode: z.enum(['apercu', 'envoyer']),
  })
  .strict();

function echapperHtml(texte: string): string {
  return texte
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Corps HTML officiel : paragraphes échappés, liens cliquables détectés. */
function construireCorpsHtml(message: string, nomAdmin: string): string {
  const paragraphes = message
    .trim()
    .split(/\n{2,}/)
    .map((paragraphe) => echapperHtml(paragraphe).replace(/\n/g, '<br>'))
    .map((p) => `<p style="margin:0 0 14px;line-height:1.6">${p}</p>`)
    .join('');
  return `<h2 style="color:#111827;margin-top:0">Communication officielle FailleLab</h2>
     <div style="font-size:14px">${paragraphes}</div>
     <p style="color:#6B7280;font-size:12px;margin-top:24px;border-top:1px solid #E5E7EB;padding-top:12px">
       Message envoyé par l'équipe FailleLab (${nomAdmin}) — vous recevez cet e-mail car vous avez un compte sur faillelab.fr.
     </p>`;
}

async function selectionnerDestinataires(cible: 'TOUS' | 'PRO' | 'GRATUIT') {
  const maintenant = new Date();
  if (cible === 'PRO') {
    return prisma.user.findMany({
      where: {
        emailVerified: { not: null },
        OR: [
          { role: 'ADMIN' },
          { plan: 'TEAM' },
          { plan: 'PRO', proExpiresAt: { gt: maintenant } },
        ],
      },
      select: { email: true, name: true },
    });
  }
  if (cible === 'GRATUIT') {
    return prisma.user.findMany({
      where: {
        emailVerified: { not: null },
        plan: 'FREE',
      },
      select: { email: true, name: true },
    });
  }
  return prisma.user.findMany({
    where: { emailVerified: { not: null } },
    select: { email: true, name: true },
  });
}

export async function POST(requete: NextRequest) {
  const garde = await exigerAdmin(requete);
  if (garde.reponse) return garde.reponse;

  const analyse = schemaDiffusion.safeParse(await requete.json().catch(() => null));
  if (!analyse.success) {
    return NextResponse.json(
      { message: 'Requête invalide : cible, sujet (3-150 car.), message (10-10 000 car.) et mode requis.' },
      { status: 400 }
    );
  }
  const { cible, sujet, message, mode } = analyse.data;

  const destinataires = await selectionnerDestinataires(cible);
  const corpsHtml = construireCorpsHtml(message, garde.session!.name);

  if (mode === 'apercu') {
    return NextResponse.json({
      nombreDestinataires: destinataires.length,
      corpsHtml,
    });
  }

  if (destinataires.length === 0) {
    return NextResponse.json({ message: 'Aucun destinataire pour cette cible.' }, { status: 400 });
  }

  const resultat = await envoyerDiffusionGroupe(destinataires, `FailleLab — ${sujet}`, corpsHtml);
  const toutReussi = resultat.echecs === 0;

  await logSystemEvent({
    level: toutReussi ? 'ADMIN' : 'WARNING',
    category: 'ADMIN_ACTION',
    message: toutReussi
      ? `Diffusion « ${sujet} » envoyée à ${resultat.envoyes} membres (cible ${cible})`
      : `Diffusion « ${sujet} » partiellement envoyée : ${resultat.envoyes} succès, ${resultat.echecs} échecs (cible ${cible})`,
    actorEmail: garde.session!.email,
    ipAddress: obtenirIp(requete),
    metadata: {
      chemin: '/api/admin/operations/broadcast',
      cible,
      sujet,
      destinataires: destinataires.length,
      ...resultat,
    },
  });

  if (resultat.envoyes === 0 && resultat.simules === 0) {
    return NextResponse.json(
      { message: `Aucun e-mail envoyé (${resultat.echecs} échecs). Consultez les logs.` },
      { status: 500 }
    );
  }

  return NextResponse.json({
    ok: toutReussi || resultat.envoyes > 0,
    message: resultat.simules > 0
      ? `SMTP non configuré : ${resultat.simules} e-mails simulés (aucun envoi réel).`
      : `Diffusion terminée : ${resultat.envoyes} envoyés${resultat.echecs ? `, ${resultat.echecs} échecs` : ''}.`,
    ...resultat,
  });
}
