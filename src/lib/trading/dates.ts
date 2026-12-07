export function dateKeyInTimezone(value: string | Date, timezone = 'UTC'): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) throw new Error('Invalid date');
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone || 'UTC', year: 'numeric', month: '2-digit', day: '2-digit',
    }).formatToParts(date);
    const part = (type: string) => parts.find(item => item.type === type)?.value || '';
    return part('year') + '-' + part('month') + '-' + part('day');
  } catch {
    return date.toISOString().slice(0, 10);
  }
}
export function startOfDayInTimezone(value: string | Date, timezone = 'UTC'): Date {
  const key = dateKeyInTimezone(value, timezone);
  return new Date(key + 'T00:00:00.000Z');
}
export function compareDateKeys(a: string, b: string): number {
  return a.localeCompare(b);
}
export function mondayWeekKey(value: string | Date, timezone = 'UTC'): string {
  const key = dateKeyInTimezone(value, timezone);
  const [year, month, day] = key.split('-').map(Number);
  const monday = new Date(Date.UTC(year, month - 1, day));
  monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
  return monday.toISOString().slice(0, 10);
}
