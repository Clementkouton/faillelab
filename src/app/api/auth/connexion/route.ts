// Connexion : vérification bcrypt + compte vérifié, pose du cookie JWT HttpOnly.

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifierMotDePasse, accorderXp } from '@/lib/auth';
import { NOM_COOKIE_SESSION, optionsCookieSession, signerSession } from '@/lib/session';

export async function POST(requete: NextRequest) {
  try {
    const corps = await requete.json();
    const email: string = String(corps.email ?? '').trim().toLowerCase();
    const motDePasse: string = String(corps.motDePasse ?? '');

    if (!email || !motDePasse) {
      return NextResponse.json({ message: 'E-mail et mot de passe requis.' }, { status: 400 });
    }

    const utilisateur = await prisma.user.findUnique({ where: { email } });
    if (!utilisateur || !(await verifierMotDePasse(motDePasse, utilisateur.passwordHash))) {
      return NextResponse.json({ message: 'Identifiants incorrects.' }, { status: 401 });
    }

    if (!utilisateur.emailVerified) {
      return NextResponse.json(
        {
          message:
            'Compte non vérifié : consultez votre boîte mail et cliquez sur le lien de confirmation reçu à l’inscription.',
        },
        { status: 403 }
      );
    }

    const jeton = await signerSession({
      userId: utilisateur.id,
      email: utilisateur.email,
      name: utilisateur.name,
      role: utilisateur.role,
    });

    // Mise à jour de la série de jours actifs (sans gain d'XP).
    await accorderXp(utilisateur.id, 0);

    const reponse = NextResponse.json({
      ok: true,
      utilisateur: { id: utilisateur.id, nom: utilisateur.name, xp: utilisateur.xp, rang: utilisateur.rank },
    });
    reponse.cookies.set(NOM_COOKIE_SESSION, jeton, optionsCookieSession);
    return reponse;
  } catch (erreur) {
    console.error('[api/auth/connexion]', erreur);
    return NextResponse.json({ message: 'Erreur serveur pendant la connexion.' }, { status: 500 });
  }
}
