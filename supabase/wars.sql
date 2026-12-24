-- NPC 獨立名額（任務之國為其他國家的 3 倍）與國家戰爭：戰時 NPC 轉為守軍
create or replace function game.cap(spec text, pts int) returns int[] language sql immutable set search_path='' as $$
  with l as (select 1+(pts>=150)::int+(pts>=600)::int+(pts>=2000)::int+(pts>=6000)::int as v)
  select case when spec='quest' then array[100+50*v, 4+v, 40+10*v, 3*(4+2*v)] else array[8+4*v, 0, 2, 4+2*v] end from l $$;
alter table game.builds add column npc int not null default 0;
update game.builds b set npc=c.x, n=b.n-c.x from (select nation,author,(select count(*) from jsonb_array_elements(doc->'o') e where e->>'k'='npc')::int x from game.builds) c where c.nation=b.nation and c.author=b.author;

create table game.wars(
  id bigint generated always as identity primary key,
  a text not null references game.nations on delete cascade, d text not null references game.nations on delete cascade,
  st timestamptz not null, en timestamptz not null, win text, ended_at timestamptz,
  down jsonb not null default '{}', last jsonb not null default '{}');
create index on game.wars(a); create index on game.wars(d);
alter table game.wars enable row level security;
revoke all on game.wars from public, anon, authenticated;
-- 某國目前的戰爭（含備戰）
create function game.war_of(nid text) returns game.wars language sql stable set search_path='' as $$
  select * from game.wars w where (w.a=nid or w.d=nid) and w.win is null and w.en>now() order by w.id desc limit 1 $$;

create or replace function public.tgj_nations() returns json language sql stable security definer set search_path='' as $$
  select coalesce(json_object_agg(n.id,json_build_object('n',n.name,'spec',n.spec,'cul',n.cul,'color',n.color,'motto',n.motto,'pts',n.pts,'gold',n.gold,'tax',n.tax,'open',n.open_build,
   'qs',(select coalesce(sum(b.q),0) from game.builds b where b.nation=n.id),
   'war',(select json_build_object('id',w.id,'foe',case when w.a=n.id then w.d else w.a end,'st',extract(epoch from w.st-now()),'en',extract(epoch from w.en-now()),
      'down',(select coalesce(json_object_agg(e.key,extract(epoch from now())-e.value::numeric),'{}') from jsonb_each_text(w.down->n.id) e)) from game.war_of(n.id) w where w.id is not null),
   'last',(select json_build_object('id',w.id,'foe',case when w.a=n.id then w.d else w.a end,'win',w.win) from game.wars w where (w.a=n.id or w.d=n.id) and w.win is not null and w.ended_at>now()-interval '1 day' order by w.id desc limit 1),
   'at',extract(epoch from n.created_at)*1000,'king',json_build_object('id',n.king,'n',(select name from game.players where id=n.king)),
   'm',(select coalesce(json_agg(json_build_object('id',m.player,'n',p.name) order by m.at),'[]') from game.members m join game.players p on p.id=m.player where m.nation=n.id))),'{}') from game.nations n $$;

create or replace function public.tgj_build_put(k text, nid text, d jsonb) returns void language plpgsql security definer set search_path='' as $$
declare me uuid:=game.who(k); n game.nations; c int[]; o int; q int; m int; w game.wars; begin
  select * into n from game.nations where id=nid for update;
  if n.id is null or not exists(select 1 from game.members where player=me and nation=nid) or not(n.king=me or n.open_build) then raise exception 'not_allowed'; end if;
  w:=game.war_of(nid); if w.id is not null and w.st<=now() then raise exception 'at_war'; end if;
  if jsonb_typeof(d->'o')<>'array' or jsonb_typeof(d->'q')<>'array' or length(d::text)>150000 then raise exception 'bad_build'; end if;
  if exists(select 1 from jsonb_array_elements(d->'o') e where coalesce(e->>'k','') not in('npc','chest','sign','mob','prop','door') or coalesce(e->>'i','')!~'^[a-z0-9]{1,8}$' or coalesce(e->>'x','')!~'^[0-9]{1,2}$' or coalesce(e->>'y','')!~'^[0-9]{1,2}$' or length(e::text)>1200)
   or exists(select 1 from jsonb_array_elements(d->'q') e where length(e::text)>9000 or coalesce(e->>'i','')!~'^[a-z0-9]{1,8}$' or coalesce(e->>'g','0')!~'^[0-9]{1,3}$') then raise exception 'bad_build'; end if;
  select count(*) filter(where e->>'k'='npc') into m from jsonb_array_elements(d->'o') e;
  o:=jsonb_array_length(d->'o')-m; q:=jsonb_array_length(d->'q'); c:=game.cap(n.spec,n.pts);
  if o+(select coalesce(sum(b.n),0) from game.builds b where b.nation=nid and b.author<>me)>c[1] or q+(select coalesce(sum(b.q),0) from game.builds b where b.nation=nid and b.author<>me)>c[3]
   or m+(select coalesce(sum(b.npc),0) from game.builds b where b.nation=nid and b.author<>me)>c[4] then raise exception 'cap'; end if;
  insert into game.builds(nation,author,doc,n,q,npc) values(nid,me,jsonb_build_object('o',d->'o','q',d->'q'),o,q,m)
   on conflict(nation,author) do update set doc=excluded.doc,n=excluded.n,q=excluded.q,npc=excluded.npc,updated_at=now(); end $$;

-- 宣戰、擊倒守軍、攻破王城。守軍倒下 10 分鐘後重整；戰果有上限，國家不會因戰敗消失
create function public.tgj_war(k text, nid text, act text, a jsonb default '{}') returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=game.who(k); n game.nations; f game.nations; w game.wars; key text; loot int; begin
  if not exists(select 1 from game.members where player=me and nation=nid) then raise exception 'not_member'; end if;
  if act='declare' then
    perform 1 from game.nations where id in(nid,a->>'t') order by id for update;
    select * into n from game.nations where id=nid; select * into f from game.nations where id=a->>'t';
    if n.king<>me then raise exception 'not_king'; end if;
    if f.id is null or f.id=nid then raise exception 'no_nation'; end if;
    if n.spec='quest' or f.spec='quest' then raise exception 'neutral'; end if;
    if n.pts<60 or f.pts<60 then raise exception 'too_small'; end if;
    if (game.war_of(nid)).id is not null or (game.war_of(f.id)).id is not null then raise exception 'busy'; end if;
    if exists(select 1 from game.wars x where (x.a=f.id or x.d=f.id) and coalesce(x.ended_at,x.en)>now()-interval '1 day') then raise exception 'truce'; end if;
    if n.gold<100 then raise exception 'no_gold'; end if;
    update game.nations set gold=gold-100 where id=nid;
    insert into game.wars(a,d,st,en) values(nid,f.id,now()+interval '10 minutes',now()+interval '1 day'); return json_build_object('ok',true);
  end if;
  w:=game.war_of(nid); if w.id is null then raise exception 'no_war'; end if;
  select * into w from game.wars where id=w.id for update;
  if w.win is not null or w.st>now() then raise exception 'no_war'; end if;
  select * into f from game.nations where id=case when w.a=nid then w.d else w.a end;
  if coalesce((w.last->>(me::text))::numeric,0)>extract(epoch from now())-2 then raise exception 'too_fast'; end if;
  if act='fell' then
    key:=a->>'o';
    if not exists(select 1 from game.builds b, jsonb_array_elements(b.doc->'o') e where b.nation=f.id and e->>'k'='npc' and left(b.author::text,8)||(e->>'i')=key) then raise exception 'no_guard'; end if;
    update game.wars set down=jsonb_set(down,array[f.id],coalesce(down->f.id,'{}')||jsonb_build_object(key,extract(epoch from now()))), last=last||jsonb_build_object(me::text,extract(epoch from now())) where id=w.id;
    return json_build_object('ok',true);
  elsif act='breach' then
    if exists(select 1 from game.builds b, jsonb_array_elements(b.doc->'o') e where b.nation=f.id and e->>'k'='npc' and coalesce((w.down->f.id->>(left(b.author::text,8)||(e->>'i')))::numeric,0)<extract(epoch from now())-600) then raise exception 'guarded'; end if;
    loot:=least(f.gold/5,500);
    perform 1 from game.nations where id in(nid,f.id) order by id for update;
    update game.nations set gold=gold-loot, pts=greatest(pts-30,0) where id=f.id;
    update game.nations set gold=least(gold+loot,10000000), pts=least(pts+50,1000000) where id=nid;
    update game.wars set win=nid, ended_at=now() where id=w.id;
    return json_build_object('ok',true,'loot',loot);
  end if; raise exception 'bad_act'; end $$;
revoke all on function game.cap(text,int), game.war_of(text) from public, anon, authenticated;
revoke all on function public.tgj_war(text,text,text,jsonb) from public, authenticated;
grant execute on function public.tgj_war(text,text,text,jsonb) to anon, authenticated;
