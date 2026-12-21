// Page publique des tarifs FailleLab (charte #1769FF, sans dégradé).

import type { Metadata } from "next";
import TarifsClient from "@/components/billing/tarifs-client";
import { obtenirSession } from "@/lib/auth";

const BASE_URL = (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/+$/, "");

export const metadata: Metadata = {
  title: { absolute: "Tarifs FailleLab PRO — Mobile Money & carte via Saspay" },
  description:
    "Découverte gratuite, PRO à 6 500 FCFA/mois ou 58 000 FCFA/an (-25 %) via Saspay : Mobile Money, Wave et cartes bancaires. Offre Équipe & École sur devis.",
  alternates: { canonical: "/tarifs" },
  openGraph: {
    title: "Tarifs FailleLab PRO — Mobile Money & carte via Saspay",
    description:
      "6 500 FCFA/mois ou 58 000 FCFA/an (-25 %) : labs illimités, tuteur IA illimité, certificats vérifiables.",
    url: `${BASE_URL}/tarifs`,
    siteName: "FailleLab",
    type: "website",
    locale: "fr_FR",
  },
  twitter: {
    card: "summary_large_image",
    title: "Tarifs FailleLab PRO — Mobile Money & carte via Saspay",
    description:
      "6 500 FCFA/mois ou 58 000 FCFA/an (-25 %) : labs illimités, tuteur IA illimité, certificats vérifiables.",
  },
};

// Balisage Schema.org « SoftwareApplication » avec les offres en XOF
// (skill seo-optimizer, §3).
const JSON_LD_TARIFS = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "FailleLab PRO",
  applicationCategory: "EducationalApplication",
  operatingSystem: "Web",
  inLanguage: "fr",
  url: `${BASE_URL}/tarifs`,
  offers: [
    {
      "@type": "Offer",
      name: "Découverte",
      price: "0",
      priceCurrency: "XOF",
      url: `${BASE_URL}/tarifs`,
    },
    {
      "@type": "Offer",
      name: "FailleLab PRO — Mensuel",
      price: "6500",
      priceCurrency: "XOF",
      url: `${BASE_URL}/tarifs`,
    },
    {
      "@type": "Offer",
      name: "FailleLab PRO — Annuel",
      price: "58000",
      priceCurrency: "XOF",
      url: `${BASE_URL}/tarifs`,
    },
  ],
};

export default async function PageTarifs() {
  const session = await obtenirSession();
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD_TARIFS) }}
      />
      <TarifsClient connecte={Boolean(session)} />
    </>
  );
}
