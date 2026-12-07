# ALLTRADESVIEW development handoff

## Working branch

`feature/propfirm-journal-daily-analysis`

Base branch: `main`

This branch is intentionally separate. It has not been merged into `main`.

## Changes in this branch

- Added `src/lib/propFirmMetrics.ts` with payout-cycle consistency calculations.
- Added `src/lib/propFirmMetrics.test.ts` covering the 20% example, losing-day denominator, timezone grouping, and payout-cycle reset.
- Added `src/components/DailyAnalysis.tsx` with account/date-scoped daily statistics, close-to-close equity path, trade list, and persistent daily review.
- Updated `src/App.tsx`:
  - Added Daily Analysis to Workspace navigation.
  - Preserved the current page when switching Personal Trading / Prop Firm / Backtesting / Forward Testing.
  - Preserved the current page when switching the account selector.
  - Added private multi-image uploads to trade records and a journal screenshot gallery.
  - Added Instant phase default consistency of 20% unless an account has an explicit configured percentage.
  - Calculates consistency from closed trades in the current payout cycle, grouped by the profile timezone. Losing days remain in total net profit. The cycle resets after the most recent payout marked paid with a paid timestamp.
  - Loads trade history in pages (up to 50,000 rows) so payout-cycle calculations are not based on only the first 100 records.
  - Adds manually recorded account balance/equity snapshots to support account-specific drawdown monitoring.
- Updated `src/types/database.ts` with the existing Supabase `account_snapshots` and `daily_reviews` table types.
- Updated `src/styles.css` for the new page and screenshot gallery.

## Supabase status

The connected `alltradesview` Supabase project already contains:
- `trade_attachments`
- `account_snapshots`
- `daily_reviews`
- Private bucket `alltradesview-private`

RLS is enabled for the relevant tables and owner-only policies were verified. No live database migration was required for this branch's current schema usage. No production SQL or migration was applied.

## Important calculation boundaries

- Consistency is calculated as largest positive daily net P&L divided by total net P&L across all closed-trade days since the last paid payout. The total includes losing days.
- If payout-cycle net profit is zero or negative, the score is shown as unavailable rather than displaying a misleading percentage.
- Daily Analysis uses recorded trade close events; its equity path is close-to-close, not tick-level intraday broker equity.
- Drawdown snapshots are manually entered. This is not a broker connection or live floating-equity feed.
- The trailing model uses the highest saved balance/equity snapshot as its high-water mark. Firm-specific variations such as a trailing floor cap, end-of-day-only trailing, and custom daily reset times still need explicit configuration before claiming support for those firm rules.
- For equity-based drawdown, accurate monitoring requires the user to record current equity snapshots; trade P&L alone cannot reconstruct floating equity.

## VS Code migration and local verification

From a terminal:

```bash
git fetch origin
git checkout feature/propfirm-journal-daily-analysis
npm ci
npm run typecheck
npm run lint
npm test
npm run build
```

Do not merge to `main` or deploy until local testing is complete and the account-specific drawdown rules have been validated against the actual firm's rulebook.

## Verification performed in the connected workspace

- Confirmed the branch is ahead of `main` and has no commits from `main` missing.
- Verified the relevant Supabase tables exist and checked owner-only RLS policies.
- Added automated unit tests for the consistency calculations.
- A local install/build/test could not be run in this session because the GitHub host was not reachable from the local shell. Run the commands above in VS Code before merging.
- No Vercel deployment was manually initiated. GitHub reported a pending Vercel status check on the branch; the connected Vercel deployment listing returned no deployment records for this branch at the time of inspection.
