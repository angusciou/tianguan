# 天冠紀

45 度視角的公共世界與回合制國戰遊戲。純靜態網頁，後端是 Supabase。

## 檔案

| 檔案 | 內容 |
|---|---|
| `rpg.js` | 冒險世界的數值、任務、配方、國家方向 |
| `world.js` | 冒險世界的畫面與操作 |
| `atlas.js` | 預算圖在 `art/props.webp` 裡的位置 |
| `data.js` | 國戰的地圖資料、陣營、劇情、事件 |
| `engine.js` | 國戰規則與電腦對手 |
| `ui.js` | 標題、國戰畫面、對話框 |
| `net-supabase.js` | 連線層，要換後端只改這個檔案 |
| `supabase/*.sql` | 資料庫結構，依序是主結構、交易所、任務之國、守軍與國家戰爭 |
| `tools/` | 產生地圖與角色圖的程式，僅供參考 |

## 後端

資料在獨立的 `game` schema，前端無法直接讀寫，只能呼叫 `public.tgj_*` 函式。
玩家身分是瀏覽器產生的金鑰，資料庫只存雜湊值，不使用 Supabase Auth。

角色的等級與金錢由前端計算，因此懂技術的人可以竄改自己的角色。

完全移除遊戲後端：

```sql
drop schema game cascade;
do $$ declare r record; begin
  for r in select p.oid::regprocedure f from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname like 'tgj\_%'
  loop execute format('drop function %s', r.f); end loop; end $$;
```

## 素材授權

- 冒險世界的人物、怪物、建築與地面：自製 3D 模型預先算圖（`tools/3d`）
- 國戰角色與道具圖示：Dungeon Crawl Stone Soup tiles（CC0）
- 樹木、岩石：Kenney Roguelike/RPG Pack（CC0）
- 音樂：Ninja Adventure，pixel-boy 與 AAA（CC0）
- 字型：Cubic 11 俐方體（SIL OFL 1.1）
- `vendor/supabase.js`：supabase-js（MIT）
