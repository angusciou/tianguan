-- 旗幟：48×32 格、16 色。前 96 字是色盤，後 1536 字是每一格的顏色編號；空字串代表用預設旗
create table game.flags(id text primary key, nation text unique references game.nations on delete cascade, guild uuid unique references game.guilds on delete cascade,
 d text not null check(d='' or (length(d)=1632 and d!~'[^0-9a-f]')), v bigint not null, by_id uuid references game.players on delete set null, at timestamptz not null default now(), check((nation is null)<>(guild is null)));
alter table game.flags enable row level security;
revoke all on game.flags from public, anon, authenticated;
create index flags_v on game.flags(v);
create index flags_by on game.flags(by_id);
create sequence game.flag_v;
revoke all on sequence game.flag_v from public, anon, authenticated;
-- 只給 v0 之後改過的旗幟，沒有變動時回傳空清單
create function public.tgj_flags(v0 bigint default 0) returns json language sql stable security definer set search_path='' as $$
  select json_build_object('v',coalesce(max(v),v0),'f',coalesce(json_agg(json_build_array(id,v,d) order by v),'[]')) from (select id,v,d from game.flags where v>v0 order by v limit 150) q $$;
-- 國王可以換國旗；會長和幹部可以換公會旗。d 為 null 代表恢復預設
create function public.tgj_flag(k text, fid text, d text) returns bigint language plpgsql security definer set search_path='' as $$
declare me uuid:=game.who(k); g uuid; n text; x bigint; begin
  d:=coalesce(d,''); if d<>'' and (length(d)<>1632 or d~'[^0-9a-f]') then raise exception 'bad_flag'; end if;
  if fid~'^g:[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' then g:=substr(fid,3)::uuid; perform 1 from game.gmem where guild=g and player=me and role in('b','o');
  else n:=fid; perform 1 from game.nations where id=n and king=me; end if;
  if not found then raise exception 'no_right'; end if;
  perform pg_advisory_xact_lock(7234501);
  if exists(select 1 from game.flags f where f.id=fid and f.at>now()-interval '5 seconds') then raise exception 'too_fast'; end if;
  x:=nextval('game.flag_v');
  insert into game.flags as f(id,nation,guild,d,v,by_id) values(fid,n,g,tgj_flag.d,x,me) on conflict(id) do update set d=excluded.d,v=x,by_id=me,at=now();
  return x; end $$;
revoke all on function public.tgj_flags(bigint) from public, authenticated;
revoke all on function public.tgj_flag(text,text,text) from public, authenticated;
grant execute on function public.tgj_flags(bigint), public.tgj_flag(text,text,text) to anon, authenticated;
