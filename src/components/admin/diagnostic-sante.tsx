"use client";

// Diagnostic temps réel (module 9) : 4 sondes (Neon, Groq, Saspay, SMTP)
// avec statut et latence, informations d'environnement, e-mail de test.

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  IconRefresh,
  IconLoader2,
  IconCheck,
  IconX,
  IconDatabase,
  IconRobot,
  IconCreditCard,
  IconMail,
  IconSend,
  IconServer,
} from "@tabler/icons-react";

interface Sonde {
  ok: boolean;
  latenceMs: number;
  message: string;
  details?: Record<string, unknown>;
}

interface RapportSante {
  baseDeDonnees: Sonde;
  groq: Sonde;
  saspay: Sonde;
  smtp: Sonde;
  environnement: Record<string, string>;
  horodatage: string;
}

const VERT = "#10B981";
const ROUGE = "#EF4444";

function PointStatut({ ok }: { ok: boolean }) {
  return (
    <span
      className="w-2.5 h-2.5 rounded-full shrink-0"
      style={{ background: ok ? VERT : ROUGE }}
      aria-hidden="true"
    />
  );
}

function EnTeteService({
  icone: Icone,
  titre,
  sonde,
}: {
  icone: typeof IconDatabase;
  titre: string;
  sonde: Sonde;
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="w-10 h-10 rounded-lg bg-[#111827] border border-[#374151] flex items-center justify-center shrink-0">
        <Icone size={20} stroke={1.7} className="text-[#1769FF]" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <PointStatut ok={sonde.ok} />
          <h3 className="text-sm font-semibold text-white">{titre}</h3>
          <span
            className="text-[10px] font-bold rounded-full px-2 py-0.5 border"
            style={{
              color: sonde.ok ? VERT : ROUGE,
              borderColor: sonde.ok ? VERT : ROUGE,
              background: sonde.ok ? "rgba(16,185,129,0.1)" : "rgba(239,68,68,0.1)",
            }}
          >
            {sonde.ok ? "Opérationnel" : "Erreur"}
          </span>
          {sonde.latenceMs > 0 && (
            <span className="text-xs font-bold tabular-nums text-[#9CA3AF]">{sonde.latenceMs} ms</span>
          )}
        </div>
        <p className="text-xs text-[#9CA3AF] mt-1 break-words">{sonde.message}</p>
      </div>
    </div>
  );
}

export default function DiagnosticSante() {
  const [rapport, setRapport] = useState<RapportSante | null>(null);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);
  const [testEnCours, setTestEnCours] = useState(false);
  const [messageTest, setMessageTest] = useState<{ ok: boolean; texte: string } | null>(null);

  const charger = useCallback(async () => {
    setChargement(true);
    setErreur(null);
    try {
      const reponse = await fetch("/api/admin/health");
      if (!reponse.ok) throw new Error();
      setRapport(await reponse.json());
    } catch {
      setErreur("Impossible d'exécuter les sondes de santé.");
    } finally {
      setChargement(false);
    }
  }, []);

  useEffect(() => {
    charger();
  }, [charger]);

  async function envoyerTest() {
    setTestEnCours(true);
    setMessageTest(null);
    try {
      const reponse = await fetch("/api/admin/health", { method: "POST" });
      const corps = await reponse.json();
      setMessageTest({ ok: Boolean(corps.ok), texte: corps.message ?? "Réponse inattendue." });
    } catch {
      setMessageTest({ ok: false, texte: "Échec de la requête de test." });
    } finally {
      setTestEnCours(false);
    }
  }

  const tables = (rapport?.baseDeDonnees.details?.tables ?? []) as { nom: string; total: number | null }[];
  const dernierWebhook = rapport?.saspay.details?.dernierWebhook as
    | { reference: string; statut: string; date: string }
    | null
    | undefined;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          size="sm"
          onClick={charger}
          disabled={chargement}
          className="bg-[#1769FF] hover:bg-[#1254CC] text-white"
        >
          {chargement ? <IconLoader2 size={15} stroke={2} className="animate-spin" /> : <IconRefresh size={15} stroke={2} />}
          Relancer le diagnostic
        </Button>
        {rapport && (
          <span className="text-xs text-[#9CA3AF]">
            Dernier diagnostic :{" "}
            {new Date(rapport.horodatage).toLocaleString("fr-FR")}
          </span>
        )}
      </div>

      {erreur && (
        <p className="rounded-lg border border-[#EF4444] bg-[#EF4444]/10 px-4 py-3 text-sm text-[#EF4444]">
          {erreur}
        </p>
      )}

      {!rapport && chargement && (
        <p className="text-sm text-[#9CA3AF] flex items-center gap-2 py-8 justify-center">
          <IconLoader2 size={16} stroke={2} className="animate-spin text-[#1769FF]" />
          Sondes en cours…
        </p>
      )}

      {rapport && (
        <>
          <div className="grid gap-4 md:grid-cols-2">
            {/* 1. Base de données Neon */}
            <div className="rounded-xl border border-[#374151] bg-[#1F2937] p-5 space-y-4">
              <EnTeteService icone={IconDatabase} titre="Base de données Neon PostgreSQL" sonde={rapport.baseDeDonnees} />
              {tables.length > 0 && (
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                  {tables.map((table) => (
                    <div key={table.nom} className="rounded-md bg-[#111827] border border-[#374151] px-2.5 py-1.5">
                      <p className="text-[10px] text-[#6B7280] truncate">{table.nom}</p>
                      <p className="text-sm font-bold text-white tabular-nums">
                        {table.total ?? "—"}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 2. API Groq */}
            <div className="rounded-xl border border-[#374151] bg-[#1F2937] p-5 space-y-4">
              <EnTeteService icone={IconRobot} titre="API Intelligence Artificielle Groq" sonde={rapport.groq} />
              {rapport.groq.details?.modele ? (
                <p className="text-xs text-[#9CA3AF]">
                  Modèle actif : <strong className="text-white">{String(rapport.groq.details.modele)}</strong>
                </p>
              ) : null}
            </div>

            {/* 3. Saspay */}
            <div className="rounded-xl border border-[#374151] bg-[#1F2937] p-5 space-y-4">
              <EnTeteService icone={IconCreditCard} titre="Passerelle de paiement Saspay" sonde={rapport.saspay} />
              {dernierWebhook && (
                <div className="rounded-md bg-[#111827] border border-[#374151] px-3 py-2 text-xs">
                  <p className="text-[#6B7280]">Dernier événement reçu</p>
                  <p className="text-white font-bold">{dernierWebhook.reference}</p>
                  <p className="mt-0.5 flex items-center gap-2">
                    <span
                      className="font-bold"
                      style={{ color: dernierWebhook.statut === "SUCCESS" ? VERT : dernierWebhook.statut === "PENDING" ? "#F59E0B" : ROUGE }}
                    >
                      {dernierWebhook.statut}
                    </span>
                    <span className="text-[#6B7280]">
                      {new Date(dernierWebhook.date).toLocaleString("fr-FR")}
                    </span>
                  </p>
                </div>
              )}
            </div>

            {/* 4. SMTP Gmail */}
            <div className="rounded-xl border border-[#374151] bg-[#1F2937] p-5 space-y-4">
              <EnTeteService icone={IconMail} titre="Serveur d'e-mails Gmail SMTP" sonde={rapport.smtp} />
              <div className="flex flex-wrap items-center gap-3">
                <Button
                  type="button"
                  size="sm"
                  onClick={envoyerTest}
                  disabled={testEnCours}
                  className="bg-[#1769FF] hover:bg-[#1254CC] text-white"
                >
                  {testEnCours ? <IconLoader2 size={15} stroke={2} className="animate-spin" /> : <IconSend size={15} stroke={2} />}
                  Envoyer un e-mail de test à mon adresse
                </Button>
                {messageTest && (
                  <span
                    className="text-xs font-bold inline-flex items-center gap-1"
                    style={{ color: messageTest.ok ? VERT : ROUGE }}
                    role="status"
                  >
                    {messageTest.ok ? <IconCheck size={14} stroke={2} /> : <IconX size={14} stroke={2} />}
                    {messageTest.texte}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Environnement */}
          <div className="rounded-xl border border-[#374151] bg-[#1F2937] p-5">
            <div className="flex items-center gap-2 mb-3">
              <IconServer size={18} stroke={1.7} className="text-[#1769FF]" />
              <h3 className="text-sm font-semibold text-white">Informations d'environnement</h3>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
              {Object.entries(rapport.environnement).map(([cle, valeur]) => (
                <div key={cle} className="rounded-md bg-[#111827] border border-[#374151] px-3 py-2">
                  <p className="text-[10px] text-[#6B7280]">{cle}</p>
                  <p className="text-sm font-bold text-white truncate" title={valeur}>
                    {valeur}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
