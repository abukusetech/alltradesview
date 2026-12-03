# ALLTRADESVIEW

Professional Forex Trading Journal & Performance Management Platform.

## Stack
React, TypeScript, Vite, Supabase Auth/PostgreSQL/RLS, React Router, Recharts and Zod.

## Local setup
1. Copy `.env.example` to `.env.local`.
2. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` using the Supabase publishable/anon key. Never expose a service-role key in browser code.
3. Run `npm install` then `npm run dev`.

## Quality
Run `npm run typecheck`, `npm run lint` and `npm run build`.

## Trading environments
Personal Trading, Prop Firm Trading, Backtesting and Forward Testing are separate data environments. Scoped dashboards must never combine source records.

## Brand
Primary purple #341C67, secondary purple #472F5B, light purple #C4AEF4, accent yellow #DCCE40. Final visual refinements will follow the design references supplied by the owner.
