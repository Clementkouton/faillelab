import AnalyseurDependances from "./analyseur-deps";

export const metadata = { title: "Analyseur de dépendances IA" };

export default function PageAnalyseurDependances() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Analyseur de dépendances IA</h1>
        <p className="mt-2 text-sm text-muted-foreground max-w-2xl leading-relaxed">
          Collez un <code className="font-mono text-[13px]">package.json</code> ou un{" "}
          <code className="font-mono text-[13px]">composer.json</code> : l&apos;IA repère les bibliothèques
          obsolètes ou vulnérables (CVE connues), propose la version corrigée et génère la commande
          de mise à jour prête à coller dans votre terminal.
        </p>
      </header>
      <AnalyseurDependances />
    </div>
  );
}
