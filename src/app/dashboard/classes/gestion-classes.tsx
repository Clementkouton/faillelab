"use client";

// Gestion des classes : onglets Enseignant / Étudiant, création modale avec
// sélection des labs obligatoires (31 cours), code d'invitation FL-XXXX
// copiable, tableau de suivi par membre et export CSV (UTF-8 + BOM).

import { useCallback, useState } from "react";
import {
  IconUsers,
  IconSchool,
  IconPlus,
  IconCopy,
  IconCircleCheck,
  IconLoader2,
  IconDownload,
  IconX,
  IconSearch,
  IconClipboardList,
} from "@tabler/icons-react";

interface Lab { slug: string; titre: string; categorie: string }
interface ClasseEnseignee {
  id: string;
  nom: string;
  description: string;
  code: string;
  labs: string[];
  membres: { nom: string; email: string }[];
}
interface ClasseRejointe {
  id: string;
  nom: string;
  description: string;
  enseignant: string;
  nbLabs: number;
  nbMembres: number;
}
interface MembreStats {
  nom: string;
  email: string;
  rang: string;
  xp: number;
  labsCompletes: number;
  labsAssignes: number;
  scoreMoyen: number | null;
  derniereActivite: string | null;
}

interface Donnees {
  enseignees: ClasseEnseignee[];
  rejointes: ClasseRejointe[];
}

const labelsLabs = new Map<string, string>();

export default function GestionClasses({ labs, classesInitiales }: { labs: Lab[]; classesInitiales: Donnees }) {
  labs.forEach((l) => labelsLabs.set(l.slug, l.titre));

  const [onglet, setOnglet] = useState<"enseignant" | "etudiant">("enseignant");
  const [classes, setClasses] = useState<Donnees>(classesInitiales);
  const [modaleOuverte, setModaleOuverte] = useState(false);

  // Création
  const [nom, setNom] = useState("");
  const [description, setDescription] = useState("");
  const [selection, setSelection] = useState<string[]>([]);
  const [filtreLab, setFiltreLab] = useState("");
  const [creation, setCreation] = useState(false);
  const [erreurCreation, setErreurCreation] = useState<string | null>(null);

  // Suivi d'une classe
  const [classeActive, setClasseActive] = useState<string | null>(null);
  const [membres, setMembres] = useState<MembreStats[] | null>(null);
  const [chargementMembres, setChargementMembres] = useState(false);

  // Adhésion
  const [code, setCode] = useState("");
  const [messageAdhesion, setMessageAdhesion] = useState<{ ok: boolean; texte: string } | null>(null);
  const [adhesion, setAdhesion] = useState(false);
  const [copieCode, setCopieCode] = useState<string | null>(null);

  const rafraichir = useCallback(async () => {
    try {
      const r = await fetch("/api/classrooms");
      if (r.ok) setClasses(await r.json());
    } catch {
      // conservons l'état courant
    }
  }, []);

  const copier = async (texte: string, marque: string) => {
    try {
      await navigator.clipboard.writeText(texte);
      setCopieCode(marque);
      setTimeout(() => setCopieCode(null), 2000);
    } catch {
      // presse-papiers indisponible
    }
  };

  const creerClasse = async () => {
    setCreation(true);
    setErreurCreation(null);
    try {
      const r = await fetch("/api/classrooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nom, description, lessonSlugs: selection }),
      });
      const d = await r.json();
      if (!r.ok) {
        setErreurCreation(d.message ?? "Création impossible.");
        return;
      }
      setModaleOuverte(false);
      setNom("");
      setDescription("");
      setSelection([]);
      await rafraichir();
    } catch {
      setErreurCreation("Réseau indisponible.");
    } finally {
      setCreation(false);
    }
  };

  const rejoindre = async () => {
    setAdhesion(true);
    setMessageAdhesion(null);
    try {
      const r = await fetch("/api/classrooms/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const d = await r.json();
      setMessageAdhesion({ ok: r.ok, texte: d.message ?? "" });
      if (r.ok) {
        setCode("");
        await rafraichir();
        setOnglet("etudiant");
      }
    } catch {
      setMessageAdhesion({ ok: false, texte: "Réseau indisponible." });
    } finally {
      setAdhesion(false);
    }
  };

  const voirMembres = async (id: string) => {
    setClasseActive(id);
    setMembres(null);
    setChargementMembres(true);
    try {
      const r = await fetch(`/api/classrooms/${id}`);
      const d = await r.json();
      setMembres(r.ok ? d.membres : []);
    } catch {
      setMembres([]);
    } finally {
      setChargementMembres(false);
    }
  };

  const labsFiltres = labs.filter(
    (l) =>
      !filtreLab ||
      l.titre.toLowerCase().includes(filtreLab.toLowerCase()) ||
      l.categorie.toLowerCase().includes(filtreLab.toLowerCase()),
  );

  return (
    <div className="space-y-5">
      {/* Onglets + actions */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex rounded-lg border border-border dark:border-[#374151] overflow-hidden">
          <button
            type="button"
            onClick={() => setOnglet("enseignant")}
            className={`px-4 py-2 text-sm font-bold inline-flex items-center gap-1.5 transition-colors ${
              onglet === "enseignant" ? "bg-[#1769FF] text-white" : "hover:bg-muted dark:hover:bg-[#1F2937]"
            }`}
          >
            <IconSchool size={16} stroke={1.8} />
            Mes classes (Enseignant)
          </button>
          <button
            type="button"
            onClick={() => setOnglet("etudiant")}
            className={`px-4 py-2 text-sm font-bold inline-flex items-center gap-1.5 transition-colors ${
              onglet === "etudiant" ? "bg-[#1769FF] text-white" : "hover:bg-muted dark:hover:bg-[#1F2937]"
            }`}
          >
            <IconUsers size={16} stroke={1.8} />
            Classes rejointes (Étudiant)
          </button>
        </div>
        <div className="ml-auto flex items-center gap-2">
          {onglet === "enseignant" ? (
            <button
              type="button"
              onClick={() => setModaleOuverte(true)}
              className="inline-flex items-center gap-2 rounded-md bg-[#1769FF] px-4 py-2 text-sm font-bold text-white hover:bg-[#1254CC] transition-colors"
            >
              <IconPlus size={16} stroke={2} />
              Créer une classe
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <input
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="FL-1234"
                aria-label="Code d'invitation"
                className="w-32 rounded-md border border-border bg-background dark:bg-[#111827] px-3 py-2 text-sm font-mono"
              />
              <button
                type="button"
                onClick={rejoindre}
                disabled={adhesion || !/^FL-\d{4,6}$/.test(code)}
                className="inline-flex items-center gap-2 rounded-md bg-[#1769FF] px-4 py-2 text-sm font-bold text-white hover:bg-[#1254CC] disabled:opacity-40 transition-colors"
              >
                {adhesion ? <IconLoader2 size={16} className="animate-spin" /> : <IconUsers size={16} stroke={1.8} />}
                Rejoindre
              </button>
            </div>
          )}
        </div>
      </div>

      {messageAdhesion && (
        <p className={`text-sm ${messageAdhesion.ok ? "text-[#10B981]" : "text-[#EF4444]"}`}>{messageAdhesion.texte}</p>
      )}

      {/* ---------------- Onglet enseignant ---------------- */}
      {onglet === "enseignant" && (
        <div className="space-y-4">
          {classes.enseignees.length === 0 && (
            <div className="rounded-xl border border-dashed border-border dark:border-[#374151] p-8 text-center text-sm text-muted-foreground">
              Aucune classe pour le moment. Créez votre première promotion : sélectionnez les labs
              obligatoires parmi les 31 cours, puis partagez le code d&apos;invitation généré.
            </div>
          )}
          {classes.enseignees.map((c) => (
            <div key={c.id} className="rounded-xl border border-border bg-surface p-5 dark:border-[#374151] dark:bg-[#1F2937]">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-bold text-lg">{c.nom}</h3>
                  {c.description && <p className="text-xs text-muted-foreground mt-0.5 max-w-xl">{c.description}</p>}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => copier(c.code, c.id)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#1769FF]/50 bg-[#1769FF]/10 px-3 py-1.5 text-xs font-mono font-bold text-[#1769FF] hover:bg-[#1769FF]/20 transition-colors"
                    title="Copier le code d'invitation"
                  >
                    {copieCode === c.id ? <IconCircleCheck size={14} stroke={1.8} /> : <IconCopy size={14} stroke={1.8} />}
                    {c.code}
                  </button>
                  <button
                    type="button"
                    onClick={() => voirMembres(c.id)}
                    className="inline-flex items-center gap-1.5 rounded-md bg-[#1769FF] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#1254CC] transition-colors"
                  >
                    <IconClipboardList size={14} stroke={1.8} />
                    Suivi ({c.membres.length})
                  </button>
                </div>
              </div>
              <p className="mt-2 text-[11px] text-muted-foreground">
                {c.labs.length} lab(s) obligatoire(s) :{" "}
                {c.labs.slice(0, 4).map((s) => labelsLabs.get(s) ?? s).join(", ")}
                {c.labs.length > 4 ? `… (+${c.labs.length - 4})` : ""}
              </p>

              {classeActive === c.id && (
                <div className="mt-4 border-t border-border dark:border-[#374151] pt-4">
                  {chargementMembres ? (
                    <p className="flex items-center gap-2 text-xs text-muted-foreground">
                      <IconLoader2 size={14} className="animate-spin" /> Chargement du suivi…
                    </p>
                  ) : (
                    <>
                      <div className="overflow-x-auto rounded-lg border border-border dark:border-[#374151]">
                        <table className="w-full text-xs">
                          <thead>
                            <tr className="text-left text-muted-foreground border-b border-border dark:border-[#374151]">
                              <th className="px-3 py-2 font-semibold">Nom</th>
                              <th className="px-3 py-2 font-semibold">E-mail</th>
                              <th className="px-3 py-2 font-semibold">Rang</th>
                              <th className="px-3 py-2 font-semibold whitespace-nowrap">XP</th>
                              <th className="px-3 py-2 font-semibold whitespace-nowrap">Labs X/Y</th>
                              <th className="px-3 py-2 font-semibold whitespace-nowrap">Score moyen</th>
                              <th className="px-3 py-2 font-semibold whitespace-nowrap">Dernière activité</th>
                            </tr>
                          </thead>
                          <tbody>
                            {(membres ?? []).length === 0 ? (
                              <tr>
                                <td colSpan={7} className="px-3 py-4 text-center text-muted-foreground">
                                  Aucun membre n&apos;a encore rejoint cette classe — partagez le code {c.code}.
                                </td>
                              </tr>
                            ) : (
                              (membres ?? []).map((m) => (
                                <tr key={m.email} className="border-b border-border/50 dark:border-[#374151]/50">
                                  <td className="px-3 py-2 font-semibold">{m.nom}</td>
                                  <td className="px-3 py-2 text-muted-foreground">{m.email}</td>
                                  <td className="px-3 py-2">{m.rang}</td>
                                  <td className="px-3 py-2 font-mono">{m.xp}</td>
                                  <td className="px-3 py-2 font-mono">{m.labsCompletes}/{m.labsAssignes}</td>
                                  <td className="px-3 py-2 font-mono">{m.scoreMoyen === null ? "—" : `${m.scoreMoyen} %`}</td>
                                  <td className="px-3 py-2 text-muted-foreground whitespace-nowrap">
                                    {m.derniereActivite ? new Date(m.derniereActivite).toLocaleDateString("fr-FR") : "—"}
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                      <a
                        href={`/api/classrooms/${c.id}/export`}
                        className="mt-3 inline-flex items-center gap-2 rounded-md border border-[#10B981]/50 bg-[#10B981]/10 px-4 py-2 text-xs font-bold text-[#10B981] hover:bg-[#10B981]/20 transition-colors"
                      >
                        <IconDownload size={14} stroke={1.8} />
                        Exporter en CSV (Excel)
                      </a>
                    </>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* ---------------- Onglet étudiant ---------------- */}
      {onglet === "etudiant" && (
        <div className="grid gap-4 sm:grid-cols-2">
          {classes.rejointes.length === 0 && (
            <div className="sm:col-span-2 rounded-xl border border-dashed border-border dark:border-[#374151] p-8 text-center text-sm text-muted-foreground">
              Vous n&apos;avez rejoint aucune classe. Saisissez le code d&apos;invitation fourni par
              votre formateur (format FL-1234) en haut à droite.
            </div>
          )}
          {classes.rejointes.map((c) => (
            <div key={c.id} className="rounded-xl border border-border bg-surface p-5 dark:border-[#374151] dark:bg-[#1F2937]">
              <h3 className="font-bold">{c.nom}</h3>
              {c.description && <p className="mt-1 text-xs text-muted-foreground">{c.description}</p>}
              <div className="mt-3 flex items-center gap-3 text-[11px] text-muted-foreground">
                <span className="inline-flex items-center gap-1"><IconSchool size={12} stroke={1.8} /> {c.enseignant}</span>
                <span className="inline-flex items-center gap-1"><IconClipboardList size={12} stroke={1.8} /> {c.nbLabs} labs</span>
                <span className="inline-flex items-center gap-1"><IconUsers size={12} stroke={1.8} /> {c.nbMembres} membres</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ---------------- Modale de création ---------------- */}
      {modaleOuverte && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button type="button" aria-label="Fermer" className="absolute inset-0 bg-black/60" onClick={() => setModaleOuverte(false)} />
          <div className="relative w-full max-w-2xl rounded-xl border border-border bg-surface p-5 sm:p-6 max-h-[90vh] overflow-y-auto dark:border-[#374151] dark:bg-[#1F2937]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold">Nouvelle classe</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Un code d&apos;invitation FL-XXXX sera généré automatiquement.
                </p>
              </div>
              <button type="button" onClick={() => setModaleOuverte(false)} aria-label="Fermer" className="text-muted-foreground hover:text-foreground">
                <IconX size={20} stroke={1.8} />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <label className="block text-sm">
                <span className="text-muted-foreground font-semibold">Nom de la classe</span>
                <input
                  value={nom}
                  onChange={(e) => setNom(e.target.value)}
                  placeholder="Bachelor Cybersécurité 2026"
                  className="mt-1 w-full rounded-md border border-border bg-background dark:bg-[#111827] px-3 py-2 text-sm"
                />
              </label>
              <label className="block text-sm">
                <span className="text-muted-foreground font-semibold">Description (facultative)</span>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={2}
                  placeholder="Promotion 2026 — parcours SQLi, XSS et API"
                  className="mt-1 w-full rounded-md border border-border bg-background dark:bg-[#111827] px-3 py-2 text-sm resize-y"
                />
              </label>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-muted-foreground">Labs obligatoires ({selection.length} sélectionné(s))</p>
                  <div className="relative">
                    <IconSearch size={13} stroke={1.8} className="absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <input
                      value={filtreLab}
                      onChange={(e) => setFiltreLab(e.target.value)}
                      placeholder="Filtrer les labs…"
                      className="rounded-md border border-border bg-background dark:bg-[#111827] pl-7 pr-2 py-1.5 text-xs w-44"
                    />
                  </div>
                </div>
                <div className="mt-2 grid gap-1.5 sm:grid-cols-2 max-h-52 overflow-y-auto rounded-lg border border-border dark:border-[#374151] p-2">
                  {labsFiltres.map((l) => {
                    const coche = selection.includes(l.slug);
                    return (
                      <label key={l.slug} className="flex items-start gap-2 text-xs cursor-pointer rounded p-1 hover:bg-muted dark:hover:bg-[#111827]">
                        <input
                          type="checkbox"
                          checked={coche}
                          onChange={() =>
                            setSelection((s) => (coche ? s.filter((x) => x !== l.slug) : [...s, l.slug]))
                          }
                          className="mt-0.5 accent-[#1769FF]"
                        />
                        <span className="min-w-0">
                          <span className="block font-semibold truncate">{l.titre}</span>
                          <span className="text-[10px] text-muted-foreground">{l.categorie}</span>
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {erreurCreation && <p className="text-xs text-[#EF4444]">{erreurCreation}</p>}

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setModaleOuverte(false)}
                  className="rounded-md border border-border px-4 py-2 text-sm font-bold hover:bg-muted dark:border-[#374151] dark:hover:bg-[#111827] transition-colors"
                >
                  Annuler
                </button>
                <button
                  type="button"
                  onClick={creerClasse}
                  disabled={creation || nom.trim().length < 3 || selection.length === 0}
                  className="inline-flex items-center gap-2 rounded-md bg-[#1769FF] px-5 py-2 text-sm font-bold text-white hover:bg-[#1254CC] disabled:opacity-40 transition-colors"
                >
                  {creation ? <IconLoader2 size={15} className="animate-spin" /> : <IconPlus size={15} stroke={2} />}
                  Créer et générer le code
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
