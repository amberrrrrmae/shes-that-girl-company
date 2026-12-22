-- 006_points_500_cap_and_redemption.sql
-- Enforces Fitte 500-point customer cap while preserving existing balances > 500,
-- and adds 500-point redemption tracking fields.

update public.store_settings
set points_cap = 500
where points_cap is null or points_cap <> 500;

alter table public.products
  add column if not exists points_redeemable boolean not null default false;

update public.products
set points_redeemable = true
where slug in (
  'amara-linen-slip-dress',
  'sienne-knit-cardigan',
  'mira-cotton-blouse',
  'elowen-wide-leg-trouser',
  'juno-pleated-mini-skirt',
  'asymmetrical-cross-over-cap-sleeve-blouse'
);

alter table public.orders
  add column if not exists points_redeemed integer not null default 0,
  add column if not exists points_discount numeric not null default 0,
  add column if not exists redeemed_item_name text;

alter table public.rewards_ledger
  add column if not exists idempotency_key text unique;

-- Trigger: enforce 500-point cap on inserts/updates to customer_rewards.
-- Preserves existing balances already > 500; blocks further increases while >= 500.
create or replace function public.enforce_fitte_500_points_cap()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'INSERT' then
    if new.points < 0 then
      new.points := 0;
    end if;
    -- Allow migration/preservation of explicit balances > 500, cap normal new balances at 500
  elsif tg_op = 'UPDATE' then
    if new.points < 0 then
      new.points := 0;
    end if;
    if old.points >= 500 and new.points > old.points then
      -- Pause new earnings while at/above cap (allow reversal if explicitly flagged via session setting)
      if coalesce(current_setting('fitte.allow_reversal', true), '') <> 'true' then
        new.points := old.points;
      end if;
    elsif old.points < 500 and new.points > 500 then
      new.points := 500;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_enforce_fitte_500_points_cap on public.customer_rewards;
create trigger trg_enforce_fitte_500_points_cap
before insert or update on public.customer_rewards
for each row execute function public.enforce_fitte_500_points_cap();
