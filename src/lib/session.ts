// Session JWT (jose) — module compatible Edge Runtime (middleware).
// Aucun import Prisma ou bcrypt ici : ce fichier est volontairement léger.

import { SignJWT, jwtVerify } from 'jose';

export const NOM_COOKIE_SESSION = 'faillelab_session';
export const DUREE_SESSION_SECONDES = 60 * 60 * 24 * 7; // 7 jours

export interface SessionUtilisateur {
  userId: string;
  email: string;
  name: string;
  role: 'USER' | 'ADMIN';
}

function secretOuErreur(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error('JWT_SECRET est manquante ou trop courte (16 caractères minimum).');
  }
  return new TextEncoder().encode(secret);
}

export async function signerSession(session: SessionUtilisateur): Promise<string> {
  return new SignJWT({ ...session })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setIssuer('faillelab')
    .setExpirationTime(`${DUREE_SESSION_SECONDES}s`)
    .sign(secretOuErreur());
}

export async function verifierSession(token: string | undefined): Promise<SessionUtilisateur | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretOuErreur(), { issuer: 'faillelab' });
    if (
      typeof payload.userId !== 'string' ||
      typeof payload.email !== 'string' ||
      typeof payload.name !== 'string'
    ) {
      return null;
    }
    return {
      userId: payload.userId,
      email: payload.email,
      name: payload.name,
      role: payload.role === 'ADMIN' ? 'ADMIN' : 'USER',
    };
  } catch {
    return null;
  }
}

/** Options du cookie HttpOnly durci. */
export const optionsCookieSession = {
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
  path: '/',
  maxAge: DUREE_SESSION_SECONDES,
};
