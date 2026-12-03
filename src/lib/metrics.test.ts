import { describe, expect, it } from 'vitest';
import { summarizeTrades } from './metrics';

describe('summarizeTrades', () => {
  it('returns empty values when no trades exist', () => {
    expect(summarizeTrades([])).toEqual({
      closed: 0,
      wins: 0,
      losses: 0,
      winRate: null,
      netPnl: 0,
      profitFactor: null,
      averageR: null,
    });
  });

  it('calculates results from closed trades with recorded P&L', () => {
    const result = summarizeTrades([
      { status: 'closed', net_pnl: 150, r_multiple: 1.5 },
      { status: 'closed', net_pnl: -100, r_multiple: -1 },
      { status: 'open', net_pnl: null, r_multiple: null },
    ]);
    expect(result.closed).toBe(2);
    expect(result.wins).toBe(1);
    expect(result.losses).toBe(1);
    expect(result.winRate).toBe(50);
    expect(result.netPnl).toBe(50);
    expect(result.profitFactor).toBe(1.5);
    expect(result.averageR).toBe(0.25);
  });

  it('does not treat missing R multiples as zero', () => {
    const result = summarizeTrades([
      { status: 'closed', net_pnl: 10, r_multiple: null },
      { status: 'closed', net_pnl: -5, r_multiple: 2 },
    ]);
    expect(result.averageR).toBe(2);
  });

  it('does not include open or unreported P&L trades in closed performance', () => {
    const result = summarizeTrades([
      { status: 'open', net_pnl: 25, r_multiple: 1 },
      { status: 'closed', net_pnl: null, r_multiple: 2 },
      { status: 'closed', net_pnl: 20, r_multiple: 1 },
    ]);
    expect(result.closed).toBe(1);
    expect(result.netPnl).toBe(20);
    expect(result.winRate).toBe(100);
  });
});
