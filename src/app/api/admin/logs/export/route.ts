// GET /api/admin/logs/export?format=json|csv — export du journal d'audit
// (même filtres que la console). Réponse en pièce jointe téléchargeable.

import { NextRequest, NextResponse } from 'next/server';
import { exigerAdmin } from '@/lib/admin-guard';
import { prisma } from '@/lib/prisma';
import { logSystemEvent, obtenirIp } from '@/lib/logger';

function echapperCsv(valeur: unknown): string {
  const texte = valeur === null || valeur === undefined ? '' : String(valeur);
  return `"${texte.replace(/"/g, '""').replace(/\r?\n/g, ' ')}"`;
}

export async function GET(requete: NextRequest) {
  const garde = await exigerAdmin(requete);
  if (garde.reponse) return garde.reponse;

  const params = requete.nextUrl.searchParams;
  const format = params.get('format') === 'csv' ? 'csv' : 'json';
  const niveau = params.get('niveau') ?? '';
  const categorie = params.get('categorie') ?? '';
  const recherche = params.get('q')?.trim() ?? '';
  const limite = Math.min(Math.max(Number(params.get('limite')) || 5000, 1), 20000);

  const where: Record<string, unknown> = {};
  if (niveau) where.level = niveau;
  if (categorie) where.category = categorie;
  if (recherche) {
    where.OR = [
      { message: { contains: recherche, mode: 'insensitive' } },
      { actorEmail: { contains: recherche, mode: 'insensitive' } },
      { ipAddress: { contains: recherche } },
    ];
  }

  const logs = await prisma.systemLog.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    take: limite,
  });

  const horodatage = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
  const nomFichier = `faillelab-logs-${horodatage}.${format}`;

  await logSystemEvent({
    level: 'ADMIN',
    category: 'ADMIN_ACTION',
    message: `Export du journal d'audit (${format}, ${logs.length} entrées)`,
    actorEmail: garde.session!.email,
    ipAddress: obtenirIp(requete),
    metadata: { chemin: '/api/admin/logs/export', format, entrees: logs.length },
  });

  if (format === 'csv') {
    const entete = 'horodatage;niveau;categorie;message;acteur;ip;metadata';
    const lignes = logs.map((l) =>
      [
        l.createdAt.toISOString(),
        l.level,
        l.category,
        echapperCsv(l.message),
        echapperCsv(l.actorEmail),
        echapperCsv(l.ipAddress),
        echapperCsv(l.metadata ? JSON.stringify(l.metadata) : ''),
      ].join(';')
    );
    const csv = `\uFEFF${entete}\n${lignes.join('\n')}`;
    return new Response(csv, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${nomFichier}"`,
      },
    });
  }

  const json = JSON.stringify(
    logs.map((l) => ({
      horodatage: l.createdAt.toISOString(),
      niveau: l.level,
      categorie: l.category,
      message: l.message,
      acteur: l.actorEmail,
      ip: l.ipAddress,
      metadata: l.metadata,
    })),
    null,
    2
  );
  return new Response(json, {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="${nomFichier}"`,
    },
  });
}
