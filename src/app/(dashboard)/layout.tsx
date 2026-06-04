import { auth } from "@/lib/auth";
import { getActivePersona } from "@/actions/course.actions";
import { AppShell } from "@/components/layout/app-shell";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.user) return null;

  const activePersona = await getActivePersona(session.user.id);

  return (
    <AppShell
      user={session.user}
      activePersonaName={activePersona?.name}
    >
      {children}
    </AppShell>
  );
}
