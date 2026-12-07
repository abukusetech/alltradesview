export type CsvColumn<T> = { key: keyof T; label: string; format?: (value: unknown, row: T) => string };
const cell = (value: unknown) => {
  const text = value == null ? '' : String(value);
  return '"' + text.replace(/"/g, '""') + '"';
};
export function toCsv<T extends Record<string, unknown>>(rows: T[], columns: CsvColumn<T>[]): string {
  return [columns.map(column => cell(column.label)).join(','), ...rows.map(row =>
    columns.map(column => cell(column.format ? column.format(row[column.key], row) : row[column.key])).join(',')
  )].join('\r\n');
}
export function downloadCsv(filename: string, csv: string) {
  const blob = new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url; link.download = filename; link.click();
  URL.revokeObjectURL(url);
}
