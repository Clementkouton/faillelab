"use client";

// Bug Bounty FailleLab : bannière périmètre & règles de divulgation
// responsable, formulaire de signalement (sauvegarde Neon + e-mails Gmail
// SMTP), suivi des rapports (En attente / Validé +500 XP / Rejeté) avec
// qualification ADMIN, et Hall of Fame des « Chasseurs Éthiques ».

import { useCallback, useState } from "react";
import {
  IconShieldLock,
  IconBug,
  IconTrophy,
  IconLoader2,
  IconCircleCheck,
  IconClock,
  IconCircleX,
  IconPlus,
  IconX,
  IconListCheck,
  IconAlertTriangle,
  IconEyeOff,
} from "@tabler/icons-react";

interface Rapport {
  id: string;
  title: string;
  category: string;
  severity: string;
  status: string;
  createdAt: string;
}
interface Legende {
  id: string;
  name: string;
  username: string | null;
  rank: string;
  xp: number;
}

const CATEGORIES = ["XSS", "IDOR", "Authentification", "Logique métier", "UI", "Autre"];
const SEVERITES = ["Faible", "Moyenne", "Élevée", "Critique"];

const SEVERITE_CLASSE: Record<string, string> = {
  Faible: "text-[#10B981] bg-[#10B981]/10 border-[#10B981]/40",
  Moyenne: "text-[#F59E0B] bg-[#F59E0B]/10 border-[#F59E0B]/40",
  Élevée: "text-[#EF4444] bg-[#EF4444]/10 border-[#EF4444]/40",
  Critique: "text-white bg-[#EF4444] border-[#EF4444]",
};

const STATUTS: Record<string, { label: string; classe: string; icone: typeof IconClock }> = {
  EN_ATTENTE: { label: "En attente", classe: "text-[#F59E0B] bg-[#F59E0B]/10 border-[#F59E0B]/40", icone: IconClock },
  VALIDE: { label: "Validé +500 XP", classe: "text-[#10B981] bg-[#10B981]/10 border-[#10B981]/40", icone: IconCircleCheck },
  REJETE: { label: "Rejeté", classe: "text-[#EF4444] bg-[#EF4444]/10 border-[#EF4444]/40", icone: IconCircleX },
};

const REGLES = [
  { titre: "Tests non destructifs", texte: "Aucune tentative d'exfiltration réelle, aucune modification de données : limitez vos tests à la démonstration de la vulnérabilité." },
  { titre: "Pas de spam automatisé", texte: "Les scans massifs, fuzzing à haut débit et outils automatisés bruyants sont interdits sur la plateforme." },
  { titre: "Pas d'accès aux comptes tiers", texte: "N'accédez jamais à des données appartenant à d'autres utilisateurs : utilisez uniquement vos propres comptes de test." },
  { titre: "Divulgation responsable", texte: "Ne publiez pas la faille avant que l'équipe ne l'ait corrigée. Rapport unique, un compte vérifié, des étapes reproductibles." },
];

export default function PageBounty({
  isAdmin,
  rapports: rapportsInitiaux,
  legendes,
}: {
  isAdmin: boolean;
  rapports: Rapport[];
  legendes: Legende[];
}) {
  const [vue, setVue] = useState<"signaler" | "suivi">("signaler");
  const [rapports, setRapports] = useState<Rapport[]>(rapportsInitiaux);

  // Formulaire
  const [titre, setTitre] = useState("");
  const [categorie, setCategorie] = useState(CATEGORIES[0]);
  const [severite, setSeverite] = useState(SEVERITES[1]);
  const [description, setDescription] = useState("");
  const [etapes, setEtapes] = useState("");
  const [enEnvoi, setEnEnvoi] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; texte: string } | null>(null);

  // Qualification admin
  const [qualification, setQualification] = useState<string | null>(null);

  const soumettre = async () => {
    setEnEnvoi(true);
    setMessage(null);
    try {
      const r = await fetch("/api/bug-bounty", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ titre, categorie, severite, description, etapes }),
      });
      const d = await r.json();
      if (!r.ok) {
        setMessage({ ok: false, texte: d.message ?? "Signalement impossible." });
        return;
      }
      setMessage({
        ok: true,
        texte:
          d.mailConfirme
            ? `Signalement enregistré (référence ${d.reference}) — e-mail de confirmation envoyé.`
            : `Signalement enregistré (référence ${d.reference}) — l'équipe a été notifiée (SMTP en mode journalisé si non configuré).`,
      });
      setTitre("");
      setDescription("");
      setEtapes("");
      await rafraichir();
    } catch {
      setMessage({ ok: false, texte: "Réseau indisponible." });
    } finally {
      setEnEnvoi(false);
    }
  };

  const rafraichir = useCallback(async () => {
    try {
      const r = await fetch("/api/bug-bounty");
      if (r.ok) {
        const d = await r.json();
        setRapports(d.rapports ?? []);
      }
    } catch {
      // conservons l'état courant
    }
  }, []);

  const qualifier = async (id: string, statut: "VALIDE" | "REJETE") => {
    setQualification(id);
    try {
      const r = await fetch("/api/bug-bounty", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, statut }),
      });
      const d = await r.json();
      setMessage({ ok: r.ok, texte: d.message ?? "Qualification enregistrée." });
      await rafraichir();
    } catch {
      setMessage({ ok: false, texte: "Réseau indisponible." });
    } finally {
      setQualification(null);
    }
  };

  const formulaireValide = titre.trim().length >= 8 && description.trim().length >= 30 && etapes.trim().length >= 15;

  return (
    <div className="space-y-6">
      {/* Bannière périmètre & règles */}
      <div className="rounded-xl border-2 border-[#1769FF]/40 bg-[#1769FF]/5 p-5 sm:p-6">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight flex items-center gap-2.5">
          <IconShieldLock size={26} stroke={1.8} className="text-[#1769FF]" />
          Programme Bug Bounty FailleLab
        </h1>
        <p className="mt-2 text-sm text-muted-foreground max-w-3xl leading-relaxed">
          Signalez de vraies failles sur la plateforme FailleLab elle-même (app, API, logique
          métier). Périmètre : *.faillelab.fr et le dashboard. Récompense : <strong className="text-[#10B981]">+500 XP</strong>,
          badge exclusif « Chasseur Éthique » et entrée au Hall of Fame après validation.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {REGLES.map((r) => (
            <div key={r.titre} className="rounded-lg border border-border bg-surface p-3.5 dark:border-[#374151] dark:bg-[#1F2937]">
              <p className="text-xs font-bold flex items-center gap-1.5">
                <IconEyeOff size={14} stroke={1.8} className="text-[#1769FF]" />
                {r.titre}
              </p>
              <p className="mt-1 text-[11px] text-muted-foreground leading-relaxed">{r.texte}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Onglets */}
      <div className="inline-flex rounded-lg border border-border dark:border-[#374151] overflow-hidden">
        <button
          type="button"
          onClick={() => setVue("signaler")}
          className={`px-4 py-2 text-sm font-bold inline-flex items-center gap-1.5 transition-colors ${
            vue === "signaler" ? "bg-[#1769FF] text-white" : "hover:bg-muted dark:hover:bg-[#1F2937]"
          }`}
        >
          <IconPlus size={15} stroke={2} />
          Signaler une faille
        </button>
        <button
          type="button"
          onClick={() => setVue("suivi")}
          className={`px-4 py-2 text-sm font-bold inline-flex items-center gap-1.5 transition-colors ${
            vue === "suivi" ? "bg-[#1769FF] text-white" : "hover:bg-muted dark:hover:bg-[#1F2937]"
          }`}
        >
          <IconListCheck size={15} stroke={2} />
          Mes signalements ({rapports.length})
        </button>
      </div>

      {message && (
        <p className={`text-sm ${message.ok ? "text-[#10B981]" : "text-[#EF4444]"}`}>{message.texte}</p>
      )}

      {/* ---------------- Signaler ---------------- */}
      {vue === "signaler" && (
        <section className="rounded-xl border border-border bg-surface p-5 sm:p-6 dark:border-[#374151] dark:bg-[#1F2937] max-w-3xl">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm sm:col-span-2">
              <span className="text-muted-foreground font-semibold text-xs">Titre du rapport</span>
              <input
                value={titre}
                onChange={(e) => setTitre(e.target.value)}
                placeholder="XSS stocké sur la page de profil via le champ bio"
                className="mt-1 w-full rounded-md border border-border bg-background dark:bg-[#111827] px-3 py-2 text-sm"
              />
            </label>
            <label className="block text-sm">
              <span className="text-muted-foreground font-semibold text-xs">Catégorie</span>
              <select
                value={categorie}
                onChange={(e) => setCategorie(e.target.value)}
                className="mt-1 w-full rounded-md border border-border bg-background dark:bg-[#111827] px-3 py-2 text-sm"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </label>
            <label className="block text-sm">
              <span className="text-muted-foreground font-semibold text-xs">Sévérité estimée</span>
              <select
                value={severite}
                onChange={(e) => setSeverite(e.target.value)}
                className="mt-1 w-full rounded-md border border-border bg-background dark:bg-[#111827] px-3 py-2 text-sm"
              >
                {SEVERITES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </label>
            <label className="block text-sm sm:col-span-2">
              <span className="text-muted-foreground font-semibold text-xs">Description détaillée de la vulnérabilité</span>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
                placeholder="Cause racine, impact potentiel, composants concernés…"
                className="mt-1 w-full rounded-md border border-border bg-background dark:bg-[#111827] px-3 py-2 text-sm resize-y"
              />
            </label>
            <label className="block text-sm sm:col-span-2">
              <span className="text-muted-foreground font-semibold text-xs">Étapes pour reproduire</span>
              <textarea
                value={etapes}
                onChange={(e) => setEtapes(e.target.value)}
                rows={4}
                placeholder={"1. Se connecter avec le compte test\n2. Ouvrir /dashboard/parametres\n3. Injecter <img onerror=…> dans le champ bio\n4. Constater l'exécution sur /u/[username]"}
                className="mt-1 w-full rounded-md border border-border bg-background dark:bg-[#111827] px-3 py-2 text-sm resize-y font-mono text-xs"
              />
            </label>
          </div>

          <div className="mt-4 flex items-center justify-between gap-3 flex-wrap">
            <p className="text-[11px] text-muted-foreground flex items-center gap-1.5 max-w-md">
              <IconAlertTriangle size={13} stroke={1.8} className="text-[#F59E0B] shrink-0" />
              En soumettant, vous confirmez avoir respecté les règles de divulgation responsable ci-dessus.
            </p>
            <button
              type="button"
              onClick={soumettre}
              disabled={enEnvoi || !formulaireValide}
              className="inline-flex items-center gap-2 rounded-md bg-[#1769FF] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#1254CC] disabled:opacity-40 transition-colors"
            >
              {enEnvoi ? <IconLoader2 size={15} className="animate-spin" /> : <IconBug size={15} stroke={1.8} />}
              Envoyer le signalement
            </button>
          </div>
        </section>
      )}

      {/* ---------------- Suivi ---------------- */}
      {vue === "suivi" && (
        <section className="rounded-xl border border-border bg-surface overflow-hidden dark:border-[#374151] dark:bg-[#1F2937]">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-muted-foreground border-b border-border dark:border-[#374151]">
                  <th className="px-3 py-2.5 font-semibold">Titre</th>
                  <th className="px-3 py-2.5 font-semibold">Catégorie</th>
                  <th className="px-3 py-2.5 font-semibold">Sévérité</th>
                  <th className="px-3 py-2.5 font-semibold">Statut</th>
                  <th className="px-3 py-2.5 font-semibold whitespace-nowrap">Soumis le</th>
                  {isAdmin && <th className="px-3 py-2.5 font-semibold text-right">Qualification</th>}
                </tr>
              </thead>
              <tbody>
                {rapports.length === 0 ? (
                  <tr>
                    <td colSpan={isAdmin ? 6 : 5} className="px-3 py-6 text-center text-muted-foreground">
                      Aucun signalement pour le moment — trouvez votre première faille !
                    </td>
                  </tr>
                ) : (
                  rapports.map((r) => {
                    const statut = STATUTS[r.status] ?? STATUTS.EN_ATTENTE;
                    const IconeStatut = statut.icone;
                    return (
                      <tr key={r.id} className="border-b border-border/50 dark:border-[#374151]/50">
                        <td className="px-3 py-2.5 font-semibold max-w-[280px] truncate" title={r.title}>{r.title}</td>
                        <td className="px-3 py-2.5">{r.category}</td>
                        <td className="px-3 py-2.5">
                          <span className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-bold whitespace-nowrap ${SEVERITE_CLASSE[r.severity] ?? ""}`}>
                            {r.severity}
                          </span>
                        </td>
                        <td className="px-3 py-2.5">
                          <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-bold whitespace-nowrap ${statut.classe}`}>
                            <IconeStatut size={12} stroke={1.8} />
                            {statut.label}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-muted-foreground whitespace-nowrap">
                          {new Date(r.createdAt).toLocaleDateString("fr-FR")}
                        </td>
                        {isAdmin && (
                          <td className="px-3 py-2.5 text-right">
                            {r.status === "EN_ATTENTE" && (
                              <span className="inline-flex gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => qualifier(r.id, "VALIDE")}
                                  disabled={qualification === r.id}
                                  className="rounded-md bg-[#10B981] px-2.5 py-1 text-[10px] font-bold text-white hover:bg-[#059669] disabled:opacity-50 transition-colors"
                                >
                                  {qualification === r.id ? "…" : "Valider"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => qualifier(r.id, "REJETE")}
                                  disabled={qualification === r.id}
                                  className="rounded-md bg-[#EF4444] px-2.5 py-1 text-[10px] font-bold text-white hover:bg-[#DC2626] disabled:opacity-50 transition-colors"
                                >
                                  Rejeter
                                </button>
                              </span>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ---------------- Hall of Fame ---------------- */}
      <section className="rounded-xl border-2 border-[#F59E0B]/40 bg-[#F59E0B]/5 p-5 sm:p-6">
        <h2 className="text-lg font-extrabold flex items-center gap-2">
          <IconTrophy size={20} stroke={1.8} className="text-[#F59E0B]" />
          Hall of Fame FailleLab
        </h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Les membres dont les signalements ont été validés portent le badge exclusif « Chasseur Éthique ».
        </p>
        {legendes.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">
            Le Hall of Fame attend ses premiers héros — signalez une faille réelle et soyez le premier
            « Chasseur Éthique » de la plateforme.
          </p>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {legendes.map((l) => (
              <div key={l.id} className="rounded-lg border border-border bg-surface p-4 flex items-center gap-3 dark:border-[#374151] dark:bg-[#1F2937]">
                <span className="h-10 w-10 rounded-full bg-[#F59E0B] text-white flex items-center justify-center font-bold shrink-0">
                  {l.name.slice(0, 1).toUpperCase()}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold truncate">{l.name}</p>
                  <p className="text-[11px] text-muted-foreground truncate">{l.rank} · {l.xp} XP</p>
                  <span className="mt-1 inline-flex items-center gap-1 rounded-full border border-[#F59E0B]/50 bg-[#F59E0B]/10 px-2 py-0.5 text-[9px] font-bold uppercase text-[#F59E0B]">
                    <IconShieldLock size={9} stroke={2} />
                    Chasseur Éthique
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
