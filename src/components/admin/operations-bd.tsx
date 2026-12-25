"use client";

// Panneau d'opérations (module 10) : synchronisation du catalogue (seed),
// export JSON complet des données, diffusion d'e-mail de groupe avec
// prévisualisation avant envoi.

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
  IconDatabaseLeak,
  IconDownload,
  IconMailForward,
  IconLoader2,
  IconCheck,
  IconX,
  IconEye,
  IconRefresh,
} from "@tabler/icons-react";

type Cible = "TOUS" | "PRO" | "GRATUIT";

const LIBELLES_CIBLE: Record<Cible, string> = {
  TOUS: "Tous les membres",
  PRO: "Uniquement les membres PRO",
  GRATUIT: "Uniquement les utilisateurs Gratuits",
};

function CarteOperation({
  icone: Icone,
  titre,
  description,
  children,
}: {
  icone: typeof IconDatabaseLeak;
  titre: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-[#374151] bg-[#1F2937] p-5">
      <div className="flex items-start gap-3">
        <span className="w-10 h-10 rounded-lg bg-[#111827] border border-[#374151] flex items-center justify-center shrink-0">
          <Icone size={20} stroke={1.7} className="text-[#1769FF]" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold text-white">{titre}</h3>
          <p className="text-xs text-[#9CA3AF] mt-0.5 leading-relaxed">{description}</p>
        </div>
      </div>
      <div className="mt-4">{children}</div>
    </div>
  );
}

export default function OperationsBd() {
  // --- 1) Synchronisation catalogue ---
  const [syncOuvert, setSyncOuvert] = useState(false);
  const [syncEnCours, setSyncEnCours] = useState(false);
  const [syncResultat, setSyncResultat] = useState<{ ok: boolean; texte: string } | null>(null);

  async function synchroniser() {
    setSyncOuvert(false);
    setSyncEnCours(true);
    setSyncResultat(null);
    try {
      const reponse = await fetch("/api/admin/operations/sync-courses", { method: "POST" });
      const corps = await reponse.json();
      setSyncResultat({
        ok: reponse.ok,
        texte: reponse.ok
          ? `${corps.message} (${corps.questions} questions de quiz, ${Math.round(corps.dureeMs / 100) / 10} s)`
          : (corps.message ?? "Échec."),
      });
    } catch {
      setSyncResultat({ ok: false, texte: "Échec de la requête de synchronisation." });
    } finally {
      setSyncEnCours(false);
    }
  }

  // --- 2) Diffusion e-mail ---
  const [cible, setCible] = useState<Cible>("TOUS");
  const [sujet, setSujet] = useState("");
  const [message, setMessage] = useState("");
  const [apercu, setApercu] = useState<{ corpsHtml: string; nombreDestinataires: number } | null>(null);
  const [envoiOuvert, setEnvoiOuvert] = useState(false);
  const [diffusionEnCours, setDiffusionEnCours] = useState(false);
  const [diffusionResultat, setDiffusionResultat] = useState<{ ok: boolean; texte: string } | null>(null);
  const [erreurForm, setErreurForm] = useState<string | null>(null);

  async function previsualiser() {
    setErreurForm(null);
    try {
      const reponse = await fetch("/api/admin/operations/broadcast", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cible, sujet: sujet.trim(), message: message.trim(), mode: "apercu" }),
      });
      const corps = await reponse.json();
      if (!reponse.ok) {
        setErreurForm(corps.message ?? "Aperçu impossible.");
        return;
      }
      setApercu({ corpsHtml: corps.corpsHtml, nombreDestinataires: corps.nombreDestinataires });
    } catch {
      setErreurForm("Échec de la requête d'aperçu.");
    }
  }

  async function envoyerDiffusion() {
    setEnvoiOuvert(false);
    setDiffusionEnCours(true);
    setDiffusionResultat(null);
    try {
      const reponse = await fetch("/api/admin/operations/broadcast", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cible, sujet: sujet.trim(), message: message.trim(), mode: "envoyer" }),
      });
      const corps = await reponse.json();
      setDiffusionResultat({ ok: Boolean(corps.ok), texte: corps.message ?? "Réponse inattendue." });
      if (reponse.ok) setApercu(null);
    } catch {
      setDiffusionResultat({ ok: false, texte: "Échec de la requête d'envoi." });
    } finally {
      setDiffusionEnCours(false);
    }
  }

  const formulaireValide = sujet.trim().length >= 3 && message.trim().length >= 10;

  return (
    <div className="space-y-5">
      {/* 1) Synchronisation du catalogue */}
      <CarteOperation
        icone={IconDatabaseLeak}
        titre="Synchronisation du Catalogue"
        description="Recharge ou met à jour les 31 laboratoires (5 parcours) et les 5 défis de revue de code en base Neon, sans terminal. Idempotent : la progression des utilisateurs est conservée."
      >
        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="button"
            onClick={() => setSyncOuvert(true)}
            disabled={syncEnCours}
            className="bg-[#1769FF] hover:bg-[#1254CC] text-white"
          >
            {syncEnCours ? <IconLoader2 size={15} stroke={2} className="animate-spin" /> : <IconRefresh size={15} stroke={2} />}
            Synchroniser / Mettre à jour les 31 cours (Seed)
          </Button>
          {syncResultat && (
            <span
              className="text-xs font-bold inline-flex items-center gap-1"
              style={{ color: syncResultat.ok ? "#10B981" : "#EF4444" }}
              role="status"
            >
              {syncResultat.ok ? <IconCheck size={14} stroke={2} /> : <IconX size={14} stroke={2} />}
              {syncResultat.texte}
            </span>
          )}
        </div>
      </CarteOperation>

      {/* 2) Export / sauvegarde JSON */}
      <CarteOperation
        icone={IconDownload}
        titre="Export / Sauvegarde JSON"
        description="Télécharge un export complet des données (utilisateurs, progressions, abonnements, certificats, transactions) pour archiver une sauvegarde locale à tout moment. Les mots de passe hachés sont exclus."
      >
        <Button
          type="button"
          variant="outline"
          onClick={() => window.open("/api/admin/operations/export", "_blank")}
          className="border-[#374151] bg-[#111827] text-white hover:bg-[#1769FF] hover:border-[#1769FF]"
        >
          <IconDownload size={15} stroke={2} />
          Télécharger un export complet des données (JSON)
        </Button>
      </CarteOperation>

      {/* 3) Diffusion e-mail groupe */}
      <CarteOperation
        icone={IconMailForward}
        titre="Diffusion d'e-mail groupe (Newsletter / Annonce)"
        description="Envoi d'un e-mail officiel HTML via Gmail SMTP aux membres ciblés, avec prévisualisation avant envoi. Les envois sont séquentiels (pause anti-throttling) et journalisés."
      >
        <div className="grid gap-3 md:grid-cols-2">
          <div>
            <label className="text-xs text-[#9CA3AF]" htmlFor="cible-diffusion">
              Cible
            </label>
            <select
              id="cible-diffusion"
              value={cible}
              onChange={(e) => setCible(e.target.value as Cible)}
              className="mt-1 w-full rounded-md border border-[#374151] bg-[#111827] px-3 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#1769FF]"
            >
              {(Object.keys(LIBELLES_CIBLE) as Cible[]).map((c) => (
                <option key={c} value={c}>
                  {LIBELLES_CIBLE[c]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-[#9CA3AF]" htmlFor="sujet-diffusion">
              Sujet (3 à 150 caractères)
            </label>
            <Input
              id="sujet-diffusion"
              value={sujet}
              onChange={(e) => setSujet(e.target.value)}
              maxLength={150}
              placeholder="Ex. : Nouveau parcours Sécurité IA & LLM disponible !"
              className="mt-1 bg-[#111827] border-[#374151] text-white"
            />
          </div>
        </div>
        <div className="mt-3">
          <label className="text-xs text-[#9CA3AF]" htmlFor="message-diffusion">
            Message (les sauts de ligne sont conservés, HTML échappé automatiquement)
          </label>
          <textarea
            id="message-diffusion"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={6}
            maxLength={10000}
            placeholder="Bonjour à toute la communauté FailleLab…"
            className="mt-1 w-full rounded-md border border-[#374151] bg-[#111827] px-3 py-2.5 text-sm text-white placeholder:text-[#6B7280] focus:outline-none focus:ring-2 focus:ring-[#1769FF]"
          />
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Button
            type="button"
            variant="outline"
            disabled={!formulaireValide || diffusionEnCours}
            onClick={previsualiser}
            className="border-[#374151] bg-transparent text-white hover:bg-[#111827]"
          >
            <IconEye size={15} stroke={2} />
            Prévisualiser
          </Button>
          <Button
            type="button"
            disabled={!formulaireValide || diffusionEnCours || !apercu}
            onClick={() => setEnvoiOuvert(true)}
            className="bg-[#1769FF] hover:bg-[#1254CC] text-white"
          >
            {diffusionEnCours ? <IconLoader2 size={15} stroke={2} className="animate-spin" /> : <IconMailForward size={15} stroke={2} />}
            Envoyer la diffusion
          </Button>
          <span className="text-xs text-[#6B7280]">
            L&apos;envoi nécessite une prévisualisation préalable.
          </span>
        </div>
        {erreurForm && (
          <p className="mt-2 text-xs font-bold text-[#EF4444]" role="alert">
            {erreurForm}
          </p>
        )}
        {diffusionResultat && (
          <p
            className="mt-2 text-xs font-bold inline-flex items-center gap-1"
            style={{ color: diffusionResultat.ok ? "#10B981" : "#EF4444" }}
            role="status"
          >
            {diffusionResultat.ok ? <IconCheck size={14} stroke={2} /> : <IconX size={14} stroke={2} />}
            {diffusionResultat.texte}
          </p>
        )}

        {/* Prévisualisation */}
        {apercu && (
          <div className="mt-4 rounded-lg border border-[#1769FF] overflow-hidden">
            <div className="bg-[#111827] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-[#1769FF]">
              <span className="text-xs font-bold text-white">
                Aperçu officiel — {apercu.nombreDestinataires} destinataire
                {apercu.nombreDestinataires > 1 ? "s" : ""} (cible : {LIBELLES_CIBLE[cible]})
              </span>
              <button
                type="button"
                onClick={() => setApercu(null)}
                className="text-xs font-bold text-[#9CA3AF] hover:text-white"
              >
                Fermer l&apos;aperçu
              </button>
            </div>
            <iframe
              title="Prévisualisation de l'e-mail"
              srcDoc={`<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;padding:24px;background:#F9FAFB">${apercu.corpsHtml.replace(
                /<h2[\s\S]*?<\/h2>/,
                ""
              )}<div style="max-width:560px;margin:0 auto"></div></body></html>`}
              className="w-full h-96 bg-white"
              sandbox=""
            />
            <p className="text-[10px] text-[#6B7280] px-4 py-2 bg-[#111827]">
              L&apos;e-mail réel est habillé de l&apos;en-tête et du pied de page officiels FailleLab.
            </p>
          </div>
        )}
      </CarteOperation>

      {/* Confirmation de synchronisation */}
      <AlertDialog open={syncOuvert} onOpenChange={setSyncOuvert}>
        <AlertDialogContent className="bg-[#1F2937] border-[#374151] text-white">
          <AlertDialogHeader>
            <AlertDialogTitle>Lancer la synchronisation du catalogue ?</AlertDialogTitle>
            <AlertDialogDescription className="text-[#9CA3AF]">
              Les 31 cours et 5 défis de revue seront rechargés en base Neon (upsert par slug,
              quiz reconstruits). Aucune progression utilisateur n&apos;est supprimée. L&apos;opération
              peut prendre quelques dizaines de secondes.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-[#374151] bg-transparent text-white hover:bg-[#111827]">
              Annuler
            </AlertDialogCancel>
            <AlertDialogAction
              className="bg-[#1769FF] text-white hover:bg-[#1254CC] font-bold"
              onClick={synchroniser}
            >
              Synchroniser maintenant
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Confirmation d'envoi de diffusion */}
      <AlertDialog open={envoiOuvert} onOpenChange={setEnvoiOuvert}>
        <AlertDialogContent className="bg-[#1F2937] border-[#374151] text-white">
          <AlertDialogHeader>
            <AlertDialogTitle>Envoyer la diffusion ?</AlertDialogTitle>
            <AlertDialogDescription className="text-[#9CA3AF]">
              Sujet : <strong className="text-white">{sujet.trim()}</strong>
              <br />
              Cible : <strong className="text-white">{LIBELLES_CIBLE[cible]}</strong>
              {apercu && (
                <>
                  <br />
                  Destinataires : <strong className="text-white">{apercu.nombreDestinataires}</strong>
                </>
              )}
              <br />
              L&apos;envoi est définitif et journalisé dans le journal d&apos;audit.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-[#374151] bg-transparent text-white hover:bg-[#111827]">
              Annuler
            </AlertDialogCancel>
            <AlertDialogAction
              className="bg-[#1769FF] text-white hover:bg-[#1254CC] font-bold"
              onClick={envoyerDiffusion}
            >
              Envoyer aux destinataires
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
