import LogoMarque from "@/components/logo";
import ThemeToggle from "@/components/theme-toggle";
import TerminalAnimation from "@/components/auth/terminal-animation";
import { IconTrophy } from "@tabler/icons-react";

export default function LayoutAuth({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      {/* Panneau sombre gauche */}
      <aside className="hidden lg:flex flex-col justify-between bg-[#111827] p-10 relative border-r border-[#374151]">
        <div>
          <LogoMarque surSombre taille={38} />
          <p className="mt-3 text-[#9CA3AF] text-sm">
            Comprenez les failles. Blindez votre code.
          </p>
        </div>

        <div className="space-y-6">
          <TerminalAnimation />

          <figure className="border border-[#374151] rounded-lg p-5 bg-[#1F2937]">
            <blockquote className="text-[#E5E7EB] text-sm leading-relaxed">
              « En trois semaines de labs FailleLab, mes revues de code ont changé de dimension.
              Je détecte les IDOR et les CSRF avant même que le linter ne râle. »
            </blockquote>
            <figcaption className="mt-4 flex items-center gap-3">
              <span className="w-9 h-9 rounded-full bg-[#1769FF] text-white flex items-center justify-center font-bold text-sm" aria-hidden="true">
                AC
              </span>
              <div>
                <p className="text-white text-sm font-semibold">Amélie Correia</p>
                <p className="text-[#9CA3AF] text-xs flex items-center gap-1.5">
                  <IconTrophy size={13} className="text-[#F59E0B]" stroke={1.8} />
                  Développeuse Full-Stack — Architecte SecOps (1 240 XP)
                </p>
              </div>
            </figcaption>
          </figure>
        </div>

        <ul className="grid grid-cols-3 gap-3 text-center" aria-label="Statistiques de la plateforme">
          <li className="border border-[#374151] rounded-lg py-3 bg-[#1F2937]">
            <p className="text-[#1769FF] font-extrabold text-lg">6</p>
            <p className="text-[#9CA3AF] text-xs">Labs OWASP</p>
          </li>
          <li className="border border-[#374151] rounded-lg py-3 bg-[#1F2937]">
            <p className="text-[#1769FF] font-extrabold text-lg">4</p>
            <p className="text-[#9CA3AF] text-xs">Langages</p>
          </li>
          <li className="border border-[#374151] rounded-lg py-3 bg-[#1F2937]">
            <p className="text-[#1769FF] font-extrabold text-lg">24/7</p>
            <p className="text-[#9CA3AF] text-xs">Tuteur IA Groq</p>
          </li>
        </ul>
      </aside>

      {/* Formulaire à droite */}
      <main className="relative flex items-center justify-center p-6 sm:p-10 bg-background">
        {/* Bouton Soleil / Lune — en haut à droite des pages d'authentification. */}
        <div className="absolute top-4 right-4 sm:top-6 sm:right-6">
          <ThemeToggle />
        </div>
        <div className="w-full max-w-md">{children}</div>
      </main>
    </div>
  );
}
