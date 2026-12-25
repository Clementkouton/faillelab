// Module 8 — /dashboard/admin/logs : console de journal d'audit filtrable.

import ConsoleLogs from "@/components/admin/console-logs";

export const metadata = { title: "Journal d'audit — Admin FailleLab" };

export default function PageLogsAdmin() {
  return <ConsoleLogs />;
}
