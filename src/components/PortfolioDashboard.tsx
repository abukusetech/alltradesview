import { useMemo } from 'react';
type Account={id:string;name:string;currency:string;initial_balance:number};
type Trade={trading_account_id:string|null;status:string;net_pnl:number|null};
type Transaction={trading_account_id:string|null;transaction_type:string;amount:number;currency:string};
type Props={accounts:Account[];trades:Trade[];transactions:Transaction[]};
const money=(value:number,currency:string)=>new Intl.NumberFormat(undefined,{style:'currency',currency,maximumFractionDigits:2}).format(value);
export default function PortfolioDashboard({accounts,trades,transactions}:Props){
 const rows=useMemo(()=>accounts.map(account=>{const closed=trades.filter(t=>t.trading_account_id===account.id&&t.status==='closed'&&t.net_pnl!==null);const pnl=closed.reduce((sum,t)=>sum+Number(t.net_pnl||0),0);const wins=closed.filter(t=>Number(t.net_pnl||0)>0).length;const cashflow=transactions.filter(tx=>tx.trading_account_id===account.id&&tx.currency===account.currency).reduce((sum,tx)=>sum+(['deposit','income','other_income'].includes(tx.transaction_type)?Number(tx.amount||0):['withdrawal','expense','fee','commission','other_expense'].includes(tx.transaction_type)?-Number(tx.amount||0):0),0);return {...account,pnl,cashflow,wins,count:closed.length,balance:account.initial_balance+cashflow+pnl};}),[accounts,trades,transactions]);
 const groups=[...new Set(rows.map(row=>row.currency))].map(currency=>({currency,rows:rows.filter(row=>row.currency===currency)}));
 return <section className="portfolio-dashboard"><div className="page-heading"><div><span className="eyebrow">ACCOUNT OVERVIEW</span><h1>Portfolio</h1><p>Multi-account performance, grouped by currency to avoid misleading mixed-currency totals.</p></div></div>
 {groups.length?groups.map(group=><section className="panel" key={group.currency}><div className="panel-header"><div><h2>{group.currency} accounts</h2><p>{group.rows.length} trading accounts</p></div><strong>{money(group.rows.reduce((sum,row)=>sum+row.pnl,0),group.currency)} net P&amp;L</strong></div><div className="portfolio-account-grid">{group.rows.map(row=><article key={row.id}><div><b>{row.name}</b><span>{row.count} closed trades · {row.count?Math.round(row.wins/row.count*100):0}% win rate</span></div><strong className={row.pnl>=0?'positive':'negative'}>{money(row.pnl,row.currency)}</strong><small>Estimated balance {money(row.balance,row.currency)}</small></article>)}</div></section>):<div className="panel table-empty"><b>No trading accounts yet</b><p>Create a trading account to see your portfolio summary.</p></div>}
 </section>;
}
