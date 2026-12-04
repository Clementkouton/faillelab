import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import LogoMarque from "@/components/logo";
import { IconCircleCheck, IconPrinter, IconShieldCheck } from "@tabler/icons-react";

export const metadata = {
  title: "Vérification de certificat",
  robots: { index: true, follow: true },
};

export default async function PageCertificatPublic({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;

  const certificat = await prisma.certificate.findUnique({
    where: { certificateCode: code },
    include: { user: { select: { name: true, rank: true, xp: true, createdAt: true } } },
  });

  if (!certificat) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-6">
        <div className="max-w-md text-center rounded-xl border-2 border-danger/50 bg-danger/5 p-8">
          <p className="text-danger font-extrabold text-lg">Certificat introuvable</p>
          <p className="mt-2 text-sm text-muted-foreground">
            Le code « {code} » ne correspond à aucun certificat délivré par FailleLab.
          </p>
          <Link href="/" className="mt-5 inline-block text-sm font-semibold text-primary hover:underline">
            Retour à l&apos;accueil
          </Link>
        </div>
      </div>
    );
  }

  const infos = [
    { label: "Titulaire", valeur: certificat.user.name },
    { label: "Rang atteint", valeur: certificat.user.rank },
    { label: "Points XP cumulés", valeur: `${certificat.user.xp} XP` },
    { label: "Code de vérification", valeur: certificat.certificateCode },
    {
      label: "Délivré le",
      valeur: new Date(certificat.issuedAt).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }),
    },
  ];

  return (
    <div className="min-h-screen bg-[#F9FAFB] py-10 px-4 flex flex-col items-center">
      {/* Bandeau (non imprimé) */}
      <div className="pas-a-imprimer w-full max-w-2xl flex items-center justify-between mb-6">
        <Link href="/" className="hover:opacity-80">
          <LogoMarque surSombre={false} taille={30} />
        </Link>
        <a
          href="#"
          onClick={(e) => {
            e.preventDefault();
            window.print();
          }}
          className="inline-flex items-center gap-2 bg-primary hover:bg-primary-hover text-white rounded-md px-4 py-2.5 text-sm font-semibold transition-colors"
        >
          <IconPrinter size={16} stroke={1.8} />
          Imprimer / Enregistrer en PDF
        </a>
      </div>

      {/* Certificat imprimable */}
      <article className="zone-impression w-full max-w-2xl bg-white border-4 border-[#1769FF] shadow-xl p-8 sm:p-12">
        <header className="flex items-center justify-between gap-4 border-b-2 border-[#E5E7EB] pb-6">
          <LogoMarque surSombre={false} taille={40} />
          <span className="text-xs font-mono font-bold text-[#1769FF] border border-[#1769FF] rounded px-2.5 py-1.5">
            {certificat.certificateCode}
          </span>
        </header>

        <p className="mt-10 text-center text-xs font-bold tracking-[0.3em] uppercase text-[#6B7280]">
          Certificat officiel de réussite
        </p>
        <h1 className="mt-4 text-center text-2xl sm:text-3xl font-extrabold text-[#111827] leading-snug text-balance">
          {certificat.title}
        </h1>
        <p className="mt-6 text-center text-[#374151] leading-relaxed text-sm sm:text-base">
          Décerné à <strong className="text-[#111827] text-lg">{certificat.user.name}</strong> pour avoir
          complété l&apos;intégralité du parcours fondamental : six laboratoires interactifs de
          cybersécurité web (injection SQL, XSS, CSRF, IDOR, hachage de mots de passe, sécurité des
          assistants IA), avec quiz de validation, remédiation de code et fiche mémo.
        </p>

        <dl className="mt-10 grid sm:grid-cols-2 gap-3">
          {infos.map((info) => (
            <div key={info.label} className="border border-[#E5E7EB] rounded-md px-4 py-3">
              <dt className="text-[10px] font-bold uppercase tracking-wider text-[#6B7280]">{info.label}</dt>
              <dd className="text-sm font-semibold text-[#111827] mt-0.5">{info.valeur}</dd>
            </div>
          ))}
        </dl>

        <footer className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-4 border-t-2 border-[#E5E7EB] pt-6">
          <p className="text-xs text-[#6B7280] leading-relaxed">
            Authenticité vérifiable publiquement :{" "}
            <span className="font-mono text-[#1769FF] break-all">
              {process.env.NEXT_PUBLIC_APP_URL ?? "https://faillelab.vercel.app"}/certificat/{certificat.certificateCode}
            </span>
          </p>
          <p className="flex items-center gap-2 text-xs font-bold text-[#10B981] shrink-0">
            <IconShieldCheck size={16} stroke={1.8} />
            Certificat authentique FailleLab
          </p>
        </footer>
      </article>

      <p className="pas-a-imprimer mt-6 text-xs text-muted-foreground flex items-center gap-1.5">
        <IconCircleCheck size={14} stroke={1.8} className="text-success" />
        Cette page confirme que le certificat {certificat.certificateCode} a bien été délivré par FailleLab.
      </p>
    </div>
  );
}
