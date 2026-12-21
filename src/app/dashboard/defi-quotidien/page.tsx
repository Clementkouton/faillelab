// Défi Quotidien en 3 minutes — page serveur : état du jour de l'utilisateur
// + défi déterministe, puis session chronométrée côté client.

import { prisma } from "@/lib/prisma";
import { obtenirSession } from "@/lib/auth";
import { essayer } from "@/lib/db-securise";
import { defiDuJour } from "@/lib/defi-quotidien";
import DefiQuotidien from "./defi-quotidien";

export const metadata = { title: "Défi Quotidien — 3 minutes" };

export default async function PageDefiQuotidien() {
  const session = await obtenirSession();
  if (!session) return null;

  const { set, index, total } = defiDuJour();

  const utilisateur = await essayer(
    () =>
      prisma.user.findUnique({
        where: { id: session.userId },
        select: { streak: true, lastDailyChallengeAt: true, xp: true, rank: true },
      }),
    null,
  );

  const dejaFaitAujourdHui = utilisateur?.lastDailyChallengeAt
    ? new Date(utilisateur.lastDailyChallengeAt).toDateString() === new Date().toDateString()
    : false;

  return (
    <DefiQuotidien
      defi={set}
      indexDuJour={index}
      tailleBanque={total}
      streak={utilisateur?.streak ?? 0}
      xp={utilisateur?.xp ?? 0}
      rang={utilisateur?.rank ?? "Script Kiddie"}
      dejaFait={dejaFaitAujourdHui}
    />
  );
}
