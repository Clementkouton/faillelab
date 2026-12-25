// GET    /api/admin/logs — console de logs filtrable (niveau, catégorie, recherche).
// DELETE /api/admin/logs — purge des entrées de plus de 30 jours.
// Réservé ADMIN ; la purge est journalisée (ADMIN_ACTION).

import { NextRequest, NextResponse } from 'next/server';
import { exigerAdmin } from '@/lib/admin-guard';
import { prisma } from '@/lib/prisma';
import { logSystemEvent, obtenirIp } from '@/lib/logger';

const NIVEAUX = ['INFO', 'WARNING', 'ERROR', 'SECURITY', 'ADMIN'] as const;
const CATEGORIES = ['AUTH', 'BILLING_SASPAY', 'AI_GROQ', 'ADMIN_ACTION', 'SYSTEM'] as const;

export async function GET(requete: NextRequest) {
  const garde = await exigerAdmin(requete);
  if (garde.reponse) return garde.reponse;

  const params = requete.nextUrl.searchParams;
  const niveau = params.get('niveau') ?? '';
  const categorie = params.get('categorie') ?? '';
  const recherche = params.get('q')?.trim() ?? '';
  const limite = Math.min(Math.max(Number(params.get('limite')) || 100, 1), 500);
  const page = Math.max(Number(params.get('page')) || 1, 1);

  const where: Record<string, unknown> = {};
  if (NIVEAUX.includes(niveau as (typeof NIVEAUX)[number])) where.level = niveau;
  if (CATEGORIES.includes(categorie as (typeof CATEGORIES)[number])) where.category = categorie;
  if (recherche) {
    where.OR = [
      { message: { contains: recherche, mode: 'insensitive' } },
      { actorEmail: { contains: recherche, mode: 'insensitive' } },
      { ipAddress: { contains: recherche } },
    ];
  }

  const [logs, total, parNiveau] = await Promise.all([
    prisma.systemLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: limite,
      skip: (page - 1) * limite,
    }),
    prisma.systemLog.count({ where }),
    // Répartition globale par niveau (badges de compteurs de la console).
    prisma.systemLog.groupBy({ by: ['level'], _count: { _all: true } }),
  ]);

  return NextResponse.json({
    logs: logs.map((l) => ({
      id: l.id,
      level: l.level,
      category: l.category,
      message: l.message,
      actorEmail: l.actorEmail,
      ipAddress: l.ipAddress,
      metadata: l.metadata,
      createdAt: l.createdAt.toISOString(),
    })),
    total,
    page,
    limite,
    compteurs: parNiveau.map((g) => ({ level: g.level, total: g._count._all })),
  });
}

export async function DELETE(requete: NextRequest) {
  const garde = await exigerAdmin(requete);
  if (garde.reponse) return garde.reponse;

  const jours = Math.min(Math.max(Number(requete.nextUrl.searchParams.get('jours')) || 30, 1), 365);
  const seuil = new Date(Date.now() - jours * 24 * 60 * 60 * 1000);

  const resultat = await prisma.systemLog.deleteMany({ where: { createdAt: { lt: seuil } } });

  await logSystemEvent({
    level: 'ADMIN',
    category: 'ADMIN_ACTION',
    message: `Purge des SystemLog antérieurs à ${jours} jours — ${resultat.count} entrées supprimées`,
    actorEmail: garde.session!.email,
    ipAddress: obtenirIp(requete),
    metadata: { chemin: '/api/admin/logs', jours, supprimees: resultat.count },
  });

  return NextResponse.json({ supprimees: resultat.count, seuil: seuil.toISOString() });
}
