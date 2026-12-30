import "server-only";
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { SITE_NAME, formatQuantity } from "./constants";
import { REPORT_COLUMNS, sumReport, type MonthlyRow, type getEventParticipation } from "./stats";
import { formatDate } from "./time";
import { renderParticipationCertificate, type CertificateRecord, type CertificateVariant } from "./certificate-template";

const DARK = rgb(0.09, 0.169, 0.212);
const TEXT = rgb(0.141, 0.251, 0.306);
const PALE = rgb(0.898, 0.941, 0.929);
const LINE = rgb(0.886, 0.875, 0.835);

/** The built-in PDF fonts cover Latin text only, so other scripts are replaced rather than crashing. */
function safe(font: PDFFont, text: string) {
  const supported = new Set(font.getCharacterSet());
  return [...text.normalize("NFC")].map((ch) => (supported.has(ch.codePointAt(0)!) ? ch : "?")).join("");
}

function fit(font: PDFFont, text: string, size: number, maxWidth: number) {
  let value = safe(font, text);
  if (font.widthOfTextAtSize(value, size) <= maxWidth) return value;
  while (value.length > 1 && font.widthOfTextAtSize(`${value}...`, size) > maxWidth) value = value.slice(0, -1);
  return `${value.trimEnd()}...`;
}

/** Whether a name can be printed on a certificate with the built-in fonts. */
export async function canPrintName(name: string) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.TimesRomanBold);
  return !safe(font, name).includes("?") || name.includes("?");
}

export async function certificatePdf(cert: CertificateRecord, options?: { variant?: CertificateVariant; sample?: boolean }) {
  return renderParticipationCertificate(cert, options);
}

export async function reportPdf(
  range: { from: string; to: string },
  rows: MonthlyRow[],
  participation: Awaited<ReturnType<typeof getEventParticipation>>,
) {
  const doc = await PDFDocument.create();
  doc.setTitle(`${SITE_NAME} report ${range.from} to ${range.to}`);
  const sans = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const [W, H, M] = [842, 595, 40];
  let page!: PDFPage;
  let y = 0;

  const newPage = () => {
    page = doc.addPage([W, H]);
    y = H - M;
  };

  const table = (headers: string[], widths: number[], body: string[][], footer?: string[]) => {
    const rowHeight = 19;
    const drawRow = (cells: string[], font: PDFFont, fill?: ReturnType<typeof rgb>, color = TEXT) => {
      if (fill) page.drawRectangle({ x: M, y: y - 6, width: W - 2 * M, height: rowHeight, color: fill });
      let x = M;
      cells.forEach((cell, i) => {
        page.drawText(fit(font, cell, 8.5, widths[i] - 10), { x: x + 5, y, size: 8.5, font, color });
        x += widths[i];
      });
      if (!fill) {
        page.drawLine({ start: { x: M, y: y - 6 }, end: { x: W - M, y: y - 6 }, thickness: 0.4, color: LINE });
      }
      y -= rowHeight;
    };
    const header = () => drawRow(headers, bold, DARK, rgb(1, 1, 1));
    header();
    for (const cells of body) {
      if (y < M + 20) {
        newPage();
        header();
      }
      drawRow(cells, sans);
    }
    if (footer) drawRow(footer, bold, PALE);
  };

  newPage();
  page.drawText(`${SITE_NAME}: activity report`, { x: M, y: y - 6, size: 18, font: bold, color: DARK });
  y -= 26;
  page.drawText(`${range.from} to ${range.to}. Generated ${formatDate(new Date())} from recorded data.`, {
    x: M, y, size: 10, font: sans, color: TEXT,
  });
  y -= 30;

  const totals = sumReport(rows);
  const colWidth = (W - 2 * M - 74) / REPORT_COLUMNS.length;
  table(
    ["Month", ...REPORT_COLUMNS.map((c) => c.short)],
    [74, ...REPORT_COLUMNS.map(() => colWidth)],
    rows.map((r) => [r.month, ...REPORT_COLUMNS.map((c) => formatQuantity(r[c.key]))]),
    ["Total", ...REPORT_COLUMNS.map((c) => formatQuantity(totals[c.key]))],
  );

  if (y < 140) newPage();
  else y -= 24;
  page.drawText("Event participation", { x: M, y, size: 13, font: bold, color: DARK });
  y -= 24;
  if (participation.length === 0) {
    page.drawText("No events in this period.", { x: M, y, size: 10, font: sans, color: TEXT });
  } else {
    table(
      ["Date", "Event", "Activity", "Status", "Capacity", "Registered", "Attended"],
      [82, 250, 190, 70, 56, 58, 56],
      participation.map((e) => [
        formatDate(e.startsAt), e.title, e.activity, e.status, String(e.capacity), String(e.registered), String(e.attended),
      ]),
    );
  }

  const pages = doc.getPages();
  pages.forEach((p, i) => p.drawText(`Page ${i + 1} of ${pages.length}`, { x: W - M - 60, y: 20, size: 8, font: sans, color: TEXT }));
  return doc.save();
}
