-- 裝備等級 l（1–100）與拍賣行。競標的錢從銀行存款先扣，被超過就退回；到期由任何人的下一次查詢結算
alter table game.trades add column if not exists auc boolean not null default false, add column if not exists bid int, add column if not exists bidder uuid references game.players on delete set null,
  add column if not exists buy int, add column if not exists ends timestamptz, add column if not exists n int not null default 0;
alter table game.trades drop constraint if exists trades_price_check;
alter table game.trades add constraint trades_price_check check(price between 1 and 9999999);
create index if not exists trades_auc on game.trades(ends) where auc and status='open';
-- 銀行餘額增減；同時動到多人時，呼叫端先依編號鎖好
create or replace function game.bank_add(p uuid, v bigint, k text, t text) returns void language plpgsql security definer set search_path='' as $$
begin update game.bank set bal=least(bal+v,100000000) where player=p; if not found then raise exception 'no_money'; end if;
  insert into game.bank_log(id,player,kind,amt,note) values(gen_random_uuid(),p,k,abs(v),t); end $$;
create or replace function game.auc_settle() returns void language plpgsql security definer set search_path='' as $$
declare r game.trades; begin
  for r in select * from game.trades where auc and status='open' and ends<=now() order by ends,id limit 20 for update skip locked loop
    if r.bidder is null then update game.trades set status='back', closed_at=now() where id=r.id; perform game.guard_in(r.seller,game.item_w(r.item));
    else perform game.auc_done(r.id,r.bidder,r.bid); end if;
  end loop; end $$;
create or replace function game.auc_done(tid uuid, who uuid, amt int) returns void language plpgsql security definer set search_path='' as $$
declare t game.trades; begin
  update game.trades set status='sold', buyer=who, price=amt, closed_at=now() where id=tid returning * into t;
  perform game.guard_of(q) from unnest(array[least(who,t.seller),greatest(who,t.seller)]) q;
  perform game.guard_in(who,game.item_w(t.item)), game.guard_in(t.seller,floor(amt*.95));
  update game.nations n set gold=least(n.gold+least(floor(amt*0.05)::int,5000),100000000) from game.members m where m.player=t.seller and n.id=m.nation; end $$;
create or replace function public.tgj_auc(k text, act text, a jsonb default '{}') returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=game.who(k); t game.trades; o uuid; p int; b int; hrs int; need int; back bigint; begin
  perform game.auc_settle();
  if act='list' then
    return json_build_object('bal',coalesce((select bal from game.bank where player=me),0),'list',(select coalesce(json_agg(x),'[]') from (select z.id,z.item,z.price,z.bid,z.n,z.buy,extract(epoch from z.ends-now()) as left,z.seller=me as mine,coalesce(z.bidder=me,false) as top,p.name as seller,n.name as nation
      from game.trades z join game.players p on p.id=z.seller left join game.members m on m.player=z.seller left join game.nations n on n.id=m.nation where z.auc and z.status='open' order by z.ends limit 300) x));
  end if;
  o:=(a->>'id')::uuid; if o is null then raise exception 'bad_trade'; end if;
  if act='sell' then
    if exists(select 1 from game.trades where id=o and seller=me) then return json_build_object('ok',true); end if;
    p:=(a->>'price')::int; b:=(a->>'buy')::int; hrs:=(a->>'h')::int;
    if not game.good(a->'item') or p is null or p not between 1 and 9999999 or hrs is null or hrs not in(1,6,12,24,48) or (b is not null and (b<=p or b>9999999)) then raise exception 'bad_trade'; end if;
    if (select count(*) from game.trades x where x.seller=me and x.auc and x.status='open')>=10 then raise exception 'too_many'; end if;
    if (select count(*) from game.trades)>=6000 then raise exception 'full'; end if;
    if not coalesce(game.arr(game.saved(me)->'out') @> jsonb_build_array(jsonb_build_object('id',o,'item',a->'item')),false) then raise exception 'no_hold'; end if;
    perform game.guard_out(me,o,game.item_w(a->'item'));
    insert into game.trades(id,seller,item,price,auc,buy,ends) values(o,me,a->'item',p,true,b,now()+make_interval(hours=>hrs)); return json_build_object('ok',true);
  end if;
  select * into t from game.trades where id=o and auc for update;
  if t.id is null or t.status<>'open' or t.ends<=now() then raise exception 'gone'; end if;
  if act='cancel' then
    if t.seller<>me then raise exception 'gone'; end if; if t.bidder is not null then raise exception 'has_bid'; end if;
    update game.trades set status='back', closed_at=now() where id=o; perform game.guard_in(me,game.item_w(t.item)); return json_build_object('ok',true);
  elsif act='bid' then
    if t.seller=me then raise exception 'own'; end if; p:=(a->>'amt')::int;
    -- 第一口至少是起標價，之後每口至少多 5%；到直購價就直接成交
    need:=case when t.bid is null then t.price else t.bid+greatest(1,ceil(t.bid*.05)::int) end; if t.buy is not null then need:=least(need,t.buy); p:=least(p,t.buy); end if;
    if p is null or p<need or p>9999999 then raise exception 'low_bid'; end if;
    if t.bidder=me and p is distinct from t.buy then raise exception 'is_top'; end if;
    perform 1 from game.bank where player in(me,t.bidder) order by player for update;
    back:=case when t.bidder=me then t.bid else 0 end;
    if coalesce((select bal from game.bank where player=me),0)+back<p then raise exception 'no_money'; end if;
    if t.bidder is not null then perform game.bank_add(t.bidder,t.bid,'bidback',''); end if;
    perform game.bank_add(me,-p,'bid','');
    update game.trades set bid=p, bidder=me, n=t.n+1, ends=greatest(ends,now()+interval '2 minutes') where id=o;
    if p=t.buy then perform game.auc_done(o,me,p); return json_build_object('ok',true,'won',true); end if;
    return json_build_object('ok',true);
  end if; raise exception 'bad_act'; end $$;
revoke all on function game.bank_add(uuid,bigint,text,text), game.auc_settle(), game.auc_done(uuid,uuid,int) from public;
revoke all on function public.tgj_auc(text,text,jsonb) from public; grant execute on function public.tgj_auc(text,text,jsonb) to anon, authenticated;
do $mig$
declare r record; d text; begin
  for r in select * from (values
  (1,'game','good',$a$'nm','lk','p','mk']='{}'$a$,$b$'nm','lk','p','mk','l']='{}' and (not i?'l' or i->>'l'~'^([1-9][0-9]?|100)$')$b$),
  (2,'game','hero_bad',$a$    v:=game.num(o->'el');$a$,$b$    v:=game.num(o->'l'); if v is null or v<>trunc(v) or v not between 0 and 100 then return 'gear_l'; end if;
    v:=game.num(o->'el');$b$),
  (3,'game','hero_bad',$a$  if game.hero_w(h) is null then$a$,$b$  -- 穿在身上的裝備，等級不能比自己高
  if exists(select 1 from (select h->'w' g union all select h->'a' union all select value from jsonb_each(game.obj(h->'eq'))) q where game.num(game.obj(q.g)->'l')>l) then return 'gear_l'; end if;
  if game.hero_w(h) is null then$b$),
  (4,'game','owing',$a$t.status='sold' and not t.got$a$,$b$t.status='sold' and not t.auc and not t.got$b$),
  (5,'public','tgj_trades',$a$where status='open' and at<now()-interval '3 days' returning$a$,$b$where status='open' and not auc and at<now()-interval '3 days' returning$b$),
  (6,'public','tgj_trades',$a$  return json_build_object($a$,$b$  perform game.auc_settle();
  return json_build_object(
   'top',(select coalesce(json_agg(t.id),'[]') from game.trades t where t.auc and t.status='open' and t.bidder=me),
   'next',(select min(extract(epoch from t.ends-now())) from game.trades t where t.auc and t.status='open' and (t.seller=me or t.bidder=me)),$b$),
  (7,'public','tgj_trades',$a$where t.status='open' order by$a$,$b$where t.status='open' and not t.auc order by$b$),
  (8,'public','tgj_trades',$a$(select t.id,t.item,t.price,case when$a$,$b$(select t.id,t.item,t.price,t.auc,case when$b$),
  (9,'public','tgj_trade_buy',$a$t.status<>'open' or$a$,$b$t.status<>'open' or t.auc or$b$),
  (10,'public','tgj_trade_cancel',$a$where id=tid and seller=me and status='open'$a$,$b$where id=tid and seller=me and not auc and status='open'$b$),
  (11,'public','tgj_trade_sell',$a$t.seller=me and t.status='open')>=10$a$,$b$t.seller=me and not t.auc and t.status='open')>=10$b$)
  ) v(i,sc,fn,a,b) order by i loop
    select pg_get_functiondef(p.oid) into strict d from pg_proc p join pg_namespace s on s.oid=p.pronamespace where s.nspname=r.sc and p.proname=r.fn;
    if strpos(d,r.b)>0 then continue; end if;
    if (length(d)-length(replace(d,r.a,'')))/length(r.a)<>1 then raise exception 'patch % does not match', r.i; end if;
    execute replace(d,r.a,r.b);
  end loop; end $mig$;
