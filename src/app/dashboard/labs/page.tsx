import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { obtenirSession } from "@/lib/auth";
import { IconCircleCheck, IconClock, IconBolt, IconArrowRight, IconFlask } from "@tabler/icons-react";

export const metadata = { title: "Cours & Labs OWASP" };

const COULEUR_DIFFICULTE: Record<string, string> = {
  DEBUTANT: "text-success border-success/50 bg-success/10",
  INTERMEDIAIRE: "text-[#F59E0B] border-[#F59E0B]/50 bg-[#F59E0B]/10",
  AVANCE: "text-danger border-danger/50 bg-danger/10",
};

export default async function PageLabs() {
  const session = await obtenirSession();
  if (!session) return null;

  const [lecons, progres] = await Promise.all([
    prisma.lesson.findMany({
      where: { isPublished: true },
      orderBy: { order: "asc" },
      include: { _count: { select: { quizzes: true } } },
    }),
    prisma.userProgress.findMany({ where: { userId: session.userId } }),
  ]);

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Cours & Labs OWASP</h1>
        <p className="mt-2 text-sm text-muted-foreground max-w-2xl leading-relaxed">
          Chaque lab suit le cycle complet : attaque sur un faux site, analyse sous le capot,
          correction dans votre langage, quiz et fiche mémo. Le tuteur IA Groq vous accompagne à
          chaque étape.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {lecons.map((lecon) => {
          const p = progres.find((x) => x.lessonId === lecon.id);
          return (
            <Link
              key={lecon.id}
              href={`/dashboard/labs/${lecon.slug}`}
              className="group flex flex-col rounded-lg border border-border bg-surface p-5 hover:border-primary transition-colors"
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  {lecon.category}
                </span>
                <span className={`text-xs font-bold px-2 py-0.5 rounded border ${COULEUR_DIFFICULTE[lecon.difficulty] ?? ""}`}>
                  {lecon.difficulty.toLowerCase()}
                </span>
              </div>

              <div className="flex items-start gap-2">
                <IconFlask size={19} stroke={1.7} className="text-primary shrink-0 mt-0.5" />
                <h2 className="font-bold group-hover:text-primary transition-colors leading-snug">
                  {lecon.title}
                </h2>
              </div>
              <p className="mt-2 text-sm text-muted-foreground leading-relaxed flex-1">{lecon.summary}</p>

              <div className="mt-4 pt-3 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
                <span className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1">
                    <IconBolt size={13} stroke={1.8} />
                    +{lecon.xpReward} XP
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <IconClock size={13} stroke={1.8} />
                    {lecon.estimatedMinutes} min
                  </span>
                </span>
                {p?.completed ? (
                  <span className="inline-flex items-center gap-1 font-bold text-success">
                    <IconCircleCheck size={14} stroke={1.8} />
                    Terminé{p.quizScore !== null ? ` · ${p.quizScore}%` : ""}
                  </span>
                ) : p ? (
                  <span className="font-semibold text-primary">
                    Étape {p.currentStep}/5
                    <IconArrowRight size={13} stroke={2} className="inline ml-1" />
                  </span>
                ) : (
                  <span className="font-semibold text-primary">Commencer</span>
                )}
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
