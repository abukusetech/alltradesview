export type CsvColumn<T> = { key: keyof T; label: string; format?: (value: unknown, row: T) => string };
const cell = (value: unknown) => {
  const raw = value == null ? '' : String(value);
  const safe = typeof value === 'string' && /^[=+@\t\r-]/.test(raw) ? "'" + raw : raw;
  return '"' + safe.replace(/"/g, '""') + '"';
};
export function toCsv<T extends Record<string, unknown>>(rows: T[], columns: CsvColumn<T>[]): string {
  return [columns.map(column => cell(column.label)).join(','), ...rows.map(row =>
    columns.map(column => cell(column.format ? column.format(row[column.key], row) : row[column.key])).join(',')
  )].join('\r\n');
}
export function downloadCsv(filename: string, csv: string) {
  const blob = new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url; link.download = filename; document.body.appendChild(link); link.click(); link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
