// Lanceur résilient de `prisma db push`.
// Si la variable DATABASE_URL de l'environnement n'est pas PostgreSQL (par ex.
// un résidu SQLite d'un template d'environnement), la valeur du fichier .env
// du projet est utilisée à la place. Comportement identique en production.

import { readFileSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const url = process.env.DATABASE_URL ?? '';

function estPostgres(v) {
  return v.startsWith('postgresql://') || v.startsWith('postgres://');
}

if (!estPostgres(url) && existsSync('.env')) {
  const contenu = readFileSync('.env', 'utf8');
  const correspondance = contenu.match(/^DATABASE_URL="?([^"\r\n]+)"?/m);
  if (correspondance && estPostgres(correspondance[1])) {
    process.env.DATABASE_URL = correspondance[1];
    console.log('[db-push] DATABASE_URL non PostgreSQL remplacée par celle du .env du projet.');
  }
}

const resultat = spawnSync('npx', ['prisma', 'db', 'push', '--accept-data-loss'], {
  stdio: 'inherit',
  env: process.env,
  shell: process.platform === 'win32',
});

process.exit(resultat.status ?? 1);
