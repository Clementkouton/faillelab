import JeuRevueCode from "@/components/dashboard/jeu-revue-code";

export const metadata = { title: "Mode Revue de Code" };

export default function PageRevueDeCode() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Mode Revue de Code</h1>
        <p className="mt-2 text-sm text-muted-foreground max-w-2xl leading-relaxed">
          Jeu réflexe chronométré : un fichier réaliste s&apos;affiche, une seule ligne contient la
          faille. Trouvez-la vite, gagnez des XP bonus, puis lisez l&apos;explication complète.
        </p>
      </header>
      <JeuRevueCode />
    </div>
  );
}
