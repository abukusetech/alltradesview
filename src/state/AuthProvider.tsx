import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
type AuthValue = { session: Session | null; user: User | null; loading: boolean };
const AuthContext = createContext<AuthValue>({ session: null, user: null, loading: true });
export function AuthProvider({ children }: { children: ReactNode }) {
 const [session, setSession] = useState<Session | null>(null);
 const [loading, setLoading] = useState(true);
 useEffect(() => { if (!supabase) { setLoading(false); return; } let alive = true; supabase.auth.getSession().then(({ data }) => { if (alive) { setSession(data.session); setLoading(false); } }); const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, next) => { setSession(next); setLoading(false); }); return () => { alive = false; subscription.unsubscribe(); }; }, []);
 return <AuthContext.Provider value={{ session, user: session?.user ?? null, loading }}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);
