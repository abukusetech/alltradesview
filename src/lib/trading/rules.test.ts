import { describe, expect, it } from 'vitest';
import { evaluatePropFirmRules } from './rules';
import type { RuleContext } from './types';
const context=(overrides:Partial<RuleContext>={}):RuleContext=>({
 rules:{accountSize:10000,dailyLossLimit:5,dailyLossLimitType:'percent',maxLossLimit:10,maxLossLimitType:'percent',drawdownType:'static',drawdownBasis:'balance',consistencyRulePercent:20},
 snapshot:{balance:10000,equity:10000,highWatermark:10000,dayStartBalance:10000,dayStartEquity:10000,tradingDays:7},
 dailyNetPnl:0,dailyGrossProfit:0,cycleNetProfit:1000,bestWinningDay:200,payoutCycleDays:[100,150,200,150,150,150,100],
 ...overrides
});
describe('Prop Firm rule engine',()=>{
 it('passes the Instant consistency example at exactly 20%',()=>{expect(evaluatePropFirmRules(context()).find(r=>r.key==='consistency')?.status).toBe('pass');});
 it('includes losing days in net-profit denominator',()=>{const result=evaluatePropFirmRules(context({cycleNetProfit:800,bestWinningDay:200})).find(r=>r.key==='consistency');expect(result?.used).toBe(25);expect(result?.status).toBe('warning');});
 it('uses high-watermark drawdown for trailing rules',()=>{const results=evaluatePropFirmRules(context({rules:{accountSize:10000,dailyLossLimit:5,maxLossLimit:10,drawdownType:'trailing',drawdownBasis:'balance',trailingDrawdownAmount:1000},snapshot:{balance:8900,equity:8900,highWatermark:11000,dayStartBalance:10000,dayStartEquity:10000,tradingDays:4}}));const drawdown=results.find(r=>r.key==='overall-drawdown');expect(drawdown?.used).toBe(2100);expect(drawdown?.limit).toBe(1000);expect(drawdown?.status).toBe('breach');});
 it('calculates percentage daily loss from start-of-day balance',()=>{const result=evaluatePropFirmRules(context({snapshot:{balance:9400,equity:9400,highWatermark:10000,dayStartBalance:10000,dayStartEquity:10000,tradingDays:1}})).find(r=>r.key==='daily-loss');expect(result?.used).toBe(600);expect(result?.limit).toBe(500);expect(result?.status).toBe('breach');});
});
