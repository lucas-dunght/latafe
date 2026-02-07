import { Sidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";
import { AIFab } from "@/components/ai/ai-fab";
import { CoffeePattern } from "@/components/layout/coffee-pattern";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex h-screen overflow-hidden bg-[#F4F4F0]">
      <Sidebar />
      <div className="relative flex flex-1 flex-col overflow-hidden">
        <CoffeePattern />
        <Header />
        <main className="relative flex-1 overflow-y-auto p-4 lg:p-8">
          <div className="animate-page-enter">{children}</div>
        </main>
      </div>
      <AIFab />
    </div>
  );
}
