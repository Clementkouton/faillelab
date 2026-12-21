import MesCertificats from "@/components/dashboard/mes-certificats";

export const metadata = { title: "Mes certificats" };

export default function PageCertificats() {
  const urlApp = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Mes certificats</h1>
        <p className="mt-2 text-sm text-muted-foreground max-w-2xl leading-relaxed">
          Vos certificats officiels FailleLab : imprimables en PDF, chaque certificat possède un
          code unique vérifiable sur une page publique.
        </p>
      </header>
      <MesCertificats urlApp={urlApp} />
    </div>
  );
}
