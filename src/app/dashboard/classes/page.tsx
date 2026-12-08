// Espace Classes & Promotions — mode enseignant (création, suivi, export CSV)
// et mode étudiant (classes rejointes via code d'invitation).

import { prisma } from "@/lib/prisma";
import { obtenirSession } from "@/lib/auth";
import { essayer } from "@/lib/db-securise";
import { chargerCatalogue } from "@/lib/catalogue-cours";
import GestionClasses from "./gestion-classes";

export const metadata = { title: "Classes & Promotions" };

export default async function PageClasses() {
  const session = await obtenirSession();
  if (!session) return null;

  const [catalogue, donnees] = await Promise.all([
    chargerCatalogue(),
    essayer(
      async () => {
        const [enseignees, adhesions] = await Promise.all([
          prisma.classroom.findMany({
            where: { teacherId: session.userId },
            orderBy: { createdAt: "desc" },
            include: { lessons: true, members: { include: { user: { select: { id: true, name: true, email: true } } } } },
          }),
          prisma.classroomMember.findMany({
            where: { userId: session.userId },
            include: { classroom: { include: { lessons: true, teacher: { select: { name: true } }, members: { select: { id: true } } } } },
          }),
        ]);
        return {
          enseignees: enseignees.map((c) => ({
            id: c.id,
            nom: c.name,
            description: c.description,
            code: c.inviteCode,
            labs: c.lessons.map((l) => l.lessonSlug),
            membres: c.members.map((m) => ({ nom: m.user.name, email: m.user.email })),
          })),
          rejointes: adhesions.map((a) => ({
            id: a.classroom.id,
            nom: a.classroom.name,
            description: a.classroom.description,
            enseignant: a.classroom.teacher.name,
            nbLabs: a.classroom.lessons.length,
            nbMembres: a.classroom.members.length,
          })),
        };
      },
      { enseignees: [], rejointes: [] },
    ),
  ]);

  return (
    <GestionClasses
      labs={catalogue.map((l) => ({ slug: l.slug, titre: l.title, categorie: l.category }))}
      classesInitiales={donnees}
    />
  );
}
