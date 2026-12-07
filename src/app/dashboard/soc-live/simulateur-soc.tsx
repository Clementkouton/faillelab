"use client";

// Console d'analyste SOC : jauge de compromission (0 → 100 % en 90 s),
// terminal de logs HTTP en direct (800 ms), filtres rapides et pare-feu
// (bannissement d'IP, rate-limiting par route, règles WAF). Appliquer la
// bonne contre-mesure avant 100 % stoppe l'attaque : bannière verte +150 XP
// (une fois par scénario, validé côté serveur).

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  IconShieldCheck,
  IconShieldX,
  IconAlertTriangle,
  IconBan,
  IconGauge,
  IconTerminal2,
  IconFilter,
  IconPlayerPause,
  IconPlayerPlay,
  IconRefresh,
  IconLoader2,
  IconTrophy,
  IconActivity,
  IconBarrierBlock,
  IconServer2,
} from "@tabler/icons-react";
import {
  SCENARIOS_SOC,
  REGLES_WAF,
  ROUTES_FILTRE,
  solutionAcceptee,
  XP_SOC_VICTOIRE,
  type LogHttp,
  type ScenarioSoc,
} from "@/lib/soc-scenarios";

const DUREE_MILLISEC = 90_000;
const TICK_MILLISEC = 800;
const TICKS_TOTAL = DUREE_MILLISEC / TICK_MILLISEC;

type Phase = "selection" | "crise" | "victoire";

export default function SimulateurSoc({ scenariosGagnes }: { scenariosGagnes: string[] }) {
  const [phase, setPhase] = useState<Phase>("selection");
  const [scenario, setScenario] = useState<ScenarioSoc | null>(null);
  const [compromission, setCompromission] = useState(0);
  const [logs, setLogs] = useState<LogHttp[]>([]);
  const [enPause, setEnPause] = useState(false);
  const [bannies, setBannies] = useState<string[]>([]);
  const [limites, setLimites] = useState<{ route: string; seuil: number }[]>([]);
  const [reglesWaf, setReglesWaf] = useState<string[]>([]);
  const [ipSaisie, setIpSaisie] = useState("");
  const [routeLimite, setRouteLimite] = useState("/api/v1/prices");
  const [seuilLimite, setSeuilLimite] = useState(60);
  const [messageDefense, setMessageDefense] = useState<{ ok: boolean; texte: string } | null>(null);
  const [dejaGagne, setDejaGagne] = useState<string[]>(scenariosGagnes);
  const [enEnvoi, setEnEnvoi] = useState(false);
  const [erreurApi, setErreurApi] = useState<string | null>(null);

  // Filtres du terminal
  const [filtreIp, setFiltreIp] = useState("");
  const [filtreCode, setFiltreCode] = useState<string>("TOUS");
  const [recherche, setRecherche] = useState("");

  const tickRef = useRef(0);
  const compteurIdRef = useRef(0);
  const scenarioRef = useRef<ScenarioSoc | null>(null);

  // ------------------------- boucle de crise (800 ms) ------------------------
  useEffect(() => {
    if (phase !== "crise" || enPause || !scenario) return;
    scenarioRef.current = scenario;

    const boucle = setInterval(() => {
      tickRef.current += 1;
      const t = tickRef.current;
      const brut = scenario.genererLog(t);
      let log: LogHttp = { ...brut, id: compteurIdRef.current++, horodatage: new Date().toLocaleTimeString("fr-FR", { hour12: false }) };

      // Effets des défenses déjà actives sur ce flux.
      if (bannies.includes(log.ip) || limites.some((l) => l.route === log.route) || reglesWaf.length > 0) {
        const bloque =
          bannies.includes(log.ip) ||
          (limites.some((l) => l.route === log.route) && log.attaque) ||
          (reglesWaf.length > 0 && log.attaque);
        if (bloque) log = { ...log, code: log.attaque ? 403 : log.code };
      }

      setLogs((anciens) => [log, ...anciens].slice(0, 120));

      // La compromission ne progresse que si l'attaque n'est pas neutralisée
      // par une règle efficace appliquée depuis un tick complet.
      const neutralise = scenario.solutions.some((sol) => {
        if (sol.type === "BANNIR_IP") return bannies.includes(sol.ip);
        if (sol.type === "RATE_LIMIT") return limites.some((l) => l.route === sol.route && l.seuil <= sol.seuil);
        return reglesWaf.includes(sol.regle);
      });
      if (!neutralise) {
        setCompromission((v) => Math.min(100, v + 100 / TICKS_TOTAL));
      }
    }, TICK_MILLISEC);

    return () => clearInterval(boucle);
  }, [phase, enPause, scenario, bannies, limites, reglesWaf]);

  // ------------------------- échec : 100 % ------------------------
  useEffect(() => {
    if (phase === "crise" && compromission >= 100) {
      setMessageDefense({ ok: false, texte: "Compromission totale (100 %) — le système a été vidé. Relancez la crise et identifiez le paramètre de l'attaque dans les logs." });
    }
  }, [compromission, phase]);

  const demarrer = (s: ScenarioSoc) => {
    setScenario(s);
    scenarioRef.current = s;
    tickRef.current = 0;
    setCompromission(0);
    setLogs([]);
    setEnPause(false);
    setBannies([]);
    setLimites([]);
    setReglesWaf([]);
    setIpSaisie("");
    setMessageDefense(null);
    setErreurApi(null);
    setFiltreIp("");
    setFiltreCode("TOUS");
    setRecherche("");
    setPhase("crise");
  };

  // ------------------------- défenses ------------------------
  const appliquerBannissement = () => {
    const ip = ipSaisie.trim();
    if (!ip || bannies.includes(ip)) return;
    setBannies((b) => [...b, ip]);
    setIpSaisie("");
    evaluerRegle({ type: "BANNIR_IP", ip });
  };

  const appliquerLimite = () => {
    if (limites.some((l) => l.route === routeLimite)) return;
    setLimites((l) => [...l, { route: routeLimite, seuil: seuilLimite }]);
    evaluerRegle({ type: "RATE_LIMIT", route: routeLimite, seuil: seuilLimite });
  };

  const appliquerWaf = (regle: string) => {
    if (reglesWaf.includes(regle)) return;
    setReglesWaf((r) => [...r, regle]);
    evaluerRegle({ type: "WAF", regle });
  };

  const evaluerRegle = (regle: Parameters<typeof solutionAcceptee>[1]) => {
    const s = scenarioRef.current;
    if (!s || phase !== "crise") return;
    if (solutionAcceptee(s, regle)) {
      setPhase("victoire");
    } else {
      setMessageDefense({
        ok: false,
        texte:
          "Règle appliquée mais l'attaque continue : observez les logs — quelle IP martèle la route ? quel User-Agent se répète ? quel code HTTP explose ?",
      });
    }
  };

  const enregistrerVictoire = useCallback(async () => {
    const s = scenarioRef.current;
    if (!s) return;
    setEnEnvoi(true);
    setErreurApi(null);
    try {
      const reponse = await fetch("/api/soc-live/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scenarioId: s.id }),
      });
      const donnees = await reponse.json();
      if (reponse.status === 409) {
        setDejaGagne((g) => (g.includes(s.id) ? g : [...g, s.id]));
      } else if (!reponse.ok) {
        setErreurApi(donnees.message ?? "Victoire non enregistrée — base indisponible.");
      }
    } catch {
      setErreurApi("Réseau indisponible — victoire non enregistrée.");
    } finally {
      setEnEnvoi(false);
    }
  }, []);

  useEffect(() => {
    if (phase === "victoire") void enregistrerVictoire();
  }, [phase, enregistrerVictoire]);

  // ------------------------- filtres du terminal ------------------------
  const logsFiltres = useMemo(() => {
    return logs.filter((l) => {
      if (filtreIp && l.ip !== filtreIp.trim()) return false;
      if (filtreCode !== "TOUS" && String(l.code) !== filtreCode) return false;
      if (recherche) {
        const q = recherche.toLowerCase();
        return (
          l.route.toLowerCase().includes(q) ||
          l.ip.includes(q) ||
          l.userAgent.toLowerCase().includes(q) ||
          String(l.code).includes(q)
        );
      }
      return true;
    });
  }, [logs, filtreIp, filtreCode, recherche]);

  const ipsSuspectes = useMemo(() => {
    const compteur = new Map<string, number>();
    logs.forEach((l) => compteur.set(l.ip, (compteur.get(l.ip) ?? 0) + 1));
    return [...compteur.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  }, [logs]);

  // ------------------------------------------------------------------ sélection
  if (phase === "selection") {
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <header>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Crise SOC Live</h1>
          <p className="mt-2 text-sm text-muted-foreground max-w-2xl leading-relaxed">
            Vous êtes analyste SOC de garde. Une attaque est en cours : lisez les logs HTTP,
            identifiez le paramètre de l&apos;attaque et appliquez la bonne contre-mesure avant
            que la jauge de compromission n&apos;atteigne 100 % (90 secondes). Récompense
            <strong className="text-[#1769FF]"> +{XP_SOC_VICTOIRE} XP</strong> par scénario neutralisé.
          </p>
        </header>

        <div className="grid gap-4 md:grid-cols-3">
          {SCENARIOS_SOC.map((s) => {
            const gagne = dejaGagne.includes(s.id);
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => demarrer(s)}
                className="group text-left rounded-xl border border-border bg-surface p-5 hover:border-[#1769FF] hover:shadow-md transition-all dark:border-[#374151] dark:bg-[#1F2937] dark:hover:border-[#1769FF]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#EF4444]/10 text-[#EF4444]">
                    <IconAlertTriangle size={22} stroke={1.8} />
                  </span>
                  {gagne && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#10B981]/10 border border-[#10B981]/40 px-2 py-0.5 text-[10px] font-bold text-[#10B981]">
                      <IconTrophy size={11} stroke={1.8} /> +150 XP
                    </span>
                  )}
                </div>
                <h2 className="mt-3 font-bold leading-snug group-hover:text-[#1769FF] transition-colors">{s.titre}</h2>
                <p className="mt-2 text-xs text-muted-foreground leading-relaxed">{s.description}</p>
                <p className="mt-3 inline-flex items-center gap-1 text-[11px] font-mono text-[#F59E0B]">
                  <IconServer2 size={12} stroke={1.8} />
                  {s.routeAttaquee}
                </p>
              </button>
            );
          })}
        </div>

        <div className="rounded-lg border border-border bg-surface p-4 dark:border-[#374151] dark:bg-[#1F2937]">
          <p className="flex items-center gap-2 text-sm font-semibold">
            <IconGauge size={16} stroke={1.8} className="text-[#1769FF]" />
            Déroulé d&apos;une crise
          </p>
          <ol className="mt-2 space-y-1 text-xs text-muted-foreground list-decimal list-inside leading-relaxed">
            <li>La jauge de compromission monte de 0 à 100 % en 90 secondes.</li>
            <li>Le terminal défile toutes les 800 ms : horodatage, IP source, méthode, route, code HTTP, User-Agent.</li>
            <li>Filtrez (IP, code HTTP, recherche) pour isoler le bruit du signal.</li>
            <li>Appliquez la bonne règle (bannissement, rate-limiting ou WAF) : l&apos;attaque s&apos;arrête instantanément si elle est correcte.</li>
          </ol>
        </div>
      </div>
    );
  }

  // ------------------------------------------------------------------ crise
  return (
    <div className="max-w-6xl mx-auto space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight flex items-center gap-2">
            <IconActivity size={22} stroke={1.8} className="text-[#EF4444]" />
            {scenario?.titre}
          </h1>
          <p className="text-xs text-muted-foreground mt-1">{scenario?.description}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setEnPause((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-2 text-xs font-bold hover:bg-muted dark:border-[#374151] dark:hover:bg-[#111827] transition-colors"
          >
            {enPause ? <IconPlayerPlay size={14} stroke={1.8} /> : <IconPlayerPause size={14} stroke={1.8} />}
            {enPause ? "Reprendre" : "Pause"}
          </button>
          <button
            type="button"
            onClick={() => setPhase("selection")}
            className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-2 text-xs font-bold hover:bg-muted dark:border-[#374151] dark:hover:bg-[#111827] transition-colors"
          >
            <IconRefresh size={14} stroke={1.8} />
            Changer de crise
          </button>
          <button
            type="button"
            onClick={() => scenario && demarrer(scenario)}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#1769FF]/50 text-[#1769FF] px-3 py-2 text-xs font-bold hover:bg-[#1769FF]/10 transition-colors"
          >
            <IconRefresh size={14} stroke={1.8} />
            Recommencer
          </button>
        </div>
      </div>

      {/* Jauge de compromission */}
      <div
        className={`rounded-xl border p-4 ${
          compromission >= 80
            ? "border-[#EF4444] bg-[#EF4444]/5"
            : "border-border bg-surface dark:border-[#374151] dark:bg-[#1F2937]"
        }`}
      >
        <div className="flex items-center justify-between text-sm">
          <span className="font-bold flex items-center gap-2">
            <IconGauge size={17} stroke={1.8} className={compromission >= 80 ? "text-[#EF4444]" : "text-[#1769FF]"} />
            Jauge de compromission / exfiltration
          </span>
          <span className={`font-extrabold tabular-nums ${compromission >= 80 ? "text-[#EF4444]" : "text-foreground"}`}>
            {Math.floor(compromission)} %
          </span>
        </div>
        <div className="mt-2 h-4 rounded-full bg-[#374151] overflow-hidden" aria-hidden="true">
          <div
            className="h-full bg-[#EF4444] transition-all duration-500"
            style={{ width: `${compromission}%` }}
          />
        </div>
        <p className="mt-1.5 text-[11px] text-muted-foreground">
          {compromission >= 100
            ? "Compromission totale — toutes les données de la cible sont perdues."
            : compromission >= 80
              ? "Niveau critique : moins de 20 % avant la perte totale."
              : "L'attaque progresse — identifiez son paramètre dans les logs ci-dessous."}
        </p>
      </div>

      {/* Victoire */}
      {phase === "victoire" && (
        <div className="rounded-xl border-2 border-[#10B981] bg-[#10B981]/10 p-6">
          <p className="flex items-center gap-2 text-lg font-extrabold text-[#10B981]">
            <IconShieldCheck size={24} stroke={1.8} />
            Attaque stoppée — la jauge se fige à {Math.floor(compromission)} %
          </p>
          <p className="mt-2 text-sm text-foreground dark:text-[#E5E7EB] leading-relaxed">{scenario?.lecon}</p>
          {enEnvoi ? (
            <p className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
              <IconLoader2 size={14} className="animate-spin" /> Enregistrement de la victoire…
            </p>
          ) : erreurApi ? (
            <p className="mt-3 text-xs text-[#EF4444]">{erreurApi}</p>
          ) : (
            <p className="mt-3 text-xs font-bold text-[#10B981]">
              {dejaGagne.includes(scenario?.id ?? "")
                ? "+150 XP déjà attribués pour ce scénario — répétez pour l'entraînement."
                : `Récompense : +${XP_SOC_VICTOIRE} XP enregistrés sur votre compte.`}
            </p>
          )}
          <div className="mt-4 flex gap-3">
            <button
              type="button"
              onClick={() => scenario && demarrer(scenario)}
              className="inline-flex items-center gap-2 rounded-md bg-[#1769FF] px-4 py-2 text-xs font-bold text-white hover:bg-[#1254CC] transition-colors"
            >
              <IconRefresh size={14} stroke={1.8} /> Rejouer ce scénario
            </button>
            <button
              type="button"
              onClick={() => setPhase("selection")}
              className="inline-flex items-center gap-2 rounded-md border border-border px-4 py-2 text-xs font-bold hover:bg-muted dark:border-[#374151] dark:hover:bg-[#111827] transition-colors"
            >
              Autres crises
            </button>
          </div>
        </div>
      )}

      {/* Échec */}
      {messageDefense && phase !== "victoire" && (
        <div
          className={`rounded-lg border p-3 text-sm flex items-start gap-2 ${
            messageDefense.ok
              ? "border-[#10B981]/50 bg-[#10B981]/10 text-[#10B981]"
              : "border-[#EF4444]/50 bg-[#EF4444]/10 text-[#EF4444]"
          }`}
        >
          {messageDefense.ok ? <IconShieldCheck size={18} stroke={1.8} /> : <IconShieldX size={18} stroke={1.8} className="shrink-0 mt-0.5" />}
          <span>{messageDefense.texte}</span>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-5">
        {/* Terminal de logs */}
        <div className="lg:col-span-3 rounded-xl border border-border bg-surface overflow-hidden dark:border-[#374151] dark:bg-[#1F2937]">
          <div className="border-b border-border dark:border-[#374151] px-4 py-2.5 flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold">
              <IconTerminal2 size={15} stroke={1.8} className="text-[#1769FF]" />
              Logs HTTP en direct
            </span>
            <span className="ml-auto flex items-center gap-2 flex-wrap">
              <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
                <IconFilter size={12} stroke={1.8} />
              </span>
              <select
                value={filtreIp}
                onChange={(e) => setFiltreIp(e.target.value)}
                aria-label="Filtrer par IP"
                className="rounded border border-border bg-background dark:bg-[#111827] px-1.5 py-1 text-[11px]"
              >
                <option value="">Toutes IP</option>
                {ipsSuspectes.map(([ip]) => (
                  <option key={ip} value={ip}>{ip}</option>
                ))}
              </select>
              <select
                value={filtreCode}
                onChange={(e) => setFiltreCode(e.target.value)}
                aria-label="Filtrer par code HTTP"
                className="rounded border border-border bg-background dark:bg-[#111827] px-1.5 py-1 text-[11px]"
              >
                {["TOUS", "200", "401", "403", "429", "500"].map((c) => (
                  <option key={c} value={c}>{c === "TOUS" ? "Tous codes" : c}</option>
                ))}
              </select>
              <input
                type="search"
                value={recherche}
                onChange={(e) => setRecherche(e.target.value)}
                placeholder="Recherche…"
                aria-label="Recherche dans les logs"
                className="w-28 rounded border border-border bg-background dark:bg-[#111827] px-2 py-1 text-[11px]"
              />
            </span>
          </div>
          <div className="h-[340px] overflow-y-auto font-mono text-[11px] leading-relaxed">
            {logsFiltres.length === 0 ? (
              <p className="p-4 text-muted-foreground">
                {logs.length === 0 ? "En attente des premières requêtes…" : "Aucun log ne correspond aux filtres."}
              </p>
            ) : (
              <table className="w-full">
                <tbody>
                  {logsFiltres.map((l) => (
                    <tr key={l.id} className="border-b border-border/50 dark:border-[#374151]/50">
                      <td className="px-2 py-1 text-muted-foreground whitespace-nowrap">{l.horodatage}</td>
                      <td className={`px-2 py-1 whitespace-nowrap ${l.attaque ? "text-[#F59E0B]" : ""}`}>{l.ip}</td>
                      <td className="px-2 py-1">{l.methode}</td>
                      <td className="px-2 py-1 max-w-[220px] truncate" title={l.route}>{l.route}</td>
                      <td className={`px-2 py-1 font-bold whitespace-nowrap ${
                        l.code === 200 ? "text-[#10B981]" : l.code === 403 || l.code === 429 ? "text-[#F59E0B]" : "text-[#EF4444]"
                      }`}>
                        {l.code}
                      </td>
                      <td className="px-2 py-1 text-muted-foreground truncate max-w-[150px]" title={l.userAgent}>{l.userAgent}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Console pare-feu */}
        <div className="lg:col-span-2 rounded-xl border border-border bg-surface p-4 dark:border-[#374151] dark:bg-[#1F2937] space-y-4">
          <p className="inline-flex items-center gap-1.5 text-xs font-bold">
            <IconBarrierBlock size={15} stroke={1.8} className="text-[#1769FF]" />
            Pare-feu &amp; WAF — actions de défense
          </p>

          {/* Bannissement IP */}
          <div>
            <label className="text-[11px] font-bold text-muted-foreground block mb-1" htmlFor="ip-ban">
              Bannir une adresse IP
            </label>
            <div className="flex gap-2">
              <input
                id="ip-ban"
                value={ipSaisie}
                onChange={(e) => setIpSaisie(e.target.value)}
                placeholder="45.155.205.80"
                className="flex-1 rounded-md border border-border bg-background dark:bg-[#111827] px-2.5 py-1.5 text-xs font-mono"
              />
              <button
                type="button"
                onClick={appliquerBannissement}
                disabled={!ipSaisie.trim()}
                className="inline-flex items-center gap-1 rounded-md bg-[#EF4444] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#DC2626] disabled:opacity-40 transition-colors"
              >
                <IconBan size={13} stroke={1.8} /> Bannir
              </button>
            </div>
            {ipsSuspectes.length > 0 && (
              <p className="mt-1 text-[10px] text-muted-foreground">
                IP les plus actives : {ipsSuspectes.slice(0, 4).map(([ip, n]) => `${ip} (${n})`).join(", ")}
              </p>
            )}
          </div>

          {/* Rate limiting */}
          <div>
            <label className="text-[11px] font-bold text-muted-foreground block mb-1" htmlFor="route-limite">
              Rate-limiting sur une route
            </label>
            <div className="flex gap-2">
              <select
                id="route-limite"
                value={routeLimite}
                onChange={(e) => setRouteLimite(e.target.value)}
                className="flex-1 rounded-md border border-border bg-background dark:bg-[#111827] px-2 py-1.5 text-xs font-mono"
              >
                {ROUTES_FILTRE.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
              <select
                value={seuilLimite}
                onChange={(e) => setSeuilLimite(Number(e.target.value))}
                aria-label="Seuil requêtes par minute"
                className="rounded-md border border-border bg-background dark:bg-[#111827] px-2 py-1.5 text-xs"
              >
                {[10, 20, 30, 60, 120].map((s) => (
                  <option key={s} value={s}>{s} req/min</option>
                ))}
              </select>
              <button
                type="button"
                onClick={appliquerLimite}
                className="inline-flex items-center gap-1 rounded-md bg-[#1769FF] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#1254CC] transition-colors"
              >
                Activer
              </button>
            </div>
          </div>

          {/* Règles WAF */}
          <div>
            <p className="text-[11px] font-bold text-muted-foreground mb-1">Règles WAF globales</p>
            <div className="space-y-2">
              {REGLES_WAF.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => appliquerWaf(r)}
                  disabled={reglesWaf.includes(r)}
                  className={`w-full text-left rounded-md border px-3 py-2 text-xs font-medium transition-colors ${
                    reglesWaf.includes(r)
                      ? "border-[#10B981] bg-[#10B981]/10 text-[#10B981]"
                      : "border-border hover:border-[#1769FF] hover:bg-[#1769FF]/5 dark:border-[#374151] dark:hover:bg-[#1769FF]/10"
                  }`}
                >
                  {r}
                  {reglesWaf.includes(r) && " — ACTIVE"}
                </button>
              ))}
            </div>
          </div>

          {/* Défenses actives */}
          {(bannies.length > 0 || limites.length > 0) && (
            <div className="rounded-lg border border-border dark:border-[#374151] p-3 space-y-1.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Défenses actives</p>
              {bannies.map((ip) => (
                <p key={ip} className="text-[11px] font-mono text-[#EF4444]">IP {ip} bannie</p>
              ))}
              {limites.map((l) => (
                <p key={l.route} className="text-[11px] font-mono text-[#1769FF]">{l.route} → {l.seuil} req/min</p>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
