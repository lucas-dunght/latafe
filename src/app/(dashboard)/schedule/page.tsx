import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { ScheduleBoard } from "@/components/schedule/schedule-board";

export const metadata = { title: "Lịch làm việc" };

export default async function SchedulePage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login");

  const isBoss = session.user.role === "BOSS";

  return (
    <div className="space-y-6">
      <PageHeader
        title={isBoss ? "Xếp lịch tuần" : "Lịch làm việc"}
        description={
          isBoss
            ? "Xếp lịch tự động, chỉnh sửa và duyệt ca"
            : "Xem lịch ca đã được duyệt"
        }
      />
      <ScheduleBoard isBoss={isBoss} />
    </div>
  );
}
