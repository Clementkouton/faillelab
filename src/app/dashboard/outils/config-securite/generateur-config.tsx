"use client";

// Interface du générateur : panneau de configuration à gauche (stack, CSP,
// en-têtes, CORS) et aperçu + score + actions à droite. L'audit IA appelle
// /api/assistant (tuteur Groq) avec la configuration générée en contexte.

import { useMemo, useState } from "react";
import HlCode from "@/components/code/hl-code";
import {
  IconCopy,
  IconDownload,
  IconShieldCheck,
  IconLoader2,
  IconSparkles,
  IconCircleCheck,
  IconCircleX,
  IconRefresh,
  IconServer2,
} from "@tabler/icons-react";
import {
  CONFIG_PAR_DEFAUT,
  calculerScore,
  genererConfig,
  NOMS_FICHIERS,
  type ChoixConfig,
} from "@/lib/generateur-config";

const STACKS: { id: ChoixConfig["stack"]; label: string }[] = [
  { id: "nextjs", label: "Next.js (next.config.ts)" },
  { id: "express", label: "Express.js (Middleware)" },
  { id: "nginx", label: "Nginx (server.conf)" },
  { id: "apache", label: "Apache (.htaccess)" },
  { id: "laravel", label: "Laravel (SecurityHeaders.php)" },
];

const NOTE_COULEUR: Record<string, string> = {
  "A+": "text-[#10B981] border-[#10B981] bg-[#10B981]/10",
  B: "text-[#F59E0B] border-[#F59E0B] bg-[#F59E0B]/10",
  C: "text-[#EF4444] border-[#EF4444] bg-[#EF4444]/10",
};

function Interruption({
  label,
  actif,
  onChange,
}: {
  label: string;
  actif: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex items-center justify-between gap-3 py-1.5 text-sm cursor-pointer">
      <span>{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={actif}
        onClick={() => onChange(!actif)}
        className={`relative h-5 w-9 rounded-full transition-colors shrink-0 ${actif ? "bg-[#1769FF]" : "bg-[#374151]"}`}
      >
        <span
          className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${actif ? "left-[18px]" : "left-0.5"}`}
        />
      </button>
    </label>
  );
}

export default function GenerateurConfig() {
  const [choix, setChoix] = useState<ChoixConfig>(CONFIG_PAR_DEFAUT);
  const [copie, setCopie] = useState(false);
  const [audit, setAudit] = useState<{ enCours: boolean; texte: string; erreur?: string } | null>(null);

  const code = useMemo(() => genererConfig(choix), [choix]);
  const score = useMemo(() => calculerScore(choix), [choix]);
  const meta = NOMS_FICHIERS[choix.stack];

  const maj = <K extends keyof ChoixConfig>(cle: K, valeur: ChoixConfig[K]) =>
    setChoix((c) => ({ ...c, [cle]: valeur }));

  const copier = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopie(true);
      setTimeout(() => setCopie(false), 2000);
    } catch {
      // clipboard indisponible : le fichier reste téléchargeable
    }
  };

  const telecharger = () => {
    const blob = new Blob([code], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = meta.fichier;
    a.click();
    URL.revokeObjectURL(url);
  };

  const auditerAvecGroq = async () => {
    setAudit({ enCours: true, texte: "" });
    try {
      const reponse = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message:
            "Audite cette configuration de sécurité HTTP comme un expert AppSec : signale chaque faiblesse (par ex. 'unsafe-inline', HSTS trop court, CORS trop large) et propose la ligne corrigée. Réponds en français, concis, en Markdown.",
          code,
          langage: "http",
        }),
      });
      if (!reponse.ok || !reponse.body) {
        throw new Error("Le tuteur IA est indisponible pour le moment.");
      }
      const lecteur = reponse.body.getReader();
      const decodeur = new TextDecoder();
      let texte = "";
      for (;;) {
        const { done, value } = await lecteur.read();
        if (done) break;
        texte += decodeur.decode(value, { stream: true });
        setAudit({ enCours: true, texte });
      }
      setAudit({ enCours: false, texte: texte || "(réponse vide)" });
    } catch (e) {
      setAudit({
        enCours: false,
        texte: "",
        erreur: e instanceof Error ? e.message : "Audit impossible pour le moment.",
      });
    }
  };

  return (
    <div className="grid gap-5 xl:grid-cols-2">
      {/* ---------------- Panneau de configuration ---------------- */}
      <div className="space-y-4">
        <section className="rounded-xl border border-border bg-surface p-4 sm:p-5 dark:border-[#374151] dark:bg-[#1F2937]">
          <h2 className="text-sm font-bold flex items-center gap-2">
            <IconServer2 size={16} stroke={1.8} className="text-[#1769FF]" />
            Stack cible
          </h2>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {STACKS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => maj("stack", s.id)}
                className={`rounded-lg border px-3 py-2 text-xs font-semibold text-left transition-colors ${
                  choix.stack === s.id
                    ? "border-[#1769FF] bg-[#1769FF]/10 text-[#1769FF]"
                    : "border-border hover:border-[#1769FF]/50 dark:border-[#374151] dark:hover:bg-[#1769FF]/10"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-border bg-surface p-4 sm:p-5 dark:border-[#374151] dark:bg-[#1F2937]">
          <h2 className="text-sm font-bold">Content-Security-Policy</h2>
          <div className="mt-3 space-y-1">
            <Interruption label="default-src 'self'" actif={choix.cspDefaultSelf} onChange={(v) => maj("cspDefaultSelf", v)} />
            <Interruption label="frame-ancestors 'none'" actif={choix.cspFrameAncestorsNone} onChange={(v) => maj("cspFrameAncestorsNone", v)} />
            <Interruption
              label="Autoriser 'unsafe-inline' (déconseillé)"
              actif={choix.cspUnsafeInline}
              onChange={(v) => maj("cspUnsafeInline", v)}
            />
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="text-xs">
              <span className="text-muted-foreground font-semibold">script-src (domaines de confiance)</span>
              <input
                value={choix.cspScripts}
                onChange={(e) => maj("cspScripts", e.target.value)}
                placeholder="https://cdn.exemple.fr"
                className="mt-1 w-full rounded-md border border-border bg-background dark:bg-[#111827] px-2.5 py-1.5 font-mono text-[11px]"
              />
            </label>
            <label className="text-xs">
              <span className="text-muted-foreground font-semibold">connect-src (API autorisées)</span>
              <input
                value={choix.cspConnect}
                onChange={(e) => maj("cspConnect", e.target.value)}
                placeholder="https://api.exemple.fr"
                className="mt-1 w-full rounded-md border border-border bg-background dark:bg-[#111827] px-2.5 py-1.5 font-mono text-[11px]"
              />
            </label>
            <label className="text-xs">
              <span className="text-muted-foreground font-semibold">style-src (styles externes)</span>
              <input
                value={choix.cspStyles}
                onChange={(e) => maj("cspStyles", e.target.value)}
                placeholder="https://fonts.exemple.fr"
                className="mt-1 w-full rounded-md border border-border bg-background dark:bg-[#111827] px-2.5 py-1.5 font-mono text-[11px]"
              />
            </label>
            <div className="text-xs space-y-1 pt-1">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={choix.cspImgData} onChange={(e) => maj("cspImgData", e.target.checked)} className="accent-[#1769FF]" />
                img-src data:
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={choix.cspImgHttps} onChange={(e) => maj("cspImgHttps", e.target.checked)} className="accent-[#1769FF]" />
                img-src https:
              </label>
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-border bg-surface p-4 sm:p-5 dark:border-[#374151] dark:bg-[#1F2937]">
          <h2 className="text-sm font-bold">En-têtes HTTP critiques</h2>
          <div className="mt-2 space-y-1">
            <Interruption label="Strict-Transport-Security (HSTS)" actif={choix.hstsActif} onChange={(v) => maj("hstsActif", v)} />
            {choix.hstsActif && (
              <div className="pl-4 flex flex-wrap gap-4 text-xs pb-1">
                <label className="flex items-center gap-2">
                  Durée :
                  <select
                    value={choix.hstsAnnees}
                    onChange={(e) => maj("hstsAnnees", Number(e.target.value) as 1 | 2)}
                    className="rounded border border-border bg-background dark:bg-[#111827] px-1.5 py-1"
                  >
                    <option value={1}>1 an</option>
                    <option value={2}>2 ans</option>
                  </select>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={choix.hstsSubdomains} onChange={(e) => maj("hstsSubdomains", e.target.checked)} className="accent-[#1769FF]" />
                  includeSubDomains
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={choix.hstsPreload} onChange={(e) => maj("hstsPreload", e.target.checked)} className="accent-[#1769FF]" />
                  preload
                </label>
              </div>
            )}
            <Interruption label="X-Content-Type-Options: nosniff" actif={choix.nosniff} onChange={(v) => maj("nosniff", v)} />
            <Interruption
              label="Permissions-Policy (caméra, micro, géoloc bloqués)"
              actif={choix.permissionsPolicy}
              onChange={(v) => maj("permissionsPolicy", v)}
            />
          </div>
          <div className="mt-3 flex flex-wrap gap-4 text-xs">
            <label className="flex items-center gap-2">
              X-Frame-Options :
              <select
                value={choix.xfoMode}
                onChange={(e) => maj("xfoMode", e.target.value as ChoixConfig["xfoMode"])}
                className="rounded border border-border bg-background dark:bg-[#111827] px-1.5 py-1"
              >
                <option value="DENY">DENY</option>
                <option value="SAMEORIGIN">SAMEORIGIN</option>
                <option value="aucun">Aucun</option>
              </select>
            </label>
            <label className="flex items-center gap-2">
              Referrer-Policy :
              <select
                value={choix.referrerPolicy}
                onChange={(e) => maj("referrerPolicy", e.target.value as ChoixConfig["referrerPolicy"])}
                className="rounded border border-border bg-background dark:bg-[#111827] px-1.5 py-1"
              >
                <option value="no-referrer">no-referrer</option>
                <option value="strict-origin-when-cross-origin">strict-origin-when-cross-origin</option>
                <option value="aucun">Aucun</option>
              </select>
            </label>
          </div>
        </section>

        <section className="rounded-xl border border-border bg-surface p-4 sm:p-5 dark:border-[#374151] dark:bg-[#1F2937]">
          <h2 className="text-sm font-bold">Politique CORS stricte</h2>
          <label className="block mt-3 text-xs">
            <span className="text-muted-foreground font-semibold">Origines autorisées (une par ligne)</span>
            <textarea
              value={choix.corsOrigines}
              onChange={(e) => maj("corsOrigines", e.target.value)}
              rows={3}
              placeholder="https://faillelab.fr"
              className="mt-1 w-full rounded-md border border-border bg-background dark:bg-[#111827] px-2.5 py-1.5 font-mono text-[11px] resize-y"
            />
          </label>
          <Interruption
            label="Access-Control-Allow-Credentials"
            actif={choix.corsCredentials}
            onChange={(v) => maj("corsCredentials", v)}
          />
          {choix.corsCredentials && (
            <p className="mt-1 text-[11px] text-[#F59E0B]">
              Avec credentials, l&apos;origine doit être explicite — jamais « * ».
            </p>
          )}
        </section>

        <button
          type="button"
          onClick={() => setChoix(CONFIG_PAR_DEFAUT)}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground transition-colors"
        >
          <IconRefresh size={14} stroke={1.8} />
          Réinitialiser le profil recommandé
        </button>
      </div>

      {/* ---------------- Aperçu + audit ---------------- */}
      <div className="space-y-4">
        <section className="rounded-xl border border-border bg-surface overflow-hidden dark:border-[#374151] dark:bg-[#1F2937]">
          <div className="px-4 py-3 border-b border-border dark:border-[#374151] flex items-center gap-3 flex-wrap">
            <p className="text-sm font-bold font-mono">{meta.fichier}</p>
            <span className={`rounded-lg border px-2.5 py-1 text-sm font-extrabold ${NOTE_COULEUR[score.note]}`}>
              Score {score.note}
            </span>
            <span className="ml-auto flex gap-2">
              <button
                type="button"
                onClick={copier}
                className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-xs font-bold hover:bg-muted dark:border-[#374151] dark:hover:bg-[#111827] transition-colors"
              >
                {copie ? <IconCircleCheck size={14} stroke={1.8} className="text-[#10B981]" /> : <IconCopy size={14} stroke={1.8} />}
                {copie ? "Copié" : "Copier le code"}
              </button>
              <button
                type="button"
                onClick={telecharger}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#1769FF] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#1254CC] transition-colors"
              >
                <IconDownload size={14} stroke={1.8} />
                Télécharger
              </button>
            </span>
          </div>
          <div className="max-h-[420px] overflow-auto">
            <HlCode code={code} langage={meta.langage} />
          </div>
          <p className={`px-4 py-2.5 text-xs border-t border-border dark:border-[#374151] ${
            score.note === "A+" ? "text-[#10B981]" : score.note === "B" ? "text-[#F59E0B]" : "text-[#EF4444]"
          }`}>
            {score.raison}
          </p>
        </section>

        <section className="rounded-xl border border-border bg-surface p-4 sm:p-5 dark:border-[#374151] dark:bg-[#1F2937]">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-bold flex items-center gap-2">
              <IconSparkles size={16} stroke={1.8} className="text-[#1769FF]" />
              Audit IA de la configuration
            </h2>
            <button
              type="button"
              onClick={auditerAvecGroq}
              disabled={Boolean(audit?.enCours)}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#1769FF] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#1254CC] disabled:opacity-50 transition-colors"
            >
              {audit?.enCours ? <IconLoader2 size={14} className="animate-spin" /> : <IconShieldCheck size={14} stroke={1.8} />}
              {audit?.enCours ? "Analyse en cours…" : "Auditer cette config avec Groq"}
            </button>
          </div>
          {audit?.erreur && (
            <p className="mt-3 text-xs text-[#EF4444] flex items-center gap-1.5">
              <IconCircleX size={14} stroke={1.8} /> {audit.erreur}
            </p>
          )}
          {audit?.texte && (
            <pre className="mt-3 whitespace-pre-wrap rounded-lg border border-border bg-background dark:bg-[#111827] p-3 text-xs leading-relaxed font-sans dark:border-[#374151]">
              {audit.texte}
            </pre>
          )}
          {!audit && (
            <p className="mt-2 text-xs text-muted-foreground">
              Le tuteur IA relit votre configuration et signale toute faiblesse (unsafe-inline,
              HSTS incomplet, CORS trop permissif) avec les corrections à appliquer.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
