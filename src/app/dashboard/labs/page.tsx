// Académie — page des labs (serveur).
// Catalogue « DB + repli » : la grille affiche toujours les 31 labs, même si
// le seed n'a pas encore été exécuté sur la base de production (Neon).
import { prisma } from "@/lib/prisma";
import { obtenirSession } from "@/lib/auth";
import { chargerCatalogue } from "@/lib/catalogue-cours";
import ListeLabs from "./liste-labs";

export const metadata = { title: "Académie — Cours & Labs" };

export default async function PageLabs({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const session = await obtenirSession();
  if (!session) return null;

  const { q } = await searchParams;

  const [lecons, progres] = await Promise.all([
    chargerCatalogue(),
    prisma.userProgress
      .findMany({
        where: { userId: session.userId },
        select: { lessonId: true, currentStep: true, completed: true, quizScore: true },
      })
      .catch(() => []),
  ]);

  return (
    <ListeLabs
      lecons={lecons}
      progres={progres}
      rechercheInitiale={typeof q === "string" ? q : ""}
    />
  );
}
