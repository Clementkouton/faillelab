"use client";

// Analyseur de dépendances : éditeur Monaco (JSON) + 2 exemples en 1 clic,
// rapport visuel (cartes critiques/modérées/sûres, tableau détaillé des CVE)
// et commande de correction prête à copier. Repli éditeur simple si Monaco
// (CDN) est indisponible.

import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import {
  IconSparkles,
  IconLoader2,
  IconBug,
  IconCircleCheck,
  IconAlertTriangle,
  IconPackages,
  IconCopy,
  IconTerminal2,
  IconCircleX,
  IconRefresh,
  IconFileCode,
} from "@tabler/icons-react";
import { useTheme } from "next-themes";
import { EXEMPLE_PACKAGE_JSON, EXEMPLE_COMPOSER_JSON, commandeCorrection, type RapportDependances } from "@/lib/analyse-deps";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => (
    <div className="h-full flex items-center justify-center bg-surface text-muted-foreground text-sm">
      Chargement de Monaco…
    </div>
  ),
});

interface ReponseApi extends RapportDependances {
  format: "npm" | "composer";
  nomProjet: string;
}

export default function AnalyseurDependances() {
  const [json, setJson] = useState(EXEMPLE_PACKAGE_JSON);
  const [rapport, setRapport] = useState<ReponseApi | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);
  const [commandeCopiee, setCommandeCopiee] = useState(false);
  const [monacoPret, setMonacoPret] = useState(false);
  const [repliForce, setRepliForce] = useState(false);
  const minuteurRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { resolvedTheme } = useTheme();
  const sombreActif = resolvedTheme !== "light";

  const analyser = async () => {
    setEnCours(true);
    setErreur(null);
    setRapport(null);
    try {
      const reponse = await fetch("/api/tools/dependencies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ json }),
      });
      const donnees = await reponse.json();
      if (!reponse.ok) {
        setErreur(donnees.message ?? "Analyse impossible pour le moment.");
      } else {
        setRapport(donnees as ReponseApi);
      }
    } catch {
      setErreur("Réseau indisponible — réessayez.");
    } finally {
      setEnCours(false);
    }
  };

  const copierCommande = async () => {
    if (!rapport) return;
    try {
      await navigator.clipboard.writeText(commandeCorrection(rapport, rapport.format));
      setCommandeCopiee(true);
      setTimeout(() => setCommandeCopiee(false), 2000);
    } catch {
      // presse-papiers indisponible
    }
  };

  const critiques = rapport?.paquets.filter((p) => p.severite === "critique").length ?? 0;
  const moderees = rapport?.paquets.filter((p) => p.severite === "moderee").length ?? 0;
  const sures = rapport?.paquets.filter((p) => p.severite === "sure").length ?? 0;
  const aCorriger = rapport?.paquets.filter((p) => p.severite !== "sure") ?? [];

  return (
    <div className="grid gap-5 xl:grid-cols-2">
      {/* Éditeur d'entrée */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setJson(EXEMPLE_PACKAGE_JSON)}
            className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-xs font-bold hover:border-[#1769FF] hover:text-[#1769FF] dark:border-[#374151] dark:hover:bg-[#1769FF]/10 transition-colors"
          >
            <IconFileCode size={14} stroke={1.8} />
            Tester un package.json vulnérable
          </button>
          <button
            type="button"
            onClick={() => setJson(EXEMPLE_COMPOSER_JSON)}
            className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-xs font-bold hover:border-[#1769FF] hover:text-[#1769FF] dark:border-[#374151] dark:hover:bg-[#1769FF]/10 transition-colors"
          >
            <IconFileCode size={14} stroke={1.8} />
            Tester un composer.json vulnérable
          </button>
        </div>

        <div className="relative rounded-lg overflow-hidden border border-border">
          {repliForce && !monacoPret ? (
            <textarea
              value={json}
              onChange={(e) => setJson(e.target.value)}
              spellCheck={false}
              aria-label="JSON des dépendances"
              style={{ height: 380 }}
              className="w-full bg-white text-[#111827] font-mono text-[13px] leading-relaxed p-4 focus:outline-none resize-y dark:bg-[#0b1220] dark:text-[#E5E7EB]"
            />
          ) : (
            <>
              <MonacoEditor
                height="380px"
                language="json"
                theme={sombreActif ? "faillelab-sombre" : "faillelab-clair"}
                value={json}
                onChange={(v) => setJson(v ?? "")}
                onMount={() => {
                  setMonacoPret(true);
                  if (minuteurRef.current) clearTimeout(minuteurRef.current);
                }}
                beforeMount={(monaco) => {
                  monaco.editor.defineTheme("faillelab-sombre", {
                    base: "vs-dark",
                    inherit: true,
                    rules: [{ token: "comment", foreground: "6B7280", fontStyle: "italic" }],
                    colors: {
                      "editor.background": "#0B1220",
                      "editorLineNumber.foreground": "#374151",
                      "editor.selectionBackground": "#1769FF55",
                    },
                  });
                  monaco.editor.defineTheme("faillelab-clair", {
                    base: "vs",
                    inherit: true,
                    rules: [{ token: "comment", foreground: "6B7280", fontStyle: "italic" }],
                    colors: {
                      "editor.background": "#FFFFFF",
                      "editorLineNumber.foreground": "#9CA3AF",
                      "editor.selectionBackground": "#1769FF33",
                    },
                  });
                }}
                options={{
                  fontSize: 13,
                  minimap: { enabled: false },
                  formatOnPaste: true,
                  scrollBeyondLastLine: false,
                  automaticLayout: true,
                  tabSize: 2,
                  padding: { top: 12, bottom: 12 },
                }}
              />
              {!monacoPret && !repliForce && (
                <button
                  type="button"
                  onClick={() => setRepliForce(true)}
                  className="absolute top-2 right-2 inline-flex items-center gap-1 text-[11px] text-muted-foreground bg-background border border-border rounded px-2 py-1 hover:text-foreground"
                >
                  Éditeur simple
                </button>
              )}
            </>
          )}
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={analyser}
            disabled={enCours}
            className="inline-flex items-center gap-2 rounded-md bg-[#1769FF] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#1254CC] disabled:opacity-50 transition-colors"
          >
            {enCours ? <IconLoader2 size={16} className="animate-spin" /> : <IconSparkles size={16} stroke={1.8} />}
            {enCours ? "Analyse IA en cours…" : "Analyser avec l'IA"}
          </button>
          <button
            type="button"
            onClick={() => {
              setJson(EXEMPLE_PACKAGE_JSON);
              setRapport(null);
              setErreur(null);
            }}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground transition-colors"
          >
            <IconRefresh size={14} stroke={1.8} />
            Effacer
          </button>
        </div>
        {erreur && (
          <p className="text-xs text-[#EF4444] flex items-center gap-1.5">
            <IconCircleX size={14} stroke={1.8} /> {erreur}
          </p>
        )}
      </div>

      {/* Rapport */}
      <div className="space-y-4">
        {!rapport && !enCours && (
          <div className="rounded-xl border border-dashed border-border dark:border-[#374151] p-8 text-center text-sm text-muted-foreground">
            <IconPackages size={34} stroke={1.5} className="mx-auto text-muted-foreground/50" />
            <p className="mt-3">
              Le rapport apparaîtra ici : nombre de paquets analysés, failles critiques,
              vulnérabilités modérées et paquets sains, avec les correctifs à appliquer.
            </p>
          </div>
        )}

        {enCours && (
          <div className="rounded-xl border border-border dark:border-[#374151] p-8 text-center text-sm text-muted-foreground flex flex-col items-center gap-2">
            <IconLoader2 size={30} className="animate-spin text-[#1769FF]" />
            Lecture des versions, comparaison aux CVE connues…
          </div>
        )}

        {rapport && (
          <>
            <div className="grid grid-cols-4 gap-2">
              {[
                { valeur: rapport.paquets.length, label: "Paquets analysés", icone: IconPackages, couleur: "text-[#1769FF] border-[#1769FF]/40 bg-[#1769FF]/10" },
                { valeur: critiques, label: "Critiques", icone: IconBug, couleur: "text-[#EF4444] border-[#EF4444]/40 bg-[#EF4444]/10" },
                { valeur: moderees, label: "Modérées", icone: IconAlertTriangle, couleur: "text-[#F59E0B] border-[#F59E0B]/40 bg-[#F59E0B]/10" },
                { valeur: sures, label: "Sûrs", icone: IconCircleCheck, couleur: "text-[#10B981] border-[#10B981]/40 bg-[#10B981]/10" },
              ].map((carte) => (
                <div key={carte.label} className={`rounded-lg border p-3 text-center ${carte.couleur}`}>
                  <carte.icone size={18} stroke={1.8} className="mx-auto" />
                  <p className="mt-1 text-xl font-extrabold">{carte.valeur}</p>
                  <p className="text-[10px] font-semibold">{carte.label}</p>
                </div>
              ))}
            </div>

            <p className="text-xs text-muted-foreground">
              Moteur : {rapport.moteur === "groq" ? "Groq llama-3.3-70b (analyse IA)" : "base de connaissances locale (hors-ligne)"} — {rapport.resume}
            </p>

            {aCorriger.length > 0 && (
              <div className="rounded-xl border border-border bg-surface overflow-hidden dark:border-[#374151] dark:bg-[#1F2937]">
                <div className="px-4 py-2.5 border-b border-border dark:border-[#374151] flex items-center justify-between gap-2">
                  <p className="text-sm font-bold">Vulnérabilités détectées</p>
                  <button
                    type="button"
                    onClick={copierCommande}
                    className="inline-flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1 text-[11px] font-bold hover:bg-muted dark:border-[#374151] dark:hover:bg-[#111827] transition-colors"
                  >
                    <IconCopy size={12} stroke={1.8} />
                    Copier la commande
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="text-left text-muted-foreground border-b border-border dark:border-[#374151]">
                        <th className="px-3 py-2 font-semibold">Paquet</th>
                        <th className="px-3 py-2 font-semibold">Version</th>
                        <th className="px-3 py-2 font-semibold">Type de faille / CVE</th>
                        <th className="px-3 py-2 font-semibold whitespace-nowrap">Recommandée</th>
                      </tr>
                    </thead>
                    <tbody>
                      {aCorriger.map((p) => (
                        <tr key={p.nom} className="border-b border-border/60 dark:border-[#374151]/60">
                          <td className="px-3 py-2 font-mono font-bold">{p.nom}</td>
                          <td className="px-3 py-2 font-mono">{p.version}</td>
                          <td className="px-3 py-2">
                            <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold mr-1.5 ${
                              p.severite === "critique" ? "bg-[#EF4444]/10 text-[#EF4444]" : "bg-[#F59E0B]/10 text-[#F59E0B]"
                            }`}>
                              {p.severite === "critique" ? "CRITIQUE" : "MODÉRÉE"}
                            </span>
                            {p.reference && <span className="font-mono text-[10px] text-muted-foreground">{p.reference}</span>}
                            <span className="block text-[11px] text-muted-foreground mt-0.5">{p.probleme}</span>
                          </td>
                          <td className="px-3 py-2 font-mono text-[#10B981] whitespace-nowrap">{p.versionRecommandee}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="border-t border-border dark:border-[#374151] p-3">
                  <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
                    <IconTerminal2 size={12} stroke={1.8} />
                    Commande de correction
                  </p>
                  <pre className="rounded-lg bg-[#111827] text-[#10B981] px-3 py-2.5 font-mono text-[11px] overflow-x-auto whitespace-pre">
                    {commandeCorrection(rapport, rapport.format)}
                  </pre>
                </div>
              </div>
            )}

            {critiques === 0 && moderees === 0 && (
              <div className="rounded-xl border border-[#10B981]/40 bg-[#10B981]/10 p-4 text-sm text-[#10B981] flex items-center gap-2">
                <IconCircleCheck size={18} stroke={1.8} />
                Aucune vulnérabilité connue détectée dans ces versions.
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
