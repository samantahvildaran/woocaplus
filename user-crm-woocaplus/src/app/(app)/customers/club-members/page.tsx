// app/(dashboard)/customers/club-members/page.tsx
import ClubMembersTable from "@/components/tables/ClubMembersTable";
import PageHeader from "@/components/ui/PageHeader";

export default function ClubMembersPage() {
  return (
    <div className="space-y-4 p-4 sm:p-6">
      <PageHeader
        title="اعضای باشگاه مشتریان"
        subtitle="مشاهده و مدیریت مشتریان عضو باشگاه وفاداری"
      />
      <ClubMembersTable />
    </div>
  );
}
