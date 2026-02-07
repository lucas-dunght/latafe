import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { AttendanceView } from "@/components/attendance/attendance-view";

export const metadata = { title: "Chấm công" };

export default async function AttendancePage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login");

  const isBoss = session.user.role === "BOSS";

  return (
    <div className="space-y-6">
      <PageHeader
        title={isBoss ? "Chấm công & Đối chiếu" : "Chấm công của tôi"}
        description={
          isBoss
            ? "Import Excel, đối chiếu với lịch phân ca"
            : "Xem dữ liệu chấm công cá nhân"
        }
      />
      <AttendanceView isBoss={isBoss} />
    </div>
  );
}
