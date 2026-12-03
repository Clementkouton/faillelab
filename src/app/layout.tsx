import type { Metadata } from "next";
import "./globals.css";
import FournisseurTheme from "@/components/fournisseur-theme";

export const metadata: Metadata = {
  title: {
    default: "FailleLab — Comprenez les failles. Blindez votre code.",
    template: "%s | FailleLab",
  },
  description:
    "Plateforme éducative francophone de cybersécurité web : labs interactifs de la vie réelle, tuteur IA en temps réel, auditeur de code, certificats vérifiables.",
  keywords: ["cybersécurité", "apprentissage", "OWASP", "injection SQL", "XSS", "CSRF", "faille", "sécurité web", "formation"],
  authors: [{ name: "FailleLab" }],
  icons: {
    icon: "/favicon.svg",
  },
  openGraph: {
    title: "FailleLab — Comprenez les failles. Blindez votre code.",
    description: "Labs interactifs de cybersécurité web avec tuteur IA en temps réel.",
    siteName: "FailleLab",
    type: "website",
    locale: "fr_FR",
  },
};

const scriptTheme = `
(function () {
  try {
    var pref = localStorage.getItem("faillelab-theme");
    var sombre = pref === "sombre" || (!pref && window.matchMedia("(prefers-color-scheme: dark)").matches);
    if (sombre) document.documentElement.classList.add("dark");
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: scriptTheme }} />
      </head>
      <body className="antialiased bg-background text-foreground min-h-screen flex flex-col">
        <FournisseurTheme>{children}</FournisseurTheme>
      </body>
    </html>
  );
}
