export function dateKeyInTimezone(value: string | Date, timezone = 'UTC'): string {
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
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
  const [year, month, day] = key.split('-').map(Number);
  const target = Date.UTC(year, month - 1, day);
  let guess = target;
  try {
    for (let attempt = 0; attempt < 4; attempt++) {
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: timezone || 'UTC', year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
      }).formatToParts(new Date(guess));
      const part = (type: string) => Number(parts.find(item => item.type === type)?.value || 0);
      const observed = Date.UTC(part('year'), part('month') - 1, part('day'), part('hour'), part('minute'), part('second'));
      const difference = observed - target;
      if (difference === 0) break;
      guess -= difference;
    }
  } catch {
    return new Date(key + 'T00:00:00.000Z');
  }
  return new Date(guess);
}
export function mondayWeekKey(value: string | Date, timezone = 'UTC'): string {
  const key = dateKeyInTimezone(value, timezone);
  const [year, month, day] = key.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  const dayOfWeek = date.getUTCDay();
  date.setUTCDate(date.getUTCDate() - ((dayOfWeek + 6) % 7));
  return date.toISOString().slice(0, 10);
}
export function compareDateKeys(a: string, b: string): number {
  return a.localeCompare(b);
}
