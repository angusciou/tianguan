-- 隊伍頻道：訊息跟著隊伍走，隊伍解散就一起刪除；只看得到自己加入之後的內容
create table game.pmsg(n bigint generated always as identity primary key, id uuid not null unique, party uuid not null references game.party on delete cascade, player uuid not null references game.players on delete cascade, body text not null check(length(body) between 1 and 100), at timestamptz not null default clock_timestamp());
create index pmsg_party on game.pmsg(party,n);
create index pmsg_who on game.pmsg(player,at);
alter table game.pmsg enable row level security; revoke all on game.pmsg from public, anon, authenticated;
create function public.tgj_pchat(k text, act text, a jsonb default '{}') returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=game.who(k); p uuid; j timestamptz; o uuid; s text; z bigint:=greatest(coalesce((a->>'n')::bigint,0),0); begin
  select m.party,m.at into p,j from game.pmem m where m.player=me;
  if p is null then if act='get' then return json_build_object('p',null,'l','[]'::json); end if; raise exception 'no_party'; end if;
  if act='say' then
    o:=(a->>'id')::uuid; s:=btrim(regexp_replace(coalesce(a->>'body',''),'\s+',' ','g')); if o is null or length(s) not between 1 and 100 then raise exception 'bad_msg'; end if;
    perform pg_advisory_xact_lock(hashtext(p::text));
    if not exists(select 1 from game.pmsg where id=o) then
      if (select count(*) from game.pmsg where player=me and at>now()-interval '10 seconds')>=6 then raise exception 'too_fast'; end if;
      insert into game.pmsg(id,party,player,body) values(o,p,me,s);
      delete from game.pmsg where party=p and n<=(select n from game.pmsg where party=p order by n desc offset 100 limit 1);
    end if;
  elsif act<>'get' then raise exception 'bad_act'; end if;
  return json_build_object('p',p,'l',(select coalesce(json_agg(json_build_object('n',q.n,'u',q.player,'w',x.name,'body',q.body,'at',floor(extract(epoch from q.at)*1000)) order by q.n),'[]')
    from (select * from game.pmsg where party=p and at>=j and pmsg.n>z order by pmsg.n desc limit 60) q join game.players x on x.id=q.player)); end $$;
revoke all on function public.tgj_pchat(text,text,jsonb) from public, authenticated;
grant execute on function public.tgj_pchat(text,text,jsonb) to anon, authenticated;

-- 裝備之國的自訂武器：nm 名字、lk 外觀 [造型,顏色,光效]、p 打造時的隨機能力 [[種類,強度],...]
create function game.good_p(i jsonb) returns boolean language plpgsql immutable set search_path='' as $$
declare q jsonb; s text[]:='{}'; begin
  if jsonb_typeof(i->'p')<>'array' or jsonb_array_length(i->'p') not between 1 and 3 then return false; end if;
  for q in select * from jsonb_array_elements(i->'p') loop
    if jsonb_typeof(q)<>'array' or jsonb_array_length(q)<>2 or coalesce(q->>0,'') not in('sharp','keen','stout','arcane','leech','swift','haste','slayer','greed','wise') or q->>0=any(s) or coalesce(q->>1,'')!~'^[1-9][0-9]{1,2}$' or (q->>1)::int not between 60 and 140 then return false; end if;
    s:=s||(q->>0); end loop; return true; end $$;
create function game.good_look(i jsonb) returns boolean language sql immutable set search_path='' as $$
  select (not i?'nm' or jsonb_typeof(i->'nm')='string' and length(i->>'nm') between 1 and 8 and i->>'nm'=btrim(i->>'nm') and i->>'nm'!~'[][<>&"''`\\{}[:cntrl:]]')
    and (not i?'lk' or jsonb_typeof(i->'lk')='array' and jsonb_array_length(i->'lk')=3 and coalesce(i->'lk'->>0,'')~'^([0-9]|[1-5][0-9])$' and coalesce(i->'lk'->>1,'')~'^(1?[0-9])$' and coalesce(i->'lk'->>2,'')~'^[0-9]$') $$;
revoke all on function game.good_p(jsonb), game.good_look(jsonb) from public, anon, authenticated;
create or replace function game.good(i jsonb) returns boolean language sql immutable set search_path='' as $$
  select coalesce(case i->>'c'
    when 'mat' then i->>'k' in('ore','herb','hide','crystal','star') and i->>'n'~'^[1-9][0-9]?$' and i - array['c','k','n']='{}'
    when 'use' then i->>'k'~'^((heal|mana)[2-5]?|power[3-5]?|iron[45]?|luck5?|dew|bread|roast|feast|arrow|rune|holy)$' and i->>'n'~'^[1-9][0-9]?$' and i - array['c','k','n']='{}'
    when 'gear' then i->>'k' in('w','a','c','o','g','f','r','m') and i->>'t'~'^[1-5]$'
      and (not i?'y' or i->>'y'~'^[1-5]$' and (i->>'y')::int<=case i->>'k' when 'w' then 5 when 'a' then 2 when 'r' then 2 when 'c' then 1 when 'o' then 1 when 'm' then 1 else 0 end)
      and (not i?'e' or i->>'k' in('w','a') and i->>'e' in('flame','drain','ward') and i->>'el'~'^[1-5]$') and (not i?'q' or i->>'q'~'^[1-9][0-9]{1,2}$' and (i->>'q')::int between 80 and 130)
      and (not i?'v' or i?'e' and i->>'v'~'^[1-9][0-9]{1,2}$' and (i->>'v')::int between 70 and 140) and (not i?'x' or i?'e' and game.good_x(i))
      and (not i?|array['nm','lk','p'] or i->>'k'='w' and game.good_look(i) and (not i?'p' or game.good_p(i))) and i - array['c','k','t','y','q','e','el','v','x','nm','lk','p']='{}'
    else false end,false) $$;
