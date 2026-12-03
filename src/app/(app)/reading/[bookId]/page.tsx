import { connection } from "next/server";
import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";
import { BookDetail } from "@/modules/reading/components/book-detail";

export default async function Page({ params }: PageProps<"/reading/[bookId]">) {
  // Lecture en base à chaque requête : rien à pré-rendre (Cache Components).
  await connection();
  const [{ bookId }, session] = await Promise.all([params, auth()]);
  if (!session?.user?.id) redirect("/login");
  return <BookDetail userId={session.user.id} bookId={bookId} />;
}
