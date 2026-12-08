import { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { calculateChallengeProgress, calculateDailyProfitCap, calculatePayoutCycleConsistency, groupDailyNetPnl, payoutCycleTrades } from '../lib/propFirmMetrics';
type PropFirm = {id:string;trading_account_id:string|null;firm_name:string;program_name:string|null;account_size:number;currency:string;phase:string|null;profit_target:number|null;daily_loss_limit:number|null;max_loss_limit:number|null;drawdown_type:'static'|'trailing';drawdown_basis:'balance'|'equity';trailing_drawdown_amount:number|null;consistency_rule_percent:number|null;max_daily_profit_percent:number|null;min_trading_days:number|null;max_trading_days:number|null};
type PropFirmChallenge = {id:string;prop_firm_account_id:string;phase_name:string;status:string;started_at:string|null;completed_at:string|null;starting_balance:number;current_balance:number|null;profit_target:number|null;daily_drawdown_limit:number|null;overall_drawdown_limit:number|null;notes:string|null};
type Trade = {id:string;symbol:string;status:string;opened_at:string;closed_at?:string|null;net_pnl:number|null;risk_amount:number|null};
type Payout = {id:string;prop_firm_account_id:string|null;amount:number;currency:string;status:'pending'|'approved'|'rejected'|'paid';requested_at:string;paid_at:string|null;reference:string|null};
const money=(value:number,currency='USD')=>new Intl.NumberFormat(undefined,{style:'currency',currency,maximumFractionDigits:2}).format(value);
export default function PropFirmRiskPanel({firm,challenge,trades,payouts,balance,timezone,currency,accountId,userId}:{firm:PropFirm|undefined;challenge:PropFirmChallenge|undefined;trades:Trade[];payouts:Payout[];balance:number;timezone:string;currency:string;accountId:string;userId:string}){
 const accountSize=challenge?.starting_balance||firm?.account_size||0;
 const dayKey=(date:Date)=>{try{return new Intl.DateTimeFormat('en-CA',{timeZone:timezone||'UTC',year:'numeric',month:'2-digit',day:'2-digit'}).format(date);}catch{return date.toISOString().slice(0,10);}};
 const [snapshots,setSnapshots]=useState<Array<{id:string;snapshot_date:string;balance:number;equity:number;recorded_at:string}>>([]);
 const [snapshotBalance,setSnapshotBalance]=useState(String(balance));
 const [snapshotEquity,setSnapshotEquity]=useState(String(balance));
 const [savingSnapshot,setSavingSnapshot]=useState(false);
 const [loadingSnapshots,setLoadingSnapshots]=useState(false);
 const [snapshotError,setSnapshotError]=useState('');
 useEffect(()=>{
  setSnapshots([]);
  setSnapshotBalance(String(balance));
  setSnapshotEquity(String(balance));
  setSnapshotError('');
  if(!supabase||!accountId){setLoadingSnapshots(false);return;}
  let active=true;
  const loadSnapshots=async()=>{
   setLoadingSnapshots(true);
   const rows:Array<{id:string;snapshot_date:string;balance:number;equity:number;recorded_at:string}>=[];
   for(let offset=0;offset<50000;offset+=1000){
    if(!active)return;
    const result=await supabase!.from('account_snapshots').select('id,snapshot_date,balance,equity,recorded_at').eq('trading_account_id',accountId).order('recorded_at',{ascending:false}).range(offset,offset+999);
    if(result.error){if(active){setSnapshotError(result.error.message);setLoadingSnapshots(false);}return;}
    rows.push(...(result.data as typeof rows));
    if(result.data.length<1000)break;
   }
   if(!active)return;
   const chronological=rows.reverse();
   setSnapshots(chronological);
   const last=chronological[chronological.length-1];
   if(last){setSnapshotBalance(String(last.balance));setSnapshotEquity(String(last.equity));}
   setLoadingSnapshots(false);
  };
  void loadSnapshots();
  return()=>{active=false;};
 },[accountId,balance]);
 async function saveAccountSnapshot(){if(!supabase||!userId||!accountId)return;const b=Number(snapshotBalance),e=Number(snapshotEquity);if(!Number.isFinite(b)||!Number.isFinite(e)||b<0||e<0){setSnapshotError('Enter valid non-negative balance and equity values.');return;}setSavingSnapshot(true);setSnapshotError('');const {data,error}=await supabase.from('account_snapshots').insert({user_id:userId,trading_account_id:accountId,snapshot_date:dayKey(new Date()),balance:b,equity:e}).select('id,snapshot_date,balance,equity,recorded_at').single();if(error){setSnapshotError(error.message);setSavingSnapshot(false);return;}setSnapshots(rows=>[...rows,data as typeof rows[number]].sort((a,b)=>new Date(a.recorded_at).getTime()-new Date(b.recorded_at).getTime()));setSavingSnapshot(false);}
 const latestSnapshot=snapshots[snapshots.length-1];
 const snapshotAgeHours=latestSnapshot?Math.max(0,(Date.now()-new Date(latestSnapshot.recorded_at).getTime())/3600000):null;
 const equitySnapshotNeedsUpdate=firm?.drawdown_basis==='equity'&&(!latestSnapshot||snapshotAgeHours===null||snapshotAgeHours>24);
 // Use the lower of the latest recorded equity and the estimated account balance. The balance includes recorded closed P&L, so a stale snapshot cannot hide a realised loss; the lower value is conservative when live broker equity is unavailable.\n const currentRuleValue=firm?.drawdown_basis==='equity'?Math.min(Number(latestSnapshot?.equity??balance),Number(balance)):Number(balance);
 const highWatermark=snapshots.reduce((peak,snapshot)=>Math.max(peak,firm?.drawdown_basis==='equity'?Number(snapshot.equity):Number(snapshot.balance)),Math.max(accountSize,firm?.drawdown_basis==='equity'?accountSize:balance));
 const drawdownReference=firm?.drawdown_type==='trailing'?highWatermark:accountSize;
 const todayKey=dayKey(new Date());
 const todaySnapshots=snapshots.filter(snapshot=>dayKey(new Date(snapshot.recorded_at))===todayKey);
 const dayStartSnapshot=todaySnapshots[0];
 const dailyReference=dayStartSnapshot?(firm?.drawdown_basis==='equity'?Number(dayStartSnapshot.equity):Number(dayStartSnapshot.balance)):null;
 const snapshotDailyLoss=dailyReference===null?null:Math.max(0,dailyReference-currentRuleValue);
 const paidPayouts=payouts.filter(payout=>payout.prop_firm_account_id===firm?.id&&payout.status==='paid');
 const cycle=payoutCycleTrades(trades.filter(trade=>trade.status==='closed'),paidPayouts.map(payout=>payout.paid_at));
 const consistencyDays=groupDailyNetPnl(cycle.trades,timezone);
 const consistencyLimit=firm?.consistency_rule_percent??(firm?.phase?.toLowerCase()==='instant'?20:null);
 const consistency=consistencyLimit===null?null:calculatePayoutCycleConsistency(consistencyDays,consistencyLimit);
 const dailyLimitPercent=challenge?.daily_drawdown_limit??firm?.daily_loss_limit??null;
 const overallLimitPercent=challenge?.overall_drawdown_limit??firm?.max_loss_limit??null;
 const today=dayKey(new Date());
 const todayTrades=trades.filter(trade=>trade.status==='closed'&&trade.closed_at&&dayKey(new Date(trade.closed_at))===today);
 const dailyNet=todayTrades.reduce((sum,trade)=>sum+Number(trade.net_pnl||0),0);
 const challengeProgress=calculateChallengeProgress(trades.filter(trade=>trade.status==='closed'),challenge?.started_at,accountSize,challenge?.profit_target??firm?.profit_target,firm?.min_trading_days,firm?.max_trading_days,timezone);
 const challengeTargetProgress=challenge?.started_at?challengeProgress.targetProgressPercent:null;
 const challengeDaysStatus=challengeProgress.maximumDaysExceeded||(challengeProgress.maximumTradingDays!==null&&challengeProgress.tradingDays>=challengeProgress.maximumTradingDays&&challengeProgress.minimumDaysMet===false)?'DANGER':challengeProgress.minimumDaysMet===false?'CAUTION':'GOOD';
 const dailyProfitCap=calculateDailyProfitCap(dailyNet,accountSize,firm?.max_daily_profit_percent);
 const dailyProfitCapStatus=dailyProfitCap.usagePercent===null?'SET LIMIT':dailyProfitCap.exceeded?'DANGER':dailyProfitCap.usagePercent>=80?'CAUTION':'GOOD';
 // Do not let a same-day snapshot mask realised losses recorded by closed trades. Use whichever source shows the greater loss.\n const dailyLoss=Math.max(snapshotDailyLoss??0,Math.max(0,-dailyNet));
 const openRisk=trades.filter(trade=>trade.status==='open').reduce((sum,trade)=>sum+Math.max(0,Number(trade.risk_amount||0)),0);
 const dailyLimitBase=dailyReference??accountSize;
 const dailyLimit=dailyLimitPercent===null?null:dailyLimitBase*dailyLimitPercent/100;
 const overallLimit=firm?.drawdown_type==='trailing'&&firm.trailing_drawdown_amount!==null?firm.trailing_drawdown_amount:overallLimitPercent===null?null:accountSize*overallLimitPercent/100;
 const overallLoss=Math.max(0,drawdownReference-currentRuleValue);
 let recordedPeak=accountSize;
 const recordedMaxDrawdown=snapshots.reduce((max,snapshot)=>{const value=firm?.drawdown_basis==='equity'?Number(snapshot.equity):Number(snapshot.balance);recordedPeak=Math.max(recordedPeak,value);return Math.max(max,recordedPeak-value);},0);
 const dailyUsed=dailyLimit?(dailyLoss+openRisk)/dailyLimit*100:null;
 const overallUsed=overallLimit?overallLoss/overallLimit*100:null;
 const status=(used:number|null)=>used===null?'SET LIMIT':used>=100?'DANGER':used>=80?'CAUTION':'GOOD';
 const overallStatus=status(overallUsed),dailyStatus=status(dailyUsed);
 const statusClass=(value:string)=>value==='DANGER'?'danger':value==='CAUTION'?'caution':value==='GOOD'?'good':'unconfigured';
 const bar=(used:number|null)=>Math.min(100,Math.max(0,used??0));
 const dailyRemaining=dailyLimit===null?null:Math.max(0,dailyLimit-dailyLoss-openRisk);
 const overallRemaining=overallLimit===null?null:Math.max(0,overallLimit-overallLoss);
 const fmt=(value:number)=>money(value,currency);
 return <section className="prop-risk-centre">
  <div className="prop-risk-header"><div><span className="eyebrow">PROP FIRM RISK CONTROL</span><h2>Account protection centre</h2><p>{firm?firm.firm_name+' · '+(firm.program_name||firm.phase||'Prop firm account'):'Select or configure a prop firm account'} · Daily figures grouped by your profile timezone ({timezone||'UTC'})</p></div><span className="prop-risk-live"><i/> RECORD-BASED MONITORING</span></div>
  {!firm?<div className="prop-risk-notice">No prop firm profile is linked to this trading account. Add or link one under <b>Prop firms</b> to activate rule monitoring.</div>:<>
   {equitySnapshotNeedsUpdate&&<div className="prop-risk-notice">{!latestSnapshot?'No equity snapshot has been recorded for this account. Equity-based drawdown cannot be reliably monitored until you enter the current balance and equity.':'The latest equity snapshot is approximately '+snapshotAgeHours?.toFixed(1)+' hours old. Record a fresh snapshot before relying on the equity-based drawdown status.'}</div>}
   <div className="prop-risk-status-row"><div className={'prop-risk-status '+statusClass(dailyStatus)}><span>DAILY LOSS STATUS</span><strong>{dailyStatus==='GOOD'?'GOOD':dailyStatus==='CAUTION'?'CAUTION':dailyStatus==='DANGER'?'DANGER':'LIMIT NOT SET'}</strong><small>{dailyUsed===null?'Set the daily loss limit in Prop firms':dailyUsed>=100?'Daily limit reached or exceeded':dailyUsed>=80?'Approaching daily loss limit':'Within configured daily limit'}</small></div><div className={'prop-risk-status '+statusClass(overallStatus)}><span>OVERALL LOSS STATUS</span><strong>{overallStatus==='GOOD'?'GOOD':overallStatus==='CAUTION'?'CAUTION':overallStatus==='DANGER'?'DANGER':'LIMIT NOT SET'}</strong><small>{overallUsed===null?'Set maximum loss limit in Prop firms':overallUsed>=100?'Maximum loss limit reached or exceeded':overallUsed>=80?'Approaching maximum loss limit':'Within configured maximum loss limit'}</small></div></div>
   <div className="prop-risk-grid">
    <article className="prop-risk-card"><div className="prop-risk-card-title"><span>DAILY LOSS LIMIT</span><b className={'risk-pill '+statusClass(dailyStatus)}>{dailyStatus}</b></div><div className="prop-risk-number">{dailyLimit===null?'Not set':fmt(dailyLimit)}</div><div className="prop-risk-sub">Limit {dailyLimitPercent===null?'':dailyLimitPercent+'% of '+fmt(dailyLimitBase)}</div><div className="prop-risk-track"><i className={statusClass(dailyStatus)} style={{width:bar(dailyUsed)+'%'}}/></div><div className="prop-risk-stats"><span>Used + committed <b>{dailyUsed===null?'—':dailyUsed.toFixed(1)+'%'}</b><small>{fmt(dailyLoss)} realised loss + {fmt(openRisk)} open risk</small></span><span>Risk room <b>{dailyRemaining===null?'—':fmt(dailyRemaining)}</b><small>After realised loss + open stop-risk</small></span></div></article>
    <article className="prop-risk-card"><div className="prop-risk-card-title"><span>MAXIMUM DRAWDOWN</span><b className={'risk-pill '+statusClass(overallStatus)}>{overallStatus}</b></div><div className="prop-risk-number">{overallLimit===null?'Not set':fmt(overallLimit)}</div><div className="prop-risk-sub">{firm?.drawdown_type==='trailing'?'Trailing':'Static'} maximum loss {firm?.drawdown_type==='trailing'&&firm.trailing_drawdown_amount!==null?fmt(firm.trailing_drawdown_amount):overallLimitPercent===null?'':overallLimitPercent+'% of '+fmt(drawdownReference)} · {firm?.drawdown_basis==='equity'?'equity rule (balance snapshots only)':'balance based'}</div><div className="prop-risk-track"><i className={statusClass(overallStatus)} style={{width:bar(overallUsed)+'%'}}/></div><div className="prop-risk-stats"><span>Loss from start <b>{overallUsed===null?'—':overallUsed.toFixed(1)+'%'}</b><small>{fmt(overallLoss)} below starting balance</small><small>Recorded peak-to-trough: {fmt(recordedMaxDrawdown)}</small></span><span>Room left <b>{overallRemaining===null?'—':fmt(overallRemaining)}</b><small>Before configured limit</small></span></div></article>
    <article className="prop-risk-card"><div className="prop-risk-card-title"><span>OPEN TRADE RISK</span><b className="risk-pill neutral">EXPOSURE</b></div><div className="prop-risk-number">{fmt(openRisk)}</div><div className="prop-risk-sub">{trades.filter(trade=>trade.status==='open').length} open positions · recorded stop-risk amounts</div><div className="prop-risk-track"><i className="exposure" style={{width:dailyLimit?bar(openRisk/dailyLimit*100)+'%':'0%'}}/></div><div className="prop-risk-stats"><span>Of daily limit <b>{dailyLimit?((openRisk/dailyLimit)*100).toFixed(1)+'%':'—'}</b><small>Planned risk, not live floating P&amp;L</small></span><span>Today's closed <b>{fmt(dailyNet)}</b><small>{todayTrades.length} closed today</small></span></div></article>
    {dailyProfitCap.capAmount!==null&&<article className="prop-risk-card"><div className="prop-risk-card-title"><span>DAILY PROFIT CAP</span><b className={'risk-pill '+statusClass(dailyProfitCapStatus)}>{dailyProfitCapStatus}</b></div><div className="prop-risk-number">{fmt(dailyProfitCap.capAmount)}</div><div className="prop-risk-sub">Maximum daily profit {firm?.max_daily_profit_percent}% of account size</div><div className="prop-risk-track"><i className={statusClass(dailyProfitCapStatus)} style={{width:bar(dailyProfitCap.usagePercent)+'%'}}/></div><div className="prop-risk-stats"><span>Today's profit <b>{fmt(dailyProfitCap.dailyProfit)}</b><small>{dailyProfitCap.usagePercent===null?'—':dailyProfitCap.usagePercent.toFixed(1)+'% of cap'}</small></span><span>Remaining <b>{fmt(Math.max(0,dailyProfitCap.capAmount-dailyProfitCap.dailyProfit))}</b><small>{dailyProfitCap.exceeded?'Cap exceeded':'Within configured cap'}</small></span></div></article>}
    {challenge?.started_at&&challengeProgress.targetAmount!==null&&<article className="prop-risk-card"><div className="prop-risk-card-title"><span>CHALLENGE PROFIT TARGET</span><b className={'risk-pill '+(challengeTargetProgress!==null&&challengeTargetProgress>=100?'good':'caution')}>{challengeTargetProgress!==null&&challengeTargetProgress>=100?'TARGET MET':'IN PROGRESS'}</b></div><div className="prop-risk-number">{fmt(challengeProgress.netPnl)}</div><div className="prop-risk-sub">Recorded challenge P&amp;L against a {fmt(challengeProgress.targetAmount)} target</div><div className="prop-risk-track"><i className={challengeTargetProgress!==null&&challengeTargetProgress>=100?'good':'exposure'} style={{width:bar(challengeTargetProgress)+'%'}}/></div><div className="prop-risk-stats"><span>Progress <b>{challengeTargetProgress===null?'—':challengeTargetProgress.toFixed(1)+'%'}</b><small>{fmt(challengeProgress.targetAmount)} required</small></span><span>Remaining <b>{fmt(Math.max(0,challengeProgress.targetAmount-challengeProgress.netPnl))}</b><small>Based on recorded closed trades</small></span></div></article>}
    {challenge?.started_at&&(challengeProgress.minimumTradingDays!==null||challengeProgress.maximumTradingDays!==null)&&<article className="prop-risk-card"><div className="prop-risk-card-title"><span>TRADING DAY REQUIREMENTS</span><b className={'risk-pill '+statusClass(challengeDaysStatus)}>{challengeDaysStatus}</b></div><div className="prop-risk-number">{challengeProgress.tradingDays} days</div><div className="prop-risk-sub">Distinct trading days since the active challenge start date</div><div className="prop-risk-track"><i className={statusClass(challengeDaysStatus)} style={{width:bar(challengeProgress.maximumTradingDays?challengeProgress.tradingDays/challengeProgress.maximumTradingDays*100:challengeProgress.minimumTradingDays?challengeProgress.tradingDays/challengeProgress.minimumTradingDays*100:0)+'%'}}/></div><div className="prop-risk-stats"><span>Minimum <b>{challengeProgress.minimumTradingDays??'—'}</b><small>{challengeProgress.minimumDaysMet===null?'Not configured':challengeProgress.minimumDaysMet?'Requirement met':String(Math.max(0,(challengeProgress.minimumTradingDays||0)-challengeProgress.tradingDays))+' more required'}</small></span><span>Maximum <b>{challengeProgress.maximumTradingDays??'—'}</b><small>{challengeProgress.maximumDaysExceeded?'Maximum exceeded':'Configured challenge limit'}</small></span></div></article>}
   </div>
   <article className="panel snapshot-entry"><div className="panel-header"><div><h3>Record account balance & equity</h3><p>Save a timestamped account snapshot for trailing drawdown and daily reference calculations. This is manual recording, not a live broker connection.</p></div></div><div className="form-grid"><label>Current balance<input type="number" min="0" step="any" value={snapshotBalance} onChange={event=>setSnapshotBalance(event.target.value)}/></label><label>Current equity<input type="number" min="0" step="any" value={snapshotEquity} onChange={event=>setSnapshotEquity(event.target.value)}/></label><div className="full-field"><button type="button" className="button button-secondary" onClick={()=>void saveAccountSnapshot()} disabled={savingSnapshot||loadingSnapshots}>{savingSnapshot?'Saving snapshot…':loadingSnapshots?'Loading history…':'Save account snapshot'}</button><small>{snapshots.length} saved snapshots · latest {latestSnapshot?new Date(latestSnapshot.recorded_at).toLocaleString():'not recorded'}</small>{snapshotError&&<small role="alert">Snapshot history could not be loaded: {snapshotError}</small>}</div></div></article>
   {consistency&&<article className="prop-risk-card consistency-card"><div className="prop-risk-card-title"><span>PAYOUT-CYCLE CONSISTENCY</span><b className={'risk-pill '+(consistency.passes===null?'unconfigured':consistency.passes?'good':'danger')}>{consistency.passes===null?'NOT READY':consistency.passes?'PASS':'ABOVE LIMIT'}</b></div><div className="prop-risk-number">{consistency.scorePercent===null?'—':consistency.scorePercent.toFixed(2)+'%'}</div><div className="prop-risk-sub">Largest profitable day ÷ total net profit for the current payout cycle · maximum {consistency.limitPercent}%</div><div className="prop-risk-stats"><span>Best winning day <b>{fmt(consistency.bestWinningDay)}</b><small>{consistency.profitableDays} profitable days · {consistency.losingDays} losing days</small></span><span>Total net profit <b>{fmt(consistency.totalNetProfit)}</b><small>Includes losing days in the denominator</small></span></div><p className="form-hint">{consistency.passes===true?'Your account meets its consistency requirement.':consistency.passes===false?`Continue trading until the score is at or below ${consistency.limitPercent}%. At the current best-day amount, approximately ${fmt(consistency.additionalProfitNeeded||0)} in additional net profit is required.`:'A positive total net profit is required before a consistency score can be evaluated.'} {cycle.cycleStart?`Current payout cycle started after ${new Date(cycle.cycleStart).toLocaleString()}.`:'No paid payout is recorded; calculations include all recorded closed trades.'} The cycle resets after a payout is marked paid.</p></article>}
   <div className="prop-risk-footer"><ShieldCheck size={17}/><p><b>Risk monitor guidance:</b> GOOD below 80% of a configured limit; CAUTION at 80–99%; DANGER at 100% or more. Daily limit usage combines recorded closed-trade net loss and open-trade stop-risk as a conservative exposure estimate; align the profile timezone with your firm's official reset time. Live broker equity and floating P&amp;L are not available. Peak-to-trough drawdown is calculated from saved balance snapshots only.</p></div>
   {(dailyLimit===null||overallLimit===null)&&<div className="prop-risk-config-hint">Some limits are not configured. Open <b>Prop firms</b> and edit this account to enter its exact daily loss and maximum loss percentages. Challenge-specific limits override the firm profile when saved.</div>}
  </>}
 </section>;
}

