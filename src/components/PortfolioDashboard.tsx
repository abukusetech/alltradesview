import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabase';
type Account={id:string;name:string;currency:string;initial_balance:number;environment:string};
type Trade={trading_account_id:string|null;status:string;net_pnl:number|null;risk_amount:number|null};
type Transaction={trading_account_id:string|null;transaction_type:string;amount:number;currency:string};
type Props={userId:string;accounts:Account[];trades:Trade[];transactions:Transaction[]};
const money=(value:number,currency:string)=>new Intl.NumberFormat(undefined,{style:'currency',currency,maximumFractionDigits:2}).format(value);
export default function PortfolioDashboard({userId,accounts:initialAccounts,trades:initialTrades,transactions:initialTransactions}:Props){
 const [accounts,setAccounts]=useState<Account[]>(initialAccounts);const [trades,setTrades]=useState<Trade[]>(initialTrades);const [transactions,setTransactions]=useState<Transaction[]>(initialTransactions);const [loading,setLoading]=useState(false);const [error,setError]=useState('');
 useEffect(()=>{if(!supabase||!userId)return;let active=true;
  const load=async()=>{setLoading(true);setError('');
   const accountResult=await supabase!.from('trading_accounts').select('id,name,currency,initial_balance,environment').eq('user_id',userId).in('environment',['personal','prop_firm']).eq('is_archived',false).order('created_at',{ascending:false});
   const allTransactions:Transaction[]=[];let transactionError:string|null=null;
   for(let offset=0;offset<50000;offset+=1000){const result=await supabase!.from('financial_transactions').select('trading_account_id,transaction_type,amount,currency').eq('user_id',userId).order('occurred_at',{ascending:false}).range(offset,offset+999);if(result.error){transactionError=result.error.message;break;}allTransactions.push(...(result.data as Transaction[]));if(result.data.length<1000)break;}
   const allTrades:Trade[]=[];let tradeError:string|null=null;
   for(let offset=0;offset<50000;offset+=1000){const result=await supabase!.from('trades').select('trading_account_id,status,net_pnl,risk_amount').eq('user_id',userId).in('environment',['personal','prop_firm']).range(offset,offset+999);if(result.error){tradeError=result.error.message;break;}allTrades.push(...(result.data as Trade[]));if(result.data.length<1000)break;}
   if(!active)return;
   if(accountResult.error||transactionError||tradeError)setError(accountResult.error?.message||transactionError||tradeError||'Portfolio data could not be loaded.');
   if(accountResult.data)setAccounts(accountResult.data as Account[]);
   if(!transactionError)setTransactions(allTransactions);
   if(!tradeError)setTrades(allTrades);
   setLoading(false);
  };void load();return()=>{active=false;};
 },[userId]);
 const rows=useMemo(()=>accounts.map(account=>{const linked=trades.filter(trade=>trade.trading_account_id===account.id);const closed=linked.filter(trade=>trade.status==='closed'&&trade.net_pnl!==null);const open=linked.filter(trade=>trade.status==='open');const pnl=closed.reduce((sum,trade)=>sum+Number(trade.net_pnl||0),0);const wins=closed.filter(trade=>Number(trade.net_pnl||0)>0).length;const openRisk=open.reduce((sum,trade)=>sum+Math.max(0,Number(trade.risk_amount||0)),0);const cashflow=transactions.filter(tx=>tx.trading_account_id===account.id&&tx.currency===account.currency).reduce((sum,tx)=>sum+(['deposit','income','other_income'].includes(tx.transaction_type)?Number(tx.amount||0):['withdrawal','expense','fee','commission','other_expense'].includes(tx.transaction_type)?-Number(tx.amount||0):0),0);return {...account,pnl,cashflow,openRisk,wins,count:closed.length,openCount:open.length,balance:account.initial_balance+cashflow+pnl};}),[accounts,trades,transactions]);
 const groups=[...new Set(rows.map(row=>row.currency))].map(currency=>({currency,rows:rows.filter(row=>row.currency===currency)}));
 return <section className="portfolio-dashboard"><div className="page-heading"><div><span className="eyebrow">ACCOUNT OVERVIEW</span><h1>Portfolio</h1><p>All Personal Trading and Prop Firm accounts, grouped by currency. Other workspace records remain isolated.</p></div></div>
  {loading&&<p className="form-hint">Loading your account portfolio…</p>}{error&&<p className="form-error" role="alert">{error}</p>}
  {groups.length?groups.map(group=><section className="panel" key={group.currency}><div className="panel-header"><div><h2>{group.currency} accounts</h2><p>{group.rows.length} accounts · realised P&amp;L in this currency only</p></div><strong>{money(group.rows.reduce((sum,row)=>sum+row.pnl,0),group.currency)} net P&amp;L</strong></div><div className="portfolio-account-grid">{group.rows.map(row=><article key={row.id}><div><b>{row.name}</b><span>{row.environment==='prop_firm'?'Prop Firm':'Personal Trading'} · {row.count} closed trades · {row.count?Math.round(row.wins/row.count*100):0}% win rate</span></div><strong className={row.pnl>=0?'positive':'negative'}>{money(row.pnl,row.currency)}</strong><small>Estimated balance {money(row.balance,row.currency)} · {row.openCount} open trades · open risk {money(row.openRisk,row.currency)}</small></article>)}</div></section>):!loading?<div className="panel table-empty"><b>No trading accounts yet</b><p>Create a Personal Trading or Prop Firm account to see your portfolio summary.</p></div>:null}
 </section>;
}
