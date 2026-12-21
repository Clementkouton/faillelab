"use client";

// Auditeur de Code Express : collez un extrait, l'IA Groq analyse en streaming
// (sévérité + code corrigé) et l'historique est sauvegardé en base.

import { useCallback, useEffect, useRef, useState } from "react";
import HlCode from "@/components/code/hl-code";
import { IconCodeAsterisk, IconLoader2, IconSend, IconHistory, IconClipboardText } from "@tabler/icons-react";

const LANGAGES = [
  { id: "javascript", label: "JavaScript / Node.js" },
  { id: "typescript", label: "TypeScript" },
  { id: "php", label: "PHP" },
  { id: "python", label: "Python" },
  { id: "java", label: "Java" },
  { id: "sql", label: "SQL" },
  { id: "html", label: "HTML / React" },
];

const EXEMPLE = `app.post('/api/utilisateurs', async (req, res) => {
  const { nom, email, motdepasse } = req.body;
  const sql = "INSERT INTO utilisateurs (nom, email, motdepasse) VALUES ('" +
    nom + "', '" + email + "', '" + motdepasse + "')";
  await db.query(sql);
  res.json({ ok: true, profil: "<h1>Bienvenue " + nom + "</h1>" });
});`;

interface EntreeHistorique {
  id: string;
  language: string;
  vulnerableCode: string;
  aiReport: string;
  fixedCode: string;
  createdAt: string;
}

export default function AuditeurCode() {
  const [code, setCode] = useState("");
  const [langage, setLangage] = useState("javascript");
  const [rapport, setRapport] = useState("");
  const [enCours, setEnCours] = useState(false);
  const [historique, setHistorique] = useState<EntreeHistorique[]>([]);
  const [montreHistorique, setMontreHistorique] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const zoneRapportRef = useRef<HTMLDivElement>(null);

  const chargerHistorique = useCallback(async () => {
    try {
      const reponse = await fetch("/api/audit");
      const donnees = await reponse.json();
      setHistorique(donnees.audits ?? []);
    } catch {
      setHistorique([]);
    }
  }, []);

  useEffect(() => {
    void chargerHistorique();
  }, [chargerHistorique]);

  const auditer = async () => {
    if (code.trim().length < 10) {
      setErreur("Collez d'abord un extrait de code (10 caractères minimum).");
      return;
    }
    setErreur(null);
    setRapport("");
    setEnCours(true);
    try {
      const reponse = await fetch("/api/audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, langage }),
      });
      if (!reponse.ok || !reponse.body) {
        const donnees = await reponse.json().catch(() => ({}));
        throw new Error(donnees.message ?? "Auditeur indisponible.");
      }
      const lecteur = reponse.body.getReader();
      const decodeur = new TextDecoder();
      while (true) {
        const { done, value } = await lecteur.read();
        if (done) break;
        const morceau = decodeur.decode(value, { stream: true });
        setRapport((r) => r + morceau);
        zoneRapportRef.current?.scrollTo({ top: zoneRapportRef.current.scrollHeight });
      }
      void chargerHistorique();
    } catch (e) {
      setErreur(e instanceof Error ? e.message : "Erreur réseau.");
    } finally {
      setEnCours(false);
    }
  };

  const collerExemple = () => {
    setCode(EXEMPLE);
    setLangage("javascript");
  };

  return (
    <div className="space-y-6">
      {/* Saisie */}
      <div className="rounded-lg border border-border bg-surface p-5">
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <h2 className="font-bold flex items-center gap-2 mr-auto">
            <IconCodeAsterisk size={19} stroke={1.7} className="text-primary" />
            Code à auditer
          </h2>
          <select
            value={langage}
            onChange={(e) => setLangage(e.target.value)}
            aria-label="Langage du code"
            className="border border-input rounded-md px-3 py-2 text-sm bg-background focus:outline-none focus:border-primary"
          >
            {LANGAGES.map((l) => (
              <option key={l.id} value={l.id}>
                {l.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={collerExemple}
            className="inline-flex items-center gap-1.5 border border-border rounded-md px-3 py-2 text-sm font-medium hover:bg-background transition-colors"
          >
            <IconClipboardText size={15} stroke={1.8} />
            Exemple vulnérable
          </button>
        </div>

        <textarea
          value={code}
          onChange={(e) => setCode(e.target.value)}
          rows={12}
          spellCheck={false}
          placeholder="Collez ici votre extrait de code (API, SQL, formulaire React, PHP…)"
          className="w-full bg-[#0b1220] text-[#E5E7EB] font-mono text-[13px] leading-relaxed border border-[#374151] rounded-md p-4 focus:outline-none focus:border-[#1769FF] resize-y"
        />

        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={auditer}
            disabled={enCours}
            className="inline-flex items-center gap-2 bg-primary hover:bg-primary-hover disabled:opacity-60 text-white font-semibold px-5 py-2.5 rounded-md text-sm transition-colors"
          >
            {enCours ? <IconLoader2 size={16} className="animate-spin" /> : <IconSend size={16} stroke={1.8} />}
            {enCours ? "Analyse en cours…" : "Lancer l'audit IA"}
          </button>
          <button
            type="button"
            onClick={() => setMontreHistorique((v) => !v)}
            className="inline-flex items-center gap-1.5 border border-border rounded-md px-3 py-2.5 text-sm font-medium hover:bg-background transition-colors"
          >
            <IconHistory size={15} stroke={1.8} />
            Historique ({historique.length})
          </button>
          {erreur && <p className="text-sm text-danger">{erreur}</p>}
        </div>
      </div>

      {/* Rapport en streaming */}
      {(enCours || rapport) && (
        <div className="rounded-lg border border-border overflow-hidden">
          <p className="text-sm font-semibold bg-[#111827] text-white px-4 py-2.5 border-b border-[#374151]">
            Rapport d&apos;audit — IA Groq {enCours && <span className="text-[#93C5FD]">(streaming…)</span>}
          </p>
          <div ref={zoneRapportRef} className="max-h-[560px] overflow-y-auto p-5 bg-background">
            <div className="text-sm leading-relaxed whitespace-pre-wrap break-words">{rapport || "…"}</div>
          </div>
        </div>
      )}

      {/* Historique */}
      {montreHistorique && (
        <div className="rounded-lg border border-border bg-surface p-5">
          <h2 className="font-bold mb-3 flex items-center gap-2">
            <IconHistory size={17} stroke={1.8} className="text-primary" />
            Historique des audits
          </h2>
          {historique.length === 0 ? (
            <p className="text-sm text-muted-foreground">Aucun audit enregistré pour le moment.</p>
          ) : (
            <ul className="space-y-3">
              {historique.map((h) => (
                <li key={h.id} className="border border-border rounded-md p-3.5">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <p className="text-xs font-semibold text-muted-foreground uppercase">
                      {h.language} · {new Date(h.createdAt).toLocaleString("fr-FR")}
                    </p>
                    <button
                      type="button"
                      onClick={() => setRapport(h.aiReport)}
                      className="text-xs font-semibold text-primary hover:underline"
                    >
                      Afficher le rapport
                    </button>
                  </div>
                  <HlCode code={h.vulnerableCode} langage={h.language} />
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
