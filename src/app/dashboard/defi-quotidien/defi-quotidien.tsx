"use client";

// Défi Quotidien (style Duolingo) :
// - Écran d'accueil : série de jours (flamme), statut du jour, compte à
//   rebours jusqu'à minuit, bouton « Lancer le chrono (3:00) ».
// - Session chronométrée (180 s) : 2 QCM + 1 chasse à la ligne vulnérable,
//   correction immédiate, chrono rouge sous 30 s.
// - Validation serveur via POST /api/daily-challenge/complete (+50 XP).

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import HlCode from "@/components/code/hl-code";
import {
  IconFlame,
  IconClock,
  IconBolt,
  IconCircleCheck,
  IconCircleX,
  IconArrowRight,
  IconTrophy,
  IconLoader2,
  IconCalendarStats,
  IconTargetArrow,
} from "@tabler/icons-react";
import type { SetDefiQuotidien } from "@/lib/defi-quotidien";

const DUREE_SECONDES = 180;
const XP_RECOMPENSE = 50;

interface Props {
  defi: SetDefiQuotidien;
  indexDuJour: number;
  tailleBanque: number;
  streak: number;
  xp: number;
  rang: string;
  dejaFait: boolean;
}

/** secondes restantes avant minuit */
function secondesAvantMinuit(): number {
  const maintenant = new Date();
  const minuit = new Date(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate() + 1);
  return Math.max(0, Math.floor((minuit.getTime() - maintenant.getTime()) / 1000));
}

function formaterMMSS(s: number): string {
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

function formaterDuree(s: number): string {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h > 0 ? `${h} h ${String(m).padStart(2, "0")} min` : `${m} min ${String(s % 60).padStart(2, "0")} s`;
}

interface Resultat {
  xpGagne: number;
  xpTotal: number;
  rang: string;
  streak: number;
  score: number;
  total: number;
}

export default function DefiQuotidien({ defi, indexDuJour, tailleBanque, streak, xp, rang, dejaFait }: Props) {
  const [phase, setPhase] = useState<"accueil" | "session" | "fin">("accueil");
  const [dejaFaitLocal, setDejaFaitLocal] = useState(dejaFait);

  // Compte à rebours jusqu'à minuit (écran d'accueil + écran de fin).
  const [avantMinuit, setAvantMinuit] = useState(secondesAvantMinuit());
  useEffect(() => {
    const t = setInterval(() => setAvantMinuit(secondesAvantMinuit()), 1000);
    return () => clearInterval(t);
  }, []);

  // ------- Session -------
  const [chrono, setChrono] = useState(DUREE_SECONDES);
  const [etape, setEtape] = useState(0); // 0 = QCM1, 1 = QCM2, 2 = chasse
  const [reponses, setReponses] = useState<{ qcm1?: number; qcm2?: number; ligne?: number }>({});
  const [reponseCourante, setReponseCourante] = useState<number | null>(null);
  const [corrige, setCorrige] = useState(false);
  const [enEnvoi, setEnEnvoi] = useState(false);
  const [resultat, setResultat] = useState<Resultat | null>(null);
  const [erreurApi, setErreurApi] = useState<string | null>(null);
  const [tempsEcoule, setTempsEcoule] = useState(false);
  const minuteurRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const arretMinuteur = useCallback(() => {
    if (minuteurRef.current) {
      clearInterval(minuteurRef.current);
      minuteurRef.current = null;
    }
  }, []);

  const terminerSession = useCallback(
    async (abandon: boolean) => {
      arretMinuteur();
      setEnEnvoi(true);
      setErreurApi(null);
      try {
        const reponse = await fetch("/api/daily-challenge/complete", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...reponses, abandon }),
        });
        const donnees = await reponse.json();
        if (reponse.ok) {
          setResultat(donnees as Resultat);
        } else if (reponse.status === 409) {
          setDejaFaitLocal(true);
          setErreurApi(donnees.message ?? "Défi déjà complété aujourd'hui.");
        } else {
          setErreurApi(donnees.message ?? "Erreur inattendue — réessayez plus tard.");
        }
      } catch {
        setErreurApi("Réseau indisponible — récompense non accordée.");
      } finally {
        setEnEnvoi(false);
        setPhase("fin");
      }
    },
    [arretMinuteur, reponses],
  );

  // Chrono 180 s : à zéro, la session se clôt (récompense uniquement si
  // les 3 étapes ont été répondues avant l'expiration — le serveur recalcule).
  useEffect(() => {
    if (phase !== "session") return;
    minuteurRef.current = setInterval(() => {
      setChrono((v) => {
        if (v <= 1) {
          arretMinuteur();
          setTempsEcoule(true);
          return 0;
        }
        return v - 1;
      });
    }, 1000);
    return arretMinuteur;
  }, [phase, arretMinuteur]);

  useEffect(() => {
    if (tempsEcoule && phase === "session") void terminerSession(true);
  }, [tempsEcoule, phase, terminerSession]);

  const demarrer = () => {
    setChrono(DUREE_SECONDES);
    setEtape(0);
    setReponses({});
    setReponseCourante(null);
    setCorrige(false);
    setResultat(null);
    setErreurApi(null);
    setTempsEcoule(false);
    setPhase("session");
  };

  const corrigerEtSuivant = () => {
    if (reponseCourante === null) return;
    if (etape === 0) setReponses((r) => ({ ...r, qcm1: reponseCourante }));
    if (etape === 1) setReponses((r) => ({ ...r, qcm2: reponseCourante }));
    if (etape === 2) setReponses((r) => ({ ...r, ligne: reponseCourante }));
    setCorrige(true);
  };

  const suivant = () => {
    if (etape >= 2) {
      void terminerSession(false);
      return;
    }
    setEtape((e) => e + 1);
    setReponseCourante(null);
    setCorrige(false);
  };

  const chronoRouge = chrono <= 30;
  const qcmActuel = etape <= 1 ? defi.qcm[etape] : null;

  const progresPourcent = useMemo(() => Math.round(((DUREE_SECONDES - chrono) / DUREE_SECONDES) * 100), [chrono]);

  // ------------------------------------------------------------------ accueil
  if (phase === "accueil") {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <header className="rounded-xl border border-[#374151] bg-[#1F2937] p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#1769FF]">
                <IconCalendarStats size={15} stroke={1.8} />
                Défi du jour — série {indexDuJour + 1}/{tailleBanque}
              </p>
              <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight">
                Défi Quotidien en 3 minutes
              </h1>
              <p className="mt-2 text-sm text-[#9CA3AF] max-w-xl leading-relaxed">
                2 questions éclair + 1 chasse à la ligne vulnérable. Correction immédiate,
                récompense <strong className="text-[#93C5FD]">+{XP_RECOMPENSE} XP</strong> et
                prolongation de votre série de jours actifs.
              </p>
            </div>
            <div className="flex flex-col items-center gap-1 rounded-lg border border-[#1769FF]/40 bg-[#1769FF]/10 px-6 py-4">
              <span className="flex items-center gap-1.5 text-[#1769FF]">
                <IconFlame size={26} stroke={1.8} />
                <span className="text-3xl font-extrabold">{streak}</span>
              </span>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#9CA3AF]">
                jours de série
              </span>
            </div>
          </div>

          <div className="mt-6 rounded-lg border border-border bg-[#111827] p-4 flex flex-wrap items-center justify-between gap-3">
            {dejaFaitLocal ? (
              <p className="flex items-center gap-2 text-sm font-semibold text-[#10B981]">
                <IconCircleCheck size={18} stroke={1.8} />
                Déjà complété aujourd&apos;hui — revenez demain
              </p>
            ) : (
              <p className="flex items-center gap-2 text-sm font-semibold text-[#10B981]">
                <IconTargetArrow size={18} stroke={1.8} />
                Défi du jour disponible
              </p>
            )}
            <p className="text-xs text-[#9CA3AF]">
              {dejaFaitLocal
                ? `Prochain défi dans ${formaterDuree(avantMinuit)}`
                : `Fin du défi à minuit — il reste ${formaterDuree(avantMinuit)}`}
            </p>
          </div>

          <button
            type="button"
            onClick={demarrer}
            disabled={dejaFaitLocal}
            className="mt-6 w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-md bg-[#1769FF] px-6 py-3 text-sm font-bold text-white hover:bg-[#1254CC] transition-colors disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-[#1769FF]"
          >
            Lancer le chrono (3:00)
            <IconArrowRight size={17} stroke={2} />
          </button>
        </header>

        <section className="grid gap-3 sm:grid-cols-3">
          {[
            { titre: "Étape 1", texte: "QCM technique sur du code réel" },
            { titre: "Étape 2", texte: "QCM sécurité — bon réflexe à choisir" },
            { titre: "Étape 3", texte: "Chasse à la ligne vulnérable (15 lignes)" },
          ].map((e, i) => (
            <div key={e.titre} className="rounded-lg border border-border bg-surface p-4 dark:border-[#374151] dark:bg-[#1F2937]">
              <p className="text-xs font-bold uppercase tracking-wider text-[#1769FF]">{e.titre}</p>
              <p className="mt-1 text-sm text-muted-foreground dark:text-[#9CA3AF]">{e.texte}</p>
              <p className="mt-2 text-[11px] text-muted-foreground/70 dark:text-[#6B7280]">
                {i === 2 ? "Cliquez la ligne fautive" : "Correction immédiate après réponse"}
              </p>
            </div>
          ))}
        </section>
      </div>
    );
  }

  // ------------------------------------------------------------------ session
  if (phase === "session") {
    return (
      <div className="max-w-3xl mx-auto space-y-5">
        {/* Barre de chrono */}
        <div
          className={`sticky top-16 z-20 rounded-lg border p-3 flex items-center gap-3 ${
            chronoRouge ? "border-[#EF4444]/60 bg-[#EF4444]/10" : "border-border bg-surface dark:border-[#374151] dark:bg-[#1F2937]"
          }`}
        >
          <span
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-sm font-extrabold tabular-nums ${
              chronoRouge ? "bg-[#EF4444] text-white" : "bg-[#1769FF] text-white"
            }`}
          >
            <IconClock size={15} stroke={2} />
            {formaterMMSS(chrono)}
          </span>
          <div className="flex-1 h-2 rounded-full bg-[#374151] dark:bg-[#111827] overflow-hidden" aria-hidden="true">
            <div
              className={`h-full transition-all duration-1000 ${chronoRouge ? "bg-[#EF4444]" : "bg-[#1769FF]"}`}
              style={{ width: `${100 - progresPourcent}%` }}
            />
          </div>
          <span className="text-xs font-bold text-muted-foreground dark:text-[#9CA3AF] whitespace-nowrap">
            Étape {etape + 1}/3
          </span>
        </div>

        {/* Étapes 1 & 2 : QCM */}
        {qcmActuel && (
          <div className="rounded-xl border border-border bg-surface p-5 sm:p-6 dark:border-[#374151] dark:bg-[#1F2937]">
            <h2 className="text-lg font-bold leading-snug">{qcmActuel.question}</h2>
            {qcmActuel.code && (
              <div className="mt-4">
                <HlCode code={qcmActuel.code} langage={qcmActuel.langage ?? "nodejs"} />
              </div>
            )}
            <div className="mt-4 space-y-2">
              {qcmActuel.options.map((option, i) => {
                const estCorrecte = corrige && i === qcmActuel.correctIndex;
                const estChoisieFausse = corrige && i === reponseCourante && i !== qcmActuel.correctIndex;
                return (
                  <button
                    key={i}
                    type="button"
                    disabled={corrige}
                    onClick={() => setReponseCourante(i)}
                    className={`w-full text-left flex items-start gap-3 rounded-lg border px-4 py-3 text-sm transition-colors ${
                      estCorrecte
                        ? "border-[#10B981] bg-[#10B981]/10 text-[#10B981] font-semibold"
                        : estChoisieFausse
                          ? "border-[#EF4444] bg-[#EF4444]/10 text-[#EF4444] font-semibold"
                          : "border-border bg-background hover:border-[#1769FF] hover:bg-[#1769FF]/5 dark:border-[#374151] dark:bg-[#111827] dark:hover:bg-[#1769FF]/10"
                    }`}
                  >
                    <span className="font-bold text-xs mt-0.5 w-5 shrink-0">{String.fromCharCode(65 + i)}</span>
                    <span className="flex-1">{option}</span>
                    {estCorrecte && <IconCircleCheck size={18} stroke={1.8} className="shrink-0" />}
                    {estChoisieFausse && <IconCircleX size={18} stroke={1.8} className="shrink-0" />}
                  </button>
                );
              })}
            </div>

            {corrige && (
              <div
                className={`mt-4 rounded-lg border p-4 text-sm leading-relaxed ${
                  reponseCourante === qcmActuel.correctIndex
                    ? "border-[#10B981]/50 bg-[#10B981]/10 text-foreground dark:text-[#E5E7EB]"
                    : "border-[#EF4444]/50 bg-[#EF4444]/10 text-foreground dark:text-[#E5E7EB]"
                }`}
              >
                <p className="font-bold flex items-center gap-1.5 mb-1">
                  {reponseCourante === qcmActuel.correctIndex ? (
                    <>
                      <IconCircleCheck size={16} stroke={1.8} className="text-[#10B981]" />
                      Correct !
                    </>
                  ) : (
                    <>
                      <IconCircleX size={16} stroke={1.8} className="text-[#EF4444]" />
                      Pas tout à fait —
                    </>
                  )}
                </p>
                {qcmActuel.explication}
              </div>
            )}

            <div className="mt-5 flex justify-end">
              {!corrige ? (
                <button
                  type="button"
                  onClick={corrigerEtSuivant}
                  disabled={reponseCourante === null}
                  className="inline-flex items-center gap-2 rounded-md bg-[#1769FF] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#1254CC] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  Valider ma réponse
                </button>
              ) : (
                <button
                  type="button"
                  onClick={suivant}
                  className="inline-flex items-center gap-2 rounded-md bg-[#1769FF] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#1254CC] transition-colors"
                >
                  {etape === 1 ? "Étape suivante" : "Question suivante"}
                  <IconArrowRight size={16} stroke={2} />
                </button>
              )}
            </div>
          </div>
        )}

        {/* Étape 3 : chasse à la ligne */}
        {etape === 2 && (
          <div className="rounded-xl border border-border bg-surface p-5 sm:p-6 dark:border-[#374151] dark:bg-[#1F2937]">
            <h2 className="text-lg font-bold leading-snug">
              Cliquez sur la ligne vulnérable de cet extrait (15 lignes)
            </h2>
            <p className="mt-1 text-sm text-muted-foreground dark:text-[#9CA3AF]">
              Une seule ligne introduit la faille. Réflexes : données externes traitées comme du code,
              vérification d&apos;autorisation manquante, secret codé en dur.
            </p>
            <div className="mt-4">
              <HlCode
                code={defi.chasse.code}
                langage={defi.chasse.langage}
                numerosDeLigne
                ligneCliquable={reponseCourante}
                surClicLigne={(l) => {
                  if (!corrige) setReponseCourante(l);
                }}
              />
            </div>

            {corrige && (
              <div
                className={`mt-4 rounded-lg border p-4 text-sm leading-relaxed ${
                  reponseCourante === defi.chasse.ligneVulnerable
                    ? "border-[#10B981]/50 bg-[#10B981]/10 text-foreground dark:text-[#E5E7EB]"
                    : "border-[#EF4444]/50 bg-[#EF4444]/10 text-foreground dark:text-[#E5E7EB]"
                }`}
              >
                <p className="font-bold flex items-center gap-1.5 mb-1">
                  {reponseCourante === defi.chasse.ligneVulnerable ? (
                    <>
                      <IconCircleCheck size={16} stroke={1.8} className="text-[#10B981]" />
                      Ligne {defi.chasse.ligneVulnerable} — bien joué !
                    </>
                  ) : (
                    <>
                      <IconCircleX size={16} stroke={1.8} className="text-[#EF4444]" />
                      La faille était à la ligne {defi.chasse.ligneVulnerable}
                    </>
                  )}
                </p>
                {defi.chasse.explication}
              </div>
            )}

            <div className="mt-5 flex justify-end">
              {!corrige ? (
                <button
                  type="button"
                  onClick={corrigerEtSuivant}
                  disabled={reponseCourante === null}
                  className="inline-flex items-center gap-2 rounded-md bg-[#1769FF] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#1254CC] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  Valider cette ligne
                </button>
              ) : (
                <button
                  type="button"
                  onClick={suivant}
                  className="inline-flex items-center gap-2 rounded-md bg-[#1769FF] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#1254CC] transition-colors"
                >
                  Terminer le défi
                  <IconArrowRight size={16} stroke={2} />
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ------------------------------------------------------------------ fin
  return (
    <div className="max-w-2xl mx-auto">
      <div className="rounded-xl border border-border bg-surface p-6 sm:p-8 text-center dark:border-[#374151] dark:bg-[#1F2937]">
        {enEnvoi ? (
          <p className="flex items-center justify-center gap-2 text-sm text-muted-foreground dark:text-[#9CA3AF]">
            <IconLoader2 size={18} className="animate-spin" />
            Validation de votre défi…
          </p>
        ) : resultat ? (
          <>
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#10B981]/15 text-[#10B981]">
              <IconTrophy size={32} stroke={1.8} />
            </span>
            <h1 className="mt-4 text-2xl font-extrabold">Défi terminé !</h1>
            <p className="mt-1 text-sm text-muted-foreground dark:text-[#9CA3AF]">
              Score : {resultat.score}/{resultat.total} — {tempsEcoule ? "temps écoulé, réponses partielles prises en compte" : "dans les temps"}
            </p>
            <div className="mt-6 grid grid-cols-3 gap-3">
              <div className="rounded-lg border border-[#1769FF]/40 bg-[#1769FF]/10 p-4">
                <p className="flex items-center justify-center gap-1 text-[#1769FF] font-extrabold text-lg">
                  <IconBolt size={17} stroke={1.8} />+{resultat.xpGagne} XP
                </p>
                <p className="text-[11px] text-[#9CA3AF] mt-0.5">total {resultat.xpTotal} XP</p>
              </div>
              <div className="rounded-lg border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-4">
                <p className="flex items-center justify-center gap-1 text-[#F59E0B] font-extrabold text-lg">
                  <IconFlame size={17} stroke={1.8} />
                  {resultat.streak} j
                </p>
                <p className="text-[11px] text-[#9CA3AF] mt-0.5">série de jours</p>
              </div>
              <div className="rounded-lg border border-border bg-background/40 p-4 dark:border-[#374151] dark:bg-[#111827]">
                <p className="font-extrabold text-lg text-[#93C5FD] truncate">{resultat.rang}</p>
                <p className="text-[11px] text-[#9CA3AF] mt-0.5">rang actuel</p>
              </div>
            </div>
          </>
        ) : (
          <>
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#EF4444]/15 text-[#EF4444]">
              <IconCircleX size={32} stroke={1.8} />
            </span>
            <h1 className="mt-4 text-2xl font-extrabold">Récompense non accordée</h1>
            <p className="mt-2 text-sm text-muted-foreground dark:text-[#9CA3AF]">{erreurApi}</p>
          </>
        )}

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              setPhase("accueil");
              setDejaFaitLocal(Boolean(resultat) || dejaFaitLocal);
            }}
            className="inline-flex items-center gap-2 rounded-md border border-border px-5 py-2.5 text-sm font-bold hover:bg-muted dark:border-[#374151] dark:hover:bg-[#111827] transition-colors"
          >
            Retour à l&apos;écran d&apos;accueil
          </button>
          {!dejaFaitLocal && !resultat && (
            <button
              type="button"
              onClick={demarrer}
              className="inline-flex items-center gap-2 rounded-md bg-[#1769FF] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#1254CC] transition-colors"
            >
              Relancer le chrono (3:00)
            </button>
          )}
        </div>
        {resultat && (
          <p className="mt-4 text-xs text-muted-foreground dark:text-[#6B7280]">
            Prochain défi disponible dans {formaterDuree(avantMinuit)} — gardez la flamme vivante.
          </p>
        )}
      </div>
    </div>
  );
}
