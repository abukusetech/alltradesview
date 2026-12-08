import { useMemo, useState } from 'react';
import { downloadCsv, toCsv } from '../lib/trading/reports';
import { dateKeyInTimezone } from '../lib/trading/dates';
type Trade={id:string;symbol:string;direction:string;status:string;opened_at:string;closed_at?:string|null;entry_price:number;exit_price:number|null;volume_lots:number;net_pnl:number|null;setup_name:string|null;session_name:string|null};
type Props={trades:Trade[];currency:string;timezone:string};
export default function AdvancedReports({trades,currency,timezone}:Props){
 const today=dateKeyInTimezone(new Date(),timezone);
 const [from,setFrom]=useState(today.slice(0,8)+'01');
 const [to,setTo]=useState(today);
 const rows=useMemo(()=>trades.filter(t=>t.status==='closed'&&t.closed_at&&dateKeyInTimezone(t.closed_at,timezone)>=from&&dateKeyInTimezone(t.closed_at,timezone)<=to),[trades,timezone,from,to]);
 const pnl=rows.reduce((sum,t)=>sum+Number(t.net_pnl||0),0);
 const wins=rows.filter(t=>Number(t.net_pnl||0)>0).length;
 const losses=rows.filter(t=>Number(t.net_pnl||0)<0).length;
 const exportTrades=()=>downloadCsv('alltradesview-trades-'+from+'-to-'+to+'.csv',toCsv(rows as unknown as Record<string,unknown>[],[
  {key:'id',label:'Trade ID'},{key:'symbol',label:'Symbol'},{key:'direction',label:'Direction'},{key:'opened_at',label:'Opened'},{key:'closed_at',label:'Closed'},{key:'entry_price',label:'Entry'},{key:'exit_price',label:'Exit'},{key:'volume_lots',label:'Lots'},{key:'setup_name',label:'Strategy / Setup'},{key:'session_name',label:'Session'},{key:'net_pnl',label:'Net P&L'}
 ] as never));
 const daily=Object.values(rows.reduce<Record<string,{date:string;trades:number;wins:number;losses:number;net_pnl:number}>>((map,t)=>{const date=dateKeyInTimezone(t.closed_at!,timezone);const item=map[date]||{date,trades:0,wins:0,losses:0,net_pnl:0};item.trades++;item.net_pnl+=Number(t.net_pnl||0);if(Number(t.net_pnl||0)>0)item.wins++;if(Number(t.net_pnl||0)<0)item.losses++;map[date]=item;return map;},{})).sort((a,b)=>a.date.localeCompare(b.date));
 const exportDaily=()=>downloadCsv('alltradesview-daily-summary-'+from+'-to-'+to+'.csv',toCsv(daily as unknown as Record<string,unknown>[],[{key:'date',label:'Date'},{key:'trades',label:'Trades'},{key:'wins',label:'Wins'},{key:'losses',label:'Losses'},{key:'net_pnl',label:'Net P&L'}] as never));
 const fmt=(n:number)=>new Intl.NumberFormat(undefined,{style:'currency',currency,maximumFractionDigits:2}).format(n);
 return <section className="advanced-reports"><div className="page-heading"><div><span className="eyebrow">PERFORMANCE EXPORTS</span><h1>Advanced Reports</h1><p>Filter closed trades by your profile timezone and export clean CSV reports.</p></div><div className="heading-actions"><button className="button button-secondary" onClick={exportDaily} disabled={!daily.length}>Export daily summary</button><button className="button button-primary" onClick={exportTrades} disabled={!rows.length}>Export trades CSV</button></div></div>
 <section className="panel"><div className="form-grid"><label>From date<input type="date" value={from} max={to} onChange={e=>setFrom(e.target.value)}/></label><label>To date<input type="date" value={to} min={from} max={today} onChange={e=>setTo(e.target.value)}/></label></div></section>
 <div className="metric-grid"><article className="metric-card"><span>Net P&amp;L</span><strong className={pnl>=0?'positive':'negative'}>{fmt(pnl)}</strong><small>Selected period</small></article><article className="metric-card"><span>Closed trades</span><strong>{rows.length}</strong><small>Recorded exits</small></article><article className="metric-card"><span>Win rate</span><strong>{rows.length?Math.round(wins/rows.length*100):0}%</strong><small>{wins} wins · {losses} losses</small></article><article className="metric-card"><span>Daily records</span><strong>{daily.length}</strong><small>Days with closed trades</small></article></div>
 <section className="panel"><div className="panel-header"><div><h2>Daily performance summary</h2><p>Net results include winning and losing trades.</p></div></div>{daily.length?<div className="table-wrap"><table><thead><tr><th>Date</th><th>Trades</th><th>Wins</th><th>Losses</th><th>Net P&amp;L</th></tr></thead><tbody>{daily.map(day=><tr key={day.date}><td>{day.date}</td><td>{day.trades}</td><td>{day.wins}</td><td>{day.losses}</td><td className={day.net_pnl>=0?'positive':'negative'}>{fmt(day.net_pnl)}</td></tr>)}</tbody></table></div>:<div className="table-empty">No closed trades in this date range.</div>}</section></section>;
}
