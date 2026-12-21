// Mot de passe oublié : génération d'un jeton de réinitialisation (1 h) + e-mail.

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { envoyerLienReinitialisation, smtpEstConfigure } from '@/lib/mail';
import crypto from 'crypto';

export async function POST(requete: NextRequest) {
  try {
    const corps = await requete.json();
    const email: string = String(corps.email ?? '').trim().toLowerCase();

    const utilisateur = await prisma.user.findUnique({ where: { email } });

    // Réponse volontairement identique que le compte existe ou non (anti-énumération).
    const message =
      'Si un compte existe pour cette adresse, un e-mail contenant un lien de réinitialisation (valable 1 heure) vient d’être envoyé.';

    if (utilisateur) {
      const jeton = crypto.randomBytes(32).toString('hex');
      await prisma.user.update({
        where: { id: utilisateur.id },
        data: { resetToken: jeton, resetTokenExpires: new Date(Date.now() + 60 * 60 * 1000) },
      });

      const resultatEnvoi = await envoyerLienReinitialisation(email, utilisateur.name, jeton);

      if (!smtpEstConfigure() || !resultatEnvoi.envoye) {
        // Mode démonstration : le lien est retourné pour permettre le test de bout en bout.
        return NextResponse.json({ ok: true, message, lienDemo: resultatEnvoi.lien });
      }
    }

    return NextResponse.json({ ok: true, message });
  } catch (erreur) {
    console.error('[api/auth/mot-de-passe-oublie]', erreur);
    return NextResponse.json({ message: 'Erreur serveur.' }, { status: 500 });
  }
}
