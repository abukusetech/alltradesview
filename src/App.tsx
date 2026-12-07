import { useEffect, useMemo, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { Activity, Link2, BookOpen, BriefcaseBusiness, ChartNoAxesCombined, CalendarDays, CircleHelp, ClipboardList, FlaskConical, LayoutDashboard, Menu, Plus, Search, Settings, ShieldCheck, Target, Wallet, X, Eye, EyeOff } from 'lucide-react';
import type { Session } from '@supabase/supabase-js';
import { supabase, supabaseConfigured } from './lib/supabase';
import { summarizeTrades } from './lib/metrics';
import AdvancedModules from './components/AdvancedModules';
import PerformanceDashboard from './components/PerformanceDashboard';
import DailyAnalysis from './components/DailyAnalysis';
import { calculateChallengeProgress, calculateDailyProfitCap, calculatePayoutCycleConsistency, groupDailyNetPnl, payoutCycleTrades } from './lib/propFirmMetrics';

type Environment = 'personal' | 'prop_firm' | 'backtesting' | 'forward_testing';
type TradeAttachment = {id:string;trade_id:string;storage_path:string;file_name:string;content_type:string|null;file_size_bytes:number|null;created_at:string;signed_url?:string};
type Trade = { id:string; symbol:string; direction:'long'|'short'; status:string; opened_at:string; closed_at?:string|null; entry_price:number; exit_price:number|null; stop_loss?:number|null; take_profit?:number|null; volume_lots:number; gross_pnl?:number|null; commission?:number; swap?:number; net_pnl:number|null; r_multiple:number|null; setup_name:string|null; notes:string|null; trading_account_id:string|null; testing_workspace_id:string|null; strategy_id:string|null; mistakes:string[]; lessons_learned:string|null; risk_percent:number|null; risk_amount:number|null; session_name:string|null; plan_followed?:boolean|null; emotion_tag?:string|null; before_chart_url?:string|null; after_chart_url?:string|null; review_notes?:string|null; duration_hours?:number|null; risk_pips?:number|null; net_pips?:number|null; planned_rr?:number|null; realized_r?:number|null; outcome?:string|null; account_balance_after?:number|null };
type Account = { id:string; name:string; currency:string; initial_balance:number; environment:Environment; broker:string|null; is_default:boolean };
type TestingWorkspace = {id:string;name:string;environment:Environment;instrument:string|null;strategy_name:string|null;starting_balance:number;currency:string};
type JournalEntry = {id:string;title:string;content:string;mood:string|null;confidence_score:number|null;discipline_score:number|null;created_at:string};
type PropFirm = {id:string;trading_account_id:string|null;firm_name:string;program_name:string|null;account_size:number;currency:string;phase:string|null;profit_target:number|null;daily_loss_limit:number|null;max_loss_limit:number|null;drawdown_type:'static'|'trailing';drawdown_basis:'balance'|'equity';consistency_rule_percent:number|null;max_daily_profit_percent:number|null;min_trading_days:number|null;max_trading_days:number|null};
type FinancialTransaction = {id:string;trading_account_id:string|null;transaction_type:string;amount:number;currency:string;occurred_at:string;description:string|null};
type TradingGoal = {id:string;title:string;metric:string;target_value:number;starts_on:string|null;ends_on:string|null;is_completed:boolean};
type Payout = {id:string;prop_firm_account_id:string|null;amount:number;currency:string;status:'pending'|'approved'|'rejected'|'paid';requested_at:string;paid_at:string|null;reference:string|null};
type Certificate = {id:string;title:string;issuer:string|null;issued_at:string|null;storage_path:string|null;notes:string|null};
type SupportRequest = {id:string;subject:string;message:string;status:string;priority:string;created_at:string};
type AdminProfile = {id:string;display_name:string|null;base_currency:string;created_at:string};
type AdminSubscription = {id:string;user_id:string;plan_key:string;status:string;current_period_end:string|null};
type AdminTicket = {id:string;user_id:string;subject:string;status:string;priority:string;created_at:string};
type AdminActivity = {id:string;user_id:string|null;action:string;resource_type:string|null;created_at:string};
type AdminSystemSetting = {id:string;setting_key:string;setting_value:unknown;updated_at:string;updated_by:string|null};
type TradingStrategy = {id:string;name:string;environment:Environment;description:string|null;entry_rules:string|null;exit_rules:string|null;risk_rules:string|null};
type PropFirmRule = {id:string;prop_firm_account_id:string;rule_name:string;rule_type:string;threshold_value:number|null;threshold_unit:string|null;description:string|null;is_active:boolean};
type PropFirmChallenge = {id:string;prop_firm_account_id:string;phase_name:string;status:string;started_at:string|null;completed_at:string|null;starting_balance:number;current_balance:number|null;profit_target:number|null;daily_drawdown_limit:number|null;overall_drawdown_limit:number|null;notes:string|null};
type Profile = {display_name:string|null;timezone:string;base_currency:string;avatar_path:string|null};
type Preferences = {default_risk_percent:number|null;default_lot_size:number|null;preferred_session:string|null;theme:string;notifications_enabled:boolean};
const environments:{id:Environment;label:string}[] = [{id:'personal',label:'Personal Trading'},{id:'prop_firm',label:'Prop Firm'},{id:'backtesting',label:'Backtesting'},{id:'forward_testing',label:'Forward Testing'}];
const navigation = [{title:'Workspace',items:[['Overview',LayoutDashboard],['Calendar',CalendarDays],['Daily analysis',ChartNoAxesCombined],['Trade journal',BookOpen],['Strategies',BookOpen],['Trading accounts',Wallet],['Performance',ChartNoAxesCombined],['Strategy performance',ChartNoAxesCombined],['Session analysis',Activity],['Mistake analysis',BookOpen],['Open trades',BookOpen],['Closed trades',BookOpen],['Analytics',ChartNoAxesCombined],['Daily performance',ChartNoAxesCombined],['Weekly performance',ChartNoAxesCombined],['Monthly performance',ChartNoAxesCombined],['Yearly performance',ChartNoAxesCombined],['Equity curve',ChartNoAxesCombined],['Drawdown analysis',Activity],['Account comparison',Wallet]]},{title:'Management',items:[['Prop firms',BriefcaseBusiness],['Prop firm rules',BriefcaseBusiness],['Challenges',Target],['Payouts',Wallet],['Certificates',ClipboardList],['Backtesting',FlaskConical],['Forward testing',Activity],['Financial records',ClipboardList],['Financial reports',ClipboardList],['Monthly statements',CalendarDays],['Payout analytics',ChartNoAxesCombined],['Progress',Target],['Pip calculator',Target],['Risk exposure',Activity],['Risk calculator',Target]]},{title:'Resources',items:[['Settings',Settings],['Help & support',CircleHelp]]}] as const;
const money = (value:number,currency='USD') => new Intl.NumberFormat(undefined,{style:'currency',currency,maximumFractionDigits:2}).format(value);
async function loadAllFinancialTransactions(client: NonNullable<typeof supabase>) {
 const rows:FinancialTransaction[]=[];
 for(let offset=0;offset<50000;offset+=1000){
  const result=await client.from('financial_transactions').select('id,trading_account_id,transaction_type,amount,currency,occurred_at,description').order('occurred_at',{ascending:false}).range(offset,offset+999);
  if(result.error)return {data:null,error:result.error};
  rows.push(...(result.data as FinancialTransaction[]));
  if(result.data.length<1000)break;
 }
 return {data:rows,error:null};
}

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
 const [profile,setProfile] = useState<Profile>({display_name:'',timezone:'UTC',base_currency:'USD',avatar_path:null});
 const [avatarUrl,setAvatarUrl] = useState('');
 const [certificateThumbs,setCertificateThumbs] = useState<Record<string,string>>({});
 const [showProfileMenu,setShowProfileMenu] = useState(false);
 const [preferences,setPreferences] = useState<Preferences>({default_risk_percent:null,default_lot_size:null,preferred_session:null,theme:'light',notifications_enabled:true});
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
 const [editingPropRule,setEditingPropRule] = useState<PropFirmRule|null>(null);
 const [showChallenge,setShowChallenge] = useState(false);
 const [editingChallenge,setEditingChallenge] = useState<PropFirmChallenge|null>(null);
 const [editingPropFirm,setEditingPropFirm] = useState<PropFirm|null>(null);
 const [showTransaction,setShowTransaction] = useState(false);
 const [editingTransaction,setEditingTransaction] = useState<FinancialTransaction|null>(null);
 const [showGoal,setShowGoal] = useState(false);
 const [editingGoal,setEditingGoal] = useState<TradingGoal|null>(null);
 const [showPayout,setShowPayout] = useState(false);
 const [editingPayout,setEditingPayout] = useState<Payout|null>(null);
 const [showCertificate,setShowCertificate] = useState(false);
 const [editingCertificate,setEditingCertificate] = useState<Certificate|null>(null);
 const [showDeleteAccount,setShowDeleteAccount] = useState(false);
 const [showSupport,setShowSupport] = useState(false);
 const [search,setSearch] = useState('');
 const [riskBalance,setRiskBalance] = useState('');
 const [riskPercent,setRiskPercent] = useState('');
 const [stopPips,setStopPips] = useState('');
 const [targetPips,setTargetPips] = useState('');
 const [pipValue,setPipValue] = useState('');
 const [mobileNav,setMobileNav] = useState(false);
 const [showSettingsPassword,setShowSettingsPassword] = useState(false);

 useEffect(() => {
  document.documentElement.dataset.theme = 'light';
 },[preferences.theme]);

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
  const client=supabase;
  const coreLoad=async()=>{
   const loadAllTrades=async()=>{
    const rows:Trade[]=[];
    for(let offset=0;offset<50000;offset+=1000){
     const result=await client.from('trades').select('id,symbol,direction,status,opened_at,closed_at,entry_price,exit_price,stop_loss,take_profit,volume_lots,gross_pnl,commission,swap,net_pnl,r_multiple,setup_name,notes,mistakes,lessons_learned,risk_percent,risk_amount,session_name,trading_account_id,testing_workspace_id,strategy_id,plan_followed,emotion_tag,before_chart_url,after_chart_url,review_notes,duration_hours,risk_pips,net_pips,planned_rr,realized_r,outcome,account_balance_after').eq('environment',environment).order('opened_at',{ascending:false}).range(offset,offset+999);
     if(result.error)return {data:null,error:result.error};
     rows.push(...(result.data as Trade[]));
     if(result.data.length<1000)break;
    }
    return {data:rows,error:null};
   };
   const [tradeResult,accountResult,workspaceResult,attachmentResult]=await Promise.all([
    loadAllTrades(),
    client.from('trading_accounts').select('id,name,currency,initial_balance,environment,broker,is_default').eq('environment',environment).eq('is_archived',false).order('created_at',{ascending:false}),
    client.from('testing_workspaces').select('id,name,environment,instrument,strategy_name,starting_balance,currency').eq('environment',environment),
    client.from('trade_attachments').select('id,trade_id,storage_path,file_name,content_type,file_size_bytes,created_at').order('created_at',{ascending:false}).limit(300)
   ]);
   if(!active)return;
   if(tradeResult.error||accountResult.error||workspaceResult.error)setError(tradeResult.error?.message||accountResult.error?.message||workspaceResult.error?.message||'Unable to load workspace data.');
   else {
    setTrades((tradeResult.data||[]) as Trade[]);
    setAccounts((accountResult.data||[]) as Account[]);
    setWorkspaces((workspaceResult.data||[]) as TestingWorkspace[]);
    setScopeId((environment==='personal'||environment==='prop_firm')?(accountResult.data?.[0]?.id||''):(workspaceResult.data?.[0]?.id||''));
   }
   if(!attachmentResult.error&&attachmentResult.data){
    const withUrls=await Promise.all((attachmentResult.data as Omit<TradeAttachment,'signed_url'>[]).map(async item=>{
     const {data}=await client.storage.from('alltradesview-private').createSignedUrl(item.storage_path,3600);
     return {...item,signed_url:data?.signedUrl};
    }));
    if(active)setTradeAttachments(withUrls);
   }
   if(active)setDataLoading(false);
  };
  void coreLoad();
  void Promise.all([
   client.from('profiles').select('display_name,timezone,base_currency,avatar_path').eq('id',session.user.id).maybeSingle(),
   client.from('user_preferences').select('default_risk_percent,default_lot_size,preferred_session,theme,notifications_enabled').eq('user_id',session.user.id).maybeSingle()
  ]).then(([profileResult,preferenceResult])=>{
   if(!active)return;
   if(profileResult.data){const savedProfile=profileResult.data as Profile;setProfile(savedProfile);if(savedProfile.avatar_path)void client.storage.from('alltradesview-private').createSignedUrl(savedProfile.avatar_path,3600).then(({data})=>{if(active&&data?.signedUrl)setAvatarUrl(data.signedUrl);});}
   if(preferenceResult.data)setPreferences(preferenceResult.data as Preferences);
  });
  void Promise.all([
   client.from('journals').select('id,title,content,mood,confidence_score,discipline_score,created_at').eq('environment',environment).order('created_at',{ascending:false}).limit(30),
   client.from('prop_firm_accounts').select('id,trading_account_id,firm_name,program_name,account_size,currency,phase,profit_target,daily_loss_limit,max_loss_limit,drawdown_type,drawdown_basis,consistency_rule_percent,max_daily_profit_percent,min_trading_days,max_trading_days').eq('trading_account_environment',environment).order('created_at',{ascending:false}),
   loadAllFinancialTransactions(client),
   client.from('trading_goals').select('id,title,metric,target_value,starts_on,ends_on,is_completed').eq('environment',environment).order('created_at',{ascending:false}),
   client.from('payouts').select('id,prop_firm_account_id,amount,currency,status,requested_at,paid_at,reference').order('requested_at',{ascending:false}),
   client.from('certificates').select('id,title,issuer,issued_at,storage_path,notes').order('created_at',{ascending:false}),
   client.from('support_requests').select('id,subject,message,status,priority,created_at').order('created_at',{ascending:false}).limit(50),
   client.from('trading_strategies').select('id,name,environment,description,entry_rules,exit_rules,risk_rules').eq('environment',environment).eq('is_archived',false).order('created_at',{ascending:false}),
   client.from('prop_firm_rules').select('id,prop_firm_account_id,rule_name,rule_type,threshold_value,threshold_unit,description,is_active').order('created_at',{ascending:false}),
   client.from('prop_firm_challenges').select('id,prop_firm_account_id,phase_name,status,started_at,completed_at,starting_balance,current_balance,profit_target,daily_drawdown_limit,overall_drawdown_limit,notes').order('created_at',{ascending:false})
  ]).then(([journalResult,propResult,transactionResult,goalResult,payoutResult,certificateResult,supportResult,strategyResult,ruleResult,challengeResult])=>{
   if(!active)return;
   if(journalResult.data)setJournals(journalResult.data as JournalEntry[]);
   if(propResult.data)setPropFirms(propResult.data as PropFirm[]);
   if(transactionResult.data)setTransactions(transactionResult.data as FinancialTransaction[]);
   if(goalResult.data)setGoals(goalResult.data as TradingGoal[]);
   if(payoutResult.data)setPayouts(payoutResult.data as Payout[]);
   if(certificateResult.data){setCertificates(certificateResult.data as Certificate[]);void resolveCertificateThumbs(certificateResult.data as Certificate[]);}
   if(supportResult.data)setSupportRequests(supportResult.data as SupportRequest[]);
   if(strategyResult.data)setStrategies(strategyResult.data as TradingStrategy[]);
   if(ruleResult.data)setPropRules(ruleResult.data as PropFirmRule[]);
   if(challengeResult.data)setChallenges(challengeResult.data as PropFirmChallenge[]);
  });
  return () => {active=false;};
 },[session,environment]);

 const scopeOptions=(environment==='personal'||environment==='prop_firm')?accounts.map(account=>({id:account.id,label:account.name})):workspaces.map(workspace=>({id:workspace.id,label:workspace.name}));
 const scopedTrades=trades.filter(trade=>(environment==='personal'||environment==='prop_firm')?trade.trading_account_id===scopeId:trade.testing_workspace_id===scopeId);
 const metrics = useMemo(() => summarizeTrades(scopedTrades),[scopedTrades]);
 const strategyStats=strategies.map(strategy=>{const records=scopedTrades.filter(trade=>trade.strategy_id===strategy.id&&trade.status==='closed'&&trade.net_pnl!==null);const wins=records.filter(trade=>(trade.net_pnl??0)>0).length;return {id:strategy.id,name:strategy.name,count:records.length,wins,netPnl:records.reduce((sum,trade)=>sum+(trade.net_pnl??0),0),winRate:records.length?wins/records.length*100:null};}).filter(stat=>stat.count>0);
 const filteredTrades = scopedTrades.filter(t => t.symbol.toLowerCase().includes(search.toLowerCase()));
 const planTracked=scopedTrades.filter(trade=>trade.plan_followed!==null&&trade.plan_followed!==undefined);
 const reviewedTrades=scopedTrades.filter(trade=>Boolean(trade.review_notes?.trim()||trade.lessons_learned?.trim()));
 const closedTradesForReview=scopedTrades.filter(trade=>trade.status==='closed');
 const riskAmount=(Number(riskBalance)||accounts.find(account=>account.id===scopeId)?.initial_balance||workspaces.find(workspace=>workspace.id===scopeId)?.starting_balance||0)*(Number(riskPercent)||0)/100;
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

 async function resolveCertificateThumbs(items:Certificate[]) {
  if(!supabase)return;
  const images=items.filter(item=>item.storage_path&&/\.(jpe?g|png|webp)$/i.test(item.storage_path));
  const entries=await Promise.all(images.map(async item=>{const {data}=await supabase!.storage.from('alltradesview-private').createSignedUrl(item.storage_path!,3600);return data?.signedUrl?[item.id,data.signedUrl] as const:null;}));
  setCertificateThumbs(Object.fromEntries(entries.filter((entry):entry is readonly [string,string]=>entry!==null)));
 }

 async function refresh() {
  if(!supabase)return;
  const loadAllTrades=async()=>{const rows:Trade[]=[];for(let offset=0;offset<50000;offset+=1000){const result=await supabase!.from('trades').select('id,symbol,direction,status,opened_at,closed_at,entry_price,exit_price,stop_loss,take_profit,volume_lots,gross_pnl,commission,swap,net_pnl,r_multiple,setup_name,notes,mistakes,lessons_learned,risk_percent,risk_amount,session_name,trading_account_id,testing_workspace_id,strategy_id,plan_followed,emotion_tag,before_chart_url,after_chart_url,review_notes,duration_hours,risk_pips,net_pips,planned_rr,realized_r,outcome,account_balance_after').eq('environment',environment).order('opened_at',{ascending:false}).range(offset,offset+999);if(result.error)return {data:null,error:result.error};rows.push(...(result.data as Trade[]));if(result.data.length<1000)break;}return {data:rows,error:null};};
  const [t,a,w,j,p,tx,g,po,cert,support,strategiesResult,rulesResult,challengesResult] = await Promise.all([
   loadAllTrades(),
   supabase.from('trading_accounts').select('id,name,currency,initial_balance,environment,broker,is_default').eq('environment',environment).eq('is_archived',false).order('created_at',{ascending:false}),
   supabase.from('testing_workspaces').select('id,name,environment,instrument,strategy_name,starting_balance,currency').eq('environment',environment),
   supabase.from('journals').select('id,title,content,mood,confidence_score,discipline_score,created_at').eq('environment',environment).order('created_at',{ascending:false}).limit(30),
   supabase.from('prop_firm_accounts').select('id,trading_account_id,firm_name,program_name,account_size,currency,phase,profit_target,daily_loss_limit,max_loss_limit,drawdown_type,drawdown_basis,consistency_rule_percent,max_daily_profit_percent,min_trading_days,max_trading_days').eq('trading_account_environment',environment).order('created_at',{ascending:false}),
   loadAllFinancialTransactions(supabase),
   supabase.from('trading_goals').select('id,title,metric,target_value,starts_on,ends_on,is_completed').eq('environment',environment).order('created_at',{ascending:false}),
   supabase.from('payouts').select('id,prop_firm_account_id,amount,currency,status,requested_at,paid_at,reference').order('requested_at',{ascending:false}),
   supabase.from('certificates').select('id,title,issuer,issued_at,storage_path,notes').order('created_at',{ascending:false}),
   supabase.from('support_requests').select('id,subject,message,status,priority,created_at').order('created_at',{ascending:false}).limit(50),
   supabase.from('trading_strategies').select('id,name,environment,description,entry_rules,exit_rules,risk_rules').eq('environment',environment).eq('is_archived',false).order('created_at',{ascending:false}),
   supabase.from('prop_firm_rules').select('id,prop_firm_account_id,rule_name,rule_type,threshold_value,threshold_unit,description,is_active').order('created_at',{ascending:false}),
   supabase.from('prop_firm_challenges').select('id,prop_firm_account_id,phase_name,status,started_at,completed_at,starting_balance,current_balance,profit_target,daily_drawdown_limit,overall_drawdown_limit,notes').order('created_at',{ascending:false})
  ]);
  if(!t.error&&t.data)setTrades(t.data as Trade[]);
  const {data:attachmentRows,error:attachmentError}=await supabase.from('trade_attachments').select('id,trade_id,storage_path,file_name,content_type,file_size_bytes,created_at').order('created_at',{ascending:false}).limit(300);
  if(!attachmentError&&attachmentRows){const withUrls=await Promise.all((attachmentRows as Omit<TradeAttachment,'signed_url'>[]).map(async item=>{const {data}=await supabase!.storage.from('alltradesview-private').createSignedUrl(item.storage_path,3600);return {...item,signed_url:data?.signedUrl};}));setTradeAttachments(withUrls);}
  if(!a.error&&a.data){setAccounts(a.data as Account[]);if(!scopeId&&(environment==='personal'||environment==='prop_firm')&&a.data[0])setScopeId(a.data[0].id);}
  if(!w.error&&w.data){setWorkspaces(w.data as TestingWorkspace[]);if(!scopeId&&(environment==='backtesting'||environment==='forward_testing')&&w.data[0])setScopeId(w.data[0].id);}
  if(!j.error&&j.data)setJournals(j.data as JournalEntry[]);
  if(!p.error&&p.data)setPropFirms(p.data as PropFirm[]);
  if(!tx.error&&tx.data)setTransactions(tx.data as FinancialTransaction[]);
  if(!g.error&&g.data)setGoals(g.data as TradingGoal[]);
  if(!po.error&&po.data)setPayouts(po.data as Payout[]);
  if(!cert.error&&cert.data){setCertificates(cert.data as Certificate[]);void resolveCertificateThumbs(cert.data as Certificate[]);}
  if(!support.error&&support.data)setSupportRequests(support.data as SupportRequest[]);
  if(!strategiesResult.error&&strategiesResult.data)setStrategies(strategiesResult.data as TradingStrategy[]);
  if(!rulesResult.error&&rulesResult.data)setPropRules(rulesResult.data as PropFirmRule[]);
  if(!challengesResult.error&&challengesResult.data)setChallenges(challengesResult.data as PropFirmChallenge[]);
 }

 async function saveTrade(event:FormEvent<HTMLFormElement>) {
  event.preventDefault(); if(!supabase||!session)return;
  const form=new FormData(event.currentTarget);
  const value=(key:string)=>String(form.get(key)||'').trim();
  const entry=Number(value('entry_price')), exit=value('exit_price')?Number(value('exit_price')):null;
  const lots=Number(value('volume_lots')), direction=value('direction') as 'long'|'short';
  const symbol=value('symbol').toUpperCase().replace('/','');
  const openedAt=new Date(value('opened_at')), closedAt=exit===null?null:new Date(value('closed_at'));
  const gross=value('gross_pnl')===''?null:Number(value('gross_pnl'));
  const commission=Number(value('commission')||0), swap=Number(value('swap')||0);
  const net=gross===null?null:gross-commission-swap;
  const sl=value('stop_loss')?Number(value('stop_loss')):null, tp=value('take_profit')?Number(value('take_profit')):null;
  const pipSize=symbol.includes('JPY')?0.01:symbol==='XAUUSD'?0.1:0.0001;
  const riskPips=sl===null?null:Math.abs(entry-sl)/pipSize;
  const netPips=exit===null?null:(direction==='long'?exit-entry:entry-exit)/pipSize;
  const plannedRR=sl===null||tp===null||entry===sl?null:Math.abs(tp-entry)/Math.abs(entry-sl);
  const duration=closedAt?Math.max(0,(closedAt.getTime()-openedAt.getTime())/3600000):null;
  const riskAmount=value('risk_amount')?Number(value('risk_amount')):null;
  const realizedR=net!==null&&riskAmount&&riskAmount>0?net/riskAmount:null;
  const outcome=net===null?null:net>0?'Win':net<0?'Loss':'Breakeven';
  const accountId=(environment==='personal'||environment==='prop_firm')?value('trading_account_id'):'';
  const workspaceId=(environment==='backtesting'||environment==='forward_testing')?value('testing_workspace_id'):'';
  const baseBalance=accountId?Number(accounts.find(a=>a.id===accountId)?.initial_balance||0):Number(workspaces.find(w=>w.id===workspaceId)?.starting_balance||0);
  const balanceAt=closedAt||openedAt;
  const priorTrades=trades.filter(t=>t.id!==editingTrade?.id&&(accountId?t.trading_account_id===accountId:t.testing_workspace_id===workspaceId)&&t.closed_at&&new Date(t.closed_at)<=balanceAt);
  const priorPnl=priorTrades.reduce((sum,t)=>sum+Number(t.net_pnl||0),0);
  const cashMoves=accountId?transactions.filter(tx=>tx.trading_account_id===accountId&&tx.currency===(accounts.find(account=>account.id===accountId)?.currency||'USD')&&new Date(tx.occurred_at)<=balanceAt).reduce((sum,tx)=>sum+(['deposit','other_income'].includes(tx.transaction_type)?Number(tx.amount):['withdrawal','fee','commission','other_expense'].includes(tx.transaction_type)?-Number(tx.amount):0),0):0;
  const accountBalanceAfter=baseBalance+priorPnl+cashMoves+(net||0);
  const imageFiles=form.getAll('trade_images').filter((item):item is File=>item instanceof File&&item.size>0);
  const invalidImage=imageFiles.find(file=>file.size>10485760||!['image/jpeg','image/png','image/webp'].includes(file.type));
  if(invalidImage){setError('Trade screenshots must be JPG, PNG or WebP files up to 10 MB each.');return;}
  const payload={
   user_id:session.user.id,environment,trading_account_id:accountId||null,testing_workspace_id:workspaceId||null,symbol,direction,
   status:(exit===null?'open':'closed') as 'open'|'closed',opened_at:openedAt.toISOString(),closed_at:closedAt?.toISOString()||null,
   entry_price:entry,exit_price:exit,stop_loss:sl,take_profit:tp,volume_lots:lots,
   gross_pnl:gross,commission,swap,net_pnl:net,r_multiple:realizedR,realized_r:realizedR,
   setup_name:value('setup_name')||null,strategy_id:value('strategy_id')||null,
   risk_percent:value('risk_percent')?Number(value('risk_percent')):null,risk_amount:riskAmount,
   session_name:value('session_name')||null,mistakes:[...form.getAll('mistake_tags').map(String),...value('mistakes_custom').split(',')].map(item=>item.trim()).filter(Boolean),
   lessons_learned:value('lessons_learned')||null,notes:value('notes')||null,
   plan_followed:value('plan_followed')==='yes',emotion_tag:value('emotion_tag')||null,
   before_chart_url:value('before_chart_url')||null,after_chart_url:value('after_chart_url')||null,review_notes:value('review_notes')||null,
   duration_hours:duration,risk_pips:riskPips,net_pips:netPips,planned_rr:plannedRR,outcome,account_balance_after:accountBalanceAfter
  };
  const result=editingTrade?await supabase.from('trades').update(payload).eq('id',editingTrade.id).select('id').single():await supabase.from('trades').insert(payload).select('id').single();
  if(result.error){setError(result.error.message);return;}
  const savedTradeId=editingTrade?.id||result.data.id;
  const uploadedPaths:string[]=[];
  for(const file of imageFiles){
   const safeName=file.name.replace(/[^a-zA-Z0-9._-]/g,'_');const path=session.user.id+'/trades/'+savedTradeId+'/'+crypto.randomUUID()+'_'+safeName;
   const {error:uploadError}=await supabase.storage.from('alltradesview-private').upload(path,file,{contentType:file.type,upsert:false});
   if(uploadError){await supabase.storage.from('alltradesview-private').remove(uploadedPaths);setError('Trade was saved, but screenshot upload failed: '+uploadError.message);setShowTrade(false);setEditingTrade(null);await refresh();return;}
   uploadedPaths.push(path);
  }
  if(uploadedPaths.length){const rows=uploadedPaths.map((path,index)=>({user_id:session.user.id,trade_id:savedTradeId,storage_path:path,file_name:imageFiles[index].name,content_type:imageFiles[index].type,file_size_bytes:imageFiles[index].size}));const {error:attachmentError}=await supabase.from('trade_attachments').insert(rows);if(attachmentError){await supabase.storage.from('alltradesview-private').remove(uploadedPaths);setError('Trade was saved, but screenshots could not be linked: '+attachmentError.message);setShowTrade(false);setEditingTrade(null);await refresh();return;}}
  setShowTrade(false);setEditingTrade(null);await refresh();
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
  const payload={prop_firm_account_id:String(form.get('prop_firm_account_id')),rule_name:String(form.get('rule_name')).trim(),rule_type:String(form.get('rule_type')),threshold_value:form.get('threshold_value')!==null&&String(form.get('threshold_value')).trim()!==''?Number(form.get('threshold_value')):null,threshold_unit:String(form.get('threshold_unit')||'').trim()||null,description:String(form.get('description')||'').trim()||null,is_active:form.get('is_active')==='on'};
  const result=editingPropRule?await supabase.from('prop_firm_rules').update(payload).eq('id',editingPropRule.id):await supabase.from('prop_firm_rules').insert({...payload,user_id:session.user.id});
  if(result.error){setError(result.error.message);return;}setShowRule(false);setEditingPropRule(null);await refresh();
 }

 async function togglePropRule(rule:PropFirmRule) {
  if(!supabase)return;
  const {error:updateError}=await supabase.from('prop_firm_rules').update({is_active:!rule.is_active}).eq('id',rule.id);
  if(updateError)setError(updateError.message);else await refresh();
 }

 async function deletePropRule(rule:PropFirmRule) {
  if(!supabase||!window.confirm('Delete this prop firm rule?'))return;const {error:deleteError}=await supabase.from('prop_firm_rules').delete().eq('id',rule.id);if(deleteError)setError(deleteError.message);else await refresh();
 }

 async function saveChallenge(event:FormEvent<HTMLFormElement>) {
  event.preventDefault();if(!supabase||!session)return;const form=new FormData(event.currentTarget);
  const firmId=String(form.get('prop_firm_account_id'));
  const phaseName=String(form.get('phase_name')).trim();
  const linkedFirm=propFirms.find(firm=>firm.id===firmId);
  const format=(linkedFirm?.phase||'').toLowerCase();
  const stageNumber=Number(phaseName.match(/^Step ([123])$/)?.[1]||0);
  const maxStages=Number(format.match(/^([123])-step$/)?.[1]||0);
  if(format==='instant'&&phaseName!=='Instant funding'){setError('This firm account is configured for instant funding. Use the Instant funding stage.');return;}
  if(format==='funded'&&phaseName!=='Funded account'){setError('This firm account is already funded. Use the Funded account stage.');return;}
  if(maxStages&&(!stageNumber||stageNumber>maxStages)){setError('This account supports '+maxStages+' evaluation step'+(maxStages===1?'':'s')+'. Choose a valid step.');return;}
  if(stageNumber>1){const previous=challenges.some(item=>item.prop_firm_account_id===firmId&&item.phase_name===`Step ${stageNumber-1}`&&item.status==='passed'&&item.id!==editingChallenge?.id);if(!previous){setError(`Step ${stageNumber-1} must be marked Passed before Step ${stageNumber} can be started.`);return;}}
  const payload={prop_firm_account_id:firmId,phase_name:phaseName,status:String(form.get('status')),started_at:String(form.get('started_at')||'')||null,completed_at:String(form.get('completed_at')||'')||null,starting_balance:Number(form.get('starting_balance')),current_balance:form.get('current_balance')?Number(form.get('current_balance')):null,profit_target:form.get('profit_target')?Number(form.get('profit_target')):null,daily_drawdown_limit:form.get('daily_drawdown_limit')?Number(form.get('daily_drawdown_limit')):null,overall_drawdown_limit:form.get('overall_drawdown_limit')?Number(form.get('overall_drawdown_limit')):null,notes:String(form.get('notes')||'').trim()||null};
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

 async function uploadProfileAvatar(file:File|undefined) {
  if(!supabase||!session||!file)return;
  if(file.size>5242880||!['image/jpeg','image/png','image/webp'].includes(file.type)){setError('Profile photos must be JPG, PNG or WebP files up to 5 MB.');return;}
  const extension=file.name.split('.').pop()?.replace(/[^a-zA-Z0-9]/g,'')||'jpg';
  const path=session.user.id+'/profile/avatar_'+crypto.randomUUID()+'.'+extension;
  const {error:uploadError}=await supabase.storage.from('alltradesview-private').upload(path,file,{contentType:file.type,upsert:false});
  if(uploadError){setError(uploadError.message);return;}
  const {error:updateError}=await supabase.from('profiles').update({avatar_path:path}).eq('id',session.user.id);
  if(updateError){await supabase.storage.from('alltradesview-private').remove([path]);setError(updateError.message);return;}
  if(profile.avatar_path)await supabase.storage.from('alltradesview-private').remove([profile.avatar_path]);
  const {data, error:linkError}=await supabase.storage.from('alltradesview-private').createSignedUrl(path,3600);
  if(linkError||!data){setError(linkError?.message||'Photo uploaded but could not create a preview link.');return;}
  setProfile(current=>({...current,avatar_path:path}));
  setAvatarUrl(data.signedUrl);
  setError('Profile photo updated.');
 }

 async function saveSettings(event:FormEvent<HTMLFormElement>) {
  event.preventDefault();if(!supabase||!session)return;
  const form=new FormData(event.currentTarget);const password=String(form.get('new_password')||'');
  const {error:profileError}=await supabase.from('profiles').update({display_name:String(form.get('display_name')||'').trim()||null,timezone:String(form.get('timezone')||'UTC'),base_currency:String(form.get('base_currency')||'USD').toUpperCase()}).eq('id',session.user.id);
  if(profileError){setError(profileError.message);return;}
  const {error:preferenceError}=await supabase.from('user_preferences').upsert({user_id:session.user.id,default_risk_percent:form.get('default_risk_percent')?Number(form.get('default_risk_percent')):null,default_lot_size:form.get('default_lot_size')?Number(form.get('default_lot_size')):null,preferred_session:String(form.get('preferred_session')||'')||null,theme:'light',notifications_enabled:form.get('notifications_enabled')==='on'});
  if(preferenceError){setError(preferenceError.message);return;}
  if(password){const {error:passwordError}=await supabase.auth.updateUser({password});if(passwordError){setError(passwordError.message);return;}}
  setProfile({display_name:String(form.get('display_name')||''),timezone:String(form.get('timezone')||'UTC'),base_currency:String(form.get('base_currency')||'USD'),avatar_path:profile.avatar_path});
  setPreferences({default_risk_percent:form.get('default_risk_percent')?Number(form.get('default_risk_percent')):null,default_lot_size:form.get('default_lot_size')?Number(form.get('default_lot_size')):null,preferred_session:String(form.get('preferred_session')||'')||null,theme:String(form.get('theme')||'system'),notifications_enabled:form.get('notifications_enabled')==='on'});
  setError('Settings saved.');
 }

 async function saveCertificate(event:FormEvent<HTMLFormElement>) {
  event.preventDefault();if(!supabase||!session)return;
  const form=new FormData(event.currentTarget);const file=form.get('file');
  let storagePath=editingCertificate?.storage_path||null;
  let uploadedPath:string|null=null;
  if(file instanceof File&&file.size>0){
   if(file.size>10485760||!['image/jpeg','image/png','image/webp','application/pdf'].includes(file.type)){setError('Use a JPG, PNG, WebP or PDF file up to 10 MB.');return;}
   const safeName=file.name.replace(/[^a-zA-Z0-9._-]/g,'_');uploadedPath=session.user.id+'/certificates/'+crypto.randomUUID()+'_'+safeName;
   const {error:uploadError}=await supabase.storage.from('alltradesview-private').upload(uploadedPath,file,{contentType:file.type,upsert:false});
   if(uploadError){setError(uploadError.message);return;}
   storagePath=uploadedPath;
  }else if(!editingCertificate){setError('Choose a certificate file first.');return;}
  const payload={title:String(form.get('title')).trim(),issuer:String(form.get('issuer')||'').trim()||null,issued_at:String(form.get('issued_at')||'')||null,storage_path:storagePath,notes:String(form.get('notes')||'').trim()||null};
  const result=editingCertificate?await supabase.from('certificates').update(payload).eq('id',editingCertificate.id):await supabase.from('certificates').insert({...payload,user_id:session.user.id});
  if(result.error){if(uploadedPath)await supabase.storage.from('alltradesview-private').remove([uploadedPath]);setError(result.error.message);return;}
  if(uploadedPath&&editingCertificate?.storage_path)await supabase.storage.from('alltradesview-private').remove([editingCertificate.storage_path]);
  setShowCertificate(false);setEditingCertificate(null);await refresh();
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
  const payload={prop_firm_account_id:String(form.get('prop_firm_account_id')),amount:Number(form.get('amount')),currency:String(form.get('currency')||'USD').toUpperCase(),requested_at:new Date(String(form.get('requested_at'))).toISOString(),reference:String(form.get('reference')||'').trim()||null};
  const result=editingPayout?await supabase.from('payouts').update(payload).eq('id',editingPayout.id):await supabase.from('payouts').insert({...payload,user_id:session.user.id,status:'pending'});
  if(result.error){setError(result.error.message);return;}
  setShowPayout(false);setEditingPayout(null);await refresh();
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
  const tradingAccountId=String(form.get('trading_account_id'));
  const currency=String(form.get('currency')||'USD').toUpperCase();
  const accountCurrency=accounts.find(account=>account.id===tradingAccountId)?.currency;
  if(accountCurrency&&currency!==accountCurrency){setError('Financial records must use the linked trading account currency. Convert the amount before recording it so account balances and reports are not mixed across currencies.');return;}
  const payload={trading_account_id:tradingAccountId,transaction_type:String(form.get('transaction_type')),amount:Number(form.get('amount')),currency,occurred_at:new Date(String(form.get('occurred_at'))).toISOString(),description:String(form.get('description')||'').trim()||null};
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
  const numeric=(key:string)=>form.get(key)!==null&&String(form.get(key)).trim()!==''?Number(form.get(key)):null;
  const payload={firm_name:firmName,program_name:program,account_size:size,currency,phase:String(form.get('phase')||'').trim()||null,profit_target:numeric('profit_target'),daily_loss_limit:numeric('daily_loss_limit'),max_loss_limit:numeric('max_loss_limit'),drawdown_type:String(form.get('drawdown_type')||'static'),drawdown_basis:String(form.get('drawdown_basis')||'balance'),consistency_rule_percent:numeric('consistency_rule_percent'),max_daily_profit_percent:numeric('max_daily_profit_percent'),min_trading_days:numeric('min_trading_days'),max_trading_days:numeric('max_trading_days')};
  if(editingPropFirm){
   const {error:firmError}=await supabase.from('prop_firm_accounts').update(payload).eq('id',editingPropFirm.id);
   if(firmError){setError(firmError.message);return;}
   if(editingPropFirm.trading_account_id){const {error:accountError}=await supabase.from('trading_accounts').update({name:firmName+(program?' · '+program:''),currency,initial_balance:size}).eq('id',editingPropFirm.trading_account_id);if(accountError){setError(accountError.message);return;}}
   const {data:activeChallenge}=await supabase.from('prop_firm_challenges').select('id').eq('prop_firm_account_id',editingPropFirm.id).in('status',['not_started','in_progress','funded']).order('created_at',{ascending:false}).limit(1).maybeSingle();
   if(activeChallenge){const {error:challengeUpdateError}=await supabase.from('prop_firm_challenges').update({phase_name:payload.phase||'Evaluation',starting_balance:size,profit_target:payload.profit_target,daily_drawdown_limit:payload.daily_loss_limit,overall_drawdown_limit:payload.max_loss_limit}).eq('id',activeChallenge.id);if(challengeUpdateError){setError('Prop firm account was saved, but its active challenge could not be synchronized: '+challengeUpdateError.message);return;}}
   else {const {error:challengeCreateError}=await supabase.from('prop_firm_challenges').insert({user_id:session.user.id,prop_firm_account_id:editingPropFirm.id,phase_name:payload.phase||'Evaluation',status:['funded','instant'].includes(payload.phase||'')?'funded':'not_started',starting_balance:size,current_balance:size,profit_target:payload.profit_target,daily_drawdown_limit:payload.daily_loss_limit,overall_drawdown_limit:payload.max_loss_limit});if(challengeCreateError){setError('Prop firm account was saved, but its challenge record could not be created: '+challengeCreateError.message);return;}}
  }else{
   const {data:account,error:accountError}=await supabase.from('trading_accounts').insert({user_id:session.user.id,environment:'prop_firm',name:firmName+(program?' · '+program:''),currency,initial_balance:size,is_default:false}).select('id').single();
   if(accountError||!account){setError(accountError?.message||'Could not create linked trading account.');return;}
   const {data:firm,error:firmError}=await supabase.from('prop_firm_accounts').insert({...payload,user_id:session.user.id,trading_account_id:account.id}).select('id').single();
   if(firmError||!firm){await supabase.from('trading_accounts').delete().eq('id',account.id);setError(firmError?.message||'Could not create the linked Prop Firm profile.');return;}
   const {error:challengeError}=await supabase.from('prop_firm_challenges').insert({user_id:session.user.id,prop_firm_account_id:firm.id,phase_name:payload.phase||'Evaluation',status:['funded','instant'].includes(payload.phase||'')?'funded':'not_started',starting_balance:size,current_balance:size,profit_target:payload.profit_target,daily_drawdown_limit:payload.daily_loss_limit,overall_drawdown_limit:payload.max_loss_limit});
   if(challengeError){await supabase.from('prop_firm_accounts').delete().eq('id',firm.id);await supabase.from('trading_accounts').delete().eq('id',account.id);setError('Registration was rolled back because the linked challenge could not be created: '+challengeError.message);return;}
  }
  setShowPropFirm(false);setEditingPropFirm(null);await refresh();
 }

 async function deletePropFirm(firm:PropFirm) {
  if(!supabase)return;
  const linkedAccountId=firm.trading_account_id;
  let tradeCount=0;
  let transactionCount=0;
  if(linkedAccountId){
   const [tradeCheck,transactionCheck]=await Promise.all([
    supabase.from('trades').select('id',{count:'exact',head:true}).eq('trading_account_id',linkedAccountId),
    supabase.from('financial_transactions').select('id',{count:'exact',head:true}).eq('trading_account_id',linkedAccountId)
   ]);
   const checkError=tradeCheck.error||transactionCheck.error;
   if(checkError){setError('Could not verify linked trading records: '+checkError.message);return;}
   tradeCount=tradeCheck.count||0;
   transactionCount=transactionCheck.count||0;
  }
  if(!window.confirm('PERMANENTLY DELETE '+firm.firm_name+(firm.program_name?' · '+firm.program_name:'')+'?\\n\\nThis will also permanently delete '+tradeCount+' linked trade(s), '+transactionCount+' financial record(s), its trading account, challenges, rules and payouts.\\n\\nThis action cannot be undone.'))return;
  if(linkedAccountId){
   const tradeDelete=await supabase.from('trades').delete().eq('trading_account_id',linkedAccountId);
   if(tradeDelete.error){setError('Could not delete linked trades: '+tradeDelete.error.message);return;}
   const transactionDelete=await supabase.from('financial_transactions').delete().eq('trading_account_id',linkedAccountId);
   if(transactionDelete.error){setError('Trades were deleted, but linked financial records could not be deleted: '+transactionDelete.error.message);await refresh();return;}
  }
  const payoutDelete=await supabase.from('payouts').delete().eq('prop_firm_account_id',firm.id);
  if(payoutDelete.error){setError('Could not delete linked payouts: '+payoutDelete.error.message);await refresh();return;}
  const challengeDelete=await supabase.from('prop_firm_challenges').delete().eq('prop_firm_account_id',firm.id);
  if(challengeDelete.error){setError('Could not delete linked challenges: '+challengeDelete.error.message);await refresh();return;}
  const ruleDelete=await supabase.from('prop_firm_rules').delete().eq('prop_firm_account_id',firm.id);
  if(ruleDelete.error){setError('Could not delete linked rules: '+ruleDelete.error.message);await refresh();return;}
  const {error:firmError}=await supabase.from('prop_firm_accounts').delete().eq('id',firm.id);
  if(firmError){setError('Could not delete prop firm account: '+firmError.message);await refresh();return;}
  if(linkedAccountId){
   const {error:accountError}=await supabase.from('trading_accounts').delete().eq('id',linkedAccountId);
   if(accountError){setError('The prop firm profile and linked records were deleted, but its trading account could not be deleted: '+accountError.message);await refresh();return;}
   if(scopeId===linkedAccountId)setScopeId('');
  }
  await refresh();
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
  if(!supabase||!window.confirm('Delete this testing workspace? Its linked trades must be removed first.'))return;
  const {error:deleteError}=await supabase.from('testing_workspaces').delete().eq('id',workspace.id);
  if(deleteError)setError(deleteError.message);else {if(scopeId===workspace.id)setScopeId('');await refresh();}
 }
 async function saveAccount(event:FormEvent<HTMLFormElement>) {
  event.preventDefault();if(!supabase||!session)return;
  const form=new FormData(event.currentTarget);
  const payload={name:String(form.get('name')).trim(),broker:String(form.get('broker')||'').trim()||null,currency:String(form.get('currency')||'USD').toUpperCase(),initial_balance:Number(form.get('initial_balance')||0)};
  const result=editingAccount?await supabase.from('trading_accounts').update(payload).eq('id',editingAccount.id):await supabase.from('trading_accounts').insert({...payload,user_id:session.user.id,environment,is_default:accounts.length===0});
  if(result.error){setError(result.error.message);return;}
  setShowAccount(false);setEditingAccount(null);await refresh();
 }

 async function setDefaultAccount(id:string) {
  if(!supabase)return;
  const {error:clearError}=await supabase.from('trading_accounts').update({is_default:false}).eq('environment',environment);
  if(clearError){setError(clearError.message);return;}
  const {error:setErrorResult}=await supabase.from('trading_accounts').update({is_default:true}).eq('id',id);
  if(setErrorResult){setError(setErrorResult.message);return;}
  await refresh();
 }

 async function archiveAccount(id:string) {
  if(!supabase||!window.confirm('Archive this account? Its trading history will be preserved.'))return;
  const {error:archiveError}=await supabase.from('trading_accounts').update({is_archived:true,is_default:false}).eq('id',id);
  if(archiveError)setError(archiveError.message);
  else {if(scopeId===id)setScopeId(accounts.find(account=>account.id!==id)?.id||'');await refresh();}
 }

 async function deleteTradingAccount(id:string) {
  if(!supabase)return;
  const [tradeCheck,transactionCheck,firmCheck]=await Promise.all([
   supabase.from('trades').select('id',{count:'exact',head:true}).eq('trading_account_id',id),
   supabase.from('financial_transactions').select('id',{count:'exact',head:true}).eq('trading_account_id',id),
   supabase.from('prop_firm_accounts').select('id,firm_name,program_name').eq('trading_account_id',id)
  ]);
  const checkError=tradeCheck.error||transactionCheck.error||firmCheck.error;
  if(checkError){setError('Could not verify records linked to this account: '+checkError.message);return;}
  const linkedTrades=tradeCheck.count||0;
  const linkedTransactions=transactionCheck.count||0;
  const linkedFirms=firmCheck.data||[];
  const account=accounts.find(item=>item.id===id);
  const firmNames=linkedFirms.map(firm=>firm.firm_name+(firm.program_name?' · '+firm.program_name:'')).join(', ');
  const message='PERMANENTLY DELETE "'+(account?.name||'this trading account')+'"?\\n\\nThis will permanently delete '+linkedTrades+' trade(s), '+linkedTransactions+' financial record(s), '+linkedFirms.length+' linked prop firm profile(s)'+(firmNames?' ('+firmNames+')':'')+', and their associated challenges, rules and payouts.\\n\\nThis action cannot be undone.';
  if(!window.confirm(message))return;
  const tradeDelete=await supabase.from('trades').delete().eq('trading_account_id',id);
  if(tradeDelete.error){setError('Could not delete linked trades: '+tradeDelete.error.message);return;}
  const transactionDelete=await supabase.from('financial_transactions').delete().eq('trading_account_id',id);
  if(transactionDelete.error){setError('Trades were deleted, but linked financial records could not be deleted: '+transactionDelete.error.message);await refresh();return;}
  for(const firm of linkedFirms){
   const payoutDelete=await supabase.from('payouts').delete().eq('prop_firm_account_id',firm.id);
   if(payoutDelete.error){setError('Trading records were deleted, but linked payouts could not be deleted: '+payoutDelete.error.message);await refresh();return;}
   const challengeDelete=await supabase.from('prop_firm_challenges').delete().eq('prop_firm_account_id',firm.id);
   if(challengeDelete.error){setError('Trading records were deleted, but linked challenges could not be deleted: '+challengeDelete.error.message);await refresh();return;}
   const ruleDelete=await supabase.from('prop_firm_rules').delete().eq('prop_firm_account_id',firm.id);
   if(ruleDelete.error){setError('Trading records were deleted, but linked rules could not be deleted: '+ruleDelete.error.message);await refresh();return;}
   const profileDelete=await supabase.from('prop_firm_accounts').delete().eq('id',firm.id);
   if(profileDelete.error){setError('Trading records and dependent prop firm data were deleted, but a prop firm profile could not be deleted: '+profileDelete.error.message);await refresh();return;}
  }
  const {error:deleteError}=await supabase.from('trading_accounts').delete().eq('id',id);
  if(deleteError){setError('Linked records were deleted, but the trading account could not be deleted: '+deleteError.message);await refresh();return;}
  if(scopeId===id)setScopeId(accounts.find(item=>item.id!==id)?.id||'');
  await refresh();
 }

 if(!supabaseConfigured)return <SetupScreen/>;
 if(loading)return <div className="loading-screen"><div className="brand-mark"><img src={`${import.meta.env.BASE_URL}logo.svg`} alt=""/></div><span>Loading ALLTRADESVIEW</span></div>;
 if(!session){const basePath=import.meta.env.BASE_URL.replace(/\/+$/,'');const currentPath=window.location.pathname.startsWith(basePath)?window.location.pathname.slice(basePath.length)||'/':window.location.pathname;if(currentPath!=='/'&&currentPath!=='/index.html'&&!showAuth)return <PublicInfoPage path={currentPath}/>;return showAuth?<AuthScreen mode={authMode} setMode={setAuthMode} onSubmit={authenticate} busy={busy} error={authError} onBack={()=>setShowAuth(false)}/>:<LandingPage onSignIn={()=>{setAuthMode('signin');setShowAuth(true);}} onSignUp={()=>{setAuthMode('signup');setShowAuth(true);}}/>;}

 if(recoveryMode)return <PasswordRecoveryScreen onSubmit={async password=>{const {error:updateError}=await supabase!.auth.updateUser({password});if(updateError)setAuthError(updateError.message);else{setRecoveryMode(false);setAuthError('Password updated. You can now continue.');}}} error={authError}/>;
 const pageTitle=page==='Overview'?'Trading overview':page;
 const selectedAccount=accounts.find(account=>account.id===scopeId)||accounts.find(account=>account.is_default)||accounts[0];
 const selectedWorkspace=workspaces.find(workspace=>workspace.id===scopeId)||workspaces[0];
 const selectedCurrency=selectedAccount?.currency||selectedWorkspace?.currency||profile.base_currency||'USD';
 const activeScopeId=selectedAccount?.id||selectedWorkspace?.id||scopeId;
 const selectedCashflows=transactions.filter(tx=>tx.trading_account_id===activeScopeId&&tx.currency===selectedCurrency);
 const deposits=selectedCashflows.filter(tx=>['deposit','income','other_income'].includes(tx.transaction_type)).reduce((sum,tx)=>sum+Number(tx.amount||0),0);
 const withdrawals=selectedCashflows.filter(tx=>['withdrawal','expense','fee','commission','other_expense'].includes(tx.transaction_type)).reduce((sum,tx)=>sum+Number(tx.amount||0),0);
 const estimatedBalance=(Number(selectedAccount?.initial_balance??selectedWorkspace?.starting_balance??0))+deposits-withdrawals+metrics.netPnl;
 const selectedPropFirm=environment==='prop_firm'?propFirms.find(firm=>firm.trading_account_id===activeScopeId):undefined;
 const selectedChallenge=selectedPropFirm?challenges.find(challenge=>challenge.prop_firm_account_id===selectedPropFirm.id&&['in_progress','not_started','funded'].includes(challenge.status)):undefined;
 const greeting=(()=>{const hour=new Date().getHours();return hour<12?'Good morning':hour<17?'Good afternoon':'Good evening';})();
 const displayName=profile.display_name?.trim()||session.user.email?.split('@')[0]||'Trader';
 const avatarInitial=(displayName||session.user.email||'T')[0].toUpperCase();
 return <div className="app-shell">
  <aside className={mobileNav?'sidebar open':'sidebar'}>
   <div className="brand"><div className="brand-mark"><img src={`${import.meta.env.BASE_URL}logo.svg`} alt=""/></div><div><strong>ALLTRADESVIEW</strong><small>TRADING WORKSPACE</small></div><button className="icon-button close-nav" onClick={()=>setMobileNav(false)}><X size={18}/></button></div>
   <div className="workspace-label">WORKSPACE</div>
   <div className="environment-switcher" role="group" aria-label="Choose workspace">
    {environments.map((env,index)=>{const WorkspaceIcon=[Wallet,BriefcaseBusiness,FlaskConical,Activity][index];return <button type="button" key={env.id} className={environment===env.id?'environment-option active':'environment-option'} aria-pressed={environment===env.id} onClick={()=>{setEnvironment(env.id);setScopeId('');}}><span className="environment-option-icon"><WorkspaceIcon size={16}/></span><span className="environment-option-label">{env.label}</span>{environment===env.id&&<span className="environment-current">Current</span>}</button>;})}
   </div>
   <nav>{navigation.map(group=><div className="nav-group" key={group.title}><p>{group.title}</p>{group.items.map(([label,Icon])=><button key={label} className={page===label?'nav-item active':'nav-item'} onClick={()=>{setPage(label);setMobileNav(false);}}><Icon size={17}/><span>{label}</span></button>)}</div>)}</nav>
   {isAdmin&&<div className="nav-group admin-nav"><p>ADMINISTRATION</p><button className={page==='Admin'?'nav-item active':'nav-item'} onClick={()=>{setPage('Admin');setMobileNav(false);}}><ShieldCheck size={17}/><span>Admin console</span></button></div>}
   <div className="sidebar-bottom"><div className="security-note"><ShieldCheck size={17}/><span>Your trading data is private and protected.</span></div><button className="profile-row" onClick={()=>{setPage('Settings');setMobileNav(false);}}><div className="avatar">{avatarUrl?<img src={avatarUrl} alt=""/>:avatarInitial}</div><div className="profile-copy"><b>{displayName}</b><small>Profile & settings</small></div><Settings size={16}/></button></div>
  </aside>
  <main className="main-area">
   <header className="topbar topbar-workspace-context"><button className="icon-button mobile-menu" onClick={()=>setMobileNav(true)}><Menu size={20}/></button><div className="topbar-workspace-title"><div className="eyebrow">{environments.find(e=>e.id===environment)?.label.toUpperCase()}</div><h1>{pageTitle}</h1><p>Manage and review your {page.toLowerCase()} records.</p></div><div className="topbar-workspace-actions">{scopeOptions.length>0&&<select className="scope-select" value={scopeId} onChange={e=>setScopeId(e.target.value)} aria-label={environment==='backtesting'||environment==='forward_testing'?'Select testing workspace':'Select trading account'}>{scopeOptions.map(option=><option key={option.id} value={option.id}>{option.label}</option>)}</select>}{(environment==='personal'||environment==='prop_firm')&&<button className="button button-secondary" onClick={()=>setShowAccount(true)}><Plus size={16}/> Add account</button>}{(environment==='backtesting'||environment==='forward_testing')&&<button className="button button-secondary" onClick={()=>{setEditingWorkspace(null);setShowWorkspace(true);}}><Plus size={16}/> Add workspace</button>}{((environment==='personal'||environment==='prop_firm')?accounts.length>0:workspaces.length>0)&&<button className="button button-primary" onClick={()=>setShowTrade(true)}><Plus size={16}/> Record a trade</button>}</div><div className="topbar-right"><div className="profile-menu-wrap"><button className="avatar top-avatar" aria-label="Open profile menu" aria-expanded={showProfileMenu} onClick={()=>setShowProfileMenu(value=>!value)}>{avatarUrl?<img src={avatarUrl} alt="Profile"/>:avatarInitial}</button>{showProfileMenu&&<div className="profile-menu"><div className="profile-menu-heading"><b>{displayName}</b><small>{session.user.email}</small></div><button onClick={()=>{setPage('Settings');setShowProfileMenu(false);}}>My profile & settings</button><button className="profile-menu-signout" onClick={async()=>{setShowProfileMenu(false);await supabase?.auth.signOut();}}>Sign out</button></div>}</div></div></header>
   <section className="page-content">
    {page==='Overview'&&<div className="page-greeting"><div className="eyebrow">{greeting.toUpperCase()}</div><h2>Welcome back, {displayName}</h2><p>Here is your trading overview for today.</p></div>}
    {error&&<div className="alert error-alert">{error}<button onClick={()=>setError('')}><X size={15}/></button></div>}
    {dataLoading&&<div className="inline-loading">Loading your records…</div>}
    {page==='Admin'&&isAdmin?<AdminConsole/>:page==='Admin'?<EmptyState title="Administrator access required" body="This account does not have an administrator role."/>:page==='Overview'&&<><div className="metric-grid">
      <Metric label="Account balance (estimated)" value={money(estimatedBalance,selectedCurrency)} detail="Starting balance + recorded cashflows + closed P&L" icon={Wallet}/>
      <Metric label="Deposits recorded" value={money(deposits,selectedCurrency)} detail="Deposits and income for this account" icon={Link2}/>
      <Metric label="Net trading P&L" value={metrics.closed?money(metrics.netPnl,accounts.find(a=>a.id===scopeId)?.currency||workspaces.find(w=>w.id===scopeId)?.currency||'USD'):'—'} detail={metrics.closed+' closed trades'} icon={ChartNoAxesCombined}/>
      <Metric label="Win rate" value={metrics.winRate===null?'—':metrics.winRate.toFixed(1)+'%'} detail={metrics.closed?metrics.wins+' wins · '+metrics.losses+' losses':'Calculated from closed trades'} icon={Target}/>
      <Metric label="Profit factor" value={metrics.profitFactor===null?'—':metrics.profitFactor.toFixed(2)} detail="Gross profit ÷ gross loss" icon={Activity}/>
      <Metric label="Trades recorded" value={String(scopedTrades.length)} detail={scopedTrades.filter(t=>t.status==='open').length+' currently open'} icon={BookOpen}/>
     </div>{environment==='prop_firm'&&<PropFirmRiskPanel firm={selectedPropFirm} challenge={selectedChallenge} trades={scopedTrades} payouts={payouts} balance={estimatedBalance} timezone={profile.timezone} currency={selectedCurrency} accountId={activeScopeId} userId={session.user.id}/>}<OverviewVisuals trades={scopedTrades}/><div className="content-grid">
      <section className="panel"><div className="panel-header"><div><h2>Recent trades</h2><p>Your latest recorded positions</p></div><button className="text-button" onClick={()=>setPage('Trade journal')}>View journal <Link2 size={15}/></button></div><TradeTable trades={scopedTrades.slice(0,6)} currency={accounts.find(a=>a.id===scopeId)?.currency||workspaces.find(w=>w.id===scopeId)?.currency||'USD'}/></section>
      <section className="panel"><div className="panel-header"><div><h2>{environment==='backtesting'||environment==='forward_testing'?'Testing workspaces':'Trading accounts'}</h2><p>{environment==='backtesting'||environment==='forward_testing'?'Dedicated test records and strategies':'Accounts in this environment'}</p></div>{(environment==='backtesting'||environment==='forward_testing')?<button className="icon-button" onClick={()=>{setEditingWorkspace(null);setShowWorkspace(true);}}><Plus size={17}/></button>:<button className="icon-button" onClick={()=>setShowAccount(true)}><Plus size={17}/></button>}</div>{environment==='backtesting'||environment==='forward_testing'?(workspaces.length?<div className="account-list">{workspaces.map(w=><div className="account-item" key={w.id}><div className="account-icon"><FlaskConical size={17}/></div><div className="account-info"><b>{w.name}</b><small>{w.instrument||'Instrument not set'} · {w.strategy_name||'Strategy not set'}</small></div><strong>{money(w.starting_balance,w.currency)}</strong><button className="text-button" onClick={()=>{setEditingWorkspace(w);setShowWorkspace(true);}}>Edit</button><button className="button button-danger button-compact" title="Delete workspace" onClick={()=>void deleteWorkspace(w)}>Delete</button></div>)}</div>:<EmptyState title="No testing workspace yet" body="Create a dedicated workspace before recording test trades." action="Add workspace" onClick={()=>setShowWorkspace(true)}/>):accounts.length?<div className="account-list">{accounts.slice(0,5).map(account=><AccountRow account={account} key={account.id} onEdit={()=>{setEditingAccount(account);setShowAccount(true);}} onArchive={()=>void archiveAccount(account.id)} onDelete={()=>void deleteTradingAccount(account.id)} onSetDefault={()=>void setDefaultAccount(account.id)}/>)}</div>:<EmptyState title="No trading accounts yet" body="Create an account to organise trades and balances." action="Add an account" onClick={()=>setShowAccount(true)}/>}</section>
     </div><section className="panel"><div className="panel-header"><div><h2>Execution discipline</h2><p>A quick review of how consistently you followed and documented your trading plan.</p></div><button className="text-button" onClick={()=>setPage('Trade journal')}>Review trades <Link2 size={15}/></button></div><div className="metric-grid"><Metric label="Plan adherence" value={planTracked.length?((planTracked.filter(trade=>trade.plan_followed===true).length/planTracked.length)*100).toFixed(1)+'%':'—'} detail={planTracked.length?planTracked.filter(trade=>trade.plan_followed===true).length+' of '+planTracked.length+' trades with plan status':'No plan-following data recorded'} icon={Target}/><Metric label="Trades reviewed" value={String(reviewedTrades.length)} detail="Trades with review notes or lessons saved" icon={BookOpen}/><Metric label="Reviews pending" value={String(closedTradesForReview.length-reviewedTrades.filter(trade=>trade.status==='closed').length)} detail="Closed trades without a written review" icon={ClipboardList}/><Metric label="Emotions recorded" value={String(scopedTrades.filter(trade=>Boolean(trade.emotion_tag)).length)} detail="Trades with an emotion tag" icon={Activity}/></div></section></>}
    {page==='Daily analysis'&&(environment==='personal'||environment==='prop_firm')&&<DailyAnalysis trades={scopedTrades} accountId={activeScopeId} accountName={selectedAccount?.name||'Selected account'} currency={selectedCurrency} startingBalance={selectedAccount?.initial_balance||0} timezone={profile.timezone} userId={session.user.id}/>}
    {page==='Daily analysis'&&(environment==='backtesting'||environment==='forward_testing')&&<section className="panel"><h2>Daily analysis</h2><p>Daily account analysis is available in Personal Trading and Prop Firm workspaces. Switch workspaces to view the corresponding account data.</p></section>}
    {page==='Trade journal'&&<section className="panel"><div className="panel-header"><div><h2>Trade history</h2><p>Review positions in {environments.find(e=>e.id===environment)?.label.toLowerCase()}.</p></div>{((environment==='personal'||environment==='prop_firm')?accounts.length>0:workspaces.length>0)&&<button className="button button-primary" onClick={()=>setShowTrade(true)}><Plus size={16}/> Add trade</button>}</div><div className="table-toolbar"><div className="search-field"><Search size={16}/><input placeholder="Search symbol" value={search} onChange={e=>setSearch(e.target.value)}/></div><span>{filteredTrades.length} records</span></div><TradeTable trades={filteredTrades} currency={accounts.find(a=>a.id===scopeId)?.currency||workspaces.find(w=>w.id===scopeId)?.currency||'USD'} detailed onEdit={trade=>{setEditingTrade(trade);setShowTrade(true);}} onDelete={async id=>{if(!supabase||!window.confirm('Permanently delete this trade?'))return;const {error:e}=await supabase.from('trades').delete().eq('id',id);if(e)setError(e.message);else await refresh();}}/><div className="journal-subpanel"><div className="panel-header"><div><h2>Trade screenshot gallery</h2><p>Private screenshots saved against individual trade records.</p></div></div>{tradeAttachments.filter(item=>filteredTrades.some(trade=>trade.id===item.trade_id)&&item.signed_url).length?<div className="trade-attachment-gallery">{tradeAttachments.filter(item=>filteredTrades.some(trade=>trade.id===item.trade_id)&&item.signed_url).map(item=><a className="trade-attachment-item" key={item.id} href={item.signed_url} target="_blank" rel="noreferrer"><img src={item.signed_url} alt={item.file_name}/><span>{item.file_name}</span></a>)}</div>:<p className="form-hint">No trade screenshots have been uploaded in this account yet. Add images when recording or editing a trade.</p>}</div><div className="journal-subpanel"><div className="panel-header"><div><h2>Trading notes & reflections</h2><p>Capture the thinking behind your trades in this environment.</p></div><button className="button button-secondary" onClick={()=>{setEditingJournal(null);setShowJournal(true);}}><Plus size={15}/> New entry</button></div>{journals.length?<div className="journal-list">{journals.map(entry=><article key={entry.id}><div className="account-icon"><BookOpen size={16}/></div><div><b>{entry.title}</b><p>{entry.content.slice(0,180)}</p></div><time>{new Date(entry.created_at).toLocaleDateString()}</time><div className="row-actions"><button className="text-button" onClick={()=>{setEditingJournal(entry);setShowJournal(true);}}>Edit</button><button className="button button-danger button-compact" title="Delete journal entry" onClick={()=>void deleteJournal(entry)}>Delete</button></div></article>)}</div>:<EmptyState title="No journal entries yet" body="Write a reflection, record your mindset or capture a lesson learned." action="Write first entry" onClick={()=>setShowJournal(true)}/>}</div></section>}
    {page==='Trading accounts'&&<section className="panel"><div className="panel-header"><div><h2>Accounts</h2><p>Track starting balances and group trades by account.</p></div><button className="button button-primary" onClick={()=>setShowAccount(true)}><Plus size={16}/> New account</button></div>{accounts.length?<div className="account-list large">{accounts.map(account=><AccountRow account={account} key={account.id} onEdit={()=>{setEditingAccount(account);setShowAccount(true);}} onArchive={()=>void archiveAccount(account.id)} onDelete={()=>void deleteTradingAccount(account.id)}/>)}</div>:<EmptyState title="No accounts created" body="Add your first account to organise trading activity." action="Create account" onClick={()=>setShowAccount(true)}/>}</section>}
    {page==='Risk calculator'&&<section className="risk-layout"><div className="panel"><div className="panel-header"><div><h2>Position size calculator</h2><p>Estimate volume from a cash risk limit and stop distance.</p></div></div><div className="form-grid"><label>Account balance<input type="number" min="0" step="any" value={riskBalance} placeholder={String(accounts.find(account=>account.id===scopeId)?.initial_balance??workspaces.find(workspace=>workspace.id===scopeId)?.starting_balance??'Enter balance')} onChange={e=>setRiskBalance(e.target.value)}/></label><label>Risk per trade (%)<input type="number" min="0" max="100" step="any" value={riskPercent} onChange={e=>setRiskPercent(e.target.value)}/></label><label>Instrument<select name="instrument" defaultValue="EURUSD"><option>EURUSD</option><option>GBPUSD</option><option>USDJPY</option><option>USDCHF</option><option>USDCAD</option><option>AUDUSD</option><option>NZDUSD</option><option>EURJPY</option><option>GBPJPY</option><option>XAUUSD</option></select></label><label>Account currency<input value={selectedCurrency} readOnly/></label><label>Stop distance (pips)<input type="number" min="0" step="any" value={stopPips} onChange={e=>setStopPips(e.target.value)}/></label><label>Target distance (pips)<input type="number" min="0" step="any" value={targetPips} onChange={e=>setTargetPips(e.target.value)}/></label><label className="full-field">Pip value per standard lot ({selectedCurrency})<input type="number" min="0" step="any" value={pipValue} onChange={e=>setPipValue(e.target.value)}/></label></div><p className="form-hint">Enter the pip value for the instrument and account currency you are trading. This varies by pair, lot size and conversion rate.</p></div><div className="panel risk-results"><div className="eyebrow">CALCULATED VALUES</div><div><small>Cash risk</small><strong>{money(riskAmount,accounts.find(a=>a.id===scopeId)?.currency||workspaces.find(w=>w.id===scopeId)?.currency||'USD')}</strong></div><div><small>Estimated position size</small><strong>{positionLots===null?'—':positionLots.toFixed(3)+' lots'}</strong></div><div><small>Reward to risk</small><strong>{rewardRisk===null?'—':'1 : '+rewardRisk.toFixed(2)}</strong></div><p>Calculator output is an estimate. Confirm pip value, contract size and account currency conversion with your broker before placing an order.</p></div></section>}
    {page==='Performance'&&<><div className="metric-grid"><Metric label="Closed trades" value={String(metrics.closed)} detail="Completed positions" icon={BookOpen}/><Metric label="Win rate" value={metrics.winRate===null?'—':metrics.winRate.toFixed(1)+'%'} detail="Winning trades / closed trades" icon={Target}/><Metric label="Net P&L" value={metrics.closed?money(metrics.netPnl,accounts.find(a=>a.id===scopeId)?.currency||workspaces.find(w=>w.id===scopeId)?.currency||'USD'):'—'} detail="Recorded trade outcomes" icon={ChartNoAxesCombined}/><Metric label="Average R" value={metrics.averageR===null?'—':metrics.averageR.toFixed(2)+'R'} detail="Average recorded R multiple" icon={Activity}/></div><PerformanceDashboard trades={scopedTrades} cashflows={selectedCashflows} startingBalance={selectedAccount?.initial_balance??selectedWorkspace?.starting_balance??0} currency={selectedCurrency}/><section className="panel"><div className="panel-header"><div><h2>Strategy performance</h2><p className="muted-copy">Results from closed trades linked to each strategy in this selected account or workspace.</p></div></div>{strategyStats.length?<div className="table-wrap"><table><thead><tr><th>Strategy</th><th>Trades</th><th>Win rate</th><th className="align-right">Net P&L</th></tr></thead><tbody>{strategyStats.map(stat=><tr key={stat.id}><td>{stat.name}</td><td>{stat.count}</td><td>{stat.winRate?.toFixed(1)}%</td><td className="align-right">{money(stat.netPnl,accounts.find(a=>a.id===scopeId)?.currency||workspaces.find(w=>w.id===scopeId)?.currency||'USD')}</td></tr>)}</tbody></table></div>:<EmptyState title="No strategy results yet" body="Link a strategy when recording trades to build strategy-level performance statistics."/>}</section></>}
    {page==='Prop firm rules'&&<section className="panel"><div className="panel-header"><div><h2>Prop firm rules</h2><p>Manage account-specific limits and activate or pause custom rule records.</p></div><button className="button button-primary" onClick={()=>{setEditingPropRule(null);setShowRule(true);}} disabled={!propFirms.length}><Plus size={16}/> Add rule</button></div>{propFirms.length?propRules.length?<div className="table-wrap"><table><thead><tr><th>Firm</th><th>Rule</th><th>Type</th><th>Threshold</th><th>Status</th><th>Actions</th></tr></thead><tbody>{propRules.map(rule=><tr key={rule.id}><td>{propFirms.find(f=>f.id===rule.prop_firm_account_id)?.firm_name||'—'}</td><td>{rule.rule_name}</td><td>{rule.rule_type.replaceAll('_',' ')}</td><td>{rule.threshold_value??'—'} {rule.threshold_unit||''}</td><td>{rule.is_active?'Active':'Inactive'}</td><td><div className="row-actions"><button className="text-button" onClick={()=>{setEditingPropRule(rule);setShowRule(true);}}>Edit</button><button className="text-button" onClick={()=>void togglePropRule(rule)}>{rule.is_active?'Pause':'Activate'}</button><button className="button button-danger button-compact" title="Delete rule" onClick={()=>void deletePropRule(rule)}>Delete</button></div></td></tr>)}</tbody></table></div>:<EmptyState title="No rules recorded" body="Add the limits and conditions for each prop firm account." action="Add rule" onClick={()=>{setEditingPropRule(null);setShowRule(true);}}/>:<EmptyState title="Add a prop firm account first" body="Rules must be linked to a prop firm account." action="Open prop firms" onClick={()=>setPage('Prop firms')}/>}</section>}
    {page==='Challenges'&&<section className="panel"><div className="panel-header"><div><h2>Challenge tracking</h2><p>Track evaluation phases, balances and drawdown limits.</p></div><button className="button button-primary" onClick={()=>{setEditingChallenge(null);setShowChallenge(true);}} disabled={!propFirms.length}><Plus size={16}/> Add challenge</button></div>{propFirms.length?challenges.length?<div className="table-wrap"><table><thead><tr><th>Firm</th><th>Phase</th><th>Status</th><th>Starting balance</th><th>Current balance</th><th>Profit target</th><th>Actions</th></tr></thead><tbody>{challenges.map(challenge=><tr key={challenge.id}><td>{propFirms.find(f=>f.id===challenge.prop_firm_account_id)?.firm_name||'—'}</td><td>{challenge.phase_name}</td><td><select className="status-select" value={challenge.status} onChange={event=>void supabase?.from('prop_firm_challenges').update({status:event.target.value}).eq('id',challenge.id).then(({error:e})=>{if(e)setError(e.message);else void refresh();})}><option value="not_started">Not started</option><option value="in_progress">In progress</option><option value="passed">Passed</option><option value="failed">Failed</option><option value="funded">Funded</option></select></td><td>{money(challenge.starting_balance,propFirms.find(f=>f.id===challenge.prop_firm_account_id)?.currency||'USD')}</td><td>{challenge.current_balance===null?'—':money(challenge.current_balance,propFirms.find(f=>f.id===challenge.prop_firm_account_id)?.currency||'USD')}</td><td>{challenge.profit_target===null?'—':challenge.profit_target+'%'}</td><td><div className="row-actions"><button className="text-button" onClick={()=>{setEditingChallenge(challenge);setShowChallenge(true);}}>Edit</button><button className="button button-danger button-compact" title="Delete challenge" onClick={()=>void deleteChallenge(challenge)}>Delete</button></div></td></tr>)}</tbody></table></div>:<EmptyState title="No challenges tracked" body="Create a challenge record for an evaluation or funded phase." action="Add challenge" onClick={()=>setShowChallenge(true)}/>:<EmptyState title="Add a prop firm account first" body="Challenge records are linked to a prop firm account." action="Open prop firms" onClick={()=>setPage('Prop firms')}/>}</section>}
    {page==='Strategies'&&<section className="panel"><div className="panel-header"><div><h2>Trading strategies</h2><p>Document entry, exit and risk rules for {environment.replace('_',' ')}.</p></div><button className="button button-primary" onClick={()=>{setEditingStrategy(null);setShowStrategy(true);}}><Plus size={16}/> Add strategy</button></div>{strategies.length?<div className="strategy-list">{strategies.map(strategy=><article key={strategy.id}><div><b>{strategy.name}</b><p>{strategy.description||'No strategy description yet.'}</p><div className="strategy-tags">{strategy.entry_rules&&<span>Entry rules saved</span>}{strategy.exit_rules&&<span>Exit rules saved</span>}{strategy.risk_rules&&<span>Risk rules saved</span>}</div></div><div className="row-actions"><button className="text-button" onClick={()=>{setEditingStrategy(strategy);setShowStrategy(true);}}>Edit</button><button className="button button-secondary button-compact" title="Archive strategy" onClick={()=>void archiveStrategy(strategy)}>Archive</button></div></article>)}</div>:<EmptyState title="No strategies recorded" body="Create a strategy to document the rules you follow in this environment." action="Add strategy" onClick={()=>setShowStrategy(true)}/>}</section>}
    {page==='Help & support'&&<section className="panel"><div className="panel-header"><div><h2>Support requests</h2><p>Submit a request and track its status from your workspace.</p></div><button className="button button-primary" onClick={()=>setShowSupport(true)}><Plus size={16}/> New request</button></div>{supportRequests.length?<div className="support-list">{supportRequests.map(ticket=><article key={ticket.id}><div><b>{ticket.subject}</b><p>{ticket.message.slice(0,160)}</p><small>{new Date(ticket.created_at).toLocaleString()} · {ticket.priority}</small></div><span className={ticket.status==='resolved'||ticket.status==='closed'?'status closed':'status open'}>{ticket.status.replaceAll('_',' ')}</span></article>)}</div>:<EmptyState title="No support requests" body="If you need help, create a support request. Your request history will be kept here." action="Create support request" onClick={()=>setShowSupport(true)}/>}</section>}
    {page==='Settings'&&<section className="panel"><div className="panel-header"><div><h2>Profile & trading preferences</h2><p>Manage your personal details, defaults and security.</p></div></div><form key={profile.display_name+"|"+profile.timezone+"|"+profile.base_currency+"|"+preferences.theme} className="form-grid settings-form" onSubmit={saveSettings}><label className="full-field">Profile picture<div className="profile-photo-control">{avatarUrl?<img src={avatarUrl} alt="Current profile"/>:<div className="avatar avatar-placeholder">{avatarInitial}</div>}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={event=>void uploadProfileAvatar(event.currentTarget.files?.[0])}/></div></label><label>Display name<input name="display_name" defaultValue={profile.display_name||''} placeholder="Your name"/></label><label>Time zone<input name="timezone" defaultValue={profile.timezone} placeholder="Africa/Nairobi"/></label><label>Default currency<select name="base_currency" defaultValue={profile.base_currency}>{['USD','EUR','GBP','KES','JPY','CHF','CAD','AUD','NZD'].map(currency=><option key={currency}>{currency}</option>)}</select></label><label>Default risk (%)<input name="default_risk_percent" type="number" min="0.01" max="100" step="0.01" defaultValue={preferences.default_risk_percent??''}/></label><label>Default lot size<input name="default_lot_size" type="number" min="0.01" step="0.01" defaultValue={preferences.default_lot_size??''}/></label><label>Preferred session<select name="preferred_session" defaultValue={preferences.preferred_session||''}><option value="">Not set</option><option>Asia</option><option>London</option><option>New York</option><option>London / New York overlap</option></select></label><input type="hidden" name="theme" value="light"/><label className="check-label"><input type="checkbox" name="notifications_enabled" defaultChecked={preferences.notifications_enabled}/> Enable notifications</label><label className="full-field">New password <small>(leave blank to keep current password)</small><div className="password-input-wrap"><input name="new_password" type={showSettingsPassword?"text":"password"} minLength={8} autoComplete="new-password" placeholder="At least 8 characters"/><button type="button" className="password-visibility" aria-label={showSettingsPassword?"Hide password":"Show password"} onClick={()=>setShowSettingsPassword(value=>!value)}>{showSettingsPassword?<EyeOff size={17}/>:<Eye size={17}/>}</button></div></label><div className="modal-actions full-field"><button type="submit" className="button button-primary">Save settings</button></div></form><div className="danger-zone"><div><b>Delete account permanently</b><p>This permanently deletes your profile, trading records, journal entries and uploaded files. This cannot be undone.</p></div><button className="button button-danger" onClick={()=>setShowDeleteAccount(true)}>Delete account</button></div></section>}
    {page==='Certificates'&&<section className="panel"><div className="panel-header"><div><h2>My certificates</h2><p>Private certificate files and supporting documents.</p></div><button className="button button-primary" onClick={()=>{setEditingCertificate(null);setShowCertificate(true);}}><Plus size={16}/> Add certificate</button></div>{certificates.length?<div className="certificate-list">{certificates.map(cert=><article key={cert.id}>{certificateThumbs[cert.id]?<button type="button" className="certificate-thumbnail" onClick={()=>cert.storage_path&&void openCertificate(cert.storage_path)} aria-label={'Open '+cert.title}><img src={certificateThumbs[cert.id]} alt={cert.title}/></button>:<div className="certificate-icon"><ClipboardList size={18}/></div>}<div className="certificate-copy"><b>{cert.title}</b><small>{cert.issuer||'Issuer not specified'}{cert.issued_at?' · '+new Date(cert.issued_at).toLocaleDateString():''}</small></div><button className="text-button" onClick={()=>cert.storage_path&&void openCertificate(cert.storage_path)}>Open file <Link2 size={14}/></button><button className="text-button" onClick={()=>{setEditingCertificate(cert);setShowCertificate(true);}}>Edit</button><button className="button button-danger button-compact" title="Delete certificate" onClick={()=>void deleteCertificate(cert)}>Delete</button></article>)}</div>:<EmptyState title="No certificates saved" body="Upload certificates and supporting documents to keep them with your trading records." action="Add certificate" onClick={()=>setShowCertificate(true)}/>}</section>}
    {page==='Payouts'&&<section className="panel"><div className="panel-header"><div><h2>Prop firm payouts</h2><p>Track requested and received payouts against your firm accounts.</p></div><button className="button button-primary" onClick={()=>{setEditingPayout(null);setShowPayout(true);}} disabled={!propFirms.length}><Plus size={16}/> Record payout</button></div>{propFirms.length?payouts.length?<div className="table-wrap"><table><thead><tr><th>Firm account</th><th>Requested</th><th>Paid date</th><th>Status</th><th className="align-right">Amount</th><th>Reference</th><th>Actions</th></tr></thead><tbody>{payouts.map(payout=><tr key={payout.id}><td>{propFirms.find(firm=>firm.id===payout.prop_firm_account_id)?.firm_name||'—'}</td><td>{new Date(payout.requested_at).toLocaleDateString()}</td><td>{payout.paid_at?new Date(payout.paid_at).toLocaleDateString():'—'}</td><td><select className="status-select" value={payout.status} onChange={event=>void updatePayoutStatus(payout.id,event.target.value as Payout['status'])}><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option><option value="paid">Paid</option></select></td><td className="align-right">{money(payout.amount,payout.currency)}</td><td>{payout.reference||'—'}</td><td><div className="row-actions"><button className="text-button" onClick={()=>{setEditingPayout(payout);setShowPayout(true);}}>Edit</button><button className="button button-danger button-compact" title="Delete payout" onClick={()=>void deletePayout(payout)}>Delete</button></div></td></tr>)}</tbody></table></div>:<EmptyState title="No payouts recorded" body="Record a payout request to keep its amount, status and reference." action="Record payout" onClick={()=>setShowPayout(true)}/>:<EmptyState title="Add a prop firm account first" body="Payout records are linked to a prop firm account." action="Open prop firms" onClick={()=>setPage('Prop firms')}/>}</section>}
    {page==='Goals'&&<section className="panel"><div className="panel-header"><div><h2>Trading goals</h2><p>Set measurable targets for the selected trading environment.</p></div><button className="button button-primary" onClick={()=>{setEditingGoal(null);setShowGoal(true);}}><Plus size={16}/> Add goal</button></div>{goals.length?<div className="goal-list">{goals.map(goal=><article key={goal.id}><div className="goal-icon"><Target size={18}/></div><div className="goal-copy"><b>{goal.title}</b><small>{goal.metric.replace('_',' ')} · Target {goal.target_value}{goal.metric.includes('percent')?'%':''}</small>{goal.ends_on&&<small>Due {new Date(goal.ends_on).toLocaleDateString()}</small>}</div><div className="row-actions"><button className="text-button" onClick={()=>void updateGoal(goal.id,{is_completed:!goal.is_completed})}>{goal.is_completed?'Reopen':'Complete'}</button><button className="text-button" onClick={()=>{setEditingGoal(goal);setShowGoal(true);}}>Edit</button><button className="button button-danger button-compact" title="Delete goal" onClick={()=>void deleteGoal(goal)}>Delete</button></div></article>)}</div>:<EmptyState title="No goals set" body="Create a measurable target for this trading environment." action="Add a goal" onClick={()=>setShowGoal(true)}/>}</section>}
    {page==='Financial records'&&<section className="panel"><div className="panel-header"><div><h2>Income & expense records</h2><p>Deposits, withdrawals, fees and other account cash movements.</p></div><button className="button button-primary" onClick={()=>{setEditingTransaction(null);setShowTransaction(true);}} disabled={!accounts.length}><Plus size={16}/> Add transaction</button></div>{accounts.length?transactions.filter(tx=>accounts.some(account=>account.id===tx.trading_account_id)).length?<div className="table-wrap"><table><thead><tr><th>Type</th><th>Account</th><th>Date</th><th>Description</th><th className="align-right">Amount</th><th>Actions</th></tr></thead><tbody>{transactions.filter(tx=>accounts.some(account=>account.id===tx.trading_account_id)).map(tx=><tr key={tx.id}><td>{tx.transaction_type.replace('_',' ')}</td><td>{accounts.find(account=>account.id===tx.trading_account_id)?.name||'—'}</td><td>{new Date(tx.occurred_at).toLocaleDateString()}</td><td>{tx.description||'—'}</td><td className="align-right">{money(tx.amount,tx.currency)}</td><td><div className="row-actions"><button className="text-button" onClick={()=>{setEditingTransaction(tx);setShowTransaction(true);}}>Edit</button><button className="button button-danger button-compact" title="Delete transaction" onClick={()=>void deleteTransaction(tx)}>Delete</button></div></td></tr>)}</tbody></table></div>:<EmptyState title="No transactions recorded" body="Record account deposits, withdrawals, commissions and fees." action="Add transaction" onClick={()=>setShowTransaction(true)}/>:<EmptyState title="Create a trading account first" body="Financial transactions are linked to an account in the selected environment." action="Add account" onClick={()=>setShowAccount(true)}/>}</section>}
    {page==='Prop firms'&&<section className="panel"><div className="panel-header"><div><h2>Prop firm accounts</h2><p>Firm rules and account records stay within this environment.</p></div><button className="button button-primary" onClick={()=>{setEditingPropFirm(null);setShowPropFirm(true);}}><Plus size={16}/> Add prop firm</button></div>{propFirms.length?<div className="table-wrap"><table><thead><tr><th>Firm / program</th><th>Account size</th><th>Evaluation model</th><th>Drawdown</th><th>Profit target</th><th>Daily loss</th><th>Max loss</th><th>Daily profit cap</th><th>Consistency</th><th>Min / max days</th><th>Actions</th></tr></thead><tbody>{propFirms.map(firm=><tr key={firm.id}><td><b>{firm.firm_name}</b><small>{firm.program_name||'Program not specified'}</small></td><td>{money(firm.account_size,firm.currency)}</td><td>{firm.phase||'—'}</td><td><b>{firm.drawdown_type==='trailing'?'Trailing':'Static'}</b><small>{firm.drawdown_basis==='equity'?'Equity based':'Balance based'}</small></td><td>{firm.profit_target===null?'—':firm.profit_target+'%'}</td><td>{firm.daily_loss_limit===null?'—':firm.daily_loss_limit+'%'}</td><td>{firm.max_loss_limit===null?'—':firm.max_loss_limit+'%'}</td><td>{firm.max_daily_profit_percent===null?'—':firm.max_daily_profit_percent+'%'}</td><td>{firm.consistency_rule_percent===null?'—':firm.consistency_rule_percent+'%'}</td><td>{firm.min_trading_days??'—'} / {firm.max_trading_days??'—'}</td><td><div className="row-actions"><button className="text-button" onClick={()=>{setEditingPropFirm(firm);setShowPropFirm(true);}}>Edit</button><button className="button button-danger button-compact" title="Delete prop firm" onClick={()=>void deletePropFirm(firm)}>Delete</button></div></td></tr>)}</tbody></table></div>:<EmptyState title="No prop firm accounts yet" body="Add a firm account to record its size, phase and trading limits." action="Add prop firm account" onClick={()=>setShowPropFirm(true)}/>}</section>}
    {['Calendar','Open trades','Closed trades','Strategy performance','Session analysis','Mistake analysis','Backtesting','Forward testing','Analytics','Daily performance','Weekly performance','Monthly performance','Yearly performance','Equity curve','Drawdown analysis','Account comparison','Financial reports','Monthly statements','Payout analytics','Progress','Equity curve','Drawdown analysis','Pip calculator','Risk exposure'].includes(page)&&<AdvancedModules page={page} environment={environment} trades={trades} accounts={accounts} workspaces={workspaces} transactions={transactions.filter(tx=>accounts.some(account=>account.id===tx.trading_account_id))} payouts={payouts} firms={propFirms} goals={goals} currency={accounts.find(a=>a.id===scopeId)?.currency||workspaces.find(w=>w.id===scopeId)?.currency||profile.base_currency||'USD'} scopeId={scopeId} timezone={profile.timezone} strategies={strategies}/>}
    {!['Overview','Calendar','Daily analysis','Trade journal','Trading accounts','Performance','Prop firms','Payouts','Certificates','Goals','Financial records','Risk calculator','Settings','Help & support','Admin','Strategies','Prop firm rules','Challenges','Open trades','Closed trades','Strategy performance','Session analysis','Mistake analysis','Backtesting','Forward testing','Analytics','Account comparison','Financial reports','Monthly statements','Payout analytics','Progress','Equity curve','Drawdown analysis','Pip calculator','Risk exposure'].includes(page)&&<section className="panel coming-panel"><div className="coming-icon"><ShieldCheck size={23}/></div><h2>{page}</h2><p>This module is part of the platform build plan. Records will remain scoped to the selected trading environment.</p></section>}
   </section>
  </main>
  {showTrade&&<Modal title={editingTrade?'Edit trade':'Record a trade'} onClose={()=>{setShowTrade(false);setEditingTrade(null);}}><form className="form-grid trade-entry-form" onSubmit={saveTrade}>
   <div className="trade-form-section full-field"><b>MANUAL TRADE INPUTS</b><small>Enter the execution details exactly as recorded by your broker.</small></div>
   {(environment==='personal'||environment==='prop_firm')?<label>Trading account<select name="trading_account_id" required defaultValue={editingTrade?.trading_account_id||scopeId}><option value="" disabled>Select account</option>{accounts.map(account=><option key={account.id} value={account.id}>{account.name}</option>)}</select></label>:<label>Testing workspace<select name="testing_workspace_id" required defaultValue={editingTrade?.testing_workspace_id||scopeId}><option value="" disabled>Select workspace</option>{workspaces.map(workspace=><option key={workspace.id} value={workspace.id}>{workspace.name}</option>)}</select></label>}
   <label>Entry date & time<input name="opened_at" type="datetime-local" required defaultValue={editingTrade?new Date(editingTrade.opened_at).toISOString().slice(0,16):new Date().toISOString().slice(0,16)}/></label>
   <label>Exit date & time<input name="closed_at" type="datetime-local" defaultValue={editingTrade?.closed_at?new Date(editingTrade.closed_at).toISOString().slice(0,16):new Date().toISOString().slice(0,16)}/></label>
   <label>Session<select name="session_name" defaultValue={editingTrade?.session_name||'London'}><option>Asian</option><option>London</option><option>New York</option><option>Overlap</option></select></label>
   <label>Pair / instrument<select name="symbol" defaultValue={editingTrade?.symbol||'EURUSD'}>{['EURUSD','GBPUSD','USDJPY','USDCHF','USDCAD','AUDUSD','NZDUSD','EURJPY','GBPJPY','EURGBP','XAUUSD','BTCUSD','US30','NAS100'].map(pair=><option key={pair} value={pair}>{pair}</option>)}</select></label>
   <label>Direction<select name="direction" defaultValue={editingTrade?.direction||'long'}><option value="long">Long</option><option value="short">Short</option></select></label>
   <label>Setup<select name="setup_name" defaultValue={editingTrade?.setup_name||'HTF OB Retest'}>{['HTF OB Retest','Liquidity Sweep','London Breakout','FVG Fill','Mean Reversion','Break of Structure','Market Structure Shift','Trend Continuation','Support / Resistance','Other'].map(setup=><option key={setup}>{setup}</option>)}</select></label>
   <label>Lot size<input name="volume_lots" type="number" step="0.01" min="0.01" required defaultValue={editingTrade?.volume_lots??''}/></label>
   <label>Entry price<input name="entry_price" type="number" step="any" min="0.00000001" required defaultValue={editingTrade?.entry_price??''}/></label>
   <label>Stop loss (SL)<input name="stop_loss" type="number" step="any" min="0" defaultValue={editingTrade?.stop_loss??''}/></label>
   <label>Take profit (TP)<input name="take_profit" type="number" step="any" min="0" defaultValue={editingTrade?.take_profit??''}/></label>
   <label>Exit price <small>(blank if still open)</small><input name="exit_price" type="number" step="any" min="0.00000001" defaultValue={editingTrade?.exit_price??''}/></label>
   <label>Gross P&amp;L ($) <small>(broker-reported)</small><input name="gross_pnl" type="number" step="any" defaultValue={editingTrade?.gross_pnl??''}/></label>
   <label>Commission / fees ($)<input name="commission" type="number" step="any" defaultValue={editingTrade?.commission??0}/></label>
   <label>Swap ($)<input name="swap" type="number" step="any" defaultValue={editingTrade?.swap??0}/></label>
   <label>Risk amount ($)<input name="risk_amount" type="number" min="0" step="any" defaultValue={editingTrade?.risk_amount??''}/></label>
   <label>Risk (%)<input name="risk_percent" type="number" min="0" max="100" step="0.01" defaultValue={editingTrade?.risk_percent??''}/></label>
   <label>Linked strategy<select name="strategy_id" defaultValue={editingTrade?.strategy_id||''}><option value="">No linked strategy</option>{strategies.map(strategy=><option key={strategy.id} value={strategy.id}>{strategy.name}</option>)}</select></label>
   <div className="trade-form-section full-field"><b>AUTOMATED CALCULATIONS</b><small>Calculated on save from your inputs. Original manual entries are kept unchanged.</small></div>
   <p className="form-hint full-field">Duration, pip movement, planned R:R, realized R, net P&amp;L, outcome and account balance are calculated when saved. Pip calculations use 0.0001 for standard FX pairs, 0.01 for JPY pairs and 0.1 for XAUUSD. Other instruments may need a broker-specific pip convention.</p>
   <div className="trade-form-section full-field"><b>PSYCHOLOGY &amp; POST-TRADE REVIEW</b></div>
   <label>Plan followed?<select name="plan_followed" defaultValue={editingTrade?.plan_followed===false?'no':'yes'}><option value="yes">Yes</option><option value="no">No</option></select></label>
   <label>Emotion tag<select name="emotion_tag" defaultValue={editingTrade?.emotion_tag||'Calm'}>{['Calm','Focused','Confident','Patient','Disciplined','Anxious','Fearful','Greedy','Frustrated','Impatient','Impulsive','Overconfident','FOMO','Hesitant','Tired','Distracted'].map(mood=><option key={mood}>{mood}</option>)}</select></label>
   <label className="full-field">Trade screenshots<input name="trade_images" type="file" accept="image/jpeg,image/png,image/webp" multiple/><small>Upload multiple JPG, PNG or WebP chart images, up to 10 MB each. Images are stored privately and linked to this trade.</small></label><label className="full-field">Before chart URL<input name="before_chart_url" type="url" placeholder="https://tradingview.com/…" defaultValue={editingTrade?.before_chart_url||''}/></label>
   <label className="full-field">After chart URL<input name="after_chart_url" type="url" placeholder="https://tradingview.com/…" defaultValue={editingTrade?.after_chart_url||''}/></label>
   <label className="full-field">Review notes<textarea name="review_notes" rows={3} placeholder="What happened? Did you follow the setup? What will you improve?" defaultValue={editingTrade?.review_notes||''}/></label>
   <label className="full-field">Execution mistakes <small>(select all that apply)</small><select name="mistake_tags" multiple size={4} defaultValue={editingTrade?.mistakes?.filter(m=>['Early entry','Late entry','FOMO','Revenge trading','Overtrading','Moved stop loss','Risk exceeded','No trading plan','Exited too early','Held loss too long','Traded while tired','Ignored news risk'].includes(m))||[]}><option>Early entry</option><option>Late entry</option><option>FOMO</option><option>Revenge trading</option><option>Overtrading</option><option>Moved stop loss</option><option>Risk exceeded</option><option>No trading plan</option><option>Exited too early</option><option>Held loss too long</option><option>Traded while tired</option><option>Ignored news risk</option></select></label>
   <label className="full-field">Other mistake tags <small>(comma-separated)</small><input name="mistakes_custom" defaultValue={editingTrade?.mistakes?.filter(m=>!['Early entry','Late entry','FOMO','Revenge trading','Overtrading','Moved stop loss','Risk exceeded','No trading plan','Exited too early','Held loss too long','Traded while tired','Ignored news risk'].includes(m)).join(', ')||''}/></label>
   <label className="full-field">Lessons learned<textarea name="lessons_learned" rows={2} defaultValue={editingTrade?.lessons_learned||''}/></label>
   <label className="full-field">Additional notes<textarea name="notes" rows={2} defaultValue={editingTrade?.notes||''}/></label>
   <div className="modal-actions full-field"><button type="button" className="button button-secondary" onClick={()=>{setShowTrade(false);setEditingTrade(null);}}>Cancel</button><button className="button button-primary" type="submit">Save trade</button></div>
  </form></Modal>}
  {showRule&&<Modal title={editingPropRule?'Edit prop firm rule':'Add prop firm rule'} onClose={()=>{setShowRule(false);setEditingPropRule(null);}}><form className="form-grid" onSubmit={savePropRule}><label className="full-field">Prop firm account<select name="prop_firm_account_id" required defaultValue={editingPropRule?.prop_firm_account_id||''}><option value="" disabled>Select firm account</option>{propFirms.map(firm=><option key={firm.id} value={firm.id}>{firm.firm_name}</option>)}</select></label><label>Rule name<input name="rule_name" required maxLength={120} placeholder="Maximum daily loss" defaultValue={editingPropRule?.rule_name||''}/></label><label>Rule type<select name="rule_type" defaultValue={editingPropRule?.rule_type||'daily_loss'}><option value="daily_loss">Daily loss</option><option value="max_loss">Maximum loss</option><option value="profit_target">Profit target</option><option value="minimum_days">Minimum trading days</option><option value="consistency">Consistency</option><option value="trading_days">Trading days</option><option value="news_trading">News trading</option><option value="weekend_holding">Weekend holding</option><option value="other">Other</option></select></label><label>Threshold value<input name="threshold_value" type="number" min="0" step="any" defaultValue={editingPropRule?.threshold_value??''}/></label><label>Unit<input name="threshold_unit" placeholder="%, days, USD…" defaultValue={editingPropRule?.threshold_unit||''}/></label><label className="full-field">Description<textarea name="description" rows={2} defaultValue={editingPropRule?.description||''}/></label><label className="full-field"><input type="checkbox" name="is_active" defaultChecked={editingPropRule?.is_active??true}/> Rule is active</label><div className="modal-actions full-field"><button type="button" className="button button-secondary" onClick={()=>{setShowRule(false);setEditingPropRule(null);}}>Cancel</button><button type="submit" className="button button-primary">Save rule</button></div></form></Modal>}
  {showChallenge&&<Modal title={editingChallenge?'Edit challenge':'Add challenge'} onClose={()=>{setShowChallenge(false);setEditingChallenge(null);}}><form className="form-grid" onSubmit={saveChallenge}><label className="full-field">Prop firm account<select name="prop_firm_account_id" required defaultValue={editingChallenge?.prop_firm_account_id||''}><option value="" disabled>Select firm account</option>{propFirms.map(firm=><option key={firm.id} value={firm.id}>{firm.firm_name}</option>)}</select></label><label>Evaluation stage<select name="phase_name" required defaultValue={editingChallenge?.phase_name||'Step 1'}><option value="Step 1">Step 1</option><option value="Step 2">Step 2</option><option value="Step 3">Step 3</option><option value="Instant funding">Instant funding</option><option value="Funded account">Funded account</option></select></label><label>Status<select name="status" defaultValue={editingChallenge?.status||'not_started'}><option value="not_started">Not started</option><option value="in_progress">In progress</option><option value="passed">Passed</option><option value="failed">Failed</option><option value="funded">Funded</option></select></label><label>Starting balance<input name="starting_balance" type="number" min="0" step="any" required defaultValue={editingChallenge?.starting_balance??''}/></label><label>Current balance<input name="current_balance" type="number" min="0" step="any" defaultValue={editingChallenge?.current_balance??''}/></label><label>Profit target (%)<input name="profit_target" type="number" min="0" step="any" defaultValue={editingChallenge?.profit_target??''}/></label><label>Daily drawdown limit (%)<input name="daily_drawdown_limit" type="number" min="0" step="any" defaultValue={editingChallenge?.daily_drawdown_limit??''}/></label><label>Overall drawdown limit (%)<input name="overall_drawdown_limit" type="number" min="0" step="any" defaultValue={editingChallenge?.overall_drawdown_limit??''}/></label><label>Start date<input name="started_at" type="date" defaultValue={editingChallenge?.started_at||''}/></label><label>Completion date<input name="completed_at" type="date" defaultValue={editingChallenge?.completed_at||''}/></label><label className="full-field">Notes<textarea name="notes" rows={2} defaultValue={editingChallenge?.notes||''}/></label><div className="modal-actions full-field"><button type="button" className="button button-secondary" onClick={()=>{setShowChallenge(false);setEditingChallenge(null);}}>Cancel</button><button type="submit" className="button button-primary">Save challenge</button></div></form></Modal>}
  {showStrategy&&<Modal title={editingStrategy?'Edit trading strategy':'Create trading strategy'} onClose={()=>{setShowStrategy(false);setEditingStrategy(null);}}><form className="form-grid" onSubmit={saveStrategy}><label className="full-field">Strategy name<input name="name" required maxLength={120} defaultValue={editingStrategy?.name||''} placeholder="London session breakout"/></label><label className="full-field">Description<textarea name="description" rows={2} defaultValue={editingStrategy?.description||''}/></label><label className="full-field">Entry rules<textarea name="entry_rules" rows={3} defaultValue={editingStrategy?.entry_rules||''}/></label><label className="full-field">Exit rules<textarea name="exit_rules" rows={3} defaultValue={editingStrategy?.exit_rules||''}/></label><label className="full-field">Risk rules<textarea name="risk_rules" rows={3} defaultValue={editingStrategy?.risk_rules||''}/></label><div className="modal-actions full-field"><button type="button" className="button button-secondary" onClick={()=>{setShowStrategy(false);setEditingStrategy(null);}}>Cancel</button><button type="submit" className="button button-primary">Save strategy</button></div></form></Modal>}
  {showSupport&&<Modal title="Create support request" onClose={()=>setShowSupport(false)}><form className="form-grid" onSubmit={saveSupportRequest}><label className="full-field">Subject<input name="subject" maxLength={180} required placeholder="Describe the issue briefly"/></label><label>Priority<select name="priority"><option value="low">Low</option><option value="normal">Normal</option><option value="high">High</option><option value="urgent">Urgent</option></select></label><label className="full-field">Message<textarea name="message" rows={5} maxLength={10000} required placeholder="Include the steps you took and what happened…"/></label><div className="modal-actions full-field"><button type="button" className="button button-secondary" onClick={()=>setShowSupport(false)}>Cancel</button><button type="submit" className="button button-primary">Submit request</button></div></form></Modal>}
  {showDeleteAccount&&<Modal title="Confirm permanent account deletion" onClose={()=>setShowDeleteAccount(false)}><form className="form-grid" onSubmit={deleteOwnAccount}><p className="danger-copy full-field">This action is irreversible. Your ALLTRADESVIEW account and associated records will be permanently deleted.</p><label className="full-field">Current password<input name="password" type="password" autoComplete="current-password" required/></label><label className="full-field">Type DELETE to confirm<input name="confirmation" placeholder="DELETE" required/></label><div className="modal-actions full-field"><button type="button" className="button button-secondary" onClick={()=>setShowDeleteAccount(false)}>Cancel</button><button type="submit" className="button button-danger">Permanently delete</button></div></form></Modal>}
  {showCertificate&&<Modal title={editingCertificate?"Edit certificate":"Add certificate"} onClose={()=>{setShowCertificate(false);setEditingCertificate(null);}}><form className="form-grid" onSubmit={saveCertificate}><label className="full-field">Certificate title<input name="title" placeholder="Evaluation completion certificate" required defaultValue={editingCertificate?.title||""}/></label><label>Issuer<input name="issuer" placeholder="Firm or issuer" defaultValue={editingCertificate?.issuer||""}/></label><label>Issue date<input name="issued_at" type="date" defaultValue={editingCertificate?.issued_at||""}/></label><label className="full-field">Replace file {editingCertificate&&<small>(optional)</small>}<input name="file" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" required={!editingCertificate}/></label><label className="full-field">Notes<textarea name="notes" rows={2} defaultValue={editingCertificate?.notes||""}/></label><p className="form-hint full-field">Private upload. JPG, PNG, WebP or PDF, maximum 10 MB.</p><div className="modal-actions full-field"><button type="button" className="button button-secondary" onClick={()=>{setShowCertificate(false);setEditingCertificate(null);}}>Cancel</button><button type="submit" className="button button-primary">Save certificate</button></div></form></Modal>}
  {showPayout&&<Modal title={editingPayout?"Edit payout":"Record prop firm payout"} onClose={()=>{setShowPayout(false);setEditingPayout(null);}}><form className="form-grid" onSubmit={savePayout}><label className="full-field">Prop firm account<select name="prop_firm_account_id" required defaultValue={editingPayout?.prop_firm_account_id||""}><option value="" disabled>Select account</option>{propFirms.map(firm=><option key={firm.id} value={firm.id}>{firm.firm_name} · {money(firm.account_size,firm.currency)}</option>)}</select></label><label>Amount<input name="amount" type="number" min="0.01" step="any" required defaultValue={editingPayout?.amount??""}/></label><label>Currency<select name="currency" defaultValue={editingPayout?.currency||profile.base_currency||"USD"}>{['USD','EUR','GBP','KES','JPY','CHF','CAD','AUD','NZD'].map(currency=><option key={currency}>{currency}</option>)}</select></label><label>Requested date<input name="requested_at" type="datetime-local" defaultValue={editingPayout?new Date(editingPayout.requested_at).toISOString().slice(0,16):new Date().toISOString().slice(0,16)} required/></label><label>Reference<input name="reference" placeholder="Optional reference" defaultValue={editingPayout?.reference||""}/></label><div className="modal-actions full-field"><button type="button" className="button button-secondary" onClick={()=>{setShowPayout(false);setEditingPayout(null);}}>Cancel</button><button type="submit" className="button button-primary">Save payout</button></div></form></Modal>}
  {showGoal&&<Modal title={editingGoal?'Edit trading goal':'Create trading goal'} onClose={()=>{setShowGoal(false);setEditingGoal(null);}}><form className="form-grid" onSubmit={saveGoal}><label className="full-field">Goal title<input name="title" placeholder="Follow my risk plan for 20 sessions" required defaultValue={editingGoal?.title||''}/></label><label>Metric<select name="metric" defaultValue={editingGoal?.metric||'closed_trades'}><option value="closed_trades">Closed trades</option><option value="win_rate_percent">Win rate (%)</option><option value="net_pnl">Net P&L</option><option value="max_drawdown_percent">Maximum drawdown (%)</option><option value="journal_entries">Journal entries</option></select></label><label>Target value<input name="target_value" type="number" step="any" required defaultValue={editingGoal?.target_value??''}/></label><label>Start date<input name="starts_on" type="date" defaultValue={editingGoal?.starts_on||''}/></label><label>Target date<input name="ends_on" type="date" defaultValue={editingGoal?.ends_on||''}/></label><div className="modal-actions full-field"><button type="button" className="button button-secondary" onClick={()=>{setShowGoal(false);setEditingGoal(null);}}>Cancel</button><button type="submit" className="button button-primary">Save goal</button></div></form></Modal>}
  {showTransaction&&<Modal title={editingTransaction?'Edit financial transaction':'Record financial transaction'} onClose={()=>{setShowTransaction(false);setEditingTransaction(null);}}><form className="form-grid" onSubmit={saveTransaction}><label className="full-field">Trading account<select name="trading_account_id" required defaultValue={editingTransaction?.trading_account_id||''}><option value="" disabled>Select account</option>{accounts.map(account=><option key={account.id} value={account.id}>{account.name}</option>)}</select></label><label>Transaction type<select name="transaction_type" defaultValue={editingTransaction?.transaction_type||'deposit'}><option value="deposit">Deposit</option><option value="withdrawal">Withdrawal</option><option value="fee">Fee</option><option value="commission">Commission</option><option value="other_income">Other income</option><option value="other_expense">Other expense</option></select></label><label>Amount<input name="amount" type="number" min="0" step="any" required defaultValue={editingTransaction?.amount??''}/></label><label>Currency<select name="currency" defaultValue={editingTransaction?.currency||accounts.find(account=>account.id===editingTransaction?.trading_account_id)?.currency||profile.base_currency||'USD'}>{['USD','EUR','GBP','KES','JPY','CHF','CAD','AUD','NZD'].map(currency=><option key={currency}>{currency}</option>)}</select></label><label>Date<input name="occurred_at" type="datetime-local" defaultValue={editingTransaction?new Date(editingTransaction.occurred_at).toISOString().slice(0,16):new Date().toISOString().slice(0,16)} required/></label><label className="full-field">Description<input name="description" placeholder="Optional reference or note" defaultValue={editingTransaction?.description||''}/></label><div className="modal-actions full-field"><button type="button" className="button button-secondary" onClick={()=>{setShowTransaction(false);setEditingTransaction(null);}}>Cancel</button><button type="submit" className="button button-primary">Save transaction</button></div></form></Modal>}
  {showPropFirm&&<Modal title={editingPropFirm?'Edit prop firm account':'Register prop firm account'} onClose={()=>{setShowPropFirm(false);setEditingPropFirm(null);}}><form className="form-grid prop-firm-form" onSubmit={savePropFirm}><div className="trade-form-section full-field"><b>ACCOUNT DETAILS</b><small>Identify the firm, programme and funded account size.</small></div><label>Firm name<input name="firm_name" placeholder="e.g. FTMO" required defaultValue={editingPropFirm?.firm_name||''}/></label><label>Program / account label<input name="program_name" placeholder="e.g. 100K Swing" defaultValue={editingPropFirm?.program_name||''}/></label><label>Account size<input name="account_size" type="number" min="1" step="any" required defaultValue={editingPropFirm?.account_size??''}/></label><label>Account currency<select name="currency" defaultValue={editingPropFirm?.currency||profile.base_currency||'USD'}>{['USD','EUR','GBP','KES','JPY','CHF','CAD','AUD','NZD'].map(currency=><option key={currency}>{currency}</option>)}</select></label><label>Programme stage<select name="phase" defaultValue={editingPropFirm?.phase||'2-step'}><option value="1-step">1-step evaluation</option><option value="2-step">2-step evaluation</option><option value="3-step">3-step evaluation</option><option value="instant">Instant funding</option><option value="funded">Already funded</option></select></label><div className="trade-form-section full-field"><b>DRAWDOWN & RISK LIMITS</b><small>Enter the exact limits stated in your firm's rules. Leave unsupported rules blank.</small></div><label>Drawdown model<select name="drawdown_type" defaultValue={editingPropFirm?.drawdown_type||'static'}><option value="static">Static drawdown</option><option value="trailing">Trailing drawdown</option></select></label><label>Drawdown calculated on<select name="drawdown_basis" defaultValue={editingPropFirm?.drawdown_basis||'balance'}><option value="balance">Balance</option><option value="equity">Equity</option></select></label><label>Daily loss limit (%)<input name="daily_loss_limit" type="number" min="0" max="100" step="any" placeholder="e.g. 5" defaultValue={editingPropFirm?.daily_loss_limit??''}/></label><label>Maximum overall loss (%)<input name="max_loss_limit" type="number" min="0" max="100" step="any" placeholder="e.g. 10" defaultValue={editingPropFirm?.max_loss_limit??''}/></label><label>Profit target (%)<input name="profit_target" type="number" min="0" step="any" defaultValue={editingPropFirm?.profit_target??''}/></label><label>Maximum daily profit (%)<input name="max_daily_profit_percent" type="number" min="0" step="any" placeholder="Optional daily profit cap" defaultValue={editingPropFirm?.max_daily_profit_percent??''}/></label><div className="trade-form-section full-field"><b>CONSISTENCY & TRADING DAYS</b><small>Capture consistency score requirements and minimum / maximum trading days.</small></div><label>Consistency rule (%)<input name="consistency_rule_percent" type="number" min="0" max="100" step="any" placeholder="e.g. 30" defaultValue={editingPropFirm?.consistency_rule_percent??''}/></label><label>Minimum trading days<input name="min_trading_days" type="number" min="0" step="1" placeholder="e.g. 5" defaultValue={editingPropFirm?.min_trading_days??''}/></label><label>Maximum trading days<input name="max_trading_days" type="number" min="0" step="1" placeholder="Optional" defaultValue={editingPropFirm?.max_trading_days??''}/></label><div className="modal-actions full-field"><button type="button" className="button button-secondary" onClick={()=>{setShowPropFirm(false);setEditingPropFirm(null);}}>Cancel</button><button type="submit" className="button button-primary">Save prop firm account</button></div></form></Modal>}
  {showJournal&&<Modal title={editingJournal?'Edit journal entry':'New trading journal entry'} onClose={()=>{setShowJournal(false);setEditingJournal(null);}}><form className="form-grid" onSubmit={saveJournal}><label className="full-field">Entry title<input name="title" placeholder="What did I learn today?" required maxLength={180} defaultValue={editingJournal?.title||''}/></label><label className="full-field">Reflection<textarea name="content" rows={5} placeholder="Record your analysis, mindset, mistakes and lessons…" required defaultValue={editingJournal?.content||''}/></label><label>Mood / emotional state<select name="mood" defaultValue={editingJournal?.mood||''}><option value="">Choose your state</option>{['Calm','Focused','Confident','Patient','Disciplined','Anxious','Fearful','Greedy','Frustrated','Impatient','Impulsive','Overconfident','Tired','Distracted'].map(mood=><option key={mood} value={mood}>{mood}</option>)}</select></label><label>Confidence (1-10)<input name="confidence_score" type="number" min="1" max="10" defaultValue={editingJournal?.confidence_score??''}/></label><label>Discipline (1-10)<input name="discipline_score" type="number" min="1" max="10" defaultValue={editingJournal?.discipline_score??''}/></label><div className="modal-actions full-field"><button type="button" className="button button-secondary" onClick={()=>{setShowJournal(false);setEditingJournal(null);}}>Cancel</button><button type="submit" className="button button-primary">Save entry</button></div></form></Modal>}
  {showWorkspace&&<Modal title={editingWorkspace?"Edit testing workspace":"Create testing workspace"} onClose={()=>{setShowWorkspace(false);setEditingWorkspace(null);}}><form className="form-grid" onSubmit={saveWorkspace}><label className="full-field">Workspace name<input name="name" placeholder="EURUSD breakout study" required maxLength={100} defaultValue={editingWorkspace?.name||""}/></label><label>Instrument<input name="instrument" placeholder="EURUSD" defaultValue={editingWorkspace?.instrument||""}/></label><label>Strategy<input name="strategy_name" placeholder="Breakout retest" defaultValue={editingWorkspace?.strategy_name||""}/></label><label>Starting balance<input name="starting_balance" type="number" min="0" step="any" defaultValue={editingWorkspace?.starting_balance??0}/></label><label>Currency<select name="currency" defaultValue={editingWorkspace?.currency||profile.base_currency||"USD"}>{['USD','EUR','GBP','KES','JPY','CHF','CAD','AUD','NZD'].map(currency=><option key={currency}>{currency}</option>)}</select></label><div className="modal-actions full-field"><button type="button" className="button button-secondary" onClick={()=>{setShowWorkspace(false);setEditingWorkspace(null);}}>Cancel</button><button type="submit" className="button button-primary">Save workspace</button></div></form></Modal>}
  {showAccount&&<Modal title={editingAccount?'Edit trading account':'Add trading account'} onClose={()=>{setShowAccount(false);setEditingAccount(null);}}><form className="form-grid" onSubmit={saveAccount}>
   <label className="full-field">Account name<input name="name" placeholder="Main live account" required maxLength={100} defaultValue={editingAccount?.name||''}/></label><label>Broker<input name="broker" placeholder="Broker name" defaultValue={editingAccount?.broker||''}/></label>
   <label>Account currency<select name="currency" defaultValue={editingAccount?.currency||profile.base_currency||'USD'}>{['USD','EUR','GBP','KES','JPY','CHF','CAD','AUD','NZD'].map(currency=><option key={currency}>{currency}</option>)}</select></label>
   <label className="full-field">Starting balance<input name="initial_balance" type="number" min="0" step="any" defaultValue={editingAccount?.initial_balance??0} required/></label>
   <div className="modal-actions full-field"><button type="button" className="button button-secondary" onClick={()=>{setShowAccount(false);setEditingAccount(null);}}>Cancel</button><button type="submit" className="button button-primary">Save account</button></div>
  </form></Modal>}
 </div>;
}


function LandingPage({onSignIn,onSignUp}:{onSignIn:()=>void;onSignUp:()=>void}){
 return <div className="public-site">
  <header className="public-header"><div className="brand"><div className="brand-mark"><img src={`${import.meta.env.BASE_URL}logo.svg`} alt=""/></div><div><strong>ALLTRADESVIEW</strong><small>TRADING WORKSPACE</small></div></div><nav><a href="#product">Product</a><a href="#environments">Environments</a><a href={`${import.meta.env.BASE_URL}features`}>Features</a><a href={`${import.meta.env.BASE_URL}about`}>About</a><a href={`${import.meta.env.BASE_URL}faq`}>FAQ</a></nav><div className="public-actions"><button className="button button-secondary" onClick={onSignIn}>Sign in</button><button className="button button-primary" onClick={onSignUp}>Create account</button></div></header>
  <main><section className="public-hero public-hero-reimagined"><div className="hero-orbit hero-orbit-one"/><div className="hero-orbit hero-orbit-two"/><div className="hero-content"><div className="hero-trust-pill"><span/> BUILT FOR STRUCTURED TRADING</div><div className="eyebrow">TRADING JOURNAL · PERFORMANCE RECORDS</div><h1>Make every trade<br/><span>part of the bigger picture.</span></h1><p>Record trades, account context and decision notes. Review outcomes from your own trading records across separate trading environments.</p><div className="public-actions hero-actions"><button className="button button-primary" onClick={onSignUp}>Create an account <Link2 size={16}/></button><button className="button button-secondary" onClick={onSignIn}>Sign in</button></div><div className="hero-proof-row"><span><ShieldCheck size={15}/> Private trading records</span><i/><span><ChartNoAxesCombined size={15}/> Analytics from your data</span><i/><span><Activity size={15}/> Four separate environments</span></div><div className="public-disclaimer">ALLTRADESVIEW is a recordkeeping and analysis tool. It does not provide investment advice or execute trades.</div></div><div className="hero-visual" aria-hidden="true"><div className="hero-visual-glow"/><div className="hero-visual-grid"/><div className="hero-visual-line"><svg viewBox="0 0 600 190" preserveAspectRatio="none"><path d="M0 150 C45 145 55 95 100 112 S155 145 190 92 S255 105 290 65 S345 110 390 55 S450 85 490 32 S555 48 600 12" fill="none" stroke="#C4AEF4" strokeWidth="2.5"/><path d="M0 150 C45 145 55 95 100 112 S155 145 190 92 S255 105 290 65 S345 110 390 55 S450 85 490 32 S555 48 600 12 L600 190 L0 190Z" fill="url(#heroFill)" opacity=".22"/><defs><linearGradient id="heroFill" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#C4AEF4"/><stop offset="1" stopColor="#341C67" stopOpacity="0"/></linearGradient></defs></svg></div><div className="hero-visual-caption"><span>STRUCTURE</span><b>CLARITY</b><span>CONSISTENCY</span></div></div></section>
  <section className="public-section" id="product"><div className="eyebrow">CORE WORKSPACE</div><h2>Trading records in one structured place.</h2><div className="public-feature-grid"><article><BookOpen/><h3>Trade journal</h3><p>Store instrument, direction, entry and exit, volume, outcome, strategy and notes for each position.</p></article><article><ChartNoAxesCombined/><h3>Performance review</h3><p>Calculate win rate, net results and other metrics from closed trades you have recorded.</p></article><article><ClipboardList/><h3>Trading reflections</h3><p>Capture decisions, mindset, confidence, discipline and lessons learned alongside your records.</p></article></div></section>
  <section className="public-section environment-section" id="environments"><div className="eyebrow">SEPARATE DATA ENVIRONMENTS</div><h2>Keep each trading activity distinct.</h2><div className="environment-cards">{environments.map(env=><div key={env.id}><span>{env.id==='personal'?'01':env.id==='prop_firm'?'02':env.id==='backtesting'?'03':'04'}</span><b>{env.label}</b><p>{env.id==='personal'?'Your own live trading accounts and journals.':env.id==='prop_firm'?'Firm-linked account records, challenges and performance.':env.id==='backtesting'?'Historical strategy tests and their independent results.':'Live practice and forward-test records kept separate.'}</p></div>)}</div></section>
  <section className="public-section security-section" id="security"><div><div className="eyebrow">DATA & SECURITY</div><h2>Your records belong to your account.</h2><p>Authenticated access, row-level database policies and private evidence storage are part of the platform foundation. Performance values are based on saved records, not example data.</p></div><div className="security-checks"><span><ShieldCheck/> User-scoped database access</span><span><ShieldCheck/> Private file storage</span><span><ShieldCheck/> Environment-specific records</span></div></section></main>
  <footer className="public-footer"><div className="brand"><div className="brand-mark"><img src={`${import.meta.env.BASE_URL}logo.svg`} alt=""/></div><div><strong>ALLTRADESVIEW</strong><small>TRADING WORKSPACE</small></div></div><span>Trading involves risk. Past performance does not predict future results.</span><div className="footer-links"><a href={`${import.meta.env.BASE_URL}services`}>Services</a><a href={`${import.meta.env.BASE_URL}case-studies`}>Case studies</a><a href={`${import.meta.env.BASE_URL}contact`}>Contact</a><a href={`${import.meta.env.BASE_URL}help`}>Support</a><a href={`${import.meta.env.BASE_URL}terms`}>Terms</a><a href={`${import.meta.env.BASE_URL}privacy`}>Privacy</a><a href={`${import.meta.env.BASE_URL}risk-disclosure`}>Risk disclosure</a><button onClick={onSignIn}>Sign in</button></div></footer>
 </div>;
}


function OverviewVisuals({trades}:{trades:Trade[]}){
 const closed=trades.filter(t=>t.status==='closed'&&t.net_pnl!==null);
 const wins=closed.filter(t=>(t.net_pnl??0)>0).length;
 const losses=closed.filter(t=>(t.net_pnl??0)<0).length;
 const breakeven=closed.length-wins-losses;
 const sessions=[...new Set(closed.map(t=>t.session_name||'Unassigned'))].map(name=>({name,count:closed.filter(t=>(t.session_name||'Unassigned')===name).length})).sort((x,y)=>y.count-x.count).slice(0,5);
 const maxSession=Math.max(1,...sessions.map(s=>s.count));
 const ordered=[...closed].sort((x,y)=>new Date(x.closed_at||x.opened_at).getTime()-new Date(y.closed_at||y.opened_at).getTime()).slice(-12);
 const values=ordered.map(t=>t.net_pnl??0);
 const low=Math.min(0,...values),span=Math.max(0,...values)-low||1;
 const points=values.map((v,i)=>`${values.length===1?50:i/(values.length-1)*100},${94-(v-low)/span*78}`).join(' ');
 return <section className="overview-visuals">
  <div className="overview-visual-card overview-trend-card"><div className="overview-visual-heading"><div><span className="eyebrow">EXECUTION SNAPSHOT</span><h2>Trading activity</h2><p>Recent closed-trade outcomes from this workspace</p></div><span className="overview-live-label"><i/> LIVE RECORDS</span></div>{closed.length?<><div className="overview-trend-chart"><svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="Recent trade outcome trend"><line x1="0" y1="94" x2="100" y2="94" stroke="currentColor" opacity=".16"/><line x1="0" y1="50" x2="100" y2="50" stroke="currentColor" opacity=".10"/><polyline points={points} fill="none" stroke="#8b6bd1" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round"/>{values.map((v,i)=><circle key={i} cx={values.length===1?50:i/(values.length-1)*100} cy={94-(v-low)/span*78} r="1.7" fill="#8b6bd1"/>)}</svg></div><div className="overview-chart-foot"><span>{Math.min(12,closed.length)} latest closed trades</span><span>{closed.length} total closed</span></div></>:<div className="overview-visual-empty">Your trade activity visual will appear when closed trades are recorded.</div>}</div>
  <div className="overview-visual-card"><div className="overview-visual-heading"><div><span className="eyebrow">TRADE OUTCOMES</span><h2>Outcome mix</h2><p>Closed positions only</p></div></div><div className="outcome-total"><strong>{closed.length}</strong><span>closed trades</span></div><div className="outcome-stack"><span className="outcome-win" style={{width:closed.length?wins/closed.length*100+'%':'0%'}}/><span className="outcome-loss" style={{width:closed.length?losses/closed.length*100+'%':'0%'}}/><span className="outcome-flat" style={{width:closed.length?breakeven/closed.length*100+'%':'0%'}}/></div><div className="outcome-legend"><span><i className="outcome-win"/>Wins <b>{wins}</b></span><span><i className="outcome-loss"/>Losses <b>{losses}</b></span><span><i className="outcome-flat"/>Breakeven <b>{breakeven}</b></span></div></div>
  <div className="overview-visual-card"><div className="overview-visual-heading"><div><span className="eyebrow">SESSION BREAKDOWN</span><h2>Trading sessions</h2><p>Recorded session tags</p></div></div>{sessions.length?<div className="session-bars">{sessions.map(s=><div className="session-bar-row" key={s.name}><span>{s.name}</span><div><i style={{width:s.count/maxSession*100+'%'}}/></div><b>{s.count}</b></div>)}</div>:<div className="overview-visual-empty">Session insights appear after you tag sessions on closed trades.</div>}</div>
 </section>;
}



function PropFirmRiskPanel({firm,challenge,trades,payouts,balance,timezone,currency,accountId,userId}:{firm:PropFirm|undefined;challenge:PropFirmChallenge|undefined;trades:Trade[];payouts:Payout[];balance:number;timezone:string;currency:string;accountId:string;userId:string}){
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
 const currentRuleValue=firm?.drawdown_basis==='equity'?Number(latestSnapshot?.equity??balance):Number(balance);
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
 const dailyLoss=snapshotDailyLoss??Math.max(0,-dailyNet);
 const openRisk=trades.filter(trade=>trade.status==='open').reduce((sum,trade)=>sum+Math.max(0,Number(trade.risk_amount||0)),0);
 const dailyLimitBase=dailyReference??accountSize;
 const dailyLimit=dailyLimitPercent===null?null:dailyLimitBase*dailyLimitPercent/100;
 const overallLimit=overallLimitPercent===null?null:accountSize*overallLimitPercent/100;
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
    <article className="prop-risk-card"><div className="prop-risk-card-title"><span>MAXIMUM DRAWDOWN</span><b className={'risk-pill '+statusClass(overallStatus)}>{overallStatus}</b></div><div className="prop-risk-number">{overallLimit===null?'Not set':fmt(overallLimit)}</div><div className="prop-risk-sub">{firm?.drawdown_type==='trailing'?'Trailing':'Static'} maximum loss {overallLimitPercent===null?'':overallLimitPercent+'% of '+fmt(drawdownReference)} · {firm?.drawdown_basis==='equity'?'equity rule (balance snapshots only)':'balance based'}</div><div className="prop-risk-track"><i className={statusClass(overallStatus)} style={{width:bar(overallUsed)+'%'}}/></div><div className="prop-risk-stats"><span>Loss from start <b>{overallUsed===null?'—':overallUsed.toFixed(1)+'%'}</b><small>{fmt(overallLoss)} below starting balance</small><small>Recorded peak-to-trough: {fmt(recordedMaxDrawdown)}</small></span><span>Room left <b>{overallRemaining===null?'—':fmt(overallRemaining)}</b><small>Before configured limit</small></span></div></article>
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

function AdminConsole(){
 const [profiles,setProfiles]=useState<AdminProfile[]>([]);
 const [subscriptions,setSubscriptions]=useState<AdminSubscription[]>([]);
 const [tickets,setTickets]=useState<AdminTicket[]>([]);
 const [activity,setActivity]=useState<AdminActivity[]>([]);
 const [systemSettings,setSystemSettings]=useState<AdminSystemSetting[]>([]);
 const [error,setError]=useState('');
 useEffect(()=>{
  if(!supabase)return;let active=true;
  Promise.all([
   supabase.from('profiles').select('id,display_name,base_currency,created_at').order('created_at',{ascending:false}).limit(200),
   supabase.from('subscriptions').select('id,user_id,plan_key,status,current_period_end').order('created_at',{ascending:false}).limit(200),
   supabase.from('support_requests').select('id,user_id,subject,status,priority,created_at').order('created_at',{ascending:false}).limit(100),
   supabase.from('activity_logs').select('id,user_id,action,resource_type,created_at').order('created_at',{ascending:false}).limit(100),
   supabase.from('system_settings').select('id,setting_key,setting_value,updated_at,updated_by').order('setting_key')
  ]).then(([p,s,t,a,settings])=>{if(!active)return;if(p.error||s.error||t.error||a.error||settings.error){setError(p.error?.message||s.error?.message||t.error?.message||a.error?.message||settings.error?.message||'Unable to load admin records.');return;}setProfiles((p.data||[]) as AdminProfile[]);setSubscriptions((s.data||[]) as AdminSubscription[]);setTickets((t.data||[]) as AdminTicket[]);setActivity((a.data||[]) as AdminActivity[]);setSystemSettings((settings.data||[]) as AdminSystemSetting[]);});
  return()=>{active=false;};
 },[]);
 async function updateTicket(id:string,status:string){if(!supabase)return;const {error:e}=await supabase.from('support_requests').update({status}).eq('id',id);if(e)setError(e.message);else setTickets(items=>items.map(item=>item.id===id?{...item,status}:item));}
 async function updateSubscription(id:string,status:string){if(!supabase)return;const {error:e}=await supabase.from('subscriptions').update({status}).eq('id',id);if(e)setError(e.message);else setSubscriptions(items=>items.map(item=>item.id===id?{...item,status}:item));}
 async function updateSystemSetting(setting:AdminSystemSetting){
  if(!supabase)return;
  const raw=window.prompt('Enter a valid JSON value for '+setting.setting_key,JSON.stringify(setting.setting_value,null,2));
  if(raw===null)return;
  let value:unknown;
  try{value=JSON.parse(raw);}catch{setError('Setting value must be valid JSON.');return;}
  const {error:e}=await supabase.from('system_settings').update({setting_value:value as never}).eq('id',setting.id);
  if(e)setError(e.message);else setSystemSettings(items=>items.map(item=>item.id===setting.id?{...item,setting_value:value,updated_at:new Date().toISOString()}:item));
 }
 return <><div className="metric-grid"><Metric label="Registered profiles" value={String(profiles.length)} detail="Profiles available to administrators" icon={ShieldCheck}/><Metric label="Subscription records" value={String(subscriptions.length)} detail="Billing records" icon={Wallet}/><Metric label="Open support requests" value={String(tickets.filter(t=>t.status==='open'||t.status==='in_progress').length)} detail="Requests awaiting resolution" icon={CircleHelp}/><Metric label="Activity events" value={String(activity.length)} detail="Latest recorded events" icon={Activity}/></div>{error&&<div className="error-banner">{error}</div>}<section className="panel"><div className="panel-header"><div><h2>User management</h2><p>Profile records. Authentication email addresses are not exposed in this view.</p></div></div>{profiles.length?<div className="table-wrap"><table><thead><tr><th>User ID</th><th>Display name</th><th>Currency</th><th>Joined</th><th>Plan</th></tr></thead><tbody>{profiles.map(profile=>{const sub=subscriptions.find(item=>item.user_id===profile.id);return <tr key={profile.id}><td>{profile.id.slice(0,8)}…</td><td>{profile.display_name||'—'}</td><td>{profile.base_currency}</td><td>{new Date(profile.created_at).toLocaleDateString()}</td><td>{sub?.plan_key||'free'} · {sub?.status||'no billing record'}</td></tr>;})}</tbody></table></div>:<EmptyState title="No user profiles" body="Registered user profiles will appear here."/>}</section><section className="panel"><div className="panel-header"><div><h2>Support queue</h2><p>Review and update user-submitted requests.</p></div></div>{tickets.length?<div className="support-list">{tickets.map(ticket=><article key={ticket.id}><div><b>{ticket.subject}</b><p>User {ticket.user_id.slice(0,8)}… · {ticket.priority}</p><small>{new Date(ticket.created_at).toLocaleString()}</small></div><select className="status-select" value={ticket.status} onChange={event=>void updateTicket(ticket.id,event.target.value)}><option value="open">Open</option><option value="in_progress">In progress</option><option value="waiting_on_user">Waiting on user</option><option value="resolved">Resolved</option><option value="closed">Closed</option></select></article>)}</div>:<EmptyState title="No support requests" body="New support requests will appear here."/>}</section><section className="panel"><div className="panel-header"><div><h2>Subscriptions</h2><p>Subscription records can be reviewed and status can be adjusted. Billing provider integration is not connected.</p></div></div>{subscriptions.length?<div className="table-wrap"><table><thead><tr><th>User ID</th><th>Plan</th><th>Status</th><th>Period end</th></tr></thead><tbody>{subscriptions.map(sub=><tr key={sub.id}><td>{sub.user_id.slice(0,8)}…</td><td>{sub.plan_key}</td><td><select className="status-select" value={sub.status} onChange={event=>void updateSubscription(sub.id,event.target.value)}><option value="trialing">Trialing</option><option value="active">Active</option><option value="past_due">Past due</option><option value="cancelled">Cancelled</option><option value="inactive">Inactive</option></select></td><td>{sub.current_period_end?new Date(sub.current_period_end).toLocaleDateString():'—'}</td></tr>)}</tbody></table></div>:<EmptyState title="No subscriptions" body="Subscription records will appear when billing integration is configured."/>}</section><section className="panel"><div className="panel-header"><div><h2>System settings</h2><p>Administrative configuration stored in the database. Values are edited as JSON.</p></div></div>{systemSettings.length?<div className="table-wrap"><table><thead><tr><th>Setting</th><th>Value</th><th>Last updated</th><th>Action</th></tr></thead><tbody>{systemSettings.map(setting=><tr key={setting.id}><td><b>{setting.setting_key}</b></td><td><code>{JSON.stringify(setting.setting_value)}</code></td><td>{new Date(setting.updated_at).toLocaleString()}</td><td><button className="text-button" onClick={()=>void updateSystemSetting(setting)}>Edit value</button></td></tr>)}</tbody></table></div>:<EmptyState title="No system settings configured" body="System-level settings will appear here when created by an authorized administrator."/ >}</section><section className="panel"><div className="panel-header"><div><h2>Activity log</h2><p>Server-recorded application events.</p></div></div>{activity.length?<div className="activity-list">{activity.map(event=><article key={event.id}><b>{event.action}</b><span>{event.resource_type||'System'} · {event.user_id?event.user_id.slice(0,8)+'…':'System'}</span><time>{new Date(event.created_at).toLocaleString()}</time></article>)}</div>:<EmptyState title="No activity events" body="Trusted server-side activity capture is not connected yet."/>}</section></>;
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
 const pageTitle=page?.title||'Page not found';
 useEffect(()=>{document.title=pageTitle+' | ALLTRADESVIEW';},[pageTitle]);
 if(!page)return <div className="public-info"><PublicInfoHeader/><div className="public-info-content"><div className="eyebrow">404 · PAGE NOT FOUND</div><h1>This page could not be found.</h1><p>The address may be incorrect or the page may have moved.</p><a className="button button-primary" href="/">Return to home</a></div><PublicInfoFooter/></div>;
 return <div className="public-info"><PublicInfoHeader/><main className="public-info-content"><div className="eyebrow">ALLTRADESVIEW</div><h1>{page.title}</h1><p className="public-info-intro">{page.intro}</p><div className="public-info-body">{page.body}</div></main><PublicInfoFooter/></div>;
}
function PublicInfoHeader(){return <header className="public-header"><a className="brand brand-link" href="/"><div className="brand-mark"><img src={`${import.meta.env.BASE_URL}logo.svg`} alt=""/></div><div><strong>ALLTRADESVIEW</strong><small>TRADING WORKSPACE</small></div></a><div className="public-actions"><a className="button button-secondary" href="/">Home</a><a className="button button-primary" href="/">Open workspace</a></div></header>}
function PublicInfoFooter(){return <footer className="public-footer"><span>ALLTRADESVIEW · Trading recordkeeping software</span><div className="footer-links"><a href={`${import.meta.env.BASE_URL}terms`}>Terms</a><a href={`${import.meta.env.BASE_URL}privacy`}>Privacy</a><a href={`${import.meta.env.BASE_URL}risk-disclosure`}>Risk disclosure</a><a href={`${import.meta.env.BASE_URL}contact`}>Contact</a></div></footer>}


function PasswordRecoveryScreen({onSubmit,error}:{onSubmit:(password:string)=>Promise<void>;error:string}){
 const [password,setPassword]=useState('');const [confirm,setConfirm]=useState('');const [busy,setBusy]=useState(false);const [message,setMessage]=useState('');
 return <div className="recovery-screen"><div className="brand-mark"><img src={`${import.meta.env.BASE_URL}logo.svg`} alt=""/></div><form className="auth-form" onSubmit={async event=>{event.preventDefault();if(password.length<8){setMessage('Use at least 8 characters.');return;}if(password!==confirm){setMessage('Passwords do not match.');return;}setBusy(true);await onSubmit(password);setBusy(false);}}><div className="eyebrow">ACCOUNT SECURITY</div><h2>Choose a new password</h2><p>Use a strong password you do not use on other websites.</p><label>New password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} minLength={8} required/></label><label>Confirm new password<input type="password" value={confirm} onChange={e=>setConfirm(e.target.value)} minLength={8} required/></label>{(message||error)&&<div className="auth-message">{message||error}</div>}<button className="button button-primary auth-submit" disabled={busy}>{busy?'Updating…':'Update password'}</button></form></div>;
}

function SetupScreen(){return <div className="setup-screen"><div className="brand-mark"><img src={`${import.meta.env.BASE_URL}logo.svg`} alt=""/></div><h1>Connect your workspace</h1><p>Supabase settings are not configured for this build.</p><p className="setup-code">Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in your environment, then restart.</p></div>}

function AuthScreen({mode,setMode,onSubmit,busy,error,onBack}:{mode:'signin'|'signup'|'reset';setMode:(mode:'signin'|'signup'|'reset')=>void;onSubmit:(event:FormEvent<HTMLFormElement>)=>void;busy:boolean;error:string;onBack:()=>void}){
 const [showAuthPassword,setShowAuthPassword] = useState(false);
 return <div className="auth-layout"><section className="auth-brand-panel"><div className="brand light-brand"><div className="brand-mark"><img src={`${import.meta.env.BASE_URL}logo.svg`} alt=""/></div><div><strong>ALLTRADESVIEW</strong><small>TRADING WORKSPACE</small></div></div><div className="auth-pitch"><div className="eyebrow">THE TRADER'S RECORD</div><h1>Make every trade<br/>count for something.</h1><p>A structured space to record decisions, understand performance and build consistency over time.</p><div className="auth-proof"><span><ShieldCheck size={17}/> Private by design</span><span><ChartNoAxesCombined size={17}/> Performance from your data</span></div></div><div className="auth-footer">A disciplined approach to trading performance.</div></section><section className="auth-form-panel"><form className="auth-form" onSubmit={onSubmit}><button type="button" className="auth-back" onClick={onBack}>← Back to website</button><div className="eyebrow">WELCOME TO ALLTRADESVIEW</div><h2>{mode==='signup'?'Create your account':mode==='reset'?'Reset your password':'Sign in to your workspace'}</h2><p>{mode==='signup'?'Start building a clear record of your trading.':mode==='reset'?'We will send you a secure password reset link.':'Continue where your trading process left off.'}</p><label>Email address<input name="email" type="email" autoComplete="email" placeholder="you@example.com" required/></label>{mode!=='reset'&&<label>Password<div className="password-input-wrap"><input name="password" type={showAuthPassword?"text":"password"} minLength={8} autoComplete={mode==='signup'?'new-password':'current-password'} placeholder="At least 8 characters" required/><button type="button" className="password-visibility" aria-label={showAuthPassword?"Hide password":"Show password"} onClick={()=>setShowAuthPassword(value=>!value)}>{showAuthPassword?<EyeOff size={17}/>:<Eye size={17}/>}</button></div></label>}{error&&<div className="auth-message">{error}</div>}<button className="button button-primary auth-submit" type="submit" disabled={busy}>{busy?'Please wait…':mode==='signup'?'Create account':mode==='reset'?'Send reset link':'Sign in'}</button>{mode==='signin'&&<button type="button" className="auth-link right-link" onClick={()=>setMode('reset')}>Forgot password?</button>}<div className="auth-switch">{mode==='signup'?'Already have an account?':mode==='reset'?'Remembered your password?':"Don't have an account?"} <button type="button" onClick={()=>setMode('signin')}>Sign in</button>{mode==='signin'&&<button type="button" className="create-link" onClick={()=>setMode('signup')}>Create account</button>}</div><small className="legal-note">Trading involves financial risk. Use this journal as a recordkeeping tool.</small></form></section></div>;
}

function Metric({label,value,detail,icon:Icon}:{label:string;value:string;detail:string;icon:typeof Activity}){return <div className="metric-card"><div className="metric-top"><span>{label}</span><div className="metric-icon"><Icon size={18}/></div></div><strong>{value}</strong><small>{detail}</small></div>}

function TradeTable({trades,currency,detailed=false,onDelete,onEdit}:{trades:Trade[];currency:string;detailed?:boolean;onDelete?:(id:string)=>void;onEdit?:(trade:Trade)=>void}){
 if(!trades.length)return <div className="table-empty"><div className="empty-symbol"><BookOpen size={20}/></div><b>No trades recorded yet</b><p>Saved positions will appear here with their actual outcomes.</p></div>;
 return <div className="table-wrap"><table><thead><tr><th>Trade ID</th><th>Entry date</th><th>Exit date</th><th>Session</th><th>Pair</th><th>Direction</th><th>Setup</th><th>Lots</th><th>Entry</th><th>SL</th><th>TP</th><th>Exit</th>{detailed&&<><th>Gross P&amp;L</th><th>Fees + swap</th><th>Duration</th><th>Risk pips</th><th>Net pips</th><th>Planned R:R</th><th>Realized R</th></>}<th>Net P&amp;L</th><th>Outcome</th>{detailed&&<><th>Balance after</th><th>Plan?</th><th>Emotion</th><th>Before chart</th><th>After chart</th><th>Review</th></>}<th>Actions</th></tr></thead><tbody>{trades.map((trade,index)=><tr key={trade.id}><td>{trades.length-index}</td><td>{new Date(trade.opened_at).toLocaleString()}</td><td>{trade.closed_at?new Date(trade.closed_at).toLocaleString():'—'}</td><td>{trade.session_name||'—'}</td><td><b>{trade.symbol}</b></td><td><span className={trade.direction==='long'?'direction long':'direction short'}>{trade.direction}</span></td><td>{trade.setup_name||'—'}</td><td>{trade.volume_lots}</td><td>{trade.entry_price}</td><td>{trade.stop_loss??'—'}</td><td>{trade.take_profit??'—'}</td><td>{trade.exit_price??'—'}</td>{detailed&&<><td>{trade.gross_pnl===null||trade.gross_pnl===undefined?'—':money(trade.gross_pnl,currency)}</td><td>{money(Number(trade.commission||0)+Number(trade.swap||0),currency)}</td><td>{trade.duration_hours===null||trade.duration_hours===undefined?'—':Number(trade.duration_hours).toFixed(2)+'h'}</td><td>{trade.risk_pips===null||trade.risk_pips===undefined?'—':Number(trade.risk_pips).toFixed(1)}</td><td>{trade.net_pips===null||trade.net_pips===undefined?'—':Number(trade.net_pips).toFixed(1)}</td><td>{trade.planned_rr===null||trade.planned_rr===undefined?'—':Number(trade.planned_rr).toFixed(2)+'R'}</td><td>{trade.realized_r===null||trade.realized_r===undefined?'—':Number(trade.realized_r).toFixed(2)+'R'}</td></>}<td className="align-right"><b className={trade.net_pnl===null?'':trade.net_pnl>=0?'positive':'negative'}>{trade.net_pnl===null?'—':money(trade.net_pnl,currency)}</b></td><td>{trade.outcome|| (trade.net_pnl===null?'Open':trade.net_pnl>0?'Win':trade.net_pnl<0?'Loss':'Breakeven')}</td>{detailed&&<><td>{trade.account_balance_after===null||trade.account_balance_after===undefined?'—':money(trade.account_balance_after,currency)}</td><td>{trade.plan_followed===null||trade.plan_followed===undefined?'—':trade.plan_followed?'Yes':'No'}</td><td>{trade.emotion_tag||'—'}</td><td>{trade.before_chart_url?<a href={trade.before_chart_url} target="_blank" rel="noreferrer">Open</a>:'—'}</td><td>{trade.after_chart_url?<a href={trade.after_chart_url} target="_blank" rel="noreferrer">Open</a>:'—'}</td><td title={trade.review_notes||''}>{trade.review_notes||'—'}</td></>}<td><div className="row-actions"><button className="text-button" onClick={()=>onEdit?.(trade)}>Edit</button>{detailed&&<button className="button button-danger button-compact" title="Delete trade" onClick={()=>onDelete?.(trade.id)}>Delete</button>}</div></td></tr>)}</tbody></table></div>;
}
function AccountRow({account,onEdit,onArchive,onDelete,onSetDefault}:{account:Account;onEdit?:()=>void;onArchive?:()=>void;onDelete?:()=>void;onSetDefault?:()=>void}){return <div className="account-item"><div className="account-icon"><Wallet size={17}/></div><div className="account-info"><b>{account.name}{account.is_default?' · Default':''}</b><small>{account.currency} · {account.broker||'Broker not set'}</small></div><strong>{money(account.initial_balance,account.currency)}</strong>{onSetDefault&&!account.is_default&&<button className="text-button" onClick={onSetDefault}>Make default</button>}{onEdit&&<button className="text-button" onClick={onEdit}>Edit</button>}{onArchive&&<button className="button button-secondary button-compact" title="Archive account" onClick={onArchive}>Archive</button>}{onDelete&&<button className="button button-danger button-compact" title="Permanently delete account" onClick={onDelete}>Delete</button>}</div>}
function EmptyState({title,body,action,onClick}:{title:string;body:string;action?:string;onClick?:()=>void}){return <div className="empty-state"><b>{title}</b><p>{body}</p>{action&&<button className="text-button" onClick={onClick}>{action} <Link2 size={15}/></button>}</div>}
function Modal({title,children,onClose}:{title:string;children:ReactNode;onClose:()=>void}){return <div className="modal-backdrop" onMouseDown={event=>{if(event.target===event.currentTarget)onClose();}}><section className="modal"><div className="modal-header"><h2>{title}</h2><button className="icon-button" onClick={onClose}><X size={18}/></button></div>{children}</section></div>}
