-- 貢獻國力：每人每天 2000 點，以臺灣時間換日；超過時只收得下的部分，並回報實際加了多少
create function game.give(me uuid, nid text, p int, g int) returns json language plpgsql security definer set search_path='' as $$
declare d date:=(now() at time zone 'Asia/Taipei')::date; used int; n game.nations; begin
  update game.players set give_pts=case when give_day=d then give_pts else 0 end, give_day=d where id=me returning give_pts into used;
  p:=least(greatest(coalesce(p,0),0),greatest(2000-used,0)); g:=least(greatest(coalesce(g,0),0),5000);
  if p>0 then update game.players set give_pts=give_pts+p where id=me; end if;
  if p>0 or g>0 then update game.nations set pts=least(pts+p,1000000), gold=least(gold+g,100000000) where id=nid returning * into n; else select * into n from game.nations where id=nid; end if;
  if n.id is null then raise exception 'no_nation'; end if;
  return json_build_object('p',p,'left',2000-used-p,'pts',n.pts,'gold',n.gold); end $$;
create function public.tgj_give(k text, nid text, p int default 0, g int default 0) returns json language plpgsql security definer set search_path='' as $$
begin return game.give(game.who(k),nid,p,g); end $$;
revoke all on function game.give(uuid,text,int,int) from public, anon, authenticated;
revoke all on function public.tgj_give(text,text,int,int) from public, authenticated;
grant execute on function public.tgj_give(text,text,int,int) to anon, authenticated;
-- 舊的 tgj_nation 'give' 也走同一套計算，避免兩種換日時間互相把額度歸零
do $do$ declare s text; i int; j int; begin
  s:=pg_get_functiondef('public.tgj_nation(text,text,text,jsonb)'::regprocedure);
  i:=strpos(s,'    p:=least(greatest(coalesce((a->>''p'')'); j:=strpos(s,'  elsif act=''leave'' then');
  if i=0 or j<=i then raise exception 'tgj_nation changed'; end if;
  execute left(s,i-1)||'    perform game.give(me,nid,(a->>''p'')::int,(a->>''g'')::int);'||chr(10)||substr(s,j); end $do$;
