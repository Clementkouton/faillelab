"use client";

// Panneau de contrôle à chaud (module 7). Chaque contrôle PATCH
// /api/admin/system-config avec retour d'état inline (enregistrement /
// enregistré / erreur). Le mode maintenance exige une confirmation
// (AlertDialog) avant activation.

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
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
  IconTool,
  IconUserPlus,
  IconRobot,
  IconGauge,
  IconSpeakerphone,
  IconLoader2,
  IconCheck,
  IconAlertTriangle,
} from "@tabler/icons-react";

interface ConfigLocale {
  maintenanceMode: boolean;
  maintenanceMessage: string;
  maintenanceEndTime: string | null;
  registrationsOpen: boolean;
  aiAssistantEnabled: boolean;
  freeDailyAiQuota: number;
  globalBannerText: string | null;
  globalBannerActive: boolean;
}

type EtatSauvegarde = "repos" | "enregistre" | "erreur";

function CarteControle({
  icone: Icone,
  titre,
  description,
  children,
}: {
  icone: typeof IconTool;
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

function LigneEtat({ etat }: { etat: EtatSauvegarde }) {
  if (etat === "repos") return null;
  if (etat === "enregistre") {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#10B981]">
        <IconCheck size={14} stroke={2} /> Enregistré
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#EF4444]">
      <IconAlertTriangle size={14} stroke={2} /> Erreur — réessayez
    </span>
  );
}

export default function PanneauMaintenance({ config }: { config: ConfigLocale }) {
  const router = useRouter();
  const [enCours, demarrerTransition] = useTransition();
  const [etat, setEtat] = useState<EtatSauvegarde>("repos");
  const [confirmationOuverte, setConfirmationOuverte] = useState(false);

  const [brouillon, setBrouillon] = useState({
    maintenanceMessage: config.maintenanceMessage,
    maintenanceEndTime: config.maintenanceEndTime ? config.maintenanceEndTime.slice(0, 16) : "",
    freeDailyAiQuota: String(config.freeDailyAiQuota),
    globalBannerText: config.globalBannerText ?? "",
  });
  const [interrupteurs, setInterrupteurs] = useState({
    maintenanceMode: config.maintenanceMode,
    registrationsOpen: config.registrationsOpen,
    aiAssistantEnabled: config.aiAssistantEnabled,
    globalBannerActive: config.globalBannerActive,
  });

  async function envoyer(modifications: Record<string, unknown>) {
    setEtat("repos");
    try {
      const reponse = await fetch("/api/admin/system-config", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(modifications),
      });
      if (!reponse.ok) {
        setEtat("erreur");
        return false;
      }
      setEtat("enregistre");
      demarrerTransition(() => router.refresh());
      setTimeout(() => setEtat("repos"), 2500);
      return true;
    } catch {
      setEtat("erreur");
      return false;
    }
  }

  const occupee = enCours || etat === "enregistre";

  return (
    <div className="space-y-5">
      {/* État inline global */}
      <div className="h-5 flex items-center gap-2 text-xs text-[#9CA3AF]">
        {occupee && <IconLoader2 size={14} stroke={2} className="animate-spin text-[#1769FF]" />}
        <LigneEtat etat={etat} />
      </div>

      {/* Interrupteur général — Mode Maintenance */}
      <div
        className={`rounded-xl border-2 p-5 transition-colors ${
          interrupteurs.maintenanceMode ? "border-[#F59E0B]" : "border-[#374151]"
        } bg-[#1F2937]`}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <span className="w-10 h-10 rounded-lg bg-[#111827] border border-[#374151] flex items-center justify-center shrink-0">
              <IconTool size={20} stroke={1.7} className={interrupteurs.maintenanceMode ? "text-[#F59E0B]" : "text-[#1769FF]"} />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-white">Mode Maintenance — interrupteur général</h2>
              <p className="text-xs text-[#9CA3AF] mt-0.5 leading-relaxed">
                Tous les visiteurs et comptes non-ADMIN voient la page de maintenance dédiée. Les
                administrateurs continuent d&apos;accéder à l&apos;application avec un bandeau orange.
              </p>
            </div>
          </div>
          <Switch
            checked={interrupteurs.maintenanceMode}
            onCheckedChange={(coche) => {
              if (coche) {
                setConfirmationOuverte(true);
              } else {
                setInterrupteurs((v) => ({ ...v, maintenanceMode: false }));
                envoyer({ maintenanceMode: false });
              }
            }}
            disabled={occupee}
            className="shrink-0 data-[state=checked]:bg-[#F59E0B]"
            aria-label="Activer le mode maintenance"
          />
        </div>
        {interrupteurs.maintenanceMode && (
          <p
            role="alert"
            className="mt-4 rounded-lg border border-[#F59E0B] bg-[#F59E0B]/10 px-3 py-2 text-xs font-bold text-[#F59E0B]"
          >
            Maintenance ACTIVE — le site public et le dashboard sont fermés aux non-ADMIN.
          </p>
        )}
      </div>

      {/* Message + compte à rebours de maintenance */}
      <CarteControle
        icone={IconTool}
        titre="Message de maintenance & fin prévue"
        description="Texte affiché sur la page de maintenance et compte à rebours facultatif."
      >
        <textarea
          value={brouillon.maintenanceMessage}
          onChange={(e) => setBrouillon((v) => ({ ...v, maintenanceMessage: e.target.value }))}
          rows={3}
          maxLength={500}
          className="w-full rounded-md border border-[#374151] bg-[#111827] px-3 py-2.5 text-sm text-white placeholder:text-[#6B7280] focus:outline-none focus:ring-2 focus:ring-[#1769FF]"
          placeholder="Message affiché aux visiteurs…"
        />
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <label className="text-xs text-[#9CA3AF]" htmlFor="fin-maintenance">
            Fin prévue (compte à rebours) :
          </label>
          <input
            id="fin-maintenance"
            type="datetime-local"
            value={brouillon.maintenanceEndTime}
            onChange={(e) => setBrouillon((v) => ({ ...v, maintenanceEndTime: e.target.value }))}
            className="rounded-md border border-[#374151] bg-[#111827] px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#1769FF] [color-scheme:dark]"
          />
          <Button
            type="button"
            size="sm"
            disabled={occupee}
            onClick={() =>
              envoyer({
                maintenanceMessage: brouillon.maintenanceMessage.trim() || undefined,
                maintenanceEndTime: brouillon.maintenanceEndTime
                  ? new Date(brouillon.maintenanceEndTime).toISOString()
                  : null,
              })
            }
            className="bg-[#1769FF] hover:bg-[#1254CC] text-white"
          >
            Enregistrer le message
          </Button>
          <LigneEtat etat={etat} />
        </div>
      </CarteControle>

      <div className="grid gap-5 md:grid-cols-2">
        {/* Inscriptions */}
        <CarteControle
          icone={IconUserPlus}
          titre="Ouverture des inscriptions"
          description="Suspend les nouvelles inscriptions sans toucher aux comptes existants."
        >
          <div className="flex items-center justify-between">
            <span className="text-sm text-white">
              {interrupteurs.registrationsOpen ? "Inscriptions ouvertes" : "Inscriptions suspendues"}
            </span>
            <Switch
              checked={interrupteurs.registrationsOpen}
              onCheckedChange={(coche) => {
                setInterrupteurs((v) => ({ ...v, registrationsOpen: coche }));
                envoyer({ registrationsOpen: coche });
              }}
              disabled={occupee}
              className="data-[state=checked]:bg-[#1769FF]"
              aria-label="Ouverture des inscriptions"
            />
          </div>
        </CarteControle>

        {/* IA Groq */}
        <CarteControle
          icone={IconRobot}
          titre="Assistant IA Groq (coupe-circuit)"
          description="Coupe l'accès au tuteur IA en cas de pic de trafic ou d'indisponibilité de l'API. Les ADMIN restent autorisés."
        >
          <div className="flex items-center justify-between">
            <span className="text-sm text-white">
              {interrupteurs.aiAssistantEnabled ? "Assistant IA activé" : "Assistant IA coupé"}
            </span>
            <Switch
              checked={interrupteurs.aiAssistantEnabled}
              onCheckedChange={(coche) => {
                setInterrupteurs((v) => ({ ...v, aiAssistantEnabled: coche }));
                envoyer({ aiAssistantEnabled: coche });
              }}
              disabled={occupee}
              className="data-[state=checked]:bg-[#1769FF]"
              aria-label="Activation de l'assistant IA Groq"
            />
          </div>
        </CarteControle>

        {/* Quota IA */}
        <CarteControle
          icone={IconGauge}
          titre="Quota IA quotidien (Plan Gratuit)"
          description="Modifie en temps réel la limite de requêtes IA par jour des comptes gratuits, sans redéploiement."
        >
          <div className="flex flex-wrap items-center gap-3">
            <Input
              type="number"
              min={0}
              max={1000}
              value={brouillon.freeDailyAiQuota}
              onChange={(e) => setBrouillon((v) => ({ ...v, freeDailyAiQuota: e.target.value }))}
              className="w-28 bg-[#111827] border-[#374151] text-white"
              aria-label="Quota IA quotidien du plan gratuit"
            />
            <span className="text-xs text-[#9CA3AF]">requêtes / jour / compte gratuit</span>
            <Button
              type="button"
              size="sm"
              disabled={occupee}
              onClick={() => envoyer({ freeDailyAiQuota: Math.max(0, parseInt(brouillon.freeDailyAiQuota || "0", 10)) })}
              className="bg-[#1769FF] hover:bg-[#1254CC] text-white"
            >
              Appliquer
            </Button>
            <LigneEtat etat={etat} />
          </div>
        </CarteControle>

        {/* Bannière globale */}
        <CarteControle
          icone={IconSpeakerphone}
          titre="Bannière d'annonce globale"
          description="Bandeau bleu #1769FF affiché en haut de la Landing Page et du Dashboard."
        >
          <Input
            value={brouillon.globalBannerText}
            onChange={(e) => setBrouillon((v) => ({ ...v, globalBannerText: e.target.value }))}
            maxLength={200}
            placeholder="Ex. : Nouveau : Le Parcours Sécurité IA & LLM est disponible !"
            className="bg-[#111827] border-[#374151] text-white"
            aria-label="Texte de la bannière globale"
          />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Switch
                checked={interrupteurs.globalBannerActive}
                onCheckedChange={(coche) => {
                  setInterrupteurs((v) => ({ ...v, globalBannerActive: coche }));
                  envoyer({
                    globalBannerActive: coche,
                    globalBannerText: brouillon.globalBannerText.trim() || null,
                  });
                }}
                disabled={occupee || brouillon.globalBannerText.trim().length === 0}
                className="data-[state=checked]:bg-[#1769FF]"
                aria-label="Afficher la bannière globale"
              />
              <span className="text-sm text-white">
                {interrupteurs.globalBannerActive ? "Bannière affichée" : "Bannière masquée"}
              </span>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={occupee}
              onClick={() => envoyer({ globalBannerText: brouillon.globalBannerText.trim() || null })}
              className="border-[#374151] bg-transparent text-white hover:bg-[#111827]"
            >
              Enregistrer le texte
            </Button>
          </div>
        </CarteControle>
      </div>

      {/* Confirmation d'activation du mode maintenance */}
      <AlertDialog open={confirmationOuverte} onOpenChange={setConfirmationOuverte}>
        <AlertDialogContent className="bg-[#1F2937] border-[#374151] text-white">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-[#F59E0B]">Activer le mode maintenance ?</AlertDialogTitle>
            <AlertDialogDescription className="text-[#9CA3AF]">
              Tous les visiteurs et les comptes non-ADMIN seront immédiatement redirigés vers la
              page de maintenance. Les administrateurs conservent un accès complet. Vous pourrez
              désactiver le mode à tout moment depuis ce même écran.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-[#374151] bg-transparent text-white hover:bg-[#111827]">
              Annuler
            </AlertDialogCancel>
            <AlertDialogAction
              className="bg-[#F59E0B] text-[#111827] hover:bg-[#D97706] font-bold"
              onClick={() => {
                setInterrupteurs((v) => ({ ...v, maintenanceMode: true }));
                envoyer({ maintenanceMode: true });
              }}
            >
              Activer la maintenance
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
