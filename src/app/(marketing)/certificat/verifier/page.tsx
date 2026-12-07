"use client";

// Page publique de vérification : un recruteur saisit le code du certificat
// et est redirigé vers la page d'authenticité correspondante.

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import LogoMarque from "@/components/logo";
import { IconShieldCheck, IconArrowRight } from "@tabler/icons-react";

export default function VerifierCertificat() {
  const router = useRouter();
  const [code, setCode] = useState("");

  const verifier = (e: React.FormEvent) => {
    e.preventDefault();
    const codePropre = code.trim().toUpperCase();
    if (codePropre) router.push(`/certificat/${encodeURIComponent(codePropre)}`);
  };

  return (
    <div className="bg-surface border-b border-border min-h-[60vh] flex items-center justify-center px-4 sm:px-6 py-16">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link href="/" className="inline-block hover:opacity-80">
            <LogoMarque surSombre={false} taille={36} />
          </Link>
          <p className="mt-3 text-sm text-muted-foreground">Vérification d&apos;authenticité d&apos;un certificat</p>
        </div>

        <form onSubmit={verifier} className="bg-background border border-border rounded-xl p-7 shadow-sm">
          <h1 className="flex items-center gap-2 text-lg font-extrabold">
            <IconShieldCheck size={20} stroke={1.8} className="text-success" />
            Saisir le code du certificat
          </h1>
          <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
            Le code figure sur le certificat (format FLL-XXXXXXXX-AAAA). La page suivante confirme
            l&apos;identité du titulaire et la date de délivrance.
          </p>
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="FL-DEMO-2026"
            aria-label="Code du certificat"
            className="mt-4 w-full bg-background border border-input rounded-md px-3 py-2.5 text-sm font-mono uppercase placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
            autoComplete="off"
          />
          <button
            type="submit"
            className="mt-4 w-full inline-flex items-center justify-center gap-2 bg-primary hover:bg-primary-hover text-primary-foreground font-semibold px-4 py-3 rounded-md transition-colors"
          >
            Vérifier le certificat
            <IconArrowRight size={16} stroke={2} />
          </button>
          <p className="mt-4 text-xs text-muted-foreground text-center">
            Code de démonstration permanent :{" "}
            <code className="font-mono font-semibold text-foreground">FL-DEMO-2026</code>
          </p>
        </form>
      </div>
    </div>
  );
}
