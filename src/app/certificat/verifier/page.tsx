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
    <div className="min-h-screen bg-[#F9FAFB] flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link href="/" className="inline-block hover:opacity-80">
            <LogoMarque surSombre={false} taille={36} />
          </Link>
          <p className="mt-3 text-sm text-muted-foreground">Vérification d&apos;authenticité d&apos;un certificat</p>
        </div>

        <form onSubmit={verifier} className="bg-white border border-[#E5E7EB] rounded-xl p-7 shadow-sm">
          <h1 className="flex items-center gap-2 text-lg font-extrabold text-[#111827]">
            <IconShieldCheck size={20} stroke={1.8} className="text-[#10B981]" />
            Saisir le code du certificat
          </h1>
          <p className="mt-2 text-sm text-[#6B7280] leading-relaxed">
            Le code figure sur le certificat (format FLL-XXXXXXXX-AAAA). La page suivante confirme
            l&apos;identité du titulaire et la date de délivrance.
          </p>
          <label htmlFor="code-certificat" className="block text-sm font-medium text-[#111827] mt-6 mb-1.5">
            Code de vérification
          </label>
          <input
            id="code-certificat"
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="FLL-1A2B3C4D-2026"
            className="w-full border border-[#E5E7EB] rounded-md px-4 py-3 font-mono text-sm uppercase tracking-wide text-[#111827] focus:outline-none focus:border-[#1769FF]"
            required
          />
          <button
            type="submit"
            className="mt-4 w-full inline-flex items-center justify-center gap-2 bg-[#1769FF] hover:bg-[#1254CC] text-white font-semibold py-3 rounded-md text-sm transition-colors"
          >
            Vérifier le certificat
            <IconArrowRight size={16} stroke={2} />
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-[#6B7280]">
          FailleLab — Comprenez les failles. Blindez votre code.
        </p>
      </div>
    </div>
  );
}
