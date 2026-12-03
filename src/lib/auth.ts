// Authentification côté serveur : hachage bcrypt, lecture de session,
// XP / rangs / série de jours (streak). Réservé au runtime Node.

import { cookies } from 'next/headers';
import bcrypt from 'bcryptjs';
import { prisma } from './prisma';
import { NOM_COOKIE_SESSION, verifierSession, type SessionUtilisateur } from './session';

export type { SessionUtilisateur };

// ---------- Mots de passe ----------

export async function hacherMotDePasse(motDePasse: string): Promise<string> {
  return bcrypt.hash(motDePasse, 12);
}

export async function verifierMotDePasse(motDePasse: string, hash: string): Promise<boolean> {
  return bcrypt.compare(motDePasse, hash);
}

// ---------- Session (server components / route handlers) ----------

export async function obtenirSession(): Promise<SessionUtilisateur | null> {
  const cookiesH = await cookies();
  const token = cookiesH.get(NOM_COOKIE_SESSION)?.value;
  return verifierSession(token);
}

export async function obtenirUtilisateur() {
  const session = await obtenirSession();
  if (!session) return null;
  return prisma.user.findUnique({ where: { id: session.userId } });
}

// ---------- XP, rangs, série ----------

export const RANGS: { nom: string; xpRequis: number }[] = [
  { nom: 'Script Kiddie', xpRequis: 0 },
  { nom: 'Apprenti Sécurité', xpRequis: 100 },
  { nom: 'Chasseur de Bugs', xpRequis: 300 },
  { nom: 'Gardien du Code', xpRequis: 600 },
  { nom: 'Architecte SecOps', xpRequis: 1000 },
];

export function rangPourXp(xp: number): { nom: string; index: number; suivant: { nom: string; reste: number } | null; progresPourcent: number } {
  let index = 0;
  for (let i = 0; i < RANGS.length; i++) {
    if (xp >= RANGS[i].xpRequis) index = i;
  }
  const actuel = RANGS[index];
  const suivant = RANGS[index + 1] ?? null;
  const progresPourcent = suivant
    ? Math.min(100, Math.round(((xp - actuel.xpRequis) / (suivant.xpRequis - actuel.xpRequis)) * 100))
    : 100;
  return {
    nom: actuel.nom,
    index,
    suivant: suivant ? { nom: suivant.nom, reste: suivant.xpRequis - xp } : null,
    progresPourcent,
  };
}

/** Applique les XP, recalcule le rang et met à jour la série de jours actifs. */
export async function accorderXp(userId: string, quantite: number) {
  const utilisateur = await prisma.user.findUnique({ where: { id: userId } });
  if (!utilisateur) return null;

  const maintenant = new Date();
  const dernierActif = utilisateur.lastActiveAt;

  let streak = utilisateur.streak;
  if (dernierActif) {
    const debutJour = new Date(dernierActif);
    debutJour.setHours(0, 0, 0, 0);
    const jours = Math.floor((maintenant.getTime() - debutJour.getTime()) / (1000 * 60 * 60 * 24));
    if (jours === 0) {
      // déjà actif aujourd'hui : la série ne bouge pas
    } else if (jours === 1) {
      streak += 1;
    } else {
      streak = 1;
    }
  } else {
    streak = 1;
  }

  const nouveauXp = Math.max(0, utilisateur.xp + quantite);
  const rang = rangPourXp(nouveauXp);

  const misAJour = await prisma.user.update({
    where: { id: userId },
    data: { xp: nouveauXp, rank: rang.nom, streak, lastActiveAt: maintenant },
  });

  return { utilisateur: misAJour, rang };
}

// ---------- Validation de mot de passe (partagée côté client via regex simples) ----------

export function motDePasseRobuste(motDePasse: string): boolean {
  return (
    motDePasse.length >= 8 &&
    /[a-z]/.test(motDePasse) &&
    /[A-Z]/.test(motDePasse) &&
    /[0-9]/.test(motDePasse)
  );
}
