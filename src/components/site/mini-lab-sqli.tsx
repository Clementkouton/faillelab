"use client";

// Mini-Simulateur d'Injection SQL — jouable dès la page d'accueil, sans compte.
// 100 % client : aucun appel réseau, aucune donnée réelle.

import { useMemo, useState } from "react";
import {
  IconBrandChrome,
  IconAlertTriangle,
  IconCircleCheck,
  IconShieldLock,
  IconBulb,
  IconChevronRight,
  IconTerminal2,
  IconRefresh,
  IconWand,
} from "@tabler/icons-react";
import HlCode from "@/components/code/hl-code";

type Etat = "repos" | "echec" | "succes";

const PATTERN_PAYLOAD = /'(\s*(or|ou)\s+)|(--\s*$)|'\s*or\s*1\s*=\s*1/i;

export default function MiniLabSqli() {
  const [email, setEmail] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [etat, setEtat] = useState<Etat>("repos");
  const [indiceOuvert, setIndiceOuvert] = useState(false);

  const requeteInjectee = useMemo(() => {
    const e = email || "(vide)";
    const m = motDePasse || "(vide)";
    return `SELECT * FROM utilisateurs\n WHERE email = '${e}'\n   AND motdepasse = '${m}'`;
  }, [email, motDePasse]);

  const tester = () => {
    const payload = `${email} ${motDePasse}`;
    setEtat(PATTERN_PAYLOAD.test(payload) ? "succes" : "echec");
  };

  const reinitialiser = () => {
    setEmail("");
    setMotDePasse("");
    setEtat("repos");
    setIndiceOuvert(false);
  };

  // Bouton d'aide : insère le payload canonique dans les deux champs.
  // La requête devient : WHERE email = '' OR '1'='1' AND motdepasse = '' OR '1'='1'
  // → toujours vraie, quelle que soit la priorité des opérateurs.
  const remplirPayload = () => {
    setEmail("' OR '1'='1");
    setMotDePasse("' OR '1'='1");
    setEtat("repos");
  };

  return (
    <div className="rounded-xl border-2 border-[#374151] bg-[#111827] overflow-hidden shadow-xl">
      {/* Barre de faux navigateur */}
      <div className="flex items-center gap-3 px-4 py-2.5 bg-[#1F2937] border-b border-[#374151]">
        <span className="flex gap-1.5" aria-hidden="true">
          <span className="w-3 h-3 rounded-full bg-[#EF4444]" />
          <span className="w-3 h-3 rounded-full bg-[#F59E0B]" />
          <span className="w-3 h-3 rounded-full bg-[#10B981]" />
        </span>
        <span className="flex items-center gap-2 flex-1 max-w-xl bg-[#111827] border border-[#374151] rounded-md px-3 py-1.5 text-xs text-[#9CA3AF] font-mono">
          <IconBrandChrome size={14} stroke={1.8} />
          https://demo.faillelab.fr/portail/connexion
        </span>
        <span className="text-[10px] font-bold tracking-wider text-[#EF4444] bg-[rgba(239,68,68,0.15)] border border-[#EF4444]/40 rounded px-1.5 py-0.5">
          DÉMO SÉCURISÉE
        </span>
      </div>

      <div className="grid md:grid-cols-2">
        {/* Faux site */}
        <div className="p-5 sm:p-6 border-b md:border-b-0 md:border-r border-[#374151]">
          <div className="flex items-center gap-2 mb-1">
            <IconShieldLock size={20} className="text-[#1769FF]" stroke={1.8} />
            <h3 className="text-white font-bold">Portail Orion Corp</h3>
          </div>
          <p className="text-xs text-[#9CA3AF] mb-5">
            Espace employé — ce portail factice construit sa requête SQL par concaténation. Trouvez le payload.
          </p>

          <div className="space-y-3">
            <div>
              <label htmlFor="mini-email" className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
                Adresse e-mail
              </label>
              <input
                id="mini-email"
                type="text"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@orion-corp.fr"
                className="w-full bg-[#111827] border border-[#374151] rounded-md px-3 py-2.5 text-sm text-white placeholder:text-[#6B7280] focus:outline-none focus:border-[#1769FF]"
                autoComplete="off"
              />
            </div>
            <div>
              <label htmlFor="mini-mdp" className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
                Mot de passe
              </label>
              <input
                id="mini-mdp"
                type="text"
                value={motDePasse}
                onChange={(e) => setMotDePasse(e.target.value)}
                placeholder="Le champ peut rester vide…"
                className="w-full bg-[#111827] border border-[#374151] rounded-md px-3 py-2.5 text-sm text-white placeholder:text-[#6B7280] focus:outline-none focus:border-[#1769FF]"
                autoComplete="off"
              />
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={tester}
                className="inline-flex items-center gap-1.5 bg-[#1769FF] hover:bg-[#1254CC] text-white text-sm font-semibold px-4 py-2.5 rounded-md transition-colors"
              >
                Se connecter
                <IconChevronRight size={16} stroke={2} />
              </button>
              <button
                type="button"
                onClick={remplirPayload}
                className="inline-flex items-center gap-1.5 border border-[#1769FF] text-[#60A5FA] text-sm font-semibold px-3 py-2.5 rounded-md hover:bg-[rgba(23,105,255,0.14)] transition-colors"
                title="Insère le payload « ' OR '1'='1 » dans les deux champs"
              >
                <IconWand size={15} stroke={1.8} />
                Remplir un payload d&apos;attaque
              </button>
              <button
                type="button"
                onClick={reinitialiser}
                className="inline-flex items-center gap-1.5 border border-[#374151] text-[#D1D5DB] text-sm font-medium px-3 py-2.5 rounded-md hover:bg-[#1F2937] transition-colors"
              >
                <IconRefresh size={15} stroke={1.8} />
                Réinitialiser
              </button>
              <button
                type="button"
                onClick={() => setIndiceOuvert((v) => !v)}
                className="inline-flex items-center gap-1.5 text-[#9CA3AF] text-sm font-medium px-2 py-2.5 hover:text-white transition-colors"
              >
                <IconBulb size={16} stroke={1.8} className="text-[#F59E0B]" />
                Indice
              </button>
            </div>

            {indiceOuvert && (
              <p className="text-xs text-[#FCD34D] bg-[rgba(245,158,11,0.1)] border border-[rgba(245,158,11,0.4)] rounded-md p-2.5 leading-relaxed">
                En SQL, une apostrophe ferme une chaîne de caractères. Que se passe-t-il si le champ
                e-mail vaut&nbsp;: <code className="font-mono text-white">&apos; OR &apos;1&apos;=&apos;1</code>&nbsp;?
              </p>
            )}

            {etat === "echec" && (
              <p className="flex items-center gap-2 text-sm text-[#FCA5A5] bg-[rgba(239,68,68,0.12)] border border-[rgba(239,68,68,0.45)] rounded-md p-2.5">
                <IconAlertTriangle size={16} stroke={1.8} />
                Identifiants incorrects — l&apos;attaque n&apos;a pas déclenché la faille.
              </p>
            )}
            {etat === "succes" && (
              <div className="rounded-md border border-[rgba(16,185,129,0.5)] bg-[rgba(16,185,129,0.1)] p-3 space-y-2">
                <p className="flex items-center gap-2 text-sm font-semibold text-[#6EE7B7]">
                  <IconCircleCheck size={17} stroke={1.8} />
                  Faille exploitée : session ADMIN ouverte sans mot de passe !
                </p>
                <ul className="text-xs text-[#9CA3AF] space-y-1 font-mono">
                  <li>→ 1 ligne retournée : admin@orion-corp.fr (rôle ADMIN)</li>
                  <li>→ Dossiers RH exposés : 12 483 fiches clients</li>
                </ul>
                <p className="text-xs text-[#D1D5DB]">
                  Sur la plateforme, vous corrigerez ce code avec des requêtes préparées dans l&apos;étape Blue Team.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Inspecteur */}
        <div className="p-5 sm:p-6 bg-[#0B1220]">
          <h4 className="flex items-center gap-2 text-xs font-bold tracking-wider text-[#9CA3AF] uppercase mb-3">
            <IconTerminal2 size={15} stroke={1.8} />
            Inspecteur — requête construite côté serveur
          </h4>
          <HlCode code={requeteInjectee} langage="sql" />
          <div className="mt-3 space-y-2 text-xs font-mono">
            <p className={etat === "succes" ? "text-[#6EE7B7]" : "text-[#9CA3AF]"}>
              POST /api/auth → {etat === "succes" ? "200 OK (session admin)" : etat === "echec" ? "401 Unauthorized" : "en attente…"}
            </p>
            <p className="text-[#6B7280] leading-relaxed">
              Le serveur concatène vos champs dans le SQL. Un payload correct transforme la condition
              en vérité permanente — c&apos;est l&apos;injection SQL.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
