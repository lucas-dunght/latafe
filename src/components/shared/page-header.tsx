interface PageHeaderProps {
  title: string;
  description?: string;
  children?: React.ReactNode;
}

export function PageHeader({ title, description, children }: PageHeaderProps) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-warm-900">
          {title}
        </h1>
        {description && (
          <p className="mt-1 text-sm text-warm-600">{description}</p>
        )}
      </div>
      {children && <div className="flex items-center gap-2">{children}</div>}
    </div>
  );
}
