import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { PenaltiesView } from "@/components/penalties/penalties-view";

export const metadata = { title: "Vi phạm & Phạt" };

export default async function PenaltiesPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login");

  const isBoss = session.user.role === "BOSS";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Vi phạm & Phạt"
        description={
          isBoss
            ? "Quản lý đi muộn, tính phạt, quỹ phạt & gương mẫu"
            : "Xem vi phạm cá nhân"
        }
      />
      <PenaltiesView isBoss={isBoss} />
    </div>
  );
}
