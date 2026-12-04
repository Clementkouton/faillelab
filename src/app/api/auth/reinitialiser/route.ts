// Réinitialisation de mot de passe : validation du jeton + expiration, nouveau hash bcrypt.

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { hacherMotDePasse } from '@/lib/auth';

export async function POST(requete: NextRequest) {
  try {
    const corps = await requete.json();
    const token: string = String(corps.token ?? '');
    const motDePasse: string = String(corps.motDePasse ?? '');

    if (!token) {
      return NextResponse.json({ message: 'Jeton de réinitialisation manquant.' }, { status: 400 });
    }
    if (
      motDePasse.length < 8 ||
      !/[A-Z]/.test(motDePasse) ||
      !/[a-z]/.test(motDePasse) ||
      !/[0-9]/.test(motDePasse)
    ) {
      return NextResponse.json(
        { message: 'Mot de passe trop faible : 8 caractères minimum, avec majuscule, minuscule et chiffre.' },
        { status: 400 }
      );
    }

    const utilisateur = await prisma.user.findUnique({ where: { resetToken: token } });

    if (!utilisateur || !utilisateur.resetTokenExpires || utilisateur.resetTokenExpires < new Date()) {
      return NextResponse.json(
        { message: 'Lien invalide ou expiré. Demandez un nouveau lien de réinitialisation.' },
        { status: 400 }
      );
    }

    const passwordHash = await hacherMotDePasse(motDePasse);
    await prisma.user.update({
      where: { id: utilisateur.id },
      data: { passwordHash, resetToken: null, resetTokenExpires: null },
    });

    return NextResponse.json({ ok: true, message: 'Mot de passe réinitialisé avec succès.' });
  } catch (erreur) {
    console.error('[api/auth/reinitialiser]', erreur);
    return NextResponse.json({ message: 'Erreur serveur pendant la réinitialisation.' }, { status: 500 });
  }
}
