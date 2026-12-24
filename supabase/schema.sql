-- 天冠紀後端。資料都在 game schema，前端碰不到資料表，只能呼叫 public.tgj_* 函式。
-- 與同專案的其他 App 完全分開：不用 auth.users、不改 public 的資料表。
create schema if not exists game;
revoke all on schema game from public, anon, authenticated;

create table game.players(
  id uuid primary key default gen_random_uuid(),
  secret bytea not null unique,
  name text not null default '',
  hero jsonb, solo jsonb,
  give_day date not null default current_date, give_pts int not null default 0,
  created_at timestamptz not null default now(), seen_at timestamptz not null default now());
create table game.nations(
  id text primary key, name text not null unique, spec text not null, cul int not null, color text not null, motto text not null default '',
  pts int not null default 0, gold int not null default 0, tax int not null default 10,
  king uuid not null references game.players on delete cascade, created_at timestamptz not null default now());
create table game.members(
  player uuid primary key references game.players on delete cascade,
  nation text not null references game.nations on delete cascade, at timestamptz not null default now());
create index on game.members(nation);
create index on game.nations(king);
alter table game.players enable row level security;
alter table game.nations enable row level security;
alter table game.members enable row level security;
revoke all on all tables in schema game from public, anon, authenticated;

create function game.who(k text) returns uuid language plpgsql security definer set search_path='' as $$
declare r uuid; begin
  update game.players set seen_at=now() where secret=extensions.digest(k,'sha256') returning id into r;
  if r is null then raise exception 'no_player'; end if; return r; end $$;

-- mk=false 只查詢；角色建好後才以 mk=true 建立帳號
create function public.tgj_login(k text, mk boolean default true) returns json language plpgsql security definer set search_path='' as $$
declare p game.players; begin
  if k is null or length(k) not between 24 and 80 then raise exception 'bad_key'; end if;
  select * into p from game.players where secret=extensions.digest(k,'sha256');
  if p.id is null then
    if mk is not true then return null; end if;
    if (select count(*) from game.players)>=4000 then raise exception 'full'; end if;
    insert into game.players(secret) values(extensions.digest(k,'sha256')) on conflict(secret) do update set seen_at=now() returning * into p;
  end if;
  return json_build_object('id',p.id,'hero',p.hero,'solo',p.solo,'nation',(select nation from game.members where player=p.id)); end $$;

create function public.tgj_save(k text, slot text, data jsonb) returns void language plpgsql security definer set search_path='' as $$
declare me uuid:=game.who(k); begin
  if slot not in('hero','solo') or jsonb_typeof(data)<>'object' or length(data::text)>14000 then raise exception 'bad_save'; end if;
  if slot='hero' then update game.players set hero=data, name=left(coalesce(data->>'n',''),12) where id=me;
  else update game.players set solo=data where id=me; end if; end $$;

create function public.tgj_nations() returns json language sql stable security definer set search_path='' as $$
  select coalesce(json_object_agg(n.id,json_build_object('n',n.name,'spec',n.spec,'cul',n.cul,'color',n.color,'motto',n.motto,'pts',n.pts,'gold',n.gold,'tax',n.tax,
   'at',extract(epoch from n.created_at)*1000,'king',json_build_object('id',n.king,'n',(select name from game.players where id=n.king)),
   'm',(select coalesce(json_agg(json_build_object('id',m.player,'n',p.name) order by m.at),'[]') from game.members m join game.players p on p.id=m.player where m.nation=n.id))),'{}') from game.nations n $$;

create function public.tgj_nation(k text, nid text, act text, a jsonb default '{}') returns text language plpgsql security definer set search_path='' as $$
declare me uuid:=game.who(k); n game.nations; mine text; p int; g int; nx uuid; nm text; begin
  select nation into mine from game.members where player=me;
  if act='found' then
    nm:=btrim(coalesce(a->>'n',''));
    if mine is not null then raise exception 'has_nation'; end if;
    if length(nm) not between 2 and 10 or nm in('奧德蘭王國','曜朝','日冕神庭') or coalesce(a->>'spec','') not in('forge','potion','magic','farm','trade') or coalesce(a->>'color','')!~'^#[0-9a-f]{6}$' or coalesce(a->>'cul','')!~'^[0-2]$' then raise exception 'bad_nation'; end if;
    if (select count(*) from game.nations)>=400 then raise exception 'full'; end if;
    if exists(select 1 from game.nations where name=nm) then raise exception 'same_name'; end if;
    nid:='n'||substr(replace(gen_random_uuid()::text,'-',''),1,12);
    insert into game.nations(id,name,spec,cul,color,motto,king) values(nid,nm,a->>'spec',(a->>'cul')::int,a->>'color',left(coalesce(a->>'motto',''),30),me);
    insert into game.members(player,nation) values(me,nid); return nid;
  end if;
  select * into n from game.nations where id=nid for update; if n.id is null then raise exception 'no_nation'; end if;
  if act='join' then
    if mine is not null then raise exception 'has_nation'; end if;
    if (select count(*) from game.members where nation=nid)>=200 then raise exception 'full'; end if;
    insert into game.members(player,nation) values(me,nid);
  elsif act='give' then -- 遊客消費與國民捐獻都走這裡，每人每日有上限
    p:=least(greatest(coalesce((a->>'p')::int,0),0),300); g:=least(greatest(coalesce((a->>'g')::int,0),0),1000);
    update game.players set give_pts=case when give_day=current_date then give_pts else 0 end, give_day=current_date where id=me;
    update game.players set give_pts=give_pts+p where id=me and give_pts+p<=2000; if not found then p:=0; g:=0; end if;
    update game.nations set pts=least(pts+p,1000000), gold=least(gold+g,10000000) where id=nid;
  elsif act='leave' then
    if mine is distinct from nid then raise exception 'not_member'; end if;
    delete from game.members where player=me;
    if n.king=me then select player into nx from game.members where nation=nid order by at limit 1;
      if nx is null then delete from game.nations where id=nid; else update game.nations set king=nx where id=nid; end if; end if;
  else
    if n.king<>me then raise exception 'not_king'; end if;
    if act='tax' then update game.nations set tax=least(greatest((a->>'t')::int,0),30) where id=nid;
    elsif act='invest' then if n.gold<50 then raise exception 'no_gold'; end if; update game.nations set gold=gold-50, pts=pts+15 where id=nid;
    elsif act='turn' then if coalesce(a->>'spec','') not in('forge','potion','magic','farm','trade') or a->>'spec'=n.spec then raise exception 'bad_nation'; end if; update game.nations set spec=a->>'spec', pts=pts/2 where id=nid;
    else raise exception 'bad_act'; end if;
  end if; return nid; end $$;

revoke all on function game.who(text) from public, anon, authenticated;
do $$ declare r record; begin for r in select p.oid::regprocedure f from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname like 'tgj\_%' loop
  execute format('revoke all on function %s from public, authenticated',r.f); execute format('grant execute on function %s to anon, authenticated',r.f); end loop; end $$;
