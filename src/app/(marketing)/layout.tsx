import Link from "next/link";
import { LogoLien } from "@/components/logo";
import NavbarMarketing from "@/components/site/navbar-marketing";
import { obtenirSession } from "@/lib/auth";
import { IconBook, IconShieldCheck, IconUser } from "@tabler/icons-react";

// ============================================================
// Layout marketing unifié : Navbar fixe + Footer complet.
// Tous les liens pointent vers des routes réelles (aucun lien
// mort) : /catalogue, /simulateur, /outils, /ethique-securite,
// /certificat/verifier, /u/demo, /connexion, /inscription…
// ============================================================

const LIENS_PLATEFORME = [
  { href: "/catalogue", label: "Catalogue des failles" },
  { href: "/simulateur", label: "Simulateur libre" },
  { href: "/outils", label: "Outils SecOps & IA" },
  { href: "/#mini-lab", label: "Mini-lab SQLi (accueil)" },
  { href: "/#faq", label: "FAQ" },
];

const LIENS_COMPTE = [
  { href: "/connexion", label: "Connexion" },
  { href: "/inscription", label: "Créer un compte" },
  { href: "/mot-de-passe-oublie", label: "Mot de passe oublié" },
  { href: "/dashboard", label: "Tableau de bord" },
];

const LIENS_CONFIANCE = [
  { href: "/certificat/verifier", label: "Vérifier un certificat" },
  { href: "/ethique-securite", label: "Éthique & sécurité" },
  { href: "/ethique-securite#hall-of-fame", label: "Bug Bounty & Hall of Fame" },
  { href: "/u/demo", label: "Profil de démonstration" },
  { href: "/certificat/FL-DEMO-2026", label: "Certificat de démonstration" },
];

export default async function LayoutMarketing({ children }: { children: React.ReactNode }) {
  const session = await obtenirSession();

  return (
    <div className="min-h-screen flex flex-col">
      <NavbarMarketing connecte={Boolean(session)} />

      <main className="flex-1 pt-16">{children}</main>

      <footer className="pas-a-imprimer mt-auto bg-[#111827] text-[#9CA3AF] border-t border-[#374151]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid gap-10 md:grid-cols-4">
          <div className="space-y-3">
            <span className="inline-block rounded-md p-1.5 bg-[#1F2937]">
              <LogoLien surSombre href="/" />
            </span>
            <p className="text-sm leading-relaxed">
              Comprenez les failles. Blindez votre code. La plateforme francophone d'apprentissage
              interactif de la cybersécurité web et du codage sécurisé.
            </p>
          </div>
          <div>
            <h3 className="text-white font-semibold mb-3 flex items-center gap-2 text-sm">
              <IconBook size={16} className="text-[#1769FF]" stroke={1.8} />
              Plateforme
            </h3>
            <ul className="space-y-2 text-sm">
              {LIENS_PLATEFORME.map(({ href, label }) => (
                <li key={href}>
                  <Link href={href} className="hover:text-white transition-colors">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-white font-semibold mb-3 flex items-center gap-2 text-sm">
              <IconUser size={16} className="text-[#1769FF]" stroke={1.8} />
              Compte
            </h3>
            <ul className="space-y-2 text-sm">
              {LIENS_COMPTE.map(({ href, label }) => (
                <li key={href}>
                  <Link href={href} className="hover:text-white transition-colors">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-white font-semibold mb-3 flex items-center gap-2 text-sm">
              <IconShieldCheck size={16} className="text-[#1769FF]" stroke={1.8} />
              Confiance & légal
            </h3>
            <ul className="space-y-2 text-sm">
              {LIENS_CONFIANCE.map(({ href, label }) => (
                <li key={href}>
                  <Link href={href} className="hover:text-white transition-colors">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="border-t border-[#374151]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs">
            <p>© {new Date().getFullYear()} FailleLab — Tous droits réservés.</p>
            <p className="flex items-center gap-1.5">
              Construit avec Next.js, Prisma & Groq
              <span className="w-1.5 h-1.5 rounded-full bg-[#1769FF] inline-block" aria-hidden="true" />
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
