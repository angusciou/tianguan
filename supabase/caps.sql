-- 國庫上限統一為一億：市集稅收和戰利品原本用一千萬，會把超過的國庫砍掉
do $do$ declare f regprocedure; s text; c int; begin
  foreach f in array array['public.tgj_trade_buy(text,uuid,integer)','public.tgj_war(text,text,text,jsonb)']::regprocedure[] loop
    s:=pg_get_functiondef(f); c:=(length(s)-length(replace(s,',10000000)','')))/length(',10000000)');
    if c<>1 then raise exception 'changed % %',f,c; end if;
    execute replace(s,',10000000)',',100000000)'); end loop; end $do$;
