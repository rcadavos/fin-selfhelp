-- ─────────────────────────────────────────────────────────────────────────────
-- Semi-annual bills
--
-- A bill can now repeat every six months. It is due in its due_month and again
-- six months later, so due_month holds the first of its two months (1–6): a bill
-- due in March and September stores 3. The app normalises a later month on save.
-- ─────────────────────────────────────────────────────────────────────────────
alter table public.bills
  drop constraint if exists bills_billing_period_check;

alter table public.bills
  add constraint bills_billing_period_check
  check (billing_period in ('monthly', 'quarterly', 'semiannual', 'yearly'));

comment on column public.bills.due_month is
  'Yearly bills: the month (1–12) the bill is due. Semi-annual bills: the first of its two due months (1–6); it is due again six months later. Null for monthly and quarterly bills.';
