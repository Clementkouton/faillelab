"use client";

// ============================================================
// MotionFooter21st — inspiré de « Motion Footer » (@easemize),
// catalogue communautaire 21st.dev.
//
// Pied de page 4 colonnes avec apparition fluide au défilement
// (Framer Motion whileInView, viewport={{ once: true }}), statut
// opérationnel de la plateforme (« ● Tous les systèmes
// opérationnels »), liens vers toutes les pages réelles et badge
// éthique. Aplat #111827 permanent (identité de marque), bordures
// fines #374151, aucune dégradé.
// ============================================================

import Link from "next/link";
import { motion } from "framer-motion";
import {
  IconBook,
  IconShieldCheck,
  IconShieldLock,
  IconUser,
  IconWorldCheck,
} from "@tabler/icons-react";
import { LogoLien } from "@/components/logo";

const LIENS_PLATEFORME = [
  { href: "/catalogue", label: "Catalogue des failles" },
  { href: "/simulateur", label: "Simulateur libre" },
  { href: "/outils", label: "Outils SecOps & IA" },
  { href: "/tarifs", label: "Tarifs & abonnement PRO" },
  { href: "/ethique-securite", label: "Éthique & sécurité" },
];

const LIENS_COMPTE = [
  { href: "/connexion", label: "Connexion" },
  { href: "/inscription", label: "Créer un compte" },
  { href: "/mot-de-passe-oublie", label: "Mot de passe oublié" },
  { href: "/dashboard", label: "Tableau de bord" },
];

const LIENS_CONFIANCE = [
  { href: "/certificat/verifier", label: "Vérifier un certificat" },
  { href: "/ethique-securite#hall-of-fame", label: "Bug Bounty & Hall of Fame" },
  { href: "/u/demo", label: "Profil de démonstration" },
  { href: "/certificat/FL-DEMO-2026", label: "Certificat de démonstration" },
];

const COLONNES = [
  { titre: "Plateforme", icone: IconBook, liens: LIENS_PLATEFORME },
  { titre: "Compte", icone: IconUser, liens: LIENS_COMPTE },
  { titre: "Confiance & légal", icone: IconShieldCheck, liens: LIENS_CONFIANCE },
];

// Apparition en cascade : décalage progressif par colonne.
const VARIANTE_COLONNE = {
  cache: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0 },
};

export default function MotionFooter21st() {
  return (
    <motion.footer
      initial="cache"
      whileInView="visible"
      viewport={{ once: true, amount: 0.15 }}
      transition={{ staggerChildren: 0.08 }}
      className="pas-a-imprimer mt-auto bg-[#111827] text-[#9CA3AF] border-t border-[#374151]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid gap-10 md:grid-cols-4">
        {/* Colonne marque + statut opérationnel */}
        <motion.div
          variants={VARIANTE_COLONNE}
          transition={{ duration: 0.45, ease: "easeOut" }}
          className="space-y-4"
        >
          <span className="inline-block rounded-md p-1.5 bg-[#1F2937]">
            <LogoLien surSombre href="/" />
          </span>
          <p className="text-sm leading-relaxed">
            Comprenez les failles. Blindez votre code. La plateforme francophone
            d&apos;apprentissage interactif de la cybersécurité web et du codage sécurisé.
          </p>
          <p
            className="inline-flex items-center gap-2 rounded-md border border-[#374151] bg-[#1F2937] px-3 py-2 text-xs font-semibold text-[#E5E7EB]"
            aria-label="Statut : tous les systèmes opérationnels"
          >
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full rounded-full bg-[#10B981] opacity-60 animate-ping" aria-hidden="true" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#10B981]" aria-hidden="true" />
            </span>
            Tous les systèmes opérationnels
          </p>
        </motion.div>

        {/* Colonnes de liens */}
        {COLONNES.map(({ titre, icone: Icone, liens }) => (
          <motion.nav
            key={titre}
            variants={VARIANTE_COLONNE}
            transition={{ duration: 0.45, ease: "easeOut" }}
            aria-label={`Pied de page — ${titre}`}
          >
            <h3 className="text-white font-semibold mb-3 flex items-center gap-2 text-sm">
              <Icone size={16} className="text-[#1769FF]" stroke={1.8} />
              {titre}
            </h3>
            <ul className="space-y-2 text-sm">
              {liens.map(({ href, label }) => (
                <li key={href}>
                  <Link href={href} className="hover:text-white transition-colors">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </motion.nav>
        ))}
      </div>

      {/* Barre inférieure : copyright + badge éthique */}
      <div className="border-t border-[#374151]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-col lg:flex-row items-center justify-between gap-3 text-xs">
          <p>© {new Date().getFullYear()} FailleLab — Tous droits réservés.</p>
          <p className="inline-flex items-center gap-2 rounded-full border border-[#374151] bg-[#1F2937] px-3 py-1.5 font-semibold text-[#D1D5DB]">
            <IconShieldLock size={14} stroke={1.8} className="text-[#10B981]" />
            Usage strictement éducatif : n&apos;attaquez que les cibles FailleLab
          </p>
          <p className="flex items-center gap-1.5">
            Construit avec Next.js, Prisma &amp; Groq
            <IconWorldCheck size={14} stroke={1.8} className="text-[#1769FF]" />
          </p>
        </div>
      </div>
    </motion.footer>
  );
}
