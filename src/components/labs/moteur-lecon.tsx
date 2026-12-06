"use client";

// Moteur de leçons FailleLab — cycle complet en 5 étapes :
// 1 Attaque (Red Team) · 2 Sous le capot · 3 Explication & impact
// 4 Remédiation (Blue Team, Monaco + tests) · 5 Quiz & fiche mémo.

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import type { Langage } from "@/prisma/data/types";
import FauxNavigateur from "./faux-navigateur";
import AssistantPanel, { type ContexteAssistantProps } from "./assistant-panel";
import EditeurCorrectif from "./editeur-correctif";
import HlCode from "@/components/code/hl-code";
import {
  IconArrowLeft,
  IconArrowRight,
  IconBrain,
  IconCircleCheck,
  IconCircleX,
  IconDownload,
  IconFlask,
  IconFlame,
  IconTargetArrow,
  IconMicroscope,
  IconBook2,
  IconTool,
  IconSchool,
  IconShieldCheck,
  IconAlertTriangle,
  IconBolt,
  IconRefresh,
  IconPrinter,
  IconBulb,
  IconLock,
  IconLockOpen,
} from "@tabler/icons-react";

export interface LeconChargee {
  id: string;
  slug: string;
  title: string;
  category: string;
  difficulty: string;
  xpReward: number;
  estimatedMinutes: number;
  summary: string;
  content: {
    contexte: string;
    mission: string;
    simulation: import("@/prisma/data/types").Simulation;
    sousLeCapot: import("@/prisma/data/types").SousLeCapot;
    theorie: import("@/prisma/data/types").Theorie;
    remediation: import("@/prisma/data/types").Remediation;
    indices?: string[];
    memo: string;
  };
  quiz: { id: string; question: string; options: string[]; correctIndex: number; explanation: string }[];
}

interface Props {
  lecon: LeconChargee;
  progressionInitiale: { currentStep: number; completed: boolean; quizScore: number | null } | null;
  langagePrefere: Langage;
}

const ETAPES = [
  { numero: 1, libelle: "L'attaque", sousLibelle: "Red Team", icone: IconTargetArrow },
  { numero: 2, libelle: "Sous le capot", sousLibelle: "Visualisation", icone: IconMicroscope },
  { numero: 3, libelle: "Explication", sousLibelle: "Impact & théorie", icone: IconBook2 },
  { numero: 4, libelle: "Remédiation", sousLibelle: "Blue Team", icone: IconTool },
  { numero: 5, libelle: "Quiz & Mémo", sousLibelle: "Validation", icone: IconSchool },
];

const LIBELLES_ETAPES = [
  "Étape 1 — l'attaque (Red Team)",
  "Étape 2 — sous le capot (visualisation serveur)",
  "Étape 3 — explication & impact",
  "Étape 4 — remédiation (Blue Team)",
  "Étape 5 — quiz & fiche mémo",
];

export default function MoteurLecon({ lecon, progressionInitiale, langagePrefere }: Props) {
  const [etape, setEtape] = useState(Math.min(Math.max(progressionInitiale?.currentStep ?? 1, 1), 5));
  const [exploite, setExploite] = useState(false);
  const [dernierPayload, setDernierPayload] = useState("");
  const [assistantOuvert, setAssistantOuvert] = useState(false);
  const [langage, setLangage] = useState<Langage>(langagePrefere);
  // Indices progressifs : nb d'indices déverrouillés (0 à 3).
  const [indicesReveles, setIndicesReveles] = useState(0);

  // Étape 4
  const [code, setCode] = useState(lecon.content.remediation.codeVulnere[langagePrefere]);
  const [resultatsTests, setResultatsTests] = useState<{ description: string; reussi: boolean }[] | null>(null);
  const [correctionValidee, setCorrectionValidee] = useState(false);
  const [solutionAffichee, setSolutionAffichee] = useState(false);

  // Étape 5
  const [indexQuestion, setIndexQuestion] = useState(0);
  const [reponses, setReponses] = useState<number[]>([]);
  const [quizTermine, setQuizTermine] = useState(false);
  const [resultatFinal, setResultatFinal] = useState<{ xpGagne: number; rang: string; nouveau: boolean } | null>(null);

  const completedInitialement = progressionInitiale?.completed ?? false;

  // Les 3 indices progressifs de la leçon (optionnel : compatibilité anciennes leçons).
  const indices = lecon.content.indices ?? [];

  const enregistrerEtape = useCallback(
    (step: number) => {
      void fetch("/api/progression", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lessonId: lecon.id, currentStep: step }),
      }).catch(() => {});
    },
    [lecon.id]
  );

  const aller = (cible: number) => {
    if (cible === etape) return;
    setEtape(cible);
    enregistrerEtape(cible);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Changement de langage : le code de départ suit la préférence.
  const changerLangage = (nouveau: Langage) => {
    setLangage(nouveau);
    setCode(lecon.content.remediation.codeVulnere[nouveau]);
    setResultatsTests(null);
    setCorrectionValidee(false);
    setSolutionAffichee(false);
  };

  const executerTests = () => {
    const tests = lecon.content.remediation.tests[langage] ?? [];
    const resultats = tests.map((t) => {
      let correspond = false;
      try {
        correspond = new RegExp(t.pattern, "i").test(code);
      } catch {
        correspond = false;
      }
      return { description: t.description, reussi: t.type === "requis" ? correspond : !correspond };
    });
    if (resultats.length === 0) return;
    setResultatsTests(resultats);
    if (resultats.every((r) => r.reussi)) {
      setCorrectionValidee(true);
    }
  };

  const repondre = (choix: number) => {
    if (reponses[indexQuestion] !== undefined) return;
    const maj = [...reponses];
    maj[indexQuestion] = choix;
    setReponses(maj);
  };

  const questionSuivante = () => {
    if (indexQuestion + 1 < lecon.quiz.length) {
      setIndexQuestion((i) => i + 1);
    } else {
      finaliserQuiz();
    }
  };

  const recommencerQuiz = () => {
    setIndexQuestion(0);
    setReponses([]);
    setQuizTermine(false);
    setResultatFinal(null);
  };

  const finaliserQuiz = async () => {
    const score = Math.round((reponses.filter((r, i) => r === lecon.quiz[i].correctIndex).length / lecon.quiz.length) * 100);
    setQuizTermine(true);
    try {
      const reponse = await fetch("/api/progression", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lessonId: lecon.id, completed: true, quizScore: score }),
      });
      const donnees = await reponse.json();
      if (donnees.ok) {
        setResultatFinal({ xpGagne: donnees.xpGagne ?? 0, rang: donnees.rang ?? "", nouveau: !completedInitialement });
      }
    } catch {
      // La progression locale reste valable même en cas d'erreur réseau.
    }
  };

  const telechargerMemo = () => {
    const blob = new Blob([lecon.content.memo], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `faillelab-memo-${lecon.slug}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const imprimerMemo = () => {
    const fenetre = window.open("", "_blank", "width=820,height=900");
    if (!fenetre) {
      telechargerMemo();
      return;
    }
    const html = lecon.content.memo
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/^## (.+)$/gm, "<h2>$1</h2>")
      .replace(/^# (.+)$/gm, "<h1>$1</h1>")
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/^> (.+)$/gm, "<blockquote>$1</blockquote>")
      .replace(/`(.+?)`/g, "<code>$1</code>")
      .replace(/^- (.+)$/gm, "<li>$1</li>")
      .replace(/(<li>[\s\S]*?<\/li>)(?!\s*<li>)/g, "<ul>$1</ul>");
    fenetre.document.write(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Mémo ${lecon.title}</title>
      <style>body{font-family:Arial,Helvetica,sans-serif;color:#111827;max-width:720px;margin:40px auto;padding:0 24px;line-height:1.6}
      h1{color:#1769FF;border-bottom:3px solid #1769FF;padding-bottom:8px}h2{color:#111827;margin-top:28px}
      blockquote{border-left:4px solid #EF4444;background:#FEF2F2;margin:0;padding:8px 16px;font-style:italic}
      code{background:#F3F4F6;padding:2px 6px;border-radius:4px;font-family:monospace;font-size:0.92em}
      li{margin:4px 0}.marque{margin-top:36px;font-size:12px;color:#6B7280;border-top:1px solid #E5E7EB;padding-top:12px}</style></head>
      <body><div class="marque">FailleLab — Comprenez les failles. Blindez votre code.</div>${html}
      <div class="marque">Fiche mémo générée par FailleLab — ${new Date().toLocaleDateString("fr-FR")}</div></body></html>`);
    fenetre.document.close();
    fenetre.focus();
    fenetre.print();
  };

  const contexteAssistant: ContexteAssistantProps = useMemo(
    () => ({
      leconSlug: lecon.slug,
      nomLecon: lecon.title,
      libelleEtape: LIBELLES_ETAPES[Math.min(etape, 5) - 1],
      langage,
      payload: dernierPayload,
      code,
    }),
    [lecon.slug, lecon.title, etape, langage, dernierPayload, code]
  );

  const auSurExploit = (e: boolean, p: string) => {
    if (p) setDernierPayload(p);
    if (e && !exploite) setExploite(true);
  };

  const quizRepondu = reponses[indexQuestion] !== undefined;

  return (
    <div className="space-y-6">
      {/* En-tête du lab */}
      <header className="rounded-lg border border-border bg-surface p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1.5">
              <Link href="/dashboard/labs" className="inline-flex items-center gap-1 hover:text-foreground">
                <IconArrowLeft size={14} stroke={1.8} />
                Catalogue
              </Link>
              <span>/</span>
              <span className="uppercase tracking-wide font-semibold">{lecon.category}</span>
              <span>· {lecon.difficulty.toLowerCase()}</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight flex items-center gap-2">
              <IconFlask size={22} stroke={1.7} className="text-primary shrink-0" />
              {lecon.title}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground flex items-center gap-3">
              <span className="inline-flex items-center gap-1"><IconBolt size={14} stroke={1.8} /> +{lecon.xpReward} XP</span>
              <span className="inline-flex items-center gap-1"><IconFlame size={14} stroke={1.8} /> {lecon.estimatedMinutes} min</span>
              {progressionInitiale?.completed && (
                <span className="inline-flex items-center gap-1 text-success font-semibold">
                  <IconCircleCheck size={14} stroke={1.8} /> Lab terminé
                </span>
              )}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={imprimerMemo}
              disabled={!completedInitialement && !quizTermine}
              title={completedInitialement || quizTermine ? "Imprimer la fiche mémo" : "Débloquée après le quiz final"}
              className="inline-flex items-center gap-1.5 border border-border rounded-md px-3 py-2 text-sm font-medium disabled:opacity-40 hover:bg-background transition-colors"
            >
              <IconPrinter size={16} stroke={1.8} />
              Mémo
            </button>
            <button
              type="button"
              onClick={() => setAssistantOuvert(true)}
              className="inline-flex items-center gap-2 bg-primary hover:bg-primary-hover text-white rounded-md px-3.5 py-2 text-sm font-semibold transition-colors"
            >
              <IconBrain size={16} stroke={1.8} />
              Tuteur IA
            </button>
          </div>
        </div>

        {/* Fil des étapes */}
        <ol className="mt-5 grid grid-cols-2 sm:grid-cols-5 gap-2" aria-label="Étapes du lab">
          {ETAPES.map(({ numero, libelle, sousLibelle, icone: Icone }) => {
            const active = etape === numero;
            const franchie = etape > numero;
            return (
              <li key={numero}>
                <button
                  type="button"
                  onClick={() => aller(numero)}
                  className={`w-full text-left rounded-md border px-3 py-2.5 transition-colors ${
                    active
                      ? "border-primary bg-primary/10"
                      : franchie
                        ? "border-success/40 bg-success/5 hover:border-success"
                        : "border-border hover:border-primary/40"
                  }`}
                >
                  <span className="flex items-center gap-2 text-xs font-bold">
                    {franchie ? (
                      <IconCircleCheck size={15} stroke={1.8} className="text-success" />
                    ) : (
                      <Icone size={15} stroke={1.8} className={active ? "text-primary" : "text-muted-foreground"} />
                    )}
                    {numero}. {libelle}
                  </span>
                  <span className="block text-[10px] text-muted-foreground mt-0.5">{sousLibelle}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </header>

      {/* ---------------- ÉTAPE 1 : ATTAQUE ---------------- */}
      {etape === 1 && (
        <section className="grid lg:grid-cols-[minmax(280px,1fr)_2fr] gap-5">
          <div className="space-y-4">
            <div className="rounded-lg border border-border bg-surface p-5">
              <h2 className="flex items-center gap-2 font-bold mb-2">
                <IconFlask size={18} stroke={1.8} className="text-primary" />
                Contexte
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed">{lecon.content.contexte}</p>
            </div>
            <div className="rounded-lg border-2 border-danger/50 bg-danger/5 p-5">
              <h2 className="flex items-center gap-2 font-bold text-danger mb-2">
                <IconTargetArrow size={18} stroke={1.8} />
                Mission Red Team
              </h2>
              <p className="text-sm leading-relaxed">{lecon.content.mission}</p>
            </div>

            {indices.length > 0 && (
              <div className="rounded-lg border border-border bg-surface p-4">
                <h2 className="flex items-center gap-2 font-bold mb-1">
                  <IconBulb size={17} stroke={1.8} className="text-[#F59E0B]" />
                  Indices progressifs
                </h2>
                <p className="text-[11px] text-muted-foreground mb-3">
                  Débloquez-les un par un — le troisième contient le payload exact commenté.
                </p>
                <ol className="space-y-2">
                  {indices.map((indice, i) => {
                    const ouvert = indicesReveles > i;
                    const dispo = indicesReveles >= i;
                    return (
                      <li key={i}>
                        {ouvert ? (
                          <div className="rounded-md border border-[#F59E0B]/40 bg-[#F59E0B]/5 px-3 py-2.5">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-[#F59E0B] mb-1">
                              Indice {i + 1} — {["orientation", "indice technique", "payload exact commenté"][i] ?? "détail"}
                            </p>
                            <p className="text-xs text-muted-foreground leading-relaxed whitespace-pre-wrap">{indice}</p>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={!dispo}
                            onClick={() => setIndicesReveles(i + 1)}
                            className={`w-full flex items-center justify-between rounded-md border px-3 py-2 text-xs font-semibold transition-colors ${
                              dispo
                                ? "border-border hover:border-[#F59E0B]/60 hover:text-foreground text-muted-foreground"
                                : "border-border/60 text-muted-foreground/40 cursor-not-allowed"
                            }`}
                          >
                            <span className="flex items-center gap-2">
                              {dispo ? (
                                <IconLockOpen size={14} stroke={1.8} className="text-[#F59E0B]" />
                              ) : (
                                <IconLock size={14} stroke={1.8} />
                              )}
                              Indice {i + 1} — {["orientation", "indice technique", "payload exact"][i] ?? "détail"}
                            </span>
                            {dispo && <span className="text-[10px]">Révéler</span>}
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ol>
              </div>
            )}

            {exploite ? (
              <div className="rounded-lg border border-success/50 bg-success/10 p-4 flex items-start gap-3">
                <IconCircleCheck size={20} stroke={1.8} className="text-success shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-sm">Faille exploitée avec succès !</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Passez à l&apos;étape 2 pour voir ce qui s&apos;est exécuté côté serveur.
                  </p>
                </div>
              </div>
            ) : (
              <div className="rounded-lg border border-border bg-surface p-4 flex items-start gap-3">
                <IconAlertTriangle size={18} stroke={1.8} className="text-[#F59E0B] shrink-0 mt-0.5" />
                <p className="text-xs text-muted-foreground leading-relaxed">
                  La validation est automatique : dès que votre payload déclenche la condition de faille,
                  l&apos;écran de succès apparaît. Bloqué ? Révélez les indices progressifs ou utilisez le tuteur IA.
                </p>
              </div>
            )}

            <button
              type="button"
              disabled={!exploite}
              onClick={() => aller(2)}
              className="w-full inline-flex items-center justify-center gap-2 bg-primary hover:bg-primary-hover disabled:opacity-40 text-white font-semibold px-5 py-3 rounded-md text-sm transition-colors"
            >
              Étape 2 : sous le capot
              <IconArrowRight size={16} stroke={2} />
            </button>
          </div>

          <FauxNavigateur simulation={lecon.content.simulation} surExploit={auSurExploit} />
        </section>
      )}

      {/* ---------------- ÉTAPE 2 : SOUS LE CAPOT ---------------- */}
      {etape === 2 && (
        <section className="space-y-5 max-w-4xl">
          <div className="rounded-lg border border-border bg-surface p-6">
            <h2 className="flex items-center gap-2 font-bold text-lg mb-2">
              <IconMicroscope size={20} stroke={1.7} className="text-primary" />
              {lecon.content.sousLeCapot.titreMono}
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed">{lecon.content.sousLeCapot.explication}</p>
          </div>

          <div className="rounded-lg border-2 border-[#374151] bg-[#0B1220] overflow-hidden">
            <div className="px-4 py-2.5 bg-[#1F2937] border-b border-[#374151] flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#EF4444] animate-pulse" aria-hidden="true" />
              <span className="text-xs font-mono text-[#9CA3AF]">Exécution serveur — en direct</span>
            </div>
            <div className="p-4 font-mono text-[13px] leading-relaxed space-y-0.5">
              {lecon.content.sousLeCapot.lignes.map((ligne, i) => (
                <p
                  key={i}
                  className={`whitespace-pre-wrap break-all ${
                    ligne.type === "injecte"
                      ? "bg-[rgba(239,68,68,0.16)] text-[#FCA5A5] -mx-2 px-2 rounded"
                      : ligne.type === "resultat"
                        ? "text-[#6EE7B7] font-bold"
                        : ligne.type === "commentaire"
                          ? "text-[#6B7280]"
                          : "text-[#E5E7EB]"
                  }`}
                >
                  {ligne.texte || "\u00A0"}
                </p>
              ))}
            </div>
          </div>

          <div className="flex justify-between">
            <button
              type="button"
              onClick={() => aller(1)}
              className="inline-flex items-center gap-2 border border-border rounded-md px-4 py-2.5 text-sm font-medium hover:bg-surface transition-colors"
            >
              <IconArrowLeft size={16} stroke={2} />
              Retour à l&apos;attaque
            </button>
            <button
              type="button"
              onClick={() => aller(3)}
              className="inline-flex items-center gap-2 bg-primary hover:bg-primary-hover text-white font-semibold px-5 py-2.5 rounded-md text-sm transition-colors"
            >
              Étape 3 : explication & impact
              <IconArrowRight size={16} stroke={2} />
            </button>
          </div>
        </section>
      )}

      {/* ---------------- ÉTAPE 3 : THÉORIE ---------------- */}
      {etape === 3 && (
        <section className="space-y-5">
          <div className="rounded-lg border border-border bg-surface p-6 max-w-4xl">
            <h2 className="font-bold text-lg mb-3">{lecon.content.theorie.titre}</h2>
            <div className="space-y-3 text-sm text-muted-foreground leading-relaxed">
              {lecon.content.theorie.paragraphs.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
            <div className="mt-5 rounded-lg border border-danger/50 bg-danger/5 p-4">
              <h3 className="flex items-center gap-2 font-bold text-sm text-danger mb-2">
                <IconAlertTriangle size={16} stroke={1.8} />
                Risques réels
              </h3>
              <ul className="space-y-1.5">
                {lecon.content.theorie.impact.map((r, i) => (
                  <li key={i} className="text-sm flex gap-2 leading-relaxed">
                    <span className="text-danger mt-0.5" aria-hidden="true">▸</span>
                    {r}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="rounded-lg border border-border bg-surface p-6">
            <h3 className="font-bold mb-4">Code vulnérable vs code sécurisé — dans votre langage</h3>
            <div className="flex flex-wrap gap-2 mb-5" role="tablist" aria-label="Langage du correctif">
              {(["nodejs", "php", "python", "java"] as Langage[]).map((l) => (
                <button
                  key={l}
                  type="button"
                  role="tab"
                  aria-selected={langage === l}
                  onClick={() => changerLangage(l)}
                  className={`px-3.5 py-2 rounded-md text-sm font-semibold border transition-colors ${
                    langage === l
                      ? "bg-primary text-white border-primary"
                      : "border-border text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {{ nodejs: "Node.js", php: "PHP", python: "Python", java: "Java" }[l]}
                </button>
              ))}
            </div>

            <div className="grid xl:grid-cols-2 gap-4">
              {(() => {
                const bloc = lecon.content.theorie.codes.find((c) => c.langage === langage) ?? lecon.content.theorie.codes[0];
                return (
                  <>
                    <div className="rounded-lg border border-danger/50 overflow-hidden">
                      <p className="text-sm font-semibold text-danger bg-danger/10 px-4 py-2.5 border-b border-danger/40">
                        {bloc.titreVulnere}
                      </p>
                      <HlCode code={bloc.codeVulnere} langage={bloc.langage} />
                    </div>
                    <div className="rounded-lg border border-success/50 overflow-hidden">
                      <p className="text-sm font-semibold text-success bg-success/10 px-4 py-2.5 border-b border-success/40">
                        {bloc.titreSecurise}
                      </p>
                      <HlCode code={bloc.codeSecurise} langage={bloc.langage} />
                    </div>
                  </>
                );
              })()}
            </div>
          </div>

          <div className="flex justify-between">
            <button
              type="button"
              onClick={() => aller(2)}
              className="inline-flex items-center gap-2 border border-border rounded-md px-4 py-2.5 text-sm font-medium hover:bg-surface transition-colors"
            >
              <IconArrowLeft size={16} stroke={2} />
              Sous le capot
            </button>
            <button
              type="button"
              onClick={() => aller(4)}
              className="inline-flex items-center gap-2 bg-primary hover:bg-primary-hover text-white font-semibold px-5 py-2.5 rounded-md text-sm transition-colors"
            >
              Étape 4 : remédiation
              <IconArrowRight size={16} stroke={2} />
            </button>
          </div>
        </section>
      )}

      {/* ---------------- ÉTAPE 4 : REMÉDIATION ---------------- */}
      {etape === 4 && (
        <section className="space-y-5">
          <div className="rounded-lg border-2 border-primary/50 bg-primary/5 p-5 max-w-4xl">
            <h2 className="flex items-center gap-2 font-bold text-primary mb-2">
              <IconTool size={18} stroke={1.8} />
              Mission Blue Team
            </h2>
            <p className="text-sm leading-relaxed">{lecon.content.remediation.explication}</p>
          </div>

          <EditeurCorrectif valeur={code} onChange={setCode} langage={langage} hauteur={400} />

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={executerTests}
              className="inline-flex items-center gap-2 bg-primary hover:bg-primary-hover text-white font-semibold px-5 py-2.5 rounded-md text-sm transition-colors"
            >
              <IconShieldCheck size={16} stroke={1.8} />
              Tester mon correctif
            </button>
            <button
              type="button"
              onClick={() => setAssistantOuvert(true)}
              className="inline-flex items-center gap-2 border border-primary/50 text-primary rounded-md px-4 py-2.5 text-sm font-semibold hover:bg-primary/10 transition-colors"
            >
              <IconBrain size={16} stroke={1.8} />
              Vérifier avec l&apos;IA Groq
            </button>
            <button
              type="button"
              onClick={() => setSolutionAffichee((v) => !v)}
              className="inline-flex items-center gap-2 border border-border rounded-md px-4 py-2.5 text-sm font-medium hover:bg-surface transition-colors"
            >
              {solutionAffichee ? "Masquer la solution" : "Voir la solution"}
            </button>
            {solutionAffichee && (
              <button
                type="button"
                onClick={() => setCode(lecon.content.remediation.codeSolution[langage])}
                className="inline-flex items-center gap-2 border border-success/50 text-success rounded-md px-4 py-2.5 text-sm font-medium hover:bg-success/10 transition-colors"
              >
                <IconRefresh size={15} stroke={1.8} />
                Charger la solution dans l&apos;éditeur
              </button>
            )}
          </div>

          {resultatsTests && (
            <div className={`rounded-lg border p-5 ${resultatsTests.every((r) => r.reussi) ? "border-success/50 bg-success/5" : "border-danger/50 bg-danger/5"}`}>
              <h3 className="flex items-center gap-2 font-bold text-sm mb-3">
                {resultatsTests.every((r) => r.reussi) ? (
                  <>
                    <IconCircleCheck size={18} stroke={1.8} className="text-success" />
                    Batterie de tests : attaque bloquée, fonctionnalité légitime intacte !
                  </>
                ) : (
                  <>
                    <IconCircleX size={18} stroke={1.8} className="text-danger" />
                    Batterie de tests : certains contrôles échouent.
                  </>
                )}
              </h3>
              <ul className="space-y-2">
                {resultatsTests.map((r, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm">
                    {r.reussi ? (
                      <IconCircleCheck size={16} stroke={1.8} className="text-success shrink-0 mt-0.5" />
                    ) : (
                      <IconCircleX size={16} stroke={1.8} className="text-danger shrink-0 mt-0.5" />
                    )}
                    <span className={r.reussi ? "" : "text-danger"}>{r.description}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {solutionAffichee && (
            <div className="rounded-lg border border-success/50 overflow-hidden">
              <p className="text-sm font-semibold text-success bg-success/10 px-4 py-2.5 border-b border-success/40">
                Solution de référence — {{ nodejs: "Node.js", php: "PHP", python: "Python", java: "Java" }[langage]}
              </p>
              <HlCode code={lecon.content.remediation.codeSolution[langage]} langage={langage} />
            </div>
          )}

          <div className="flex justify-between">
            <button
              type="button"
              onClick={() => aller(3)}
              className="inline-flex items-center gap-2 border border-border rounded-md px-4 py-2.5 text-sm font-medium hover:bg-surface transition-colors"
            >
              <IconArrowLeft size={16} stroke={2} />
              Explication
            </button>
            <button
              type="button"
              disabled={!correctionValidee}
              onClick={() => aller(5)}
              className="inline-flex items-center gap-2 bg-primary hover:bg-primary-hover disabled:opacity-40 text-white font-semibold px-5 py-2.5 rounded-md text-sm transition-colors"
            >
              Étape 5 : quiz final
              <IconArrowRight size={16} stroke={2} />
            </button>
          </div>
        </section>
      )}

      {/* ---------------- ÉTAPE 5 : QUIZ & MÉMO ---------------- */}
      {etape === 5 && (
        <section className="space-y-5 max-w-3xl">
          {resultatFinal && (
            <div className="rounded-lg border-2 border-success bg-success/10 p-5 flex items-start gap-4">
              <IconBolt size={28} stroke={1.6} className="text-success shrink-0" />
              <div>
                <p className="font-extrabold">Lab terminé — félicitations !</p>
                <p className="text-sm text-muted-foreground mt-1 leading-relaxed">
                  {resultatFinal.nouveau
                    ? `Vous gagnez ${resultatFinal.xpGagne} XP. Votre rang est maintenant « ${resultatFinal.rang} ». La fiche mémo est débloquée.`
                    : `Score conservé, déjà récompensé (${resultatFinal.xpGagne} XP déjà attribués). Rang : ${resultatFinal.rang}.`}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={telechargerMemo}
                    className="inline-flex items-center gap-1.5 bg-success hover:bg-[#0d9488] text-white rounded-md px-3.5 py-2 text-sm font-semibold transition-colors"
                  >
                    <IconDownload size={15} stroke={1.8} />
                    Fiche mémo (Markdown)
                  </button>
                  <button
                    type="button"
                    onClick={imprimerMemo}
                    className="inline-flex items-center gap-1.5 border border-success/50 text-success rounded-md px-3.5 py-2 text-sm font-semibold hover:bg-success/10 transition-colors"
                  >
                    <IconPrinter size={15} stroke={1.8} />
                    Imprimer
                  </button>
                </div>
              </div>
            </div>
          )}

          {!quizTermine ? (
            <div className="rounded-lg border border-border bg-surface p-6">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">
                Question {indexQuestion + 1}/{lecon.quiz.length}
              </p>
              <div className="h-1.5 rounded-full bg-border overflow-hidden mb-5" aria-hidden="true">
                <div
                  className="h-full bg-primary transition-all"
                  style={{ width: `${((indexQuestion + (quizRepondu ? 1 : 0)) / lecon.quiz.length) * 100}%` }}
                />
              </div>

              <h2 className="font-bold text-lg leading-snug">{lecon.quiz[indexQuestion].question}</h2>

              <div className="mt-4 space-y-2">
                {lecon.quiz[indexQuestion].options.map((option, i) => {
                  const choix = reponses[indexQuestion];
                  const repondu = choix !== undefined;
                  const estCorrecte = i === lecon.quiz[indexQuestion].correctIndex;
                  const estChoixUtilisateur = choix === i;
                  return (
                    <button
                      key={i}
                      type="button"
                      disabled={repondu}
                      onClick={() => repondre(i)}
                      className={`w-full text-left rounded-md border px-4 py-3 text-sm transition-colors ${
                        repondu
                          ? estCorrecte
                            ? "border-success bg-success/10 font-semibold"
                            : estChoixUtilisateur
                              ? "border-danger bg-danger/10"
                              : "border-border opacity-60"
                          : "border-border hover:border-primary hover:bg-primary/5"
                      }`}
                    >
                      <span className="inline-flex items-center gap-2">
                        {repondu && estCorrecte && <IconCircleCheck size={16} stroke={1.8} className="text-success" />}
                        {repondu && estChoixUtilisateur && !estCorrecte && (
                          <IconCircleX size={16} stroke={1.8} className="text-danger" />
                        )}
                        <span className="font-mono text-xs text-muted-foreground mr-1">{String.fromCharCode(65 + i)}.</span>
                        {option}
                      </span>
                    </button>
                  );
                })}
              </div>

              {quizRepondu && (
                <div
                  className={`mt-4 rounded-md border p-4 ${
                    reponses[indexQuestion] === lecon.quiz[indexQuestion].correctIndex
                      ? "border-success/50 bg-success/10"
                      : "border-danger/50 bg-danger/10"
                  }`}
                >
                  <p className="font-bold text-sm mb-1">
                    {reponses[indexQuestion] === lecon.quiz[indexQuestion].correctIndex ? "Bonne réponse !" : "Réponse incorrecte."}
                  </p>
                  <p className="text-sm text-muted-foreground leading-relaxed">{lecon.quiz[indexQuestion].explanation}</p>
                </div>
              )}

              <div className="mt-5 flex justify-end">
                <button
                  type="button"
                  disabled={!quizRepondu}
                  onClick={questionSuivante}
                  className="inline-flex items-center gap-2 bg-primary hover:bg-primary-hover disabled:opacity-40 text-white font-semibold px-5 py-2.5 rounded-md text-sm transition-colors"
                >
                  {indexQuestion + 1 < lecon.quiz.length ? "Question suivante" : "Valider le lab"}
                  <IconArrowRight size={16} stroke={2} />
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-lg border border-border bg-surface p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-bold">Résultats du quiz</h2>
                <button
                  type="button"
                  onClick={recommencerQuiz}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
                >
                  <IconRefresh size={15} stroke={1.8} />
                  Refaire le quiz
                </button>
              </div>
              <ul className="space-y-3">
                {lecon.quiz.map((q, i) => {
                  const bon = reponses[i] === q.correctIndex;
                  return (
                    <li key={q.id} className="flex items-start gap-2.5 text-sm">
                      {bon ? (
                        <IconCircleCheck size={17} stroke={1.8} className="text-success shrink-0 mt-0.5" />
                      ) : (
                        <IconCircleX size={17} stroke={1.8} className="text-danger shrink-0 mt-0.5" />
                      )}
                      <div>
                        <p className="font-medium">{q.question}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{q.explanation}</p>
                      </div>
                    </li>
                  );
                })}
              </ul>
              <div className="mt-6 flex flex-wrap gap-2">
                <Link
                  href="/dashboard/labs"
                  className="inline-flex items-center gap-2 bg-primary hover:bg-primary-hover text-white rounded-md px-4 py-2.5 text-sm font-semibold transition-colors"
                >
                  <IconFlask size={15} stroke={1.8} />
                  Lab suivant
                </Link>
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-2 border border-border rounded-md px-4 py-2.5 text-sm font-medium hover:bg-background transition-colors"
                >
                  Tableau de bord
                </Link>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Tuteur IA */}
      <button
        type="button"
        onClick={() => setAssistantOuvert(true)}
        aria-label="Ouvrir le tuteur IA"
        className="fixed bottom-5 right-5 z-40 rounded-full bg-primary hover:bg-primary-hover text-white shadow-lg flex items-center justify-center lg:hidden"
        style={{ width: 52, height: 52 }}
      >
        <IconBrain size={22} stroke={1.8} />
      </button>
      <AssistantPanel
        contexte={contexteAssistant}
        ouvert={assistantOuvert}
        onFermer={() => setAssistantOuvert(false)}
      />
    </div>
  );
}
