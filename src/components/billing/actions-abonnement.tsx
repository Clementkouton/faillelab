"use client";

// Actions d'abonnement (côté client) : boutons mensuel / annuel qui
// ouvrent la modale de paiement Saspay intégrée.

import { useState } from "react";
import SaspayCheckoutModal from "@/components/billing/saspay-checkout-modal";
import type { PlanType } from "@/lib/subscription";

export default function ActionsAbonnement({
  libelleAnnuel,
  libelleMensuel,
}: {
  libelleAnnuel: string;
  libelleMensuel: string;
}) {
  const [planType, setPlanType] = useState<PlanType | null>(null);

  return (
    <div className="flex flex-col sm:flex-row gap-3">
      <button
        type="button"
        onClick={() => setPlanType("PRO_YEARLY")}
        className="inline-flex items-center justify-center rounded-lg bg-[#1769FF] hover:bg-[#1254CC] text-white text-sm font-semibold px-4 py-2.5 transition-colors duration-150"
      >
        {libelleAnnuel}
      </button>
      <button
        type="button"
        onClick={() => setPlanType("PRO_MONTHLY")}
        className="inline-flex items-center justify-center rounded-lg border border-[#1769FF] text-[#1769FF] hover:bg-[#1769FF] hover:text-white text-sm font-semibold px-4 py-2.5 transition-colors duration-150"
      >
        {libelleMensuel}
      </button>

      {planType && (
        <SaspayCheckoutModal ouvert surFermer={() => setPlanType(null)} planType={planType} />
      )}
    </div>
  );
}