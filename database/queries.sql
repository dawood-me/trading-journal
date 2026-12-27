-- Key queries for TradePulse (Trading Journal by DevServices) (PostgreSQL / Supabase).
-- $1 = user_id everywhere. Soft-deleted rows are always excluded.

-- ── CRUD ────────────────────────────────────────────────────────────────
-- List trades (newest first, paginated)
select * from public.trades
where user_id = $1 and deleted_at is null
order by open_time desc nulls last, created_at desc
limit $2 offset $3;

-- Upsert a trade (offline client sends its own UUID; last write wins)
insert into public.trades (id, user_id, symbol, market, direction, status,
  open_time, close_time, lot, entry, exit, sl, tp, pnl, pnl_manual,
  setup, timeframe, emotion, rating, explanation, doubts, mistakes, lessons, tags, screenshot)
values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25)
on conflict (id) do update set
  symbol=excluded.symbol, market=excluded.market, direction=excluded.direction,
  status=excluded.status, open_time=excluded.open_time, close_time=excluded.close_time,
  lot=excluded.lot, entry=excluded.entry, exit=excluded.exit, sl=excluded.sl, tp=excluded.tp,
  pnl=excluded.pnl, pnl_manual=excluded.pnl_manual, setup=excluded.setup,
  timeframe=excluded.timeframe, emotion=excluded.emotion, rating=excluded.rating,
  explanation=excluded.explanation, doubts=excluded.doubts, mistakes=excluded.mistakes,
  lessons=excluded.lessons, tags=excluded.tags, screenshot=excluded.screenshot,
  deleted_at=null
where public.trades.updated_at <= excluded.updated_at;  -- ignore stale writes

-- Soft delete (syncs to other devices instead of vanishing)
update public.trades set deleted_at = now() where id = $1 and user_id = $2;

-- Incremental sync pull: everything changed since last sync
select * from public.trades where user_id = $1 and updated_at > $2 order by updated_at;

-- ── Analytics ───────────────────────────────────────────────────────────
-- Headline stats
select
  count(*)                                            as closed_trades,
  coalesce(sum(pnl),0)                                as total_pnl,
  count(*) filter (where pnl > 0)                     as wins,
  count(*) filter (where pnl < 0)                     as losses,
  round(100.0 * count(*) filter (where pnl > 0) / nullif(count(*),0), 1) as win_rate,
  coalesce(avg(pnl) filter (where pnl > 0),0)         as avg_win,
  coalesce(avg(pnl) filter (where pnl < 0),0)         as avg_loss,
  max(pnl) as best, min(pnl) as worst,
  coalesce(sum(pnl) filter (where pnl > 0),0)
    / nullif(abs(sum(pnl) filter (where pnl < 0)),0)  as profit_factor,
  coalesce(avg(pnl),0)                                as expectancy
from public.trades
where user_id = $1 and deleted_at is null and status = 'CLOSED' and pnl is not null;

-- Daily PnL (bars + calendar heatmap)
select date_trunc('day', coalesce(close_time, open_time))::date as day,
       sum(pnl) as pnl, count(*) as trades
from public.trades
where user_id = $1 and deleted_at is null and status = 'CLOSED' and pnl is not null
group by 1 order by 1;

-- Equity curve (running total)
select coalesce(close_time, open_time) as at, pnl,
       sum(pnl) over (order by coalesce(close_time, open_time), created_at) as equity
from public.trades
where user_id = $1 and deleted_at is null and status = 'CLOSED' and pnl is not null
order by 1;

-- Breakdowns: swap market -> symbol / emotion / setup
select market, sum(pnl) as pnl, count(*) as trades,
       round(100.0 * count(*) filter (where pnl > 0) / count(*), 1) as win_rate
from public.trades
where user_id = $1 and deleted_at is null and status = 'CLOSED' and pnl is not null
group by market order by abs(sum(pnl)) desc;

-- Monthly summary
select date_trunc('month', coalesce(close_time, open_time))::date as month,
       sum(pnl) as pnl, count(*) as trades
from public.trades
where user_id = $1 and deleted_at is null and status = 'CLOSED' and pnl is not null
group by 1 order by 1 desc;

-- Current streak (sign of the latest run)
with ordered as (
  select pnl, row_number() over (order by coalesce(close_time, open_time) desc) as rn
  from public.trades
  where user_id = $1 and deleted_at is null and status = 'CLOSED' and pnl is not null and pnl <> 0
), first_sign as (select sign(pnl) as s from ordered where rn = 1)
select (select s from first_sign) as streak_sign,
       count(*) as streak_length
from ordered, first_sign
where sign(pnl) = first_sign.s
  and rn <= (select coalesce(min(rn), 999999) from ordered, first_sign where sign(pnl) <> first_sign.s);

-- Search / filter (journal toolbar)
select * from public.trades
where user_id = $1 and deleted_at is null
  and ($2::text is null or market = $2)
  and ($3::text is null or symbol ilike '%' || $3 || '%'
       or setup ilike '%' || $3 || '%' or tags ilike '%' || $3 || '%')
order by open_time desc nulls last;
