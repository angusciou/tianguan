-- 好友、密語、信件、面對面交易。即時通知只送「有新消息」，內容一律憑登入憑證向資料庫讀取
create table game.friends(a uuid not null references game.players on delete cascade, b uuid not null references game.players on delete cascade,
  st text not null default 'wait' check(st in('wait','ok','no')), at timestamptz not null default now(), primary key(a,b), check(a<>b));
create unique index on game.friends(least(a,b),greatest(a,b));
create index on game.friends(b);
create table game.msgs(id uuid primary key, src uuid not null references game.players on delete cascade, dst uuid not null references game.players on delete cascade,
  kind text not null check(kind in('pm','mail')), title text not null default '', body text not null, seen boolean not null default false, at timestamptz not null default clock_timestamp());
create index on game.msgs(dst,kind,at desc);
create index on game.msgs(src,at desc);
-- 交易：雙方按下確定前，各自的客戶端先把物品收進保管格並存檔；兩邊都確定才成交，各領一次對方的東西
create table game.deals(id uuid primary key, a uuid not null references game.players on delete cascade, b uuid not null references game.players on delete cascade,
  st text not null default 'ask' check(st in('ask','open','done','off')), ia jsonb not null default '{"g":0,"it":[]}', ib jsonb not null default '{"g":0,"it":[]}',
  oka boolean not null default false, okb boolean not null default false, ga boolean not null default false, gb boolean not null default false,
  rev int not null default 0, at timestamptz not null default now(), check(a<>b));
create index on game.deals(a,at desc);
create index on game.deals(b,at desc);
alter table game.friends enable row level security; alter table game.msgs enable row level security; alter table game.deals enable row level security;
revoke all on game.friends, game.msgs, game.deals from public, anon, authenticated;

create function game.card(p uuid) returns jsonb language sql stable security definer set search_path='' as $$
  select jsonb_build_object('id',x.id,'n',coalesce(nullif(x.name,''),'旅人'),'l',x.hero->'l','c',x.hero->'c','c2',x.hero->'c2','s',x.hero->'s','z',x.hero->'z','nat',(select n.name from game.members m join game.nations n on n.id=m.nation where m.player=x.id),
    'on',x.seen_at>now()-interval '110 seconds','seen',floor(extract(epoch from x.seen_at)*1000)) from game.players x where x.id=p $$;
create function game.pals(p uuid, q uuid) returns boolean language sql stable security definer set search_path='' as $$
  select exists(select 1 from game.friends where st='ok' and (a=p and b=q or a=q and b=p)) $$;
create function game.good_offer(o jsonb) returns boolean language plpgsql immutable set search_path='' as $$ declare i jsonb; begin
  if o is null or jsonb_typeof(o)<>'object' or o - array['g','it']<>'{}' or coalesce(o->>'g','')!~'^[0-9]{1,7}$' or (o->>'g')::int>1000000 or coalesce(jsonb_typeof(o->'it'),'')<>'array' or jsonb_array_length(o->'it')>6 then return false; end if;
  for i in select * from jsonb_array_elements(o->'it') loop if not game.good(i) then return false; end if; end loop; return true; end $$;
create function game.deal_view(d game.deals, me uuid) returns jsonb language sql stable security definer set search_path='' as $$
  select case when d.id is null then null else jsonb_build_object('id',d.id,'st',d.st,'from',d.a=me,'who',case when d.a=me then d.b else d.a end,'n',(select coalesce(nullif(name,''),'旅人') from game.players where id=case when d.a=me then d.b else d.a end),
    'mine',case when d.a=me then d.ia else d.ib end,'his',case when d.a=me then d.ib else d.ia end,'ok',case when d.a=me then d.oka else d.okb end,'hisok',case when d.a=me then d.okb else d.oka end,'got',case when d.a=me then d.ga else d.gb end,'rev',d.rev) end $$;

-- 總覽：同時當作上線回報
create function public.tgj_social(k text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=game.who(k); begin
  update game.deals set st='off' where st in('ask','open') and (a=me or b=me) and at<now()-interval '3 minutes';
  return json_build_object(
   'fr',(select coalesce(json_agg(c order by (c->>'on')::boolean desc,(c->>'seen')::bigint desc),'[]') from (select game.card(f.o)||jsonb_build_object('un',(select count(*) from game.msgs m where m.dst=me and m.src=f.o and m.kind='pm' and not m.seen)) c from (select case when a=me then b else a end o from game.friends where st='ok' and (a=me or b=me)) f) x),
   'rq',(select coalesce(json_agg(game.card(a)-array['z','on','seen'] order by at desc),'[]') from game.friends where b=me and st='wait'),
   'wait',(select coalesce(json_agg(b),'[]') from game.friends where a=me and st<>'ok'),
   'pm',(select coalesce(json_agg(x order by x.at),'[]') from (select m.id,m.src who,p.name n,m.body,floor(extract(epoch from m.at)*1000) at from game.msgs m join game.players p on p.id=m.src where m.dst=me and m.kind='pm' and not m.seen order by m.at desc limit 10) x),
   'mail',(select count(*) from game.msgs where dst=me and kind='mail' and not seen),
   'deal',(select game.deal_view(d,me) from game.deals d where (d.a=me or d.b=me) and d.st in('ask','open') order by d.at desc limit 1),
   'due',(select coalesce(json_agg(game.deal_view(d,me)),'[]') from game.deals d where d.st='done' and (d.a=me and not d.ga or d.b=me and not d.gb))); end $$;

create function public.tgj_find(k text, q text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=game.who(k); s text:=btrim(coalesce(q,'')); begin if s='' then return '[]'; end if;
  return (select coalesce(json_agg(game.card(x.id)-array['z','on','seen']),'[]') from (select p.id from game.players p where p.name=s and p.id<>me order by p.seen_at desc limit 8) x); end $$;

create function public.tgj_friend(k text, act text, who uuid) returns text language plpgsql security definer set search_path='' as $$
declare me uuid:=game.who(k); f game.friends; begin
  if who is null or who=me or not exists(select 1 from game.players where id=who) then raise exception 'no_one'; end if;
  perform pg_advisory_xact_lock(hashtext(least(me,who)::text||greatest(me,who)::text));
  select * into f from game.friends x where x.a=me and x.b=who or x.a=who and x.b=me;
  if act='add' then
    if f.st='ok' then return 'ok'; end if;
    if (select count(*) from game.friends x where (x.a=me or x.b=me) and x.st='ok' or x.a=me and x.st='wait')>=100 then raise exception 'too_many'; end if;
    if f.a is null then insert into game.friends(a,b) values(me,who); return 'sent'; end if;
    if f.b=me then update game.friends set st='ok', at=now() where a=who and b=me; return 'ok'; end if;
    if f.st='no' and f.at<now()-interval '7 days' then update game.friends set st='wait', at=now() where a=me and b=who; end if; return 'sent';
  elsif act='yes' then update game.friends set st='ok', at=now() where a=who and b=me and st='wait'; if not found and f.st is distinct from 'ok' then raise exception 'gone'; end if; return 'ok';
  elsif act='no' then update game.friends set st='no', at=now() where a=who and b=me and st='wait'; return 'no';
  elsif act='del' then delete from game.friends where st='ok' and (a=me and b=who or a=who and b=me); return 'del'; end if;
  raise exception 'bad_act'; end $$;

create function public.tgj_msg(k text, mid uuid, who uuid, kind text, body text, title text default '') returns void language plpgsql security definer set search_path='' as $$
declare me uuid:=game.who(k); s text:=btrim(coalesce(body,'')); begin
  if exists(select 1 from game.msgs m where m.id=mid) then return; end if;
  if kind is null or kind not in('pm','mail') or s='' or length(s)>(case kind when 'pm' then 100 else 500 end) then raise exception 'bad_msg'; end if;
  if not game.pals(me,who) then raise exception 'not_friend'; end if;
  if (select count(*) from game.msgs m where m.src=me and m.at>now()-interval '1 minute')>=20 then raise exception 'too_fast'; end if;
  if kind='mail' and (select count(*) from game.msgs m where m.dst=who and m.kind='mail')>=100 then raise exception 'full'; end if;
  delete from game.msgs m where m.dst=who and m.kind='pm' and m.at<now()-interval '30 days';
  insert into game.msgs(id,src,dst,kind,title,body) values(mid,me,who,kind,case kind when 'mail' then left(btrim(coalesce(title,'')),20) else '' end,s); end $$;

create function public.tgj_chat(k text, who uuid) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=game.who(k); begin
  update game.msgs m set seen=true where m.dst=me and m.src=who and m.kind='pm' and not m.seen;
  return (select coalesce(json_agg(x order by x.at),'[]') from (select m.id,m.src=me mine,m.body,floor(extract(epoch from m.at)*1000) at from game.msgs m where m.kind='pm' and (m.dst=me and m.src=who or m.src=me and m.dst=who) order by m.at desc limit 50) x); end $$;

create function public.tgj_mail(k text, act text default 'list', mid uuid default null) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=game.who(k); begin
  if act='read' then update game.msgs set seen=true where id=mid and dst=me and kind='mail';
  elsif act='del' then delete from game.msgs where id=mid and dst=me and kind='mail'; end if;
  return (select coalesce(json_agg(x order by x.at desc),'[]') from (select m.id,m.src who,coalesce(nullif(p.name,''),'旅人') n,m.title,m.body,m.seen,floor(extract(epoch from m.at)*1000) at from game.msgs m join game.players p on p.id=m.src where m.dst=me and m.kind='mail' order by m.at desc limit 100) x); end $$;

create function public.tgj_deal(k text, act text, did uuid, who uuid default null, offer jsonb default null, rv int default null) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=game.who(k); d game.deals; begin
  if act='ask' then
    perform pg_advisory_xact_lock(hashtext('tgj_deal'));
    update game.deals set st='off' where st in('ask','open') and at<now()-interval '3 minutes';
    delete from game.deals where at<now()-interval '7 days' and (st='off' or ga and gb);
    select * into d from game.deals where id=did;
    if d.id is null then
      if who is null or who=me or not exists(select 1 from game.players where id=who and seen_at>now()-interval '3 minutes') then raise exception 'no_one'; end if;
      if exists(select 1 from game.deals where st in('ask','open') and (a in(me,who) or b in(me,who))) then raise exception 'busy'; end if;
      insert into game.deals(id,a,b) values(did,me,who) returning * into d;
    elsif d.a<>me then raise exception 'gone'; end if;
    return game.deal_view(d,me);
  end if;
  select * into d from game.deals where id=did and (a=me or b=me) for update;
  if d.id is null then return null; end if;
  if d.st in('ask','open') and d.at<now()-interval '3 minutes' then d.st:='off'; end if;
  if act='yes' and d.st='ask' and d.b=me then d.st:='open';
  elsif act='off' and d.st in('ask','open') then d.st:='off';
  elsif act='got' and d.st='done' then if d.a=me then d.ga:=true; else d.gb:=true; end if;
  elsif act='put' and d.st='open' then
    if not game.good_offer(offer) then raise exception 'bad_trade'; end if;
    if d.a=me then d.ia:=offer; else d.ib:=offer; end if; d.oka:=false; d.okb:=false; d.rev:=d.rev+1;
  elsif act='un' and d.st='open' then
    if d.a=me then d.oka:=false; else d.okb:=false; end if; d.rev:=d.rev+1;
  elsif act='ok' and d.st='open' then
    if rv is distinct from d.rev then raise exception 'changed'; end if;
    if d.ia->>'g'='0' and d.ib->>'g'='0' and d.ia->'it'='[]' and d.ib->'it'='[]' then raise exception 'bad_trade'; end if;
    if d.a=me then d.oka:=true; else d.okb:=true; end if; if d.oka and d.okb then d.st:='done'; end if;
  end if;
  if d.st<>'done' or act in('ok','got') then d.at:=now(); end if;
  update game.deals set st=d.st,ia=d.ia,ib=d.ib,oka=d.oka,okb=d.okb,ga=d.ga,gb=d.gb,rev=d.rev,at=d.at where id=did;
  return game.deal_view(d,me); end $$;

revoke all on function game.card(uuid), game.pals(uuid,uuid), game.good_offer(jsonb), game.deal_view(game.deals,uuid) from public, anon, authenticated;
do $$ declare r record; begin for r in select p.oid::regprocedure f from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in('tgj_social','tgj_find','tgj_friend','tgj_msg','tgj_chat','tgj_mail','tgj_deal') loop
  execute format('revoke all on function %s from public, authenticated',r.f); execute format('grant execute on function %s to anon, authenticated',r.f); end loop; end $$;
