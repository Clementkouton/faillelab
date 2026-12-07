// Simulateur de crise SOC en direct — page serveur : charge les scénarios
// déjà neutralisés par l'utilisateur pour l'indicateur « +150 XP déjà obtenu ».

import { prisma } from "@/lib/prisma";
import { obtenirSession } from "@/lib/auth";
import { essayer } from "@/lib/db-securise";
import SimulateurSoc from "./simulateur-soc";

export const metadata = { title: "Crise SOC Live" };

export default async function PageSocLive() {
  const session = await obtenirSession();
  if (!session) return null;

  const victoires = await essayer(
    () =>
      prisma.socVictory.findMany({
        where: { userId: session.userId },
        select: { scenarioId: true },
      }),
    [] as { scenarioId: string }[],
  );

  return <SimulateurSoc scenariosGagnes={victoires.map((v) => v.scenarioId)} />;
}
