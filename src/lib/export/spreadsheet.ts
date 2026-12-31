/**
 * Escapes spreadsheet formula injection characters (=, +, -, @, tab, CR)
 * so exported CSV/Excel files cannot execute arbitrary formulas.
 */
export function sanitizeSpreadsheetCell(value: unknown): string {
  const str = String(value ?? "").replace(/\r?\n/g, " ");
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function sanitizeRawCell(value: unknown): string {
  const str = String(value ?? "").replace(/\r?\n/g, " ");
  return /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function buildSafeCsv<T extends Record<string, unknown>>(
  rows: T[],
  columns: Array<{ key: keyof T & string; label: string }>
): string {
  const header = columns.map((c) => sanitizeSpreadsheetCell(c.label)).join(",");
  const body = rows.map((row) =>
    columns.map((c) => sanitizeSpreadsheetCell(row[c.key])).join(",")
  );
  return [header, ...body].join("\n");
}

/**
 * Generates an Excel-compatible SpreadsheetML (.xls) XML workbook with no extra
 * dependencies. Opens cleanly in Microsoft Excel, Google Sheets, and LibreOffice.
 * All cells are both formula-injection neutralized and XML-escaped.
 */
export function buildSafeExcelXml<T extends Record<string, unknown>>(
  rows: T[],
  columns: Array<{ key: keyof T & string; label: string }>,
  sheetName = "Crewor Roster"
): string {
  const safeSheet = escapeXml(sheetName.replace(/[\\/?*[\]:]/g, " ").slice(0, 31) || "Roster");

  const headerCells = columns
    .map(
      (c) =>
        `<Cell ss:StyleID="Header"><Data ss:Type="String">${escapeXml(
          sanitizeRawCell(c.label)
        )}</Data></Cell>`
    )
    .join("");

  const bodyRows = rows
    .map((row) => {
      const cells = columns
        .map(
          (c) =>
            `<Cell><Data ss:Type="String">${escapeXml(sanitizeRawCell(row[c.key]))}</Data></Cell>`
        )
        .join("");
      return `<Row>${cells}</Row>`;
    })
    .join("");

  return [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<?mso-application progid="Excel.Sheet"?>`,
    `<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"`,
    ` xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">`,
    `<Styles>`,
    `<Style ss:ID="Header"><Font ss:Bold="1"/><Interior ss:Color="#DCFCE7" ss:Pattern="Solid"/></Style>`,
    `</Styles>`,
    `<Worksheet ss:Name="${safeSheet}">`,
    `<Table>`,
    `<Row>${headerCells}</Row>`,
    bodyRows,
    `</Table>`,
    `</Worksheet>`,
    `</Workbook>`,
  ].join("\n");
}
