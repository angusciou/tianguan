-- 玩家交易所。物品先交給伺服器保管，成交、退回都要領取後回報，斷線也不會重複或遺失。
create table game.trades(
  id uuid primary key, seller uuid not null references game.players on delete cascade,
  buyer uuid references game.players on delete set null,
  item jsonb not null, price int not null check(price between 1 and 99999),
  status text not null default 'open' check(status in('open','sold','back')),
  paid boolean not null default false, got boolean not null default false,
  at timestamptz not null default now(), closed_at timestamptz);
create index on game.trades(status,at desc);
create index on game.trades(seller);
create index on game.trades(buyer);
alter table game.trades enable row level security;
revoke all on game.trades from public, anon, authenticated;

-- 額外附魔 x：[[種類, 等級, 強度], ...]，種類不重複、等級不高於第一種；第一種 3 級可再加一種，5 級再加兩種
create function game.good_x(i jsonb) returns boolean language plpgsql immutable set search_path='' as $$
declare q jsonb; s text[]:=array[i->>'e']; m int:=(i->>'el')::int; begin
  if jsonb_typeof(i->'x')<>'array' or jsonb_array_length(i->'x')<1 or jsonb_array_length(i->'x')>(case when m>=5 then 2 when m>=3 then 1 else 0 end) then return false; end if;
  for q in select * from jsonb_array_elements(i->'x') loop
    if jsonb_typeof(q)<>'array' or jsonb_array_length(q)<>3 or coalesce(q->>0,'') not in('flame','drain','ward') or q->>0=any(s) or coalesce(q->>1,'')!~'^[1-5]$' or coalesce(q->>2,'')!~'^[1-9][0-9]{1,2}$' then return false; end if;
    if (q->>1)::int>m or (q->>2)::int not between 70 and 140 then return false; end if; s:=s||(q->>0);
  end loop; return true; end $$;
create function game.good(i jsonb) returns boolean language sql immutable set search_path='' as $$
  select coalesce(case i->>'c'
    when 'mat' then i->>'k' in('ore','herb','hide','crystal','star') and i->>'n'~'^[1-9][0-9]?$' and i - array['c','k','n']='{}'
    when 'use' then i->>'k'~'^((heal|mana)[2-5]?|power[3-5]?|iron[45]?|luck5?|dew|bread|roast|feast|arrow|rune|holy)$' and i->>'n'~'^[1-9][0-9]?$' and i - array['c','k','n']='{}'
    when 'gear' then i->>'k' in('w','a','c','o','g','f','r','m') and i->>'t'~'^[1-5]$'
      and (not i?'y' or i->>'y'~'^[1-5]$' and (i->>'y')::int<=case i->>'k' when 'w' then 5 when 'a' then 2 when 'r' then 2 when 'c' then 1 when 'o' then 1 when 'm' then 1 else 0 end)
      and (not i?'e' or i->>'k' in('w','a') and i->>'e' in('flame','drain','ward') and i->>'el'~'^[1-5]$') and (not i?'q' or i->>'q'~'^[1-9][0-9]{1,2}$' and (i->>'q')::int between 80 and 130)
      and (not i?'v' or i?'e' and i->>'v'~'^[1-9][0-9]{1,2}$' and (i->>'v')::int between 70 and 140) and (not i?'x' or i?'e' and game.good_x(i)) and i - array['c','k','t','y','q','e','el','v','x']='{}'
    else false end,false) $$;

create function public.tgj_trade_sell(k text, tid uuid, item jsonb, price int) returns void language plpgsql security definer set search_path='' as $$
declare me uuid:=game.who(k); begin
  if exists(select 1 from game.trades t where t.id=tid and t.seller=me) then return; end if; -- 重送不會重複上架
  if not game.good(item) or price is null or price not between 1 and 99999 then raise exception 'bad_trade'; end if;
  if (select count(*) from game.trades t where t.seller=me and t.status='open')>=10 then raise exception 'too_many'; end if;
  if (select count(*) from game.trades)>=6000 then raise exception 'full'; end if;
  insert into game.trades(id,seller,item,price) values(tid,me,item,price); end $$;

create function public.tgj_trades(k text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=game.who(k); begin
  update game.trades set status='back', closed_at=now() where status='open' and at<now()-interval '3 days';
  delete from game.trades where closed_at<now()-interval '90 days' or (closed_at<now()-interval '7 days' and paid and (got or status='back'));
  return json_build_object(
   'list',(select coalesce(json_agg(x),'[]') from (select t.id,t.item,t.price,t.seller=me as mine,p.name as seller,n.name as nation,n.color,extract(epoch from t.at)*1000 as at
      from game.trades t join game.players p on p.id=t.seller left join game.members m on m.player=t.seller left join game.nations n on n.id=m.nation where t.status='open' order by t.at desc limit 200) x),
   'due',(select coalesce(json_agg(x),'[]') from (select t.id,t.item,t.price,case when t.buyer=me and t.status='sold' then 'bought' else t.status end as kind,(select name from game.players where id=t.buyer) as buyer
      from game.trades t where t.seller=me and t.status<>'open' and not t.paid or t.buyer=me and t.status='sold' and not t.got limit 60) x)); end $$;

create function public.tgj_trade_buy(k text, tid uuid, price int) returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid:=game.who(k); t game.trades; begin
  select * into t from game.trades where id=tid for update;
  if t.id is null or t.status<>'open' or t.price<>tgj_trade_buy.price then raise exception 'gone'; end if;
  if t.seller=me then raise exception 'own'; end if;
  update game.trades set status='sold', buyer=me, closed_at=now() where id=tid;
  update game.nations n set gold=least(n.gold+least(floor(t.price*0.05)::int,500),10000000) from game.members m where m.player=t.seller and n.id=m.nation;
  return t.item; end $$;

create function public.tgj_trade_cancel(k text, tid uuid) returns boolean language plpgsql security definer set search_path='' as $$
declare me uuid:=game.who(k); begin update game.trades set status='back', closed_at=now() where id=tid and seller=me and status='open'; return found; end $$;

create function public.tgj_trade_ack(k text, ids uuid[]) returns void language plpgsql security definer set search_path='' as $$
declare me uuid:=game.who(k); begin
  update game.trades set paid=true where id=any(ids) and seller=me and status<>'open';
  update game.trades set got=true where id=any(ids) and buyer=me and status='sold'; end $$;

revoke all on function game.good(jsonb), game.good_x(jsonb) from public, anon, authenticated;
do $$ declare r record; begin for r in select p.oid::regprocedure f from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname like 'tgj\_trade%' loop
  execute format('revoke all on function %s from public, authenticated',r.f); execute format('grant execute on function %s to anon, authenticated',r.f); end loop; end $$;
