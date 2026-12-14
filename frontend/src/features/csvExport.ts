import type { LedgerEntry } from '../types/skillswap.ts';

const FORMULA_TRIGGER_RE = /^[=+\-@\t\r]/;

/**
 * Escapes a CSV text cell according to RFC 4180 and neutralizes spreadsheet
 * formula injection (OWASP CSV injection defense) for untrusted/text values.
 */
export function escapeCsvTextCell(value: string): string {
  const sanitized = FORMULA_TRIGGER_RE.test(value) ? `'${value}` : value;
  const escaped = sanitized.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function formatSignedAmountForCsv(amount: number): string {
  return amount > 0 ? `+${amount}` : String(amount);
}

export function buildMemberLedgerCsv(entries: LedgerEntry[], memberName: string): string {
  const header = [
    'Transaction ID',
    'Booking ID',
    'Transaction Type',
    'Signed Amount',
    'Timestamp',
    'Member',
    'Description'
  ].join(',');

  const rows = entries.map((entry) =>
    [
      escapeCsvTextCell(entry.id),
      escapeCsvTextCell(entry.bookingId),
      escapeCsvTextCell(entry.type),
      `"${formatSignedAmountForCsv(entry.amount)}"`,
      escapeCsvTextCell(entry.createdAt),
      escapeCsvTextCell(memberName),
      escapeCsvTextCell(entry.description)
    ].join(',')
  );

  return [header, ...rows].join('\r\n');
}

export function downloadCsvFile(filename: string, csvContent: string): void {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
