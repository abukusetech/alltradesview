import type { RuleContext, RuleResult } from './types';
const safe = (value: number) => Number.isFinite(value) ? value : 0;
const limitValue = (value: number | null, kind: 'amount' | 'percent', base: number) =>
  value === null || !Number.isFinite(value) ? null : kind === 'percent' ? Math.max(0, base) * value / 100 : Math.max(0, value);
const result = (key: string, label: string, used: number | null, limit: number | null, message: string): RuleResult => {
  if (used === null || limit === null) return { key, label, status: 'unavailable', used, limit, percent: null, message };
  if (limit === 0) return { key, label, status: used > 0 ? 'breach' : 'pass', used, limit, percent: used > 0 ? 100 : 0, message };
  const percent = used / limit * 100;
  return { key, label, status: used >= limit ? 'breach' : percent >= 80 ? 'warning' : 'pass', used, limit, percent, message };
};
export function evaluatePropFirmRules(context: RuleContext): RuleResult[] {
  const { rules, snapshot } = context;
  const dailyLimit = limitValue(rules.dailyLossLimit, rules.dailyLossLimitType || 'percent', snapshot.dayStartBalance);
  const overallLimit = limitValue(rules.maxLossLimit, rules.maxLossLimitType || 'percent', rules.accountSize);
  const trailingLimit = rules.trailingDrawdownAmount ?? overallLimit;
  const current = rules.drawdownBasis === 'equity' ? snapshot.equity : snapshot.balance;
  const dailyReference = rules.drawdownBasis === 'equity' ? snapshot.dayStartEquity : snapshot.dayStartBalance;
  const dailyLoss = Math.max(0, safe(dailyReference) - safe(current));
  const drawdownUsed = Math.max(0, (rules.drawdownType === 'trailing' ? snapshot.highWatermark : rules.accountSize) - safe(current));
  const drawdownLimit = rules.drawdownType === 'trailing' ? trailingLimit : overallLimit;
  const results: RuleResult[] = [
    result('daily-loss', 'Daily loss limit', dailyLoss, dailyLimit, 'Loss measured from the start-of-day reference'),
    result('overall-drawdown', rules.drawdownType === 'trailing' ? 'Trailing drawdown' : 'Maximum loss limit',
      drawdownUsed, drawdownLimit, 'Drawdown is measured from the configured static or high-watermark reference'),
  ];
  const consistency = rules.consistencyRulePercent;
  if (consistency != null && consistency > 0) {
    const denominator = safe(context.cycleNetProfit);
    const score = denominator > 0 ? Math.max(0, safe(context.bestWinningDay)) / denominator * 100 : null;
    results.push({
      key: 'consistency', label: 'Payout-cycle consistency',
      status: score === null ? 'unavailable' : score > consistency ? 'warning' : 'pass',
      used: score, limit: consistency, percent: score === null ? null : score / consistency * 100,
      message: 'Largest positive net-profit day divided by total cycle net profit, including losing days',
    });
  }
  if (rules.maxDailyProfitPercent != null && rules.maxDailyProfitPercent > 0) {
    const maxDay = rules.accountSize * rules.maxDailyProfitPercent / 100;
    results.push(result('daily-profit-cap', 'Maximum daily profit', Math.max(0, safe(context.dailyGrossProfit)), maxDay, 'Daily profit cap based on original account size'));
  }
  if (rules.minTradingDays != null) {
    results.push({
      key: 'minimum-days', label: 'Minimum trading days', used: snapshot.tradingDays,
      limit: rules.minTradingDays, percent: rules.minTradingDays ? snapshot.tradingDays / rules.minTradingDays * 100 : null,
      status: snapshot.tradingDays >= rules.minTradingDays ? 'pass' : 'warning',
      message: 'Completed trading days toward the minimum',
    });
  }
  if (rules.maxTradingDays != null) {
    results.push({
      key: 'maximum-days', label: 'Maximum trading days', used: snapshot.tradingDays,
      limit: rules.maxTradingDays, percent: rules.maxTradingDays ? snapshot.tradingDays / rules.maxTradingDays * 100 : null,
      status: snapshot.tradingDays > rules.maxTradingDays ? 'breach' : 'pass',
      message: 'Completed trading days allowed',
    });
  }
  return results;
}
export function summarizeRuleStatus(results: RuleResult[]) {
  return results.some(item => item.status === 'breach') ? 'breach'
    : results.some(item => item.status === 'warning') ? 'warning'
    : results.length > 0 && results.every(item => item.status === 'pass') ? 'pass' : 'unavailable';
}
