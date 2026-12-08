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


## Latest development updates

The development branch now also includes the following reliability and workflow improvements:

- Initial login and manual refresh load trade history in pages (up to 50,000 records) rather than silently limiting the first view to 100 trades.
- Initial login loads private trade screenshot attachments and signed preview URLs, so the journal gallery is populated before the first manual refresh.
- Financial transaction history is paginated (up to 50,000 records). New transactions must use the linked trading account currency; legacy mismatched-currency rows are excluded from account balance and statement calculations rather than being added without conversion.
- Account snapshots load the newest history in pages (up to 50,000 records), are restored to chronological order, and use linear-time high-water-mark / maximum drawdown calculations.
- Balance-based drawdown uses the current estimated balance; equity-based monitoring warns when no equity snapshot exists or the latest snapshot is older than 24 hours.
- The Prop Firm protection centre now displays configured daily profit caps, active challenge profit-target progress and minimum / maximum trading-day progress. Funded challenges remain selected for account monitoring.
- Custom Prop Firm rules support edit, activate, pause and delete actions.
- Daily review loading clears the previous date's form state and prevents saving until the selected account/date review has loaded.
- Daily, weekly, monthly and yearly realized reports, trading calendar grouping, and monthly cash-flow statements use the profile timezone and trade close dates. Session win rates exclude open trades.
- Screenshot file type and size validation happens before a trade is written. If an upload fails after a trade is saved, the UI reports the partial success and refreshes rather than leaving the form open for an accidental duplicate.
- Daily equity chart scaling uses the selected day's actual equity range.

## Latest local verification required

After pulling the latest branch updates, run all checks again because the earlier 9-test verification predates these commits:

```bash
npm ci
npm run typecheck
npm run lint
npm test
npm run build
```

The new prop-firm metrics tests cover challenge start-date scoping, distinct trading-day counts and daily profit-cap calculations. The earlier local run passed 9 tests; rerun the suite to verify the expanded test count and all latest code changes.

The branch remains unmerged. Do not deploy to Vercel or merge to `main` until the latest local checks and the user's functional review are complete. Account-specific prop firm rules must still be checked against each firm's current official rulebook. Equity-based and trailing monitoring remains record-based and depends on timely manual snapshots; it is not a live broker connection.


## Phase 1 trading workspace additions

The current feature branch adds these dedicated pages without replacing the existing workspace shell or legacy pages:

- Trade gallery: browse screenshots by trade and stage; add, caption, reorder and remove screenshots from the trade editor.
- Trading Psychology: save account-scoped emotion, confidence, discipline and reflection check-ins; review outcomes by trade emotion.
- Trading Goals: create, edit, complete and delete goals with live progress for closed trades, win rate, net P&L, drawdown and journal-entry counts.
- Portfolio: compare accounts while grouping totals by currency to avoid mixing unlike currencies; estimated balances include matching-currency cashflows and realised P&L.
- Advanced Reports: profile-timezone date filtering, daily summaries, and trade/daily CSV downloads.
- Prop Firm risk panel extracted to its own component; rule foundations cover daily loss, static/trailing drawdown, consistency, profit caps and trading-day constraints.
- Automatic balance snapshots are recorded after every saved closed trade. Equity is labelled as an estimated realised balance when no broker floating-equity feed is connected.

### Supabase setup required before local feature testing

Apply all new SQL migrations in timestamp order, including the idempotent account-snapshot reconciliation migration, owner-scoped foreign keys and secure trading-account deletion RPC. Deploy the `delete-trading-account` Edge Function to the connected Supabase project after setting the standard Supabase function secrets. Do not deploy the website to Vercel as part of this local test workflow.

The trading-account deletion flow uses the signed-in session and the final in-app Delete button; it does not require typing DELETE or entering the password again. It removes account-linked storage objects before running the database cleanup RPC. If storage cleanup fails, database rows are retained and the user is asked to retry. The cleanup RPC deletes dependent relational records in a single database transaction. The `delete-trading-account` Edge Function has been deployed to the connected Supabase project.
