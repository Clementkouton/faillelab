import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { obtenirSession, obtenirUtilisateur } from "@/lib/auth";
import { chargerLeconComplete } from "@/lib/catalogue-cours";
import { estProActif, laboratoireGratuit, LABS_GRATUITS } from "@/lib/subscription";
import MoteurLecon, { type LeconChargee } from "@/components/labs/moteur-lecon";
import PaywallLab from "@/components/billing/paywall-lab";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  // Base d'abord, repli statique ensuite (le titre s'affiche même sans seed).
  const [leconDb, leconStatique] = await Promise.all([
    prisma.lesson.findUnique({ where: { slug }, select: { title: true } }).catch(() => null),
    chargerLeconComplete(slug),
  ]);
  return { title: leconDb?.title ?? leconStatique?.title ?? "Lab" };
}

export default async function PageLecon({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  const session = await obtenirSession();
  const utilisateur = await obtenirUtilisateur();
  if (!session || !utilisateur) return null;

  // Repli garanti : le lab s'ouvre même si le seed n'a pas encore été
  // exécuté sur la base de production (les 31 cours de prisma/data/).
  const lecon = await chargerLeconComplete(slug);
  if (!lecon) notFound();

  // Paywall doux : les 6 labs fondamentaux sont gratuits, les 25 autres
  // réservés PRO (les ADMIN voient tout). La fiche détaillée reste lisible
  // avec un encart de déblocage en 1 clic via Saspay.
  const accesAutorise = laboratoireGratuit(slug) || estProActif(utilisateur);
  if (!accesAutorise) {
    return (
      <PaywallLab
        lecon={{
          slug: lecon.slug,
          title: lecon.title,
          category: lecon.category,
          difficulty: lecon.difficulty,
          xpReward: lecon.xpReward,
          estimatedMinutes: lecon.estimatedMinutes,
          summary: lecon.summary,
        }}
        compteurGratuits={LABS_GRATUITS.size}
      />
    );
  }

  const progres = lecon.id.startsWith("statique-")
    ? null
    : await prisma.userProgress.findUnique({
        where: { userId_lessonId: { userId: session.userId, lessonId: lecon.id } },
      });

  const chargee: LeconChargee = {
    id: lecon.id,
    slug: lecon.slug,
    title: lecon.title,
    category: lecon.category,
    difficulty: lecon.difficulty,
    xpReward: lecon.xpReward,
    estimatedMinutes: lecon.estimatedMinutes,
    summary: lecon.summary,
    content: lecon.content as unknown as LeconChargee["content"],
    quiz: lecon.quiz,
  };

  const langageValide = (valeur: string): "nodejs" | "php" | "python" | "java" => {
    if (valeur === "php" || valeur === "python" || valeur === "java") return valeur;
    return "nodejs"; // javascript / typescript / valeur par défaut → Node.js
  };

  return (
    <MoteurLecon
      lecon={chargee}
      progressionInitiale={
        progres
          ? { currentStep: progres.currentStep, completed: progres.completed, quizScore: progres.quizScore }
          : null
      }
      langagePrefere={langageValide(utilisateur.preferredLang)}
    />
  );
}