-- 各國獨特建築：取代和工坊重複的舊設施（武器店、防具店、蒸餾室、符文塔、牧場、商隊驛站、說書台）
-- 和 rpg.js 的 FAC 一致
create or replace function game.tech_cost(k text, l int) returns int[] language sql immutable set search_path='' as $$
  select case when l<(f->>2)::int then array[(f->>0)::int*(array[1,3,8])[l+1],(f->>1)::int+l] end
  from (select '{"market":[400,1,1],"tavern":[400,1,1],"shaft":[500,1,3],"garden":[500,1,3],"hunt":[500,1,3],"kings":[600,1,1],"bank":[900,2,1],"mend":[500,1,1],"chapel":[900,2,3],"lib":[900,2,3],"arcane":[1200,2,3],"fort":[1500,3,3],"atower":[1500,3,3],"swords":[600,1,3],"smelt":[900,2,3],"spa":[600,1,3],"trans":[900,2,3],"astro":[600,1,3],"rift":[900,2,3],"banquet":[600,1,3],"fish":[900,2,3],"bazaar":[600,1,3],"ship":[900,2,3],"theater":[600,1,3],"sphinx":[900,2,3]}'::jsonb->k f) q $$;
-- 專屬建築只有對應的國家能研發；和自己工坊重複的共通設施也不開放
create or replace function game.tech_ok(k text, spec text) returns boolean language sql immutable set search_path='' as $$
  select coalesce('{"swords":"forge","smelt":"forge","spa":"potion","trans":"potion","astro":"magic","rift":"magic","banquet":"farm","fish":"farm","bazaar":"trade","ship":"trade","theater":"quest","sphinx":"quest"}'::jsonb->>k,spec)=spec
    and coalesce('{"mend":"forge","market":"trade","tavern":"farm","lib":"quest","arcane":"magic"}'::jsonb->>k,'')<>spec $$;
revoke all on function game.tech_cost(text,int), game.tech_ok(text,text) from public;
