import { prisma } from "@/lib/prisma";
import { obtenirSession } from "@/lib/auth";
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

  const [lecons, progres] = await Promise.all([
    prisma.lesson.findMany({
      where: { isPublished: true },
      orderBy: { order: "asc" },
    }),
    prisma.userProgress.findMany({ where: { userId: session.userId } }),
  ]);

  const noeuds: NoeudLecon[] = lecons.map((lecon) => {
    const p = progres.find((x) => x.lessonId === lecon.id);
    return {
      id: lecon.id,
      slug: lecon.slug,
      title: lecon.title,
      category: lecon.category,
      difficulty: lecon.difficulty,
      xpReward: lecon.xpReward,
      estimatedMinutes: lecon.estimatedMinutes,
      order: lecon.order,
      terminee: p?.completed ?? false,
      demarree: Boolean(p && !p.completed),
      quizScore: p?.quizScore ?? null,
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

      <ArbreCompetences noeuds={noeuds} />
    </div>
  );
}
