import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import AppShell from "../shell";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();
  const hasToken = cookieStore.get("accessToken")?.value;

  if (!hasToken) {
    redirect("/auth/login");
  }

  return (
    <>
      <AppShell>{children}</AppShell>
    </>
  );
}
