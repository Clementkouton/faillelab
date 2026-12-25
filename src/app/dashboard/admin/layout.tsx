// Layout du panneau d'administration /dashboard/admin/**.
// PROTECTION STRICTE : session obligatoire + rôle ADMIN vérifié ici (le
// middleware et chaque route /api/admin/** revérifient indépendamment).

import { redirect } from "next/navigation";
import { obtenirSession } from "@/lib/auth";
import NavAdmin from "@/components/admin/nav-admin";

export default async function LayoutAdmin({ children }: { children: React.ReactNode }) {
  const session = await obtenirSession();
  if (!session) redirect("/connexion");
  if (session.role !== "ADMIN") redirect("/dashboard");

  return (
    <div className="space-y-6 max-w-7xl">
      <header>
        <p className="text-xs font-bold uppercase tracking-widest text-[#1769FF] mb-1">
          Administration FailleLab
        </p>
        <h1 className="text-2xl font-bold text-foreground">Exploitation système & sécurité</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Connecté en tant qu&apos;administrateur : {session.email}
        </p>
      </header>

      <NavAdmin />

      {children}
    </div>
  );
}
