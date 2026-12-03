import { useEffect, useMemo, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { Activity, ArrowUpRight, BookOpen, BriefcaseBusiness, ChartNoAxesCombined, CircleHelp, ClipboardList, FlaskConical, LayoutDashboard, LogOut, Menu, Plus, Search, Settings, ShieldCheck, Target, Wallet, X } from 'lucide-react';
import type { Session } from '@supabase/supabase-js';
import { supabase, supabaseConfigured } from './lib/supabase';
import { summarizeTrades } from './lib/metrics';

type Environment = 'personal' | 'prop_firm' | 'backtesting' | 'forward_testing';
type Trade = { id:string; symbol:string; direction:'long'|'short'; status:string; opened_at:string; entry_price:number; exit_price:number|null; volume_lots:number; net_pnl:number|null; r_multiple:number|null; setup_name:string|null; notes:string|null; trading_account_id:string|null; testing_workspace_id:string|null; strategy_id:string|null; mistakes:string[]; lessons_learned:string|null; session_name:string|null };
type TradeAttachment = {id:string;trade_id:string|null;journal_id:string|null;storage_path:string;file_name:string;content_type:string|null};
type Account = { id:string; name:string; currency:string; initial_balance:number; environment:Environment; broker:string|null };
type TestingWorkspace = {id:string;name:string;environment:Environment;instrument:string|null;strategy_name:string|null;starting_balance:number;currency:string};
type JournalEntry = {id:string;title:string;content:string;mood:string|null;confidence_score:number|null;discipline_score:number|null;created_at:string};
type PropFirm = {id:string;trading_account_id:string|null;firm_name:string;program_name:string|null;account_size:number;currency:string;phase:string|null;profit_target:number|null;daily_loss_limit:number|null;max_loss_limit:number|null};
type FinancialTransaction = {id:string;trading_account_id:string|null;transaction_type:string;amount:number;currency:string;occurred_at:string;description:string|null};
type TradingGoal = {id:string;title:string;metric:string;target_value:number;starts_on:string|null;ends_on:string|null;is_completed:boolean};
type Payout = {id:string;prop_firm_account_id:string|null;amount:number;currency:string;status:'pending'|'approved'|'rejected'|'paid';requested_at:string;paid_at:string|null;reference:string|null};
type Certificate = {id:string;title:string;issuer:string|null;issued_at:string|null;storage_path:string|null;notes:string|null};
type SupportRequest = {id:string;subject:string;message:string;status:string;priority:string;created_at:string};
type AdminProfile = {id:string;display_name:string|null;base_currency:string;created_at:string};
type AdminSubscription = {id:string;user_id:string;plan_key:string;status:string;current_period_end:string|null};
type AdminTicket = {id:string;user_id:string;subject:string;status:string;priority:string;created_at:string};
type AdminActivity = {id:string;user_id:string|null;action:string;resource_type:string|null;created_at:string};
type TradingStrategy = {id:string;name:string;environment:Environment;description:string|null;entry_rules:string|null;exit_rules:string|null;risk_rules:string|null};
type PropFirmRule = {id:string;prop_firm_account_id:string;rule_name:string;rule_type:string;threshold_value:number|null;threshold_unit:string|null;description:string|null;is_active:boolean};
type PropFirmChallenge = {id:string;prop_firm_account_id:string;phase_name:string;status:string;started_at:string|null;completed_at:string|null;starting_balance:number;current_balance:number|null;profit_target:number|null;daily_drawdown_limit:number|null;overall_drawdown_limit:number|null;notes:string|null};
type Profile = {display_name:string|null;timezone:string;base_currency:string};
type Preferences = {default_risk_percent:number|null;default_lot_size:number|null;preferred_session:string|null;theme:string;notifications_enabled:boolean};
const environments:{id:Environment;label:string}[] = [{id:'personal',label:'Personal Trading'},{id:'prop_firm',label:'Prop Firm'},{id:'backtesting',label:'Backtesting'},{id:'forward_testing',label:'Forward Testing'}];
const navigation = [{title:'Workspace',items:[['Overview',LayoutDashboard],['Trade journal',BookOpen],['Strategies',BookOpen],['Trading accounts',Wallet],['Performance',ChartNoAxesCombined]]},{title:'Management',items:[['Prop firms',BriefcaseBusiness],['Prop firm rules',BriefcaseBusiness],['Challenges',Target],['Payouts',Wallet],['Certificates',ClipboardList],['Backtesting',FlaskConical],['Forward testing',Activity],['Financial records',ClipboardList],['Goals',Target],['Risk calculator',Target]]},{title:'Resources',items:[['Settings',Settings],['Help & support',CircleHelp]]}] as const;
const money = (value:number,currency='USD') => new Intl.NumberFormat(undefined,{style:'currency',currency,maximumFractionDigits:2}).format(value);

export default function App() {
 const [session,setSession] = useState<Session|null>(null);
 const [isAdmin,setIsAdmin] = useState(false);
 const [loading,setLoading] = useState(true);
 useEffect(()=>{
  if(!supabase||!session)return;
  let active=true;
  supabase.from('user_roles').select('role').eq('user_id',session.user.id).then(({data,error:roleError})=>{if(active)setIsAdmin(!roleError&&(data||[]).some(row=>row.role==='admin'));});
  return()=>{active=false;};
 },[session]);
 const [authMode,setAuthMode] = useState<'signin'|'signup'|'reset'>('signin');
 const [showAuth,setShowAuth] = useState(false);
 const [recoveryMode,setRecoveryMode] = useState(false);
 const [authError,setAuthError] = useState('');
 const [busy,setBusy] = useState(false);
 const [environment,setEnvironment] = useState<Environment>('personal');
 const [scopeId,setScopeId] = useState('');
 const [page,setPage] = useState('Overview');
 const [trades,setTrades] = useState<Trade[]>([]);
 const [tradeAttachments,setTradeAttachments] = useState<TradeAttachment[]>([]);
 const [viewingAttachments,setViewingAttachments] = useState<Trade|null>(null);
 const [accounts,setAccounts] = useState<Account[]>([]);
 const [workspaces,setWorkspaces] = useState<TestingWorkspace[]>([]);
 const [journals,setJournals] = useState<JournalEntry[]>([]);
 const [propFirms,setPropFirms] = useState<PropFirm[]>([]);
 const [strategies,setStrategies] = useState<TradingStrategy[]>([]);
 const [propRules,setPropRules] = useState<PropFirmRule[]>([]);
 const [challenges,setChallenges] = useState<PropFirmChallenge[]>([]);
 const [transactions,setTransactions] = useState<FinancialTransaction[]>([]);
 const [goals,setGoals] = useState<TradingGoal[]>([]);
 const [payouts,setPayouts] = useState<Payout[]>([]);
 const [certificates,setCertificates] = useState<Certificate[]>([]);
 const [supportRequests,setSupportRequests] = useState<SupportRequest[]>([]);
 const [profile,setProfile] = useState<Profile>({display_name:'',timezone:'UTC',base_currency:'USD'});
 const [preferences,setPreferences] = useState<Preferences>({default_risk_percent:null,default_lot_size:null,preferred_session:null,theme:'system',notifications_enabled:true});
 const [error,setError] = useState('');
 const [dataLoading,setDataLoading] = useState(false);
 const [showTrade,setShowTrade] = useState(false);
 const [editingTrade,setEditingTrade] = useState<Trade|null>(null);
 const [showAccount,setShowAccount] = useState(false);
 const [editingAccount,setEditingAccount] = useState<Account|null>(null);
 const [showWorkspace,setShowWorkspace] = useState(false);
 const [editingWorkspace,setEditingWorkspace] = useState<TestingWorkspace|null>(null);
 const [showJournal,setShowJournal] = useState(false);
 const [editingJournal,setEditingJournal] = useState<JournalEntry|null>(null);
 const [showPropFirm,setShowPropFirm] = useState(false);
 const [showStrategy,setShowStrategy] = useState(false);
 const [editingStrategy,setEditingStrategy] = useState<TradingStrategy|null>(null);
 const [showRule,setShowRule] = useState(false);
 const [showChallenge,setShowChallenge] = useState(false);
 const [editingChallenge,setEditingChallenge] = useState<PropFirmChallenge|null>(null);
 const [editingPropFirm,setEditingPropFirm] = useState<PropFirm|null>(null);
 const [showTransaction,setShowTransaction] = useState(false);
 const [editingTransaction,setEditingTransaction] = useState<FinancialTransaction|null>(null);
 const [showGoal,setShowGoal] = useState(false);
 const [editingGoal,setEditingGoal] = useState<TradingGoal|null>(null);
 const [showPayout,setShowPayout] = useState(false);
 const [showCertificate,setShowCertificate] = useState(false);
 const [showDeleteAccount,setShowDeleteAccount] = useState(false);
 const [showSupport,setShowSupport] = useState(false);
 const [search,setSearch] = useState('');
 const [riskBalance,setRiskBalance] = useState('');
 const [riskPercent,setRiskPercent] = useState('');
 const [stopPips,setStopPips] = useState('');
 const [targetPips,setTargetPips] = useState('');
 const [pipValue,setPipValue] = useState('');
 const [mobileNav,setMobileNav] = useState(false);

 useEffect(() => {
  if (!supabase) { setLoading(false); return; }
  let active = true;
  supabase.auth.getSession().then(({data}) => { if(active){setSession(data.session);setLoading(false);} });
  const {data:{subscription}} = supabase.auth.onAuthStateChange((event,next) => {setSession(next);if(event==='PASSWORD_RECOVERY')setRecoveryMode(true);});
  return () => { active=false; subscription.unsubscribe(); };
 },[]);

 useEffect(() => {
  if (!session || !supabase) return;
  let active = true;
  setDataLoading(true); setError('');
  Promise.all([
   supabase.from('trades').select('id,symbol,direction,status,opened_at,entry_price,exit_price,volume_lots,net_pnl,r_multiple,setup_name,notes,trading_account_id,testing_workspace_id,strategy_id,mistakes,lessons_learned,session_name').eq('environment',environment).order('opened_at',{ascending:false}).limit(100),
   supabase.from('trade_attachments').select('id,trade_id,journal_id,storage_path,file_name,content_type').not('trade_id','is',null).order('created_at',{ascending:false}),
   supabase.from('trading_accounts').select('id,name,currency,initial_balance,environment,broker').eq('environment',environment).eq('is_archived',false).order('created_at',{ascending:false}),
   supabase.from('testing_workspaces').select('id,name,environment,instrument,strategy_name,starting_balance,currency').eq('environment',environment).order('created_at',{ascending:false}),
   supabase.from('journals').select('id,title,content,mood,confidence_score,discipline_score,created_at').eq('environment',environment).order('created_at',{ascending:false}).limit(30),
   supabase.from('prop_firm_accounts').select('id,trading_account_id,firm_name,program_name,account_size,currency,phase,profit_target,daily_loss_limit,max_loss_limit').order('created_at',{ascending:false}),
   supabase.from('financial_transactions').select('id,trading_account_id,transaction_type,amount,currency,occurred_at,description').order('occurred_at',{ascending:false}).limit(100),
   supabase.from('trading_goals').select('id,title,metric,target_value,starts_on,ends_on,is_completed').eq('environment',environment).order('created_at',{ascending:false}),
   supabase.from('payouts').select('id,prop_firm_account_id,amount,currency,status,requested_at,paid_at,reference').order('requested_at',{ascending:false}),
   supabase.from('certificates').select('id,title,issuer,issued_at,storage_path,notes').order('created_at',{ascending:false}),
   supabase.from('profiles').select('display_name,timezone,base_currency').eq('id',session.user.id).maybeSingle(),
   supabase.from('user_preferences').select('default_risk_percent,default_lot_size,preferred_session,theme,notifications_enabled').eq('user_id',session.user.id).maybeSingle(),
   supabase.from('support_requests').select('id,subject,message,status,priority,created_at').order('created_at',{ascending:false}).limit(50),
   supabase.from('trading_strategies').select('id,name,environment,description,entry_rules,exit_rules,risk_rules').eq('environment',environment).eq('is_archived',false).order('created_at',{ascending:false}),
   supabase.from('prop_firm_rules').select('id,prop_firm_account_id,rule_name,rule_type,threshold_value,threshold_unit,description,is_active').order('created_at',{ascending:false}),
   supabase.from('prop_firm_challenges').select('id,prop_firm_account_id,phase_name,status,started_at,completed_at,starting_balance,current_balance,profit_target,daily_drawdown_limit,overall_drawdown_limit,notes').order('created_at',{ascending:false})
  ]).then(([tradeResult,attachmentResult,accountResult,workspaceResult,journalResult,propResult,transactionResult,goalResult,payoutResult,certificateResult,profileResult,preferenceResult,supportResult,strategyResult,ruleResult,challengeResult]) => {
   if(!active)return;
   if(tradeResult.error || attachmentResult.error || accountResult.error || workspaceResult.error || journalResult.error || propResult.error || transactionResult.error || goalResult.error || payoutResult.error || certificateResult.error || profileResult.error || preferenceResult.error || supportResult.error || strategyResult.error || ruleResult.error || challengeResult.error) setError(tradeResult.error?.message || attachmentResult.error?.message || accountResult.error?.message || workspaceResult.error?.message || journalResult.error?.message || propResult.error?.message || transactionResult.error?.message || goalResult.error?.message || payoutResult.error?.message || certificateResult.error?.message || profileResult.error?.message || preferenceResult.error?.message || supportResult.error?.message || strategyResult.error?.message || ruleResult.error?.message || challengeResult.error?.message || 'Unable to load workspace data.');
   else {setTrades((tradeResult.data||[]) as Trade[]);setTradeAttachments((attachmentResult.data||[]) as TradeAttachment[]);setAccounts((accountResult.data||[]) as Account[]);setWorkspaces((workspaceResult.data||[]) as TestingWorkspace[]);setJournals((journalResult.data||[]) as JournalEntry[]);setPropFirms((propResult.data||[]) as PropFirm[]);setTransactions((transactionResult.data||[]) as FinancialTransaction[]);setGoals((goalResult.data||[]) as TradingGoal[]);setPayouts((payoutResult.data||[]) as Payout[]);setCertificates((certificateResult.data||[]) as Certificate[]);if(profileResult.data)setProfile(profileResult.data as Profile);if(preferenceResult.data)setPreferences(preferenceResult.data as Preferences);setSupportRequests((supportResult.data||[]) as SupportRequest[]);setStrategies((strategyResult.data||[]) as TradingStrategy[]);setPropRules((ruleResult.data||[]) as PropFirmRule[]);setChallenges((challengeResult.data||[]) as PropFirmChallenge[]);setScopeId((environment==='personal'||environment==='prop_firm')?(accountResult.data?.[0]?.id||''):(workspaceResult.data?.[0]?.id||''));}
   setDataLoading(false);
  });
  return () => {active=false;};
 },[session,environment]);

 const scopeOptions=(environment==='personal'||environment==='prop_firm')?accounts.map(account=>({id:account.id,label:account.name})):workspaces.map(workspace=>({id:workspace.id,label:workspace.name}));
 const scopedTrades=trades.filter(trade=>(environment==='personal'||environment==='prop_firm')?trade.trading_account_id===scopeId:trade.testing_workspace_id===scopeId);
 const metrics = useMemo(() => summarizeTrades(scopedTrades),[scopedTrades]);
 const strategyStats=strategies.map(strategy=>{const records=scopedTrades.filter(trade=>trade.strategy_id===strategy.id&&trade.status==='closed'&&trade.net_pnl!==null);const wins=records.filter(trade=>(trade.net_pnl??0)>0).length;return {id:strategy.id,name:strategy.name,count:records.length,wins,netPnl:records.reduce((sum,trade)=>sum+(trade.net_pnl??0),0),winRate:records.length?wins/records.length*100:null};}).filter(stat=>stat.count>0);
 const filteredTrades = scopedTrades.filter(t => t.symbol.toLowerCase().includes(search.toLowerCase()));
 const riskAmount=(Number(riskBalance)||0)*(Number(riskPercent)||0)/100;
 const positionLots=(Number(stopPips)>0&&Number(pipValue)>0)?riskAmount/(Number(stopPips)*Number(pipValue)):null;
 const rewardRisk=(Number(stopPips)>0&&Number(targetPips)>0)?Number(targetPips)/Number(stopPips):null;

 async function authenticate(event:FormEvent<HTMLFormElement>) {
  event.preventDefault(); if(!supabase)return; setBusy(true); setAuthError('');
  const form = new FormData(event.currentTarget);
  const email = String(form.get('email')||'');
  const password = String(form.get('password')||'');
  const result = authMode==='signup'
   ? await supabase.auth.signUp({email,password,options:{emailRedirectTo:window.location.origin}})
   : authMode==='reset'
    ? await supabase.auth.resetPasswordForEmail(email,{redirectTo:window.location.origin})
    : await supabase.auth.signInWithPassword({email,password});
  if(result.error) setAuthError(result.error.message);
  else if(authMode==='signup') setAuthError('Check your email to verify your account.');
  else if(authMode==='reset') setAuthError('If the address is registered, a password reset email has been sent.');
  setBusy(false);
 }

 async function refresh() {
  if(!supabase)return;
  const [t,att,a,w,j,p,tx,g,po,cert,support,strategiesResult,rulesResult,challengesResult] = await Promise.all([
   supabase.from('trades').select('id,symbol,direction,status,opened_at,entry_price,exit_price,volume_lots,net_pnl,r_multiple,setup_name,notes,trading_account_id,testing_workspace_id,strategy_id,mistakes,lessons_learned,session_name').eq('environment',environment).order('opened_at',{ascending:false}).limit(100),
   supabase.from('trade_attachments').select('id,trade_id,journal_id,storage_path,file_name,content_type').not('trade_id','is',null).order('created_at',{ascending:false}),
   supabase.from('trading_accounts').select('id,name,currency,initial_balance,environment,broker').eq('environment',environment).eq('is_archived',false),
   supabase.from('testing_workspaces').select('id,name,environment,instrument,strategy_name,starting_balance,currency').eq('environment',environment),
   supabase.from('journals').select('id,title,content,mood,confidence_score,discipline_score,created_at').eq('environment',environment).order('created_at',{ascending:false}).limit(30),
   supabase.from('prop_firm_accounts').select('id,trading_account_id,firm_name,program_name,account_size,currency,phase,profit_target,daily_loss_limit,max_loss_limit').order('created_at',{ascending:false}),
   supabase.from('financial_transactions').select('id,trading_account_id,transaction_type,amount,currency,occurred_at,description').order('occurred_at',{ascending:false}).limit(100),
   supabase.from('trading_goals').select('id,title,metric,target_value,starts_on,ends_on,is_completed').eq('environment',environment).order('created_at',{ascending:false}),
   supabase.from('payouts').select('id,prop_firm_account_id,amount,currency,status,requested_at,paid_at,reference').order('requested_at',{ascending:false}),
   supabase.from('certificates').select('id,title,issuer,issued_at,storage_path,notes').order('created_at',{ascending:false}),
   supabase.from('support_requests').select('id,subject,message,status,priority,created_at').order('created_at',{ascending:false}).limit(50),
   supabase.from('trading_strategies').select('id,name,environment,description,entry_rules,exit_rules,risk_rules').eq('environment',environment).eq('is_archived',false).order('created_at',{ascending:false}),
   supabase.from('prop_firm_rules').select('id,prop_firm_account_id,rule_name,rule_type,threshold_value,threshold_unit,description,is_active').order('created_at',{ascending:false}),
   supabase.from('prop_firm_challenges').select('id,prop_firm_account_id,phase_name,status,started_at,completed_at,starting_balance,current_balance,profit_target,daily_drawdown_limit,overall_drawdown_limit,notes').order('created_at',{ascending:false})
  ]);
  if(!t.error&&t.data)setTrades(t.data as Trade[]);
  if(!att.error&&att.data)setTradeAttachments(att.data as TradeAttachment[]);
  if(!a.error&&a.data){setAccounts(a.data as Account[]);if(!scopeId&&(environment==='personal'||environment==='prop_firm')&&a.data[0])setScopeId(a.data[0].id);}
  if(!w.error&&w.data){setWorkspaces(w.data as TestingWorkspace[]);if(!scopeId&&(environment==='backtesting'||environment==='forward_testing')&&w.data[0])setScopeId(w.data[0].id);}
  if(!j.error&&j.data)setJournals(j.data as JournalEntry[]);
  if(!p.error&&p.data)setPropFirms(p.data as PropFirm[]);
  if(!tx.error&&tx.data)setTransactions(tx.data as FinancialTransaction[]);
  if(!g.error&&g.data)setGoals(g.data as TradingGoal[]);
  if(!po.error&&po.data)setPayouts(po.data as Payout[]);
  if(!cert.error&&cert.data)setCertificates(cert.data as Certificate[]);
  if(!support.error&&support.data)setSupportRequests(support.data as SupportRequest[]);
  if(!strategiesResult.error&&strategiesResult.data)setStrategies(strategiesResult.data as TradingStrategy[]);
  if(!rulesResult.error&&rulesResult.data)setPropRules(rulesResult.data as PropFirmRule[]);
  if(!challengesResult.error&&challengesResult.data)setChallenges(challengesResult.data as PropFirmChallenge[]);
 }

 async function saveTrade(event:FormEvent<HTMLFormElement>) {
  event.preventDefault(); if(!supabase||!session)return;
  const form=new FormData(event.currentTarget);
  const files=form.getAll('screenshots').filter((value):value is File=>value instanceof File&&value.size>0);
  if(files.some(file=>file.size>10485760||!['image/jpeg','image/png','image/webp','application/pdf'].includes(file.type))){setError('Trade evidence must be JPG, PNG, WebP or PDF files up to 10 MB each.');return;}
  const entry=Number(form.get('entry_price'));
  const exitText=String(form.get('exit_price')||'');
  const exit=exitText?Number(exitText):null;
  const lots=Number(form.get('volume_lots'));
  const direction=String(form.get('direction')) as 'long'|'short';
  const status: 'open'|'closed' = exit===null?'open':'closed';
  const pnlText=String(form.get('net_pnl')||''); const pnl=pnlText?Number(pnlText):null;
  const payload={
   user_id:session.user.id,environment,trading_account_id:(environment==='personal'||environment==='prop_firm')?String(form.get('trading_account_id')||''):null,testing_workspace_id:(environment==='backtesting'||environment==='forward_testing')?String(form.get('testing_workspace_id')||''):null,symbol:String(form.get('symbol')).toUpperCase().trim(),direction,
   status,opened_at:new Date(String(form.get('opened_at'))).toISOString(),
   closed_at:exit===null?null:new Date().toISOString(),entry_price:entry,exit_price:exit,volume_lots:lots,
   gross_pnl:pnl,net_pnl:pnl,r_multiple:form.get('r_multiple')?Number(form.get('r_multiple')):null,setup_name:String(form.get('setup_name')||'').trim()||null,
   strategy_id:String(form.get('strategy_id')||'')||null,
   session_name:String(form.get('session_name')||'').trim()||null,
   mistakes:String(form.get('mistakes')||'').split(',').map(item=>item.trim()).filter(Boolean),
   lessons_learned:String(form.get('lessons_learned')||'').trim()||null,
   notes:String(form.get('notes')||'').trim()||null
  };
  let tradeId=editingTrade?.id||'';
  if(editingTrade){
   const {error:updateError}=await supabase.from('trades').update(payload).eq('id',editingTrade.id);
   if(updateError){setError(updateError.message);return;}
  }else{
   const {data:created,error:insertError}=await supabase.from('trades').insert(payload).select('id').single();
   if(insertError||!created){setError(insertError?.message||'Could not save this trade.');return;}
   tradeId=created.id;
  }
  for(const file of files){
   const safeName=file.name.replace(/[^a-zA-Z0-9._-]/g,'_');
   const storagePath=session.user.id+'/trades/'+tradeId+'/'+crypto.randomUUID()+'_'+safeName;
   const {error:uploadError}=await supabase.storage.from('alltradesview-private').upload(storagePath,file,{contentType:file.type,upsert:false});
   if(uploadError){setError('Trade saved, but a file could not be uploaded: '+uploadError.message);break;}
   const {error:attachmentError}=await supabase.from('trade_attachments').insert({user_id:session.user.id,trade_id:tradeId,storage_path:storagePath,file_name:file.name,content_type:file.type,file_size_bytes:file.size});
   if(attachmentError){await supabase.storage.from('alltradesview-private').remove([storagePath]);setError('Trade saved, but attachment details could not be saved: '+attachmentError.message);break;}
  }
  setShowTrade(false);setEditingTrade(null);await refresh();
 }

 async function deleteTrade(id:string) {
  if(!supabase||!window.confirm('Permanently delete this trade and its evidence files?'))return;
  const files=tradeAttachments.filter(file=>file.trade_id===id);
  if(files.length){const {error:fileError}=await supabase.storage.from('alltradesview-private').remove(files.map(file=>file.storage_path));if(fileError){setError(fileError.message);return;}}
  const {error:deleteError}=await supabase.from('trades').delete().eq('id',id);if(deleteError)setError(deleteError.message);else await refresh();
 }

 async function openTradeAttachment(path:string) {
  if(!supabase)return;const {data,error:linkError}=await supabase.storage.from('alltradesview-private').createSignedUrl(path,60);
  if(linkError||!data){setError(linkError?.message||'Could not open this attachment.');return;}window.open(data.signedUrl,'_blank','noopener,noreferrer');
 }

 async function deleteTradeAttachment(attachment:TradeAttachment) {
  if(!supabase||!window.confirm('Delete this trade attachment?'))return;
  const {error:fileError}=await supabase.storage.from('alltradesview-private').remove([attachment.storage_path]);
  if(fileError){setError(fileError.message);return;}
  const {error:rowError}=await supabase.from('trade_attachments').delete().eq('id',attachment.id);
  if(rowError)setError(rowError.message);else await refresh();
 }

 async function deleteOwnAccount(event:FormEvent<HTMLFormElement>) {
  event.preventDefault();if(!supabase||!session)return;
  const form=new FormData(event.currentTarget);const password=String(form.get('password')||'');const confirmation=String(form.get('confirmation')||'');
  if(confirmation!=='DELETE'){setError('Type DELETE exactly to confirm permanent deletion.');return;}
  if(!session.user.email){setError('A password reauthentication method is not available for this account. Contact support.');return;}
  const {error:reauthError}=await supabase.auth.signInWithPassword({email:session.user.email,password});
  if(reauthError){setError('Reauthentication failed: '+reauthError.message);return;}
  const {data,error:invokeError}=await supabase.functions.invoke('delete-account',{body:{confirmation:'DELETE'}});
  if(invokeError||data?.error){setError(invokeError?.message||data?.error||'Account deletion failed.');return;}
  setShowDeleteAccount(false);setSession(null);setShowAuth(false);
 }

 async function savePropRule(event:FormEvent<HTMLFormElement>) {
  event.preventDefault();if(!supabase||!session)return;const form=new FormData(event.currentTarget);
  const {error:insertError}=await supabase.from('prop_firm_rules').insert({user_id:session.user.id,prop_firm_account_id:String(form.get('prop_firm_account_id')),rule_name:String(form.get('rule_name')).trim(),rule_type:String(form.get('rule_type')),threshold_value:form.get('threshold_value')?Number(form.get('threshold_value')):null,threshold_unit:String(form.get('threshold_unit')||'').trim()||null,description:String(form.get('description')||'').trim()||null});
  if(insertError){setError(insertError.message);return;}setShowRule(false);await refresh();
 }

 async function deletePropRule(rule:PropFirmRule) {
  if(!supabase||!window.confirm('Delete this prop firm rule?'))return;const {error:deleteError}=await supabase.from('prop_firm_rules').delete().eq('id',rule.id);if(deleteError)setError(deleteError.message);else await refresh();
 }

 async function saveChallenge(event:FormEvent<HTMLFormElement>) {
  event.preventDefault();if(!supabase||!session)return;const form=new FormData(event.currentTarget);
  const payload={prop_firm_account_id:String(form.get('prop_firm_account_id')),phase_name:String(form.get('phase_name')).trim(),status:String(form.get('status')),started_at:String(form.get('started_at')||'')||null,completed_at:String(form.get('completed_at')||'')||null,starting_balance:Number(form.get('starting_balance')),current_balance:form.get('current_balance')?Number(form.get('current_balance')):null,profit_target:form.get('profit_target')?Number(form.get('profit_target')):null,daily_drawdown_limit:form.get('daily_drawdown_limit')?Number(form.get('daily_drawdown_limit')):null,overall_drawdown_limit:form.get('overall_drawdown_limit')?Number(form.get('overall_drawdown_limit')):null,notes:String(form.get('notes')||'').trim()||null};
  const result=editingChallenge?await supabase.from('prop_firm_challenges').update(payload).eq('id',editingChallenge.id):await supabase.from('prop_firm_challenges').insert({...payload,user_id:session.user.id});
  if(result.error){setError(result.error.message);return;}setShowChallenge(false);setEditingChallenge(null);await refresh();
 }

 async function deleteChallenge(challenge:PropFirmChallenge) {
  if(!supabase||!window.confirm('Delete this challenge record?'))return;const {error:deleteError}=await supabase.from('prop_firm_challenges').delete().eq('id',challenge.id);if(deleteError)setError(deleteError.message);else await refresh();
 }

 async function saveStrategy(event:FormEvent<HTMLFormElement>) {
  event.preventDefault();if(!supabase||!session)return;const form=new FormData(event.currentTarget);
  const payload={name:String(form.get('name')).trim(),description:String(form.get('description')||'').trim()||null,entry_rules:String(form.get('entry_rules')||'').trim()||null,exit_rules:String(form.get('exit_rules')||'').trim()||null,risk_rules:String(form.get('risk_rules')||'').trim()||null};
  const result=editingStrategy?await supabase.from('trading_strategies').update(payload).eq('id',editingStrategy.id):await supabase.from('trading_strategies').insert({...payload,user_id:session.user.id,environment});
  if(result.error){setError(result.error.message);return;}setShowStrategy(false);setEditingStrategy(null);await refresh();
 }

 async function archiveStrategy(strategy:TradingStrategy) {
  if(!supabase||!window.confirm('Archive this strategy? Its historical notes will be preserved.'))return;
  const {error:updateError}=await supabase.from('trading_strategies').update({is_archived:true}).eq('id',strategy.id);if(updateError)setError(updateError.message);else await refresh();
 }

 async function saveSupportRequest(event:FormEvent<HTMLFormElement>) {
  event.preventDefault();if(!supabase||!session)return;
  const form=new FormData(event.currentTarget);
  const {error:insertError}=await supabase.from('support_requests').insert({user_id:session.user.id,subject:String(form.get('subject')).trim(),message:String(form.get('message')).trim(),priority:String(form.get('priority')||'normal')});
  if(insertError){setError(insertError.message);return;}
  setShowSupport(false);await refresh();
 }

 async function saveSettings(event:FormEvent<HTMLFormElement>) {
  event.preventDefault();if(!supabase||!session)return;
  const form=new FormData(event.currentTarget);const password=String(form.get('new_password')||'');
  const {error:profileError}=await supabase.from('profiles').update({display_name:String(form.get('display_name')||'').trim()||null,timezone:String(form.get('timezone')||'UTC'),base_currency:String(form.get('base_currency')||'USD').toUpperCase()}).eq('id',session.user.id);
  if(profileError){setError(profileError.message);return;}
  const {error:preferenceError}=await supabase.from('user_preferences').upsert({user_id:session.user.id,default_risk_percent:form.get('default_risk_percent')?Number(form.get('default_risk_percent')):null,default_lot_size:form.get('default_lot_size')?Number(form.get('default_lot_size')):null,preferred_session:String(form.get('preferred_session')||'')||null,theme:String(form.get('theme')||'system'),notifications_enabled:form.get('notifications_enabled')==='on'});
  if(preferenceError){setError(preferenceError.message);return;}
  if(password){const {error:passwordError}=await supabase.auth.updateUser({password});if(passwordError){setError(passwordError.message);return;}}
  setProfile({display_name:String(form.get('display_name')||''),timezone:String(form.get('timezone')||'UTC'),base_currency:String(form.get('base_currency')||'USD')});
  setPreferences({default_risk_percent:form.get('default_risk_percent')?Number(form.get('default_risk_percent')):null,default_lot_size:form.get('default_lot_size')?Number(form.get('default_lot_size')):null,preferred_session:String(form.get('preferred_session')||'')||null,theme:String(form.get('theme')||'system'),notifications_enabled:form.get('notifications_enabled')==='on'});
  setError('Settings saved.');
 }

 async function saveCertificate(event:FormEvent<HTMLFormElement>) {
  event.preventDefault();if(!supabase||!session)return;
  const form=new FormData(event.currentTarget);const file=form.get('file');
  if(!(file instanceof File)||file.size===0){setError('Choose a certificate file first.');return;}
  if(file.size>10485760||!['image/jpeg','image/png','image/webp','application/pdf'].includes(file.type)){setError('Use a JPG, PNG, WebP or PDF file up to 10 MB.');return;}
  const safeName=file.name.replace(/[^a-zA-Z0-9._-]/g,'_');const path=session.user.id+'/certificates/'+crypto.randomUUID()+'_'+safeName;
  const {error:uploadError}=await supabase.storage.from('alltradesview-private').upload(path,file,{contentType:file.type,upsert:false});
  if(uploadError){setError(uploadError.message);return;}
  const {error:insertError}=await supabase.from('certificates').insert({user_id:session.user.id,title:String(form.get('title')).trim(),issuer:String(form.get('issuer')||'').trim()||null,issued_at:String(form.get('issued_at')||'')||null,storage_path:path,notes:String(form.get('notes')||'').trim()||null});
  if(insertError){await supabase.storage.from('alltradesview-private').remove([path]);setError(insertError.message);return;}
  setShowCertificate(false);await refresh();
 }

 async function openCertificate(path:string) {
  if(!supabase)return;const {data,error:linkError}=await supabase.storage.from('alltradesview-private').createSignedUrl(path,60);
  if(linkError||!data){setError(linkError?.message||'Could not open this file.');return;}window.open(data.signedUrl,'_blank','noopener,noreferrer');
 }

 async function deleteCertificate(certificate:Certificate) {
  if(!supabase||!window.confirm('Delete this certificate and its uploaded file?'))return;
  if(certificate.storage_path){const {error:fileError}=await supabase.storage.from('alltradesview-private').remove([certificate.storage_path]);if(fileError){setError(fileError.message);return;}}
  const {error:deleteError}=await supabase.from('certificates').delete().eq('id',certificate.id);if(deleteError)setError(deleteError.message);else await refresh();
 }

 async function deletePayout(payout:Payout) {
  if(!supabase||!window.confirm('Delete this payout record?'))return;const {error:deleteError}=await supabase.from('payouts').delete().eq('id',payout.id);if(deleteError)setError(deleteError.message);else await refresh();
 }

 async function updatePayoutStatus(id:string,status:Payout['status']) {
  if(!supabase)return;
  const {error:updateError}=await supabase.from('payouts').update({status,paid_at:status==='paid'?new Date().toISOString():null}).eq('id',id);
  if(updateError)setError(updateError.message);else await refresh();
 }

 async function savePayout(event:FormEvent<HTMLFormElement>) {
  event.preventDefault();if(!supabase||!session)return;
  const form=new FormData(event.currentTarget);
  const {error:insertError}=await supabase.from('payouts').insert({user_id:session.user.id,prop_firm_account_id:String(form.get('prop_firm_account_id')),amount:Number(form.get('amount')),currency:String(form.get('currency')||'USD').toUpperCase(),status:'pending',requested_at:new Date(String(form.get('requested_at'))).toISOString(),reference:String(form.get('reference')||'').trim()||null,notes:String(form.get('notes')||'').trim()||null});
  if(insertError){setError(insertError.message);return;}
  setShowPayout(false);await refresh();
 }

 async function saveGoal(event:FormEvent<HTMLFormElement>) {
  event.preventDefault();if(!supabase||!session)return;
  const form=new FormData(event.currentTarget);
  const payload={title:String(form.get('title')).trim(),metric:String(form.get('metric')),target_value:Number(form.get('target_value')),starts_on:String(form.get('starts_on')||'')||null,ends_on:String(form.get('ends_on')||'')||null};
  const result=editingGoal?await supabase.from('trading_goals').update(payload).eq('id',editingGoal.id):await supabase.from('trading_goals').insert({...payload,user_id:session.user.id,environment});
  if(result.error){setError(result.error.message);return;}
  setShowGoal(false);setEditingGoal(null);await refresh();
 }

 async function updateGoal(id:string,changes:Partial<Pick<TradingGoal,'is_completed'>>) {
  if(!supabase)return;const {error:updateError}=await supabase.from('trading_goals').update(changes).eq('id',id);if(updateError)setError(updateError.message);else await refresh();
 }

 async function deleteGoal(goal:TradingGoal) {
  if(!supabase||!window.confirm('Delete this trading goal?'))return;const {error:deleteError}=await supabase.from('trading_goals').delete().eq('id',goal.id);if(deleteError)setError(deleteError.message);else await refresh();
 }

 async function saveTransaction(event:FormEvent<HTMLFormElement>) {
  event.preventDefault();if(!supabase||!session)return;
  const form=new FormData(event.currentTarget);
  const payload={trading_account_id:String(form.get('trading_account_id')),transaction_type:String(form.get('transaction_type')),amount:Number(form.get('amount')),currency:String(form.get('currency')||'USD').toUpperCase(),occurred_at:new Date(String(form.get('occurred_at'))).toISOString(),description:String(form.get('description')||'').trim()||null};
  const result=editingTransaction?await supabase.from('financial_transactions').update(payload).eq('id',editingTransaction.id):await supabase.from('financial_transactions').insert({...payload,user_id:session.user.id});
  if(result.error){setError(result.error.message);return;}
  setShowTransaction(false);setEditingTransaction(null);await refresh();
 }

 async function deleteTransaction(transaction:FinancialTransaction) {
  if(!supabase||!window.confirm('Delete this financial record?'))return;const {error:deleteError}=await supabase.from('financial_transactions').delete().eq('id',transaction.id);if(deleteError)setError(deleteError.message);else await refresh();
 }

 async function savePropFirm(event:FormEvent<HTMLFormElement>) {
  event.preventDefault();if(!supabase||!session)return;
  const form=new FormData(event.currentTarget);
  const firmName=String(form.get('firm_name')).trim();const program=String(form.get('program_name')||'').trim()||null;
  const size=Number(form.get('account_size'));const currency=String(form.get('currency')||'USD').toUpperCase();
  const payload={firm_name:firmName,program_name:program,account_size:size,currency,phase:String(form.get('phase')||'').trim()||null,profit_target:form.get('profit_target')?Number(form.get('profit_target')):null,daily_loss_limit:form.get('daily_loss_limit')?Number(form.get('daily_loss_limit')):null,max_loss_limit:form.get('max_loss_limit')?Number(form.get('max_loss_limit')):null};
  if(editingPropFirm){
   const {error:firmError}=await supabase.from('prop_firm_accounts').update(payload).eq('id',editingPropFirm.id);
   if(firmError){setError(firmError.message);return;}
   if(editingPropFirm.trading_account_id){const {error:accountError}=await supabase.from('trading_accounts').update({name:firmName+(program?' · '+program:''),currency,initial_balance:size}).eq('id',editingPropFirm.trading_account_id);if(accountError){setError(accountError.message);return;}}
  }else{
   const {data:account,error:accountError}=await supabase.from('trading_accounts').insert({user_id:session.user.id,environment:'prop_firm',name:firmName+(program?' · '+program:''),currency,initial_balance:size,is_default:false}).select('id').single();
   if(accountError||!account){setError(accountError?.message||'Could not create linked trading account.');return;}
   const {error:firmError}=await supabase.from('prop_firm_accounts').insert({...payload,user_id:session.user.id,trading_account_id:account.id});
   if(firmError){await supabase.from('trading_accounts').delete().eq('id',account.id);setError(firmError.message);return;}
  }
  setShowPropFirm(false);setEditingPropFirm(null);await refresh();
 }

 async function deletePropFirm(firm:PropFirm) {
  if(!supabase||!window.confirm('Delete this prop firm record? Existing trade history will be preserved.'))return;
  const {error:deleteError}=await supabase.from('prop_firm_accounts').delete().eq('id',firm.id);
  if(deleteError)setError(deleteError.message);else await refresh();
 }

 async function saveJournal(event:FormEvent<HTMLFormElement>) {
  event.preventDefault();if(!supabase||!session)return;
  const form=new FormData(event.currentTarget);
  const payload={title:String(form.get('title')).trim(),content:String(form.get('content')||'').trim(),mood:String(form.get('mood')||'').trim()||null,confidence_score:form.get('confidence_score')?Number(form.get('confidence_score')):null,discipline_score:form.get('discipline_score')?Number(form.get('discipline_score')):null};
  const result=editingJournal?await supabase.from('journals').update(payload).eq('id',editingJournal.id):await supabase.from('journals').insert({...payload,user_id:session.user.id,environment});
  if(result.error){setError(result.error.message);return;}
  setShowJournal(false);setEditingJournal(null);await refresh();
 }

 async function deleteJournal(entry:JournalEntry) {
  if(!supabase||!window.confirm('Delete this journal entry?'))return;
  const {error:deleteError}=await supabase.from('journals').delete().eq('id',entry.id);
  if(deleteError)setError(deleteError.message);else await refresh();
 }

 async function saveWorkspace(event:FormEvent<HTMLFormElement>) {
  event.preventDefault();if(!supabase||!session)return;
  const form=new FormData(event.currentTarget);
  const payload={name:String(form.get('name')).trim(),instrument:String(form.get('instrument')||'').trim()||null,strategy_name:String(form.get('strategy_name')||'').trim()||null,starting_balance:Number(form.get('starting_balance')||0),currency:String(form.get('currency')||'USD').toUpperCase()};
  const result=editingWorkspace?await supabase.from('testing_workspaces').update(payload).eq('id',editingWorkspace.id):await supabase.from('testing_workspaces').insert({...payload,user_id:session.user.id,environment});
  if(result.error){setError(result.error.message);return;}
  setShowWorkspace(false);setEditingWorkspace(null);await refresh();
 }

 async function deleteWorkspace(workspace:TestingWorkspace) {
  if(!supabase||!window.confirm('Delete this testing workspace? Workspaces with linked trades cannot be deleted.'))return;
  const {error:deleteError}=await supabase.from('testing_workspaces').delete().eq('id',workspace.id);
  if(deleteError)setError(deleteError.message);else{if(scopeId===workspace.id)setScopeId('');await refresh();}
 }

 async function saveAccount(event:FormEvent<HTMLFormElement>) {
  event.preventDefault();if(!supabase||!session)return;
  const form=new FormData(event.currentTarget);
  const payload={name:String(form.get('name')).trim(),broker:String(form.get('broker')||'').trim()||null,currency:String(form.get('currency')||'USD').toUpperCase(),initial_balance:Number(form.get('initial_balance')||0)};
  const result=editingAccount?await supabase.from('trading_accounts').update(payload).eq('id',editingAccount.id):await supabase.from('trading_accounts').insert({...payload,user_id:session.user.id,environment,is_default:accounts.length===0});
  if(result.error){setError(result.error.message);return;}
  setShowAccount(false);setEditingAccount(null);await refresh();
 }

 async function archiveAccount(id:string) {
  if(!supabase||!window.confirm('Archive this account? Its trading history will be preserved.'))return;
  const {error:archiveError}=await supabase.from('trading_accounts').update({is_archived:true,is_default:false}).eq('id',id);
  if(archiveError)setError(archiveError.message);
  else {if(scopeId===id)setScopeId(accounts.find(account=>account.id!==id)?.id||'');await refresh();}
 }

 if(!supabaseConfigured)return <SetupScreen/>;
 if(loading)return <div className="loading-screen"><div className="brand-mark"><img src="/logo.svg" alt=""/></div><span>Loading ALLTRADESVIEW</span></div>;
 if(!session){const path=window.location.pathname;if(path!=='/'&&path!=='/index.html'&&!showAuth)return <PublicInfoPage path={path}/>;return showAuth?<AuthScreen mode={authMode} setMode={setAuthMode} onSubmit={authenticate} busy={busy} error={authError} onBack={()=>setShowAuth(false)}/>:<LandingPage onSignIn={()=>{setAuthMode('signin');setShowAuth(true);}} onSignUp={()=>{setAuthMode('signup');setShowAuth(true);}}/>;}

 if(recoveryMode)return <PasswordRecoveryScreen onSubmit={async password=>{const {error:updateError}=await supabase!.auth.updateUser({password});if(updateError)setAuthError(updateError.message);else{setRecoveryMode(false);setAuthError('Password updated. You can now continue.');}}} error={authError}/>;
 const pageTitle=page==='Overview'?'Trading overview':page;
 return <div className="app-shell">
  <aside className={mobileNav?'sidebar open':'sidebar'}>
   <div className="brand"><div className="brand-mark"><img src="/logo.svg" alt=""/></div><div><strong>ALLTRADESVIEW</strong><small>TRADING WORKSPACE</small></div><button className="icon-button close-nav" onClick={()=>setMobileNav(false)}><X size={18}/></button></div>
   <div className="workspace-label">WORKSPACE</div>
   <div className="environment-select"><span className="env-dot"/><select value={environment} onChange={e=>{setEnvironment(e.target.value as Environment);setScopeId('');setPage('Overview');}}>{environments.map(env=><option value={env.id} key={env.id}>{env.label}</option>)}</select></div>
   <nav>{navigation.map(group=><div className="nav-group" key={group.title}><p>{group.title}</p>{group.items.map(([label,Icon])=><button key={label} className={page===label?'nav-item active':'nav-item'} onClick={()=>{if(label==='Backtesting'||label==='Forward testing'){setEnvironment(label==='Backtesting'?'backtesting':'forward_testing');setScopeId('');}else if(label==='Prop firms'||label==='Prop firm rules'||label==='Challenges'||label==='Payouts'){setEnvironment('prop_firm');setScopeId('');}else if((label==='Trading accounts'||label==='Financial records')&&(environment==='backtesting'||environment==='forward_testing')){setEnvironment('personal');setScopeId('');}setPage(label);setMobileNav(false);}}><Icon size={17}/><span>{label}</span></button>)}</div>)}</nav>
   {isAdmin&&<div className="nav-group admin-nav"><p>ADMINISTRATION</p><button className={page==='Admin'?'nav-item active':'nav-item'} onClick={()=>{setPage('Admin');setMobileNav(false);}}><ShieldCheck size={17}/><span>Admin console</span></button></div>}
   <div className="sidebar-bottom"><div className="security-note"><ShieldCheck size={17}/><span>Your trading data is private and protected.</span></div><button className="profile-row" onClick={()=>supabase?.auth.signOut()}><div className="avatar">{(session.user.email||'T')[0].toUpperCase()}</div><div className="profile-copy"><b>{session.user.email?.split('@')[0]}</b><small>Personal workspace</small></div><LogOut size={16}/></button></div>
  </aside>
  <main className="main-area">
   <header className="topbar"><button className="icon-button mobile-menu" onClick={()=>setMobileNav(true)}><Menu size={20}/></button><div className="breadcrumb">Workspace <span>/</span> <b>{pageTitle}</b></div><div className="topbar-right"><span className="live-status"><i/> Synced workspace</span><button className="avatar top-avatar" onClick={()=>supabase?.auth.signOut()}>{(session.user.email||'T')[0].toUpperCase()}</button></div></header>
   <section className="page-content">
    <div className="page-heading"><div><div className="eyebrow">{environments.find(e=>e.id===environment)?.label.toUpperCase()}</div><h1>{pageTitle}</h1><p>{page==='Overview'?'A clear view of your trading activity and decision-making.':'Manage and review your '+page.toLowerCase()+' records.'}</p></div><div className="heading-actions">{scopeOptions.length>0&&<select className="scope-select" value={scopeId} onChange={e=>setScopeId(e.target.value)} aria-label="Select account or testing workspace">{scopeOptions.map(option=><option key={option.id} value={option.id}>{option.label}</option>)}</select>}{(environment==='personal'||environment==='prop_firm')&&<button className="button button-secondary" onClick={()=>setShowAccount(true)}><Plus size={16}/> Add account</button>}{(environment==='backtesting'||environment==='forward_testing')&&<button className="button button-secondary" onClick={()=>setShowWorkspace(true)}><Plus size={16}/> Add workspace</button>}{((environment==='personal'||environment==='prop_firm')?accounts.length>0:workspaces.length>0)&&<button className="button button-primary" onClick={()=>setShowTrade(true)}><Plus size={16}/> Record a trade</button>}</div></div>
    {error&&<div className="alert error-alert">{error}<button onClick={()=>setError('')}><X size={15}/></button></div>}
    {dataLoading&&<div className="inline-loading">Loading your records…</div>}
    {page==='Admin'&&isAdmin?<AdminConsole/>:page==='Admin'?<EmptyState title="Administrator access required" body="This account does not have an administrator role."/>:page==='Overview'&&<><div className="metric-grid">
      <Metric label="Net trading P&L" value={metrics.closed?money(metrics.netPnl,accounts.find(a=>a.id===scopeId)?.currency||workspaces.find(w=>w.id===scopeId)?.currency||'USD'):'—'} detail={metrics.closed+' closed trades'} icon={ChartNoAxesCombined}/>
      <Metric label="Win rate" value={metrics.winRate===null?'—':metrics.winRate.toFixed(1)+'%'} detail={metrics.closed?metrics.wins+' wins · '+metrics.losses+' losses':'Calculated from closed trades'} icon={Target}/>
      <Metric label="Profit factor" value={metrics.profitFactor===null?'—':metrics.profitFactor.toFixed(2)} detail="Gross profit ÷ gross loss" icon={Activity}/>
      <Metric label="Trades recorded" value={String(scopedTrades.length)} detail={scopedTrades.filter(t=>t.status==='open').length+' currently open'} icon={BookOpen}/>
     </div><div className="content-grid">
      <section className="panel"><div className="panel-header"><div><h2>Recent trades</h2><p>Your latest recorded positions</p></div><button className="text-button" onClick={()=>setPage('Trade journal')}>View journal <ArrowUpRight size={15}/></button></div><TradeTable trades={scopedTrades.slice(0,6)} currency={accounts.find(a=>a.id===scopeId)?.currency||workspaces.find(w=>w.id===scopeId)?.currency||'USD'}/></section>
      <section className="panel"><div className="panel-header"><div><h2>{environment==='backtesting'||environment==='forward_testing'?'Testing workspaces':'Trading accounts'}</h2><p>{environment==='backtesting'||environment==='forward_testing'?'Dedicated test records and strategies':'Accounts in this environment'}</p></div>{(environment==='backtesting'||environment==='forward_testing')?<button className="icon-button" onClick={()=>setShowWorkspace(true)}><Plus size={17}/></button>:<button className="icon-button" onClick={()=>setShowAccount(true)}><Plus size={17}/></button>}</div>{environment==='backtesting'||environment==='forward_testing'?(workspaces.length?<div className="account-list">{workspaces.map(w=><div className="account-item" key={w.id}><div className="account-icon"><FlaskConical size={17}/></div><div className="account-info"><b>{w.name}</b><small>{w.instrument||'Instrument not set'} · {w.strategy_name||'Strategy not set'}</small></div><strong>{money(w.starting_balance,w.currency)}</strong></div>)}</div>:<EmptyState title="No testing workspace yet" body="Create a dedicated workspace before recording test trades." action="Add workspace" onClick={()=>setShowWorkspace(true)}/>):accounts.length?<div className="account-list">{accounts.slice(0,5).map(account=><AccountRow account={account} key={account.id} onEdit={()=>{setEditingAccount(account);setShowAccount(true);}} onArchive={()=>void archiveAccount(account.id)}/>)}</div>:<EmptyState title="No trading accounts yet" body="Create an account to organise trades and balances." action="Add an account" onClick={()=>setShowAccount(true)}/>}</section>
     </div><section className="panel"><div className="panel-header"><div><h2>Trading journal</h2><p>Your recorded trades and reflections live here.</p></div><button className="text-button" onClick={()=>setPage('Trade journal')}>Open journal <ArrowUpRight size={15}/></button></div><EmptyState title="Build your trading record" body="Record a trade with its setup, execution and outcome. Your performance metrics update from saved records only." action="Record your first trade" onClick={()=>setShowTrade(true)}/></section></>}
    {page==='Trade journal'&&<section className="panel"><div className="panel-header"><div><h2>Trade history</h2><p>Review positions in {environments.find(e=>e.id===environment)?.label.toLowerCase()}.</p></div>{((environment==='personal'||environment==='prop_firm')?accounts.length>0:workspaces.length>0)&&<button className="button button-primary" onClick={()=>setShowTrade(true)}><Plus size={16}/> Add trade</button>}</div><div className="table-toolbar"><div className="search-field"><Search size={16}/><input placeholder="Search symbol" value={search} onChange={e=>setSearch(e.target.value)}/></div><span>{filteredTrades.length} records</span></div><TradeTable trades={filteredTrades} currency={accounts.find(a=>a.id===scopeId)?.currency||workspaces.find(w=>w.id===scopeId)?.currency||'USD'} detailed attachments={tradeAttachments} onViewAttachments={trade=>setViewingAttachments(trade)} onEdit={trade=>{setEditingTrade(trade);setShowTrade(true);}} onDelete={id=>void deleteTrade(id)}/><div className="journal-subpanel"><div className="panel-header"><div><h2>Trading notes & reflections</h2><p>Capture the thinking behind your trades in this environment.</p></div><button className="button button-secondary" onClick={()=>{setEditingJournal(null);setShowJournal(true);}}><Plus size={15}/> New entry</button></div>{journals.length?<div className="journal-list">{journals.map(entry=><article key={entry.id}><div className="account-icon"><BookOpen size={16}/></div><div><b>{entry.title}</b><p>{entry.content.slice(0,180)}</p></div><time>{new Date(entry.created_at).toLocaleDateString()}</time><div className="row-actions"><button className="text-button" onClick={()=>{setEditingJournal(entry);setShowJournal(true);}}>Edit</button><button className="icon-button delete-button" title="Delete journal entry" onClick={()=>void deleteJournal(entry)}><X size={15}/></button></div></article>)}</div>:<EmptyState title="No journal entries yet" body="Write a reflection, record your mindset or capture a lesson learned." action="Write first entry" onClick={()=>setShowJournal(true)}/>}</div></section>}
    {page==='Trading accounts'&&<section className="panel"><div className="panel-header"><div><h2>Accounts</h2><p>Track starting balances and group trades by account.</p></div><button className="button button-primary" onClick={()=>setShowAccount(true)}><Plus size={16}/> New account</button></div>{accounts.length?<div className="account-list large">{accounts.map(account=><AccountRow account={account} key={account.id} onEdit={()=>{setEditingAccount(account);setShowAccount(true);}} onArchive={()=>void archiveAccount(account.id)}/>)}</div>:<EmptyState title="No accounts created" body="Add your first account to organise trading activity." action="Create account" onClick={()=>setShowAccount(true)}/>}</section>}
    {page==='Risk calculator'&&<section className="risk-layout"><div className="panel"><div className="panel-header"><div><h2>Position size calculator</h2><p>Estimate volume from a cash risk limit and stop distance.</p></div></div><div className="form-grid"><label>Account balance<input type="number" min="0" step="any" value={riskBalance} onChange={e=>setRiskBalance(e.target.value)}/></label><label>Risk per trade (%)<input type="number" min="0" max="100" step="any" value={riskPercent} onChange={e=>setRiskPercent(e.target.value)}/></label><label>Stop distance (pips)<input type="number" min="0" step="any" value={stopPips} onChange={e=>setStopPips(e.target.value)}/></label><label>Target distance (pips)<input type="number" min="0" step="any" value={targetPips} onChange={e=>setTargetPips(e.target.value)}/></label><label className="full-field">Pip value per standard lot (account currency)<input type="number" min="0" step="any" value={pipValue} onChange={e=>setPipValue(e.target.value)}/></label></div><p className="form-hint">Enter the pip value for the instrument and account currency you are trading. This varies by pair, lot size and conversion rate.</p></div><div className="panel risk-results"><div className="eyebrow">CALCULATED VALUES</div><div><small>Cash risk</small><strong>{money(riskAmount,accounts.find(a=>a.id===scopeId)?.currency||workspaces.find(w=>w.id===scopeId)?.currency||'USD')}</strong></div><div><small>Estimated position size</small><strong>{positionLots===null?'—':positionLots.toFixed(3)+' lots'}</strong></div><div><small>Reward to risk</small><strong>{rewardRisk===null?'—':'1 : '+rewardRisk.toFixed(2)}</strong></div><p>Calculator output is an estimate. Confirm pip value, contract size and account currency conversion with your broker before placing an order.</p></div></section>}
    {page==='Performance'&&<><div className="metric-grid"><Metric label="Closed trades" value={String(metrics.closed)} detail="Completed positions" icon={BookOpen}/><Metric label="Win rate" value={metrics.winRate===null?'—':metrics.winRate.toFixed(1)+'%'} detail="Winning trades / closed trades" icon={Target}/><Metric label="Net P&L" value={metrics.closed?money(metrics.netPnl,accounts.find(a=>a.id===scopeId)?.currency||workspaces.find(w=>w.id===scopeId)?.currency||'USD'):'—'} detail="Recorded trade outcomes" icon={ChartNoAxesCombined}/><Metric label="Average R" value={metrics.averageR===null?'—':metrics.averageR.toFixed(2)+'R'} detail="Average recorded R multiple" icon={Activity}/></div><section className="panel"><div className="panel-header"><div><h2>Strategy performance</h2><p className="muted-copy">Results from closed trades linked to each strategy in this selected account or workspace.</p></div></div>{strategyStats.length?<div className="table-wrap"><table><thead><tr><th>Strategy</th><th>Trades</th><th>Win rate</th><th className="align-right">Net P&L</th></tr></thead><tbody>{strategyStats.map(stat=><tr key={stat.id}><td>{stat.name}</td><td>{stat.count}</td><td>{stat.winRate?.toFixed(1)}%</td><td className="align-right">{money(stat.netPnl,accounts.find(a=>a.id===scopeId)?.currency||workspaces.find(w=>w.id===scopeId)?.currency||'USD')}</td></tr>)}</tbody></table></div>:<EmptyState title="No strategy results yet" body="Link a strategy when recording trades to build strategy-level performance statistics."/>}</section></>}
    {page==='Prop firm rules'&&<section className="panel"><div className="panel-header"><div><h2>Prop firm rules</h2><p>Keep challenge and funded-account constraints in one place.</p></div><button className="button button-primary" onClick={()=>setShowRule(true)} disabled={!propFirms.length}><Plus size={16}/> Add rule</button></div>{propFirms.length?propRules.length?<div className="table-wrap"><table><thead><tr><th>Firm</th><th>Rule</th><th>Type</th><th>Threshold</th><th>Status</th><th>Action</th></tr></thead><tbody>{propRules.map(rule=><tr key={rule.id}><td>{propFirms.find(f=>f.id===rule.prop_firm_account_id)?.firm_name||'—'}</td><td>{rule.rule_name}</td><td>{rule.rule_type.replaceAll('_',' ')}</td><td>{rule.threshold_value??'—'} {rule.threshold_unit||''}</td><td>{rule.is_active?'Active':'Inactive'}</td><td><button className="icon-button delete-button" title="Delete rule" onClick={()=>void deletePropRule(rule)}><X size={15}/></button></td></tr>)}</tbody></table></div>:<EmptyState title="No rules recorded" body="Add the limits and conditions for each prop firm account." action="Add rule" onClick={()=>setShowRule(true)}/>:<EmptyState title="Add a prop firm account first" body="Rules must be linked to a prop firm account." action="Open prop firms" onClick={()=>setPage('Prop firms')}/>}</section>}
    {page==='Challenges'&&<section className="panel"><div className="panel-header"><div><h2>Challenge tracking</h2><p>Track evaluation phases, balances and drawdown limits.</p></div><button className="button button-primary" onClick={()=>{setEditingChallenge(null);setShowChallenge(true);}} disabled={!propFirms.length}><Plus size={16}/> Add challenge</button></div>{propFirms.length?challenges.length?<div className="table-wrap"><table><thead><tr><th>Firm</th><th>Phase</th><th>Status</th><th>Starting balance</th><th>Current balance</th><th>Profit target</th><th>Actions</th></tr></thead><tbody>{challenges.map(challenge=><tr key={challenge.id}><td>{propFirms.find(f=>f.id===challenge.prop_firm_account_id)?.firm_name||'—'}</td><td>{challenge.phase_name}</td><td><select className="status-select" value={challenge.status} onChange={event=>void supabase?.from('prop_firm_challenges').update({status:event.target.value}).eq('id',challenge.id).then(({error:e})=>{if(e)setError(e.message);else void refresh();})}><option value="not_started">Not started</option><option value="in_progress">In progress</option><option value="passed">Passed</option><option value="failed">Failed</option><option value="funded">Funded</option></select></td><td>{money(challenge.starting_balance,propFirms.find(f=>f.id===challenge.prop_firm_account_id)?.currency||'USD')}</td><td>{challenge.current_balance===null?'—':money(challenge.current_balance,propFirms.find(f=>f.id===challenge.prop_firm_account_id)?.currency||'USD')}</td><td>{challenge.profit_target===null?'—':challenge.profit_target+'%'}</td><td><div className="row-actions"><button className="text-button" onClick={()=>{setEditingChallenge(challenge);setShowChallenge(true);}}>Edit</button><button className="icon-button delete-button" title="Delete challenge" onClick={()=>void deleteChallenge(challenge)}><X size={15}/></button></div></td></tr>)}</tbody></table></div>:<EmptyState title="No challenges tracked" body="Create a challenge record for an evaluation or funded phase." action="Add challenge" onClick={()=>setShowChallenge(true)}/>:<EmptyState title="Add a prop firm account first" body="Challenge records are linked to a prop firm account." action="Open prop firms" onClick={()=>setPage('Prop firms')}/>}</section>}
    {(page==='Backtesting'||page==='Forward testing')&&<section className="panel"><div className="panel-header"><div><h2>{page} workspaces</h2><p>Independent {page.toLowerCase()} records. Trades and performance remain separate from live trading.</p></div><button className="button button-primary" onClick={()=>{setEditingWorkspace(null);setShowWorkspace(true);}}><Plus size={16}/> Add workspace</button></div>{workspaces.length?<div className="workspace-list">{workspaces.map(workspace=><article key={workspace.id}><div><b>{workspace.name}</b><p>{workspace.instrument||'Instrument not set'} · {workspace.strategy_name||'Strategy not set'}</p><small>Starting balance {money(workspace.starting_balance,workspace.currency)}</small></div><div className="row-actions"><button className="text-button" onClick={()=>{setScopeId(workspace.id);setEditingWorkspace(workspace);setShowWorkspace(true);}}>Edit</button><button className="icon-button delete-button" title="Delete workspace" onClick={()=>void deleteWorkspace(workspace)}><X size={15}/></button></div></article>)}</div>:<EmptyState title="No testing workspace" body="Create a workspace before recording backtest or forward-test trades." action="Add workspace" onClick={()=>setShowWorkspace(true)}/>}</section>}
    {page==='Strategies'&&<section className="panel"><div className="panel-header"><div><h2>Trading strategies</h2><p>Document entry, exit and risk rules for {environment.replace('_',' ')}.</p></div><button className="button button-primary" onClick={()=>{setEditingStrategy(null);setShowStrategy(true);}}><Plus size={16}/> Add strategy</button></div>{strategies.length?<div className="strategy-list">{strategies.map(strategy=><article key={strategy.id}><div><b>{strategy.name}</b><p>{strategy.description||'No strategy description yet.'}</p><div className="strategy-tags">{strategy.entry_rules&&<span>Entry rules saved</span>}{strategy.exit_rules&&<span>Exit rules saved</span>}{strategy.risk_rules&&<span>Risk rules saved</span>}</div></div><div className="row-actions"><button className="text-button" onClick={()=>{setEditingStrategy(strategy);setShowStrategy(true);}}>Edit</button><button className="icon-button delete-button" title="Archive strategy" onClick={()=>void archiveStrategy(strategy)}><X size={15}/></button></div></article>)}</div>:<EmptyState title="No strategies recorded" body="Create a strategy to document the rules you follow in this environment." action="Add strategy" onClick={()=>setShowStrategy(true)}/>}</section>}
    {page==='Help & support'&&<section className="panel"><div className="panel-header"><div><h2>Support requests</h2><p>Submit a request and track its status from your workspace.</p></div><button className="button button-primary" onClick={()=>setShowSupport(true)}><Plus size={16}/> New request</button></div>{supportRequests.length?<div className="support-list">{supportRequests.map(ticket=><article key={ticket.id}><div><b>{ticket.subject}</b><p>{ticket.message.slice(0,160)}</p><small>{new Date(ticket.created_at).toLocaleString()} · {ticket.priority}</small></div><span className={ticket.status==='resolved'||ticket.status==='closed'?'status closed':'status open'}>{ticket.status.replaceAll('_',' ')}</span></article>)}</div>:<EmptyState title="No support requests" body="If you need help, create a support request. Your request history will be kept here." action="Create support request" onClick={()=>setShowSupport(true)}/>}</section>}
    {page==='Settings'&&<section className="panel"><div className="panel-header"><div><h2>Profile & trading preferences</h2><p>Manage your personal details, defaults and security.</p></div></div><form key={profile.display_name+"|"+profile.timezone+"|"+profile.base_currency+"|"+preferences.theme} className="form-grid settings-form" onSubmit={saveSettings}><label>Display name<input name="display_name" defaultValue={profile.display_name||''} placeholder="Your name"/></label><label>Time zone<input name="timezone" defaultValue={profile.timezone} placeholder="Africa/Nairobi"/></label><label>Default currency<select name="base_currency" defaultValue={profile.base_currency}><option>USD</option><option>EUR</option><option>GBP</option><option>KES</option><option>JPY</option></select></label><label>Default risk (%)<input name="default_risk_percent" type="number" min="0.01" max="100" step="0.01" defaultValue={preferences.default_risk_percent??''}/></label><label>Default lot size<input name="default_lot_size" type="number" min="0.01" step="0.01" defaultValue={preferences.default_lot_size??''}/></label><label>Preferred session<select name="preferred_session" defaultValue={preferences.preferred_session||''}><option value="">Not set</option><option>Asia</option><option>London</option><option>New York</option><option>London / New York overlap</option></select></label><label>Appearance<select name="theme" defaultValue={preferences.theme}><option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option></select></label><label className="check-label"><input type="checkbox" name="notifications_enabled" defaultChecked={preferences.notifications_enabled}/> Enable notifications</label><label className="full-field">New password <small>(leave blank to keep current password)</small><input name="new_password" type="password" minLength={8} autoComplete="new-password" placeholder="At least 8 characters"/></label><div className="modal-actions full-field"><button type="submit" className="button button-primary">Save settings</button></div></form><div className="danger-zone"><div><b>Delete account permanently</b><p>This permanently deletes your profile, trading records, journal entries and uploaded files. This cannot be undone.</p></div><button className="button button-danger" onClick={()=>setShowDeleteAccount(true)}>Delete account</button></div></section>}
    {page==='Certificates'&&<section className="panel"><div className="panel-header"><div><h2>My certificates</h2><p>Private certificate files and supporting documents.</p></div><button className="button button-primary" onClick={()=>setShowCertificate(true)}><Plus size={16}/> Add certificate</button></div>{certificates.length?<div className="certificate-list">{certificates.map(cert=><article key={cert.id}><div className="certificate-icon"><ClipboardList size={18}/></div><div className="certificate-copy"><b>{cert.title}</b><small>{cert.issuer||'Issuer not specified'}{cert.issued_at?' · '+new Date(cert.issued_at).toLocaleDateString():''}</small></div><button className="text-button" onClick={()=>cert.storage_path&&void openCertificate(cert.storage_path)}>Open file <ArrowUpRight size={14}/></button><button className="icon-button delete-button" title="Delete certificate" onClick={()=>void deleteCertificate(cert)}><X size={15}/></button></article>)}</div>:<EmptyState title="No certificates saved" body="Upload certificates and supporting documents to keep them with your trading records." action="Add certificate" onClick={()=>setShowCertificate(true)}/>}</section>}
    {page==='Payouts'&&<section className="panel"><div className="panel-header"><div><h2>Prop firm payouts</h2><p>Track requested and received payouts against your firm accounts.</p></div><button className="button button-primary" onClick={()=>setShowPayout(true)} disabled={!propFirms.length}><Plus size={16}/> Record payout</button></div>{propFirms.length?payouts.length?<div className="table-wrap"><table><thead><tr><th>Firm account</th><th>Requested</th><th>Paid date</th><th>Status</th><th className="align-right">Amount</th><th>Reference</th><th>Actions</th></tr></thead><tbody>{payouts.map(payout=><tr key={payout.id}><td>{propFirms.find(firm=>firm.id===payout.prop_firm_account_id)?.firm_name||'—'}</td><td>{new Date(payout.requested_at).toLocaleDateString()}</td><td>{payout.paid_at?new Date(payout.paid_at).toLocaleDateString():'—'}</td><td><select className="status-select" value={payout.status} onChange={event=>void updatePayoutStatus(payout.id,event.target.value as Payout['status'])}><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option><option value="paid">Paid</option></select></td><td className="align-right">{money(payout.amount,payout.currency)}</td><td>{payout.reference||'—'}</td><td><button className="icon-button delete-button" title="Delete payout" onClick={()=>void deletePayout(payout)}><X size={15}/></button></td></tr>)}</tbody></table></div>:<EmptyState title="No payouts recorded" body="Record a payout request to keep its amount, status and reference." action="Record payout" onClick={()=>setShowPayout(true)}/>:<EmptyState title="Add a prop firm account first" body="Payout records are linked to a prop firm account." action="Open prop firms" onClick={()=>setPage('Prop firms')}/>}</section>}
    {page==='Goals'&&<section className="panel"><div className="panel-header"><div><h2>Trading goals</h2><p>Set measurable targets for the selected trading environment.</p></div><button className="button button-primary" onClick={()=>{setEditingGoal(null);setShowGoal(true);}}><Plus size={16}/> Add goal</button></div>{goals.length?<div className="goal-list">{goals.map(goal=><article key={goal.id}><div className="goal-icon"><Target size={18}/></div><div className="goal-copy"><b>{goal.title}</b><small>{goal.metric.replace('_',' ')} · Target {goal.target_value}{goal.metric.includes('percent')?'%':''}</small>{goal.ends_on&&<small>Due {new Date(goal.ends_on).toLocaleDateString()}</small>}</div><div className="row-actions"><button className="text-button" onClick={()=>void updateGoal(goal.id,{is_completed:!goal.is_completed})}>{goal.is_completed?'Reopen':'Complete'}</button><button className="text-button" onClick={()=>{setEditingGoal(goal);setShowGoal(true);}}>Edit</button><button className="icon-button delete-button" title="Delete goal" onClick={()=>void deleteGoal(goal)}><X size={15}/></button></div></article>)}</div>:<EmptyState title="No goals set" body="Create a measurable target for this trading environment." action="Add a goal" onClick={()=>setShowGoal(true)}/>}</section>}
    {page==='Financial records'&&<section className="panel"><div className="panel-header"><div><h2>Income & expense records</h2><p>Deposits, withdrawals, fees and other account cash movements.</p></div><button className="button button-primary" onClick={()=>{setEditingTransaction(null);setShowTransaction(true);}} disabled={!accounts.length}><Plus size={16}/> Add transaction</button></div>{accounts.length?transactions.filter(tx=>accounts.some(account=>account.id===tx.trading_account_id)).length?<div className="table-wrap"><table><thead><tr><th>Type</th><th>Account</th><th>Date</th><th>Description</th><th className="align-right">Amount</th><th>Actions</th></tr></thead><tbody>{transactions.filter(tx=>accounts.some(account=>account.id===tx.trading_account_id)).map(tx=><tr key={tx.id}><td>{tx.transaction_type.replace('_',' ')}</td><td>{accounts.find(account=>account.id===tx.trading_account_id)?.name||'—'}</td><td>{new Date(tx.occurred_at).toLocaleDateString()}</td><td>{tx.description||'—'}</td><td className="align-right">{money(tx.amount,tx.currency)}</td><td><div className="row-actions"><button className="text-button" onClick={()=>{setEditingTransaction(tx);setShowTransaction(true);}}>Edit</button><button className="icon-button delete-button" title="Delete transaction" onClick={()=>void deleteTransaction(tx)}><X size={15}/></button></div></td></tr>)}</tbody></table></div>:<EmptyState title="No transactions recorded" body="Record account deposits, withdrawals, commissions and fees." action="Add transaction" onClick={()=>setShowTransaction(true)}/>:<EmptyState title="Create a trading account first" body="Financial transactions are linked to an account in the selected environment." action="Add account" onClick={()=>setShowAccount(true)}/>}</section>}
    {page==='Prop firms'&&<section className="panel"><div className="panel-header"><div><h2>Prop firm accounts</h2><p>Firm rules and account records stay within this environment.</p></div><button className="button button-primary" onClick={()=>{setEditingPropFirm(null);setShowPropFirm(true);}}><Plus size={16}/> Add prop firm</button></div>{propFirms.length?<div className="table-wrap"><table><thead><tr><th>Firm / program</th><th>Account size</th><th>Phase</th><th>Profit target</th><th>Daily loss</th><th>Max loss</th><th>Actions</th></tr></thead><tbody>{propFirms.map(firm=><tr key={firm.id}><td><b>{firm.firm_name}</b><small>{firm.program_name||'Program not specified'}</small></td><td>{money(firm.account_size,firm.currency)}</td><td>{firm.phase||'—'}</td><td>{firm.profit_target===null?'—':firm.profit_target+'%'}</td><td>{firm.daily_loss_limit===null?'—':firm.daily_loss_limit+'%'}</td><td>{firm.max_loss_limit===null?'—':firm.max_loss_limit+'%'}</td><td><div className="row-actions"><button className="text-button" onClick={()=>{setEditingPropFirm(firm);setShowPropFirm(true);}}>Edit</button><button className="icon-button delete-button" title="Delete prop firm" onClick={()=>void deletePropFirm(firm)}><X size={15}/></button></div></td></tr>)}</tbody></table></div>:<EmptyState title="No prop firm accounts yet" body="Add a firm account to record its size, phase and trading limits." action="Add prop firm account" onClick={()=>setShowPropFirm(true)}/>}</section>}
    {!['Overview','Trade journal','Trading accounts','Performance','Prop firms','Payouts','Certificates','Goals','Financial records','Risk calculator','Settings','Help & support','Admin','Strategies','Prop firm rules','Challenges','Backtesting','Forward testing'].includes(page)&&<section className="panel coming-panel"><div className="coming-icon"><ShieldCheck size={23}/></div><h2>{page}</h2><p>This module is part of the platform build plan. Records will remain scoped to the selected trading environment.</p></section>}
   </section>
  </main>
  {viewingAttachments&&<Modal title={'Trade evidence · '+viewingAttachments.symbol} onClose={()=>setViewingAttachments(null)}><div className="attachment-list">{tradeAttachments.filter(file=>file.trade_id===viewingAttachments.id).map(file=><article key={file.id}><div><b>{file.file_name}</b><small>{file.content_type||'File'}</small></div><button className="text-button" onClick={()=>void openTradeAttachment(file.storage_path)}>Open</button><button className="icon-button delete-button" title="Delete attachment" onClick={()=>void deleteTradeAttachment(file)}><X size={15}/></button></article>)}</div></Modal>}
  {showTrade&&<Modal title={editingTrade?'Edit trade':'Record a trade'} onClose={()=>{setShowTrade(false);setEditingTrade(null);}}><form className="form-grid" onSubmit={saveTrade}>
   {(environment==='personal'||environment==='prop_firm')?<label>Account<select name="trading_account_id" required defaultValue={editingTrade?.trading_account_id||scopeId}><option value="" disabled>Select account</option>{accounts.map(account=><option key={account.id} value={account.id}>{account.name}</option>)}</select></label>:<label>Testing workspace<select name="testing_workspace_id" required defaultValue={editingTrade?.testing_workspace_id||scopeId}><option value="" disabled>Select workspace</option>{workspaces.map(workspace=><option key={workspace.id} value={workspace.id}>{workspace.name}</option>)}</select></label>}<label>Instrument<input name="symbol" placeholder="EURUSD" required maxLength={20} defaultValue={editingTrade?.symbol||''}/></label><label>Direction<select name="direction" defaultValue={editingTrade?.direction||'long'}><option value="long">Long</option><option value="short">Short</option></select></label>
   <label>Opened at<input name="opened_at" type="datetime-local" required defaultValue={editingTrade?new Date(editingTrade.opened_at).toISOString().slice(0,16):new Date().toISOString().slice(0,16)}/></label><label>Entry price<input name="entry_price" type="number" step="any" min="0.00000001" required defaultValue={editingTrade?.entry_price??''}/></label>
   <label>Exit price <small>(leave blank if open)</small><input name="exit_price" type="number" step="any" min="0.00000001" defaultValue={editingTrade?.exit_price??''}/></label><label>Volume (lots)<input name="volume_lots" type="number" step="0.01" min="0.01" required defaultValue={editingTrade?.volume_lots??''}/></label>
   <label>Net P&L <small>(from broker statement)</small><input name="net_pnl" type="number" step="any" defaultValue={editingTrade?.net_pnl??''}/></label><label>R multiple<input name="r_multiple" type="number" step="any" defaultValue={editingTrade?.r_multiple??''}/></label><label>Setup / strategy<input name="setup_name" placeholder="Breakout retest" defaultValue={editingTrade?.setup_name||''}/></label><label>Linked strategy<select name="strategy_id" defaultValue={editingTrade?.strategy_id||''}><option value="">No linked strategy</option>{strategies.map(strategy=><option key={strategy.id} value={strategy.id}>{strategy.name}</option>)}</select></label><label>Trading session<select name="session_name" defaultValue={editingTrade?.session_name||''}><option value="">Not specified</option><option>Asia</option><option>London</option><option>New York</option><option>London / New York overlap</option></select></label><label className="full-field">Mistakes (comma-separated)<input name="mistakes" placeholder="Early entry, moved stop, overtrading" defaultValue={editingTrade?.mistakes?.join(', ')||''}/></label><label className="full-field">Lessons learned<textarea name="lessons_learned" rows={2} defaultValue={editingTrade?.lessons_learned||''}/></label><label className="full-field">Notes<textarea name="notes" rows={3} placeholder="Trade rationale, context and execution notes…" defaultValue={editingTrade?.notes||''}/></label><label className="full-field">Screenshots and evidence<input name="screenshots" type="file" multiple accept="image/jpeg,image/png,image/webp,application/pdf"/></label><p className="form-hint full-field">Private uploads. JPG, PNG, WebP or PDF, maximum 10 MB per file.</p>
   <p className="form-hint full-field">Enter net P&L from your broker statement. No assumed pip value or contract size is used.</p>
   <div className="modal-actions full-field"><button type="button" className="button button-secondary" onClick={()=>{setShowTrade(false);setEditingTrade(null);}}>Cancel</button><button className="button button-primary" type="submit">Save trade</button></div>
  </form></Modal>}
  {showRule&&<Modal title="Add prop firm rule" onClose={()=>setShowRule(false)}><form className="form-grid" onSubmit={savePropRule}><label className="full-field">Prop firm account<select name="prop_firm_account_id" required defaultValue=""><option value="" disabled>Select firm account</option>{propFirms.map(firm=><option key={firm.id} value={firm.id}>{firm.firm_name}</option>)}</select></label><label>Rule name<input name="rule_name" required maxLength={120} placeholder="Maximum daily loss"/></label><label>Rule type<select name="rule_type"><option value="daily_loss">Daily loss</option><option value="max_loss">Maximum loss</option><option value="profit_target">Profit target</option><option value="minimum_days">Minimum trading days</option><option value="consistency">Consistency</option><option value="trading_days">Trading days</option><option value="news_trading">News trading</option><option value="weekend_holding">Weekend holding</option><option value="other">Other</option></select></label><label>Threshold value<input name="threshold_value" type="number" min="0" step="any"/></label><label>Unit<input name="threshold_unit" placeholder="%, days, USD…"/></label><label className="full-field">Description<textarea name="description" rows={2}/></label><div className="modal-actions full-field"><button type="button" className="button button-secondary" onClick={()=>setShowRule(false)}>Cancel</button><button type="submit" className="button button-primary">Save rule</button></div></form></Modal>}
  {showChallenge&&<Modal title={editingChallenge?'Edit challenge':'Add challenge'} onClose={()=>{setShowChallenge(false);setEditingChallenge(null);}}><form className="form-grid" onSubmit={saveChallenge}><label className="full-field">Prop firm account<select name="prop_firm_account_id" required defaultValue={editingChallenge?.prop_firm_account_id||''}><option value="" disabled>Select firm account</option>{propFirms.map(firm=><option key={firm.id} value={firm.id}>{firm.firm_name}</option>)}</select></label><label>Phase name<input name="phase_name" required defaultValue={editingChallenge?.phase_name||''} placeholder="Phase 1 evaluation"/></label><label>Status<select name="status" defaultValue={editingChallenge?.status||'not_started'}><option value="not_started">Not started</option><option value="in_progress">In progress</option><option value="passed">Passed</option><option value="failed">Failed</option><option value="funded">Funded</option></select></label><label>Starting balance<input name="starting_balance" type="number" min="0" step="any" required defaultValue={editingChallenge?.starting_balance??''}/></label><label>Current balance<input name="current_balance" type="number" min="0" step="any" defaultValue={editingChallenge?.current_balance??''}/></label><label>Profit target (%)<input name="profit_target" type="number" min="0" step="any" defaultValue={editingChallenge?.profit_target??''}/></label><label>Daily drawdown limit (%)<input name="daily_drawdown_limit" type="number" min="0" step="any" defaultValue={editingChallenge?.daily_drawdown_limit??''}/></label><label>Overall drawdown limit (%)<input name="overall_drawdown_limit" type="number" min="0" step="any" defaultValue={editingChallenge?.overall_drawdown_limit??''}/></label><label>Start date<input name="started_at" type="date" defaultValue={editingChallenge?.started_at||''}/></label><label>Completion date<input name="completed_at" type="date" defaultValue={editingChallenge?.completed_at||''}/></label><label className="full-field">Notes<textarea name="notes" rows={2} defaultValue={editingChallenge?.notes||''}/></label><div className="modal-actions full-field"><button type="button" className="button button-secondary" onClick={()=>{setShowChallenge(false);setEditingChallenge(null);}}>Cancel</button><button type="submit" className="button button-primary">Save challenge</button></div></form></Modal>}
  {showStrategy&&<Modal title={editingStrategy?'Edit trading strategy':'Create trading strategy'} onClose={()=>{setShowStrategy(false);setEditingStrategy(null);}}><form className="form-grid" onSubmit={saveStrategy}><label className="full-field">Strategy name<input name="name" required maxLength={120} defaultValue={editingStrategy?.name||''} placeholder="London session breakout"/></label><label className="full-field">Description<textarea name="description" rows={2} defaultValue={editingStrategy?.description||''}/></label><label className="full-field">Entry rules<textarea name="entry_rules" rows={3} defaultValue={editingStrategy?.entry_rules||''}/></label><label className="full-field">Exit rules<textarea name="exit_rules" rows={3} defaultValue={editingStrategy?.exit_rules||''}/></label><label className="full-field">Risk rules<textarea name="risk_rules" rows={3} defaultValue={editingStrategy?.risk_rules||''}/></label><div className="modal-actions full-field"><button type="button" className="button button-secondary" onClick={()=>{setShowStrategy(false);setEditingStrategy(null);}}>Cancel</button><button type="submit" className="button button-primary">Save strategy</button></div></form></Modal>}
  {showSupport&&<Modal title="Create support request" onClose={()=>setShowSupport(false)}><form className="form-grid" onSubmit={saveSupportRequest}><label className="full-field">Subject<input name="subject" maxLength={180} required placeholder="Describe the issue briefly"/></label><label>Priority<select name="priority"><option value="low">Low</option><option value="normal">Normal</option><option value="high">High</option><option value="urgent">Urgent</option></select></label><label className="full-field">Message<textarea name="message" rows={5} maxLength={10000} required placeholder="Include the steps you took and what happened…"/></label><div className="modal-actions full-field"><button type="button" className="button button-secondary" onClick={()=>setShowSupport(false)}>Cancel</button><button type="submit" className="button button-primary">Submit request</button></div></form></Modal>}
  {showDeleteAccount&&<Modal title="Confirm permanent account deletion" onClose={()=>setShowDeleteAccount(false)}><form className="form-grid" onSubmit={deleteOwnAccount}><p className="danger-copy full-field">This action is irreversible. Your ALLTRADESVIEW account and associated records will be permanently deleted.</p><label className="full-field">Current password<input name="password" type="password" autoComplete="current-password" required/></label><label className="full-field">Type DELETE to confirm<input name="confirmation" placeholder="DELETE" required/></label><div className="modal-actions full-field"><button type="button" className="button button-secondary" onClick={()=>setShowDeleteAccount(false)}>Cancel</button><button type="submit" className="button button-danger">Permanently delete</button></div></form></Modal>}
  {showCertificate&&<Modal title="Add certificate" onClose={()=>setShowCertificate(false)}><form className="form-grid" onSubmit={saveCertificate}><label className="full-field">Certificate title<input name="title" placeholder="Evaluation completion certificate" required/></label><label>Issuer<input name="issuer" placeholder="Firm or issuer"/></label><label>Issue date<input name="issued_at" type="date"/></label><label className="full-field">File<input name="file" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" required/></label><label className="full-field">Notes<textarea name="notes" rows={2}/></label><p className="form-hint full-field">Private upload. JPG, PNG, WebP or PDF, maximum 10 MB.</p><div className="modal-actions full-field"><button type="button" className="button button-secondary" onClick={()=>setShowCertificate(false)}>Cancel</button><button type="submit" className="button button-primary">Save certificate</button></div></form></Modal>}
  {showPayout&&<Modal title="Record prop firm payout" onClose={()=>setShowPayout(false)}><form className="form-grid" onSubmit={savePayout}><label className="full-field">Prop firm account<select name="prop_firm_account_id" required defaultValue=""><option value="" disabled>Select account</option>{propFirms.map(firm=><option key={firm.id} value={firm.id}>{firm.firm_name} · {money(firm.account_size,firm.currency)}</option>)}</select></label><label>Amount<input name="amount" type="number" min="0.01" step="any" required/></label><label>Currency<select name="currency" defaultValue={editingAccount?.currency||'USD'}><option>USD</option><option>EUR</option><option>GBP</option><option>KES</option></select></label><label>Requested date<input name="requested_at" type="datetime-local" defaultValue={new Date().toISOString().slice(0,16)} required/></label><label>Reference<input name="reference" placeholder="Optional reference"/></label><label className="full-field">Notes<textarea name="notes" rows={3}/></label><div className="modal-actions full-field"><button type="button" className="button button-secondary" onClick={()=>setShowPayout(false)}>Cancel</button><button type="submit" className="button button-primary">Save payout</button></div></form></Modal>}
  {showGoal&&<Modal title={editingGoal?'Edit trading goal':'Create trading goal'} onClose={()=>{setShowGoal(false);setEditingGoal(null);}}><form className="form-grid" onSubmit={saveGoal}><label className="full-field">Goal title<input name="title" placeholder="Follow my risk plan for 20 sessions" required defaultValue={editingGoal?.title||''}/></label><label>Metric<select name="metric" defaultValue={editingGoal?.metric||'closed_trades'}><option value="closed_trades">Closed trades</option><option value="win_rate_percent">Win rate (%)</option><option value="net_pnl">Net P&L</option><option value="max_drawdown_percent">Maximum drawdown (%)</option><option value="journal_entries">Journal entries</option></select></label><label>Target value<input name="target_value" type="number" step="any" required defaultValue={editingGoal?.target_value??''}/></label><label>Start date<input name="starts_on" type="date" defaultValue={editingGoal?.starts_on||''}/></label><label>Target date<input name="ends_on" type="date" defaultValue={editingGoal?.ends_on||''}/></label><div className="modal-actions full-field"><button type="button" className="button button-secondary" onClick={()=>{setShowGoal(false);setEditingGoal(null);}}>Cancel</button><button type="submit" className="button button-primary">Save goal</button></div></form></Modal>}
  {showTransaction&&<Modal title={editingTransaction?'Edit financial transaction':'Record financial transaction'} onClose={()=>{setShowTransaction(false);setEditingTransaction(null);}}><form className="form-grid" onSubmit={saveTransaction}><label className="full-field">Trading account<select name="trading_account_id" required defaultValue={editingTransaction?.trading_account_id||''}><option value="" disabled>Select account</option>{accounts.map(account=><option key={account.id} value={account.id}>{account.name}</option>)}</select></label><label>Transaction type<select name="transaction_type" defaultValue={editingTransaction?.transaction_type||'deposit'}><option value="deposit">Deposit</option><option value="withdrawal">Withdrawal</option><option value="fee">Fee</option><option value="commission">Commission</option><option value="other_income">Other income</option><option value="other_expense">Other expense</option></select></label><label>Amount<input name="amount" type="number" min="0" step="any" required defaultValue={editingTransaction?.amount??''}/></label><label>Currency<select name="currency" defaultValue={editingPropFirm?.currency||'USD'}><option>USD</option><option>EUR</option><option>GBP</option><option>KES</option></select></label><label>Date<input name="occurred_at" type="datetime-local" defaultValue={editingTransaction?new Date(editingTransaction.occurred_at).toISOString().slice(0,16):new Date().toISOString().slice(0,16)} required/></label><label className="full-field">Description<input name="description" placeholder="Optional reference or note" defaultValue={editingTransaction?.description||''}/></label><div className="modal-actions full-field"><button type="button" className="button button-secondary" onClick={()=>{setShowTransaction(false);setEditingTransaction(null);}}>Cancel</button><button type="submit" className="button button-primary">Save transaction</button></div></form></Modal>}
  {showPropFirm&&<Modal title={editingPropFirm?'Edit prop firm account':'Add prop firm account'} onClose={()=>{setShowPropFirm(false);setEditingPropFirm(null);}}><form className="form-grid" onSubmit={savePropFirm}><label>Firm name<input name="firm_name" placeholder="Prop firm name" required defaultValue={editingPropFirm?.firm_name||''}/></label><label>Program<input name="program_name" placeholder="Evaluation / funded" defaultValue={editingPropFirm?.program_name||''}/></label><label>Account size<input name="account_size" type="number" min="1" step="any" required defaultValue={editingPropFirm?.account_size??''}/></label><label>Currency<select name="currency" defaultValue={editingTransaction?.currency||'USD'}><option>USD</option><option>EUR</option><option>GBP</option><option>KES</option></select></label><label>Phase<input name="phase" placeholder="Challenge, verification, funded" defaultValue={editingPropFirm?.phase||''}/></label><label>Profit target (%)<input name="profit_target" type="number" min="0" step="any" defaultValue={editingPropFirm?.profit_target??''}/></label><label>Daily loss limit (%)<input name="daily_loss_limit" type="number" min="0" step="any" defaultValue={editingPropFirm?.daily_loss_limit??''}/></label><label>Maximum loss (%)<input name="max_loss_limit" type="number" min="0" step="any" defaultValue={editingPropFirm?.max_loss_limit??''}/></label><div className="modal-actions full-field"><button type="button" className="button button-secondary" onClick={()=>{setShowPropFirm(false);setEditingPropFirm(null);}}>Cancel</button><button type="submit" className="button button-primary">Save prop firm</button></div></form></Modal>}
  {showJournal&&<Modal title={editingJournal?'Edit journal entry':'New trading journal entry'} onClose={()=>{setShowJournal(false);setEditingJournal(null);}}><form className="form-grid" onSubmit={saveJournal}><label className="full-field">Entry title<input name="title" placeholder="What did I learn today?" required maxLength={180} defaultValue={editingJournal?.title||''}/></label><label className="full-field">Reflection<textarea name="content" rows={5} placeholder="Record your analysis, mindset, mistakes and lessons…" required defaultValue={editingJournal?.content||''}/></label><label>Mood<input name="mood" placeholder="Focused, impatient…" defaultValue={editingJournal?.mood||''}/></label><label>Confidence (1-10)<input name="confidence_score" type="number" min="1" max="10" defaultValue={editingJournal?.confidence_score??''}/></label><label>Discipline (1-10)<input name="discipline_score" type="number" min="1" max="10" defaultValue={editingJournal?.discipline_score??''}/></label><div className="modal-actions full-field"><button type="button" className="button button-secondary" onClick={()=>{setShowJournal(false);setEditingJournal(null);}}>Cancel</button><button type="submit" className="button button-primary">Save entry</button></div></form></Modal>}
  {showWorkspace&&<Modal title={editingWorkspace?'Edit testing workspace':'Create testing workspace'} onClose={()=>{setShowWorkspace(false);setEditingWorkspace(null);}}><form className="form-grid" onSubmit={saveWorkspace}><label className="full-field">Workspace name<input name="name" placeholder="EURUSD breakout study" required maxLength={100}/></label><label>Instrument<input name="instrument" placeholder="EURUSD" defaultValue={editingWorkspace?.instrument||''}/></label><label>Strategy<input name="strategy_name" placeholder="Breakout retest"/></label><label>Starting balance<input name="starting_balance" type="number" min="0" step="any" defaultValue={editingWorkspace?.starting_balance??0}/></label><label>Currency<select name="currency" defaultValue={editingAccount?.currency||'USD'}><option>USD</option><option>EUR</option><option>GBP</option><option>KES</option><option>JPY</option></select></label><div className="modal-actions full-field"><button type="button" className="button button-secondary" onClick={()=>setShowWorkspace(false)}>Cancel</button><button type="submit" className="button button-primary">Save workspace</button></div></form></Modal>}
  {showAccount&&<Modal title={editingAccount?'Edit trading account':'Add trading account'} onClose={()=>{setShowAccount(false);setEditingAccount(null);}}><form className="form-grid" onSubmit={saveAccount}>
   <label className="full-field">Account name<input name="name" placeholder="Main live account" required maxLength={100} defaultValue={editingAccount?.name||''}/></label><label>Broker<input name="broker" placeholder="Broker name" defaultValue={editingAccount?.broker||''}/></label>
   <label>Currency<select name="currency" defaultValue={editingAccount?.currency||'USD'}><option>USD</option><option>EUR</option><option>GBP</option><option>KES</option><option>JPY</option></select></label>
   <label className="full-field">Starting balance<input name="initial_balance" type="number" min="0" step="any" defaultValue={editingAccount?.initial_balance??0} required/></label>
   <div className="modal-actions full-field"><button type="button" className="button button-secondary" onClick={()=>{setShowAccount(false);setEditingAccount(null);}}>Cancel</button><button type="submit" className="button button-primary">Save account</button></div>
  </form></Modal>}
 </div>;
}


function LandingPage({onSignIn,onSignUp}:{onSignIn:()=>void;onSignUp:()=>void}){
 return <div className="public-site">
  <header className="public-header"><div className="brand"><div className="brand-mark"><img src="/logo.svg" alt=""/></div><div><strong>ALLTRADESVIEW</strong><small>TRADING WORKSPACE</small></div></div><nav><a href="#product">Product</a><a href="#environments">Environments</a><a href="/features">Features</a><a href="/about">About</a><a href="/faq">FAQ</a></nav><div className="public-actions"><button className="button button-secondary" onClick={onSignIn}>Sign in</button><button className="button button-primary" onClick={onSignUp}>Create account</button></div></header>
  <main><section className="public-hero"><div className="eyebrow">TRADING JOURNAL · PERFORMANCE RECORDS</div><h1>Trading journal and<br/><span>performance workspace.</span></h1><p>Record trades, account context and decision notes. Review outcomes from your own trading records across separate trading environments.</p><div className="public-actions"><button className="button button-primary" onClick={onSignUp}>Create an account <ArrowUpRight size={16}/></button><button className="button button-secondary" onClick={onSignIn}>Sign in</button></div><div className="public-disclaimer">ALLTRADESVIEW is a recordkeeping and analysis tool. It does not provide investment advice or execute trades.</div></section>
  <section className="public-section" id="product"><div className="eyebrow">CORE WORKSPACE</div><h2>Trading records in one structured place.</h2><div className="public-feature-grid"><article><BookOpen/><h3>Trade journal</h3><p>Store instrument, direction, entry and exit, volume, outcome, strategy and notes for each position.</p></article><article><ChartNoAxesCombined/><h3>Performance review</h3><p>Calculate win rate, net results and other metrics from closed trades you have recorded.</p></article><article><ClipboardList/><h3>Trading reflections</h3><p>Capture decisions, mindset, confidence, discipline and lessons learned alongside your records.</p></article></div></section>
  <section className="public-section environment-section" id="environments"><div className="eyebrow">SEPARATE DATA ENVIRONMENTS</div><h2>Keep each trading activity distinct.</h2><div className="environment-cards">{environments.map(env=><div key={env.id}><span>{env.id==='personal'?'01':env.id==='prop_firm'?'02':env.id==='backtesting'?'03':'04'}</span><b>{env.label}</b><p>{env.id==='personal'?'Your own live trading accounts and journals.':env.id==='prop_firm'?'Firm-linked account records, challenges and performance.':env.id==='backtesting'?'Historical strategy tests and their independent results.':'Live practice and forward-test records kept separate.'}</p></div>)}</div></section>
  <section className="public-section security-section" id="security"><div><div className="eyebrow">DATA & SECURITY</div><h2>Your records belong to your account.</h2><p>Authenticated access, row-level database policies and private evidence storage are part of the platform foundation. Performance values are based on saved records, not example data.</p></div><div className="security-checks"><span><ShieldCheck/> User-scoped database access</span><span><ShieldCheck/> Private file storage</span><span><ShieldCheck/> Environment-specific records</span></div></section></main>
  <footer className="public-footer"><div className="brand"><div className="brand-mark"><img src="/logo.svg" alt=""/></div><div><strong>ALLTRADESVIEW</strong><small>TRADING WORKSPACE</small></div></div><span>Trading involves risk. Past performance does not predict future results.</span><div className="footer-links"><a href="/services">Services</a><a href="/case-studies">Case studies</a><a href="/contact">Contact</a><a href="/help">Support</a><a href="/terms">Terms</a><a href="/privacy">Privacy</a><a href="/risk-disclosure">Risk disclosure</a><button onClick={onSignIn}>Sign in</button></div></footer>
 </div>;
}



function AdminConsole(){
 const [profiles,setProfiles]=useState<AdminProfile[]>([]);
 const [subscriptions,setSubscriptions]=useState<AdminSubscription[]>([]);
 const [tickets,setTickets]=useState<AdminTicket[]>([]);
 const [activity,setActivity]=useState<AdminActivity[]>([]);
 const [error,setError]=useState('');
 useEffect(()=>{
  if(!supabase)return;let active=true;
  Promise.all([
   supabase.from('profiles').select('id,display_name,base_currency,created_at').order('created_at',{ascending:false}).limit(200),
   supabase.from('subscriptions').select('id,user_id,plan_key,status,current_period_end').order('created_at',{ascending:false}).limit(200),
   supabase.from('support_requests').select('id,user_id,subject,status,priority,created_at').order('created_at',{ascending:false}).limit(100),
   supabase.from('activity_logs').select('id,user_id,action,resource_type,created_at').order('created_at',{ascending:false}).limit(100)
  ]).then(([p,s,t,a])=>{if(!active)return;if(p.error||s.error||t.error||a.error){setError(p.error?.message||s.error?.message||t.error?.message||a.error?.message||'Unable to load admin records.');return;}setProfiles((p.data||[]) as AdminProfile[]);setSubscriptions((s.data||[]) as AdminSubscription[]);setTickets((t.data||[]) as AdminTicket[]);setActivity((a.data||[]) as AdminActivity[]);});
  return()=>{active=false;};
 },[]);
 async function updateTicket(id:string,status:string){if(!supabase)return;const {error:e}=await supabase.from('support_requests').update({status}).eq('id',id);if(e)setError(e.message);else setTickets(items=>items.map(item=>item.id===id?{...item,status}:item));}
 async function updateSubscription(id:string,status:string){if(!supabase)return;const {error:e}=await supabase.from('subscriptions').update({status}).eq('id',id);if(e)setError(e.message);else setSubscriptions(items=>items.map(item=>item.id===id?{...item,status}:item));}
 return <><div className="metric-grid"><Metric label="Registered profiles" value={String(profiles.length)} detail="Profiles available to administrators" icon={ShieldCheck}/><Metric label="Subscription records" value={String(subscriptions.length)} detail="Billing records" icon={Wallet}/><Metric label="Open support requests" value={String(tickets.filter(t=>t.status==='open'||t.status==='in_progress').length)} detail="Requests awaiting resolution" icon={CircleHelp}/><Metric label="Activity events" value={String(activity.length)} detail="Latest recorded events" icon={Activity}/></div>{error&&<div className="error-banner">{error}</div>}<section className="panel"><div className="panel-header"><div><h2>User management</h2><p>Profile records. Authentication email addresses are not exposed in this view.</p></div></div>{profiles.length?<div className="table-wrap"><table><thead><tr><th>User ID</th><th>Display name</th><th>Currency</th><th>Joined</th><th>Plan</th></tr></thead><tbody>{profiles.map(profile=>{const sub=subscriptions.find(item=>item.user_id===profile.id);return <tr key={profile.id}><td>{profile.id.slice(0,8)}…</td><td>{profile.display_name||'—'}</td><td>{profile.base_currency}</td><td>{new Date(profile.created_at).toLocaleDateString()}</td><td>{sub?.plan_key||'free'} · {sub?.status||'no billing record'}</td></tr>;})}</tbody></table></div>:<EmptyState title="No user profiles" body="Registered user profiles will appear here."/>}</section><section className="panel"><div className="panel-header"><div><h2>Support queue</h2><p>Review and update user-submitted requests.</p></div></div>{tickets.length?<div className="support-list">{tickets.map(ticket=><article key={ticket.id}><div><b>{ticket.subject}</b><p>User {ticket.user_id.slice(0,8)}… · {ticket.priority}</p><small>{new Date(ticket.created_at).toLocaleString()}</small></div><select className="status-select" value={ticket.status} onChange={event=>void updateTicket(ticket.id,event.target.value)}><option value="open">Open</option><option value="in_progress">In progress</option><option value="waiting_on_user">Waiting on user</option><option value="resolved">Resolved</option><option value="closed">Closed</option></select></article>)}</div>:<EmptyState title="No support requests" body="New support requests will appear here."/>}</section><section className="panel"><div className="panel-header"><div><h2>Subscriptions</h2><p>Subscription records can be reviewed and status can be adjusted. Billing provider integration is not connected.</p></div></div>{subscriptions.length?<div className="table-wrap"><table><thead><tr><th>User ID</th><th>Plan</th><th>Status</th><th>Period end</th></tr></thead><tbody>{subscriptions.map(sub=><tr key={sub.id}><td>{sub.user_id.slice(0,8)}…</td><td>{sub.plan_key}</td><td><select className="status-select" value={sub.status} onChange={event=>void updateSubscription(sub.id,event.target.value)}><option value="trialing">Trialing</option><option value="active">Active</option><option value="past_due">Past due</option><option value="cancelled">Cancelled</option><option value="inactive">Inactive</option></select></td><td>{sub.current_period_end?new Date(sub.current_period_end).toLocaleDateString():'—'}</td></tr>)}</tbody></table></div>:<EmptyState title="No subscriptions" body="Subscription records will appear when billing integration is configured."/>}</section><section className="panel"><div className="panel-header"><div><h2>Activity log</h2><p>Server-recorded application events.</p></div></div>{activity.length?<div className="activity-list">{activity.map(event=><article key={event.id}><b>{event.action}</b><span>{event.resource_type||'System'} · {event.user_id?event.user_id.slice(0,8)+'…':'System'}</span><time>{new Date(event.created_at).toLocaleString()}</time></article>)}</div>:<EmptyState title="No activity events" body="Trusted server-side activity capture is not connected yet."/>}</section></>;
}

function PublicInfoPage({path}:{path:string}){
 const slug=path.replace(/^\/+|\/+$/g,'');
 const pages:Record<string,{title:string;intro:string;body:ReactNode}>={
  about:{title:'About ALLTRADESVIEW',intro:'A structured recordkeeping workspace for trading activity.',body:<><p>ALLTRADESVIEW is being built to help traders record positions, account context, trading decisions and performance outcomes in one place.</p><p>The platform separates personal trading, prop firm activity, backtesting and forward testing so that records and performance calculations can be reviewed in the correct context.</p><p>Company, team and registered business details will be published here when they are formally available.</p></>},
  features:{title:'Features',intro:'A view of the product modules and their current scope.',body:<><h3>Trading journal</h3><p>Trade records, strategy labels, execution notes, reflections and evidence attachments.</p><h3>Performance</h3><p>Win rate, net results, profit factor and R-multiple calculations based on user-entered trade records.</p><h3>Account management</h3><p>Trading accounts, prop firm accounts, testing workspaces and financial records.</p><h3>Risk and goals</h3><p>Position sizing estimates, reward-to-risk calculations and measurable trading goals.</p></>},
  services:{title:'Services',intro:'Product capabilities available within the ALLTRADESVIEW workspace.',body:<><p>ALLTRADESVIEW provides software tools for trading recordkeeping, journal management, account organisation and performance review.</p><p>It does not provide brokerage, investment management, trading signals or personalised investment advice.</p></>},
  faq:{title:'Frequently asked questions',intro:'Answers about the purpose and current operation of the platform.',body:<><h3>Does ALLTRADESVIEW place trades?</h3><p>No. It is a recordkeeping and analysis workspace, not a broker or trade execution service.</p><h3>Are the four trading environments combined?</h3><p>No. Personal trading, prop firm trading, backtesting and forward testing are stored and queried separately.</p><h3>Are displayed performance values examples?</h3><p>No sample trading results are seeded. Calculations use records entered into your account.</p><h3>Does the platform provide financial advice?</h3><p>No. It provides recordkeeping and calculation tools only.</p></>},
  'case-studies':{title:'Case studies',intro:'Verified customer examples will be published here when permission and evidence are available.',body:<div className="empty-state"><b>No case studies published</b><p>There are no verified case studies available yet. No customer results or testimonials are being invented.</p></div>},
  contact:{title:'Contact ALLTRADESVIEW',intro:'Official contact details are not yet published.',body:<><p>A verified support email address and any business contact details will be added here before public launch.</p><p>Please do not rely on unofficial accounts or addresses claiming to represent ALLTRADESVIEW.</p></>},
  help:{title:'Help and support',intro:'Support documentation is being prepared.',body:<><h3>Account access</h3><p>Use the sign-in page to access your account. Password reset is available from the sign-in form.</p><h3>Trading records</h3><p>Choose the correct environment before creating accounts, workspaces, trades or journal entries.</p><h3>Data and uploads</h3><p>Uploaded evidence is stored in a private bucket and is only accessible through authenticated, user-scoped policies.</p><p>Official support contact details will be published once confirmed.</p></>},
  terms:{title:'Terms and conditions',intro:'Draft document. Legal review is required before public launch.',body:<><h3>Service description</h3><p>ALLTRADESVIEW is a recordkeeping and analysis tool. It is not a broker, investment adviser, portfolio manager or trading venue.</p><h3>User responsibility</h3><p>Users are responsible for the accuracy and legality of records they enter and for protecting their account credentials.</p><h3>Risk and availability</h3><p>Trading involves risk. The service is provided as a software tool and should not be relied upon as the sole source for financial, tax or regulatory records.</p><h3>Legal review required</h3><p>Liability, governing law, privacy, acceptable use, intellectual property, termination and dispute provisions must be reviewed and completed by qualified counsel before this draft is treated as binding terms.</p></>},
  privacy:{title:'Privacy policy',intro:'Draft privacy summary. Confirm final retention and legal details before launch.',body:<><h3>Information stored</h3><p>The platform stores account identity information, profile preferences, trading records, journal entries, financial recordkeeping entries and files that users choose to upload.</p><h3>How information is protected</h3><p>Authenticated access, row-level database policies and private file storage are used to restrict access to each user’s records.</p><h3>Purpose</h3><p>Information is used to provide the journal, account management, reporting and related platform functions.</p><h3>Outstanding policy details</h3><p>Final retention periods, data subject request procedures, subprocessors, cookie use and jurisdiction-specific disclosures must be confirmed before launch. No analytics or marketing tracking is claimed on this draft page.</p></>},
  'risk-disclosure':{title:'Risk disclosure',intro:'Important information about trading and the limits of this software.',body:<><p>Trading foreign exchange and leveraged financial products involves a high level of risk and may not be suitable for all participants. You may lose some or all of the capital you commit.</p><p>ALLTRADESVIEW does not provide investment advice, trade recommendations, signals or execution services. Calculators and performance summaries are informational tools only.</p><p>Position size estimates depend on accurate pip values, contract sizes, currency conversion rates and broker specifications. Verify calculations independently before placing any trade.</p><p>Historical performance and backtesting results do not guarantee or predict future results.</p></>},
  'thank-you':{title:'Thank you',intro:'Your request has been received by this page.',body:<p>If you were completing an account action, follow the instructions shown in the account workflow or your email.</p>},
 };
 const page=pages[slug];
 useEffect(()=>{document.title=page?page.title+' | ALLTRADESVIEW':'Page not found | ALLTRADESVIEW';},[page?.title]);
 if(!page)return <div className="public-info"><PublicInfoHeader/><div className="public-info-content"><div className="eyebrow">404 · PAGE NOT FOUND</div><h1>This page could not be found.</h1><p>The address may be incorrect or the page may have moved.</p><a className="button button-primary" href="/">Return to home</a></div><PublicInfoFooter/></div>;
 return <div className="public-info"><PublicInfoHeader/><main className="public-info-content"><div className="eyebrow">ALLTRADESVIEW</div><h1>{page.title}</h1><p className="public-info-intro">{page.intro}</p><div className="public-info-body">{page.body}</div></main><PublicInfoFooter/></div>;
}
function PublicInfoHeader(){return <header className="public-header"><a className="brand brand-link" href="/"><div className="brand-mark"><img src="/logo.svg" alt=""/></div><div><strong>ALLTRADESVIEW</strong><small>TRADING WORKSPACE</small></div></a><div className="public-actions"><a className="button button-secondary" href="/">Home</a><a className="button button-primary" href="/">Open workspace</a></div></header>}
function PublicInfoFooter(){return <footer className="public-footer"><span>ALLTRADESVIEW · Trading recordkeeping software</span><div className="footer-links"><a href="/terms">Terms</a><a href="/privacy">Privacy</a><a href="/risk-disclosure">Risk disclosure</a><a href="/contact">Contact</a></div></footer>}


function PasswordRecoveryScreen({onSubmit,error}:{onSubmit:(password:string)=>Promise<void>;error:string}){
 const [password,setPassword]=useState('');const [confirm,setConfirm]=useState('');const [busy,setBusy]=useState(false);const [message,setMessage]=useState('');
 return <div className="recovery-screen"><div className="brand-mark"><img src="/logo.svg" alt=""/></div><form className="auth-form" onSubmit={async event=>{event.preventDefault();if(password.length<8){setMessage('Use at least 8 characters.');return;}if(password!==confirm){setMessage('Passwords do not match.');return;}setBusy(true);await onSubmit(password);setBusy(false);}}><div className="eyebrow">ACCOUNT SECURITY</div><h2>Choose a new password</h2><p>Use a strong password you do not use on other websites.</p><label>New password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} minLength={8} required/></label><label>Confirm new password<input type="password" value={confirm} onChange={e=>setConfirm(e.target.value)} minLength={8} required/></label>{(message||error)&&<div className="auth-message">{message||error}</div>}<button className="button button-primary auth-submit" disabled={busy}>{busy?'Updating…':'Update password'}</button></form></div>;
}

function SetupScreen(){return <div className="setup-screen"><div className="brand-mark"><img src="/logo.svg" alt=""/></div><h1>Connect your workspace</h1><p>Supabase settings are not configured for this build.</p><p className="setup-code">Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in your environment, then restart.</p></div>}

function AuthScreen({mode,setMode,onSubmit,busy,error,onBack}:{mode:'signin'|'signup'|'reset';setMode:(mode:'signin'|'signup'|'reset')=>void;onSubmit:(event:FormEvent<HTMLFormElement>)=>void;busy:boolean;error:string;onBack:()=>void}){
 return <div className="auth-layout"><section className="auth-brand-panel"><div className="brand light-brand"><div className="brand-mark"><img src="/logo.svg" alt=""/></div><div><strong>ALLTRADESVIEW</strong><small>TRADING WORKSPACE</small></div></div><div className="auth-pitch"><div className="eyebrow">THE TRADER'S RECORD</div><h1>Make every trade<br/>count for something.</h1><p>A structured space to record decisions, understand performance and build consistency over time.</p><div className="auth-proof"><span><ShieldCheck size={17}/> Private by design</span><span><ChartNoAxesCombined size={17}/> Performance from your data</span></div></div><div className="auth-footer">A disciplined approach to trading performance.</div></section><section className="auth-form-panel"><form className="auth-form" onSubmit={onSubmit}><button type="button" className="auth-back" onClick={onBack}>← Back to website</button><div className="eyebrow">WELCOME TO ALLTRADESVIEW</div><h2>{mode==='signup'?'Create your account':mode==='reset'?'Reset your password':'Sign in to your workspace'}</h2><p>{mode==='signup'?'Start building a clear record of your trading.':mode==='reset'?'We will send you a secure password reset link.':'Continue where your trading process left off.'}</p><label>Email address<input name="email" type="email" autoComplete="email" placeholder="you@example.com" required/></label>{mode!=='reset'&&<label>Password<input name="password" type="password" minLength={8} autoComplete={mode==='signup'?'new-password':'current-password'} placeholder="At least 8 characters" required/></label>}{error&&<div className="auth-message">{error}</div>}<button className="button button-primary auth-submit" type="submit" disabled={busy}>{busy?'Please wait…':mode==='signup'?'Create account':mode==='reset'?'Send reset link':'Sign in'}</button>{mode==='signin'&&<button type="button" className="auth-link right-link" onClick={()=>setMode('reset')}>Forgot password?</button>}<div className="auth-switch">{mode==='signup'?'Already have an account?':mode==='reset'?'Remembered your password?':"Don't have an account?"} <button type="button" onClick={()=>setMode('signin')}>Sign in</button>{mode==='signin'&&<button type="button" className="create-link" onClick={()=>setMode('signup')}>Create account</button>}</div><small className="legal-note">Trading involves financial risk. Use this journal as a recordkeeping tool.</small></form></section></div>;
}

function Metric({label,value,detail,icon:Icon}:{label:string;value:string;detail:string;icon:typeof Activity}){return <div className="metric-card"><div className="metric-top"><span>{label}</span><div className="metric-icon"><Icon size={18}/></div></div><strong>{value}</strong><small>{detail}</small></div>}

function TradeTable({trades,currency,detailed=false,onDelete,onEdit,attachments=[],onViewAttachments}:{trades:Trade[];currency:string;detailed?:boolean;onDelete?:(id:string)=>void;onEdit?:(trade:Trade)=>void;attachments?:TradeAttachment[];onViewAttachments?:(trade:Trade)=>void}){
 if(!trades.length)return <div className="table-empty"><div className="empty-symbol"><BookOpen size={20}/></div><b>No trades recorded yet</b><p>Saved positions will appear here with their actual outcomes.</p></div>;
 return <div className="table-wrap"><table><thead><tr><th>Instrument</th><th>Direction</th><th>Opened</th><th>Entry</th><th>Status</th><th className="align-right">Net P&L</th>{detailed&&<th>Actions</th>}</tr></thead><tbody>{trades.map(trade=><tr key={trade.id}><td><b>{trade.symbol}</b><small>{trade.setup_name||'—'}</small></td><td><span className={trade.direction==='long'?'direction long':'direction short'}>{trade.direction}</span></td><td>{new Date(trade.opened_at).toLocaleDateString()}</td><td>{trade.entry_price}</td><td><span className={trade.status==='open'?'status open':'status closed'}>{trade.status}</span></td><td className="align-right"><b className={trade.net_pnl===null?'':trade.net_pnl>=0?'positive':'negative'}>{trade.net_pnl===null?'—':money(trade.net_pnl,currency)}</b></td>{detailed&&<td><div className="row-actions">{attachments.some(file=>file.trade_id===trade.id)&&<button className="text-button" onClick={()=>onViewAttachments?.(trade)}>Files ({attachments.filter(file=>file.trade_id===trade.id).length})</button>}<button className="text-button" onClick={()=>onEdit?.(trade)}>Edit</button><button className="icon-button delete-button" title="Delete trade" onClick={()=>onDelete?.(trade.id)}><X size={15}/></button></div></td>}</tr>)}</tbody></table></div>;
}

function AccountRow({account,onEdit,onArchive}:{account:Account;onEdit?:()=>void;onArchive?:()=>void}){return <div className="account-item"><div className="account-icon"><Wallet size={17}/></div><div className="account-info"><b>{account.name}</b><small>{account.currency} · {account.broker||'Broker not set'}</small></div><strong>{money(account.initial_balance,account.currency)}</strong>{onEdit&&<button className="text-button" onClick={onEdit}>Edit</button>}{onArchive&&<button className="icon-button delete-button" title="Archive account" onClick={onArchive}><X size={15}/></button>}</div>}
function EmptyState({title,body,action,onClick}:{title:string;body:string;action?:string;onClick?:()=>void}){return <div className="empty-state"><b>{title}</b><p>{body}</p>{action&&<button className="text-button" onClick={onClick}>{action} <ArrowUpRight size={15}/></button>}</div>}
function Modal({title,children,onClose}:{title:string;children:ReactNode;onClose:()=>void}){return <div className="modal-backdrop" onMouseDown={event=>{if(event.target===event.currentTarget)onClose();}}><section className="modal"><div className="modal-header"><h2>{title}</h2><button className="icon-button" onClick={onClose}><X size={18}/></button></div>{children}</section></div>}
