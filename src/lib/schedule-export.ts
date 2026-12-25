import jsPDF from "jspdf";
import * as XLSX from "xlsx";
import { AmortizationEntry, Loan } from "@/types/loan";

const safeName = (name: string) => name.replace(/[^a-z0-9-_]+/gi, "-").toLowerCase();

const formatInr = (value: number) =>
  new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(Math.round(value || 0));

export function buildScheduleWorkbook(loan: Loan, schedule: AmortizationEntry[]) {
  const summary = [
    ["Loan name", loan.name],
    ["Type", loan.loanType],
    ["Interest type", loan.interestKind],
    ["Annual rate %", loan.annualRate],
    ["Principal", loan.principal],
    ["Tenure (months)", loan.tenureMonths],
    ["Start date", loan.startDate],
    ["EMI debit day", loan.emiDebitDay],
    ["Processing fees", loan.processingFees],
  ];

  const rows = schedule.map((row) => ({
    Month: row.monthIndex,
    "EMI date": row.emiDate,
    EMI: Math.round(row.emiAmount),
    Interest: Math.round(row.interestPaid),
    Principal: Math.round(row.principalPaid),
    "Part payment": Math.round(row.partPaymentAmount),
    Charges: Math.round(row.chargesPaid),
    Outstanding: Math.round(row.outstandingBalance),
    "Cumulative interest": Math.round(row.cumulativeInterest),
    "Cumulative principal": Math.round(row.cumulativePrincipal),
    Status: row.status,
    "Rate applied %": row.annualRateApplied,
  }));

  const workbook = XLSX.utils.book_new();
  const summarySheet = XLSX.utils.aoa_to_sheet(summary);
  summarySheet["!cols"] = [{ wch: 22 }, { wch: 24 }];
  XLSX.utils.book_append_sheet(workbook, summarySheet, "Loan summary");

  const scheduleSheet = XLSX.utils.json_to_sheet(rows);
  scheduleSheet["!cols"] = Array(12).fill({ wch: 16 });
  XLSX.utils.book_append_sheet(workbook, scheduleSheet, "EMI schedule");

  return workbook;
}

export function exportScheduleExcel(loan: Loan, schedule: AmortizationEntry[]) {
  const workbook = buildScheduleWorkbook(loan, schedule);
  XLSX.writeFile(workbook, `emi-schedule-${safeName(loan.name)}.xlsx`);
}

function buildSchedulePdf(loan: Loan, schedule: AmortizationEntry[]): jsPDF {
  const doc = new jsPDF({ orientation: "portrait", unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 36;
  let y = margin;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text("EMI Schedule", margin, y);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(110);
  y += 14;
  doc.text(`${loan.name} · ${loan.loanType} · ${loan.interestKind} @ ${loan.annualRate}%`, margin, y);
  y += 22;

  doc.setTextColor(20);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("Loan overview", margin, y);
  y += 14;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  const overview = [
    ["Principal", formatInr(loan.principal)],
    ["Tenure", `${loan.tenureMonths} months`],
    ["Start", loan.startDate],
    ["EMI debit day", String(loan.emiDebitDay)],
    ["Processing fees", formatInr(loan.processingFees)],
  ];
  const colWidth = (pageWidth - margin * 2) / overview.length;
  overview.forEach(([k, v], idx) => {
    const x = margin + idx * colWidth;
    doc.setTextColor(120);
    doc.text(String(k), x, y);
    doc.setTextColor(20);
    doc.setFont("helvetica", "bold");
    doc.text(String(v), x, y + 12);
    doc.setFont("helvetica", "normal");
  });
  y += 30;

  const headers = ["#", "Date", "EMI", "Interest", "Principal", "Part-pay", "Outstanding", "Status"];
  const widths = [28, 70, 64, 64, 64, 60, 76, 50];
  const totalWidth = widths.reduce((a, b) => a + b, 0);
  const startX = margin + ((pageWidth - margin * 2) - totalWidth) / 2;

  const drawHeader = () => {
    doc.setFillColor(245, 247, 251);
    doc.rect(startX, y, totalWidth, 18, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(60);
    let x = startX;
    headers.forEach((h, i) => {
      const align = i >= 2 && i <= 6 ? "right" : "left";
      const padding = align === "right" ? widths[i] - 6 : 6;
      doc.text(h, x + padding, y + 12, { align: align as "left" | "right" });
      x += widths[i];
    });
    y += 18;
    doc.setFont("helvetica", "normal");
    doc.setTextColor(20);
  };

  drawHeader();

  doc.setFontSize(8.5);
  schedule.forEach((row) => {
    if (y > pageHeight - margin - 20) {
      doc.addPage();
      y = margin;
      drawHeader();
    }
    let x = startX;
    const cells = [
      String(row.monthIndex),
      row.emiDate,
      formatInr(row.emiAmount),
      formatInr(row.interestPaid),
      formatInr(row.principalPaid),
      row.partPaymentAmount ? formatInr(row.partPaymentAmount) : "-",
      formatInr(row.outstandingBalance),
      row.status,
    ];
    cells.forEach((cell, i) => {
      const align = i >= 2 && i <= 6 ? "right" : "left";
      const padding = align === "right" ? widths[i] - 6 : 6;
      doc.text(cell, x + padding, y + 12, { align: align as "left" | "right" });
      x += widths[i];
    });
    doc.setDrawColor(232, 235, 240);
    doc.line(startX, y + 16, startX + totalWidth, y + 16);
    y += 16;
  });

  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(140);
    doc.text(
      `Page ${i} of ${pageCount} · Generated by EMI Pilot · ${new Date().toLocaleDateString("en-IN")}`,
      pageWidth / 2,
      pageHeight - 18,
      { align: "center" },
    );
  }

  return doc;
}

export function exportSchedulePdf(loan: Loan, schedule: AmortizationEntry[]) {
  const doc = buildSchedulePdf(loan, schedule);
  doc.save(`emi-schedule-${safeName(loan.name)}.pdf`);
}

export async function shareSchedulePdf(loan: Loan, schedule: AmortizationEntry[]): Promise<"shared" | "downloaded" | "unsupported"> {
  const doc = buildSchedulePdf(loan, schedule);
  const blob = doc.output("blob");
  const filename = `emi-schedule-${safeName(loan.name)}.pdf`;
  const file = new File([blob], filename, { type: "application/pdf" });

  type NavigatorWithShare = Navigator & {
    canShare?: (data: { files?: File[] }) => boolean;
    share?: (data: { files?: File[]; title?: string; text?: string }) => Promise<void>;
  };
  const nav = navigator as NavigatorWithShare;
  const canShareFiles = Boolean(nav.canShare && nav.canShare({ files: [file] }) && nav.share);

  if (canShareFiles && nav.share) {
    try {
      await nav.share({
        files: [file],
        title: `EMI schedule – ${loan.name}`,
        text: `EMI schedule for ${loan.name}`,
      });
      return "shared";
    } catch (err) {
      if ((err as Error)?.name === "AbortError") return "shared";
      // fall through to download
    }
  }

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  return canShareFiles ? "downloaded" : "unsupported";
}
