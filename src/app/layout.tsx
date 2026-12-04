import type { Metadata } from "next";
import { ThemeProvider } from "next-themes";
import "./globals.css";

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

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // suppressHydrationWarning : next-themes pose la classe .dark sur <html>
    // avant l'hydratation (script bloquant injecté par le ThemeProvider).
    <html lang="fr" suppressHydrationWarning>
      <body className="antialiased bg-background text-foreground min-h-screen flex flex-col">
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
