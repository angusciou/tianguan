-- 帳號密碼登入。players.secret 是登入憑證：每次登入都換新，所以同一個帳號一次只有一台裝置能用
create table game.accounts(
  player uuid primary key references game.players on delete cascade,
  acc text not null unique, pw text not null,
  fails int not null default 0, lock_until timestamptz, created_at timestamptz not null default now());
alter table game.accounts enable row level security;
revoke all on game.accounts from public, anon, authenticated;

create function game.session(p uuid) returns json language sql stable security definer set search_path='' as $$
  select json_build_object('id',x.id,'hero',x.hero,'nation',(select nation from game.members where player=x.id),'acc',(select acc from game.accounts where player=x.id)) from game.players x where x.id=p $$;
create function game.check_acc(a text, pw text) returns void language plpgsql immutable set search_path='' as $$ begin
  if a is null or a !~ '^[a-z0-9_]{4,16}$' then raise exception 'bad_acc'; end if;
  if pw is null or length(pw)<8 or octet_length(pw)>72 then raise exception 'bad_pw'; end if; end $$;
revoke all on function game.session(uuid), game.check_acc(text,text) from public, anon, authenticated;

-- 用憑證續玩。mk 只為了相容舊網頁，已不再建立帳號
create or replace function public.tgj_login(k text, mk boolean default true) returns json language plpgsql security definer set search_path='' as $$
declare r uuid; begin
  update game.players set seen_at=now() where secret=extensions.digest(k,'sha256') returning id into r;
  if r is null then return null; end if; return game.session(r); end $$;

create function public.tgj_acc_free(acc text) returns boolean language sql stable security definer set search_path='' as $$
  select not exists(select 1 from game.accounts x where x.acc=lower(btrim($1))) $$;

-- 註冊：k 已有角色就替它綁定帳號；否則連同建好的角色一起建立，不會有空帳號
create function public.tgj_register(k text, acc text, pw text, data jsonb default null) returns json language plpgsql security definer set search_path='' as $$
declare a text:=lower(btrim(acc)); r uuid; begin
  perform game.check_acc(a,pw);
  if k is null or length(k) not between 24 and 80 then raise exception 'bad_key'; end if;
  if exists(select 1 from game.accounts x where x.acc=a) then return json_build_object('err','taken'); end if;
  select id into r from game.players where secret=extensions.digest(k,'sha256');
  if r is null then
    if data is null or jsonb_typeof(data)<>'object' or length(data::text)>14000 then raise exception 'bad_save'; end if;
    if (select count(*) from game.players)>=4000 then raise exception 'full'; end if;
    insert into game.players(secret,hero,name) values(extensions.digest(k,'sha256'),data,left(coalesce(data->>'n',''),12)) returning id into r;
  elsif exists(select 1 from game.accounts x where x.player=r) then raise exception 'has_acc'; end if;
  insert into game.accounts(player,acc,pw) values(r,a,extensions.crypt(pw,extensions.gen_salt('bf',10)));
  return game.session(r);
  exception when unique_violation then return json_build_object('err','taken'); end $$;

-- 登入：錯 8 次鎖 5 分鐘。失敗用回傳值表示，次數才不會被回復
create function public.tgj_signin(acc text, pw text, k text) returns json language plpgsql security definer set search_path='' as $$
declare a game.accounts; begin
  if k is null or length(k) not between 24 and 80 or octet_length(coalesce(pw,''))>200 then raise exception 'bad_key'; end if;
  select * into a from game.accounts x where x.acc=lower(btrim($1)) for update;
  if a.player is null then perform extensions.crypt(coalesce(pw,''),extensions.gen_salt('bf',10)); return json_build_object('err','bad'); end if;
  if a.lock_until>now() then return json_build_object('err','lock'); end if;
  if a.pw is distinct from extensions.crypt(coalesce($2,''),a.pw) then
    update game.accounts set fails=case when a.fails>=7 then 0 else a.fails+1 end, lock_until=case when a.fails>=7 then now()+interval '5 minutes' end where player=a.player;
    return json_build_object('err','bad'); end if;
  update game.accounts set fails=0, lock_until=null where player=a.player;
  update game.players set secret=extensions.digest(k,'sha256'), seen_at=now() where id=a.player;
  return game.session(a.player); end $$;

create function public.tgj_password(k text, old text, pw text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=game.who(k); a game.accounts; begin
  select * into a from game.accounts where player=me for update; if a.player is null then raise exception 'no_acc'; end if;
  perform game.check_acc(a.acc,$3);
  if a.lock_until>now() then return json_build_object('err','lock'); end if;
  if a.pw is distinct from extensions.crypt(coalesce(old,''),a.pw) then
    update game.accounts set fails=case when a.fails>=7 then 0 else a.fails+1 end, lock_until=case when a.fails>=7 then now()+interval '5 minutes' end where player=me;
    return json_build_object('err','bad'); end if;
  update game.accounts set pw=extensions.crypt($3,extensions.gen_salt('bf',10)), fails=0, lock_until=null where player=me; return json_build_object('ok',true); end $$;

create function public.tgj_signout(k text) returns void language plpgsql security definer set search_path='' as $$
declare me uuid:=game.who(k); begin if exists(select 1 from game.accounts where player=me) then update game.players set secret=extensions.gen_random_bytes(32) where id=me; end if; end $$;

do $$ declare r record; begin for r in select p.oid::regprocedure f from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in('tgj_login','tgj_acc_free','tgj_register','tgj_signin','tgj_password','tgj_signout') loop
  execute format('revoke all on function %s from public, authenticated',r.f); execute format('grant execute on function %s to anon, authenticated',r.f); end loop; end $$;
notify pgrst, 'reload schema';
