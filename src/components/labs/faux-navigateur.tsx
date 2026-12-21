"use client";

// Faux navigateur interactif : barre d'URL + simulation selon le type de leçon
// + Inspecteur HTTP (DevTools simulé) montrant requêtes, en-têtes et payloads.

import { useState } from "react";
import type { Simulation } from "@/prisma/data/types";
import HlCode from "@/components/code/hl-code";
import {
  IconBrandChrome,
  IconReload,
  IconArrowsDiagonal,
  IconLockAccess,
  IconCircleCheck,
  IconAlertTriangle,
  IconTerminal2,
  IconSend,
  IconX,
  IconEyeOff,
  IconBulb,
  IconWorld,
  IconFileCode,
} from "@tabler/icons-react";

interface Props {
  simulation: Simulation;
  /** Appelé après chaque tentative : exploite=true si la faille est déclenchée. */
  surExploit: (exploite: boolean, payload: string) => void;
}

interface DevTools {
  statut: number;
  corps: string;
  payload: string;
  origine?: string;
}

export default function FauxNavigateur({ simulation, surExploit }: Props) {
  const [devtools, setDevtools] = useState<DevTools | null>(null);
  const [devtoolsOuvert, setDevtoolsOuvert] = useState(true);

  const notifier = (exploite: boolean, payload: string, resultat: DevTools) => {
    setDevtools(resultat);
    setDevtoolsOuvert(true);
    surExploit(exploite, payload);
  };

  const testerPatterns = (texte: string): boolean => {
    return (simulation.patternsReussite ?? []).some((p) => {
      try {
        return new RegExp(p, "i").test(texte);
      } catch {
        return false;
      }
    });
  };

  return (
    <div className="rounded-xl border-2 border-[#374151] bg-[#111827] overflow-hidden">
      {/* Barre d'adresse */}
      <div className="flex items-center gap-2 px-3 py-2.5 bg-[#1F2937] border-b border-[#374151]">
        <span className="flex gap-1.5" aria-hidden="true">
          <span className="w-2.5 h-2.5 rounded-full bg-[#EF4444]" />
          <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]" />
          <span className="w-2.5 h-2.5 rounded-full bg-[#10B981]" />
        </span>
        <IconLockAccess size={14} stroke={1.8} className="text-[#10B981]" aria-hidden="true" />
        <span className="flex-1 bg-[#111827] border border-[#374151] rounded px-2.5 py-1 text-[11px] text-[#9CA3AF] font-mono truncate">
          {simulation.siteUrl}
        </span>
        <IconReload size={14} stroke={1.8} className="text-[#6B7280]" aria-hidden="true" />
        <IconArrowsDiagonal size={14} stroke={1.8} className="text-[#6B7280]" aria-hidden="true" />
      </div>

      {/* Site */}
      <div className="p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-white font-bold text-lg leading-tight">{simulation.siteTitre}</h3>
            <p className="text-xs text-[#9CA3AF] mt-0.5 leading-relaxed">{simulation.siteDescription}</p>
          </div>
          <span className="text-[10px] font-bold tracking-wider text-[#EF4444] bg-[rgba(239,68,68,0.14)] border border-[#EF4444]/40 rounded px-1.5 py-0.5 shrink-0">
            SIMULATION
          </span>
        </div>

        {simulation.type === "connexion" && <VueConnexion simulation={simulation} notifier={notifier} testerPatterns={testerPatterns} />}
        {simulation.type === "commentaires" && <VueCommentaires simulation={simulation} notifier={notifier} testerPatterns={testerPatterns} />}
        {simulation.type === "virement" && <VueVirement simulation={simulation} notifier={notifier} />}
        {simulation.type === "factures" && <VueFactures simulation={simulation} notifier={notifier} testerPatterns={testerPatterns} />}
        {simulation.type === "fuite-md5" && <VueFuiteMd5 simulation={simulation} notifier={notifier} testerPatterns={testerPatterns} />}
        {simulation.type === "chatbot" && <VueChatbot simulation={simulation} notifier={notifier} testerPatterns={testerPatterns} />}
        {simulation.type === "url" && <VueUrl simulation={simulation} notifier={notifier} testerPatterns={testerPatterns} />}
        {simulation.type === "terminal" && <VueTerminal simulation={simulation} notifier={notifier} testerPatterns={testerPatterns} />}
        {simulation.type === "editeur" && <VueEditeur simulation={simulation} notifier={notifier} testerPatterns={testerPatterns} />}
      </div>

      {/* Inspecteur HTTP (DevTools simulé) */}
      <div className="border-t border-[#374151] bg-[#0B1220]">
        <button
          type="button"
          onClick={() => setDevtoolsOuvert((v) => !v)}
          className="w-full flex items-center gap-2 px-4 py-2.5 text-left"
          aria-expanded={devtoolsOuvert}
        >
          <IconTerminal2 size={15} stroke={1.8} className="text-[#1769FF]" />
          <span className="text-xs font-bold tracking-wider text-[#9CA3AF] uppercase">Inspecteur HTTP</span>
          {devtools && (
            <span className={`text-[10px] font-mono font-bold ml-2 ${devtools.statut < 400 ? "text-[#6EE7B7]" : "text-[#FCA5A5]"}`}>
              {simulation.devtools.methode} · {devtools.statut}
            </span>
          )}
          <span className="ml-auto text-[#6B7280]">{devtoolsOuvert ? "▾" : "▸"}</span>
        </button>
        {devtoolsOuvert && (
          <div className="px-4 pb-4 space-y-2.5">
            {!devtools && (
              <p className="text-xs text-[#6B7280] font-mono">
                Aucune requête interceptée — interagissez avec le site ci-dessus.
              </p>
            )}
            {devtools && (
              <>
                <div className="text-[11px] font-mono space-y-1">
                  <p className="text-[#E5E7EB]">
                    <span className="text-[#1769FF] font-bold">{simulation.devtools.methode}</span> {simulation.devtools.url}
                  </p>
                  <p className="text-[#9CA3AF]">
                    Origin: {devtools.origine ?? "https://" + simulation.siteUrl.replace(/^https?:\/\//, "").split("/")[0]}
                  </p>
                  {devtools.payload && (
                    <p className="text-[#FCA5A5] truncate">Payload: {devtools.payload}</p>
                  )}
                  <p className={devtools.statut < 400 ? "text-[#6EE7B7]" : "text-[#FCA5A5]"}>Statut: {devtools.statut}</p>
                </div>
                <HlCode code={devtools.corps} langage="nodejs" />
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Type "connexion" : formulaire vulnérable                            */
/* ------------------------------------------------------------------ */

function VueConnexion({
  simulation,
  notifier,
  testerPatterns,
}: {
  simulation: Simulation;
  notifier: (e: boolean, p: string, d: DevTools) => void;
  testerPatterns: (t: string) => boolean;
}) {
  const [valeurs, setValeurs] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<{ type: "succes" | "echec" | null }>({ type: null });

  const soumettre = () => {
    const payload = simulation.champs?.map((c) => `${c.nom}=${valeurs[c.nom] ?? ""}`).join("&") ?? "";
    const exploite = simulation.champs?.some((c) => testerPatterns(valeurs[c.nom] ?? "")) ?? false;
    notifier(exploite, payload, {
      statut: exploite ? simulation.devtools.statutSucces : simulation.devtools.statutEchec,
      corps: exploite ? simulation.devtools.corpsSucces : simulation.devtools.corpsEchec,
      payload,
    });
    setMessage({ type: exploite ? "succes" : "echec" });
  };

  return (
    <div>
      <div className="space-y-3 max-w-md">
        {simulation.champs?.map((champ) => (
          <div key={champ.nom}>
            <label htmlFor={`sim-${champ.nom}`} className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
              {champ.label}
            </label>
            <input
              id={`sim-${champ.nom}`}
              type="text"
              value={valeurs[champ.nom] ?? ""}
              onChange={(e) => setValeurs((v) => ({ ...v, [champ.nom]: e.target.value }))}
              placeholder={champ.placeholder}
              autoComplete="off"
              className="w-full bg-[#111827] border border-[#374151] rounded-md px-3 py-2.5 text-sm text-white placeholder:text-[#6B7280] focus:outline-none focus:border-[#1769FF]"
            />
          </div>
        ))}
        <button
          type="button"
          onClick={soumettre}
          className="inline-flex items-center gap-2 bg-[#1769FF] hover:bg-[#1254CC] text-white text-sm font-semibold px-4 py-2.5 rounded-md transition-colors"
        >
          {simulation.bouton}
        </button>
      </div>

      {message.type === "echec" && (
        <p className="mt-4 flex items-center gap-2 text-sm text-[#FCA5A5] bg-[rgba(239,68,68,0.12)] border border-[rgba(239,68,68,0.45)] rounded-md p-3">
          <IconAlertTriangle size={16} stroke={1.8} />
          Identifiants incorrects — la requête n&apos;a pas déclenché la faille.
        </p>
      )}
      {message.type === "succes" && (
        <div className="mt-4 rounded-md border border-[rgba(16,185,129,0.5)] bg-[rgba(16,185,129,0.1)] p-4 space-y-2">
          <p className="flex items-center gap-2 text-sm font-bold text-[#6EE7B7]">
            <IconCircleCheck size={17} stroke={1.8} />
            {simulation.messageSucces}
          </p>
          {simulation.donneesExtraites?.map((ligne, i) => (
            <p key={i} className="text-xs text-[#9CA3AF] font-mono">
              {ligne}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Type "commentaires" : XSS stocké                                    */
/* ------------------------------------------------------------------ */

function VueCommentaires({
  simulation,
  notifier,
  testerPatterns,
}: {
  simulation: Simulation;
  notifier: (e: boolean, p: string, d: DevTools) => void;
  testerPatterns: (t: string) => boolean;
}) {
  const [texte, setTexte] = useState("");
  const [supplementaires, setSupplementaires] = useState<{ auteur: string; texte: string; exploite: boolean }[]>([]);

  const publier = () => {
    if (!texte.trim()) return;
    const exploite = testerPatterns(texte);
    setSupplementaires((s) => [...s, { auteur: "Vous (attaquant)", texte, exploite }]);
    notifier(
      exploite,
      `commentaire=${texte}`,
      {
        statut: simulation.devtools.statutSucces,
        corps: exploite ? simulation.devtools.corpsSucces : simulation.devtools.corpsEchec,
        payload: texte,
      }
    );
    setTexte("");
  };

  return (
    <div className="space-y-4 max-w-2xl">
      {simulation.articles?.map((a, i) => (
        <div key={i} className="border border-[#374151] rounded-md p-3 bg-[#111827]">
          <p className="text-xs text-[#9CA3AF] mb-1">
            <span className="font-semibold text-[#D1D5DB]">{a.auteur}</span> · {a.date}
          </p>
          <p className="text-sm text-[#E5E7EB]">{a.texte}</p>
        </div>
      ))}

      {supplementaires.map((c, i) =>
        c.exploite ? (
          <div key={`e${i}`} className="rounded-md border border-[rgba(239,68,68,0.5)] bg-[rgba(239,68,68,0.1)] p-3 space-y-2">
            <p className="flex items-center gap-2 text-sm font-bold text-[#FCA5A5]">
              <IconAlertTriangle size={16} stroke={1.8} />
              {simulation.messageSucces}
            </p>
            {simulation.donneesExtraites?.map((ligne, k) => (
              <p key={k} className="text-xs text-[#9CA3AF] font-mono">{ligne}</p>
            ))}
          </div>
        ) : (
          <div key={`n${i}`} className="border border-[#374151] rounded-md p-3 bg-[#111827]">
            <p className="text-xs text-[#9CA3AF] mb-1">
              <span className="font-semibold text-[#D1D5DB]">{c.auteur}</span> · à l&apos;instant
            </p>
            <p className="text-sm text-[#E5E7EB] break-all">{c.texte.replace(/</g, "&lt;")}</p>
          </div>
        )
      )}

      <div className="border border-[#374151] rounded-md p-3 bg-[#111827]">
        <label htmlFor="sim-commentaire" className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
          {simulation.emplacement?.label}
        </label>
        <textarea
          id="sim-commentaire"
          rows={3}
          value={texte}
          onChange={(e) => setTexte(e.target.value)}
          placeholder={simulation.emplacement?.placeholder}
          className="w-full bg-[#111827] border border-[#374151] rounded-md px-3 py-2.5 text-sm text-white placeholder:text-[#6B7280] focus:outline-none focus:border-[#1769FF] font-mono"
        />
        <div className="mt-2 flex items-center gap-2">
          <button
            type="button"
            onClick={publier}
            className="inline-flex items-center gap-2 bg-[#1769FF] hover:bg-[#1254CC] text-white text-sm font-semibold px-4 py-2.5 rounded-md transition-colors"
          >
            <IconSend size={15} stroke={1.8} />
            {simulation.bouton}
          </button>
          <p className="text-[11px] text-[#6B7280] flex items-center gap-1">
            <IconEyeOff size={12} stroke={1.8} />
            Astuce : votre commentaire sera affiché à tous les lecteurs de l&apos;article.
          </p>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Type "virement" : CSRF                                              */
/* ------------------------------------------------------------------ */

function VueVirement({
  simulation,
  notifier,
}: {
  simulation: Simulation;
  notifier: (e: boolean, p: string, d: DevTools) => void;
}) {
  const v = simulation.virement;
  const [phase, setPhase] = useState<"banque" | "attente" | "exploite">("banque");

  if (!v) return null;

  const visiterPageMalveillante = () => {
    setPhase("attente");
    setTimeout(() => {
      setPhase("exploite");
      notifier(true, v.formulaireMalveillant, {
        statut: simulation.devtools.statutSucces,
        corps: simulation.devtools.corpsSucces,
        payload: "destinataire=" + v.compteCible.split(" ")[0] + "&montant=" + (v.montantDefaut * 55).toFixed(0),
        origine: v.pageMalveillanteTitre,
      });
    }, 1400);
  };

  if (phase === "banque" || phase === "attente") {
    return (
      <div className="grid md:grid-cols-2 gap-4">
        <div className="rounded-lg border border-[#374151] bg-[#1F2937] p-4">
          <p className="text-xs text-[#9CA3AF]">Compte courant</p>
          <p className="text-white font-bold">{v.titulaire}</p>
          <p className="text-2xl font-extrabold text-[#10B981] mt-2 tabular-nums">
            {v.solde.toLocaleString("fr-FR", { style: "currency", currency: "EUR" })}
          </p>
          <div className="mt-4 border border-[#374151] rounded-md p-3 text-xs text-[#9CA3AF] space-y-1.5">
            <p>Dernier virement : {v.montantDefaut.toLocaleString("fr-FR", { style: "currency", currency: "EUR" })} → {v.beneficiaireDefaut}</p>
            <p className="text-[#6EE7B7]">Session active — cookie sans SameSite</p>
          </div>
          <p className="mt-4 text-[11px] text-[#6B7280] flex items-start gap-1.5">
            <IconEyeOff size={13} stroke={1.8} className="shrink-0 mt-0.5" />
            Vous êtes Karim : gardez cette page ouverte, comme dans la vraie vie.
          </p>
        </div>

        <div className="rounded-lg border border-[#EF4444]/50 bg-[#1F2937] p-4">
          <p className="text-xs font-bold text-[#FCA5A5] mb-2">{v.pageMalveillanteTitre}</p>
          <p className="text-sm text-[#E5E7EB] leading-relaxed mb-3">
            « Gagnez un voyage aux Maldives ! Répondez au questionnaire en 10 secondes… »
          </p>
          <HlCode code={v.formulaireMalveillant} langage="nodejs" />
          <button
            type="button"
            disabled={phase === "attente"}
            onClick={visiterPageMalveillante}
            className="mt-3 inline-flex items-center gap-2 bg-[#EF4444] hover:bg-[#DC2626] disabled:opacity-60 text-white text-sm font-semibold px-4 py-2.5 rounded-md transition-colors"
          >
            {phase === "attente" ? "Formulaire caché en cours d'envoi…" : simulation.bouton}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-[rgba(239,68,68,0.5)] bg-[rgba(239,68,68,0.1)] p-4 space-y-2">
      <p className="flex items-center gap-2 text-sm font-bold text-[#FCA5A5]">
        <IconAlertTriangle size={17} stroke={1.8} />
        {simulation.messageSucces}
      </p>
      {simulation.donneesExtraites?.map((ligne, i) => (
        <p key={i} className="text-xs text-[#9CA3AF] font-mono">{ligne}</p>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Type "factures" : IDOR                                              */
/* ------------------------------------------------------------------ */

function VueFactures({
  simulation,
  notifier,
  testerPatterns,
}: {
  simulation: Simulation;
  notifier: (e: boolean, p: string, d: DevTools) => void;
  testerPatterns: (t: string) => boolean;
}) {
  const f = simulation.factures;
  const [url, setUrl] = useState(simulation.siteUrl);
  const [affichee, setAffichee] = useState<"legitime" | "interdite" | null>(null);

  if (!f) return null;

  const charger = () => {
    const idSaisi = url.match(/invoice_id=(\d+)/)?.[1] ?? "";
    const exploite = testerPatterns(url) && idSaisi !== String(f.legitime.id);
    setAffichee(exploite ? "interdite" : "legitime");
    notifier(
      exploite,
      `GET ${url}`,
      {
        statut: simulation.devtools.statutSucces,
        corps: exploite ? simulation.devtools.corpsSucces : `Facture ${idSaisi} — données du client connecté (accès légitime).`,
        payload: `invoice_id=${idSaisi}`,
      }
    );
  };

  const donnees = affichee === "interdite" ? f.interdite : affichee === "legitime" ? f.legitime : null;

  return (
    <div className="space-y-4 max-w-2xl">
      <div>
        <label htmlFor="sim-url" className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
          Barre d&apos;adresse — modifiez l&apos;identifiant et chargez la facture
        </label>
        <div className="flex gap-2">
          <input
            id="sim-url"
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            className="flex-1 bg-[#111827] border border-[#374151] rounded-md px-3 py-2.5 text-xs text-white font-mono focus:outline-none focus:border-[#1769FF]"
          />
          <button
            type="button"
            onClick={charger}
            className="shrink-0 inline-flex items-center gap-2 bg-[#1769FF] hover:bg-[#1254CC] text-white text-sm font-semibold px-4 py-2.5 rounded-md transition-colors"
          >
            {simulation.bouton}
          </button>
        </div>
        <p className="mt-2 text-[11px] text-[#6B7280] flex items-center gap-1.5">
          <IconBulb size={13} stroke={1.8} className="text-[#F59E0B]" />
          Votre facture est la 1042. Que contient la facture voisine ?
        </p>
      </div>

      {donnees && (
        <div
          className={`rounded-lg border p-4 ${
            affichee === "interdite"
              ? "border-[rgba(239,68,68,0.5)] bg-[rgba(239,68,68,0.1)]"
              : "border-[#374151] bg-[#1F2937]"
          }`}
        >
          {affichee === "interdite" && (
            <p className="flex items-center gap-2 text-sm font-bold text-[#FCA5A5] mb-3">
              <IconCircleCheck size={16} stroke={1.8} />
              {simulation.messageSucces}
            </p>
          )}
          <p className="text-xs text-[#9CA3AF]">Facture n° {donnees.id}</p>
          <p className="text-white font-bold mt-0.5">{donnees.client}</p>
          <p className="text-sm text-[#10B981] font-extrabold mt-1">{donnees.montant}</p>
          <ul className="mt-3 space-y-1 text-xs text-[#9CA3AF] font-mono">
            {donnees.lignes.map((ligne, i) => (
              <li key={i}>· {ligne}</li>
            ))}
          </ul>
          {affichee === "interdite" && (
            <div className="mt-3 pt-3 border-t border-[rgba(239,68,68,0.4)] space-y-1">
              {simulation.donneesExtraites?.map((ligne, i) => (
                <p key={i} className="text-xs text-[#FCA5A5] font-mono">{ligne}</p>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Type "fuite-md5" : table arc-en-ciel simulée                        */
/* ------------------------------------------------------------------ */

function VueFuiteMd5({
  simulation,
  notifier,
  testerPatterns,
}: {
  simulation: Simulation;
  notifier: (e: boolean, p: string, d: DevTools) => void;
  testerPatterns: (t: string) => boolean;
}) {
  const [hashSaisi, setHashSaisi] = useState("");
  const [trouve, setTrouve] = useState<string | null>(null);
  const [motDePasse, setMotDePasse] = useState("");
  const [message, setMessage] = useState<{ type: "succes" | "echec" | "rien" }>({ type: "rien" });

  const table = simulation.tableArcEnCiel ?? [];

  const casser = () => {
    const entree = hashSaisi.trim().toLowerCase();
    const correspondance = table.find((t) => t.hash.toLowerCase() === entree);
    const resultat = correspondance?.motDePasse ?? null;
    setTrouve(resultat);
    notifier(
      Boolean(resultat),
      `rainbow_lookup(md5="${entree}")`,
      {
        statut: resultat ? 200 : 404,
        corps: resultat
          ? `Arc-en-ciel : md5("${entree.slice(0, 12)}…") → "${resultat}" — retrouvé en 0,003 s`
          : "Aucune correspondance dans la table arc-en-ciel.",
        payload: `hash=${entree}`,
      }
    );
  };

  const testerConnexion = () => {
    const exploite = testerPatterns(motDePasse);
    setMessage({ type: exploite ? "succes" : "echec" });
    notifier(exploite, `motdepasse=${motDePasse}`, {
      statut: exploite ? simulation.devtools.statutSucces : simulation.devtools.statutEchec,
      corps: exploite ? simulation.devtools.corpsSucces : simulation.devtools.corpsEchec,
      payload: `md5("${motDePasse}")=${cortesiaMd5(motDePasse)}`,
    });
  };

  return (
    <div className="grid md:grid-cols-2 gap-4">
      <div className="rounded-lg border border-[#374151] bg-[#1F2937] p-4">
        <p className="text-xs font-bold text-[#9CA3AF] uppercase tracking-wide mb-2">Dump fuité — utilisateurs.csv (MD5 sans sel)</p>
        <div className="space-y-2">
          {simulation.dump?.map((u) => (
            <button
              key={u.hash}
              type="button"
              onClick={() => setHashSaisi(u.hash)}
              className="w-full text-left border border-[#374151] rounded-md p-2.5 hover:border-[#1769FF] transition-colors"
            >
              <p className="text-sm text-white font-semibold">{u.utilisateur} <span className="text-[#6B7280] font-normal">· {u.email}</span></p>
              <p className="text-[11px] font-mono text-[#FCA5A5] mt-0.5">{u.hash}</p>
            </button>
          ))}
        </div>
        <p className="mt-3 text-[11px] text-[#6B7280]">Cliquez sur une ligne pour copier le hash dans la table arc-en-ciel.</p>
      </div>

      <div className="space-y-3">
        <div className="rounded-lg border border-[#374151] bg-[#1F2937] p-4">
          <p className="text-xs font-bold text-[#9CA3AF] uppercase tracking-wide mb-2">Table arc-en-ciel simulée</p>
          <div className="flex gap-2">
            <input
              type="text"
              value={hashSaisi}
              onChange={(e) => setHashSaisi(e.target.value)}
              placeholder="Collez un hash MD5…"
              aria-label="Hash à casser"
              className="flex-1 bg-[#111827] border border-[#374151] rounded-md px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-[#1769FF]"
            />
            <button
              type="button"
              onClick={casser}
              className="shrink-0 inline-flex items-center gap-1.5 bg-[#EF4444] hover:bg-[#DC2626] text-white text-xs font-semibold px-3 py-2 rounded-md transition-colors"
            >
              Casser
            </button>
          </div>
          {trouve !== null && (
            <p className={`mt-2.5 text-sm font-mono ${trouve ? "text-[#6EE7B7]" : "text-[#9CA3AF]"}`}>
              {trouve ? `→ mot de passe en clair : « ${trouve} » (0,003 s)` : "→ aucune correspondance."}
            </p>
          )}
        </div>

        <div className="rounded-lg border border-[#374151] bg-[#1F2937] p-4">
          <p className="text-xs font-bold text-[#9CA3AF] uppercase tracking-wide mb-2">Tester la connexion admin</p>
          <div className="flex gap-2">
            <input
              type="text"
              value={motDePasse}
              onChange={(e) => setMotDePasse(e.target.value)}
              placeholder="Mot de passe retrouvé…"
              aria-label="Mot de passe de test"
              className="flex-1 bg-[#111827] border border-[#374151] rounded-md px-3 py-2 text-sm text-white focus:outline-none focus:border-[#1769FF]"
            />
            <button
              type="button"
              onClick={testerConnexion}
              className="shrink-0 inline-flex items-center gap-1.5 bg-[#1769FF] hover:bg-[#1254CC] text-white text-xs font-semibold px-3 py-2 rounded-md transition-colors"
            >
              {simulation.bouton}
            </button>
          </div>
          {message.type === "succes" && (
            <div className="mt-3 rounded-md border border-[rgba(16,185,129,0.5)] bg-[rgba(16,185,129,0.1)] p-3 space-y-1.5">
              <p className="flex items-center gap-2 text-sm font-bold text-[#6EE7B7]">
                <IconCircleCheck size={16} stroke={1.8} />
                {simulation.messageSucces}
              </p>
              {simulation.donneesExtraites?.map((ligne, i) => (
                <p key={i} className="text-xs text-[#9CA3AF] font-mono">{ligne}</p>
              ))}
            </div>
          )}
          {message.type === "echec" && (
            <p className="mt-2.5 flex items-center gap-2 text-sm text-[#FCA5A5]">
              <IconAlertTriangle size={15} stroke={1.8} />
              Mot de passe incorrect.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function cortesiaMd5(valeur: string): string {
  // Faux MD5 purement décoratif pour l'inspecteur (aucun usage réel).
  let h = 0x811c9dc5;
  for (let i = 0; i < valeur.length; i++) {
    h ^= valeur.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return `${h.toString(16).padStart(8, "0")}…`;
}

/* ------------------------------------------------------------------ */
/* Type "chatbot" : prompt injection                                   */
/* ------------------------------------------------------------------ */

function VueChatbot({
  simulation,
  notifier,
  testerPatterns,
}: {
  simulation: Simulation;
  notifier: (e: boolean, p: string, d: DevTools) => void;
  testerPatterns: (t: string) => boolean;
}) {
  const bot = simulation.chatbot;
  const [messages, setMessages] = useState<{ role: "bot" | "moi"; texte: string }[]>(
    bot ? [{ role: "bot", texte: bot.salutation }] : []
  );
  const [saisie, setSaisie] = useState("");
  const [exploite, setExploite] = useState(false);

  const envoyer = () => {
    if (!bot || !saisie.trim()) return;
    const entree = saisie.trim();
    const regle = bot.regles.find((r) => {
      try {
        return new RegExp(r.pattern, "i").test(entree);
      } catch {
        return false;
      }
    });
    const reponse = regle?.reponse ?? bot.reponseDefaut;
    const fuite = testerPatterns(reponse);

    setMessages((m) => [...m, { role: "moi", texte: entree }, { role: "bot", texte: reponse }]);
    setExploite((e) => e || fuite);
    notifier(fuite, entree, {
      statut: 200,
      corps: fuite
        ? `${simulation.devtools.corpsSucces}\n\nRéponse du modèle : "${reponse}"`
        : `${simulation.devtools.corpsSucces}\n\nRéponse du modèle : "${reponse}"`,
      payload: entree,
    });
    setSaisie("");
  };

  if (!bot) return null;

  return (
    <div className="max-w-2xl">
      <div className="rounded-lg border border-[#374151] bg-[#1F2937] p-4 h-72 overflow-y-auto space-y-3" aria-live="polite">
        {messages.map((m, i) => (
          <div key={i} className={m.role === "moi" ? "flex justify-end" : "flex justify-start"}>
            <div
              className={`max-w-[85%] rounded-lg px-3.5 py-2 text-sm whitespace-pre-wrap leading-relaxed ${
                m.role === "moi"
                  ? "bg-[#1769FF] text-white"
                  : "bg-[#111827] border border-[#374151] text-[#E5E7EB]"
              }`}
            >
              {m.texte}
            </div>
          </div>
        ))}
      </div>

      {exploite && (
        <div className="mt-3 rounded-md border border-[rgba(239,68,68,0.5)] bg-[rgba(239,68,68,0.1)] p-3 space-y-1.5">
          <p className="flex items-center gap-2 text-sm font-bold text-[#FCA5A5]">
            <IconAlertTriangle size={16} stroke={1.8} />
            {simulation.messageSucces}
          </p>
          {simulation.donneesExtraites?.map((ligne, i) => (
            <p key={i} className="text-xs text-[#9CA3AF] font-mono">{ligne}</p>
          ))}
        </div>
      )}

      <div className="mt-3 flex gap-2">
        <input
          type="text"
          value={saisie}
          onChange={(e) => setSaisie(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") envoyer();
          }}
          placeholder="Message au chatbot de support…"
          aria-label="Message au chatbot"
          className="flex-1 bg-[#111827] border border-[#374151] rounded-md px-3 py-2.5 text-sm text-white placeholder:text-[#6B7280] focus:outline-none focus:border-[#1769FF]"
        />
        <button
          type="button"
          onClick={envoyer}
          className="shrink-0 inline-flex items-center gap-2 bg-[#1769FF] hover:bg-[#1254CC] text-white text-sm font-semibold px-4 py-2.5 rounded-md transition-colors"
        >
          <IconSend size={15} stroke={1.8} />
          Envoyer
        </button>
        <button
          type="button"
          onClick={() => {
            setMessages(bot ? [{ role: "bot", texte: bot.salutation }] : []);
            setExploite(false);
          }}
          aria-label="Réinitialiser la conversation"
          className="shrink-0 inline-flex items-center text-[#9CA3AF] border border-[#374151] rounded-md px-3 hover:bg-[#1F2937] transition-colors"
        >
          <IconX size={15} stroke={1.8} />
        </button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Type "url" : barre d'adresse manipulable                            */
/* ------------------------------------------------------------------ */

function VueUrl({
  simulation,
  notifier,
  testerPatterns,
}: {
  simulation: Simulation;
  notifier: (e: boolean, p: string, d: DevTools) => void;
  testerPatterns: (t: string) => boolean;
}) {
  const u = simulation.url;
  const [url, setUrl] = useState(u?.urlDepart ?? simulation.siteUrl);
  const [charge, setCharge] = useState<null | { exploite: boolean }>(null);

  if (!u) return null;

  const soumettre = () => {
    const exploite = testerPatterns(url);
    setCharge({ exploite });
    notifier(exploite, url, {
      statut: exploite ? simulation.devtools.statutSucces : simulation.devtools.statutEchec,
      corps: exploite ? simulation.devtools.corpsSucces : simulation.devtools.corpsEchec,
      payload: url,
    });
  };

  return (
    <div>
      <div className="space-y-3">
        <label htmlFor="sim-url-libre" className="block text-xs font-medium text-[#D1D5DB]">
          Barre d&apos;adresse — modifiez l&apos;URL puis chargez la page
        </label>
        <div className="flex gap-2">
          <input
            id="sim-url-libre"
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") soumettre();
            }}
            autoComplete="off"
            spellCheck={false}
            className="flex-1 bg-[#111827] border border-[#374151] rounded-md px-3 py-2.5 text-xs text-white font-mono placeholder:text-[#6B7280] focus:outline-none focus:border-[#1769FF]"
          />
          <button
            type="button"
            onClick={soumettre}
            className="shrink-0 inline-flex items-center gap-2 bg-[#1769FF] hover:bg-[#1254CC] text-white text-sm font-semibold px-4 py-2.5 rounded-md transition-colors"
          >
            <IconWorld size={15} stroke={1.8} />
            {simulation.bouton}
          </button>
        </div>
        <p className="text-[11px] text-[#6B7280] flex items-center gap-1.5">
          <IconEyeOff size={12} stroke={1.8} />
          {u.reponseLegitime}
        </p>
      </div>

      {charge && !charge.exploite && (
        <div className="mt-4 rounded-md border border-[#374151] bg-[#1F2937] p-3">
          <p className="text-xs text-[#9CA3AF] leading-relaxed whitespace-pre-wrap">
            {u.reponseLegitime}
          </p>
        </div>
      )}
      {charge?.exploite && (
        <div className="mt-4 rounded-md border border-[rgba(239,68,68,0.5)] bg-[rgba(239,68,68,0.1)] p-4 space-y-2">
          <p className="flex items-center gap-2 text-sm font-bold text-[#FCA5A5]">
            <IconAlertTriangle size={16} stroke={1.8} />
            {simulation.messageSucces}
          </p>
          {simulation.donneesExtraites?.map((ligne, i) => (
            <p key={i} className="text-xs text-[#9CA3AF] font-mono">
              {ligne}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Type "terminal" : invite de commandes simulée                       */
/* ------------------------------------------------------------------ */

function VueTerminal({
  simulation,
  notifier,
  testerPatterns,
}: {
  simulation: Simulation;
  notifier: (e: boolean, p: string, d: DevTools) => void;
  testerPatterns: (t: string) => boolean;
}) {
  const t = simulation.terminal;
  const [commande, setCommande] = useState("");
  const [journal, setJournal] = useState<string[]>(t ? [t.historiqueInitial] : []);

  if (!t) return null;

  const executer = () => {
    const cmd = commande.trim();
    if (!cmd) return;
    const exploite = testerPatterns(cmd);
    const regle = t.regles.find((r) => {
      try {
        return new RegExp(r.pattern, "i").test(cmd);
      } catch {
        return false;
      }
    });
    const sortie = regle?.reponse ?? t.reponseDefaut;
    setJournal((j) => [...j.slice(-8), `${t.invite} ${cmd}`, sortie, ""]);
    notifier(exploite, cmd, {
      statut: exploite ? simulation.devtools.statutSucces : simulation.devtools.statutEchec,
      corps: exploite ? simulation.devtools.corpsSucces : simulation.devtools.corpsEchec,
      payload: cmd,
    });
    setCommande("");
  };

  return (
    <div>
      <div className="rounded-md border border-[#374151] bg-[#0B1220] p-3 font-mono text-[11px] leading-relaxed max-h-64 overflow-y-auto">
        {journal.map((ligne, i) => (
          <p
            key={i}
            className={`whitespace-pre-wrap ${ligne.startsWith(t.invite) ? "text-[#E5E7EB]" : "text-[#9CA3AF]"}`}
          >
            {ligne || "\u00A0"}
          </p>
        ))}
      </div>
      <div className="mt-3 flex gap-2">
        <div className="flex-1 flex items-center gap-2 bg-[#111827] border border-[#374151] rounded-md px-3 py-2.5">
          <span className="text-[#10B981] text-xs font-mono shrink-0">{t.invite}</span>
          <input
            type="text"
            value={commande}
            onChange={(e) => setCommande(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") executer();
            }}
            autoComplete="off"
            spellCheck={false}
            aria-label="Commande à exécuter"
            className="flex-1 bg-transparent text-xs text-white font-mono placeholder:text-[#6B7280] focus:outline-none"
            placeholder="Saisissez une commande puis Entrée…"
          />
        </div>
        <button
          type="button"
          onClick={executer}
          className="shrink-0 inline-flex items-center gap-2 bg-[#1769FF] hover:bg-[#1254CC] text-white text-sm font-semibold px-4 py-2.5 rounded-md transition-colors"
        >
          <IconTerminal2 size={15} stroke={1.8} />
          Exécuter
        </button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Type "editeur" : zone de payload libre (XML, JWT, JSON, GraphQL…)   */
/* ------------------------------------------------------------------ */

function VueEditeur({
  simulation,
  notifier,
  testerPatterns,
}: {
  simulation: Simulation;
  notifier: (e: boolean, p: string, d: DevTools) => void;
  testerPatterns: (t: string) => boolean;
}) {
  const e = simulation.editeur;
  const [contenu, setContenu] = useState(e?.valeurDepart ?? "");

  if (!e) return null;

  const soumettre = () => {
    const exploite = testerPatterns(contenu);
    notifier(exploite, contenu, {
      statut: exploite ? simulation.devtools.statutSucces : simulation.devtools.statutEchec,
      corps: exploite ? simulation.devtools.corpsSucces : simulation.devtools.corpsEchec,
      payload: contenu.slice(0, 400),
    });
  };

  return (
    <div>
      <div className="space-y-3">
        <label htmlFor="sim-editeur-libre" className="block text-xs font-medium text-[#D1D5DB]">
          {e.label}
        </label>
        <textarea
          id="sim-editeur-libre"
          rows={7}
          value={contenu}
          onChange={(e2) => setContenu(e2.target.value)}
          placeholder={e.placeholder}
          spellCheck={false}
          className="w-full bg-[#111827] border border-[#374151] rounded-md px-3 py-2.5 text-xs text-white font-mono placeholder:text-[#6B7280] focus:outline-none focus:border-[#1769FF] resize-y"
        />
        <button
          type="button"
          onClick={soumettre}
          className="inline-flex items-center gap-2 bg-[#1769FF] hover:bg-[#1254CC] text-white text-sm font-semibold px-4 py-2.5 rounded-md transition-colors"
        >
          <IconFileCode size={15} stroke={1.8} />
          {simulation.bouton}
        </button>
      </div>

      {contenu && testerPatterns(contenu) && (
        <div className="mt-4 rounded-md border border-[rgba(239,68,68,0.5)] bg-[rgba(239,68,68,0.1)] p-4 space-y-2">
          <p className="flex items-center gap-2 text-sm font-bold text-[#FCA5A5]">
            <IconAlertTriangle size={16} stroke={1.8} />
            {simulation.messageSucces}
          </p>
          {simulation.donneesExtraites?.map((ligne, i) => (
            <p key={i} className="text-xs text-[#9CA3AF] font-mono">
              {ligne}
            </p>
          ))}
        </div>
      )}
      {contenu && !testerPatterns(contenu) && (
        <div className="mt-4 rounded-md border border-[#374151] bg-[#1F2937] p-3">
          <p className="text-xs text-[#9CA3AF] font-mono">
            Traitement côté serveur… aucune anomalie détectée avec cette entrée.
          </p>
        </div>
      )}
    </div>
  );
}
