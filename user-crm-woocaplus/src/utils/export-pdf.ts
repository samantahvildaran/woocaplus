// utils/export-pdf.ts
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import type { CampaignRow } from "@/data/campaigns";

const toFa = (n: number) => n.toLocaleString("fa-IR");
const fmtDate = (iso?: string) =>
  iso ? new Date(iso).toLocaleDateString("fa-IR") : "—";
const fmtRate = (r: number) => `${(r * 100).toFixed(1)}٪`;
const fmtCurrency = (n?: number) => (n ? `${toFa(n)} تومان` : "—");

export const exportCampaignsToPDF = async (data: CampaignRow[]) => {
  const container = document.createElement("div");
  container.id = "pdf-export-container";
  container.style.cssText = `
    position: fixed;
    top: -9999px;
    left: -9999px;
    width: 1100px;
    background: white;
    padding: 40px;
    direction: rtl;
  `;

  const statusClass = (status: string) => {
    switch (status) {
      case "فعال":
        return "background:#dcfce7;color:#166534;";
      case "زمان‌بندی":
        return "background:#fef3c7;color:#92400e;";
      case "تمام‌شده":
        return "background:#f1f5f9;color:#475569;";
      case "متوقف":
        return "background:#fee2e2;color:#991b1b;";
      default:
        return "background:#f1f5f9;color:#475569;";
    }
  };

  const typeClass = (type: string) => {
    switch (type) {
      case "خوش‌آمدگویی":
      case "تخفیف":
        return "background:#dbeafe;color:#1e40af;";
      case "بازگشت مشتری":
      case "امتیاز دوبل":
        return "background:#fef3c7;color:#92400e;";
      case "تولد":
      case "هدیه":
        return "background:#dcfce7;color:#166534;";
      case "سبد رهاشده":
        return "background:#fee2e2;color:#991b1b;";
      case "دعوت دوستان":
      case "چالش":
        return "background:#ede9fe;color:#5b21b6;";
      case "تکمیل پروفایل":
        return "background:#cffafe;color:#155e75;";
      default:
        return "background:#f1f5f9;color:#475569;";
    }
  };

  const totalParticipants = data.reduce((s, c) => s + c.participantsTotal, 0);
  const totalPurchases = data.reduce((s, c) => s + (c.totalPurchases || 0), 0);
  const totalDiscount = data.reduce(
    (s, c) => s + (c.totalDiscountAmount || 0),
    0,
  );

  container.innerHTML = `
    <link href="https://fonts.googleapis.com/css2?family=Vazirmatn:wght@400;500;600;700&display=swap" rel="stylesheet">
    <style>
      * { 
        font-family: 'Vazirmatn', Tahoma, Arial, sans-serif !important; 
        box-sizing: border-box;
        margin: 0;
        padding: 0;
      }
    </style>
    
    <div style="text-align:center;margin-bottom:30px;padding-bottom:20px;border-bottom:3px solid #3b82f6;">
      <div style="font-size:28px;font-weight:700;color:#0f172a;margin-bottom:8px;">
        گزارش کمپین‌های بازاریابی
      </div>
      <div style="font-size:14px;color:#64748b;">
        سیستم مدیریت باشگاه مشتریان | تاریخ: ${new Date().toLocaleDateString("fa-IR")}
      </div>
    </div>
    
    <div style="display:flex;gap:15px;margin-bottom:30px;">
      <div style="flex:1;background:#f0f9ff;border:1px solid #bae6fd;border-radius:12px;padding:20px;text-align:center;">
        <div style="font-size:12px;color:#0369a1;margin-bottom:8px;">تعداد کمپین</div>
        <div style="font-size:24px;font-weight:700;color:#0c4a6e;">${toFa(data.length)}</div>
      </div>
      <div style="flex:1;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:12px;padding:20px;text-align:center;">
        <div style="font-size:12px;color:#15803d;margin-bottom:8px;">کل شرکت‌کنندگان</div>
        <div style="font-size:24px;font-weight:700;color:#14532d;">${toFa(totalParticipants)}</div>
      </div>
      <div style="flex:1;background:#fefce8;border:1px solid #fde047;border-radius:12px;padding:20px;text-align:center;">
        <div style="font-size:12px;color:#a16207;margin-bottom:8px;">کل خریدها</div>
        <div style="font-size:24px;font-weight:700;color:#713f12;">${toFa(totalPurchases)}</div>
      </div>
      <div style="flex:1;background:#fef2f2;border:1px solid #fecaca;border-radius:12px;padding:20px;text-align:center;">
        <div style="font-size:12px;color:#dc2626;margin-bottom:8px;">مجموع تخفیفات</div>
        <div style="font-size:20px;font-weight:700;color:#7f1d1d;">${toFa(totalDiscount)}</div>
      </div>
    </div>
    
    <table style="width:100%;border-collapse:collapse;font-size:13px;">
      <thead>
        <tr style="background:#1e40af;">
          <th style="padding:14px 10px;text-align:right;color:white;font-weight:600;border:1px solid #1e3a8a;">شناسه</th>
          <th style="padding:14px 10px;text-align:right;color:white;font-weight:600;border:1px solid #1e3a8a;">نام کمپین</th>
          <th style="padding:14px 10px;text-align:right;color:white;font-weight:600;border:1px solid #1e3a8a;">نوع</th>
          <th style="padding:14px 10px;text-align:right;color:white;font-weight:600;border:1px solid #1e3a8a;">وضعیت</th>
          <th style="padding:14px 10px;text-align:right;color:white;font-weight:600;border:1px solid #1e3a8a;">شروع</th>
          <th style="padding:14px 10px;text-align:right;color:white;font-weight:600;border:1px solid #1e3a8a;">پایان</th>
          <th style="padding:14px 10px;text-align:right;color:white;font-weight:600;border:1px solid #1e3a8a;">شرکت‌کننده</th>
          <th style="padding:14px 10px;text-align:right;color:white;font-weight:600;border:1px solid #1e3a8a;">نرخ تبدیل</th>
          <th style="padding:14px 10px;text-align:right;color:white;font-weight:600;border:1px solid #1e3a8a;">خریدها</th>
          <th style="padding:14px 10px;text-align:right;color:white;font-weight:600;border:1px solid #1e3a8a;">مبلغ تخفیف</th>
        </tr>
      </thead>
      <tbody>
        ${data
          .map(
            (row, i) => `
          <tr style="background:${i % 2 === 0 ? "#ffffff" : "#f8fafc"};">
            <td style="padding:12px 10px;border:1px solid #e2e8f0;color:#334155;">${row.id}</td>
            <td style="padding:12px 10px;border:1px solid #e2e8f0;color:#0f172a;font-weight:500;">${row.name}</td>
            <td style="padding:12px 10px;border:1px solid #e2e8f0;">
              <span style="display:inline-block;padding:4px 12px;border-radius:20px;font-size:11px;font-weight:500;${typeClass(row.type)}">${row.type}</span>
            </td>
            <td style="padding:12px 10px;border:1px solid #e2e8f0;">
              <span style="display:inline-block;padding:4px 12px;border-radius:20px;font-size:11px;font-weight:500;${statusClass(row.status)}">${row.status}</span>
            </td>
            <td style="padding:12px 10px;border:1px solid #e2e8f0;color:#64748b;">${fmtDate(row.startAt)}</td>
            <td style="padding:12px 10px;border:1px solid #e2e8f0;color:#64748b;">${fmtDate(row.endAt)}</td>
            <td style="padding:12px 10px;border:1px solid #e2e8f0;color:#334155;font-weight:500;">${toFa(row.participantsTotal)}</td>
            <td style="padding:12px 10px;border:1px solid #e2e8f0;color:#334155;">${fmtRate(row.conversionRate)}</td>
            <td style="padding:12px 10px;border:1px solid #e2e8f0;color:#334155;">${toFa(row.totalPurchases || 0)}</td>
            <td style="padding:12px 10px;border:1px solid #e2e8f0;color:#334155;">${row.totalDiscountAmount ? fmtCurrency(row.totalDiscountAmount) : "—"}</td>
          </tr>
        `,
          )
          .join("")}
      </tbody>
    </table>
    
    <div style="margin-top:30px;padding-top:20px;border-top:1px solid #e2e8f0;text-align:center;color:#94a3b8;font-size:11px;">
      این گزارش به صورت خودکار توسط سیستم مدیریت باشگاه مشتریان تولید شده است.
    </div>
  `;

  document.body.appendChild(container);

  await document.fonts.ready;
  await new Promise((resolve) => setTimeout(resolve, 800));

  try {
    const canvas = await html2canvas(container, {
      scale: 2,
      useCORS: true,
      logging: false,
      backgroundColor: "#ffffff",
      allowTaint: true,
    });

    const imgData = canvas.toDataURL("image/png");

    const pdf = new jsPDF({
      orientation: "landscape",
      unit: "mm",
      format: "a4",
    });

    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();

    const imgWidth = pageWidth - 10;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;

    let heightLeft = imgHeight;
    let position = 5;

    pdf.addImage(imgData, "PNG", 5, position, imgWidth, imgHeight);
    heightLeft -= pageHeight;

    while (heightLeft > 0) {
      position = heightLeft - imgHeight + 5;
      pdf.addPage();
      pdf.addImage(imgData, "PNG", 5, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;
    }

    const fileName = `گزارش-کمپین‌ها-${new Date().toLocaleDateString("fa-IR")}.pdf`;
    pdf.save(fileName);
  } catch (error) {
    console.error("Error creating PDF:", error);
    alert("خطا در ایجاد فایل PDF");
  } finally {
    document.body.removeChild(container);
  }
};
