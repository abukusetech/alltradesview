import { useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { Activity, CalendarDays, ChartNoAxesCombined, ShieldCheck, Target } from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { TradeAttachment } from '../lib/trading/attachments';

type Trade = {
  id: string; symbol: string; direction: string; status: string;
  opened_at: string; closed_at?: string | null; net_pnl: number | null; volume_lots: number;
  risk_amount?: number | null; risk_percent?: number | null;
  setup_name?: string | null; session_name?: string | null;
  plan_followed?: boolean | null; emotion_tag?: string | null; mistakes?: string[];
};
type Review = { id: string; what_went_well: string | null; mistakes: string | null; psychology_state: string | null };
type Props = {
  trades: Trade[]; attachments: TradeAttachment[]; accountId: string; accountName: string; currency: string;
  startingBalance: number; timezone: string; userId: string;
};

const cash = (value: number, currency: string) =>
  new Intl.NumberFormat(undefined, { style: 'currency', currency, maximumFractionDigits: 2 }).format(value);
const localDateKey = (stamp: string, timezone: string) => {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: timezone || 'UTC', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(stamp));
  } catch {
    return new Date(stamp).toISOString().slice(0, 10);
  }
};

export default function DailyAnalysis({ trades, attachments, accountId, accountName, currency, startingBalance, timezone, userId }: Props) {
  const [date, setDate] = useState(() => localDateKey(new Date().toISOString(), timezone));
  const [review, setReview] = useState<Review | null>(null);
  const [wentWell, setWentWell] = useState('');
  const [mistakes, setMistakes] = useState('');
  const [psychology, setPsychology] = useState('');
  const [saving, setSaving] = useState(false);
  const [loadingReview, setLoadingReview] = useState(false);
  const [message, setMessage] = useState('');

  const closed = useMemo(() => trades.filter(t => t.status === 'closed' && t.net_pnl !== null), [trades]);
  const dayTrades = useMemo(() => closed.filter(t => localDateKey(t.closed_at || t.opened_at, timezone) === date)
    .sort((a, b) => new Date(a.closed_at || a.opened_at).getTime() - new Date(b.closed_at || b.opened_at).getTime()), [closed, date, timezone]);
  const dayTradeIds = useMemo(() => new Set(dayTrades.map(trade => trade.id)), [dayTrades]);
  const dayImages = useMemo(() => attachments.filter(item => item.trade_id && dayTradeIds.has(item.trade_id) && item.signed_url && item.content_type?.startsWith('image/')).sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0) || a.created_at.localeCompare(b.created_at)), [attachments, dayTradeIds]);

  const stats = useMemo(() => {
    const pnl = dayTrades.reduce((sum, trade) => sum + Number(trade.net_pnl || 0), 0);
    const wins = dayTrades.filter(t => Number(t.net_pnl || 0) > 0).length;
    const losses = dayTrades.filter(t => Number(t.net_pnl || 0) < 0).length;
    const breakeven = dayTrades.length - wins - losses;
    const prior = closed.filter(t => localDateKey(t.closed_at || t.opened_at, timezone) < date)
      .reduce((sum, t) => sum + Number(t.net_pnl || 0), 0);
    let equity = startingBalance + prior;
    let peak = equity;
    let maxDrawdown = 0;
    const path = [{ label: 'Start', equity, drawdown: 0 }];
    for (const trade of dayTrades) {
      equity += Number(trade.net_pnl || 0);
      peak = Math.max(peak, equity);
      const drawdown = Math.max(0, peak - equity);
      maxDrawdown = Math.max(maxDrawdown, drawdown);
      path.push({ label: new Date(trade.closed_at || trade.opened_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), equity, drawdown });
    }
    const bestTrade = dayTrades.reduce<Trade | null>((best, trade) => !best || Number(trade.net_pnl || 0) > Number(best.net_pnl || 0) ? trade : best, null);
    const worstTrade = dayTrades.reduce<Trade | null>((worst, trade) => !worst || Number(trade.net_pnl || 0) < Number(worst.net_pnl || 0) ? trade : worst, null);
    const riskValues = dayTrades.map(t => t.risk_amount).filter((v): v is number => v !== null && v !== undefined);
    const grossProfit = dayTrades.filter(t => Number(t.net_pnl || 0) > 0).reduce((sum,t) => sum + Number(t.net_pnl || 0), 0);
    const grossLoss = Math.abs(dayTrades.filter(t => Number(t.net_pnl || 0) < 0).reduce((sum,t) => sum + Number(t.net_pnl || 0), 0));
    const profitFactor = grossLoss > 0 ? grossProfit / grossLoss : grossProfit > 0 ? null : 0;
    const volumeLots = dayTrades.reduce((sum,t) => sum + Number(t.volume_lots || 0), 0);
    const followed = dayTrades.filter(t => t.plan_followed !== null && t.plan_followed !== undefined);
    const adherence = followed.length ? followed.filter(t => t.plan_followed).length / followed.length * 100 : null;
    return { pnl, wins, losses, breakeven, winRate: dayTrades.length ? wins / dayTrades.length * 100 : null, startEquity: startingBalance + prior, endEquity: equity, maxDrawdown, path, bestTrade, worstTrade, riskTotal: riskValues.reduce((sum, value) => sum + value, 0), profitFactor, volumeLots, adherence };
  }, [dayTrades, closed, date, startingBalance, timezone]);

  useEffect(() => {
    let active = true;
    setReview(null);
    setWentWell('');
    setMistakes('');
    setPsychology('');
    setMessage('');
    if (!supabase || !userId || !accountId) {
      setLoadingReview(false);
      return;
    }
    setLoadingReview(true);
    supabase.from('daily_reviews').select('id,what_went_well,mistakes,psychology_state')
      .eq('trading_account_id', accountId).eq('review_date', date).maybeSingle()
      .then(({ data, error }) => {
        if (!active) return;
        setLoadingReview(false);
        if (error) { setMessage(error.message); return; }
        const row = data as Review | null;
        setReview(row);
        setWentWell(row?.what_went_well || '');
        setMistakes(row?.mistakes || '');
        setPsychology(row?.psychology_state || '');
      });
    return () => { active = false; };
  }, [accountId, date, userId]);

  async function saveReview() {
    if (!supabase || !userId || !accountId) return;
    setSaving(true); setMessage('');
    const payload = { user_id: userId, trading_account_id: accountId, review_date: date, what_went_well: wentWell.trim() || null, mistakes: mistakes.trim() || null, psychology_state: psychology.trim() || null };
    const result = review
      ? await supabase.from('daily_reviews').update(payload).eq('id', review.id).select('id,what_went_well,mistakes,psychology_state').single()
      : await supabase.from('daily_reviews').insert(payload).select('id,what_went_well,mistakes,psychology_state').single();
    if (result.error) setMessage(result.error.message);
    else { setReview(result.data as Review); setMessage('Daily review saved.'); }
    setSaving(false);
  }

  const maxEquity = Math.max(...stats.path.map(p => p.equity));
  const minEquity = Math.min(...stats.path.map(p => p.equity));
  const span = maxEquity - minEquity || 1;
  const points = stats.path.map((p, i) => `${stats.path.length === 1 ? 50 : i / (stats.path.length - 1) * 100},${92 - (p.equity - minEquity) / span * 80}`).join(' ');

  return <div className="daily-analysis">
    <div className="calendar-toolbar">
      <div><span className="eyebrow">TRADING REVIEW</span><h2>Daily analysis</h2><p>{accountName} · Day boundary: {timezone || 'UTC'}</p></div>
      <label className="daily-date-control"><CalendarDays size={16}/><input type="date" value={date} onChange={e => setDate(e.target.value)}/></label>
    </div>
    <div className="metric-grid">
      <Metric label="Net daily P&L" value={cash(stats.pnl, currency)} detail={`${dayTrades.length} closed trades`} icon={<Activity/>}/>
      <Metric label="Win rate" value={stats.winRate === null ? '—' : stats.winRate.toFixed(1) + '%'} detail={`${stats.wins} wins · ${stats.losses} losses · ${stats.breakeven} breakeven`} icon={<Target/>}/>
      <Metric label="Maximum recorded drawdown" value={cash(stats.maxDrawdown, currency)} detail="Peak-to-trough across recorded trade closes" icon={<ShieldCheck/>}/>
      <Metric label="Profit factor" value={stats.profitFactor === null ? '∞' : stats.profitFactor.toFixed(2)} detail="Gross profit divided by absolute gross loss" icon={<ChartNoAxesCombined/>}/>
      <Metric label="Volume" value={stats.volumeLots.toFixed(2)+' lots'} detail="Total closed volume for this day" icon={<Activity/>}/>
      <Metric label="Plan adherence" value={stats.adherence === null ? '—' : stats.adherence.toFixed(1) + '%'} detail="Trades with an execution-plan response" icon={<CalendarDays/>}/>
    </div>
    <section className="panel">
      <div className="panel-header"><div><h2>Daily account path</h2><p>Recorded close-to-close equity path. This is not tick-level broker equity or a live intraday feed.</p></div></div>
      <div className="metric-grid">
        <Metric label="Starting estimated equity" value={cash(stats.startEquity, currency)} detail="Starting balance plus prior recorded closed P&L" icon={<Activity/>}/>
        <Metric label="Ending estimated equity" value={cash(stats.endEquity, currency)} detail="After this day's closed trades" icon={<Activity/>}/>
        <Metric label="Recorded risk amount" value={cash(stats.riskTotal, currency)} detail="Sum of risk amounts entered on trades" icon={<ShieldCheck/>}/>
        <Metric label="Best / worst trade" value={stats.bestTrade && stats.worstTrade ? `${cash(Number(stats.bestTrade.net_pnl || 0), currency)} / ${cash(Number(stats.worstTrade.net_pnl || 0), currency)}` : '—'} detail="Best and worst closed trade" icon={<Target/>}/>
      </div>
      {dayTrades.length ? <div className="overview-trend-chart"><svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="Recorded daily equity path"><line x1="0" y1="92" x2="100" y2="92" stroke="currentColor" opacity=".16"/><polyline points={points} fill="none" stroke="#8b6bd1" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round"/></svg></div> : <div className="table-empty"><b>No closed trades for this date</b><p>Choose another date or record a trade to populate this analysis.</p></div>}
    </section>
    <section className="panel">
      <div className="panel-header"><div><h2>Trades for {date}</h2><p>All figures use saved trade records for the selected account.</p></div><b>{dayTrades.length} trades</b></div>
      {dayTrades.length ? <div className="table-wrap"><table><thead><tr><th>Time</th><th>Pair</th><th>Direction</th><th>Session</th><th>Setup</th><th>Net P&L</th><th>Emotion</th><th>Plan</th><th>Mistakes</th></tr></thead><tbody>{dayTrades.map(t=><tr key={t.id}><td>{new Date(t.closed_at || t.opened_at).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}</td><td>{t.symbol}</td><td>{t.direction}</td><td>{t.session_name || '—'}</td><td>{t.setup_name || '—'}</td><td>{cash(Number(t.net_pnl || 0), currency)}</td><td>{t.emotion_tag || '—'}</td><td>{t.plan_followed === null || t.plan_followed === undefined ? '—' : t.plan_followed ? 'Followed' : 'Not followed'}</td><td>{(t.mistakes || []).join(', ') || '—'}</td></tr>)}</tbody></table></div> : <div className="table-empty"><b>No trades recorded</b><p>Daily performance will appear here after trades are saved.</p></div>}
    </section>
    <section className="panel">
      <div className="panel-header"><div><h2>Trade images for {date}</h2><p>Chart screenshots attached to trades closed on this selected day.</p></div><b>{dayImages.length} images</b></div>
      {dayImages.length ? <div className="trade-attachment-gallery">{dayImages.map(item => {
        const trade = dayTrades.find(candidate => candidate.id === item.trade_id);
        return <a className="trade-attachment-item" key={item.id} href={item.signed_url} target="_blank" rel="noreferrer">
          <img src={item.signed_url} alt={item.caption || item.file_name}/>
          <span>{trade?.symbol || 'Trade'} · {item.caption || item.file_name}</span>
        </a>;
      })}</div> : <div className="table-empty"><b>No trade images for this day</b><p>Attach chart screenshots to the day's trades in the trade journal. They will appear here automatically.</p></div>}
    </section>
    <section className="panel">
      <div className="panel-header"><div><h2>Daily review</h2><p>Save a reflection attached to this account and date.</p></div><button className="button button-primary" onClick={() => void saveReview()} disabled={saving || loadingReview}>{saving ? 'Saving…' : loadingReview ? 'Loading review…' : 'Save daily review'}</button></div>
      <div className="form-grid">
        <label className="full-field">What went well?<textarea rows={3} value={wentWell} onChange={e => setWentWell(e.target.value)} placeholder="Record good decisions and disciplined execution."/></label>
        <label className="full-field">Mistakes and improvements<textarea rows={3} value={mistakes} onChange={e => setMistakes(e.target.value)} placeholder="What should change in the next session?"/></label>
        <label className="full-field">Psychological state<textarea rows={2} value={psychology} onChange={e => setPsychology(e.target.value)} placeholder="Describe focus, patience, confidence, fear, or other emotions."/></label>
      </div>
      {message && <p className="form-hint" role="status">{message}</p>}
    </section>
  </div>;
}

function Metric({ label, value, detail, icon }: { label: string; value: string; detail: string; icon: ReactNode }) {
  return <div className="metric-card"><div className="metric-top"><span>{label}</span><div className="metric-icon">{icon}</div></div><strong>{value}</strong><small>{detail}</small></div>;
}
