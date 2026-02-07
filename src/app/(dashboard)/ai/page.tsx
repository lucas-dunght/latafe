import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { AIChat } from "@/components/ai/ai-chat";

export const metadata = { title: "AI Trợ lý" };

export default async function AIPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login");

  if (session.user.role !== "BOSS") {
    redirect("/");
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Trợ lý"
        description="Hỏi bất kỳ câu hỏi nào về nhân sự, chấm công, lương"
      />
      <AIChat />
    </div>
  );
}
