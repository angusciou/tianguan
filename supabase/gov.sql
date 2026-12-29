-- 國家大臣與國家研發
-- 官職：pm 宰相（除了任免以外都能辦）、gen 大將軍、int 內政大臣、fin 財政大臣
alter table game.members add column if not exists role text not null default '';
alter table game.nations add column if not exists tech jsonb not null default '{}', add column if not exists kings jsonb not null default '[]';
create or replace function game.may(n game.nations, me uuid, act text) returns boolean language sql stable set search_path='' as $$
  select coalesce(n.king=me or exists(select 1 from game.members m where m.player=me and m.nation=n.id and case m.role
    when 'pm' then act in('build','war','tax','invest','open','scenes','clear','land','npc','tech','flag')
    when 'gen' then act in('build','war')
    when 'int' then act in('build','scenes','open','clear','land','npc','tech','invest')
    when 'fin' then act in('build','tax','invest','tech') else false end),false) $$;
create or replace function game.nlv(p int) returns int language sql immutable set search_path='' as $$ select 1+(p>=150)::int+(p>=600)::int+(p>=2000)::int+(p>=6000)::int $$;
-- 研發下一級要多少 [國庫金幣, 國家等級]；沒有這種設施或已經最高級就是 null（和 rpg.js 的 FAC 一致）
create or replace function game.tech_cost(k text, l int) returns int[] language sql immutable set search_path='' as $$
  select case when l<(f->>2)::int then array[(f->>0)::int*(array[1,3,8])[l+1],(f->>1)::int+l] end
  from (select '{"market":[400,1,1],"tavern":[400,1,1],"shaft":[500,1,3],"garden":[500,1,3],"hunt":[500,1,3],"kings":[600,1,1],"bank":[900,2,1],"mend":[500,1,1],"still":[900,2,3],"rune":[900,2,3],"ranch":[900,2,3],"caravan":[900,2,3],"bard":[900,2,3],"smith":[900,2,3],"armor":[900,2,3],"chapel":[900,2,3],"lib":[900,2,3],"arcane":[1200,2,3],"fort":[1500,3,3],"atower":[1500,3,3]}'::jsonb->k f) q $$;
-- 專屬設施只有對應的國家能研發；裝備國本來就能改外觀，不需要修整鋪
create or replace function game.tech_ok(k text, spec text) returns boolean language sql immutable set search_path='' as $$
  select coalesce(case k when 'smith' then 'forge' when 'armor' then 'forge' when 'still' then 'potion' when 'rune' then 'magic' when 'ranch' then 'farm' when 'caravan' then 'trade' when 'bard' then 'quest' end,spec)=spec and not(k='mend' and spec='forge') $$;
create or replace function game.crown_log(n game.nations) returns jsonb language sql stable set search_path='' as $$
  select coalesce(jsonb_agg(e order by i),'[]') from (select e,i from jsonb_array_elements(n.kings||jsonb_build_array(jsonb_build_object('n',(select name from game.players where id=n.king),'t',to_char(now() at time zone 'Asia/Taipei','YYYY-MM-DD')))) with ordinality x(e,i) order by i desc limit 20) q $$;
revoke all on function game.may(game.nations,uuid,text), game.nlv(int), game.tech_cost(text,int), game.tech_ok(text,text), game.crown_log(game.nations) from public;
CREATE OR REPLACE FUNCTION public.tgj_nation(k text, nid text, act text, a jsonb DEFAULT '{}'::jsonb)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare me uuid:=game.who(k); n game.nations; mine text; p int; g int; nx uuid; nm text; begin
  select nation into mine from game.members where player=me;
  if act='found' then
    nm:=btrim(coalesce(a->>'n',''));
    if mine is not null then raise exception 'has_nation'; end if;
    if length(nm) not between 2 and 10 or nm in('奧德蘭王國','曜朝','日冕神庭','無名驛') or coalesce(a->>'spec','') not in('forge','potion','magic','farm','trade','quest') or coalesce(a->>'color','')!~'^#[0-9a-f]{6}$' or coalesce(a->>'cul','')!~'^[0-2]$' then raise exception 'bad_nation'; end if;
    if (select count(*) from game.nations)>=400 then raise exception 'full'; end if;
    if exists(select 1 from game.nations where name=nm) then raise exception 'same_name'; end if;
    nid:='n'||substr(replace(gen_random_uuid()::text,'-',''),1,12);
    insert into game.nations(id,name,spec,cul,color,motto,king,open_build) values(nid,nm,a->>'spec',(a->>'cul')::int,a->>'color',left(coalesce(a->>'motto',''),30),me,a->>'spec'='quest');
    insert into game.members(player,nation) values(me,nid); return nid;
  end if;
  select * into n from game.nations where id=nid for update; if n.id is null then raise exception 'no_nation'; end if;
  if act='join' then
    if mine is not null then raise exception 'has_nation'; end if;
    if (select count(*) from game.members where nation=nid)>=200 then raise exception 'full'; end if;
    insert into game.members(player,nation) values(me,nid);
  elsif act='give' then
    perform game.give(me,nid,(a->>'p')::int,(a->>'g')::int);
  elsif act='leave' then
    if mine is distinct from nid then raise exception 'not_member'; end if;
    delete from game.members where player=me;
    if n.king=me then select player into nx from game.members where nation=nid order by (role='pm') desc, at limit 1;
      if nx is null then delete from game.nations where id=nid; else update game.nations set king=nx, kings=game.crown_log(n) where id=nid; update game.members set role='' where player=nx; end if; end if;
  elsif act='role' then
    -- 任命大臣：r 是官職（空字串代表免職），每個官職一個人
    if n.king<>me then raise exception 'not_king'; end if;
    if coalesce(a->>'r','?') not in('','pm','gen','int','fin') then raise exception 'bad_act'; end if;
    nx:=(a->>'p')::uuid; if nx is null or nx=me or not exists(select 1 from game.members where player=nx and nation=nid) then raise exception 'not_member'; end if;
    if a->>'r'<>'' then update game.members set role='' where nation=nid and role=a->>'r'; end if;
    update game.members set role=a->>'r' where player=nx and nation=nid;
  else
    if not game.may(n,me,case act when 'facrm' then 'build' else act end) then raise exception 'not_king'; end if;
    if act='facrm' then
      if exists(select 1 from game.wars w where (w.a=nid or w.d=nid) and w.win is null and now()>=w.st and now()<w.en) then raise exception 'at_war'; end if;
      update game.builds b set doc=jsonb_set(b.doc,'{o}',(select coalesce(jsonb_agg(e order by i),'[]') from jsonb_array_elements(b.doc->'o') with ordinality x(e,i) where not(e->>'k'='fac' and e->>'t'=a->>'t'))),updated_at=now()
        where b.nation=nid and exists(select 1 from jsonb_array_elements(b.doc->'o') e where e->>'k'='fac' and e->>'t'=a->>'t'); return nid; end if;
    if act='clear' and me<>n.king and a->>'a'=n.king::text then raise exception 'not_king'; end if;
    if act='tax' then update game.nations set tax=least(greatest((a->>'t')::int,0),30) where id=nid;
    elsif act='invest' then if n.gold<50 then raise exception 'no_gold'; end if; perform game.invest(nid);
    elsif act='open' then update game.nations set open_build=(a->>'v')::boolean where id=nid;
    elsif act='scenes' then
      if jsonb_typeof(a->'s')<>'array' or jsonb_array_length(a->'s')>(game.cap(n.spec,n.pts))[2] or length((a->'s')::text)>3000 then raise exception 'cap'; end if;
      update game.nations set scenes=a->'s' where id=nid;
    elsif act='clear' then delete from game.builds where nation=nid and author=(a->>'a')::uuid;
    else raise exception 'bad_act'; end if;
  end if; return nid; end $function$;
CREATE OR REPLACE FUNCTION public.tgj_realm(k text, nid text, act text, a jsonb DEFAULT '{}'::jsonb)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare me uuid:=game.who(k); n game.nations; o uuid; g int; c int[]; d int; i int; w game.wars; begin
  select * into n from game.nations where id=nid for update; if n.id is null then raise exception 'no_nation'; end if;
  if act='fund' then
    o:=(a->>'id')::uuid; if exists(select 1 from game.nat_fund where id=o) then return json_build_object('ok',true); end if;
    if not exists(select 1 from game.members where player=me and nation=nid) then raise exception 'not_member'; end if;
    if o is null or coalesce(a->>'amt','')!~'^[1-9][0-9]{0,5}$' then raise exception 'bad_amt'; end if; g:=(a->>'amt')::int;
    if not coalesce(game.saved(me)->'nf' @> jsonb_build_object('id',o,'nid',nid,'amt',g),false) then raise exception 'no_hold'; end if; perform game.guard_out(me,o,g);
    insert into game.nat_fund(id,nation,player,amt) values(o,nid,me,g); update game.nations set gold=least(gold+g,100000000) where id=nid;
    return json_build_object('ok',true);
  end if;
  if act is null or act not in('land','npc','tech') then raise exception 'bad_act'; end if; if not game.may(n,me,act) then raise exception 'not_king'; end if;
  w:=game.war_of(nid); if w.id is not null then raise exception 'at_war'; end if;
  if act='land' then
    i:=cardinality(n.land); d:=(a->>'d')::int; if d=any(n.land) then return json_build_object('ok',true,'pts',n.pts); end if;
    if i>=8 or d is null or d not between 0 and 8 or d=4 then raise exception 'max'; end if;
    if d in(0,2,6,8) and not exists(select 1 from unnest(n.land) x where abs(x/3-d/3)+abs(x%3-d%3)=1) then raise exception 'not_near'; end if;
    c:=game.land_cost(i);
  elsif act='npc' then
    i:=n.npcx; if (a->>'have')::int is distinct from i then return json_build_object('ok',true,'pts',n.pts); end if; if i>=10 then raise exception 'max'; end if; c:=game.npc_cost(i);
  else
    -- 研發設施：每種三級，國家等級要夠
    c:=game.tech_cost(a->>'k',coalesce((n.tech->>(a->>'k'))::int,0)); i:=coalesce((n.tech->>(a->>'k'))::int,0);
    if (a->>'have')::int is distinct from i then return json_build_object('ok',true,'pts',n.pts,'gold',n.gold,'tech',n.tech); end if;
    if c is null then raise exception 'max'; end if; if game.tech_ok(a->>'k',n.spec) is not true then raise exception 'bad_spec'; end if; if game.nlv(n.pts)<c[2] then raise exception 'low_lv'; end if; if n.gold<c[1] then raise exception 'no_gold'; end if;
    update game.nations set gold=gold-c[1], tech=tech||jsonb_build_object(a->>'k',i+1) where id=nid returning * into n;
    return json_build_object('ok',true,'pts',n.pts,'gold',n.gold,'tech',n.tech);
  end if;
  if n.gold<c[1] then raise exception 'no_gold'; end if; if n.pts<c[2] then raise exception 'no_pts'; end if;
  update game.nations set gold=gold-c[1], pts=pts-c[2], land=case when act='land' then land||d else land end, npcx=npcx+(act='npc')::int where id=nid returning * into n;
  return json_build_object('ok',true,'pts',n.pts,'gold',n.gold); end $function$;
CREATE OR REPLACE FUNCTION public.tgj_war(k text, nid text, act text, a jsonb DEFAULT '{}'::jsonb)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare me uuid:=game.who(k); n game.nations; f game.nations; w game.wars; key text; loot int; begin
  if not exists(select 1 from game.members where player=me and nation=nid) then raise exception 'not_member'; end if;
  if act='declare' then
    perform 1 from game.nations where id in(nid,a->>'t') order by id for update;
    select * into n from game.nations where id=nid; select * into f from game.nations where id=a->>'t';
    if not game.may(n,me,'war') then raise exception 'not_king'; end if;
    if f.id is null or f.id=nid then raise exception 'no_nation'; end if;
    if n.spec='quest' or f.spec='quest' then raise exception 'neutral'; end if;
    if n.pts<60 or f.pts<60 then raise exception 'too_small'; end if;
    if (game.war_of(nid)).id is not null or (game.war_of(f.id)).id is not null then raise exception 'busy'; end if;
    if exists(select 1 from game.wars x where (x.a=f.id or x.d=f.id) and coalesce(x.ended_at,x.en)>now()-interval '1 day') then raise exception 'truce'; end if;
    if n.gold<100 then raise exception 'no_gold'; end if;
    update game.nations set gold=gold-100 where id=nid;
    insert into game.wars(a,d,st,en) values(nid,f.id,now()+interval '10 minutes',now()+interval '1 day'); return json_build_object('ok',true);
  end if;
  w:=game.war_of(nid); if w.id is null then raise exception 'no_war'; end if;
  select * into w from game.wars where id=w.id for update;
  if w.win is not null or w.st>now() then raise exception 'no_war'; end if;
  select * into f from game.nations where id=case when w.a=nid then w.d else w.a end;
  if coalesce((w.last->>(me::text))::numeric,0)>extract(epoch from now())-2 then raise exception 'too_fast'; end if;
  if act='fell' then
    key:=a->>'o';
    if not exists(select 1 from game.builds b, jsonb_array_elements(b.doc->'o') e where b.nation=f.id and e->>'k'='npc' and left(b.author::text,8)||(e->>'i')=key) then raise exception 'no_guard'; end if;
    update game.wars set down=jsonb_set(down,array[f.id],coalesce(down->f.id,'{}')||jsonb_build_object(key,extract(epoch from now()))), last=last||jsonb_build_object(me::text,extract(epoch from now())) where id=w.id;
    return json_build_object('ok',true);
  elsif act='breach' then
    if exists(select 1 from game.builds b, jsonb_array_elements(b.doc->'o') e where b.nation=f.id and e->>'k'='npc' and coalesce((w.down->f.id->>(left(b.author::text,8)||(e->>'i')))::numeric,0)<extract(epoch from now())-600) then raise exception 'guarded'; end if;
    loot:=least(f.gold/5,500);
    perform 1 from game.nations where id in(nid,f.id) order by id for update;
    update game.nations set gold=gold-loot, pts=greatest(pts-30,0) where id=f.id;
    update game.nations set gold=least(gold+loot,100000000), pts=least(pts+50,1000000) where id=nid;
    update game.wars set win=nid, ended_at=now() where id=w.id;
    return json_build_object('ok',true,'loot',loot);
  end if; raise exception 'bad_act'; end $function$;
CREATE OR REPLACE FUNCTION public.tgj_build_put(k text, nid text, d jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare me uuid:=game.who(k); n game.nations; c int[]; o int; q int; m int; f int; w game.wars; begin
  select * into n from game.nations where id=nid for update;
  if n.id is null or not exists(select 1 from game.members where player=me and nation=nid) or not(n.open_build or game.may(n,me,'build')) then raise exception 'not_allowed'; end if;
  w:=game.war_of(nid); if w.id is not null and w.st<=now() then raise exception 'at_war'; end if;
  if jsonb_typeof(d->'o')<>'array' or jsonb_typeof(d->'q')<>'array' or length(d::text)>150000 then raise exception 'bad_build'; end if;
  if exists(select 1 from jsonb_array_elements(d->'o') e where coalesce(e->>'k','') not in('npc','chest','sign','mob','prop','door','fac') or coalesce(e->>'i','')!~'^[a-z0-9]{1,8}$' or coalesce(e->>'x','')!~'^[0-9]{1,2}$' or coalesce(e->>'y','')!~'^[0-9]{1,2}$' or length(e::text)>1200)
   or exists(select 1 from jsonb_array_elements(d->'q') e where length(e::text)>9000 or coalesce(e->>'i','')!~'^[a-z0-9]{1,8}$' or coalesce(e->>'g','0')!~'^[0-9]{1,3}$') then raise exception 'bad_build'; end if;
  select count(*) filter(where e->>'k'='npc') into m from jsonb_array_elements(d->'o') e;
  -- 設施：要由國王或大臣蓋、已經研發過，每種只能有一座；不算在放置物裡
  if exists(select 1 from jsonb_array_elements(d->'o') e where e->>'k'='fac') then
    if not game.may(n,me,'build') and exists(select 1 from jsonb_array_elements(d->'o') e where e->>'k'='fac' and not exists(select 1 from game.builds b, jsonb_array_elements(b.doc->'o') x where b.nation=nid and b.author=me and x->>'k'='fac' and x->>'t'=e->>'t')) then raise exception 'not_allowed'; end if;
    if exists(select 1 from jsonb_array_elements(d->'o') e where e->>'k'='fac' and coalesce((n.tech->>(e->>'t'))::int,0)<1) then raise exception 'no_tech'; end if;
    if exists(select 1 from (select e->>'t' t from jsonb_array_elements(d->'o') e where e->>'k'='fac' union all select x->>'t' from game.builds b, jsonb_array_elements(b.doc->'o') x where b.nation=nid and b.author<>me and x->>'k'='fac') q group by t having count(*)>1) then raise exception 'dup'; end if;
  end if;
  select m+count(*) into f from jsonb_array_elements(d->'o') e where e->>'k'='fac';
  o:=jsonb_array_length(d->'o')-f; q:=jsonb_array_length(d->'q'); c:=game.cap_of(n);
  -- 降級後超過上限的舊佈置可以保留或減少，只是不能再增加
  c[1]:=greatest(c[1],(select coalesce(sum(b.n),0) from game.builds b where b.nation=nid)); c[4]:=greatest(c[4],(select coalesce(sum(b.npc),0) from game.builds b where b.nation=nid));
  if o+(select coalesce(sum(b.n),0) from game.builds b where b.nation=nid and b.author<>me)>c[1] or q+(select coalesce(sum(b.q),0) from game.builds b where b.nation=nid and b.author<>me)>c[3]
   or m+(select coalesce(sum(b.npc),0) from game.builds b where b.nation=nid and b.author<>me)>c[4] then raise exception 'cap'; end if;
  insert into game.builds(nation,author,doc,n,q,npc) values(nid,me,jsonb_build_object('o',d->'o','q',d->'q'),o,q,m)
   on conflict(nation,author) do update set doc=excluded.doc,n=excluded.n,q=excluded.q,npc=excluded.npc,updated_at=now(); end $function$;
CREATE OR REPLACE FUNCTION public.tgj_nations()
 RETURNS json
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select coalesce(json_object_agg(n.id,json_build_object('n',n.name,'spec',n.spec,'cul',n.cul,'color',n.color,'motto',n.motto,'pts',n.pts,'gold',n.gold,'tax',n.tax,'open',n.open_build,'land',n.land,'npcx',n.npcx,'tech',n.tech,'kings',n.kings,
   'qs',(select coalesce(sum(b.q),0) from game.builds b where b.nation=n.id),
   'war',(select json_build_object('id',w.id,'foe',case when w.a=n.id then w.d else w.a end,'st',extract(epoch from w.st-now()),'en',extract(epoch from w.en-now()),
      'down',(select coalesce(json_object_agg(e.key,extract(epoch from now())-e.value::numeric),'{}') from jsonb_each_text(w.down->n.id) e)) from game.war_of(n.id) w where w.id is not null),
   'last',(select json_build_object('id',w.id,'foe',case when w.a=n.id then w.d else w.a end,'win',w.win) from game.wars w where (w.a=n.id or w.d=n.id) and w.win is not null and w.ended_at>now()-interval '1 day' order by w.id desc limit 1),
   'at',extract(epoch from n.created_at)*1000,'king',json_build_object('id',n.king,'n',(select name from game.players where id=n.king)),
   'm',(select coalesce(json_agg(json_strip_nulls(json_build_object('id',m.player,'n',p.name,'r',nullif(m.role,''))) order by m.at),'[]') from game.members m join game.players p on p.id=m.player where m.nation=n.id))),'{}') from game.nations n $function$;
CREATE OR REPLACE FUNCTION public.tgj_flag(k text, fid text, d text)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare me uuid:=game.who(k); g uuid; n text; x bigint; begin
  d:=coalesce(d,''); if d<>'' and (length(d)<>1632 or d~'[^0-9a-f]') then raise exception 'bad_flag'; end if;
  if fid~'^g:[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' then g:=substr(fid,3)::uuid; perform 1 from game.gmem where guild=g and player=me and role in('b','o');
  else n:=fid; perform 1 from game.nations x where x.id=n and game.may(x,me,'flag'); end if;
  if not found then raise exception 'no_right'; end if;
  perform pg_advisory_xact_lock(7234501);
  if exists(select 1 from game.flags f where f.id=fid and f.at>now()-interval '5 seconds') then raise exception 'too_fast'; end if;
  x:=nextval('game.flag_v');
  insert into game.flags as f(id,nation,guild,d,v,by_id) values(fid,n,g,tgj_flag.d,x,me) on conflict(id) do update set d=excluded.d,v=x,by_id=me,at=now();
  return x; end $function$;
