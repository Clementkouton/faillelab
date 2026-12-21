// Arbre de compétences (serveur) : catalogue « DB + repli » — les 31 nœuds
// s'affichent même si le seed n'a pas encore été exécuté sur la base (Neon).
import { prisma } from "@/lib/prisma";
import { obtenirSession, obtenirUtilisateur, rangPourXp } from "@/lib/auth";
import { essayer } from "@/lib/db-securise";
import { chargerCatalogue } from "@/lib/catalogue-cours";
import ArbreCompetences, { type NoeudLecon } from "@/components/dashboard/arbre-competences";

export const metadata = { title: "Arbre de compétences" };

// Les 6 labs fondateurs de l'Académie — les 25 autres portent le badge PRO.
const SLUGS_FONDATEURS = new Set([
  "sqli-auth-bypass",
  "xss-reflected-stored",
  "csrf-bank-transfer",
  "idor-access-control",
  "weak-password-hashing",
  "llm-prompt-injection",
]);

export default async function PageArbreCompetences() {
  const session = await obtenirSession();
  if (!session) return null;

  const [lecons, progres, utilisateur] = await Promise.all([
    essayer(() => chargerCatalogue(), [] as Awaited<ReturnType<typeof chargerCatalogue>>),
    prisma.userProgress
      .findMany({
        where: { userId: session.userId },
        select: { lessonId: true, completed: true, currentStep: true },
      })
      .catch(() => []),
    essayer(() => obtenirUtilisateur(), null),
  ]);

  const rang = rangPourXp(utilisateur?.xp ?? 0);

  const noeuds: NoeudLecon[] = lecons.map((lecon) => {
    const p = lecon.id ? progres.find((x) => x.lessonId === lecon.id) : undefined;
    return {
      id: lecon.id ?? lecon.slug,
      slug: lecon.slug,
      title: lecon.title,
      category: lecon.category,
      difficulty: lecon.difficulty,
      xpReward: lecon.xpReward,
      estimatedMinutes: lecon.estimatedMinutes,
      order: lecon.order,
      summary: lecon.summary,
      terminee: p?.completed ?? false,
      demarree: Boolean(p && !p.completed),
      etape: p?.currentStep ?? null,
      fondateur: SLUGS_FONDATEURS.has(lecon.slug),
    };
  });

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Arbre de compétences</h1>
        <p className="mt-2 text-sm text-muted-foreground max-w-2xl leading-relaxed">
          5 branches, 31 nœuds : chaque lab terminé ouvre le suivant dans sa branche. Suivez
          l&apos;ordre du cursus ou explorez les branches déjà débloquées — votre spécialité
          se construit nœud après nœud.
        </p>
      </header>

      <ArbreCompetences
        noeuds={noeuds}
        rangActuel={rang.nom}
        rangSuivant={rang.suivant?.nom ?? null}
        xpUtilisateur={utilisateur?.xp ?? 0}
      />
    </div>
  );
}
