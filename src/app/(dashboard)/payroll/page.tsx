import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { PayrollView } from "@/components/payroll/payroll-view";

export const metadata = { title: "Lương" };

export default async function PayrollPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login");

  const isBoss = session.user.role === "BOSS";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Lương"
        description={
          isBoss
            ? "Tính lương, quản lý ngày lễ, thưởng/phạt/tạm ứng"
            : "Xem bảng lương cá nhân"
        }
      />
      <PayrollView isBoss={isBoss} />
    </div>
  );
}
