import AuditeurCode from "@/components/dashboard/auditeur-code";

export const metadata = { title: "Auditeur de Code IA" };

export default function PageAuditeur() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Auditeur de Code Express</h1>
        <p className="mt-2 text-sm text-muted-foreground max-w-2xl leading-relaxed">
          Collez n&apos;importe quel extrait de code — API, requête SQL, formulaire React, PHP.
          L&apos;IA Groq analyse en streaming, classe les vulnérabilités par sévérité
          (Critique / Élevée / Moyenne) et génère la version corrigée prête à copier.
        </p>
      </header>
      <AuditeurCode />
    </div>
  );
}
