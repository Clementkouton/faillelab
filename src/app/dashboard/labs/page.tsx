import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { obtenirSession } from "@/lib/auth";
import {
  IconCircleCheck,
  IconClock,
  IconBolt,
  IconArrowRight,
  IconFlask,
  IconCrown,
  IconRoute,
} from "@tabler/icons-react";

export const metadata = { title: "Académie — Cours & Labs" };

const COULEUR_DIFFICULTE: Record<string, string> = {
  DEBUTANT: "text-success border-success/50 bg-success/10",
  INTERMEDIAIRE: "text-[#F59E0B] border-[#F59E0B]/50 bg-[#F59E0B]/10",
  AVANCE: "text-danger border-danger/50 bg-danger/10",
};

// Les 6 labs fondateurs de l'Académie — les 25 autres portent le badge PRO.
const SLUGS_FONDATEURS = new Set([
  "sqli-auth-bypass",
  "xss-reflected-stored",
  "csrf-bank-transfer",
  "idor-access-control",
  "weak-password-hashing",
  "llm-prompt-injection",
]);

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

  // Regroupement par parcours, dans l'ordre du cursus (order asc).
  const parcours: { nom: string; numero: number; lecons: typeof lecons }[] = [];
  lecons.forEach((lecon) => {
    let branche = parcours.find((p) => p.nom === lecon.category);
    if (!branche) {
      branche = { nom: lecon.category, numero: parcours.length + 1, lecons: [] };
      parcours.push(branche);
    }
    branche.lecons.push(lecon);
  });

  const totalTermine = progres.filter((p) => p.completed).length;

  return (
    <div className="space-y-10">
      <header>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Académie — Cours &amp; Labs</h1>
        <p className="mt-2 text-sm text-muted-foreground max-w-2xl leading-relaxed">
          {lecons.length} labs répartis en {parcours.length} Parcours Métiers. Chaque lab suit le
          cycle complet : attaque sur un faux site, analyse sous le capot, correction dans votre
          langage, quiz et fiche mémo. Le tuteur IA Groq vous accompagne à chaque étape.
        </p>
        <p className="mt-3 inline-flex items-center gap-2 rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-muted-foreground">
          <IconRoute size={14} stroke={1.8} className="text-primary" />
          Progression globale : {totalTermine}/{lecons.length} labs terminés
        </p>
      </header>

      {parcours.map(({ nom, numero, lecons: labsDuParcours }) => {
        const termines = labsDuParcours.filter((l) =>
          progres.find((p) => p.lessonId === l.id)?.completed,
        ).length;
        const pourcent = labsDuParcours.length
          ? Math.round((termines / labsDuParcours.length) * 100)
          : 0;
        return (
          <section key={nom} aria-labelledby={`parcours-${numero}`}>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h2 id={`parcours-${numero}`} className="flex items-center gap-2.5 text-lg font-extrabold tracking-tight">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-primary text-sm font-bold text-white">
                  {numero}
                </span>
                {nom}
              </h2>
              <span className="inline-flex items-center gap-2 rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-muted-foreground">
                {termines}/{labsDuParcours.length} complété{termines > 1 ? "s" : ""}
                <span className="h-1.5 w-24 overflow-hidden rounded-full bg-border">
                  <span className="block h-full bg-primary" style={{ width: `${pourcent}%` }} />
                </span>
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {labsDuParcours.map((lecon) => {
                const p = progres.find((x) => x.lessonId === lecon.id);
                const estFondateur = SLUGS_FONDATEURS.has(lecon.slug);
                return (
                  <Link
                    key={lecon.id}
                    href={`/dashboard/labs/${lecon.slug}`}
                    className="group flex flex-col rounded-lg border border-border bg-surface p-5 hover:border-primary transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                        Lab {lecon.order} · {lecon.difficulty.toLowerCase()}
                      </span>
                      <span className="flex items-center gap-1.5">
                        {!estFondateur && (
                          <span className="inline-flex items-center gap-0.5 rounded border border-[#1769FF]/50 bg-[#1769FF]/10 px-1.5 py-0.5 text-[10px] font-bold text-[#1769FF]">
                            <IconCrown size={11} stroke={2} />
                            PRO
                          </span>
                        )}
                        <span
                          className={`text-xs font-bold px-2 py-0.5 rounded border ${COULEUR_DIFFICULTE[lecon.difficulty] ?? ""}`}
                        >
                          {lecon.difficulty.toLowerCase()}
                        </span>
                      </span>
                    </div>

                    <div className="flex items-start gap-2">
                      <IconFlask size={19} stroke={1.7} className="text-primary shrink-0 mt-0.5" />
                      <h3 className="font-bold group-hover:text-primary transition-colors leading-snug">
                        {lecon.title}
                      </h3>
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
          </section>
        );
      })}
    </div>
  );
}
