"use client";

// Formulaire de re-vérification : un recruteur saisit un code de certificat
// et est redirigé vers la page d'authenticité correspondante.

import { useState } from "react";
import { useRouter } from "next/navigation";
import { IconShieldCheck, IconArrowRight } from "@tabler/icons-react";

export default function FormulaireCodeCertificat({ codeInitial = "" }: { codeInitial?: string }) {
  const router = useRouter();
  const [code, setCode] = useState(codeInitial);

  const verifier = (e: React.FormEvent) => {
    e.preventDefault();
    const codePropre = code.trim().toUpperCase();
    if (codePropre) router.push(`/certificat/${encodeURIComponent(codePropre)}`);
  };

  return (
    <form onSubmit={verifier} className="w-full max-w-md space-y-3">
      <label htmlFor="code-certificat" className="block text-sm font-semibold">
        Code du certificat
      </label>
      <div className="flex gap-2">
        <input
          id="code-certificat"
          type="text"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="FL-DEMO-2026"
          className="flex-1 bg-background border border-input rounded-md px-3 py-2.5 text-sm font-mono uppercase placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
          autoComplete="off"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 bg-primary hover:bg-primary-hover text-primary-foreground text-sm font-semibold px-4 py-2.5 rounded-md transition-colors"
        >
          <IconShieldCheck size={16} stroke={1.8} />
          Vérifier
        </button>
      </div>
      <p className="text-xs text-muted-foreground flex items-center gap-1.5">
        Pas de code sous la main ?
        <button
          type="button"
          onClick={() => setCode("FL-DEMO-2026")}
          className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
        >
          utiliser le code de démonstration
          <IconArrowRight size={12} stroke={2} />
        </button>
      </p>
    </form>
  );
}
