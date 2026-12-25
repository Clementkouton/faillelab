"use client";

// Console de logs (module 8) : filtres instantanés par niveau / catégorie /
// recherche, affichage façon terminal, inspection JSON, actualisation,
// export .json / .csv et purge des entrées de plus de 30 jours.

import { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  IconRefresh,
  IconDownload,
  IconTrash,
  IconSearch,
  IconLoader2,
  IconBrackets,
  IconAlertTriangle,
} from "@tabler/icons-react";

interface EntreeLog {
  id: string;
  level: string;
  category: string;
  message: string;
  actorEmail: string | null;
  ipAddress: string | null;
  metadata: unknown;
  createdAt: string;
}

const NIVEAUX = ["Tous", "SECURITY", "ERROR", "WARNING", "ADMIN", "INFO"] as const;
const CATEGORIES = ["Tous", "AUTH", "BILLING_SASPAY", "AI_GROQ", "ADMIN_ACTION", "SYSTEM"] as const;

/** Charte stricte : SECURITY/ERROR rouge, WARNING orange, ADMIN bleu, INFO gris. */
const STYLE_NIVEAU: Record<string, { texte: string; bord: string; fond: string }> = {
  SECURITY: { texte: "#EF4444", bord: "#EF4444", fond: "rgba(239,68,68,0.12)" },
  ERROR: { texte: "#EF4444", bord: "#EF4444", fond: "rgba(239,68,68,0.12)" },
  WARNING: { texte: "#F59E0B", bord: "#F59E0B", fond: "rgba(245,158,11,0.12)" },
  ADMIN: { texte: "#1769FF", bord: "#1769FF", fond: "rgba(23,105,255,0.12)" },
  INFO: { texte: "#9CA3AF", bord: "#6B7280", fond: "rgba(156,163,175,0.12)" },
};

function BadgeNiveau({ niveau }: { niveau: string }) {
  const style = STYLE_NIVEAU[niveau] ?? STYLE_NIVEAU.INFO;
  return (
    <span
      className="text-[10px] font-bold rounded px-2 py-0.5 border whitespace-nowrap"
      style={{ color: style.texte, borderColor: style.bord, background: style.fond }}
    >
      {niveau}
    </span>
  );
}

function horodatageFr(iso: string): string {
  return new Date(iso).toLocaleString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export default function ConsoleLogs() {
  const [niveau, setNiveau] = useState<string>("Tous");
  const [categorie, setCategorie] = useState<string>("Tous");
  const [recherche, setRecherche] = useState("");
  const [page, setPage] = useState(1);
  const [logs, setLogs] = useState<EntreeLog[]>([]);
  const [total, setTotal] = useState(0);
  const [compteurs, setCompteurs] = useState<{ level: string; total: number }[]>([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);
  const [purgeOuverte, setPurgeOuverte] = useState(false);
  const [purgeMessage, setPurgeMessage] = useState<string | null>(null);
  const [jsonOuvert, setJsonOuvert] = useState<EntreeLog | null>(null);

  const params = useMemo(() => {
    const p = new URLSearchParams({ page: String(page), limite: "80" });
    if (niveau !== "Tous") p.set("niveau", niveau);
    if (categorie !== "Tous") p.set("categorie", categorie);
    if (recherche.trim()) p.set("q", recherche.trim());
    return p;
  }, [niveau, categorie, recherche, page]);

  const charger = useCallback(async () => {
    setChargement(true);
    setErreur(null);
    try {
      const reponse = await fetch(`/api/admin/logs?${params.toString()}`);
      if (!reponse.ok) throw new Error(`HTTP ${reponse.status}`);
      const corps = await reponse.json();
      setLogs(corps.logs ?? []);
      setTotal(corps.total ?? 0);
      setCompteurs(corps.compteurs ?? []);
    } catch {
      setErreur("Impossible de charger les logs.");
    } finally {
      setChargement(false);
    }
  }, [params]);

  useEffect(() => {
    charger();
  }, [charger]);

  async function purger() {
    setPurgeOuverte(false);
    try {
      const reponse = await fetch("/api/admin/logs", { method: "DELETE" });
      const corps = await reponse.json();
      setPurgeMessage(reponse.ok ? `${corps.supprimees} entrées purgées (> 30 jours).` : "Purge échouée.");
      setTimeout(() => setPurgeMessage(null), 5000);
      charger();
    } catch {
      setPurgeMessage("Purge échouée.");
    }
  }

  const totalNonTrie = compteurs.reduce((somme, c) => somme + c.total, 0);
  const pagesTotal = Math.max(1, Math.ceil(total / 80));

  return (
    <div className="space-y-4">
      {/* Barre d'actions */}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          size="sm"
          onClick={charger}
          disabled={chargement}
          className="bg-[#1769FF] hover:bg-[#1254CC] text-white"
        >
          {chargement ? <IconLoader2 size={15} stroke={2} className="animate-spin" /> : <IconRefresh size={15} stroke={2} />}
          Actualiser
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => window.open(`/api/admin/logs/export?format=json&${params.toString()}`, "_blank")}
          className="border-[#374151] bg-[#1F2937] text-white hover:bg-[#111827]"
        >
          <IconDownload size={15} stroke={2} />
          Exporter (.json)
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => window.open(`/api/admin/logs/export?format=csv&${params.toString()}`, "_blank")}
          className="border-[#374151] bg-[#1F2937] text-white hover:bg-[#111827]"
        >
          <IconDownload size={15} stroke={2} />
          Exporter (.csv)
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => setPurgeOuverte(true)}
          className="border-[#EF4444] bg-transparent text-[#EF4444] hover:bg-[#EF4444] hover:text-white"
        >
          <IconTrash size={15} stroke={2} />
          Purger les logs de plus de 30 jours
        </Button>
        {purgeMessage && (
          <span className="text-xs font-bold text-[#10B981]" role="status">
            {purgeMessage}
          </span>
        )}
      </div>

      {/* Filtres */}
      <div className="rounded-xl border border-[#374151] bg-[#1F2937] p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-widest text-[#6B7280] mr-1">Niveau</span>
          {NIVEAUX.map((n) => {
            const compteur = compteurs.find((c) => c.level === n)?.total;
            return (
              <button
                key={n}
                type="button"
                onClick={() => {
                  setNiveau(n);
                  setPage(1);
                }}
                className={`rounded-md px-2.5 py-1 text-xs font-bold border transition-colors ${
                  niveau === n
                    ? "bg-[#1769FF] border-[#1769FF] text-white"
                    : "bg-[#111827] border-[#374151] text-[#9CA3AF] hover:text-white"
                }`}
              >
                {n}
                {n !== "Tous" && typeof compteur === "number" ? ` (${compteur})` : ""}
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-widest text-[#6B7280] mr-1">Catégorie</span>
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => {
                setCategorie(c);
                setPage(1);
              }}
              className={`rounded-md px-2.5 py-1 text-xs font-bold border transition-colors ${
                categorie === c
                  ? "bg-[#1769FF] border-[#1769FF] text-white"
                  : "bg-[#111827] border-[#374151] text-[#9CA3AF] hover:text-white"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
        <div className="relative max-w-md">
          <IconSearch size={15} stroke={1.8} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6B7280]" />
          <Input
            value={recherche}
            onChange={(e) => {
              setRecherche(e.target.value);
              setPage(1);
            }}
            placeholder="Rechercher par e-mail, mot-clé ou adresse IP…"
            className="pl-9 bg-[#111827] border-[#374151] text-white"
            aria-label="Recherche dans les logs"
          />
        </div>
      </div>

      {/* Console */}
      <div className="rounded-xl border border-[#374151] bg-[#111827] overflow-hidden">
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#374151] bg-[#1F2937]">
          <span className="text-xs font-bold uppercase tracking-widest text-[#9CA3AF]">
            Journal des événements — {total} entrée{total > 1 ? "s" : ""} filtrée{total > 1 ? "s" : ""}
            {totalNonTrie !== total ? ` (sur ${totalNonTrie} au total)` : ""}
          </span>
          <span className="text-[10px] text-[#6B7280]">console@faillelab:/var/log/system</span>
        </div>

        {erreur ? (
          <p className="px-4 py-8 text-sm text-[#EF4444] text-center">{erreur}</p>
        ) : chargement ? (
          <p className="px-4 py-8 text-sm text-[#9CA3AF] flex items-center justify-center gap-2">
            <IconLoader2 size={16} stroke={2} className="animate-spin text-[#1769FF]" />
            Chargement du journal…
          </p>
        ) : logs.length === 0 ? (
          <p className="px-4 py-8 text-sm text-[#9CA3AF] text-center">
            Aucune entrée pour ces filtres.
          </p>
        ) : (
          <div className="divide-y divide-[#1F2937] font-mono text-xs">
            {logs.map((log) => (
              <div key={log.id} className="flex flex-wrap items-start gap-x-3 gap-y-1.5 px-4 py-2.5 hover:bg-[#1F2937]/60">
                <span className="text-[#6B7280] tabular-nums whitespace-nowrap">{horodatageFr(log.createdAt)}</span>
                <BadgeNiveau niveau={log.level} />
                <span className="text-[#1769FF] font-bold whitespace-nowrap">{log.category}</span>
                <span className="text-[#E5E7EB] flex-1 min-w-[200px] break-words">{log.message}</span>
                {log.actorEmail && <span className="text-[#9CA3AF] whitespace-nowrap">{log.actorEmail}</span>}
                {log.ipAddress && (
                  <span className="text-[#6B7280] whitespace-nowrap">ip: {log.ipAddress}</span>
                )}
                {log.metadata != null && (
                  <button
                    type="button"
                    onClick={() => setJsonOuvert(log)}
                    className="inline-flex items-center gap-1 rounded border border-[#374151] px-1.5 py-0.5 text-[10px] font-bold text-[#1769FF] hover:bg-[#1769FF] hover:text-white transition-colors"
                  >
                    <IconBrackets size={12} stroke={2} />
                    Inspecter JSON
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Pagination */}
      {pagesTotal > 1 && (
        <div className="flex items-center justify-center gap-3">
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="border-[#374151] bg-[#1F2937] text-white hover:bg-[#111827]"
          >
            Précédent
          </Button>
          <span className="text-xs text-[#9CA3AF]">
            Page {page} / {pagesTotal}
          </span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={page >= pagesTotal}
            onClick={() => setPage((p) => p + 1)}
            className="border-[#374151] bg-[#1F2937] text-white hover:bg-[#111827]"
          >
            Suivant
          </Button>
        </div>
      )}

      {/* Détail JSON */}
      <Dialog open={jsonOuvert !== null} onOpenChange={(ouvert) => !ouvert && setJsonOuvert(null)}>
        <DialogContent className="bg-[#1F2937] border-[#374151] text-white max-w-2xl">
          <DialogHeader>
            <DialogTitle>Metadata de l&apos;événement</DialogTitle>
            <DialogDescription className="text-[#9CA3AF]">
              {jsonOuvert ? `${jsonOuvert.category} — ${horodatageFr(jsonOuvert.createdAt)}` : ""}
            </DialogDescription>
          </DialogHeader>
          <pre className="rounded-lg bg-[#111827] border border-[#374151] p-4 text-xs text-[#E5E7EB] overflow-auto max-h-[50vh] font-mono">
            {jsonOuvert ? JSON.stringify(jsonOuvert.metadata, null, 2) : ""}
          </pre>
        </DialogContent>
      </Dialog>

      {/* Confirmation de purge */}
      <AlertDialog open={purgeOuverte} onOpenChange={setPurgeOuverte}>
        <AlertDialogContent className="bg-[#1F2937] border-[#374151] text-white">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-[#EF4444]">
              <IconAlertTriangle size={20} stroke={2} />
              Purger les logs anciens ?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-[#9CA3AF]">
              Toutes les entrées du journal antérieures à 30 jours seront supprimées
              définitivement. Les entrées récentes sont conservées. Cette action est journalisée.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-[#374151] bg-transparent text-white hover:bg-[#111827]">
              Annuler
            </AlertDialogCancel>
            <AlertDialogAction
              className="bg-[#EF4444] text-white hover:bg-[#DC2626] font-bold"
              onClick={purger}
            >
              Purger
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
