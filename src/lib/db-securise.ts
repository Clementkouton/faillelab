// Exécution sûre des requêtes Prisma : en cas d'indisponibilité de la base
// (Neon inaccessible, cold-start, prévisualisation sans DATABASE_URL), chaque
// appel retourne une valeur de repli au lieu de faire planter la page.
// En production avec Neon configurée, la requête réelle est toujours utilisée.

import { prisma } from './prisma';

/** Exécute une opération DB et retourne `repli` si la base est injoignable. */
export async function essayer<T>(operation: () => Promise<T>, repli: T): Promise<T> {
  try {
    return await operation();
  } catch (erreur) {
    console.warn(
      '[db-securise] Base indisponible, valeur de repli utilisée :',
      erreur instanceof Error ? erreur.message : erreur,
    );
    return repli;
  }
}

export { prisma };
