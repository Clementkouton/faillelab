import Link from "next/link";
import { LogoLien } from "@/components/logo";
import ThemeToggle from "@/components/theme-toggle";
import { obtenirSession } from "@/lib/auth";
import {
  IconShieldLock,
  IconBook,
  IconFlask,
  IconTools,
  IconHelpCircle,
  IconLayoutDashboard,
  IconArrowRight,
} from "@tabler/icons-react";

const LIENS = [
  { href: "/#catalogue", label: "Catalogue des failles", icone: IconBook },
  { href: "/#simulateur", label: "Simulateur", icone: IconFlask },
  { href: "/#outils", label: "Outils SecOps", icone: IconTools },
  { href: "/#faq", label: "FAQ", icone: IconHelpCircle },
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
            {/* Bouton Soleil / Lune — toujours accessible dans la navigation. */}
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
            </ul>
          </div>
          <div>
            <h3 className="text-white font-semibold mb-3 flex items-center gap-2 text-sm">
              <IconShieldLock size={16} className="text-[#1769FF]" stroke={1.8} />
              Compte
            </h3>
            <ul className="space-y-2 text-sm">
              <li><Link href="/inscription" className="hover:text-white transition-colors">Créer un compte</Link></li>
              <li><Link href="/connexion" className="hover:text-white transition-colors">Connexion</Link></li>
              <li><Link href="/mot-de-passe-oublie" className="hover:text-white transition-colors">Mot de passe oublié</Link></li>
              <li><Link href="/certificat/verifier" className="hover:text-white transition-colors">Vérifier un certificat</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="text-white font-semibold mb-3 flex items-center gap-2 text-sm">
              <IconTools size={16} className="text-[#1769FF]" stroke={1.8} />
              Éthique &amp; sécurité
            </h3>
            <p className="text-sm leading-relaxed">
              FailleLab est un environnement pédagogique 100 % simulé. Aucune technique n&apos;est
              destinée à des systèmes réels. Testez uniquement ce que vous possédez ou avez
              l&apos;autorisation de tester.
            </p>
          </div>
        </div>
        <div className="border-t border-[#374151]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs">
            <p>© {new Date().getFullYear()} FailleLab — Tous droits réservés.</p>
            <p className="flex items-center gap-1.5">
              Construit avec Next.js, Prisma &amp; Groq
              <span className="w-1.5 h-1.5 rounded-full bg-[#1769FF] inline-block" aria-hidden="true" />
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
