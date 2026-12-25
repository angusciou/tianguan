-- 國力節奏：每人每天 +100（最多存 300）；最近 3 天每多一個人出力，加成 +10%，最高 +50%；全國每天最多 600；國庫建設每天 2 次
alter table game.players add column give_q int;
alter table game.nations add column d_day date, add column d_pts int not null default 0, add column d_inv int not null default 0, add column d_frac numeric not null default 0;
create table game.nat_by(nation text references game.nations on delete cascade, player uuid references game.players on delete cascade, day date, raw int not null, primary key(nation,player,day));
create index nat_by_player on game.nat_by(player);
alter table game.nat_by enable row level security; revoke all on game.nat_by from public, anon, authenticated;
-- 今天已經貢獻過的人，從今天的額度扣掉
update game.players set give_q=case when give_day=(now() at time zone 'Asia/Taipei')::date then greatest(100-give_pts,0) else 100 end where give_day>=(now() at time zone 'Asia/Taipei')::date-1;
-- 替國家加國力，受全國每日上限限制，回傳實際加了多少
create function game.add_pts(nid text, x int) returns int language plpgsql security definer set search_path='' as $$
declare d date:=(now() at time zone 'Asia/Taipei')::date; n game.nations; a int; begin
  select * into n from game.nations where id=nid for update; if n.id is null then return 0; end if;
  if n.d_day is distinct from d then n.d_pts:=0; n.d_inv:=0; end if; a:=least(greatest(x,0),greatest(600-n.d_pts,0));
  update game.nations set pts=least(pts+a,1000000), d_day=d, d_pts=n.d_pts+a, d_inv=n.d_inv where id=nid; return a; end $$;
create function game.invest(nid text) returns void language plpgsql security definer set search_path='' as $$
begin perform game.add_pts(nid,0);
  if exists(select 1 from game.nations where id=nid and (d_inv>=2 or d_pts>585)) then raise exception 'day_full'; end if;
  perform game.add_pts(nid,15); update game.nations set gold=gold-50, d_inv=d_inv+1 where id=nid; end $$;
create or replace function game.give(me uuid, nid text, p int, g int) returns json language plpgsql security definer set search_path='' as $$
declare d date:=(now() at time zone 'Asia/Taipei')::date; q int; n game.nations; k int; m numeric; e numeric; r int; a int:=0; begin
  perform 1 from game.nations where id=nid for update; if not found then raise exception 'no_nation'; end if;
  perform game.add_pts(nid,0); select * into n from game.nations where id=nid;
  update game.players set give_q=case when give_q is null then 100 else least(300,give_q+100*greatest(d-give_day,0)) end, give_day=d where id=me returning give_q into q;
  select count(*) into k from (select 1 from game.nat_by where nation=nid and day>d-3 and player<>me group by player having sum(raw)>=20) z;
  k:=least(k,5); m:=1+k*0.1; r:=600-n.d_pts; p:=least(greatest(coalesce(p,0),0),q); g:=least(greatest(coalesce(g,0),0),5000);
  if p>0 and r>0 then p:=least(p,greatest(1,ceil((r-n.d_frac)/m)::int)); e:=p*m+n.d_frac; a:=least(floor(e)::int,r);
    update game.nations set d_frac=e-floor(e) where id=nid; perform game.add_pts(nid,a); r:=r-a; q:=q-p; update game.players set give_q=q where id=me;
    insert into game.nat_by as b(nation,player,day,raw) values(nid,me,d,p) on conflict(nation,player,day) do update set raw=b.raw+excluded.raw; delete from game.nat_by where nation=nid and day<d-7;
  else p:=0; end if;
  if g>0 then update game.nations set gold=least(gold+g,100000000) where id=nid; end if;
  select * into n from game.nations where id=nid;
  return json_build_object('p',a,'u',p,'left',q,'room',r,'k',k,'inv',2-n.d_inv,'pts',n.pts,'gold',n.gold); end $$;
revoke all on function game.add_pts(text,int), game.invest(text) from public, anon, authenticated;
do $do$ declare s text; a text; begin
  s:=pg_get_functiondef('public.tgj_nation(text,text,text,jsonb)'::regprocedure); a:='update game.nations set gold=gold-50, pts=pts+15 where id=nid;';
  if strpos(s,a)=0 then raise exception 'tgj_nation changed'; end if; execute replace(s,a,'perform game.invest(nid);');
  s:=pg_get_functiondef('public.tgj_quest_done(text,text,uuid,text)'::regprocedure); a:='set gold=gold-pay, pts=least(pts+5,1000000) where id=nid;';
  if strpos(s,a)=0 then raise exception 'tgj_quest_done changed'; end if; execute replace(s,a,'set gold=gold-pay where id=nid; perform game.add_pts(nid,5);'); end $do$;
