-- ─────────────────────────────────────────────────────────────────────────────
-- bill_actual_amounts — what a bill actually came to in one month
--
-- One row per bill per month. A bill keeps the amount it was set up with in
-- bills.amount (its original amount). When a month has a row here, the app asks
-- for that amount in that month instead, everywhere money is added up: totals,
-- Mark paid, auto-debit and carry-overs. Months without a row use bills.amount,
-- so setting this month's actual amount never changes what an earlier or later
-- month asked for.
--
-- month uses the same 'YYYY-MM' key as bill_payments.paid_month. A balance carried
-- into the month (bill_carryovers) is still added on top.
-- ─────────────────────────────────────────────────────────────────────────────
create table if not exists public.bill_actual_amounts (
  id          uuid          primary key default gen_random_uuid(),
  bill_id     uuid          not null references public.bills(id) on delete cascade,
  profile_id  uuid          not null references public.profiles(id) on delete cascade,
  month       text          not null,
  amount      numeric(14,2) not null,
  created_at  timestamptz   not null default now(),
  updated_at  timestamptz   not null default now(),
  constraint bill_actual_amounts_month_format    check (month ~ '^\d{4}-\d{2}$'),
  constraint bill_actual_amounts_amount_positive check (amount > 0)
);

create unique index if not exists bill_actual_amounts_bill_month
  on public.bill_actual_amounts (bill_id, month);

create index if not exists bill_actual_amounts_profile_month
  on public.bill_actual_amounts (profile_id, month);

drop trigger if exists bill_actual_amounts_updated_at on public.bill_actual_amounts;
create trigger bill_actual_amounts_updated_at
  before update on public.bill_actual_amounts
  for each row execute function public.set_updated_at();

alter table public.bill_actual_amounts enable row level security;

revoke all on table public.bill_actual_amounts from anon;

drop policy if exists "Users can view own bill actual amounts" on public.bill_actual_amounts;
create policy "Users can view own bill actual amounts"
  on public.bill_actual_amounts for select
  using (
    exists (select 1 from public.profiles p where p.id = profile_id and p.user_id = auth.uid())
  );

-- The bill must belong to the same profile, so an actual amount can't point at
-- someone else's bill.
drop policy if exists "Users can insert own bill actual amounts" on public.bill_actual_amounts;
create policy "Users can insert own bill actual amounts"
  on public.bill_actual_amounts for insert
  with check (
    exists (select 1 from public.profiles p where p.id = profile_id and p.user_id = auth.uid())
    and exists (select 1 from public.bills b where b.id = bill_id and b.profile_id = bill_actual_amounts.profile_id)
  );

drop policy if exists "Users can update own bill actual amounts" on public.bill_actual_amounts;
create policy "Users can update own bill actual amounts"
  on public.bill_actual_amounts for update
  using (
    exists (select 1 from public.profiles p where p.id = profile_id and p.user_id = auth.uid())
  )
  with check (
    exists (select 1 from public.profiles p where p.id = profile_id and p.user_id = auth.uid())
    and exists (select 1 from public.bills b where b.id = bill_id and b.profile_id = bill_actual_amounts.profile_id)
  );

drop policy if exists "Users can delete own bill actual amounts" on public.bill_actual_amounts;
create policy "Users can delete own bill actual amounts"
  on public.bill_actual_amounts for delete
  using (
    exists (select 1 from public.profiles p where p.id = profile_id and p.user_id = auth.uid())
  );

-- Grantees with can_view_expenses read the grantor's bills, so they see the same
-- amounts the grantor does.
drop policy if exists "Grantees can view shared bill actual amounts" on public.bill_actual_amounts;
create policy "Grantees can view shared bill actual amounts"
  on public.bill_actual_amounts for select
  using (
    exists (
      select 1 from public.account_shares s
      where s.grantor_profile_id = profile_id
        and s.grantee_user_id    = auth.uid()
        and s.status             = 'accepted'
        and s.can_view_expenses  = true
    )
  );

comment on table public.bill_actual_amounts is
  'What a bill actually came to in one month. Replaces bills.amount for that month only; a balance carried in is still added on top.';

-- An earlier draft of this migration kept one adjusted amount on the bill itself.
-- Drop it if that draft was ever run; the amount is per month now.
alter table public.bills drop column if exists adjusted_amount;
