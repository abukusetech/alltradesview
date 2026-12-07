import { describe, expect, it } from 'vitest';
import { calculatePayoutCycleConsistency, groupDailyNetPnl, payoutCycleTrades } from './propFirmMetrics';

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
