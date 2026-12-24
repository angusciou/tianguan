-- 國土擴張、NPC 名額、國庫捐獻、組隊
alter table game.nations add column land int[] not null default '{}', add column npcx int not null default 0;
create table game.nat_fund(id uuid primary key, nation text not null references game.nations on delete cascade, player uuid not null references game.players on delete cascade, amt int not null, at timestamptz not null default now());
create index on game.nat_fund(nation,at desc);
create index on game.nat_fund(player);
create table game.party(id uuid primary key, leader uuid not null references game.players on delete cascade, at timestamptz not null default now());
create index on game.party(leader);
create table game.pmem(player uuid primary key references game.players on delete cascade, party uuid not null references game.party on delete cascade, at timestamptz not null default now());
create index on game.pmem(party);
create table game.pinv(party uuid not null references game.party on delete cascade, player uuid not null references game.players on delete cascade, src uuid not null references game.players on delete cascade, at timestamptz not null default now(), primary key(party,player));
create index on game.pinv(player);
create index on game.pinv(src);
do $$ declare t text; begin foreach t in array array['nat_fund','party','pmem','pinv'] loop
  execute format('alter table game.%I enable row level security',t); execute format('revoke all on game.%I from public, anon, authenticated',t); end loop; end $$;

-- 容量加上擴張的部分：每塊國土多 8 個放置物，每次增額多 2 名 NPC（任務之國 6 名）
create function game.cap_of(n game.nations) returns int[] language sql stable set search_path='' as $$
  select array[c[1]+8*cardinality(n.land), c[2], c[3], c[4]+n.npcx*(case when n.spec='quest' then 6 else 2 end)] from (select game.cap(n.spec,n.pts) c) q $$;
create function game.land_cost(i int) returns int[] language sql immutable set search_path='' as $$ select array[(array[5000,8000,12000,18000,26000,36000,48000,60000])[i+1],(array[400,500,700,900,1200,1500,1900,2400])[i+1]] $$;
create function game.npc_cost(i int) returns int[] language sql immutable set search_path='' as $$ select array[(array[2000,3000,4500,6500,9000,12000,16000,21000,27000,34000])[i+1],(array[150,200,250,300,400,500,600,700,850,1000])[i+1]] $$;

create or replace function public.tgj_nations() returns json language sql stable security definer set search_path='' as $$
  select coalesce(json_object_agg(n.id,json_build_object('n',n.name,'spec',n.spec,'cul',n.cul,'color',n.color,'motto',n.motto,'pts',n.pts,'gold',n.gold,'tax',n.tax,'open',n.open_build,'land',n.land,'npcx',n.npcx,
   'qs',(select coalesce(sum(b.q),0) from game.builds b where b.nation=n.id),
   'war',(select json_build_object('id',w.id,'foe',case when w.a=n.id then w.d else w.a end,'st',extract(epoch from w.st-now()),'en',extract(epoch from w.en-now()),
      'down',(select coalesce(json_object_agg(e.key,extract(epoch from now())-e.value::numeric),'{}') from jsonb_each_text(w.down->n.id) e)) from game.war_of(n.id) w where w.id is not null),
   'last',(select json_build_object('id',w.id,'foe',case when w.a=n.id then w.d else w.a end,'win',w.win) from game.wars w where (w.a=n.id or w.d=n.id) and w.win is not null and w.ended_at>now()-interval '1 day' order by w.id desc limit 1),
   'at',extract(epoch from n.created_at)*1000,'king',json_build_object('id',n.king,'n',(select name from game.players where id=n.king)),
   'm',(select coalesce(json_agg(json_build_object('id',m.player,'n',p.name) order by m.at),'[]') from game.members m join game.players p on p.id=m.player where m.nation=n.id))),'{}') from game.nations n $$;

create or replace function public.tgj_build_get(nid text) returns json language sql stable security definer set search_path='' as $$
  select json_build_object('scenes',n.scenes,'open',n.open_build,'cap',game.cap_of(n),
   'docs',(select coalesce(json_agg(json_build_object('a',b.author,'n',(select name from game.players where id=b.author),'o',b.doc->'o','q',b.doc->'q')),'[]') from game.builds b where b.nation=n.id),
   'done',(select coalesce(json_object_agg(x.quest,x.c),'{}') from (select quest,count(*) c from game.quest_done where nation=n.id group by quest) x)) from game.nations n where n.id=nid $$;

create or replace function public.tgj_build_put(k text, nid text, d jsonb) returns void language plpgsql security definer set search_path='' as $$
declare me uuid:=game.who(k); n game.nations; c int[]; o int; q int; m int; w game.wars; begin
  select * into n from game.nations where id=nid for update;
  if n.id is null or not exists(select 1 from game.members where player=me and nation=nid) or not(n.king=me or n.open_build) then raise exception 'not_allowed'; end if;
  w:=game.war_of(nid); if w.id is not null and w.st<=now() then raise exception 'at_war'; end if;
  if jsonb_typeof(d->'o')<>'array' or jsonb_typeof(d->'q')<>'array' or length(d::text)>150000 then raise exception 'bad_build'; end if;
  if exists(select 1 from jsonb_array_elements(d->'o') e where coalesce(e->>'k','') not in('npc','chest','sign','mob','prop','door') or coalesce(e->>'i','')!~'^[a-z0-9]{1,8}$' or coalesce(e->>'x','')!~'^[0-9]{1,2}$' or coalesce(e->>'y','')!~'^[0-9]{1,2}$' or length(e::text)>1200)
   or exists(select 1 from jsonb_array_elements(d->'q') e where length(e::text)>9000 or coalesce(e->>'i','')!~'^[a-z0-9]{1,8}$' or coalesce(e->>'g','0')!~'^[0-9]{1,3}$') then raise exception 'bad_build'; end if;
  select count(*) filter(where e->>'k'='npc') into m from jsonb_array_elements(d->'o') e;
  o:=jsonb_array_length(d->'o')-m; q:=jsonb_array_length(d->'q'); c:=game.cap_of(n);
  -- 降級後超過上限的舊佈置可以保留或減少，只是不能再增加
  c[1]:=greatest(c[1],(select coalesce(sum(b.n),0) from game.builds b where b.nation=nid)); c[4]:=greatest(c[4],(select coalesce(sum(b.npc),0) from game.builds b where b.nation=nid));
  if o+(select coalesce(sum(b.n),0) from game.builds b where b.nation=nid and b.author<>me)>c[1] or q+(select coalesce(sum(b.q),0) from game.builds b where b.nation=nid and b.author<>me)>c[3]
   or m+(select coalesce(sum(b.npc),0) from game.builds b where b.nation=nid and b.author<>me)>c[4] then raise exception 'cap'; end if;
  insert into game.builds(nation,author,doc,n,q,npc) values(nid,me,jsonb_build_object('o',d->'o','q',d->'q'),o,q,m)
   on conflict(nation,author) do update set doc=excluded.doc,n=excluded.n,q=excluded.q,npc=excluded.npc,updated_at=now(); end $$;

-- 國庫與擴張。land 是方位 0-8（4 是主城），角落要先有相鄰的一塊；have 是申請當下的數量，重送不會重複扣
create function public.tgj_realm(k text, nid text, act text, a jsonb default '{}') returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=game.who(k); n game.nations; o uuid; g int; c int[]; d int; i int; w game.wars; begin
  select * into n from game.nations where id=nid for update; if n.id is null then raise exception 'no_nation'; end if;
  if act='fund' then
    o:=(a->>'id')::uuid; if exists(select 1 from game.nat_fund where id=o) then return json_build_object('ok',true); end if;
    if not exists(select 1 from game.members where player=me and nation=nid) then raise exception 'not_member'; end if;
    if o is null or coalesce(a->>'amt','')!~'^[1-9][0-9]{0,5}$' then raise exception 'bad_amt'; end if; g:=(a->>'amt')::int;
    insert into game.nat_fund(id,nation,player,amt) values(o,nid,me,g); update game.nations set gold=least(gold+g,100000000) where id=nid;
    return json_build_object('ok',true);
  end if;
  if n.king<>me then raise exception 'not_king'; end if;
  w:=game.war_of(nid); if w.id is not null then raise exception 'at_war'; end if;
  if act='land' then
    i:=cardinality(n.land); d:=(a->>'d')::int; if d=any(n.land) then return json_build_object('ok',true,'pts',n.pts); end if;
    if i>=8 or d is null or d not between 0 and 8 or d=4 then raise exception 'max'; end if;
    if d in(0,2,6,8) and not exists(select 1 from unnest(n.land) x where abs(x/3-d/3)+abs(x%3-d%3)=1) then raise exception 'not_near'; end if;
    c:=game.land_cost(i);
  elsif act='npc' then
    i:=n.npcx; if (a->>'have')::int is distinct from i then return json_build_object('ok',true,'pts',n.pts); end if; if i>=10 then raise exception 'max'; end if; c:=game.npc_cost(i);
  else raise exception 'bad_act'; end if;
  if n.gold<c[1] then raise exception 'no_gold'; end if; if n.pts<c[2] then raise exception 'no_pts'; end if;
  update game.nations set gold=gold-c[1], pts=pts-c[2], land=case when act='land' then land||d else land end, npcx=npcx+(act='npc')::int where id=nid returning * into n;
  return json_build_object('ok',true,'pts',n.pts,'gold',n.gold); end $$;

create function game.party_view(me uuid) returns json language sql stable security definer set search_path='' as $$
  select json_build_object('party',(select json_build_object('id',p.id,'leader',p.leader,'mem',(select json_agg(game.card(x.player) order by x.at) from game.pmem x where x.party=p.id),
     'wait',(select coalesce(json_agg(i.player),'[]') from game.pinv i where i.party=p.id and i.at>now()-interval '5 minutes')) from game.pmem m join game.party p on p.id=m.party where m.player=me),
   'inv',(select coalesce(json_agg(json_build_object('id',i.party,'who',i.src,'n',(select coalesce(nullif(name,''),'旅人') from game.players where id=i.src)) order by i.at desc),'[]') from game.pinv i where i.player=me and i.at>now()-interval '5 minutes')) $$;
create function public.tgj_party(k text, act text, who uuid default null) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=game.who(k); p uuid; l uuid; n int; begin
  perform pg_advisory_xact_lock(hashtext('tgj_party'));
  -- 離線半小時的人自動離隊；沒有人的隊伍收掉
  delete from game.pmem m using game.players x where x.id=m.player and x.seen_at<now()-interval '30 minutes';
  delete from game.pinv where at<now()-interval '5 minutes';
  delete from game.party q where not exists(select 1 from game.pmem m where m.party=q.id);
  update game.party q set leader=(select m.player from game.pmem m where m.party=q.id order by m.at limit 1) where not exists(select 1 from game.pmem m where m.party=q.id and m.player=q.leader);
  select m.party,q.leader into p,l from game.pmem m join game.party q on q.id=m.party where m.player=me;
  if act='get' then null;
  elsif act='invite' then
    if who is null or who=me or not exists(select 1 from game.players where id=who and seen_at>now()-interval '3 minutes') then raise exception 'no_one'; end if;
    if exists(select 1 from game.pmem where player=who) then raise exception 'in_party'; end if;
    if p is null then p:=gen_random_uuid(); insert into game.party(id,leader) values(p,me); insert into game.pmem(player,party) values(me,p); end if;
    select (select count(*) from game.pmem where party=p)+(select count(*) from game.pinv where party=p and player<>who) into n; if n>=4 then raise exception 'full'; end if;
    insert into game.pinv(party,player,src) values(p,who,me) on conflict(party,player) do update set at=now(), src=excluded.src;
  elsif act='yes' then
    delete from game.pinv where party=who and player=me; if not found then raise exception 'gone'; end if;
    if p is not null and p<>who then raise exception 'in_party'; end if; if (select count(*) from game.pmem where party=who)>=4 then raise exception 'full'; end if;
    insert into game.pmem(player,party) values(me,who) on conflict do nothing; delete from game.pinv where player=me;
  elsif act='no' then delete from game.pinv where party=who and player=me;
  elsif act='leave' then
    delete from game.pmem where player=me; if (select count(*) from game.pmem where party=p)<2 then delete from game.party where id=p; elsif l=me then update game.party set leader=(select player from game.pmem where party=p order by at limit 1) where id=p; end if;
  elsif act='kick' then
    if p is null or l<>me or who=me then raise exception 'no_right'; end if; delete from game.pmem where player=who and party=p; if (select count(*) from game.pmem where party=p)<2 then delete from game.party where id=p; end if;
  else raise exception 'bad_act'; end if;
  return game.party_view(me); end $$;

revoke all on function game.cap_of(game.nations), game.land_cost(int), game.npc_cost(int), game.party_view(uuid) from public, anon, authenticated;
do $$ declare r record; begin for r in select p.oid::regprocedure f from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in('tgj_nations','tgj_build_get','tgj_build_put','tgj_realm','tgj_party') loop
  execute format('revoke all on function %s from public, authenticated',r.f); execute format('grant execute on function %s to anon, authenticated',r.f); end loop; end $$;
