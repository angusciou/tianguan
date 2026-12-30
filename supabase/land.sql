-- 國土：3×3 是每個國家的基本國土，外圈往外買到 5×5；傳送陣可以搬動；守軍只算主城的 NPC
alter table game.nations add column if not exists gate jsonb;
create or replace function game.land_out(d int) returns boolean language sql immutable set search_path='' as $$ select coalesce(d between 10 and 34 and greatest(abs((d-10)%5-2),abs((d-10)/5-2))=2,false) $$;
-- 外圈第幾塊的 [國庫金幣, 國力, 國家等級]（和 rpg.js 的 LANDC 一致）
create or replace function game.land_cost(i int) returns int[] language sql immutable set search_path='' as $$ select array[(array[5000,6000,8000,10000,12000,15000,18000,22000,26000,30000,35000,40000,45000,50000,55000,60000])[i+1],(array[320,360,400,460,520,600,680,760,840,960,1080,1200,1360,1520,1720,1920])[i+1],case when i<4 then 3 when i<10 then 4 else 5 end] $$;
create or replace function game.cap(spec text, pts int) returns int[] language sql immutable set search_path='' as $$
  select case when spec='quest' then array[140+50*v, 4+v, 40+10*v, 3*(4+2*v)] else array[40+8*v, 0, 2, 4+2*v] end from (select game.nlv(pts) v) l $$;
create or replace function game.cap_of(n game.nations) returns int[] language sql stable set search_path='' as $$
  select array[c[1]+6*cardinality(n.land), c[2], c[3], c[4]+n.npcx*(case when n.spec='quest' then 6 else 2 end)] from (select game.cap(n.spec,n.pts) c) q $$;
revoke all on function game.land_out(int) from public;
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
  if act is null or act not in('land','npc','tech','gate') then raise exception 'bad_act'; end if; if not game.may(n,me,case act when 'gate' then 'land' else act end) then raise exception 'not_king'; end if;
  w:=game.war_of(nid); if w.id is not null then raise exception 'at_war'; end if;
  if act='land' then
    i:=cardinality(n.land); d:=(a->>'d')::int; if d=any(n.land) then return json_build_object('ok',true,'pts',n.pts); end if;
    if i>=16 or not game.land_out(d) then raise exception 'max'; end if;
    -- 要緊鄰 3×3 的基本國土，或緊鄰已經買下的外圈
    if not exists(select 1 from (values(1,0),(-1,0),(0,1),(0,-1)) v(a,b), lateral (select (d-10)%5-2+v.a x,(d-10)/5-2+v.b y) q where greatest(abs(q.x),abs(q.y))<2 or (greatest(abs(q.x),abs(q.y))=2 and (q.y+2)*5+q.x+12=any(n.land))) then raise exception 'not_near'; end if;
    c:=game.land_cost(i); if game.nlv(n.pts)<c[3] then raise exception 'low_lv'; end if;
  elsif act='npc' then
    i:=n.npcx; if (a->>'have')::int is distinct from i then return json_build_object('ok',true,'pts',n.pts); end if; if i>=10 then raise exception 'max'; end if; c:=game.npc_cost(i);
  elsif act='gate' then
    -- 傳送陣位置：d 是國土編號（4 是主城）
    d:=(a->>'d')::int; if d is null or not(d between 0 and 8 or (game.land_out(d) and d=any(n.land))) or (a->>'x')::int not between 3 and 22 or (a->>'y')::int not between 4 and 25 or a->>'x' is null or a->>'y' is null then raise exception 'bad_act'; end if;
    update game.nations set gate=json_build_object('x',(a->>'x')::int,'y',(a->>'y')::int,'d',d)::jsonb where id=nid;
    return json_build_object('ok',true);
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
CREATE OR REPLACE FUNCTION public.tgj_nations()
 RETURNS json
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select coalesce(json_object_agg(n.id,json_build_object('n',n.name,'spec',n.spec,'cul',n.cul,'color',n.color,'motto',n.motto,'pts',n.pts,'gold',n.gold,'tax',n.tax,'open',n.open_build,'land',n.land,'npcx',n.npcx,'gate',n.gate,'tech',n.tech,'kings',n.kings,
   'qs',(select coalesce(sum(b.q),0) from game.builds b where b.nation=n.id),
   'war',(select json_build_object('id',w.id,'foe',case when w.a=n.id then w.d else w.a end,'st',extract(epoch from w.st-now()),'en',extract(epoch from w.en-now()),
      'down',(select coalesce(json_object_agg(e.key,extract(epoch from now())-e.value::numeric),'{}') from jsonb_each_text(w.down->n.id) e)) from game.war_of(n.id) w where w.id is not null),
   'last',(select json_build_object('id',w.id,'foe',case when w.a=n.id then w.d else w.a end,'win',w.win) from game.wars w where (w.a=n.id or w.d=n.id) and w.win is not null and w.ended_at>now()-interval '1 day' order by w.id desc limit 1),
   'at',extract(epoch from n.created_at)*1000,'king',json_build_object('id',n.king,'n',(select name from game.players where id=n.king)),
   'm',(select coalesce(json_agg(json_strip_nulls(json_build_object('id',m.player,'n',p.name,'r',nullif(m.role,''))) order by m.at),'[]') from game.members m join game.players p on p.id=m.player where m.nation=n.id))),'{}') from game.nations n $function$;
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
    if not exists(select 1 from game.builds b, jsonb_array_elements(b.doc->'o') e where b.nation=f.id and e->>'k'='npc' and coalesce(e->>'s','')='' and left(b.author::text,8)||(e->>'i')=key) then raise exception 'no_guard'; end if;
    update game.wars set down=jsonb_set(down,array[f.id],coalesce(down->f.id,'{}')||jsonb_build_object(key,extract(epoch from now()))), last=last||jsonb_build_object(me::text,extract(epoch from now())) where id=w.id;
    return json_build_object('ok',true);
  elsif act='breach' then
    if exists(select 1 from game.builds b, jsonb_array_elements(b.doc->'o') e where b.nation=f.id and e->>'k'='npc' and coalesce(e->>'s','')='' and coalesce((w.down->f.id->>(left(b.author::text,8)||(e->>'i')))::numeric,0)<extract(epoch from now())-600) then raise exception 'guarded'; end if;
    loot:=least(f.gold/5,500);
    perform 1 from game.nations where id in(nid,f.id) order by id for update;
    update game.nations set gold=gold-loot, pts=greatest(pts-30,0) where id=f.id;
    update game.nations set gold=least(gold+loot,100000000), pts=least(pts+50,1000000) where id=nid;
    update game.wars set win=nid, ended_at=now() where id=w.id;
    return json_build_object('ok',true,'loot',loot);
  end if; raise exception 'bad_act'; end $function$;
