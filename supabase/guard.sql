-- 存檔核對：等級、金幣、物品由玩家的裝置計算，伺服器負責確認成長速度合理，
-- 並在存款、交易、捐獻前確認存檔裡真的有那筆錢或物品（先扣下來保管的 bk、out、go、nf、dl）。
create table if not exists game.guard_cfg(id boolean primary key default true check(id), active boolean not null default true, mult numeric not null default 1);
insert into game.guard_cfg default values on conflict do nothing;
-- w 財產總值、x 累積經驗；wt/xt 是每小時額度，wd/xd 是每日額度；cr 是已知來源的收入；sink 是花掉的錢，國家稅收不能超過它
create table if not exists game.guard(player uuid primary key references game.players(id) on delete cascade, l int not null, w numeric not null, x numeric not null,
  cr numeric not null default 0, wt numeric not null default 1e12, xt numeric not null default 1e12, wd numeric not null default 1e12, xd numeric not null default 1e12,
  sink numeric not null default 3000, spent uuid[] not null default '{}', held timestamptz, at timestamptz not null default clock_timestamp());
create table if not exists game.guard_day(player uuid not null references game.players(id) on delete cascade, day date not null, dw numeric not null, dx numeric not null, primary key(player,day));
create table if not exists game.guard_log(id bigint generated always as identity primary key, player uuid not null references game.players(id) on delete cascade, kind text not null, why text not null, hero jsonb, at timestamptz not null default now());
create index if not exists guard_log_player on game.guard_log(player,id desc);
alter table game.guard_cfg enable row level security; alter table game.guard enable row level security; alter table game.guard_day enable row level security; alter table game.guard_log enable row level security;
revoke all on game.guard_cfg,game.guard,game.guard_day,game.guard_log from public,anon,authenticated;

create or replace function game.num(j jsonb) returns numeric language sql immutable set search_path='' as $$
  select case when j is null or jsonb_typeof(j)='null' then 0 when jsonb_typeof(j)='number' then (j#>>'{}')::numeric end $$;
create or replace function game.arr(j jsonb) returns jsonb language sql immutable set search_path='' as $$ select case when jsonb_typeof(j)='array' then j else '[]' end $$;
create or replace function game.obj(j jsonb) returns jsonb language sql immutable set search_path='' as $$ select case when jsonb_typeof(j)='object' then j else '{}' end $$;
create or replace function game.need(l int) returns numeric language sql immutable set search_path='' as $$
  select round((26*power(l::float8,1.45)*(1+greatest(0,least(l,50)-20)*.06+greatest(0,l-50)*.02)*(1+1.2*least(1,(l-1)/9.0)))::numeric) $$;
create or replace function game.xp_at(l int) returns numeric language sql immutable set search_path='' as $$ select coalesce(sum(game.need(i)),0) from generate_series(1,l-1) i $$;

-- 物品價值＝從頭做出來要花的材料（以旅行商人收購價計）加金幣，所以打造、附魔、賣給商人都不會讓財產變多
-- 材料分三級，高一級的單價是兩倍；製作第 i 級用的主料、配料等級：ga、gb（和 rpg.js 的 MGR 相同）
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
create or replace function game.offer_w(o jsonb) returns numeric language sql immutable set search_path='' as $$
  select coalesce(game.num(o->'g'),0)+coalesce((select sum(game.item_w(e)) from jsonb_array_elements(game.arr(o->'it')) e),0) $$;
create or replace function game.gears(h jsonb) returns setof jsonb language sql immutable set search_path='' as $$
  select e from jsonb_array_elements(game.arr(h->'gear')) e union all select e from jsonb_array_elements(game.arr(h->'box'->'g')) e
  union all select game.obj(h->'w')||'{"k":"w"}' union all select game.obj(h->'a')||'{"k":"a"}' union all select game.obj(value)||jsonb_build_object('k',key) from jsonb_each(game.obj(h->'eq')) $$;
-- 全部財產。已經交給伺服器的保管品（編號在 sp 裡）不再計算
create or replace function game.hero_w(h jsonb, sp uuid[] default '{}') returns numeric language sql stable set search_path='' as $$
  select coalesce(game.num(h->'g'),0)
   +coalesce((select sum(game.item_w(jsonb_build_object('c',s.c,'k',e.key,'n',e.value))) from (values('mat',h->'b'),('mat',h->'box'->'b'),('mat',h->'fur'->'c'),('use',h->'p'),('use',h->'box'->'p')) s(c,o), jsonb_each(game.obj(s.o)) e),0)
   +coalesce((select sum(game.gear_w(g)) from game.gears(h) g),0)+coalesce(game.num(game.obj(h->'fur')->'g'),0)
   +coalesce((select sum(game.item_w(e->'item')) from jsonb_array_elements(game.arr(h->'out')) e where not (e->>'id')=any(sp::text[])),0)
   +case when h->'bk'->>'act'='dep' and not (h->'bk'->>'id')=any(sp::text[]) then game.num(h->'bk'->'amt') else 0 end
   +case when jsonb_typeof(h->'nf')='object' and not (h->'nf'->>'id')=any(sp::text[]) then game.num(h->'nf'->'amt') else 0 end
   +case when jsonb_typeof(h->'go')='object' and not (h->'go'->>'id')=any(sp::text[]) then game.num(h->'go'->'g')+game.item_w(h->'go'->'item') else 0 end
   +case when jsonb_typeof(h->'dl')='object' and not (h->'dl'->>'id')=any(sp::text[]) then game.offer_w(h->'dl'->'o') else 0 end $$;
-- 不可能出現的內容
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
    v:=game.num(o->'y'); if v is null or v<>trunc(v) or v<0 or v>coalesce(('{"w":5,"a":2,"r":2,"c":1,"o":1,"m":1}'::jsonb->>(o->>'k'))::int,0) then return 'gear_y'; end if;
    v:=game.num(o->'q'); if v is null or v<>0 and v not between 80 and 130 then return 'gear_q'; end if;
    v:=game.num(o->'el'); if v is null or v<>trunc(v) or v not between 0 and 5 then return 'gear_e'; end if;
    v:=game.num(o->'v'); if v is null or v<>0 and v not between 70 and 140 then return 'gear_v'; end if;
    if jsonb_array_length(game.arr(o->'x'))>2 or jsonb_array_length(game.arr(o->'p'))>3 then return 'gear_x'; end if;
    for q in select e from jsonb_array_elements(game.arr(o->'x')) e loop if coalesce(game.num(q->1),0) not between 1 and 5 or coalesce(game.num(q->2),0) not between 70 and 140 then return 'gear_x'; end if; end loop;
    for q in select e from jsonb_array_elements(game.arr(o->'p')) e loop if coalesce(game.num(q->1),0) not between 60 and 140 then return 'gear_p'; end if; end loop;
  end loop;
  if game.hero_w(h) is null then return 'form'; end if; return null;
  exception when others then return 'form'; end $$;
-- 買到但存檔還沒扣款的金額
create or replace function game.owing(me uuid, h jsonb) returns numeric language sql stable set search_path='' as $$
  select coalesce(sum(t.price),0) from game.trades t where t.buyer=me and t.status='sold' and not t.got and not game.arr(h->'tx')?t.id::text $$;

create or replace function game.guard_of(p uuid) returns game.guard language plpgsql security definer set search_path='' as $$
declare g game.guard; h jsonb; begin
  select * into g from game.guard where player=p for update; if found then return g; end if;
  select coalesce(hero,'{}') into h from game.players where id=p; if game.hero_bad(h) is not null then h:='{"l":1}'; end if;
  insert into game.guard(player,l,w,x) values(p,game.num(h->'l'),game.hero_w(h)-game.owing(p,h),game.xp_at(game.num(h->'l')::int)+game.num(h->'x')) on conflict do nothing;
  select * into g from game.guard where player=p for update; return g; end $$;
-- 伺服器經手的收入與支出
create or replace function game.guard_in(p uuid, v numeric) returns void language plpgsql security definer set search_path='' as $$
begin if v>0 then perform game.guard_of(p); update game.guard set cr=least(cr+v,100000000) where player=p; end if; end $$;
create or replace function game.guard_out(p uuid, oid uuid, v numeric) returns void language plpgsql security definer set search_path='' as $$
begin perform game.guard_of(p); update game.guard set w=w-v, spent=(spent||oid)[greatest(1,cardinality(spent)-58):] where player=p; end $$;
create or replace function game.saved(p uuid) returns jsonb language sql stable security definer set search_path='' as $$ select game.obj(hero) from game.players where id=p $$;

-- 寫入主角存檔。太快：先不存，回傳還要等幾分鐘；不可能：退回上一次的存檔，被退回的內容留在 guard_log
create or replace function game.hero_put(me uuid, d jsonb) returns json language plpgsql security definer set search_path='' as $$
declare c game.guard_cfg; g game.guard; bad text; l int; nw numeric; nx numeric; rw numeric; rx numeric; dt numeric; uw numeric; ux numeric; n numeric:=0; z bigint; t timestamptz:=clock_timestamp(); begin
  select * into c from game.guard_cfg; g:=game.guard_of(me); bad:=game.hero_bad(d);
  if bad is null then
    l:=game.num(d->'l'); nx:=game.xp_at(l)+game.num(d->'x'); nw:=game.hero_w(d,g.spent)-game.owing(me,d); dt:=greatest(extract(epoch from t-g.at)/3600,0);
    rw:=(15000+2200*least(l,g.l+5))*c.mult; rx:=(15000+6000*least(l,g.l+5))*c.mult;
    g.wt:=least(g.wt+rw*dt,rw*case when g.held is null then greatest(1,.6*least(dt,6)) else 8 end); g.xt:=least(g.xt+rx*dt,rx*case when g.held is null then greatest(1,.6*least(dt,6)) else 8 end);
    g.wd:=least(g.wd+rw*dt/4,rw*case when g.held is null then 6 else 8 end); g.xd:=least(g.xd+rx*dt/4,rx*case when g.held is null then 6 else 8 end);
    if g.sink<3000 then g.sink:=least(3000,g.sink+400*dt); end if;
    uw:=greatest(nw-g.w-g.cr,0); ux:=greatest(nx-g.x,0);
    if ux>8*rx then bad:='fast_xp'; elsif uw>8*rw then bad:='fast_wealth'; else n:=greatest((uw-g.wt)/rw,(ux-g.xt)/rx,(uw-g.wd)*4/rw,(ux-g.xd)*4/rx,0); end if;
    update game.guard set wt=g.wt,xt=g.xt,wd=g.wd,xd=g.xd,sink=g.sink,at=t where player=me;
  end if;
  if bad is not null or n>0 then
    select id into z from game.guard_log where player=me and kind=case when bad is null then 'wait' else 'reject' end and at>now()-interval '10 minutes' order by id desc limit 1;
    if z is null then insert into game.guard_log(player,kind,why,hero) values(me,case when bad is null then 'wait' else 'reject' end,coalesce(bad,ceil(n*60)::text),d);
      delete from game.guard_log where player=me and id not in(select id from game.guard_log where player=me order by id desc limit 8);
    elsif bad is null then update game.guard_log set hero=d,why=ceil(n*60)::text where id=z; end if;
    if c.active then
      if bad is not null then return json_build_object('rej',bad,'hero',(select hero from game.players where id=me)); end if;
      update game.guard set held=coalesce(held,t) where player=me; return json_build_object('wait',ceil(n*60)); end if;
  end if;
  update game.players set hero=d, name=left(coalesce(d->>'n',''),12) where id=me;
  if nw is not null then
    update game.guard set l=game.num(d->'l')::int, w=nw, x=nx, cr=g.cr-least(g.cr,greatest(nw-g.w,0)), wt=greatest(g.wt-uw,0), xt=greatest(g.xt-ux,0), wd=greatest(g.wd-uw,0), xd=greatest(g.xd-ux,0),
      sink=least(g.sink+greatest(g.w-nw,0),50000), held=null where player=me;
    if uw>0 or ux>0 then insert into game.guard_day as q(player,day,dw,dx) values(me,(now() at time zone 'Asia/Taipei')::date,uw,ux) on conflict(player,day) do update set dw=q.dw+excluded.dw,dx=q.dx+excluded.dx; end if;
  end if;
  return json_build_object('ok',true); end $$;

drop function if exists public.tgj_save(text,text,jsonb);
create function public.tgj_save(k text, slot text, data jsonb) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=game.who(k); begin
  if slot not in('hero','solo') or jsonb_typeof(data)<>'object' or length(data::text)>14000 then raise exception 'bad_save'; end if;
  if slot='hero' then return game.hero_put(me,data); end if;
  update game.players set solo=data where id=me; return json_build_object('ok',true); end $$;

-- 保管品要和存檔裡的一模一樣
create or replace function game.has_dl(p uuid, did uuid, o jsonb) returns boolean language sql stable security definer set search_path='' as $$
  select coalesce(o->>'g'='0' and o->'it'='[]' or s->'dl'->>'id'=did::text and s->'dl'->'o'=o,false) from game.saved(p) s $$;
create or replace function game.has_go(p uuid, o uuid, act text, g int, item jsonb) returns boolean language sql stable security definer set search_path='' as $$
  select coalesce(s->'go'->>'id'=o::text and s->'go'->>'act'=act and coalesce(game.num(s->'go'->'g'),0)>=g and (item is null or s->'go'->'item'=item),false) from game.saved(p) s $$;

-- 存款、上架、購買、面對面交易、公會與國庫：先確認存檔裡有，再入帳。已經做過的重送在這之前就會回傳
do $do$
declare p text[]; s text; n text; ps text[][]:=array[
 ['public.tgj_bank_op(text,uuid,text,bigint,text,text)','    if v+amt>100000000 then raise exception ''full''; end if;'||chr(10)||'    update game.bank set bal=bal+amt',
  '    if v+amt>100000000 then raise exception ''full''; end if;'||chr(10)||'    if not coalesce(game.saved(me)->''bk'' @> jsonb_build_object(''id'',op,''act'',''dep'',''amt'',amt),false) then raise exception ''no_hold''; end if; perform game.guard_out(me,op,amt);'||chr(10)||'    update game.bank set bal=bal+amt'],
 ['public.tgj_bank_op(text,uuid,text,bigint,text,text)','values(op,me,''wd'',amt);','values(op,me,''wd'',amt); perform game.guard_in(me,amt);'],
 ['public.tgj_trade_sell(text,uuid,jsonb,integer)','  insert into game.trades(','  if not coalesce(game.arr(game.saved(me)->''out'') @> jsonb_build_array(jsonb_build_object(''id'',tid,''item'',item)),false) then raise exception ''no_hold''; end if; perform game.guard_out(me,tid,game.item_w(item));'||chr(10)||'  insert into game.trades('],
 ['public.tgj_trade_buy(text,uuid,integer)','  update game.trades set status=''sold''','  if coalesce(game.num(game.saved(me)->''g'')-game.owing(me,game.saved(me)),0)<t.price then raise exception ''no_money''; end if;'||chr(10)||
  '  perform game.guard_of(q) from unnest(array[least(me,t.seller),greatest(me,t.seller)]) q; update game.guard set w=w-t.price where player=me; perform game.guard_in(me,game.item_w(t.item)); perform game.guard_in(t.seller,floor(t.price*.95));'||chr(10)||'  update game.trades set status=''sold'''],
 ['public.tgj_trade_cancel(text,uuid)','declare me uuid:=game.who(k); begin update game.trades set status=''back'', closed_at=now() where id=tid and seller=me and status=''open''; return found;',
  'declare me uuid:=game.who(k); i jsonb; begin update game.trades set status=''back'', closed_at=now() where id=tid and seller=me and status=''open'' returning item into i; if i is null then return false; end if; perform game.guard_in(me,game.item_w(i)); return true;'],
 ['public.tgj_trades(text)','declare me uuid:=game.who(k); begin','declare me uuid:=game.who(k); r record; begin'],
 ['public.tgj_trades(text)','  update game.trades set status=''back'', closed_at=now() where status=''open'' and at<now()-interval ''3 days'';',
  '  for r in update game.trades set status=''back'', closed_at=now() where status=''open'' and at<now()-interval ''3 days'' returning seller,item loop perform game.guard_in(r.seller,game.item_w(r.item)); end loop;'],
 ['public.tgj_deal(text,text,uuid,uuid,jsonb,integer)','    if d.a=me then d.oka:=true; else d.okb:=true; end if; if d.oka and d.okb then d.st:=''done''; end if;',
  '    if not game.has_dl(me,did,case when d.a=me then d.ia else d.ib end) then raise exception ''no_hold''; end if;'||chr(10)||'    if d.a=me then d.oka:=true; else d.okb:=true; end if;'||chr(10)||
  '    -- 對方的東西已經不在保管中：取消他的確定，請他再按一次'||chr(10)||
  '    if d.oka and not game.has_dl(d.a,did,d.ia) then d.oka:=false; d.rev:=d.rev+1; end if; if d.okb and not game.has_dl(d.b,did,d.ib) then d.okb:=false; d.rev:=d.rev+1; end if;'||chr(10)||
  '    if d.oka and d.okb then d.st:=''done''; perform game.guard_of(q) from unnest(array[least(d.a,d.b),greatest(d.a,d.b)]) q;'||chr(10)||
  '      perform game.guard_out(d.a,did,game.offer_w(d.ia)), game.guard_out(d.b,did,game.offer_w(d.ib)), game.guard_in(d.a,game.offer_w(d.ib)), game.guard_in(d.b,game.offer_w(d.ia)); end if;'],
 ['public.tgj_guild(text,text,jsonb)','    insert into game.guilds(id,name','    if not game.has_go(me,o,''found'',1000,null) then raise exception ''no_hold''; end if; perform game.guard_out(me,o,1000);'||chr(10)||'    insert into game.guilds(id,name'],
 ['public.tgj_guild(text,text,jsonb)','    insert into game.gop(id,guild,player,kind,amt) values(o,g.id,me,''gold'',n);','    if not game.has_go(me,o,''gold'',n,null) then raise exception ''no_hold''; end if; perform game.guard_out(me,o,n);'||chr(10)||'    insert into game.gop(id,guild,player,kind,amt) values(o,g.id,me,''gold'',n);'],
 ['public.tgj_guild(text,text,jsonb)','    insert into game.gitem(id,guild,src,item) values(o,g.id,me,a->''item'');','    if not game.has_go(me,o,''put'',0,a->''item'') then raise exception ''no_hold''; end if; perform game.guard_out(me,o,game.item_w(a->''item''));'||chr(10)||'    insert into game.gitem(id,guild,src,item) values(o,g.id,me,a->''item'');'],
 ['public.tgj_guild(text,text,jsonb)','      update game.gitem set taker=me, taken_at=now() where id=o;','      update game.gitem set taker=me, taken_at=now() where id=o; perform game.guard_in(me,game.item_w(r.item));'],
 ['public.tgj_realm(text,text,text,jsonb)','    insert into game.nat_fund(','    if not coalesce(game.saved(me)->''nf'' @> jsonb_build_object(''id'',o,''nid'',nid,''amt'',g),false) then raise exception ''no_hold''; end if; perform game.guard_out(me,o,g);'||chr(10)||'    insert into game.nat_fund('],
 ['public.tgj_quest_done(text,text,uuid,text)','perform game.add_pts(nid,5); end if;','perform game.add_pts(nid,5); perform game.guard_in(me,pay); end if;'],
 -- 稅收和貢獻：不能多過這個人實際花掉的錢
 ['game.give(uuid,text,integer,integer)','  k:=least(k,5); m:=','  if g>0 then g:=least(g,floor(greatest((game.guard_of(me)).sink,0))::int); update game.guard x set sink=x.sink-g where x.player=me; end if;'||chr(10)||'  k:=least(k,5); m:='],
 ['public.tgj_register(text,text,text,jsonb)','    insert into game.players(secret,hero,name)','    if game.hero_bad(data) is not null or game.num(data->''l'')>3 or game.hero_w(data)>600 then raise exception ''bad_save''; end if;'||chr(10)||'    insert into game.players(secret,hero,name)'],
 ['public.tgj_register(text,text,text,jsonb)',' returning id into r;',' returning id into r; perform game.guard_of(r); update game.guard set wt=1500,xt=2000 where player=r;']];
begin
  foreach p slice 1 in array ps loop
    s:=pg_get_functiondef(p[1]::regprocedure); if strpos(s,p[3])>0 then continue; end if;
    n:=replace(s,p[2],p[3]); if n=s then raise exception 'guard: % not patched: %',p[1],p[2]; end if; execute n;
  end loop; end $do$;

do $$ declare f record; begin
  for f in select p.oid::regprocedure s, n.nspname from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='game' and p.proname in('num','arr','obj','need','xp_at','gear_w','item_w','offer_w','gears','hero_w','hero_bad','owing','guard_of','guard_in','guard_out','saved','hero_put','has_dl','has_go') loop
    execute format('revoke all on function %s from public,anon,authenticated',f.s); end loop; end $$;
revoke all on function public.tgj_save(text,text,jsonb) from public; grant execute on function public.tgj_save(text,text,jsonb) to anon,authenticated;
