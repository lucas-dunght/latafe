import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { DashboardView } from "@/components/dashboard/dashboard-view";

export const metadata = { title: "Tổng quan" };

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login");

  const isBoss = session.user.role === "BOSS";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tổng quan"
        description="Dashboard quản trị nhân sự"
      />
      <DashboardView isBoss={isBoss} />
    </div>
  );
}
