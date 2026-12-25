import Link from "next/link";

// Logo FailleLab : bouclier #1769FF + fiole géométrique + chevrons de code.
// Aucun dégradé : deux aplats francs (#1769FF / #1254CC).

export function LogoMarque({
  taille = 34,
  surSombre = true,
  avecTexte = true,
}: {
  taille?: number;
  /**
   * Couleur du mot « Faille » selon la surface portante :
   *  - true  : surface TOUJOURS sombre (sidebar, footer, panneau auth) → blanc ;
   *  - false : surface TOUJOURS claire (certificat imprimable) → encre #111827 ;
   *  - "auto" : surface sensible au thème (bg-background, ex. navbar) →
   *    encre #111827 en mode clair, blanc #F9FAFB en mode sombre.
   */
  surSombre?: boolean | "auto";
  avecTexte?: boolean;
}) {
  const classeTexte =
    surSombre === "auto"
      ? "text-[#111827] dark:text-[#F9FAFB]"
      : surSombre
        ? "text-[#F9FAFB]"
        : "text-[#111827]";
  return (
    <span className="inline-flex items-center gap-2 select-none">
      <svg width={taille} height={taille * 1.1} viewBox="0 0 40 44" fill="none" aria-hidden="true">
        {/* Bouclier */}
        <path
          d="M20 1.5 L37.5 8 V21.5 C37.5 32.2 30.2 39.9 20 43 C9.8 39.9 2.5 32.2 2.5 21.5 V8 Z"
          fill="#1769FF"
        />
        {/* Moitié interne (effet de calque) */}
        <path
          d="M20 5 L34.5 10.4 V21.4 C34.5 30.3 28.6 36.9 20 39.7 Z"
          fill="#1254CC"
        />
        {/* Fiole géométrique */}
        <path
          d="M16.6 11 h6.8 a0.9 0.9 0 0 1 0.9 0.9 v5.2 l5.1 9.9 a4.2 4.2 0 0 1 -3.7 6.1 H14.3 a4.2 4.2 0 0 1 -3.7 -6.1 l5.1 -9.9 v-5.2 a0.9 0.9 0 0 1 0.9 -0.9 Z"
          fill="#FFFFFF"
        />
        {/* Liquide de la fiole */}
        <path
          d="M12.4 26.6 h15.2 a4.2 4.2 0 0 1 -3.6 6.5 H16 a4.2 4.2 0 0 1 -3.6 -6.5 Z"
          fill="#111827"
        />
        {/* Chevrons de code </> */}
        <path d="M16.2 27.6 L14 29.6 L16.2 31.6" stroke="#1769FF" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <path d="M23.8 27.6 L26 29.6 L23.8 31.6" stroke="#1769FF" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <path d="M20.9 26.8 L19.1 32.4" stroke="#EF4444" strokeWidth="1.7" strokeLinecap="round" fill="none" />
      </svg>
      {avecTexte && (
        <span className={`text-xl font-extrabold tracking-tight ${classeTexte}`}>
          Faille<span className="text-primary">Lab</span>
        </span>
      )}
    </span>
  );
}

export function LogoLien({
  surSombre = true,
  href = "/",
}: {
  surSombre?: boolean | "auto";
  href?: string;
}) {
  return (
    <Link href={href} aria-label="FailleLab — Accueil" className="hover:opacity-80 transition-opacity">
      <LogoMarque surSombre={surSombre} />
    </Link>
  );
}

export default LogoMarque;
