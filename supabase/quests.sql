-- 任務之國（永久中立）與放置物、玩家自製任務
alter table game.nations add column scenes jsonb not null default '[]', add column open_build boolean not null default false;
create table game.builds(
  nation text not null references game.nations on delete cascade, author uuid not null references game.players on delete cascade,
  doc jsonb not null, n int not null default 0, q int not null default 0, updated_at timestamptz not null default now(), primary key(nation,author));
create index on game.builds(author);
create table game.quest_done(
  player uuid not null references game.players on delete cascade, nation text not null references game.nations on delete cascade,
  quest text not null, at timestamptz not null default now(), primary key(player,nation,quest));
create index on game.quest_done(nation,quest);
alter table game.builds enable row level security;
alter table game.quest_done enable row level security;
revoke all on game.builds, game.quest_done from public, anon, authenticated;

-- 容量：[放置物, 場景, 任務]。任務之國遠高於其他國家
create function game.cap(spec text, pts int) returns int[] language sql immutable set search_path='' as $$
  with l as (select 1+(pts>=150)::int+(pts>=600)::int+(pts>=2000)::int+(pts>=6000)::int as v)
  select case when spec='quest' then array[100+50*v, 4+v, 40+10*v] else array[8+4*v, 0, 2] end from l $$;

create or replace function public.tgj_nations() returns json language sql stable security definer set search_path='' as $$
  select coalesce(json_object_agg(n.id,json_build_object('n',n.name,'spec',n.spec,'cul',n.cul,'color',n.color,'motto',n.motto,'pts',n.pts,'gold',n.gold,'tax',n.tax,'open',n.open_build,
   'qs',(select coalesce(sum(b.q),0) from game.builds b where b.nation=n.id),
   'at',extract(epoch from n.created_at)*1000,'king',json_build_object('id',n.king,'n',(select name from game.players where id=n.king)),
   'm',(select coalesce(json_agg(json_build_object('id',m.player,'n',p.name) order by m.at),'[]') from game.members m join game.players p on p.id=m.player where m.nation=n.id))),'{}') from game.nations n $$;

create or replace function public.tgj_nation(k text, nid text, act text, a jsonb default '{}') returns text language plpgsql security definer set search_path='' as $$
declare me uuid:=game.who(k); n game.nations; mine text; p int; g int; nx uuid; nm text; begin
  select nation into mine from game.members where player=me;
  if act='found' then
    nm:=btrim(coalesce(a->>'n',''));
    if mine is not null then raise exception 'has_nation'; end if;
    if length(nm) not between 2 and 10 or nm in('奧德蘭王國','曜朝','日冕神庭','無名驛') or coalesce(a->>'spec','') not in('forge','potion','magic','farm','trade','quest') or coalesce(a->>'color','')!~'^#[0-9a-f]{6}$' or coalesce(a->>'cul','')!~'^[0-2]$' then raise exception 'bad_nation'; end if;
    if (select count(*) from game.nations)>=400 then raise exception 'full'; end if;
    if exists(select 1 from game.nations where name=nm) then raise exception 'same_name'; end if;
    nid:='n'||substr(replace(gen_random_uuid()::text,'-',''),1,12);
    insert into game.nations(id,name,spec,cul,color,motto,king,open_build) values(nid,nm,a->>'spec',(a->>'cul')::int,a->>'color',left(coalesce(a->>'motto',''),30),me,a->>'spec'='quest');
    insert into game.members(player,nation) values(me,nid); return nid;
  end if;
  select * into n from game.nations where id=nid for update; if n.id is null then raise exception 'no_nation'; end if;
  if act='join' then
    if mine is not null then raise exception 'has_nation'; end if;
    if (select count(*) from game.members where nation=nid)>=200 then raise exception 'full'; end if;
    insert into game.members(player,nation) values(me,nid);
  elsif act='give' then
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
    elsif act='open' then update game.nations set open_build=(a->>'v')::boolean where id=nid;
    elsif act='scenes' then
      if jsonb_typeof(a->'s')<>'array' or jsonb_array_length(a->'s')>(game.cap(n.spec,n.pts))[2] or length((a->'s')::text)>3000 then raise exception 'cap'; end if;
      update game.nations set scenes=a->'s' where id=nid;
    elsif act='clear' then delete from game.builds where nation=nid and author=(a->>'a')::uuid;
    else raise exception 'bad_act'; end if;
  end if; return nid; end $$;

create function public.tgj_build_get(nid text) returns json language sql stable security definer set search_path='' as $$
  select json_build_object('scenes',n.scenes,'open',n.open_build,'cap',game.cap(n.spec,n.pts),
   'docs',(select coalesce(json_agg(json_build_object('a',b.author,'n',(select name from game.players where id=b.author),'o',b.doc->'o','q',b.doc->'q')),'[]') from game.builds b where b.nation=n.id),
   'done',(select coalesce(json_object_agg(x.quest,x.c),'{}') from (select quest,count(*) c from game.quest_done where nation=n.id group by quest) x)) from game.nations n where n.id=nid $$;

create function public.tgj_build_put(k text, nid text, d jsonb) returns void language plpgsql security definer set search_path='' as $$
declare me uuid:=game.who(k); n game.nations; c int[]; o int; q int; begin
  select * into n from game.nations where id=nid for update;
  if n.id is null or not exists(select 1 from game.members where player=me and nation=nid) or not(n.king=me or n.open_build) then raise exception 'not_allowed'; end if;
  if jsonb_typeof(d->'o')<>'array' or jsonb_typeof(d->'q')<>'array' or length(d::text)>150000 then raise exception 'bad_build'; end if;
  o:=jsonb_array_length(d->'o'); q:=jsonb_array_length(d->'q'); c:=game.cap(n.spec,n.pts);
  if exists(select 1 from jsonb_array_elements(d->'o') e where coalesce(e->>'k','') not in('npc','chest','sign','mob','prop','door') or coalesce(e->>'x','')!~'^[0-9]{1,2}$' or coalesce(e->>'y','')!~'^[0-9]{1,2}$' or length(e::text)>1200)
   or exists(select 1 from jsonb_array_elements(d->'q') e where length(e::text)>9000 or coalesce(e->>'i','')!~'^[a-z0-9]{1,8}$' or coalesce(e->>'g','0')!~'^[0-9]{1,3}$') then raise exception 'bad_build'; end if;
  if o+(select coalesce(sum(b.n),0) from game.builds b where b.nation=nid and b.author<>me)>c[1] or q+(select coalesce(sum(b.q),0) from game.builds b where b.nation=nid and b.author<>me)>c[3] then raise exception 'cap'; end if;
  insert into game.builds(nation,author,doc,n,q) values(nid,me,jsonb_build_object('o',d->'o','q',d->'q'),o,q)
   on conflict(nation,author) do update set doc=excluded.doc,n=excluded.n,q=excluded.q,updated_at=now(); end $$;

-- 完成任務：每人每個任務只發一次獎金，由該國國庫支付；自己做的不給獎金
create function public.tgj_quest_done(k text, nid text, a uuid, qid text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=game.who(k); g int; key text:=left(a::text,8)||'/'||qid; pay int:=0; begin
  select least(coalesce((e->>'g')::int,0),500) into g from game.builds b, jsonb_array_elements(b.doc->'q') e where b.nation=nid and b.author=a and e->>'i'=qid limit 1;
  if g is null then raise exception 'no_quest'; end if;
  insert into game.quest_done(player,nation,quest) values(me,nid,key) on conflict do nothing; if not found then return json_build_object('first',false,'gold',0); end if;
  if a<>me then select least(g,gold) into pay from game.nations where id=nid for update; update game.nations set gold=gold-pay, pts=least(pts+5,1000000) where id=nid; end if;
  return json_build_object('first',true,'gold',pay); end $$;
create function public.tgj_quest_log(k text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=game.who(k); begin return (select coalesce(json_agg(nation||'/'||quest),'[]') from game.quest_done where player=me); end $$;

revoke all on function game.cap(text,int) from public, anon, authenticated;
do $$ declare r record; begin for r in select p.oid::regprocedure f from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and (p.proname like 'tgj\_build%' or p.proname like 'tgj\_quest%') loop
  execute format('revoke all on function %s from public, authenticated',r.f); execute format('grant execute on function %s to anon, authenticated',r.f); end loop; end $$;

-- 國家種類一旦選定就不能再變動，不論從哪條路徑更新
create function game.lock_spec() returns trigger language plpgsql set search_path='' as $$ begin raise exception 'spec_locked'; end $$;
create trigger lock_spec before update on game.nations for each row when (new.spec is distinct from old.spec) execute function game.lock_spec();
