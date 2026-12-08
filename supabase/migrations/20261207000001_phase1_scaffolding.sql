-- ALLTRADESVIEW Phase 1 additive architecture marker.
-- This migration intentionally changes no existing data or application tables.
create table if not exists public.alltradesview_schema_markers (
  marker text primary key,
  applied_at timestamptz not null default now()
);
insert into public.alltradesview_schema_markers(marker)
values ('phase1-trading-workspace-foundation')
on conflict (marker) do nothing;
