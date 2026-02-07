import { LucideIcon } from "lucide-react";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
}

export function EmptyState({ icon: Icon, title, description }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed bg-white p-12 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-warm-100">
        <Icon className="h-8 w-8 text-warm-400" />
      </div>
      <h3 className="mt-4 text-lg font-semibold text-warm-900">{title}</h3>
      <p className="mt-2 max-w-sm text-sm text-warm-500">{description}</p>
    </div>
  );
}
