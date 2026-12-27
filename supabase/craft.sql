-- 更多裝備類型、打造人（mk）、所有部位都能取名和改外觀、附魔暴擊的上限（品質 150、強度 180）
create or replace function game.good_x(i jsonb) returns boolean language plpgsql immutable set search_path='' as $$
declare q jsonb; s text[]:=array[i->>'e']; m int:=(i->>'el')::int; begin
  if jsonb_typeof(i->'x')<>'array' or jsonb_array_length(i->'x')<1 or jsonb_array_length(i->'x')>(case when m>=5 then 2 when m>=3 then 1 else 0 end) then return false; end if;
  for q in select * from jsonb_array_elements(i->'x') loop
    if jsonb_typeof(q)<>'array' or jsonb_array_length(q)<>3 or coalesce(q->>0,'') not in('flame','drain','ward') or q->>0=any(s) or coalesce(q->>1,'')!~'^[1-5]$' or coalesce(q->>2,'')!~'^[1-9][0-9]{1,2}$' then return false; end if;
    if (q->>1)::int>m or (q->>2)::int not between 70 and 180 then return false; end if; s:=s||(q->>0);
  end loop; return true; end $$;
create or replace function game.good_look(i jsonb) returns boolean language sql immutable set search_path='' as $$
  select (not i?'nm' or jsonb_typeof(i->'nm')='string' and length(i->>'nm') between 1 and 8 and i->>'nm'=btrim(i->>'nm') and i->>'nm'!~'[][<>&"''`\\{}[:cntrl:]]')
    and (not i?'lk' or jsonb_typeof(i->'lk')='array' and jsonb_array_length(i->'lk')=3 and coalesce(i->'lk'->>0,'')~'^([0-9]|[1-5][0-9])$' and coalesce(i->'lk'->>1,'')~'^(1?[0-9])$' and coalesce(i->'lk'->>2,'')~'^[0-9]$')
    and (not i?'mk' or jsonb_typeof(i->'mk')='array' and jsonb_array_length(i->'mk')=2 and coalesce(i->'mk'->>0,'')~'^[0-9a-f]{8}$' and jsonb_typeof(i->'mk'->1)='string' and length(i->'mk'->>1) between 1 and 12 and i->'mk'->>1=btrim(i->'mk'->>1) and i->'mk'->>1!~'[][<>&"''`\\{}[:cntrl:]]') $$;
create or replace function game.good(i jsonb) returns boolean language sql immutable set search_path='' as $$
  select coalesce(case i->>'c'
    when 'mat' then i->>'k'~'^((ore|herb|hide|crystal)[23]?|star)$' and i->>'n'~'^[1-9][0-9]?$' and i - array['c','k','n']='{}'
    when 'use' then i->>'k'~'^((heal|mana)[2-5]?|power[3-5]?|iron[45]?|luck5?|dew|bread|roast|feast|arrow|rune|holy)$' and i->>'n'~'^[1-9][0-9]?$' and i - array['c','k','n']='{}'
    when 'gear' then i->>'k' in('w','a','c','o','g','f','r','m') and i->>'t'~'^[1-5]$'
      and (not i?'y' or i->>'y'~'^[1-9][0-9]?$' and (i->>'y')::int<=case i->>'k' when 'w' then 13 when 'a' then 5 when 'r' then 4 when 'm' then 4 when 'c' then 3 when 'o' then 3 else 2 end)
      and (not i?'e' or i->>'k' in('w','a') and i->>'e' in('flame','drain','ward') and i->>'el'~'^[1-5]$') and (not i?'q' or i->>'q'~'^[1-9][0-9]{1,2}$' and (i->>'q')::int between 80 and 150)
      and (not i?'v' or i?'e' and i->>'v'~'^[1-9][0-9]{1,2}$' and (i->>'v')::int between 70 and 180) and (not i?'x' or i?'e' and game.good_x(i))
      and game.good_look(i) and (not i?'p' or i->>'k'='w' and game.good_p(i)) and i - array['c','k','t','y','q','e','el','v','x','nm','lk','p','mk']='{}'
    else false end,false) $$;
create or replace function game.gear_w(o jsonb) returns numeric language plpgsql immutable set search_path='' as $$
declare ga int[]:='{1,1,2,2,4}'; gb int[]:='{1,2,2,4,4}'; t int:=game.num(o->'t'); z text:=(o->>'k')||coalesce(o->>'y','0'); a int; b int; pr text; big int; m int; v numeric:=0; q int; begin
  if t is null or t<1 then return 0; end if; big:=(o->>'k' in('w','a'))::int;
  pr:='{"w0":"34","w1":"34","w2":"34","w3":"43","w4":"63","w5":"34","w6":"34","w7":"34","w8":"36","w9":"34","w10":"43","w11":"63","w12":"36","w13":"34","a0":"43","a1":"43","a2":"46","a3":"34","a4":"43","a5":"46","c0":"34","c1":"64","c2":"34","c3":"64","o0":"34","o1":"64","o2":"63","o3":"34","g0":"43","g1":"34","g2":"64","f0":"43","f1":"34","f2":"43","r0":"36","r1":"36","r2":"63","r3":"36","r4":"63","m0":"63","m1":"63","m2":"63","m3":"36","m4":"64"}'::jsonb->>z;
  a:=coalesce(left(pr,1),'3')::int; b:=coalesce(right(pr,1),'3')::int; m:=4-big;
  for i in 1..least(t,5) loop v:=v+(2+big)*i*a*ga[i]+i*b*gb[i]+greatest(0,i-m)*25+(22+10*big)*i*i; end loop;
  if o?'e' then for q in select game.num(o->'el')::int union all select game.num(e->1)::int from jsonb_array_elements(game.arr(o->'x')) e loop
    for i in 1..least(q,5) loop v:=v+(12*ga[i]+50)*i+greatest(0,i-3)*25; end loop; end loop; end if;
  return v; end $$;
create or replace function game.hero_bad(h jsonb) returns text language plpgsql stable set search_path='' as $$
declare v numeric; l numeric; r record; o jsonb; q jsonb; begin
  l:=game.num(h->'l'); if l is null or l<>trunc(l) or l not between 1 and 100 then return 'level'; end if;
  v:=game.num(h->'x'); if v is null or v<0 or v>2*game.need(l::int) then return 'xp'; end if;
  v:=game.num(h->'g'); if v is null or v<0 or v>100000000 then return 'gold'; end if;
  for r in select e.key,e.value from (values(h->'b'),(h->'box'->'b'),(h->'p'),(h->'box'->'p')) s(o), jsonb_each(game.obj(s.o)) e loop
    v:=game.num(r.value); if v is null or v<0 or v>1000000 then return 'count:'||left(r.key,12); end if; end loop;
  if jsonb_array_length(game.arr(h->'gear'))>60 then return 'gear_n'; end if;
  for o in select g from game.gears(h) g loop
    v:=game.num(o->'t'); if v is null or v<>trunc(v) or v not between 0 and 5 then return 'gear_t'; end if; continue when v=0;
    if o->>'k' is null or o->>'k' not in('w','a','c','o','g','f','r','m') then return 'gear_k'; end if;
    v:=game.num(o->'y'); if v is null or v<>trunc(v) or v<0 or v>coalesce(('{"w":13,"a":5,"r":4,"m":4,"c":3,"o":3,"g":2,"f":2}'::jsonb->>(o->>'k'))::int,0) then return 'gear_y'; end if;
    v:=game.num(o->'q'); if v is null or v<>0 and v not between 80 and 150 then return 'gear_q'; end if;
    v:=game.num(o->'el'); if v is null or v<>trunc(v) or v not between 0 and 5 then return 'gear_e'; end if;
    v:=game.num(o->'v'); if v is null or v<>0 and v not between 70 and 180 then return 'gear_v'; end if;
    if jsonb_array_length(game.arr(o->'x'))>2 or jsonb_array_length(game.arr(o->'p'))>3 then return 'gear_x'; end if;
    for q in select e from jsonb_array_elements(game.arr(o->'x')) e loop if coalesce(game.num(q->1),0) not between 1 and 5 or coalesce(game.num(q->2),0) not between 70 and 180 then return 'gear_x'; end if; end loop;
    for q in select e from jsonb_array_elements(game.arr(o->'p')) e loop if coalesce(game.num(q->1),0) not between 60 and 140 then return 'gear_p'; end if; end loop;
  end loop;
  if game.hero_w(h) is null then return 'form'; end if; return null;
  exception when others then return 'form'; end $$;
