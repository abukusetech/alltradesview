import { describe, expect, it } from 'vitest';
import { calculateChallengeProgress, calculateDailyProfitCap, calculatePayoutCycleConsistency, groupDailyNetPnl, payoutCycleTrades } from './propFirmMetrics';

describe('instant payout-cycle consistency', () => {
  it('calculates a 20% score from the documented example', () => {
    const result = calculatePayoutCycleConsistency(
      [100, 150, 200, 150, 150, 150, 100].map((netPnl, index) => ({ date: `2026-01-0${index + 1}`, netPnl })),
      20,
    );
    expect(result.totalNetProfit).toBe(1000);
    expect(result.bestWinningDay).toBe(200);
    expect(result.scorePercent).toBe(20);
    expect(result.passes).toBe(true);
  });

  it('includes losing days in total net profit and raises the score', () => {
    const result = calculatePayoutCycleConsistency(
      [{ date: '2026-01-01', netPnl: 200 }, { date: '2026-01-02', netPnl: -100 }, { date: '2026-01-03', netPnl: 400 }],
      20,
    );
    expect(result.totalNetProfit).toBe(500);
    expect(result.bestWinningDay).toBe(400);
    expect(result.scorePercent).toBe(80);
    expect(result.passes).toBe(false);
  });

  it('does not invent a score when cycle net profit is zero or negative', () => {
    expect(calculatePayoutCycleConsistency([{ date: 'x', netPnl: -50 }], 20).scorePercent).toBeNull();
  });

  it('groups trades by the configured trading timezone', () => {
    const grouped = groupDailyNetPnl([
      { opened_at: '2026-01-01T23:30:00Z', closed_at: '2026-01-02T00:30:00Z', net_pnl: 25 },
      { opened_at: '2026-01-02T02:00:00Z', closed_at: '2026-01-02T03:00:00Z', net_pnl: -5 },
    ], 'Africa/Nairobi');
    expect(grouped).toEqual([{ date: '2026-01-02', netPnl: 20 }]);
  });

  it('starts a fresh cycle after the latest paid payout', () => {
    const rows = [
      { opened_at: '2026-01-01T10:00:00Z' },
      { opened_at: '2026-01-04T10:00:00Z' },
      { opened_at: '2026-01-06T10:00:00Z' },
    ];
    const result = payoutCycleTrades(rows, ['2026-01-03T12:00:00Z', '2026-01-05T12:00:00Z']);
    expect(result.cycleStart).toBe('2026-01-05T12:00:00Z');
    expect(result.trades).toHaveLength(1);
  });
});


describe('prop firm challenge progress', () => {
  it('counts distinct trading days and profit only from the active challenge start', () => {
    const result = calculateChallengeProgress([
      { opened_at: '2026-02-01T09:00:00Z', closed_at: '2026-02-01T10:00:00Z', net_pnl: 500 },
      { opened_at: '2026-02-10T09:00:00Z', closed_at: '2026-02-10T10:00:00Z', net_pnl: 400 },
      { opened_at: '2026-02-10T11:00:00Z', closed_at: '2026-02-10T12:00:00Z', net_pnl: -100 },
      { opened_at: '2026-02-11T09:00:00Z', closed_at: '2026-02-11T10:00:00Z', net_pnl: 200 },
    ], '2026-02-10T00:00:00Z', 10000, 5, 3, 5, 'Africa/Nairobi');

    expect(result.netPnl).toBe(500);
    expect(result.targetAmount).toBe(500);
    expect(result.targetProgressPercent).toBe(100);
    expect(result.tradingDays).toBe(2);
    expect(result.minimumDaysMet).toBe(false);
    expect(result.maximumDaysExceeded).toBe(false);
  });

  it('does not claim a maximum-days violation until the configured count is exceeded', () => {
    const result = calculateChallengeProgress([
      { opened_at: '2026-02-10T09:00:00Z', net_pnl: 10 },
      { opened_at: '2026-02-11T09:00:00Z', net_pnl: 10 },
    ], null, 5000, null, 1, 2);

    expect(result.tradingDays).toBe(2);
    expect(result.minimumDaysMet).toBe(true);
    expect(result.maximumDaysExceeded).toBe(false);
    expect(result.targetProgressPercent).toBeNull();
  });
});

describe('daily profit cap', () => {
  it('calculates the account-size cap and flags an exceeded positive daily result', () => {
    expect(calculateDailyProfitCap(250, 10000, 2)).toEqual({
      capAmount: 200,
      dailyProfit: 250,
      usagePercent: 125,
      exceeded: true,
    });
  });

  it('does not treat a losing day as positive profit-cap usage', () => {
    expect(calculateDailyProfitCap(-150, 10000, 2)).toEqual({
      capAmount: 200,
      dailyProfit: 0,
      usagePercent: 0,
      exceeded: false,
    });
  });
});
