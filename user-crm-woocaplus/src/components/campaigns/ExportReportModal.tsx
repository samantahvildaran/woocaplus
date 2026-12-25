// components/campaigns/ExportReportModal.tsx
"use client";

import Button from "@/components/ui/Button";
import { useRef, useEffect, useState } from "react";
import { X, FileSpreadsheet, FileText, Loader2 } from "lucide-react";
import type { CampaignRow } from "@/data/campaigns";
import { exportCampaignsToExcel } from "@/utils/export-excel";
import { exportCampaignsToPDF } from "@/utils/export-pdf";

interface ExportReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: CampaignRow[];
  chartData: any[];
  totalParticipants: number;
}

export default function ExportReportModal({
  isOpen,
  onClose,
  data,
}: ExportReportModalProps) {
  const modalRef = useRef<HTMLDivElement>(null);
  const [isExporting, setIsExporting] = useState<string | null>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        modalRef.current &&
        !modalRef.current.contains(event.target as Node)
      ) {
        onClose();
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("keydown", handleEscape);
      document.body.style.overflow = "hidden";
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "unset";
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleExportExcel = async () => {
    setIsExporting("excel");
    try {
      exportCampaignsToExcel(data);
      setTimeout(() => {
        setIsExporting(null);
        onClose();
      }, 500);
    } catch (error) {
      console.error("Excel export error:", error);
      setIsExporting(null);
      alert("خطا در ایجاد فایل Excel");
    }
  };

  const handleExportPDF = async () => {
    setIsExporting("pdf");
    try {
      await exportCampaignsToPDF(data);
      setTimeout(() => {
        setIsExporting(null);
        onClose();
      }, 500);
    } catch (error) {
      console.error("PDF export error:", error);
      setIsExporting(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div
        ref={modalRef}
        className="w-full max-w-md animate-in fade-in zoom-in-95 duration-200 rounded-2xl border border-border-base bg-bg-panel p-6 shadow-2xl"
      >
        <div className="mb-6 flex items-center gap-2" dir="rtl">
          <Button onClick={onClose} variant="ghost" hideIcon className="p-2" size="icon">
            <X size={20} />
          </Button>
          <h3 className="text-lg font-bold text-text-primary">خروجی گزارش</h3>
        </div>

        <div className="space-y-3">
          <Button onClick={handleExportExcel} disabled={isExporting !== null} variant="secondary" hideIcon className="flex w-full items-center gap-4 p-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-success/10">
              <FileSpreadsheet size={24} className="text-success" />
            </div>
            <div className="flex-1 text-right">
              <div className="font-medium text-text-primary">دانلود Excel</div>
              <div className="text-[13px] text-text-muted">
                فایل XLSX با پشتیبانی کامل فارسی
              </div>
            </div>
            {isExporting === "excel" && (
              <Loader2 className="h-5 w-5 animate-spin text-success" />
            )}
          </Button>

          <Button onClick={handleExportPDF} disabled={isExporting !== null} variant="danger" hideIcon className="flex w-full items-center gap-4 p-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-danger/10">
              <FileText size={24} className="text-danger" />
            </div>
            <div className="flex-1 text-right">
              <div className="font-medium text-text-primary">دانلود PDF</div>
              <div className="text-[13px] text-text-muted">
                گزارش جدولی با فونت فارسی
              </div>
            </div>
            {isExporting === "pdf" && (
              <Loader2 className="h-5 w-5 animate-spin text-danger" />
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
