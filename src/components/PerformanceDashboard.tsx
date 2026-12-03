import { useMemo } from 'react';

type Trade = {
 id:string; symbol:string; status:string; opened_at:string; closed_at?:string|null;
 net_pnl:number|null; gross_pnl?:number|null; commission?:number|null; swap?:number|null;
 r_multiple:number|null; realized_r?:number|null; planned_rr?:number|null;
 risk_pips?:number|null; net_pips?:number|null; duration_hours?:number|null;
 setup_name:string|null; session_name?:string|null; plan_followed?:boolean|null;
 emotion_tag?:string|null; account_balance_after?:number|null;
};
type Cashflow = {transaction_type:string;amount:number;occurred_at:string};
type Props = {trades:Trade[];cashflows:Cashflow[];startingBalance:number;currency:string};

const fmt=(n:number,currency:string)=>new Intl.NumberFormat(undefined,{style:'currency',currency,maximumFractionDigits:2}).format(n);
const pct=(n:number)=>`${n.toFixed(1)}%`;
const avg=(values:number[])=>values.length?values.reduce((a,b)=>a+b,0)/values.length:0;
const signed=(n:number)=>n>0?'+':'';

function MiniTable({title,rows}:{title:string;rows:{name:string;trades:number;winRate:number;net:number;r:number}[]}){
 return <section className="perf-table-card"><h3>{title}</h3><div className="perf-table-scroll"><table><thead><tr><th>{title.includes('Emotion')?'Emotion state':title.includes('Session')?'Session':'Setup tag'}</th><th>Trades</th><th>Win rate</th><th>Net P&amp;L</th><th>Avg R</th></tr></thead><tbody>{rows.length?rows.map(row=><tr key={row.name}><td>{row.name}</td><td>{row.trades}</td><td>{pct(row.winRate)}</td><td className={row.net>=0?'positive':'negative'}>{row.net<0?'−':''}{Math.abs(row.net).toFixed(2)}</td><td>{row.r.toFixed(2)}R</td></tr>):<tr><td colSpan={5}>No closed-trade data yet</td></tr>}</tbody></table></div></section>;
}

export default function PerformanceDashboard({trades,cashflows,startingBalance,currency}:Props){
 const closed=useMemo(()=>trades.filter(t=>t.status==='closed'&&t.net_pnl!==null),[trades]);
 const stats=useMemo(()=>{
  const wins=closed.filter(t=>(t.net_pnl??0)>0),losses=closed.filter(t=>(t.net_pnl??0)<0);
  const net=closed.reduce((s,t)=>s+(t.net_pnl??0),0);
  const grossWins=wins.reduce((s,t)=>s+(t.net_pnl??0),0);
  const grossLoss=Math.abs(losses.reduce((s,t)=>s+(t.net_pnl??0),0));
  const r=closed.map(t=>t.realized_r??t.r_multiple).filter((v):v is number=>v!==null&&v!==undefined);
  const planned=closed.map(t=>t.planned_rr).filter((v):v is number=>v!==null&&v!==undefined);
  const durations=closed.map(t=>t.duration_hours).filter((v):v is number=>v!==null&&v!==undefined);
  const adherence=closed.filter(t=>t.plan_followed!==null&&t.plan_followed!==undefined);
  const fees=closed.reduce((s,t)=>s+Number(t.commission||0)+Number(t.swap||0),0);
  const pips=closed.map(t=>t.net_pips).filter((v):v is number=>v!==null&&v!==undefined).reduce((s,v)=>s+v,0);
  const netCash=cashflows.reduce((s,t)=>s+(['deposit','income'].includes(t.transaction_type)?t.amount:-(['withdrawal','expense','fee','commission'].includes(t.transaction_type)?t.amount:0)),0);
  return {wins,losses,net,grossWins,grossLoss,profitFactor:grossLoss?grossWins/grossLoss:null,expectancy:closed.length?net/closed.length:0,avgR:avg(r),avgPlanned:avg(planned),avgDuration:avg(durations),adherence:adherence.length?adherence.filter(t=>t.plan_followed).length/adherence.length*100:null,fees,pips,netCash,balance:startingBalance+netCash+net,averageWin:avg(wins.map(t=>t.net_pnl??0)),averageLoss:avg(losses.map(t=>t.net_pnl??0)),largestWin:wins.length?Math.max(...wins.map(t=>t.net_pnl??0)):0,largestLoss:losses.length?Math.min(...losses.map(t=>t.net_pnl??0)):0};
 },[closed,cashflows,startingBalance]);
 const group=(key:(t:Trade)=>string)=>{const map=new Map<string,Trade[]>();closed.forEach(t=>{const name=key(t)||'Uncategorised';map.set(name,[...(map.get(name)||[]),t]);});return [...map.entries()].map(([name,items])=>{const net=items.reduce((s,t)=>s+(t.net_pnl??0),0);const wins=items.filter(t=>(t.net_pnl??0)>0).length;const rs=items.map(t=>t.realized_r??t.r_multiple).filter((v):v is number=>v!==null&&v!==undefined);return {name,trades:items.length,winRate:items.length?wins/items.length*100:0,net,r:avg(rs)};}).sort((a,b)=>b.net-a.net);};
 const setups=group(t=>t.setup_name||'Uncategorised');
 const sessions=group(t=>t.session_name||'Unassigned');
 const emotions=group(t=>t.emotion_tag||'Not tagged');
 const equity=useMemo(()=>[...closed].sort((a,b)=>new Date(a.closed_at||a.opened_at).getTime()-new Date(b.closed_at||b.opened_at).getTime()).reduce((points,t)=>{const prev=points.length?points[points.length-1].value:startingBalance;const value=t.account_balance_after??prev+(t.net_pnl??0);points.push({label:new Date(t.closed_at||t.opened_at).toLocaleDateString(),value});return points;},[{label:'Start',value:startingBalance}]),[closed,startingBalance]);
 const min=Math.min(...equity.map(p=>p.value),startingBalance),max=Math.max(...equity.map(p=>p.value),startingBalance),range=max-min||1;
 const line=equity.map((p,i)=>`${equity.length===1?0:i/(equity.length-1)*100},${100-(p.value-min)/range*88-6}`).join(' ');
 const bars=useMemo(()=>setups.slice(0,8),[setups]);
 const barMax=Math.max(1,...bars.map(x=>Math.abs(x.net)));
 const metricItems=[
  ['Starting balance',fmt(startingBalance,currency)],['Current balance',fmt(stats.balance,currency)],['Net profit',fmt(stats.net,currency)],['Account return',pct(startingBalance?stats.net/startingBalance*100:0)],['Total closed trades',String(closed.length)],
  ['Average win',fmt(stats.averageWin,currency)],['Average loss',fmt(stats.averageLoss,currency)],['Largest win',fmt(stats.largestWin,currency)],['Largest loss',fmt(stats.largestLoss,currency)],
  ['Win rate',pct(closed.length?stats.wins.length/closed.length*100:0)],['Profit factor',stats.profitFactor===null?'—':stats.profitFactor.toFixed(2)],['Expectancy / trade',fmt(stats.expectancy,currency)],['Avg realized R',stats.avgR.toFixed(2)+'R'],['Rule adherence',stats.adherence===null?'—':pct(stats.adherence)],
  ['Avg planned R:R',stats.avgPlanned.toFixed(2)+'R'],['Avg hold time',stats.avgDuration.toFixed(1)+' hrs'],['Total fees & swaps',fmt(-stats.fees,currency)],['Net pips captured',signed(stats.pips)+stats.pips.toFixed(1)]
 ];
 return <div className="performance-dashboard">
  <div className="perf-intro"><div><span className="eyebrow">TRADE LOG · AUTOMATED ANALYTICS</span><p>Metrics update from closed trades in the selected account or testing workspace.</p></div><span className="perf-trade-count">{closed.length} closed trades</span></div>
  <div className="perf-kpi-grid">{metricItems.map(([label,value])=><article className="perf-kpi" key={label}><span>{label}</span><strong>{value}</strong></article>)}</div>
  <div className="perf-chart-grid">
   <section className="perf-chart-card"><div className="perf-card-heading"><div><h3>Account equity curve</h3><p>Starting balance through each closed trade</p></div><strong>{fmt(stats.balance,currency)}</strong></div>{closed.length?<svg className="perf-equity-svg" viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="Account equity curve"><line x1="0" y1="94" x2="100" y2="94" stroke="currentColor" opacity=".14"/><line x1="0" y1="50" x2="100" y2="50" stroke="currentColor" opacity=".10"/><polyline points={line} fill="none" stroke="#8b6bd1" strokeWidth="1.8" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round"/>{equity.map((p,i)=><circle key={i} cx={equity.length===1?0:i/(equity.length-1)*100} cy={100-(p.value-min)/range*88-6} r="1.3" fill="#8b6bd1"/>)}</svg>:<div className="perf-empty">Your equity curve will appear after you record closed trades.</div>}<div className="perf-chart-foot"><span>Start {fmt(startingBalance,currency)}</span><span>Current {fmt(stats.balance,currency)}</span></div></section>
   <section className="perf-chart-card"><div className="perf-card-heading"><div><h3>Net P&amp;L by strategy setup</h3><p>Closed trades grouped by setup</p></div></div>{bars.length?<div className="perf-bars">{bars.map(item=><div className="perf-bar-row" key={item.name}><span title={item.name}>{item.name}</span><div className="perf-bar-track"><div className={item.net<0?'perf-bar negative-bar':'perf-bar'} style={{width:`${Math.max(2,Math.abs(item.net)/barMax*100)}%`}}/></div><b className={item.net<0?'negative':'positive'}>{fmt(item.net,currency)}</b></div>)}</div>:<div className="perf-empty">Strategy setup results will appear after closed trades are recorded.</div>}</section>
  </div>
  <div className="perf-breakdown-grid"><MiniTable title="Performance by strategy setup" rows={setups}/><MiniTable title="Performance by trading session" rows={sessions}/><MiniTable title="Psychology & emotion impact" rows={emotions}/></div>
 </div>;
}
