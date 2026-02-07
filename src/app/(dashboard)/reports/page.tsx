import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { ReportSelector } from "@/components/reports/report-selector";

export const metadata = { title: "Báo cáo" };

export default async function ReportsPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login");

  if (session.user.role !== "BOSS") {
    redirect("/");
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Báo cáo"
        description="Xuất báo cáo Excel: chấm công, lương, vi phạm, lịch làm"
      />
      <ReportSelector />
    </div>
  );
}
