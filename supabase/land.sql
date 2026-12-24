-- 國家在大陸上的位置（地塊座標，廣場為 0,0）。內圈 0 與 1 保留給公共地區與古老王國
alter table game.nations add column cx int, add column cy int;
create function game.near_land() returns int[] language sql volatile set search_path='' as $$
  select array[x,y] from generate_series(-12,12) x, generate_series(-12,12) y where greatest(abs(x),abs(y))>1
   and not exists(select 1 from game.nations n where n.cx=x and n.cy=y) order by greatest(abs(x),abs(y)),y,x limit 1 $$;
do $$ declare r record; p int[]; begin for r in select id from game.nations order by created_at loop p:=game.near_land(); update game.nations set cx=p[1],cy=p[2] where id=r.id; end loop; end $$;
alter table game.nations alter column cx set not null, alter column cy set not null, add constraint nations_land unique(cx,cy);
-- 新國家：指定的地塊有效就用，已被佔走則回報 taken，沒指定就選最近的荒野
create function game.settle() returns trigger language plpgsql set search_path='' as $$ declare p int[]; begin
  perform pg_advisory_xact_lock(7411);
  if new.cx is null or new.cy is null or greatest(abs(new.cx),abs(new.cy)) not between 2 and 12 then p:=game.near_land(); new.cx:=p[1]; new.cy:=p[2];
  elsif exists(select 1 from game.nations where cx=new.cx and cy=new.cy) then raise exception 'taken'; end if;
  return new; end $$;
create trigger settle before insert on game.nations for each row execute function game.settle();
revoke all on function game.near_land(), game.settle() from public, anon, authenticated;
create or replace function public.tgj_nation(k text, nid text, act text, a jsonb default '{}') returns text language plpgsql security definer set search_path='' as $$
declare me uuid:=game.who(k); n game.nations; mine text; p int; g int; nx uuid; nm text; begin
  select nation into mine from game.members where player=me;
  if act='found' then
    nm:=btrim(coalesce(a->>'n',''));
    if mine is not null then raise exception 'has_nation'; end if;
    if length(nm) not between 2 and 10 or nm in('奧德蘭王國','曜朝','日冕神庭','無名驛') or coalesce(a->>'spec','') not in('forge','potion','magic','farm','trade','quest') or coalesce(a->>'color','')!~'^#[0-9a-f]{6}$' or coalesce(a->>'cul','')!~'^[0-2]$' then raise exception 'bad_nation'; end if;
    if (select count(*) from game.nations)>=400 then raise exception 'full'; end if;
    if exists(select 1 from game.nations where name=nm) then raise exception 'same_name'; end if;
    nid:='n'||substr(replace(gen_random_uuid()::text,'-',''),1,12);
    insert into game.nations(id,name,spec,cul,color,motto,king,open_build,cx,cy) values(nid,nm,a->>'spec',(a->>'cul')::int,a->>'color',left(coalesce(a->>'motto',''),30),me,a->>'spec'='quest',
      case when a->>'cx'~'^-?[0-9]{1,2}$' then (a->>'cx')::int end,case when a->>'cy'~'^-?[0-9]{1,2}$' then (a->>'cy')::int end);
    insert into game.members(player,nation) values(me,nid); return nid;
  end if;
  select * into n from game.nations where id=nid for update; if n.id is null then raise exception 'no_nation'; end if;
  if act='join' then
    if mine is not null then raise exception 'has_nation'; end if;
    if (select count(*) from game.members where nation=nid)>=200 then raise exception 'full'; end if;
    insert into game.members(player,nation) values(me,nid);
  elsif act='give' then
    p:=least(greatest(coalesce((a->>'p')::int,0),0),300); g:=least(greatest(coalesce((a->>'g')::int,0),0),1000);
    update game.players set give_pts=case when give_day=current_date then give_pts else 0 end, give_day=current_date where id=me;
    update game.players set give_pts=give_pts+p where id=me and give_pts+p<=2000; if not found then p:=0; g:=0; end if;
    update game.nations set pts=least(pts+p,1000000), gold=least(gold+g,10000000) where id=nid;
  elsif act='leave' then
    if mine is distinct from nid then raise exception 'not_member'; end if;
    delete from game.members where player=me;
    if n.king=me then select player into nx from game.members where nation=nid order by at limit 1;
      if nx is null then delete from game.nations where id=nid; else update game.nations set king=nx where id=nid; end if; end if;
  else
    if n.king<>me then raise exception 'not_king'; end if;
    if act='tax' then update game.nations set tax=least(greatest((a->>'t')::int,0),30) where id=nid;
    elsif act='invest' then if n.gold<50 then raise exception 'no_gold'; end if; update game.nations set gold=gold-50, pts=pts+15 where id=nid;
    elsif act='turn' then -- 任務之國永久中立，不能轉出也不能轉入
      if n.spec='quest' or coalesce(a->>'spec','') not in('forge','potion','magic','farm','trade') or a->>'spec'=n.spec then raise exception 'bad_nation'; end if; update game.nations set spec=a->>'spec', pts=pts/2 where id=nid;
    elsif act='open' then update game.nations set open_build=(a->>'v')::boolean where id=nid;
    elsif act='scenes' then
      if jsonb_typeof(a->'s')<>'array' or jsonb_array_length(a->'s')>(game.cap(n.spec,n.pts))[2] or length((a->'s')::text)>3000 then raise exception 'cap'; end if;
      update game.nations set scenes=a->'s' where id=nid;
    elsif act='clear' then delete from game.builds where nation=nid and author=(a->>'a')::uuid;
    else raise exception 'bad_act'; end if;
  end if; return nid; end $$;
create or replace function public.tgj_nations() returns json language sql stable security definer set search_path='' as $$
  select coalesce(json_object_agg(n.id,json_build_object('n',n.name,'spec',n.spec,'cul',n.cul,'color',n.color,'motto',n.motto,'pts',n.pts,'gold',n.gold,'tax',n.tax,'open',n.open_build,'cx',n.cx,'cy',n.cy,
   'qs',(select coalesce(sum(b.q),0) from game.builds b where b.nation=n.id),
   'war',(select json_build_object('id',w.id,'foe',case when w.a=n.id then w.d else w.a end,'st',extract(epoch from w.st-now()),'en',extract(epoch from w.en-now()),
      'down',(select coalesce(json_object_agg(e.key,extract(epoch from now())-e.value::numeric),'{}') from jsonb_each_text(w.down->n.id) e)) from game.war_of(n.id) w where w.id is not null),
   'last',(select json_build_object('id',w.id,'foe',case when w.a=n.id then w.d else w.a end,'win',w.win) from game.wars w where (w.a=n.id or w.d=n.id) and w.win is not null and w.ended_at>now()-interval '1 day' order by w.id desc limit 1),
   'at',extract(epoch from n.created_at)*1000,'king',json_build_object('id',n.king,'n',(select name from game.players where id=n.king)),
   'm',(select coalesce(json_agg(json_build_object('id',m.player,'n',p.name) order by m.at),'[]') from game.members m join game.players p on p.id=m.player where m.nation=n.id))),'{}') from game.nations n $$;
