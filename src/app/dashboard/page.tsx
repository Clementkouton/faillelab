import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { obtenirSession, obtenirUtilisateur, rangPourXp, RANGS } from "@/lib/auth";
import { essayer } from "@/lib/db-securise";
import {
  IconFlask,
  IconBolt,
  IconFlame,
  IconTrophy,
  IconCircleCheck,
  IconArrowRight,
  IconCertificate,
  IconClock,
} from "@tabler/icons-react";

const COULEUR_DIFFICULTE: Record<string, string> = {
  DEBUTANT: "text-success",
  INTERMEDIAIRE: "text-[#F59E0B]",
  AVANCE: "text-danger",
};

export const metadata = { title: "Tableau de bord" };

export default async function PageDashboard() {
  const session = await obtenirSession();
  // Repli si la base est injoignable : profil dérivé de la session (preview,
  // cold-start Neon) au lieu d'un 500.
  const utilisateur = await essayer(() => obtenirUtilisateur(), null);
  if (!session) return null;

  const [lecons, progres, certificats, activite] = await Promise.all([
    essayer(
      () =>
        prisma.lesson.findMany({
          where: { isPublished: true },
          orderBy: { order: "asc" },
          select: { id: true, slug: true, title: true, category: true, difficulty: true, xpReward: true, estimatedMinutes: true },
        }),
      [] as { id: string; slug: string; title: string; category: string; difficulty: string; xpReward: number; estimatedMinutes: number }[],
    ),
    essayer(
      () => (utilisateur ? prisma.userProgress.findMany({ where: { userId: utilisateur.id } }) : Promise.resolve([] as Awaited<ReturnType<typeof prisma.userProgress.findMany>>)),
      [] as Awaited<ReturnType<typeof prisma.userProgress.findMany>>,
    ),
    essayer(
      () =>
        utilisateur
          ? prisma.certificate.findMany({
              where: { userId: utilisateur.id },
              orderBy: { issuedAt: "desc" },
              select: { title: true, certificateCode: true, issuedAt: true },
            })
          : Promise.resolve([] as { title: string; certificateCode: string; issuedAt: Date }[]),
      [] as { title: string; certificateCode: string; issuedAt: Date }[],
    ),
    essayer(
      () =>
        utilisateur
          ? prisma.userProgress.findMany({
              where: { userId: utilisateur.id },
              orderBy: { updatedAt: "desc" },
              take: 6,
              include: { lesson: { select: { title: true, slug: true, category: true } } },
            })
          : Promise.resolve([] as { id: string; completed: boolean; currentStep: number; quizScore: number | null; updatedAt: Date; lesson: { title: string; slug: string; category: string } }[]),
      [] as { id: string; completed: boolean; currentStep: number; quizScore: number | null; updatedAt: Date; lesson: { title: string; slug: string; category: string } }[],
    ),
  ]);

  const completees = progres.filter((p) => p.completed);
  const xp = utilisateur?.xp ?? 0;
  const rang = rangPourXp(xp);

  // Progression par catégorie OWASP
  const categories = Array.from(new Set(lecons.map((l) => l.category)));
  const progressionCategories = categories.map((categorie) => {
    const leconsCategorie = lecons.filter((l) => l.category === categorie);
    const finies = leconsCategorie.filter((l) => completees.some((p) => p.lessonId === l.id)).length;
    return {
      categorie,
      total: leconsCategorie.length,
      finies,
      pourcent: leconsCategorie.length ? Math.round((finies / leconsCategorie.length) * 100) : 0,
    };
  });

  // Prochaine leçon non terminée
  const prochaine = lecons.find((l) => !completees.some((p) => p.lessonId === l.id));

  const cartes = [
    {
      icone: IconFlask,
      label: "Modules complétés",
      valeur: `${completees.length}/${lecons.length}`,
      detail: "Parcours fondamental OWASP",
      couleur: "text-primary",
      fond: "bg-primary/10 border-primary/30",
    },
    {
      icone: IconBolt,
      label: "Points XP",
      valeur: `${xp}`,
      detail: rang.suivant ? `${rang.suivant.reste} XP avant ${rang.suivant.nom}` : "Rang maximal atteint",
      couleur: "text-[#F59E0B]",
      fond: "bg-[#F59E0B]/10 border-[#F59E0B]/30",
    },
    {
      icone: IconFlame,
      label: "Série de jours actifs",
      valeur: `${utilisateur?.streak ?? 0}`,
      detail: (utilisateur?.streak ?? 0) > 1 ? "Continuez comme ça !" : "Terminez un lab pour lancer la série",
      couleur: "text-danger",
      fond: "bg-danger/10 border-danger/30",
    },
    {
      icone: IconTrophy,
      label: "Rang actuel",
      valeur: utilisateur?.rank ?? rang.nom,
      detail: rang.suivant ? `Prochain : ${rang.suivant.nom}` : "Niveau maximum",
      couleur: "text-success",
      fond: "bg-success/10 border-success/30",
    },
  ];

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Bonjour, {(utilisateur?.name ?? session.name).split(" ")[0]} 👋
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Votre progression sur le parcours fondamental cybersécurité.
          </p>
        </div>
        {prochaine && (
          <Link
            href={`/dashboard/labs/${prochaine.slug}`}
            className="inline-flex items-center gap-2 bg-primary hover:bg-primary-hover text-white font-semibold px-5 py-2.5 rounded-md text-sm transition-colors"
          >
            Continuer : {prochaine.title}
            <IconArrowRight size={16} stroke={2} />
          </Link>
        )}
      </header>

      {/* Cartes statistiques */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Statistiques">
        {cartes.map(({ icone: Icone, label, valeur, detail, couleur, fond }) => (
          <div key={label} className="rounded-lg border border-border bg-surface p-5">
            <div className={`w-10 h-10 rounded-md border flex items-center justify-center mb-3 ${fond}`}>
              <Icone size={20} stroke={1.7} className={couleur} />
            </div>
            <p className="text-xs font-medium text-muted-foreground">{label}</p>
            <p className={`text-xl font-extrabold mt-0.5 ${couleur}`}>{valeur}</p>
            <p className="text-xs text-muted-foreground mt-1">{detail}</p>
          </div>
        ))}
      </section>

      {/* Progression par catégorie + échelle des rangs */}
      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-lg border border-border bg-surface p-6">
          <h2 className="font-bold mb-4">Progression par catégorie OWASP</h2>
          <div className="space-y-4">
            {progressionCategories.length === 0 && (
              <p className="text-sm text-muted-foreground">Aucune leçon publiée pour l&apos;instant (lancez npx prisma db seed).</p>
            )}
            {progressionCategories.map(({ categorie, total, finies, pourcent }) => (
              <div key={categorie}>
                <div className="flex items-center justify-between text-sm mb-1.5">
                  <span className="font-medium">{categorie}</span>
                  <span className="text-muted-foreground text-xs">
                    {finies}/{total}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-border overflow-hidden" aria-hidden="true">
                  <div className="h-full bg-primary" style={{ width: `${pourcent}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-lg border border-border bg-surface p-6">
          <h2 className="font-bold mb-4">Échelle des rangs</h2>
          <ol className="space-y-2.5">
            {RANGS.map((r, idx) => {
              const atteint = (utilisateur?.xp ?? 0) >= r.xpRequis;
              const actuel = r.nom === (utilisateur?.rank ?? rang.nom);
              return (
                <li key={r.nom} className="flex items-center gap-3 text-sm">
                  <span
                    className={`w-6 h-6 rounded-full border flex items-center justify-center text-[11px] font-bold ${
                      actuel
                        ? "bg-primary text-white border-primary"
                        : atteint
                          ? "bg-success/15 text-success border-success/40"
                          : "bg-border/40 text-muted-foreground border-border"
                    }`}
                    aria-hidden="true"
                  >
                    {idx + 1}
                  </span>
                  <span className={atteint ? "font-medium text-foreground" : "text-muted-foreground"}>{r.nom}</span>
                  <span className="ml-auto text-xs text-muted-foreground tabular-nums">{r.xpRequis} XP</span>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      {/* Fil d'activité + certificats */}
      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-lg border border-border bg-surface p-6">
          <h2 className="font-bold mb-4">Fil d&apos;activité récente</h2>
          {activite.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Aucune activité : lancez votre premier lab pour alimenter ce fil.
            </p>
          ) : (
            <ul className="space-y-3">
              {activite.map((p) => (
                <li key={p.id} className="flex items-start gap-3 text-sm">
                  <IconCircleCheck
                    size={17}
                    stroke={1.8}
                    className={p.completed ? "text-success shrink-0 mt-0.5" : "text-muted-foreground shrink-0 mt-0.5"}
                  />
                  <div className="min-w-0">
                    <p>
                      {p.completed ? "Terminé" : `En cours — étape ${p.currentStep}/5`} :{" "}
                      <Link href={`/dashboard/labs/${p.lesson.slug}`} className="font-medium text-primary hover:underline">
                        {p.lesson.title}
                      </Link>
                    </p>
                    <p className="text-xs text-muted-foreground flex items-center gap-2 mt-0.5">
                      <IconClock size={12} stroke={1.8} />
                      {new Date(p.updatedAt).toLocaleDateString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                      {p.quizScore !== null && <span>· Quiz : {p.quizScore}%</span>}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-lg border border-border bg-surface p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold">Mes certificats</h2>
            <Link href="/dashboard/certificats" className="text-xs font-semibold text-primary hover:underline">
              Gérer
            </Link>
          </div>
          {certificats.length === 0 ? (
            <p className="text-sm text-muted-foreground leading-relaxed">
              Terminez les 6 modules du parcours fondamental pour générer votre certificat officiel
              FailleLab, imprimable et vérifiable publiquement.
            </p>
          ) : (
            <ul className="space-y-3">
              {certificats.map((c) => (
                <li key={c.certificateCode} className="flex items-start gap-3 text-sm">
                  <IconCertificate size={17} stroke={1.8} className="text-success shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium">{c.title}</p>
                    <p className="text-xs text-muted-foreground">
                      Code {c.certificateCode} · {new Date(c.issuedAt).toLocaleDateString("fr-FR")}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Rappel labs */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-lg">Cours & Labs OWASP</h2>
          <Link href="/dashboard/labs" className="text-sm font-semibold text-primary hover:underline">
            Voir le catalogue
          </Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {lecons.map((lecon) => {
            const finie = completees.some((p) => p.lessonId === lecon.id);
            return (
              <Link
                key={lecon.id}
                href={`/dashboard/labs/${lecon.slug}`}
                className="group rounded-lg border border-border bg-surface p-4 hover:border-primary transition-colors"
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-semibold text-muted-foreground">{lecon.category}</span>
                  {finie ? (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-success">
                      <IconCircleCheck size={14} stroke={1.8} />
                      Terminé
                    </span>
                  ) : (
                    <span className={`text-xs font-bold ${COULEUR_DIFFICULTE[lecon.difficulty] ?? ""}`}>
                      {lecon.difficulty.toLowerCase()}
                    </span>
                  )}
                </div>
                <p className="font-semibold text-sm group-hover:text-primary transition-colors leading-snug">{lecon.title}</p>
                <p className="text-xs text-muted-foreground mt-1.5">+{lecon.xpReward} XP · {lecon.estimatedMinutes} min</p>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
