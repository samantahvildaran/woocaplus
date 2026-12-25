// components/campaigns/CampaignActionsMenu.tsx
"use client";

import Button from "@/components/ui/Button";
import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { createPortal } from "react-dom";
import {
  MoreHorizontal,
  Eye,
  PauseCircle,
  Copy,
  FileBarChart,
  Play,
  Trash2,
  Edit,
} from "lucide-react";

interface CampaignActionsMenuProps {
  campaignId: string;
  campaignHref: string;
  status: string;
  onStop?: () => void;
  onCopy?: () => void;
  onDelete?: () => void;
}

const itemClass =
  "flex w-full items-center gap-2.5 px-3 py-2 text-[13px] font-medium transition-colors";

export default function CampaignActionsMenu({
  campaignId,
  campaignHref,
  status,
  onStop,
  onCopy,
  onDelete,
}: CampaignActionsMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [menuPosition, setMenuPosition] = useState({ top: 0, left: 0 });
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  const updatePosition = () => {
    if (buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      const menuWidth = 176;
      const viewportWidth = window.innerWidth;

      let left = rect.left - menuWidth + rect.width;

      if (left < 8) {
        left = 8;
      }

      if (left + menuWidth > viewportWidth - 8) {
        left = viewportWidth - menuWidth - 8;
      }

      setMenuPosition({
        top: rect.bottom + 8,
        left: left,
      });
    }
  };

  const handleMouseEnter = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    updatePosition();
    setIsOpen(true);
  };

  const handleMouseLeave = () => {
    timeoutRef.current = setTimeout(() => {
      setIsOpen(false);
    }, 150);
  };

  useEffect(() => {
    if (isOpen) {
      window.addEventListener("scroll", updatePosition, true);
      window.addEventListener("resize", updatePosition);
      return () => {
        window.removeEventListener("scroll", updatePosition, true);
        window.removeEventListener("resize", updatePosition);
      };
    }
  }, [isOpen]);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const menuItems = [
    {
      label: "مشاهده",
      icon: Eye,
      href: campaignHref,
      color: "text-brand hover:bg-brand/10",
    },
    {
      label: "ویرایش",
      icon: Edit,
      href: `${campaignHref}/edit`,
      color: "text-info hover:bg-info/10",
    },
    {
      label: status === "فعال" ? "توقف" : "فعال‌سازی",
      icon: status === "فعال" ? PauseCircle : Play,
      onClick: onStop,
      color:
        status === "فعال"
          ? "text-warn hover:bg-warn/10"
          : "text-success hover:bg-success/10",
    },
    {
      label: "کپی کمپین",
      icon: Copy,
      onClick: onCopy,
      color: "text-text-secondary hover:bg-bg-page",
    },
    {
      label: "گزارش",
      icon: FileBarChart,
      href: `${campaignHref}/report`,
      color: "text-purple-500 hover:bg-purple-500/10",
    },
    {
      label: "حذف",
      icon: Trash2,
      onClick: onDelete,
      color: "text-danger hover:bg-danger/10",
      divider: true,
    },
  ];

  const menuContent = isOpen && (
    <div
      ref={menuRef}
      style={{
        position: "fixed",
        top: menuPosition.top,
        left: menuPosition.left,
        zIndex: 99999,
      }}
      className="w-44 animate-in fade-in zoom-in-95 duration-200"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <div className="overflow-hidden rounded-xl border border-border-base bg-bg-panel shadow-2xl">
        <div className="py-1.5">
          {menuItems.map((item, index) => (
            <div key={index}>
              {item.divider && (
                <div className="my-1.5 border-t border-border-base" />
              )}
              {item.href ? (
                <Link
                  href={item.href}
                  className={`${itemClass} ${item.color}`}
                  onClick={() => setIsOpen(false)}
                >
                  <item.icon size={16} />
                  <span>{item.label}</span>
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    item.onClick?.();
                    setIsOpen(false);
                  }}
                  className={`${itemClass} bg-transparent text-right ${item.color}`}
                >
                  <item.icon size={16} />
                  <span>{item.label}</span>
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave}>
      <Button
        ref={buttonRef}
        type="button"
        aria-label="عملیات بیشتر"
        variant={isOpen ? "primary" : "secondary"}
        size="icon"
        hideIcon
        className="h-8 w-8"
      >
        <MoreHorizontal size={16} />
      </Button>

      {typeof window !== "undefined" &&
        createPortal(menuContent, document.body)}
    </div>
  );
}
