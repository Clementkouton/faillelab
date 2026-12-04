import Link from "next/link";
import { LogoLien } from "@/components/logo";
import ThemeToggle from "@/components/theme-toggle";
import { obtenirSession } from "@/lib/auth";
import {
  IconShieldLock,
  IconBook,
  IconFlask,
  IconTools,
  IconInfoCircle,
  IconLayoutDashboard,
  IconArrowRight,
  IconCertificate,
  IconUser,
  IconScale,
} from "@tabler/icons-react";

// Navigation principale : chaque lien pointe vers une page publique réelle
// (aucune ancre morte, aucun lien décoratif).
const LIENS = [
  { href: "/catalogue", label: "Catalogue des failles", icone: IconBook },
  { href: "/simulateur", label: "Simulateur", icone: IconFlask },
  { href: "/outils", label: "Outils SecOps", icone: IconTools },
  { href: "/ethique-securite", label: "À propos & Éthique", icone: IconInfoCircle },
];

export default async function LayoutMarketing({ children }: { children: React.ReactNode }) {
  const session = await obtenirSession();

  return (
    <div className="min-h-screen flex flex-col">
      <header className="fixed top-0 inset-x-0 z-50 bg-background/90 backdrop-blur border-b border-border">
        <nav className="max-w-7xl mx-auto flex items-center justify-between gap-4 px-4 sm:px-6 h-16" aria-label="Navigation principale">
          <LogoLien surSombre={false} />
          <ul className="hidden md:flex items-center gap-1">
            {LIENS.map(({ href, label }) => (
              <li key={href}>
                <Link
                  href={href}
                  className="px-3 py-2 rounded-md text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-surface transition-colors"
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="flex items-center gap-2">
            {/* Bouton Soleil / Lune — bascule du thème clair / sombre. */}
            <ThemeToggle />
            {session ? (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 bg-primary hover:bg-primary-hover text-primary-foreground text-sm font-semibold px-4 py-2.5 rounded-md transition-colors"
              >
                <IconLayoutDashboard size={18} stroke={1.8} />
                Tableau de bord
              </Link>
            ) : (
              <>
                <Link
                  href="/connexion"
                  className="inline-flex items-center text-sm font-semibold px-3 py-2.5 rounded-md border border-border text-foreground hover:bg-surface transition-colors"
                >
                  Connexion
                </Link>
                <Link
                  href="/inscription"
                  className="inline-flex items-center gap-1.5 bg-primary hover:bg-primary-hover text-primary-foreground text-sm font-semibold px-4 py-2.5 rounded-md transition-colors"
                >
                  Commencer gratuitement
                  <IconArrowRight size={16} stroke={2} />
                </Link>
              </>
            )}
          </div>
        </nav>
      </header>

      <main className="flex-1 pt-16">{children}</main>

      <footer className="mt-auto bg-[#111827] text-[#9CA3AF] border-t border-[#374151]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid gap-10 md:grid-cols-4">
          <div className="space-y-3">
            <span className="inline-block rounded-md p-1.5 bg-[#1F2937]">
              <LogoLien surSombre href="/" />
            </span>
            <p className="text-sm leading-relaxed">
              Comprenez les failles. Blindez votre code. La plateforme francophone d&apos;apprentissage
              interactif de la cybersécurité web et du codage sécurisé.
            </p>
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D1D5DB] border border-[#374151] rounded-md px-2.5 py-1.5">
              <IconShieldLock size={14} stroke={1.8} className="text-[#1769FF]" />
              OWASP Top 10 • Node.js • PHP • Python • Java
            </p>
          </div>
          <div>
            <h3 className="text-white font-semibold mb-3 flex items-center gap-2 text-sm">
              <IconBook size={16} className="text-[#1769FF]" stroke={1.8} />
              Plateforme
            </h3>
            <ul className="space-y-2 text-sm">
              {LIENS.map(({ href, label }) => (
                <li key={href}>
                  <Link href={href} className="hover:text-white transition-colors">
                    {label}
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/ethique-securite#bug-bounty" className="hover:text-white transition-colors">
                  Bug Bounty interne
                </Link>
              </li>
              <li>
                <Link href="/ethique-securite#hall-of-fame" className="hover:text-white transition-colors">
                  Hall of Fame
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h3 className="text-white font-semibold mb-3 flex items-center gap-2 text-sm">
              <IconUser size={16} className="text-[#1769FF]" stroke={1.8} />
              Compte & vérification
            </h3>
            <ul className="space-y-2 text-sm">
              <li><Link href="/inscription" className="hover:text-white transition-colors">Créer un compte</Link></li>
              <li><Link href="/connexion" className="hover:text-white transition-colors">Connexion</Link></li>
              <li><Link href="/mot-de-passe-oublie" className="hover:text-white transition-colors">Mot de passe oublié</Link></li>
              <li>
                <Link href="/certificat/verifier" className="hover:text-white transition-colors inline-flex items-center gap-1.5">
                  <IconCertificate size={14} stroke={1.8} className="text-[#1769FF]" />
                  Vérifier un certificat
                </Link>
              </li>
              <li><Link href="/certificat/FL-DEMO-2026" className="hover:text-white transition-colors">Certificat de démonstration</Link></li>
              <li><Link href="/u/demo" className="hover:text-white transition-colors">Portfolio public de démonstration</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="text-white font-semibold mb-3 flex items-center gap-2 text-sm">
              <IconScale size={16} className="text-[#1769FF]" stroke={1.8} />
              Éthique & sécurité
            </h3>
            <p className="text-sm leading-relaxed mb-3">
              FailleLab est un environnement pédagogique 100 % simulé. Aucune technique n&apos;est
              destinée à des systèmes réels. Testez uniquement ce que vous possédez ou avez
              l&apos;autorisation de tester.
            </p>
            <Link
              href="/ethique-securite"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#D1D5DB] hover:text-white transition-colors"
            >
              <IconShieldLock size={14} stroke={1.8} className="text-[#1769FF]" />
              Lire notre charte d&apos;éthique
            </Link>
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
