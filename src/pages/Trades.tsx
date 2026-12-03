import { useEffect, useState, type FormEvent } from 'react';
import { Plus, RefreshCw, Search, Check, Trash2 } from 'lucide-react';
import { supabase } from '../lib/supabase';

type Trade = { id:string; symbol:string; direction:string; status:string; opened_at:string; entry_price:number; volume_lots:number; net_pnl:number|null };
type Account = { id:string; name:string; currency:string };

export function Trades() {
  const [rows,setRows]=useState<Trade[]>([]);
  const [accounts,setAccounts]=useState<Account[]>([]);
  const [accountId,setAccountId]=useState('');
  const [loading,setLoading]=useState(true);
  const [show,setShow]=useState(false);
  const [query,setQuery]=useState('');
  const [error,setError]=useState('');
  const [symbol,setSymbol]=useState('');
  const [direction,setDirection]=useState('long');
  const [entry,setEntry]=useState('');
  const [lots,setLots]=useState('0.01');
  const [opened,setOpened]=useState(new Date().toISOString().slice(0,16));

  async function load() {
    if(!supabase){setLoading(false);return;}
    setLoading(true);
    const [{data:accountData,error:accountError},{data:tradeData,error:tradeError}] = await Promise.all([
      supabase.from('trading_accounts').select('id,name,currency').eq('environment','personal').eq('is_archived',false).order('created_at'),
      supabase.from('trades').select('id,symbol,direction,status,opened_at,entry_price,volume_lots,net_pnl').eq('environment','personal').order('opened_at',{ascending:false})
    ]);
    if(accountError)setError(accountError.message);
    if(tradeError)setError(tradeError.message);
    const available=accountData??[];
    setAccounts(available);
    setAccountId(current=>available.some(a=>a.id===current)?current:(available[0]?.id??''));
    setRows(tradeData??[]);
    setLoading(false);
  }
  useEffect(()=>{void load();},[]);

  async function add(e:FormEvent) {
    e.preventDefault();
    if(!supabase||!accountId)return;
    setError('');
    const {data:{user}}=await supabase.auth.getUser();
    if(!user)return;
    const {error}=await supabase.from('trades').insert({
      user_id:user.id,environment:'personal',trading_account_id:accountId,
      symbol:symbol.trim().toUpperCase(),direction,status:'open',
      opened_at:new Date(opened).toISOString(),entry_price:Number(entry),volume_lots:Number(lots)
    });
    if(error){setError(error.message);return;}
    setShow(false);setSymbol('');setEntry('');await load();
  }
  async function closeTrade(trade:Trade) {
    if(!supabase)return;
    const exitInput=window.prompt('Enter the broker-reported exit price for '+trade.symbol);
    if(exitInput===null)return;
    const pnlInput=window.prompt('Enter the final net P&L in the trading account currency (after fees and swap). Do not estimate this value.');
    if(pnlInput===null)return;
    const exitPrice=Number(exitInput),netPnl=Number(pnlInput);
    if(!Number.isFinite(exitPrice)||exitPrice<=0||!Number.isFinite(netPnl)){setError('Enter a valid positive exit price and a valid net P&L amount.');return;}
    const {error}=await supabase.from('trades').update({status:'closed',closed_at:new Date().toISOString(),exit_price:exitPrice,net_pnl:netPnl}).eq('id',trade.id);
    if(error){setError(error.message);return;}
    await load();
  }
  async function deleteTrade(trade:Trade) {
    if(!supabase||!window.confirm('Delete this trade? Linked journal entries will be retained without the trade link, and attached files will be removed.'))return;
    const {error}=await supabase.from('trades').delete().eq('id',trade.id);
    if(error){setError(error.message);return;}
    await load();
  }

  async function createAccount() {
    if(!supabase)return;
    const {data:{user}}=await supabase.auth.getUser();
    if(!user)return;
    const name=window.prompt('Name this trading account','Personal Account');
    if(!name?.trim())return;
    const {error}=await supabase.from('trading_accounts').insert({user_id:user.id,environment:'personal',name:name.trim(),currency:'USD',is_default:accounts.length===0});
    if(error){setError(error.message);return;}
    await load();
  }
  const filtered=rows.filter(t=>t.symbol.toLowerCase().includes(query.toLowerCase()));
  return <>
    <div className="page-heading"><div><p className="eyebrow">PERSONAL TRADING</p><h1>Trade journal</h1><p className="muted">Record and review your trading decisions. This journal shows personal trading records only.</p></div><button className="primary-btn" onClick={()=>setShow(v=>!v)}><Plus size={17}/>Add trade</button></div>
    {error&&<p className="error banner-error">{error}</p>}
    <section className="panel">
      {accounts.length===0&&!loading&&<div className="account-notice"><div><strong>No trading account yet</strong><p className="muted">Create an account before recording trades.</p></div><button className="outline-btn" onClick={()=>void createAccount()}>Create account</button></div>}
      {accounts.length>0&&<div className="account-select"><label>Trading account<select value={accountId} onChange={e=>setAccountId(e.target.value)}>{accounts.map(a=><option key={a.id} value={a.id}>{a.name} · {a.currency}</option>)}</select></label><button className="text-link" onClick={()=>void createAccount()}>+ New account</button></div>}
      <div className="toolbar"><div className="searchbox"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search instruments"/></div><button className="icon-btn" onClick={()=>void load()} aria-label="Refresh trades"><RefreshCw size={17}/></button></div>
      {show&&<form className="trade-form" onSubmit={add}><h3>Record a trade</h3><div className="form-grid"><label>Instrument<input required value={symbol} onChange={e=>setSymbol(e.target.value)} placeholder="EURUSD"/></label><label>Direction<select value={direction} onChange={e=>setDirection(e.target.value)}><option value="long">Long</option><option value="short">Short</option></select></label><label>Entry price<input required type="number" min="0.00000001" step="any" value={entry} onChange={e=>setEntry(e.target.value)}/></label><label>Volume (lots)<input required type="number" min="0.00000001" step="any" value={lots} onChange={e=>setLots(e.target.value)}/></label><label>Opened at<input required type="datetime-local" value={opened} onChange={e=>setOpened(e.target.value)}/></label></div><div className="form-actions"><button type="button" className="outline-btn" onClick={()=>setShow(false)}>Cancel</button><button className="primary-btn" disabled={!accountId}>Save trade</button></div></form>}
      {loading?<p className="empty">Loading trades…</p>:filtered.length===0?<div className="empty-state compact"><div className="empty-icon"><Search/></div><h3>{query?'No matching trades':'No trades recorded'}</h3><p>{query?'Try another instrument search.':'Your personal trading journal is empty. Add a trade to start recording your process.'}</p></div>:<div className="table-wrap"><table><thead><tr><th>Instrument</th><th>Direction</th><th>Entry</th><th>Volume</th><th>Status</th><th>Opened</th><th>Net P&amp;L</th><th>Actions</th></tr></thead><tbody>{filtered.map(t=><tr key={t.id}><td className="symbol">{t.symbol}</td><td>{t.direction}</td><td>{t.entry_price}</td><td>{t.volume_lots}</td><td><span className={'tag '+t.status}>{t.status}</span></td><td>{new Date(t.opened_at).toLocaleString()}</td><td>{t.net_pnl==null?'—':t.net_pnl}</td><td><div className="row-actions">{t.status==='open'&&<button className="text-link" onClick={()=>void closeTrade(t)}><Check size={14}/>Close trade</button>}<button className="icon-btn danger-link" onClick={()=>void deleteTrade(t)} aria-label={'Delete '+t.symbol+' trade'}><Trash2 size={14}/></button></div></td></tr>)}</tbody></table></div>}
    </section>
  </>;
}
