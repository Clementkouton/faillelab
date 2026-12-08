"use client";

// Catalogue des défis communautaires : grille filtrable par langage,
// taux de réussite, participants + modale de création (Monaco) qui génère
// une URL publique /defi/[slug] copiable.

import dynamic from "next/dynamic";
import { useMemo, useRef, useState } from "react";
import {
  IconPlus,
  IconTrophy,
  IconUsers,
  IconLoader2,
  IconX,
  IconCopy,
  IconCircleCheck,
  IconShare,
  IconCodePlus,
  IconTargetArrow,
  IconEye,
} from "@tabler/icons-react";
import { useTheme } from "next-themes";
import { HlCode } from "@/components/code/hl-code";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => (
    <div className="h-full flex items-center justify-center bg-surface text-muted-foreground text-sm">
      Chargement de Monaco…
    </div>
  ),
});

interface Defi {
  slug: string;
  titre: string;
  auteur: string;
  langage: string;
  nbLignes: number;
  tauxReussite: number | null;
  participants: number;
}

const LANGAGES = ["javascript", "php", "python", "sql"] as const;

const BADGE_LANGAGE: Record<string, string> = {
  javascript: "bg-[#F59E0B]/10 text-[#F59E0B] border-[#F59E0B]/40",
  php: "bg-[#1769FF]/10 text-[#1769FF] border-[#1769FF]/40",
  python: "bg-[#10B981]/10 text-[#10B981] border-[#10B981]/40",
  sql: "bg-[#EF4444]/10 text-[#EF4444] border-[#EF4444]/40",
};

export default function CatalogueDefis({ defis }: { defis: Defi[] }) {
  const [filtre, setFiltre] = useState<string>("tous");
  const [modale, setModale] = useState(false);
  const [urlPubliee, setUrlPubliee] = useState<string | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [creation, setCreation] = useState(false);
  const [copie, setCopie] = useState(false);
  const { resolvedTheme } = useTheme();
  const sombreActif = resolvedTheme !== "light";

  // Formulaire
  const [titre, setTitre] = useState("");
  const [langage, setLangage] = useState<(typeof LANGAGES)[number]>("javascript");
  const [code, setCode] = useState("");
  const [ligneVulnerable, setLigneVulnerable] = useState<number | null>(null);
  const [indice, setIndice] = useState("");
  const [explication, setExplication] = useState("");
  const monacoPretRef = useRef(false);

  const nbLignes = useMemo(() => (code ? code.replace(/\n$/, "").split("\n").length : 0), [code]);

  const defisFiltres = defis.filter((d) => filtre === "tous" || d.langage === filtre);

  const publier = async () => {
    setCreation(true);
    setErreur(null);
    try {
      const r = await fetch("/api/custom-challenges", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ titre, langage, code, ligneVulnerable, indice, explication }),
      });
      const d = await r.json();
      if (!r.ok) {
        setErreur(d.message ?? "Publication impossible.");
        return;
      }
      setUrlPubliee(`${window.location.origin}${d.url}`);
      setModale(false);
      setTitre("");
      setCode("");
      setLigneVulnerable(null);
      setIndice("");
      setExplication("");
    } catch {
      setErreur("Réseau indisponible.");
    } finally {
      setCreation(false);
    }
  };

  const copierLien = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopie(true);
      setTimeout(() => setCopie(false), 2000);
    } catch {
      // presse-papiers indisponible
    }
  };

  const formulaireValide =
    titre.trim().length >= 5 &&
    nbLignes >= 5 &&
    nbLignes <= 40 &&
    typeof ligneVulnerable === "number" &&
    ligneVulnerable >= 1 &&
    ligneVulnerable <= nbLignes &&
    indice.trim().length >= 10 &&
    explication.trim().length >= 20;

  return (
    <div className="space-y-5">
      {/* Filtres + création */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex rounded-lg border border-border dark:border-[#374151] overflow-hidden flex-wrap">
          <button
            type="button"
            onClick={() => setFiltre("tous")}
            className={`px-3 py-2 text-xs font-bold ${filtre === "tous" ? "bg-[#1769FF] text-white" : "hover:bg-muted dark:hover:bg-[#1F2937]"}`}
          >
            Tous
          </button>
          {LANGAGES.map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => setFiltre(l)}
              className={`px-3 py-2 text-xs font-bold capitalize ${filtre === l ? "bg-[#1769FF] text-white" : "hover:bg-muted dark:hover:bg-[#1F2937]"}`}
            >
              {l}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setModale(true)}
          className="ml-auto inline-flex items-center gap-2 rounded-md bg-[#1769FF] px-4 py-2 text-sm font-bold text-white hover:bg-[#1254CC] transition-colors"
        >
          <IconPlus size={16} stroke={2} />
          Créer un défi
        </button>
      </div>

      {/* Grille */}
      {defisFiltres.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border dark:border-[#374151] p-8 text-center text-sm text-muted-foreground">
          Aucun défi pour ce filtre (ou base en cours d&apos;approvisionnement). Soyez le premier :
          créez une énigme de revue de code et partagez son lien public.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {defisFiltres.map((d) => (
            <a
              key={d.slug}
              href={`/defi/${d.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="group rounded-xl border border-border bg-surface p-5 hover:border-[#1769FF] hover:shadow-md transition-all dark:border-[#374151] dark:bg-[#1F2937]"
            >
              <div className="flex items-start justify-between gap-2">
                <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${BADGE_LANGAGE[d.langage] ?? ""}`}>
                  {d.langage}
                </span>
                <span className="text-[10px] text-muted-foreground whitespace-nowrap">{d.nbLignes} lignes</span>
              </div>
              <h3 className="mt-2.5 font-bold leading-snug group-hover:text-[#1769FF] transition-colors">{d.titre}</h3>
              <p className="mt-1 text-xs text-muted-foreground">par {d.auteur}</p>
              <div className="mt-3 flex items-center gap-4 text-[11px] text-muted-foreground">
                <span className="inline-flex items-center gap-1 text-[#1769FF] font-bold">
                  <IconTargetArrow size={12} stroke={1.8} />
                  {d.tauxReussite === null ? "—" : `${d.tauxReussite} % de réussite`}
                </span>
                <span className="inline-flex items-center gap-1">
                  <IconUsers size={12} stroke={1.8} />
                  {d.participants}
                </span>
              </div>
            </a>
          ))}
        </div>
      )}

      {/* Lien publié */}
      {urlPubliee && (
        <div className="rounded-xl border-2 border-[#10B981] bg-[#10B981]/10 p-5 flex flex-wrap items-center gap-3">
          <IconCircleCheck size={22} stroke={1.8} className="text-[#10B981]" />
          <p className="text-sm font-bold text-[#10B981]">Défi publié ! Partagez le lien :</p>
          <code className="text-xs font-mono bg-background dark:bg-[#111827] border border-border dark:border-[#374151] rounded px-2 py-1">{urlPubliee}</code>
          <div className="ml-auto flex gap-2">
            <button
              type="button"
              onClick={() => copierLien(urlPubliee)}
              className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-xs font-bold hover:bg-muted dark:border-[#374151] dark:hover:bg-[#111827] transition-colors"
            >
              {copie ? <IconCircleCheck size={13} stroke={1.8} className="text-[#10B981]" /> : <IconCopy size={13} stroke={1.8} />}
              Copier
            </button>
            <a
              href={urlPubliee.replace(window.location.origin, "")}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-md bg-[#1769FF] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#1254CC] transition-colors"
            >
              <IconShare size={13} stroke={1.8} />
              Ouvrir
            </a>
          </div>
        </div>
      )}

      {/* Modale de création */}
      {modale && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button type="button" aria-label="Fermer" className="absolute inset-0 bg-black/60" onClick={() => setModale(false)} />
          <div className="relative w-full max-w-3xl rounded-xl border border-border bg-surface p-5 sm:p-6 max-h-[92vh] overflow-y-auto dark:border-[#374151] dark:bg-[#1F2937]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold">Nouveau défi communautaire</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Écrivez un extrait de 5 à 40 lignes contenant UNE faille, sélectionnez la ligne vulnérable,
                  ajoutez un indice et l&apos;explication de la correction.
                </p>
              </div>
              <button type="button" onClick={() => setModale(false)} aria-label="Fermer" className="text-muted-foreground hover:text-foreground">
                <IconX size={20} stroke={1.8} />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div className="grid gap-3 sm:grid-cols-3">
                <label className="block text-sm sm:col-span-2">
                  <span className="text-muted-foreground font-semibold text-xs">Titre du défi</span>
                  <input
                    value={titre}
                    onChange={(e) => setTitre(e.target.value)}
                    placeholder="Fuite de données dans la recherche produit"
                    className="mt-1 w-full rounded-md border border-border bg-background dark:bg-[#111827] px-3 py-2 text-sm"
                  />
                </label>
                <label className="block text-sm">
                  <span className="text-muted-foreground font-semibold text-xs">Langage</span>
                  <select
                    value={langage}
                    onChange={(e) => setLangage(e.target.value as (typeof LANGAGES)[number])}
                    className="mt-1 w-full rounded-md border border-border bg-background dark:bg-[#111827] px-3 py-2 text-sm capitalize"
                  >
                    {LANGAGES.map((l) => (
                      <option key={l} value={l}>{l}</option>
                    ))}
                  </select>
                </label>
              </div>

              <div>
                <p className="text-xs font-semibold text-muted-foreground flex items-center gap-2">
                  <IconCodePlus size={14} stroke={1.8} className="text-[#1769FF]" />
                  Extrait de code — cliquez sur une ligne de l&apos;aperçu pour marquer la faille
                  <span className="ml-auto normal-case">({nbLignes} ligne(s) — entre 5 et 40)</span>
                </p>
                <div className="mt-1.5 grid gap-2 lg:grid-cols-2">
                  <div className="relative rounded-lg overflow-hidden border border-border">
                    <MonacoEditor
                      height="280px"
                      language={langage === "javascript" ? "javascript" : langage}
                      theme={sombreActif ? "faillelab-sombre" : "faillelab-clair"}
                      value={code}
                      onChange={(v) => setCode(v ?? "")}
                      onMount={() => {
                        monacoPretRef.current = true;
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
                        fontSize: 12.5,
                        minimap: { enabled: false },
                        scrollBeyondLastLine: false,
                        automaticLayout: true,
                        lineNumbers: "on",
                        padding: { top: 10, bottom: 10 },
                      }}
                    />
                  </div>
                  <div className="rounded-lg border border-border overflow-hidden dark:border-[#374151]">
                    {code.trim() ? (
                      <HlCode
                        code={code}
                        langage={langage}
                        numerosDeLigne
                        lignesSurlignees={
                          typeof ligneVulnerable === "number"
                            ? [{ ligne: ligneVulnerable, type: "succes" }]
                            : undefined
                        }
                      />
                    ) : (
                      <p className="p-6 text-xs text-muted-foreground text-center">
                        L&apos;aperçu colorisé s&apos;affichera ici dès la première ligne écrite.
                      </p>
                    )}
                  </div>
                </div>
                {/* Sélection de ligne par numéro */}
                <div className="mt-2 flex items-center gap-2 flex-wrap">
                  <span className="text-xs text-muted-foreground">Ligne vulnérable :</span>
                  <input
                    type="number"
                    min={1}
                    max={Math.max(nbLignes, 1)}
                    value={ligneVulnerable ?? ""}
                    onChange={(e) => setLigneVulnerable(e.target.value ? Number(e.target.value) : null)}
                    className="w-16 rounded-md border border-border bg-background dark:bg-[#111827] px-2 py-1 text-xs font-mono"
                  />
                  {nbLignes > 0 && (
                    <span className="text-[10px] text-muted-foreground">
                      (vérifiez que la ligne marquée en bleu dans l&apos;aperçu est bien la faille)
                    </span>
                  )}
                </div>
              </div>

              <label className="block text-sm">
                <span className="text-muted-foreground font-semibold text-xs">Indice (affiché si le joueur échoue)</span>
                <input
                  value={indice}
                  onChange={(e) => setIndice(e.target.value)}
                  placeholder="Une donnée externe est collée directement dans la requête…"
                  className="mt-1 w-full rounded-md border border-border bg-background dark:bg-[#111827] px-3 py-2 text-sm"
                />
              </label>
              <label className="block text-sm">
                <span className="text-muted-foreground font-semibold text-xs">Explication de la correction</span>
                <textarea
                  value={explication}
                  onChange={(e) => setExplication(e.target.value)}
                  rows={3}
                  placeholder="Ligne 8 : la concaténation permet l'injection SQL. Utilisez une requête préparée avec paramètre lié…"
                  className="mt-1 w-full rounded-md border border-border bg-background dark:bg-[#111827] px-3 py-2 text-sm resize-y"
                />
              </label>

              {erreur && <p className="text-xs text-[#EF4444]">{erreur}</p>}

              <div className="flex items-center justify-between gap-3 pt-1">
                <p className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                  <IconEye size={13} stroke={1.8} />
                  La page publique /defi/[slug] est accessible sans compte.
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setModale(false)}
                    className="rounded-md border border-border px-4 py-2 text-sm font-bold hover:bg-muted dark:border-[#374151] dark:hover:bg-[#111827] transition-colors"
                  >
                    Annuler
                  </button>
                  <button
                    type="button"
                    onClick={publier}
                    disabled={creation || !formulaireValide}
                    className="inline-flex items-center gap-2 rounded-md bg-[#1769FF] px-5 py-2 text-sm font-bold text-white hover:bg-[#1254CC] disabled:opacity-40 transition-colors"
                  >
                    {creation ? <IconLoader2 size={15} className="animate-spin" /> : <IconTrophy size={15} stroke={1.8} />}
                    Publier le défi
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
