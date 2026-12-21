"use client";

// Décodeur JWT — découpe header / payload / signature, décode en Base64URL
// et signale les configurations dangereuses (alg: none, jeton expiré…).
// 100 % client : le jeton ne quitte jamais le navigateur.

import { useState } from "react";
import { IconAlertTriangle, IconCircleCheck, IconKey, IconClipboardText } from "@tabler/icons-react";

interface Jeton {
  entete: Record<string, unknown>;
  charge: Record<string, unknown>;
  signature: string;
}

function decoderBase64Url(partie: string): string {
  const normalisee = partie.replace(/-/g, "+").replace(/_/g, "/");
  const comblee = normalisee + "=".repeat((4 - (normalisee.length % 4)) % 4);
  return decodeURIComponent(
    atob(comblee)
      .split("")
      .map((c) => `%${`00${c.charCodeAt(0).toString(16)}`.slice(-2)}`)
      .join(""),
  );
}

function horodatageLisible(valeur: unknown): string | null {
  if (typeof valeur !== "number" || Number.isNaN(valeur)) return null;
  return new Date(valeur * 1000).toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short" });
}

export default function DecodeurJwt() {
  const [jetonBrut, setJetonBrut] = useState("");
  const [resultat, setResultat] = useState<Jeton | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);

  const decoder = () => {
    setErreur(null);
    setResultat(null);
    const propre = jetonBrut.trim();
    const parties = propre.split(".");
    if (parties.length < 2 || parties.length > 3 || parties.some((p) => p.length === 0 && p !== parties[2])) {
      setErreur("Format invalide : un JWT s'écrit entete.chargeUtile.signature (Base64URL).");
      return;
    }
    try {
      const entete = JSON.parse(decoderBase64Url(parties[0]));
      const charge = JSON.parse(decoderBase64Url(parties[1]));
      setResultat({ entete, charge, signature: parties[2] ?? "" });
    } catch {
      setErreur("Impossible de décoder l'entête ou la charge utile — vérifiez le jeton.");
    }
  };

  const alg = typeof resultat?.entete.alg === "string" ? resultat.entete.alg : null;
  const dangerAucuneSignature = alg === "none" || alg === "None" || alg === "NONE";
  const exp = typeof resultat?.charge.exp === "number" ? resultat.charge.exp : null;
  const expire = exp !== null && exp * 1000 < Date.now();

  return (
    <div className="rounded-xl border border-border bg-surface p-5 sm:p-6 space-y-4 h-full">
      <h2 className="flex items-center gap-2 font-bold">
        <IconKey size={20} stroke={1.8} className="text-primary" />
        Décodeur JWT
      </h2>
      <p className="text-sm text-muted-foreground leading-relaxed">
        Collez un jeton pour inspecter son entête, sa charge utile et sa signature. Aucune requête
        réseau : le décodage se fait entièrement dans votre navigateur.
      </p>

      <textarea
        rows={3}
        value={jetonBrut}
        onChange={(e) => setJetonBrut(e.target.value)}
        placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NSIsIm5hbWUiOiJKYW5lIn0.sig…"
        aria-label="Jeton JWT à décoder"
        className="w-full bg-background border border-input rounded-md px-3 py-2.5 text-xs font-mono placeholder:text-muted-foreground focus:outline-none focus:border-primary resize-y break-all"
      />

      <button
        type="button"
        onClick={decoder}
        className="inline-flex items-center gap-2 bg-primary hover:bg-primary-hover text-primary-foreground text-sm font-semibold px-4 py-2.5 rounded-md transition-colors"
      >
        <IconClipboardText size={16} stroke={1.8} />
        Décoder le jeton
      </button>

      {erreur && (
        <p className="flex items-center gap-2 text-sm text-danger bg-danger/10 border border-danger/40 rounded-md p-2.5">
          <IconAlertTriangle size={16} stroke={1.8} />
          {erreur}
        </p>
      )}

      {resultat && (
        <div className="space-y-3">
          {dangerAucuneSignature && (
            <p className="flex items-center gap-2 text-sm text-danger bg-danger/10 border border-danger/40 rounded-md p-2.5 font-semibold">
              <IconAlertTriangle size={16} stroke={1.8} />
              « alg: none » — jeton SANS signature : n&apos;importe qui peut en forger un. À
              rejeter systématiquement côté serveur.
            </p>
          )}
          {alg && alg !== "none" && (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <IconCircleCheck size={15} stroke={1.8} className="text-success" />
              Algorithme : <code className="font-mono text-foreground">{alg}</code>
              {exp !== null && (
                <>
                  {" "}· émis pour expirer le{" "}
                  <span className={expire ? "text-danger font-semibold" : "text-foreground"}>
                    {horodatageLisible(exp)}
                    {expire ? " (expiré)" : ""}
                  </span>
                </>
              )}
            </p>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">Entête</p>
              <pre className="text-xs font-mono bg-background border border-border rounded-md p-3 overflow-x-auto max-h-56 overflow-y-auto">
                {JSON.stringify(resultat.entete, null, 2)}
              </pre>
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">Charge utile</p>
              <pre className="text-xs font-mono bg-background border border-border rounded-md p-3 overflow-x-auto max-h-56 overflow-y-auto">
                {JSON.stringify(resultat.charge, null, 2)}
              </pre>
            </div>
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">Signature</p>
            <p className="text-xs font-mono bg-background border border-border rounded-md p-3 break-all text-muted-foreground">
              {resultat.signature || "(vide — jeton non signé)"}
            </p>
            <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
              Le décodeur ne vérifie PAS la signature (aucune clé publique fournie) : un décodage
              qui « marche » ne prouve jamais l&apos;authenticité d&apos;un jeton.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
