// Programme Bug Bounty interne & Hall of Fame — page serveur : mes
// signalements, membres « Chasseur Éthique » (hallOfFame: true) et rôle admin.

import { prisma } from "@/lib/prisma";
import { obtenirSession } from "@/lib/auth";
import { essayer } from "@/lib/db-securise";
import PageBounty from "./page-bounty";

export const metadata = { title: "Bug Bounty & Hall of Fame" };

interface RapportSuivi {
  id: string;
  title: string;
  category: string;
  severity: string;
  status: string;
  createdAt: Date;
}

export default async function PageBugBounty() {
  const session = await obtenirSession();
  if (!session) return null;

  const [rapports, legendes] = await Promise.all([
    essayer<RapportSuivi[]>(
      () =>
        prisma.bugReport.findMany({
          where: { userId: session.userId },
          orderBy: { createdAt: "desc" },
          select: { id: true, title: true, category: true, severity: true, status: true, createdAt: true },
        }),
      [] as RapportSuivi[],
    ),
    essayer(
      () =>
        prisma.user.findMany({
          where: { hallOfFame: true },
          orderBy: { xp: "desc" },
          take: 24,
          select: { id: true, name: true, username: true, rank: true, xp: true },
        }),
      [] as { id: string; name: string; username: string | null; rank: string; xp: number }[],
    ),
  ]);

  return (
    <PageBounty
      isAdmin={session.role === "ADMIN"}
      rapports={rapports.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }))}
      legendes={legendes}
    />
  );
}
