"use client";

// Générateur SHA-256 — hachage calculé localement via l'API Web Crypto
// (crypto.subtle). Rien n'est transmis : comparez vos empreintes en privé.

import { useState } from "react";
import { IconHash, IconShieldLock } from "@tabler/icons-react";

function enHexa(memoire: ArrayBuffer): string {
  const octets = new Uint8Array(memoire);
  return Array.from(octets)
    .map((octet) => octet.toString(16).padStart(2, "0"))
    .join("");
}

export default function GenerateurSha256() {
  const [texte, setTexte] = useState("");
  const [empreinte, setEmpreinte] = useState<string | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);

  const hacher = async () => {
    setErreur(null);
    try {
      const donnees = new TextEncoder().encode(texte);
      const memoire = await crypto.subtle.digest("SHA-256", donnees);
      setEmpreinte(enHexa(memoire));
    } catch {
      setErreur(
        "crypto.subtle indisponible : cette page doit être servie en HTTPS ou en localhost.",
      );
    }
  };

  return (
    <div className="rounded-xl border border-border bg-surface p-5 sm:p-6 space-y-4 h-full">
      <h2 className="flex items-center gap-2 font-bold">
        <IconHash size={20} stroke={1.8} className="text-primary" />
        Générateur SHA-256
      </h2>
      <p className="text-sm text-muted-foreground leading-relaxed">
        Hachez un mot de passe, un jeton ou un contenu quelconque. Le calcul utilise l&apos;API Web
        Crypto dans votre navigateur — rien n&apos;est envoyé sur le réseau.
      </p>

      <label htmlFor="gen-sha-entree" className="sr-only">
        Texte à hacher
      </label>
      <textarea
        id="gen-sha-entree"
        rows={3}
        value={texte}
        onChange={(e) => setTexte(e.target.value)}
        placeholder="Texte à hacher (mot de passe test, chaîne quelconque…)"
        className="w-full bg-background border border-input rounded-md px-3 py-2.5 text-sm placeholder:text-muted-foreground focus:outline-none focus:border-primary resize-y"
      />

      <button
        type="button"
        onClick={hacher}
        disabled={texte.length === 0}
        className="inline-flex items-center gap-2 bg-primary hover:bg-primary-hover disabled:opacity-50 disabled:hover:bg-primary text-primary-foreground text-sm font-semibold px-4 py-2.5 rounded-md transition-colors"
      >
        <IconShieldLock size={16} stroke={1.8} />
        Calculer l&apos;empreinte
      </button>

      {erreur && (
        <p className="text-sm text-danger bg-danger/10 border border-danger/40 rounded-md p-2.5">
          {erreur}
        </p>
      )}

      {empreinte && (
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Empreinte SHA-256 ({empreinte.length} caractères hexadécimaux)
          </p>
          <p className="text-xs font-mono bg-background border border-border rounded-md p-3 break-all text-success select-all">
            {empreinte}
          </p>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Rappel pédagogique : pour stocker des mots de passe, préférez bcrypt ou Argon2 —
            SHA-256 seul est trop rapide face à la force brute (voir le lab « hachage faible »).
          </p>
        </div>
      )}
    </div>
  );
}
