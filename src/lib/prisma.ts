// Client Prisma unique (singleton) + neutralisation d'une variable DATABASE_URL
// héritée du template d'environnement (SQLite) au profit du .env du projet.

import { PrismaClient } from '@prisma/client';

function resoudreUrlBaseDeDonnees(): string | undefined {
  const url = process.env.DATABASE_URL;

  // Aucun problème en production : l'URL est déjà PostgreSQL / Neon.
  if (!url || url.startsWith('postgresql://') || url.startsWith('postgres://')) {
    return url;
  }

  // Cas anormal (template sandbox : file:...) → on relit le .env du projet.
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const fs = require('node:fs') as typeof import('node:fs');
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const path = require('node:path') as typeof import('node:path');
    const chemin = path.join(process.cwd(), '.env');
    if (fs.existsSync(chemin)) {
      const contenu = fs.readFileSync(chemin, 'utf8');
      const ligne = contenu
        .split('\n')
        .find((l) => l.trim().startsWith('DATABASE_URL='));
      if (ligne) {
        const valeur = ligne.slice('DATABASE_URL='.length).trim().replace(/^"|"$/g, '');
        if (valeur.startsWith('postgresql://') || valeur.startsWith('postgres://')) {
          console.warn(
            '[prisma] DATABASE_URL héritée non PostgreSQL remplacée par celle du fichier .env du projet.'
          );
          return valeur;
        }
      }
    }
  } catch {
    // Silencieux : on garde l'URL d'origine.
  }
  return url;
}

const globalPourPrisma = globalThis as unknown as { prisma?: PrismaClient };

const urlBaseDeDonnees = resoudreUrlBaseDeDonnees();

// IMPORTANT : sans DATABASE_URL (ex. build Vercel avant configuration des
// variables d'environnement), on construit le client SANS surcharge
// datasources. Prisma lira alors env("DATABASE_URL") déclarée dans le schéma
// et l'erreur éventuelle ne sera levée qu'à la première requête — jamais
// pendant la collecte des pages au build (PrismaClientConstructorValidationError).
export const prisma =
  globalPourPrisma.prisma ??
  (urlBaseDeDonnees
    ? new PrismaClient({ datasources: { db: { url: urlBaseDeDonnees } } })
    : new PrismaClient());

if (process.env.NODE_ENV !== 'production') {
  globalPourPrisma.prisma = prisma;
}

export default prisma;
