import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { obtenirSession, obtenirUtilisateur } from "@/lib/auth";
import MoteurLecon, { type LeconChargee } from "@/components/labs/moteur-lecon";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const lecon = await prisma.lesson.findUnique({ where: { slug }, select: { title: true } });
  return { title: lecon?.title ?? "Lab" };
}

export default async function PageLecon({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  const session = await obtenirSession();
  const utilisateur = await obtenirUtilisateur();
  if (!session || !utilisateur) return null;

  const lecon = await prisma.lesson.findUnique({
    where: { slug, isPublished: true },
    include: { quizzes: { select: { id: true, question: true, options: true, correctIndex: true, explanation: true } } },
  });
  if (!lecon) notFound();

  const progres = await prisma.userProgress.findUnique({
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
    content: lecon.contentJson as unknown as LeconChargee["content"],
    quiz: lecon.quizzes,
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
