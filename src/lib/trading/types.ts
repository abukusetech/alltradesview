export type DrawdownType = 'static' | 'trailing';
export type DrawdownBasis = 'balance' | 'equity';
export type LimitType = 'amount' | 'percent';
export type PropFirmAccountRules = {
  accountSize: number;
  dailyLossLimit: number | null;
  dailyLossLimitType?: LimitType;
  maxLossLimit: number | null;
  maxLossLimitType?: LimitType;
  drawdownType: DrawdownType;
  drawdownBasis: DrawdownBasis;
  trailingDrawdownAmount?: number | null;
  consistencyRulePercent?: number | null;
  consistencyBasis?: 'net_profit' | 'gross_profit';
  maxDailyProfitPercent?: number | null;
  minTradingDays?: number | null;
  maxTradingDays?: number | null;
};
export type EquityPoint = {
  timestamp: string;
  balance: number;
  equity: number;
  dailyNetPnl?: number;
  tradingDay?: string;
};
export type RuleSnapshot = {
  balance: number;
  equity: number;
  highWatermark: number;
  dayStartBalance: number;
  dayStartEquity: number;
  tradingDays: number;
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
export type RuleResult = {
  key: string;
  label: string;
  status: 'pass' | 'warning' | 'breach' | 'unavailable';
  used: number | null;
  limit: number | null;
  percent: number | null;
  message: string;
};
