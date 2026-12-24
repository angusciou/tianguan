-- 天冠銀行：餘額由資料庫保管。每筆操作帶編號，重送不會重複入帳
create table game.bank(player uuid primary key references game.players on delete cascade, acc text not null unique, bal bigint not null default 0 check(bal between 0 and 100000000), created_at timestamptz not null default now());
create table game.bank_log(id uuid primary key, player uuid not null references game.players on delete cascade, kind text not null, amt bigint not null, peer text, note text not null default '', at timestamptz not null default clock_timestamp());
create index on game.bank_log(player,at desc);
alter table game.bank enable row level security; alter table game.bank_log enable row level security;
revoke all on game.bank, game.bank_log from public, anon, authenticated;
create function public.tgj_bank(k text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=game.who(k); b game.bank; begin
  select * into b from game.bank where player=me;
  if b.player is null then
    for i in 1..8 loop
      insert into game.bank(player,acc) values(me,(10000000+floor(random()*90000000))::bigint::text) on conflict do nothing;
      select * into b from game.bank where player=me; exit when b.player is not null;
    end loop;
  end if;
  return json_build_object('acc',b.acc,'bal',b.bal,'log',(select coalesce(json_agg(x),'[]') from (select kind,amt,peer,note,floor(extract(epoch from at)*1000) at from game.bank_log where player=me order by bank_log.at desc limit 20) x)); end $$;
create function public.tgj_bank_who(k text, a text) returns text language plpgsql security definer set search_path='' as $$
declare me uuid:=game.who(k); begin return (select coalesce(nullif(p.name,''),'旅人') from game.bank b join game.players p on p.id=b.player where b.acc=a and b.player<>me); end $$;
create function public.tgj_bank_op(k text, op uuid, act text, amt bigint, dest text default null, note text default '') returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=game.who(k); him uuid; v bigint; n text:=left(btrim(coalesce(note,'')),20); begin
  if amt is null or amt not between 1 and 1000000 then raise exception 'bad_amt'; end if;
  if act='send' then select player into him from game.bank where acc=dest; if him is null then raise exception 'no_acc'; end if; if him=me then raise exception 'self'; end if; end if;
  perform 1 from game.bank where player in(me,him) order by player for update;
  if exists(select 1 from game.bank_log where id=op) then return json_build_object('ok',true,'dup',true); end if;
  select bal into v from game.bank where player=me; if v is null then raise exception 'no_acc'; end if;
  if act='dep' then
    if v+amt>100000000 then raise exception 'full'; end if;
    update game.bank set bal=bal+amt where player=me; insert into game.bank_log(id,player,kind,amt) values(op,me,'dep',amt);
  elsif act='wd' then
    if v<amt then raise exception 'no_money'; end if;
    update game.bank set bal=bal-amt where player=me; insert into game.bank_log(id,player,kind,amt) values(op,me,'wd',amt);
  elsif act='send' then
    if v<amt then raise exception 'no_money'; end if;
    if (select bal from game.bank where player=him)+amt>100000000 then raise exception 'full'; end if;
    update game.bank set bal=bal-amt where player=me; update game.bank set bal=bal+amt where player=him;
    insert into game.bank_log(id,player,kind,amt,peer,note) values(op,me,'out',amt,(select name from game.players where id=him),n);
    insert into game.bank_log(id,player,kind,amt,peer,note) values(gen_random_uuid(),him,'in',amt,(select name from game.players where id=me),n);
  else raise exception 'bad_act'; end if;
  return json_build_object('ok',true); end $$;
revoke all on function public.tgj_bank(text), public.tgj_bank_who(text,text), public.tgj_bank_op(text,uuid,text,bigint,text,text) from public, authenticated;
grant execute on function public.tgj_bank(text), public.tgj_bank_who(text,text), public.tgj_bank_op(text,uuid,text,bigint,text,text) to anon, authenticated;
