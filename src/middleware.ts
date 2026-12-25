// Middleware FailleLab — protection stricte des routes /dashboard/* et
// redirection des utilisateurs connectés hors des pages d'authentification.

import { NextRequest, NextResponse } from 'next/server';
import { NOM_COOKIE_SESSION, verifierSession } from '@/lib/session';

const ROUTES_DASHBOARD = ['/dashboard'];
const ROUTES_AUTH = ['/connexion', '/inscription', '/mot-de-passe-oublie', '/reinitialiser'];

export async function middleware(requete: NextRequest) {
  const { chemin } = { chemin: requete.nextUrl.pathname };

  const token = requete.cookies.get(NOM_COOKIE_SESSION)?.value;
  const session = await verifierSession(token);

  const estDashboard = ROUTES_DASHBOARD.some(
    (route) => chemin === route || chemin.startsWith(route + '/')
  );
  const estAuth = ROUTES_AUTH.some(
    (route) => chemin === route || chemin.startsWith(route + '/')
  );

  if (estDashboard && !session) {
    const url = requete.nextUrl.clone();
    url.pathname = '/connexion';
    url.searchParams.set('redirection', chemin);
    return NextResponse.redirect(url);
  }

  // Protection stricte du panneau d'administration : le rôle ADMIN du JWT
  // est vérifié dès le middleware (défense en profondeur, le layout serveur
  // et chaque route /api/admin/** revérifient indépendamment).
  if (
    session &&
    (chemin === '/dashboard/admin' || chemin.startsWith('/dashboard/admin/')) &&
    session.role !== 'ADMIN'
  ) {
    const url = requete.nextUrl.clone();
    url.pathname = '/dashboard';
    url.search = '';
    return NextResponse.redirect(url);
  }

  if (estAuth && session && chemin !== '/reinitialiser') {
    const url = requete.nextUrl.clone();
    url.pathname = '/dashboard';
    url.search = '';
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/dashboard/:path*', '/connexion', '/inscription', '/mot-de-passe-oublie', '/reinitialiser/:path*'],
};
