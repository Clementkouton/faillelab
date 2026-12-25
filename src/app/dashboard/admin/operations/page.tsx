// Module 10 — /dashboard/admin/operations : seed 1 clic, sauvegarde JSON,
// diffusion d'e-mails officiels de groupe.

import OperationsBd from "@/components/admin/operations-bd";

export const metadata = { title: "Opérations BDD & e-mails — Admin FailleLab" };

export default function PageOperationsAdmin() {
  return <OperationsBd />;
}
