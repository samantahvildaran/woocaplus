// app/(app)/profile/page.tsx
import UserDetailsForm from "@/components/profile/UserDetailsForm";

export default function ProfilePage() {
  return (
    <main
      dir="rtl"
      className="mx-auto max-w-5xl space-y-8 bg-bg-page p-4 pb-20 sm:p-6"
    >
      <UserDetailsForm />
    </main>
  );
}
