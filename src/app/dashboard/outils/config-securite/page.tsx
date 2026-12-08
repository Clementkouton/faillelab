import GenerateurConfig from "./generateur-config";

export const metadata = { title: "Générateur de configuration sécurisée" };

export default function PageConfigSecurite() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Générateur de configuration sécurisée</h1>
        <p className="mt-2 text-sm text-muted-foreground max-w-2xl leading-relaxed">
          CSP, HSTS, X-Frame-Options, Permissions-Policy, CORS strict : composez votre durcissement
          et exportez en un clic un fichier prêt pour la production (Next.js, Express, Nginx, Apache,
          Laravel), avec score de sécurité et audit IA.
        </p>
      </header>
      <GenerateurConfig />
    </div>
  );
}
