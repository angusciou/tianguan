-- 材料分級（寒鐵、秘銀…）：材料代碼、物品價值，並把每位玩家的財產基準換成新的算法，避免改價被當成異常增加
lock table game.guard in exclusive mode;
create temp table w0 on commit drop as select g.player, game.hero_w(p.hero,g.spent) w from game.guard g join game.players p on p.id=g.player;
create or replace function game.good(i jsonb) returns boolean language sql immutable set search_path='' as $$
  select coalesce(case i->>'c'
    when 'mat' then i->>'k'~'^((ore|herb|hide|crystal)[23]?|star)$' and i->>'n'~'^[1-9][0-9]?$' and i - array['c','k','n']='{}'
    when 'use' then i->>'k'~'^((heal|mana)[2-5]?|power[3-5]?|iron[45]?|luck5?|dew|bread|roast|feast|arrow|rune|holy)$' and i->>'n'~'^[1-9][0-9]?$' and i - array['c','k','n']='{}'
    when 'gear' then i->>'k' in('w','a','c','o','g','f','r','m') and i->>'t'~'^[1-5]$'
      and (not i?'y' or i->>'y'~'^[1-5]$' and (i->>'y')::int<=case i->>'k' when 'w' then 5 when 'a' then 2 when 'r' then 2 when 'c' then 1 when 'o' then 1 when 'm' then 1 else 0 end)
      and (not i?'e' or i->>'k' in('w','a') and i->>'e' in('flame','drain','ward') and i->>'el'~'^[1-5]$') and (not i?'q' or i->>'q'~'^[1-9][0-9]{1,2}$' and (i->>'q')::int between 80 and 130)
      and (not i?'v' or i?'e' and i->>'v'~'^[1-9][0-9]{1,2}$' and (i->>'v')::int between 70 and 140) and (not i?'x' or i?'e' and game.good_x(i))
      and (not i?|array['nm','lk','p'] or i->>'k'='w' and game.good_look(i) and (not i?'p' or game.good_p(i))) and i - array['c','k','t','y','q','e','el','v','x','nm','lk','p']='{}'
    else false end,false) $$;
create or replace function game.gear_w(o jsonb) returns numeric language plpgsql immutable set search_path='' as $$
declare ga int[]:='{1,1,2,2,4}'; gb int[]:='{1,2,2,4,4}'; t int:=game.num(o->'t'); z text:=(o->>'k')||coalesce(o->>'y','0'); a int; b int; big int; m int; v numeric:=0; q int; begin
  if t is null or t<1 then return 0; end if; big:=(o->>'k' in('w','a'))::int;
  a:=case when z in('w0','w1','w2','w5','c0','o0','r0','r1') then 3 when z in('w3','a0','a1','a2','g0','f0') then 4 else 6 end;
  b:=case when z in('w0','w1','w2','w5','c0','o0','c1','o1') then 4 when z in('a2','r0','r1') then 6 else 3 end; m:=4-big;
  for i in 1..least(t,5) loop v:=v+(2+big)*i*a*ga[i]+i*b*gb[i]+greatest(0,i-m)*25+(22+10*big)*i*i; end loop;
  if o?'e' then for q in select game.num(o->'el')::int union all select game.num(e->1)::int from jsonb_array_elements(game.arr(o->'x')) e loop
    for i in 1..least(q,5) loop v:=v+(12*ga[i]+50)*i+greatest(0,i-3)*25; end loop; end loop; end if;
  return v; end $$;
create or replace function game.item_w(i jsonb) returns numeric language sql immutable set search_path='' as $$
  select coalesce(case i->>'c'
    when 'mat' then game.num(i->'n')*coalesce(('{"ore":3,"herb":3,"hide":4,"crystal":6,"ore2":6,"herb2":6,"hide2":8,"crystal2":12,"ore3":12,"herb3":12,"hide3":16,"crystal3":24,"star":25}'::jsonb->>(i->>'k'))::numeric,0)
    when 'use' then game.num(i->'n')*coalesce(('{"heal":20,"heal2":53,"heal3":85,"heal4":140,"heal5":211,"mana":30,"mana2":69,"mana3":102,"mana4":174,"mana5":234,"power":46,"power3":104,"power4":158,"power5":272,"iron":76,"iron4":152,"iron5":264,"luck":150,"luck5":312,"dew":373,"bread":23,"roast":87,"feast":324,"arrow":0.9,"rune":1,"holy":1}'::jsonb->>(i->>'k'))::numeric,0)
    when 'gear' then game.gear_w(i) end,0) $$;
update game.guard g set w=g.w+game.hero_w(p.hero,g.spent)-w0.w from game.players p, w0 where p.id=g.player and w0.player=g.player and game.hero_w(p.hero,g.spent) is not null and w0.w is not null;
