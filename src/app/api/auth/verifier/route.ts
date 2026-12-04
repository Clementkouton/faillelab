// Vérification d'e-mail : GET /api/auth/verifier?token=… → marque le compte vérifié
// puis redirige vers la page de connexion avec un message de confirmation.

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(requete: NextRequest) {
  const token = requete.nextUrl.searchParams.get('token');
  const urlApp = process.env.NEXT_PUBLIC_APP_URL ?? requete.nextUrl.origin;

  if (!token) {
    return NextResponse.redirect(`${urlApp}/connexion`);
  }

  const utilisateur = await prisma.user.findUnique({ where: { verificationToken: token } });

  if (!utilisateur || utilisateur.emailVerified) {
    return NextResponse.redirect(`${urlApp}/connexion?verification=expire`);
  }

  await prisma.user.update({
    where: { id: utilisateur.id },
    data: { emailVerified: new Date(), verificationToken: null },
  });

  return NextResponse.redirect(`${urlApp}/connexion?verification=ok`);
}
