// src/app/(auth)/auth/layout.tsx
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();
  const authToken = cookieStore.get("auth-token")?.value; // 👈 تغییر دادم

  if (authToken) {
    redirect("/");
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 dark:bg-[#0a0a0a] dark:text-white">
      {children}
    </div>
  );
}
