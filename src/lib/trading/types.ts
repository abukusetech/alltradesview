export type DrawdownType = 'static' | 'trailing';
export type DrawdownBasis = 'balance' | 'equity';
export type PropFirmAccountRules = {
  accountSize: number;
  dailyLossLimit: number | null;
  dailyLossLimitType?: 'amount' | 'percent';
  maxLossLimit: number | null;
  maxLossLimitType?: 'amount' | 'percent';
  drawdownType: DrawdownType;
  drawdownBasis: DrawdownBasis;
  trailingDrawdownAmount?: number | null;
  consistencyRulePercent?: number | null;
  consistencyBasis?: 'net_profit' | 'gross_profit';
  maxDailyProfitPercent?: number | null;
  minTradingDays?: number | null;
  maxTradingDays?: number | null;
};
export type EquityPoint = { at: string; balance: number; equity: number };
export type RuleSnapshot = {
  balance: number; equity: number; highWatermark: number;
  dayStartBalance: number; dayStartEquity: number; tradingDays: number;
};
export type RuleContext = {
  rules: PropFirmAccountRules;
  snapshot: RuleSnapshot;
  dailyNetPnl: number;
  dailyGrossProfit: number;
  cycleNetProfit: number;
  bestWinningDay: number;
  payoutCycleDays: number[];
};
export type RuleStatus = 'pass' | 'warning' | 'breach' | 'unavailable';
export type RuleResult = { key: string; label: string; status: RuleStatus; used: number | null; limit: number | null; percent: number | null; message: string };
