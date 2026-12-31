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
