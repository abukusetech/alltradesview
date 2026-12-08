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
- Performance metrics calculated from recorded closed trades and scoped to one selected account or testing workspace to avoid mixing account currencies.
- Prop firm account records, rule management, challenge phases and payout tracking with status updates.
- Dedicated timezone-aware Daily Analysis with close-to-close account path, trade-level daily statistics and persistent account/date reviews.
- Private multi-image trade screenshot uploads and a journal gallery linked to individual trade records.
- Account-specific Prop Firm protection centre for daily loss, static/trailing drawdown, recorded open risk, Instant payout-cycle consistency, daily profit caps, challenge profit targets and trading-day requirements.
- Timestamped balance/equity snapshots with historical high-water-mark calculations and stale-equity warnings.
- Complete paginated loading of trade and financial transaction history for account-level reports and calculations.
- Environment-specific trading strategies linked to trades through owner- and environment-safe foreign keys.
- Automatic creation of a default personal trading account after successful registration.
- Account-linked deposits, withdrawals, fees, commissions and other financial records.
- Certificates uploaded to private storage, signed file access and delete.
- Environment-specific trading goals.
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
Admin console screens and role-based administrative workflows, subscription/billing integration, full CRUD for remaining modules, additional integration and end-to-end user-isolation tests, analytics, sitemap generation after the production domain is known, and final legal review remain before production launch. A production domain is required before generating a valid sitemap.


## Trading workspace modules and database setup

The feature branch adds dedicated Trade Gallery, Trading Psychology, Trading Goals, Portfolio and Advanced Reports pages, an extracted Prop Firm Risk Panel, timezone-safe trading helpers, CSV exports, and account-scoped snapshot/journal services.

Before testing the new database-backed pages against Supabase, apply the additive migrations in `supabase/migrations` in timestamp order. The account deletion workflow also requires deploying the `delete-trading-account` Edge Function and its database RPC migration. These changes are source-controlled only; no production deployment is performed by this branch update.

Trading-account deletion uses the signed-in session and a final in-app Delete button; no typed confirmation word or extra password prompt is required. It removes linked private screenshots and certificates, trade-linked journals, trades, financial records, snapshots, daily reviews, psychology logs, linked Prop Firm records, and the trading account.
