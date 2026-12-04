import BoiteOutils from "@/components/dashboard/boite-outils";

export const metadata = { title: "Boîte à outils SecOps" };

export default function PageOutils() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Boîte à outils SecOps</h1>
        <p className="mt-2 text-sm text-muted-foreground max-w-2xl leading-relaxed">
          Les réflexes du quotidien : inspecter un JWT et détecter ses mauvaises configurations,
          encoder/décoder Base64, URL et HTML, générer des hashs SHA-256 — tout côté client.
        </p>
      </header>
      <BoiteOutils />
    </div>
  );
}
