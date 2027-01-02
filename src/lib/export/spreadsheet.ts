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
 * Generates an Excel-compatible SpreadsheetML (.xls) XML workbook with generous
 * explicit column widths so headers and values never truncate.
 */
export function buildSafeExcelXml<T extends Record<string, unknown>>(
  rows: T[],
  columns: Array<{ key: keyof T & string; label: string; width?: number }>,
  sheetName = "Crewor Roster"
): string {
  const safeSheet = escapeXml(sheetName.replace(/[\\/?*[\]:]/g, " ").slice(0, 31) || "Roster");

  const columnDefs = columns
    .map((c) => {
      const maxLen = Math.max(
        c.label.length,
        ...rows.map((r) => String(r[c.key] ?? "").length)
      );
      const width = c.width ?? Math.min(260, Math.max(95, maxLen * 8 + 20));
      return `<Column ss:AutoFitWidth="1" ss:Width="${width}"/>`;
    })
    .join("");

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
    columnDefs,
    `<Row>${headerCells}</Row>`,
    bodyRows,
    `</Table>`,
    `</Worksheet>`,
    `</Workbook>`,
  ].join("\n");
}
