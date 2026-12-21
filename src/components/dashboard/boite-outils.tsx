"use client";

// Boîte à Outils SecOps :
// - Décodeur / inspecteur JWT (détection alg:"none", expiration, champs sensibles)
// - Encodeur / décodeur universel : Base64, URL, échappement HTML, SHA-256 (WebCrypto)

import { useMemo, useState } from "react";
import { IconLockAccess, IconKey, IconArrowsExchange, IconCircleCheck, IconAlertTriangle, IconLink, IconCode } from "@tabler/icons-react";

/* ---------------- JWT ---------------- */

interface JWTDecode {
  header: Record<string, unknown>;
  payload: Record<string, unknown>;
  signature: string;
}

function decoderJwt(token: string): JWTDecode | null {
  const parties = token.trim().split(".");
  if (parties.length < 2) return null;
  const base64UrlVersJson = (partie: string): Record<string, unknown> | null => {
    try {
      let base64 = partie.replace(/-/g, "+").replace(/_/g, "/");
      while (base64.length % 4) base64 += "=";
      return JSON.parse(atob(base64));
    } catch {
      return null;
    }
  };
  const header = base64UrlVersJson(parties[0]);
  const payload = base64VersJsonSafe(parties[1]);
  if (!header || !payload) return null;
  return { header, payload, signature: parties[2] ?? "(absente)" };
}

function base64VersJsonSafe(partie: string): Record<string, unknown> | null {
  try {
    let base64 = partie.replace(/-/g, "+").replace(/_/g, "/");
    while (base64.length % 4) base64 += "=";
    return JSON.parse(atob(base64));
  } catch {
    return null;
  }
}

function DiagnosticsJwt({ decode }: { decode: JWTDecode }) {
  const diagnostics: { niveau: "critique" | "info" | "ok"; texte: string }[] = [];
  const alg = String(decode.header.alg ?? "");

  if (alg.toLowerCase() === "none") {
    diagnostics.push({ niveau: "critique", texte: 'alg: "none" — le token n\'est PAS signé : n\'importe qui peut forger un payload valide. Vérification de signature à exiger absolument.' });
  } else if (alg.startsWith("HS")) {
    diagnostics.push({ niveau: "ok", texte: `Signature HMAC (${alg}) : vérifiez la robustesse du secret partagé (≥ 256 bits) côté serveur.` });
  } else if (alg.startsWith("RS") || alg.startsWith("ES") || alg.startsWith("PS")) {
    diagnostics.push({ niveau: "ok", texte: `Signature asymétrique (${alg}) : préférez un JWKS rotatif et validez l'audience/émetteur.` });
  } else {
    diagnostics.push({ niveau: "info", texte: `Algorithme « ${alg} » inconnu ou inhabituel : validez-le explicitement côté serveur (liste blanche).` });
  }

  const exp = decode.payload.exp;
  if (typeof exp === "number") {
    const expire = exp * 1000 < Date.now();
    diagnostics.push(
      expire
        ? { niveau: "info", texte: `Token expiré le ${new Date(exp * 1000).toLocaleString("fr-FR")} (exp).` }
        : { niveau: "ok", texte: `Token valide jusqu'au ${new Date(exp * 1000).toLocaleString("fr-FR")} (exp).` }
    );
  } else {
    diagnostics.push({ niveau: "info", texte: "Aucune expiration (exp) : un token sans durée de vie est un risque." });
  }

  const chaine = JSON.stringify(decode.payload);
  if (/password|motdepasse|secret|sk_live|private/i.test(chaine)) {
    diagnostics.push({ niveau: "critique", texte: "Le payload semble contenir une donnée sensible (mot de passe / clé) : ne stockez jamais de secret dans un JWT." });
  }

  return (
    <ul className="space-y-2">
      {diagnostics.map((d, i) => (
        <li
          key={i}
          className={`flex items-start gap-2 text-sm rounded-md border px-3 py-2.5 ${
            d.niveau === "critique"
              ? "border-danger/50 bg-danger/10 text-danger font-medium"
              : d.niveau === "ok"
                ? "border-success/50 bg-success/10 text-success"
                : "border-border bg-surface text-muted-foreground"
          }`}
        >
          {d.niveau === "critique" ? <IconAlertTriangle size={16} stroke={1.8} className="shrink-0 mt-0.5" /> : <IconCircleCheck size={16} stroke={1.8} className="shrink-0 mt-0.5" />}
          <span className="leading-relaxed">{d.texte}</span>
        </li>
      ))}
    </ul>
  );
}

/* ---------------- Onglet JWT ---------------- */

function OngletJwt() {
  const [token, setToken] = useState("");
  const decode = useMemo(() => decoderJwt(token), [token]);

  return (
    <div className="space-y-4">
      <textarea
        value={token}
        onChange={(e) => setToken(e.target.value)}
        rows={5}
        placeholder="Collez un token JWT (header.payload.signature)…"
        className="w-full bg-[#0b1220] text-[#E5E7EB] font-mono text-[13px] border border-[#374151] rounded-md p-4 focus:outline-none focus:border-[#1769FF] resize-y"
      />

      {!token.trim() && (
        <p className="text-sm text-muted-foreground">
          Astuce : testez ce token volontairement non signé →{" "}
          <button
            type="button"
            onClick={() =>
              setToken(
                "eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJzdWIiOiJhZG1pbiIsInJvbGUiOiJBRE1JTiIsImlzcyI6InRlc3QifQ.ZXhhbXBsZS1zaWduYXR1cmU"
              )
            }
            className="text-primary font-semibold hover:underline"
          >
            injecter un JWT alg:none
          </button>
        </p>
      )}

      {decode && (
        <div className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <div className="rounded-lg border border-border overflow-hidden">
              <p className="text-xs font-bold uppercase tracking-wide bg-surface px-4 py-2 border-b border-border">Header</p>
              <pre className="p-4 text-[13px] font-mono whitespace-pre-wrap bg-[#0b1220] text-[#93C5FD] min-h-[64px]">
                {JSON.stringify(decode.header, null, 2)}
              </pre>
            </div>
            <div className="rounded-lg border border-border overflow-hidden">
              <p className="text-xs font-bold uppercase tracking-wide bg-surface px-4 py-2 border-b border-border">Payload</p>
              <pre className="p-4 text-[13px] font-mono whitespace-pre-wrap bg-[#0b1220] text-[#6EE7B7] min-h-[64px]">
                {JSON.stringify(decode.payload, null, 2)}
              </pre>
            </div>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground mb-2">Diagnostics de configuration</p>
            <DiagnosticsJwt decode={decode} />
          </div>
        </div>
      )}
      {token.trim() && !decode && (
        <p className="flex items-center gap-2 text-sm text-danger">
          <IconAlertTriangle size={16} stroke={1.8} />
          Token illisible : le format attendu est header.payload.signature encodés en Base64URL.
        </p>
      )}
    </div>
  );
}

/* ---------------- Onglet encodage ---------------- */

function OngletEncodage() {
  const [entree, setEntree] = useState("");
  const [methode, setMethode] = useState<"base64-enc" | "base64-dec" | "url-enc" | "url-dec" | "html-esc" | "sha256">("base64-enc");
  const [resultat, setResultat] = useState("");
  const [charge, setCharge] = useState(false);

  const appliquer = async () => {
    setCharge(true);
    try {
      let sortie = "";
      switch (methode) {
        case "base64-enc":
          sortie = btoa(unescape(encodeURIComponent(entree)));
          break;
        case "base64-dec":
          try {
            sortie = decodeURIComponent(escape(atob(entree.trim())));
          } catch {
            sortie = "(entrée Base64 invalide)";
          }
          break;
        case "url-enc":
          sortie = encodeURIComponent(entree);
          break;
        case "url-dec":
          try {
            sortie = decodeURIComponent(entree.replace(/\+/g, " "));
          } catch {
            sortie = "(séquence URL invalide)";
          }
          break;
        case "html-esc":
          sortie = entree
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
          break;
        case "sha256": {
          const donnees = new TextEncoder().encode(entree);
          const empreinte = await crypto.subtle.digest("SHA-256", donnees);
          sortie = Array.from(new Uint8Array(empreinte))
            .map((b) => b.toString(16).padStart(2, "0"))
            .join("");
          break;
        }
      }
      setResultat(sortie);
    } finally {
      setCharge(false);
    }
  };

  const methodes: { id: typeof methode; label: string }[] = [
    { id: "base64-enc", label: "Base64 → encoder" },
    { id: "base64-dec", label: "Base64 → décoder" },
    { id: "url-enc", label: "URL → encoder" },
    { id: "url-dec", label: "URL → décoder" },
    { id: "html-esc", label: "Échappement HTML" },
    { id: "sha256", label: "SHA-256 (client)" },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Méthode d'encodage">
        {methodes.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={methode === id}
            onClick={() => setMethode(id)}
            className={`px-3 py-2 rounded-md text-xs font-semibold border transition-colors ${
              methode === id ? "bg-primary text-white border-primary" : "border-border text-muted-foreground hover:text-foreground"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <textarea
        value={entree}
        onChange={(e) => setEntree(e.target.value)}
        rows={5}
        placeholder="Texte ou valeur à convertir…"
        className="w-full bg-[#0b1220] text-[#E5E7EB] font-mono text-[13px] border border-[#374151] rounded-md p-4 focus:outline-none focus:border-[#1769FF] resize-y"
      />

      <button
        type="button"
        onClick={appliquer}
        disabled={!entree.trim() || charge}
        className="inline-flex items-center gap-2 bg-primary hover:bg-primary-hover disabled:opacity-50 text-white font-semibold px-4 py-2.5 rounded-md text-sm transition-colors"
      >
        <IconArrowsExchange size={16} stroke={1.8} />
        Convertir
      </button>

      {resultat && (
        <div className="rounded-lg border border-border overflow-hidden">
          <p className="text-xs font-bold uppercase tracking-wide bg-surface px-4 py-2 border-b border-border">
            Résultat {methode === "sha256" && "(calculé localement dans votre navigateur)"}
          </p>
          <pre className="p-4 text-[13px] font-mono whitespace-pre-wrap break-all bg-[#0b1220] text-[#6EE7B7] max-h-48 overflow-y-auto">
            {resultat}
          </pre>
        </div>
      )}
    </div>
  );
}

/* ---------------- Page ---------------- */

export default function BoiteOutils() {
  const [onglet, setOnglet] = useState<"jwt" | "encodage">("jwt");

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2 rounded-lg border border-border bg-surface p-1.5 w-fit" role="tablist" aria-label="Outils">
        <button
          type="button"
          role="tab"
          aria-selected={onglet === "jwt"}
          onClick={() => setOnglet("jwt")}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-md text-sm font-semibold transition-colors ${
            onglet === "jwt" ? "bg-primary text-white" : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <IconLockAccess size={17} stroke={1.8} />
          Décodeur / Inspecteur JWT
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={onglet === "encodage"}
          onClick={() => setOnglet("encodage")}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-md text-sm font-semibold transition-colors ${
            onglet === "encodage" ? "bg-primary text-white" : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <IconArrowsExchange size={17} stroke={1.8} />
          Encodeur universel
        </button>
      </div>

      <div className="rounded-lg border border-border bg-surface p-6">
        {onglet === "jwt" ? <OngletJwt /> : <OngletEncodage />}
      </div>

      <p className="text-xs text-muted-foreground leading-relaxed max-w-2xl">
        Sécurité : tous les calculs (Base64, URL, HTML, SHA-256, décodage JWT) sont exécutés dans
        votre navigateur — rien n&apos;est envoyé au serveur. Ne collez jamais de tokens de
        production réels, même dans un outil local.
      </p>
    </div>
  );
}
