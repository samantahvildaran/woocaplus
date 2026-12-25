"use client";

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}

export default function PageHeader({ title, subtitle, actions }: PageHeaderProps) {
  return (
    <div className="mb-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-[16px] font-bold text-[var(--color-text-primary)] sm:text-[18px]">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-1 text-[12px] text-[var(--color-text-muted)] sm:text-[13px]">
              {subtitle}
            </p>
          )}
        </div>
        {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
      </div>
      <div className="mt-4 h-px bg-gradient-to-r from-[var(--color-brand)]/20 via-[var(--color-border-base)] to-transparent" />
    </div>
  );
}
