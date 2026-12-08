import { useMemo, useState } from 'react';
import type { TradeAttachment } from '../lib/trading/attachments';
import { dateKeyInTimezone } from '../lib/trading/dates';
type Trade = { id: string; symbol: string; opened_at: string; setup_name: string | null };
type Props = { attachments: TradeAttachment[]; trades: Trade[]; accountId: string; timezone:string };
export default function TradeGalleryBrowser({ attachments, trades, timezone }: Props) {
  const [query,setQuery]=useState('');
  const [role,setRole]=useState('all');
  const rows=useMemo(()=>attachments.filter(item=>{
    const trade=trades.find(t=>t.id===item.trade_id);
    return Boolean(trade&&item.signed_url&&(!query||trade.symbol.toLowerCase().includes(query.toLowerCase())||item.file_name.toLowerCase().includes(query.toLowerCase()))&&(role==='all'||item.role===role));
  }).sort((a,b)=>a.sort_order-b.sort_order||b.created_at.localeCompare(a.created_at)),[attachments,trades,query,role]);
  return <section className="panel trade-gallery-browser">
    <div className="panel-header"><div><h2>Trade screenshot gallery</h2><p>Private visual evidence attached to trades in the selected account</p></div><span className="gallery-count">{rows.length} images</span></div>
    <div className="table-toolbar"><input aria-label="Search gallery" placeholder="Search symbol or filename" value={query} onChange={e=>setQuery(e.target.value)}/><select aria-label="Filter screenshot stage" value={role} onChange={e=>setRole(e.target.value)}><option value="all">All stages</option><option value="before">Before entry</option><option value="during">During trade</option><option value="after">After exit</option><option value="general">General</option></select></div>
    {rows.length?<div className="trade-gallery-grid">{rows.map(item=>{const trade=trades.find(t=>t.id===item.trade_id)!;return <article key={item.id}><a href={item.signed_url} target="_blank" rel="noreferrer"><img src={item.signed_url} alt={item.caption||item.file_name}/></a><div><b>{trade.symbol}</b><span>{item.role.replace('_',' ')} · {dateKeyInTimezone(trade.opened_at,timezone)}</span><small>{item.caption||item.file_name}</small></div></article>;})}</div>:<div className="table-empty"><b>No screenshots found</b><p>Upload screenshots from the trade journal to build your visual trade history.</p></div>}
  </section>;
}
