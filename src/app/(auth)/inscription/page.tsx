import type { Metadata } from "next";
import FormulaireInscription from "@/components/auth/formulaire-inscription";
import { lireConfigSysteme } from "@/lib/system-config";
import { IconLock } from "@tabler/icons-react";

export const metadata: Metadata = {
  title: "Inscription",
  description: "Créez votre compte FailleLab gratuit et commencez votre parcours cybersécurité.",
};

// Le gate d'inscriptions (SystemConfig.registrationsOpen) doit être évalué
// à CHAQUE requête, jamais figé au build.
export const dynamic = "force-dynamic";

export default async function PageInscription() {
  // Coupe-circuit pilotable depuis /dashboard/admin/maintenance :
  // quand registrationsOpen = false, le formulaire est remplacé par un
  // message d'information (les comptes existants peuvent toujours se connecter).
  const config = await lireConfigSysteme();

  if (!config.registrationsOpen) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center px-4 py-16">
        <div className="w-full max-w-md bg-[#FFFFFF] border border-[#E5E7EB] rounded-xl p-8 text-center shadow-sm">
          <span className="mx-auto w-14 h-14 rounded-xl bg-[#F9FAFB] border border-[#E5E7EB] flex items-center justify-center mb-4">
            <IconLock size={28} stroke={1.8} className="text-[#F59E0B]" />
          </span>
          <h1 className="text-xl font-bold text-[#111827] mb-2">Inscriptions suspendues</h1>
          <p className="text-sm text-[#6B7280] leading-relaxed">
            Les nouvelles inscriptions sont temporairement fermées par l&apos;équipe FailleLab.
            Les membres existants peuvent se connecter normalement — revenez bientôt,
            l&apos;inscription sera rouverte automatiquement.
          </p>
        </div>
      </div>
    );
  }

  return <FormulaireInscription />;
}
