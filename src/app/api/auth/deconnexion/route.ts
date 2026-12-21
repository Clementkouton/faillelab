// Déconnexion : suppression du cookie de session.

import { NextResponse } from 'next/server';
import { NOM_COOKIE_SESSION } from '@/lib/session';

export async function POST() {
  const reponse = NextResponse.json({ ok: true });
  reponse.cookies.set(NOM_COOKIE_SESSION, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });
  return reponse;
}
