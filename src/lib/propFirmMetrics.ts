export type DailyProfit = { date: string; netPnl: number };
export type ConsistencyResult = {
  bestWinningDay: number;
  totalNetProfit: number;
  scorePercent: number | null;
  limitPercent: number;
  passes: boolean | null;
  additionalProfitNeeded: number | null;
  profitableDays: number;
  losingDays: number;
};

/**
 * Instant-funding consistency: largest positive daily net P&L divided by
 * total net P&L for the active payout cycle. Losing days remain in the
 * denominator and therefore increase the score.
 */
export function calculatePayoutCycleConsistency(
  daily: DailyProfit[],
  limitPercent: number,
): ConsistencyResult {
  const limit = Number.isFinite(limitPercent) ? Math.min(100, Math.max(0, limitPercent)) : 0;
  const totalNetProfit = daily.reduce((sum, day) => sum + (Number.isFinite(day.netPnl) ? day.netPnl : 0), 0);
  const bestWinningDay = daily.reduce((best, day) => Math.max(best, day.netPnl), 0);
  const profitableDays = daily.filter(day => day.netPnl > 0).length;
  const losingDays = daily.filter(day => day.netPnl < 0).length;
  const scorePercent = totalNetProfit > 0 ? (bestWinningDay / totalNetProfit) * 100 : null;
  const passes = scorePercent === null ? null : scorePercent <= limit + 1e-9;
  const additionalProfitNeeded =
    scorePercent === null || limit <= 0
      ? null
      : Math.max(0, (bestWinningDay * 100) / limit - totalNetProfit);
  return {
    bestWinningDay,
    totalNetProfit,
    scorePercent,
    limitPercent: limit,
    passes,
    additionalProfitNeeded,
    profitableDays,
    losingDays,
  };
}

/** Group closed trade P&L into trading days using the account's configured timezone. */
export function groupDailyNetPnl(
  trades: Array<{ closed_at?: string | null; opened_at: string; net_pnl: number | null }>,
  timezone = 'UTC',
): DailyProfit[] {
  const byDay = new Map<string, number>();
  let formatter: Intl.DateTimeFormat;
  try {
    formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone || 'UTC',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
  } catch {
    formatter = new Intl.DateTimeFormat('en-CA', { timeZone: 'UTC', year: 'numeric', month: '2-digit', day: '2-digit' });
  }
  for (const trade of trades) {
    if (trade.net_pnl === null || !Number.isFinite(Number(trade.net_pnl))) continue;
    const stamp = trade.closed_at || trade.opened_at;
    const date = formatter.format(new Date(stamp));
    byDay.set(date, (byDay.get(date) || 0) + Number(trade.net_pnl));
  }
  return [...byDay.entries()]
    .map(([date, netPnl]) => ({ date, netPnl }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

/** Return trades in the payout cycle beginning after the most recent paid payout. */
export function payoutCycleTrades<T extends { closed_at?: string | null; opened_at: string }>(
  trades: T[],
  paidPayoutDates: Array<string | null | undefined>,
): { trades: T[]; cycleStart: string | null } {
  const cycleStart = paidPayoutDates
    .filter((date): date is string => Boolean(date))
    .sort((a, b) => new Date(b).getTime() - new Date(a).getTime())[0] || null;
  if (!cycleStart) return { trades: [...trades], cycleStart: null };
  const boundary = new Date(cycleStart).getTime();
  return {
    trades: trades.filter(trade => new Date(trade.closed_at || trade.opened_at).getTime() > boundary),
    cycleStart,
  };
}
