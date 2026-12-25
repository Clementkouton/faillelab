// Module 9 — /dashboard/admin/sante : diagnostic temps réel de l'infrastructure.

import DiagnosticSante from "@/components/admin/diagnostic-sante";

export const metadata = { title: "Santé infrastructure — Admin FailleLab" };

export default function PageSanteAdmin() {
  return <DiagnosticSante />;
}
