// components/campaigns/CampaignTagsList.tsx
"use client";

const toFa = (n: number) => n.toLocaleString("fa-IR");

interface CampaignTagsListProps {
  items: string[];
  variant: "product" | "category";
  emptyText: string;
  maxShow?: number;
}

export default function CampaignTagsList({
  items,
  variant,
  emptyText,
  maxShow = 2,
}: CampaignTagsListProps) {
  const tagClass =
    variant === "product"
      ? "inline-flex rounded-md px-2 py-1 text-[11px] font-medium border border-[#3b82f6] bg-[#3b82f6]/10 text-[#3b82f6]"
      : "inline-flex rounded-md px-2 py-1 text-[11px] font-medium border border-[#8b5cf6] bg-[#8b5cf6]/10 text-[#8b5cf6]";

  if (items.length === 0) {
    return <span className="text-[12px] text-text-muted">{emptyText}</span>;
  }

  return (
    <div className="flex flex-wrap gap-1">
      {items.slice(0, maxShow).map((item, i) => (
        <span key={i} className={tagClass}>
          {item}
        </span>
      ))}
      {items.length > maxShow && (
        <span className="inline-flex items-center rounded-md border border-[#94a3b8] bg-[#94a3b8]/10 px-2 py-1 text-[11px] font-medium text-[#94a3b8]">
          +{toFa(items.length - maxShow)}
        </span>
      )}
    </div>
  );
}
