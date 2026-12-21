"use client";

// ============================================================
// Page Tarifs — composant interactif. La grille de cartes et le
// tableau comparatif sont désormais portés par PricingCards21st
// (bascule Mensuel / Annuel -25 % animée layoutId, modale de
// paiement Saspay sur la carte PRO). Charte stricte : #1769FF /
// #1254CC / #111827 / #1F2937 / #FFFFFF / #F9FAFB — zéro dégradé,
// icônes @tabler/icons-react uniquement, compatible clair/sombre.
// ============================================================

import {
  IconBrandMastercard,
  IconBrandVisa,
  IconCash,
  IconCoin,
  IconCreditCard,
  IconDeviceMobile,
  IconPhone,
  IconShieldCheck,
  IconWallet,
} from "@tabler/icons-react";
import PricingCards21st from "@/components/ui/21st/pricing-cards-21st";

const MOYENS_PAIEMENT = [
  { libelle: "MTN MoMo", Icone: IconDeviceMobile },
  { libelle: "Moov Money", Icone: IconPhone },
  { libelle: "Celtiis Cash", Icone: IconCash },
  { libelle: "Orange Money", Icone: IconCoin },
  { libelle: "Wave", Icone: IconWallet },
  { libelle: "Visa / Mastercard", Icone: IconCreditCard },
];

export default function TarifsClient({ connecte }: { connecte: boolean }) {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
      {/* En-tête */}
      <div className="text-center max-w-2xl mx-auto">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1769FF]/40 bg-[#1769FF]/10 px-3 py-1 text-xs font-semibold text-[#1769FF]">
          <IconCreditCard size={14} stroke={1.8} />
          Tarifs
        </span>
        <h1 className="mt-4 text-3xl sm:text-4xl font-bold tracking-tight leading-tight">
          Un prix. Tous les labs.
          <br />
          <span className="text-[#1769FF]">Zéro abonnement caché.</span>
        </h1>
        <p className="mt-4 text-base leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">
          Apprenez gratuitement les 6 failles fondamentales, ou débloquez l&apos;intégralité de la plateforme
          avec un paiement unique via Saspay — Mobile Money, Wave ou carte bancaire.
        </p>
      </div>

      {/* Cartes de tarification 21st.dev (bascule animée + comparatif) */}
      <div className="mt-10">
        <PricingCards21st connecte={connecte} />
      </div>

      {/* Moyens de paiement acceptés via Saspay */}
      <div className="mt-12 rounded-xl border border-[#E5E7EB] dark:border-[#374151] bg-white dark:bg-[#1F2937] p-5 shadow-[0_1px_3px_rgba(15,23,42,0.05)]">
        <p className="flex items-center gap-2 text-sm font-semibold">
          <IconShieldCheck size={18} stroke={1.8} className="text-[#1769FF]" />
          Paiements sécurisés via Saspay
        </p>
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {MOYENS_PAIEMENT.map(({ libelle, Icone }) => (
            <span
              key={libelle}
              className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[#E5E7EB] dark:border-[#374151] bg-[#F9FAFB] dark:bg-[#111827] px-3 py-2.5 text-xs font-semibold text-[#374151] dark:text-[#D1D5DB] whitespace-nowrap"
            >
              <Icone size={15} stroke={1.8} className="text-[#1769FF] shrink-0" />
              {libelle}
            </span>
          ))}
        </div>
        <div className="mt-4 flex items-center justify-center gap-4 text-[#6B7280] dark:text-[#9CA3AF]" aria-hidden="true">
          <IconBrandVisa size={26} stroke={1.5} />
          <IconBrandMastercard size={26} stroke={1.5} />
        </div>
        <p className="mt-3 text-center text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
          La confirmation du paiement arrive instantanément par webhook signé (HMAC-SHA256) et un reçu est envoyé par e-mail.
        </p>
      </div>
    </div>
  );
}
