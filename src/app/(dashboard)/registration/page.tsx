import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { RegistrationForm } from "@/components/registration/registration-form";
import { RegistrationSummary } from "@/components/registration/registration-summary";

export const metadata = { title: "Đăng ký lịch" };

export default async function RegistrationPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login");

  const isBoss = session.user.role === "BOSS";

  return (
    <div className="space-y-6">
      <PageHeader
        title={isBoss ? "Quản lý đăng ký lịch" : "Đăng ký lịch làm việc"}
        description={
          isBoss
            ? "Xem tổng hợp đăng ký và quản lý deadline"
            : "Đăng ký nguyện vọng ca làm cho tuần kế tiếp"
        }
      />
      {isBoss ? <RegistrationSummary /> : <RegistrationForm />}
    </div>
  );
}
