import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { SettingsView } from "@/components/settings/settings-view";

export const metadata = { title: "Cài đặt" };

export default async function SettingsPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login");

  if (session.user.role !== "BOSS") {
    redirect("/");
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Cài đặt"
        description="Cấu hình hệ thống Latafe"
      />
      <SettingsView
        email={session.user.email || ""}
        role={session.user.role}
      />
    </div>
  );
}
