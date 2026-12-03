# ALLTRADESVIEW

Professional Forex Trading Journal & Performance Management Platform.

## Stack
React 19, TypeScript, Vite, Supabase Auth/Postgres/RLS/Storage/Edge Functions and Lucide.

## Implemented foundation
- Email/password registration, sign-in, password reset and password recovery.
- Responsive public landing page, product information pages, help, FAQ, case studies, contact placeholder, legal draft pages and custom 404.
- Authenticated dashboard with four distinct data environments: Personal Trading, Prop Firm Trading, Backtesting and Forward Testing.
- Account and testing-workspace creation, environment-scoped trade capture, trade history, edit and delete.
- Trade journal entries with mindset, confidence, discipline and reflection fields.
- Private trade screenshot and evidence uploads, signed file access, and cleanup when trades or accounts are deleted.
- Performance metrics, strategy breakdowns, an equity curve and maximum drawdown calculated from recorded closed trades and scoped to one selected account or testing workspace to avoid mixing account currencies.
- Prop firm account records, rule management, challenge phases and payout tracking with status updates.
- Environment-specific trading strategies linked to trades through owner- and environment-safe foreign keys, with strategy-level performance summaries.
- Separate backtesting and forward-testing workspace management with independent trade and performance scopes.
- Automatic creation of a default personal trading account, user preferences and a free subscription record after successful registration.
- Account-linked deposits, withdrawals, fees, commissions and other financial records.
- Certificates uploaded to private storage, signed file access and delete.
- Environment-specific trading goals with progress indicators for recorded trades, win rate, P&L, journal entries and drawdown.
- Position sizing and reward-to-risk calculator requiring user-supplied pip values.
- Profile preferences, password update and reauthenticated permanent account deletion.
- Authenticated support request submission and private ticket history.
- Database activity audit events for trade, account, journal, payout and support changes.
- Admin RBAC, subscription, support, activity-log and system-settings database foundations. The first admin must be provisioned through a trusted owner-level session; see supabase/ADMIN_SETUP.md.
- Generated Supabase TypeScript schema, tracked SQL migrations and GitHub Actions build checks.

## Supabase
Project schema and policies are tracked in supabase/migrations. Every exposed public table has Row Level Security enabled. Records are scoped to authenticated users; cross-user foreign-key relationships are constrained by both record ID and owner ID. User evidence is stored in the private alltradesview-private bucket under a user-ID folder. The delete-account Edge Function requires a valid JWT, recent reauthentication and an explicit DELETE confirmation.

## Local setup
Copy .env.example to .env.local and set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY from the Supabase project. Never put a service-role key in the browser. Then run npm install and npm run dev.

## Quality checks
Run npm run typecheck, npm test, npm run lint and npm run build. GitHub Actions installs and audits dependencies, runs ESLint, TypeScript checks, unit tests and a production Vite build on the development branch. A lockfile is committed after successful verification.

## Brand
Primary #341C67, secondary #472F5B, light #C4AEF4, accent #DCCE40. Final visual direction will be refined against the user's reference screenshots when provided.

## Remaining launch work
Further admin user-management controls, system-settings UI, subscription/billing integration, full CRUD for remaining modules, additional integration and end-to-end user-isolation tests, analytics, sitemap generation after the production domain is known, and final legal review remain before production launch. A production domain is required before generating a valid sitemap.
