-- 世界頻道：全伺服器聊天，保留最近 300 則、最多 7 天
create table game.wmsg(n bigint generated always as identity primary key, id uuid not null unique, player uuid not null references game.players on delete cascade, body text not null check(length(body) between 1 and 100), at timestamptz not null default clock_timestamp());
create index wmsg_who on game.wmsg(player,at);
alter table game.wmsg enable row level security; revoke all on game.wmsg from public, anon, authenticated;
create function public.tgj_world(k text, act text, a jsonb default '{}') returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=game.who(k); o uuid; s text; z bigint:=greatest(coalesce((a->>'n')::bigint,0),0); begin
  if act='say' then
    o:=(a->>'id')::uuid; s:=btrim(regexp_replace(coalesce(a->>'body',''),'\s+',' ','g')); if o is null or length(s) not between 1 and 100 then raise exception 'bad_msg'; end if;
    if s~*'(https?:|www\.|[a-z0-9-]+\.(com|net|org|tw|cn|io|gg|me|xyz|app|link|shop|top)\M)' then raise exception 'no_link'; end if;
    perform pg_advisory_xact_lock(7234502);
    if not exists(select 1 from game.wmsg where id=o) then
      if exists(select 1 from game.wmsg where player=me and at>now()-interval '3 seconds') or (select count(*) from game.wmsg where player=me and at>now()-interval '1 minute')>=10 then raise exception 'too_fast'; end if;
      if exists(select 1 from game.wmsg where player=me and body=s and at>now()-interval '30 seconds') then raise exception 'same'; end if;
      insert into game.wmsg(id,player,body) values(o,me,s);
      delete from game.wmsg where at<now()-interval '7 days' or n<=(select max(n)-300 from game.wmsg);
    end if;
  elsif act<>'get' then raise exception 'bad_act'; end if;
  return (with q as (select * from game.wmsg where n>z order by n desc limit 60) select json_build_object('l',(select coalesce(json_agg(json_build_object('n',n,'u',player,'body',body,'at',floor(extract(epoch from at)*1000)) order by n),'[]') from q),
    'who',(select coalesce(json_object_agg(p.player,(game.card(p.player)-'z')||jsonb_build_object('ni',(select nation from game.members m where m.player=p.player))),'{}') from (select distinct player from q) p))); end $$;
revoke all on function public.tgj_world(text,text,jsonb) from public, authenticated;
grant execute on function public.tgj_world(text,text,jsonb) to anon, authenticated;
-- 擴張國土和增加 NPC 扣的國力降兩成
create or replace function game.land_cost(i int) returns int[] language sql immutable set search_path='' as $$ select array[(array[5000,8000,12000,18000,26000,36000,48000,60000])[i+1],(array[320,400,560,720,960,1200,1520,1920])[i+1]] $$;
create or replace function game.npc_cost(i int) returns int[] language sql immutable set search_path='' as $$ select array[(array[2000,3000,4500,6500,9000,12000,16000,21000,27000,34000])[i+1],(array[120,160,200,240,320,400,480,560,680,800])[i+1]] $$;
