import type { PropFirmAccountRules, RuleContext, RuleResult } from './types';

const safe = (value: number) => Number.isFinite(value) ? value : 0;
const limitValue = (value: number | null, kind: 'amount' | 'percent', base: number) =>
  value === null || !Number.isFinite(value) ? null : kind === 'percent' ? Math.max(0, base) * value / 100 : Math.max(0, value);
const result = (key: string, label: string, used: number | null, limit: number | null, message: string): RuleResult => {
  if (used === null || limit === null || limit <= 0) return { key, label, status: 'unavailable', used, limit, percent: null, message };
  const percent = used / limit * 100;
  return { key, label, status: used >= limit ? 'breach' : percent >= 80 ? 'warning' : 'pass', used, limit, percent, message };
};
export function evaluatePropFirmRules(context: RuleContext): RuleResult[] {
  const { rules, snapshot } = context;
  const dailyLimit = limitValue(rules.dailyLossLimit, rules.dailyLossLimitType || 'amount', snapshot.dayStartBalance);
  const overallLimit = limitValue(rules.maxLossLimit, rules.maxLossLimitType || 'amount', rules.accountSize);
  const staticFloor = rules.accountSize - (overallLimit ?? 0);
  const trailingFloor = rules.trailingDrawdownAmount != null
    ? snapshot.highWatermark - rules.trailingDrawdownAmount
    : snapshot.highWatermark - (overallLimit ?? 0);
  const drawdownFloor = rules.drawdownType === 'trailing' ? trailingFloor : staticFloor;
  const current = rules.drawdownBasis === 'equity' ? snapshot.equity : snapshot.balance;
  const dailyLoss = Math.max(0, (rules.drawdownBasis === 'equity' ? snapshot.dayStartEquity : snapshot.dayStartBalance) - current);
  const overallLoss = Math.max(0, rules.accountSize - current);
  const trailingLoss = Math.max(0, drawdownFloor - current);
  const results: RuleResult[] = [
    result('daily-loss', 'Daily loss limit', dailyLoss, dailyLimit, 'Loss measured from the start-of-day reference'),
    result('overall-drawdown', rules.drawdownType === 'trailing' ? 'Trailing drawdown' : 'Maximum loss limit',
      rules.drawdownType === 'trailing' ? trailingLoss : overallLoss, overallLimit, 'Drawdown is evaluated using the configured balance/equity basis'),
  ];
  const consistency = rules.consistencyRulePercent;
  if (consistency != null && consistency > 0) {
    const denominator = safe(context.cycleNetProfit);
    const score = denominator > 0 ? Math.max(0, context.bestWinningDay) / denominator * 100 : null;
    results.push({
      key: 'consistency', label: 'Payout-cycle consistency',
      status: score === null ? 'unavailable' : score > consistency ? 'warning' : 'pass',
      used: score, limit: consistency, percent: score === null ? null : score / consistency * 100,
      message: 'Largest positive net-profit day divided by total cycle net profit, including losing days',
    });
  }
  if (rules.maxDailyProfitPercent != null && rules.maxDailyProfitPercent > 0) {
    const maxDay = rules.accountSize * rules.maxDailyProfitPercent / 100;
    results.push(result('daily-profit-cap', 'Maximum daily profit', Math.max(0, context.dailyGrossProfit), maxDay, 'Daily profit cap based on original account size'));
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
    : results.every(item => item.status === 'pass') ? 'pass' : 'unavailable';
}
