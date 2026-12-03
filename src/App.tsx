import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './state/AuthProvider';
import { SignIn } from './pages/SignIn';
import { SignUp } from './pages/SignUp';
import { ForgotPassword } from './pages/ForgotPassword';
import { ResetPassword } from './pages/ResetPassword';
import { Dashboard } from './pages/Dashboard';
import { Trades } from './pages/Trades';
import { Testing } from './pages/Testing';
import { PropFirms } from './pages/PropFirms';
import { Accounting } from './pages/Accounting';
import { Journals } from './pages/Journals';
import { Accounts } from './pages/Accounts';
import { Settings } from './pages/Settings';
import { Performance } from './pages/Performance';
import { RiskTools } from './pages/RiskTools';
import { AppShell } from './shell/AppShell';
import { supabaseReady } from './lib/supabase';
export default function App() { const { user, loading } = useAuth(); if (loading) return <div className="boot">ALLTRADESVIEW</div>; if (!supabaseReady) return <main className="setup"><div className="brand-mark">ATV</div><h1>Connect your trading workspace</h1><p>Add your Supabase project URL and publishable key to the environment variables to start the app.</p><code>VITE_SUPABASE_URL · VITE_SUPABASE_ANON_KEY</code></main>; return <Routes><Route path="/signin" element={user ? <Navigate to="/" replace /> : <SignIn />} /><Route path="/signup" element={user ? <Navigate to="/" replace /> : <SignUp />} /><Route path="/forgot-password" element={<ForgotPassword />} /><Route path="/reset-password" element={<ResetPassword />} /><Route element={user ? <AppShell /> : <Navigate to="/signin" replace />}><Route index element={<Dashboard />} /><Route path="trades" element={<Trades />} /><Route path="journal" element={<Journals />} /><Route path="accounts" element={<Accounts />} /><Route path="settings" element={<Settings />} /><Route path="performance" element={<Performance />} /><Route path="risk-tools" element={<RiskTools />} /><Route path="accounting" element={<Accounting />} /><Route path="prop-firms" element={<PropFirms />} /><Route path="backtesting" element={<Testing />} /><Route path="forward-testing" element={<Testing />} /><Route path="*" element={<Navigate to="/" replace />} /><Route path="*" element={<Navigate to="/" replace />} /></Route></Routes>; }
