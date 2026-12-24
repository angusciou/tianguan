-- 公會與 PK 島。公會資金、倉庫由伺服器保管；每次捐獻、存放都帶編號，重送不會重複計算
create table game.guilds(id uuid primary key, name text not null unique, color text not null, land int not null default 0 check(land between 0 and 2), motto text not null default '',
  boss uuid not null references game.players on delete cascade, lv int not null default 1 check(lv between 1 and 5), fund int not null default 0 check(fund>=0), created_at timestamptz not null default now());
create table game.gmem(player uuid primary key references game.players on delete cascade, guild uuid not null references game.guilds on delete cascade,
  role text not null default 'm' check(role in('m','o','b')), given int not null default 0, at timestamptz not null default now());
create index on game.gmem(guild);
create table game.gapp(player uuid not null references game.players on delete cascade, guild uuid not null references game.guilds on delete cascade, at timestamptz not null default now(), primary key(player,guild));
create index on game.gapp(guild);
create table game.gmsg(id uuid primary key, guild uuid not null references game.guilds on delete cascade, player uuid not null references game.players on delete cascade, body text not null, at timestamptz not null default clock_timestamp());
create index on game.gmsg(guild,at desc);
create table game.gop(id uuid primary key, guild uuid not null references game.guilds on delete cascade, player uuid not null references game.players on delete cascade, kind text not null, amt int not null default 0, note text not null default '', at timestamptz not null default clock_timestamp());
create index on game.gop(guild,at desc);
create table game.gitem(id uuid primary key, guild uuid not null references game.guilds on delete cascade, src uuid not null references game.players on delete cascade, item jsonb not null, at timestamptz not null default clock_timestamp(),
  taker uuid references game.players on delete cascade, got boolean not null default false, taken_at timestamptz);
create index on game.gitem(guild) where taker is null;
create index on game.gitem(taker) where not got;
create table game.pk(player uuid primary key references game.players on delete cascade, k int not null default 0, d int not null default 0, pts int not null default 0, at timestamptz not null default now());
create table game.pk_log(killer uuid not null references game.players on delete cascade, victim uuid not null references game.players on delete cascade, at timestamptz not null default now());
create index on game.pk_log(killer,victim,at desc);
create index on game.pk_log(victim,at desc);
do $$ declare t text; begin foreach t in array array['guilds','gmem','gapp','gmsg','gop','gitem','pk','pk_log'] loop
  execute format('alter table game.%I enable row level security',t); execute format('revoke all on game.%I from public, anon, authenticated',t); end loop; end $$;

create function game.gcap(l int) returns int language sql immutable set search_path='' as $$ select 5+5*l $$;
create function game.gcost(l int) returns int language sql immutable set search_path='' as $$ select (array[2000,6000,15000,35000])[l] $$;
create function game.gview(me uuid) returns json language sql stable security definer set search_path='' as $$
  select json_build_object('id',g.id,'n',g.name,'c',g.color,'land',g.land,'motto',g.motto,'lv',g.lv,'fund',g.fund,'cap',game.gcap(g.lv),'room',10+10*g.lv,'cost',game.gcost(g.lv),'role',m.role,'given',m.given,
   'mem',(select json_agg(game.card(x.player)||jsonb_build_object('role',x.role,'given',x.given) order by case x.role when 'b' then 0 when 'o' then 1 else 2 end, x.given desc) from game.gmem x where x.guild=g.id),
   'app',case when m.role='m' then '[]'::json else (select coalesce(json_agg(game.card(x.player)-array['z','on','seen'] order by x.at),'[]') from game.gapp x where x.guild=g.id) end,
   'item',(select coalesce(json_agg(q order by q.at),'[]') from (select i.id,i.item,floor(extract(epoch from i.at)*1000) at,(select name from game.players where id=i.src) n from game.gitem i where i.guild=g.id and i.taker is null) q),
   'log',(select coalesce(json_agg(q order by q.at desc),'[]') from (select o.kind,o.amt,o.note,(select coalesce(nullif(name,''),'旅人') from game.players where id=o.player) n,floor(extract(epoch from o.at)*1000) at from game.gop o where o.guild=g.id order by o.at desc limit 20) q),
   'msg',(select coalesce(json_agg(q order by q.at),'[]') from (select s.id,s.player=me mine,(select coalesce(nullif(name,''),'旅人') from game.players where id=s.player) n,s.body,floor(extract(epoch from s.at)*1000) at from game.gmsg s where s.guild=g.id order by s.at desc limit 50) q))
  from game.gmem m join game.guilds g on g.id=m.guild where m.player=me $$;

create function public.tgj_guild(k text, act text, a jsonb default '{}') returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=game.who(k); m game.gmem; g game.guilds; w uuid; o uuid; n int; s text; r game.gitem; begin
  select * into m from game.gmem where player=me; if m.guild is not null then select * into g from game.guilds where id=m.guild for update; end if;
  if a?'who' then w:=(a->>'who')::uuid; end if; if a?'id' then o:=(a->>'id')::uuid; end if;
  if act='get' then null;
  elsif act='list' then
    return (select coalesce(json_agg(q),'[]') from (select x.id,x.name n,x.color c,x.motto,x.lv,(select count(*) from game.gmem where guild=x.id) num,game.gcap(x.lv) cap,(select coalesce(nullif(name,''),'旅人') from game.players where id=x.boss) boss,exists(select 1 from game.gapp where guild=x.id and player=me) wait from game.guilds x order by x.lv desc,num desc,x.created_at limit 60) q);
  elsif act='found' then
    if g.id is not null then if g.id=o then return game.gview(me); end if; raise exception 'has_guild'; end if;
    s:=btrim(coalesce(a->>'n','')); if o is null or length(s) not between 2 and 10 or coalesce(a->>'c','')!~'^#[0-9a-f]{6}$' or coalesce(a->>'land','')!~'^[0-2]$' then raise exception 'bad_guild'; end if;
    if exists(select 1 from game.guilds where name=s) then raise exception 'taken'; end if;
    if (select count(*) from game.guilds)>=300 then raise exception 'full'; end if;
    insert into game.guilds(id,name,color,land,motto,boss) values(o,s,a->>'c',(a->>'land')::int,left(btrim(coalesce(a->>'motto','')),60),me);
    insert into game.gmem(player,guild,role) values(me,o,'b'); delete from game.gapp where player=me;
  elsif act='join' then
    if g.id is not null then raise exception 'has_guild'; end if; if not exists(select 1 from game.guilds where id=o) then raise exception 'gone'; end if;
    if (select count(*) from game.gapp where player=me)>=5 then raise exception 'too_many'; end if;
    insert into game.gapp(player,guild) values(me,o) on conflict do nothing; return json_build_object('boss',(select json_agg(player) from game.gmem where guild=o and role<>'m'));
  elsif act='unjoin' then delete from game.gapp where player=me and guild=o; return null;
  elsif act='got' then update game.gitem set got=true where taker=me and id in(select (jsonb_array_elements_text(a->'ids'))::uuid); return null;
  elsif act='due' then return (select coalesce(json_agg(json_build_object('id',id,'item',item)),'[]') from game.gitem where taker=me and not got);
  elsif g.id is null then
    -- 已經入帳的捐獻或存放，重送時人可能已離開公會
    if act in('gold','put') and (exists(select 1 from game.gop where id=o and player=me) or exists(select 1 from game.gitem where id=o and src=me)) then return null; end if;
    raise exception 'no_guild';
  elsif act='gold' then
    if exists(select 1 from game.gop where id=o) then return game.gview(me); end if;
    if o is null or coalesce(a->>'amt','')!~'^[1-9][0-9]{0,5}$' then raise exception 'bad_amt'; end if; n:=(a->>'amt')::int;
    if g.fund+n>100000000 then raise exception 'full'; end if;
    insert into game.gop(id,guild,player,kind,amt) values(o,g.id,me,'gold',n); update game.guilds set fund=fund+n where id=g.id; update game.gmem set given=given+n where player=me;
  elsif act='up' then
    if m.role='m' then raise exception 'no_right'; end if; if g.lv>=5 then raise exception 'max'; end if; if coalesce((a->>'lv')::int,0)<>g.lv then return game.gview(me); end if;
    if g.fund<game.gcost(g.lv) then raise exception 'no_money'; end if;
    update game.guilds set fund=fund-game.gcost(g.lv), lv=lv+1 where id=g.id; insert into game.gop(id,guild,player,kind,amt) values(gen_random_uuid(),g.id,me,'up',g.lv+1);
  elsif act='put' then
    if exists(select 1 from game.gitem where id=o) then return game.gview(me); end if;
    if o is null or not game.good(a->'item') then raise exception 'bad_item'; end if;
    if (select count(*) from game.gitem where guild=g.id and taker is null)>=10+10*g.lv then raise exception 'full'; end if;
    delete from game.gitem where got and taken_at<now()-interval '7 days';
    insert into game.gitem(id,guild,src,item) values(o,g.id,me,a->'item');
  elsif act='take' then
    select * into r from game.gitem where id=o and guild=g.id for update; if r.id is null or r.taker is not null and r.taker<>me then raise exception 'gone'; end if;
    if r.taker is null then
      if m.role='m' and r.src<>me and (select count(*) from game.gitem where taker=me and src<>me and taken_at>now()-interval '1 day')>=5 then raise exception 'too_many'; end if;
      update game.gitem set taker=me, taken_at=now() where id=o;
      insert into game.gop(id,guild,player,kind,note) values(gen_random_uuid(),g.id,me,'take',left(coalesce(a->>'note',''),24));
    end if;
  elsif act='say' then
    if exists(select 1 from game.gmsg where id=o) then return game.gview(me); end if; s:=btrim(coalesce(a->>'body','')); if o is null or length(s) not between 1 and 100 then raise exception 'bad_msg'; end if;
    if (select count(*) from game.gmsg where player=me and at>now()-interval '1 minute')>=20 then raise exception 'too_fast'; end if;
    insert into game.gmsg(id,guild,player,body) values(o,g.id,me,s); delete from game.gmsg where guild=g.id and at<now()-interval '30 days';
  elsif act in('yes','no') then
    if m.role='m' then raise exception 'no_right'; end if; delete from game.gapp where player=w and guild=g.id; if not found then raise exception 'gone'; end if;
    if act='yes' then
      if exists(select 1 from game.gmem where player=w) then raise exception 'gone'; end if; if (select count(*) from game.gmem where guild=g.id)>=game.gcap(g.lv) then raise exception 'full'; end if;
      insert into game.gmem(player,guild) values(w,g.id); delete from game.gapp where player=w; insert into game.gop(id,guild,player,kind) values(gen_random_uuid(),g.id,w,'join');
    end if;
  elsif act='leave' then
    if m.role='b' then
      if (select count(*) from game.gmem where guild=g.id)>1 then raise exception 'boss'; end if; if exists(select 1 from game.gitem where guild=g.id and (taker is null or not got and taken_at>now()-interval '7 days')) then raise exception 'not_empty'; end if;
      delete from game.guilds where id=g.id;
    else delete from game.gmem where player=me; insert into game.gop(id,guild,player,kind) values(gen_random_uuid(),g.id,me,'leave'); end if; return null;
  elsif act='kick' then
    if m.role='m' or w=me then raise exception 'no_right'; end if; delete from game.gmem where player=w and guild=g.id and (m.role='b' and role<>'b' or role='m'); if not found then raise exception 'no_right'; end if;
    insert into game.gop(id,guild,player,kind) values(gen_random_uuid(),g.id,w,'kick');
  elsif act='role' then
    if m.role<>'b' or w=me or coalesce(a->>'role','') not in('m','o','b') then raise exception 'no_right'; end if;
    update game.gmem set role=a->>'role' where player=w and guild=g.id; if not found then raise exception 'gone'; end if;
    if a->>'role'='b' then update game.gmem set role='o' where player=me; update game.guilds set boss=w where id=g.id; end if;
  elsif act='set' then
    if m.role='m' then raise exception 'no_right'; end if;
    update game.guilds set motto=left(btrim(coalesce(a->>'motto',motto)),60), color=case when coalesce(a->>'c','')~'^#[0-9a-f]{6}$' then a->>'c' else color end, land=case when coalesce(a->>'land','')~'^[0-2]$' then (a->>'land')::int else land end where id=g.id;
  else raise exception 'bad_act'; end if;
  return game.gview(me); end $$;

-- 被打倒的人回報，打倒人的無法自己灌分；同一對玩家十分鐘只算一次
create function public.tgj_pk(k text, act text default 'top', who uuid default null) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=game.who(k); v int; begin
  if act='down' and who is not null and who<>me and exists(select 1 from game.players where id=who and seen_at>now()-interval '5 minutes') then
    perform pg_advisory_xact_lock(hashtext('pk'||me::text));
    if not exists(select 1 from game.pk_log where killer=who and victim=me and at>now()-interval '10 minutes') and (select count(*) from game.pk_log where victim=me and at>now()-interval '1 hour')<20 then
      select case when p.d>=0 and p.pts>=20 then 3 else 2 end into v from game.pk p where p.player=me;
      insert into game.pk_log(killer,victim) values(who,me); delete from game.pk_log where at<now()-interval '7 days';
      insert into game.pk as p(player,k,pts) values(who,1,coalesce(v,2)) on conflict(player) do update set k=p.k+1, pts=p.pts+excluded.pts, at=now();
      insert into game.pk as p(player,d) values(me,1) on conflict(player) do update set d=p.d+1, pts=greatest(0,p.pts-1), at=now();
      return json_build_object('ok',true);
    end if; return json_build_object('ok',false);
  end if;
  return json_build_object('top',(select coalesce(json_agg(q),'[]') from (select game.card(p.player)-array['z','on','seen'] c,p.k,p.d,p.pts,(select g.name from game.gmem x join game.guilds g on g.id=x.guild where x.player=p.player) g,p.player=me mine from game.pk p where p.k>0 order by p.pts desc,p.k desc,p.d limit 20) q),
   'me',(select json_build_object('k',p.k,'d',p.d,'pts',p.pts,'rank',(select count(*)+1 from game.pk z where z.pts>p.pts)) from game.pk p where p.player=me)); end $$;

revoke all on function game.gcap(int), game.gcost(int), game.gview(uuid) from public, anon, authenticated;
do $$ declare r record; begin for r in select p.oid::regprocedure f from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in('tgj_guild','tgj_pk') loop
  execute format('revoke all on function %s from public, authenticated',r.f); execute format('grant execute on function %s to anon, authenticated',r.f); end loop; end $$;
