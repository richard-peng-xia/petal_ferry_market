# 花渡小集 (Petal Ferry Market)

A single-player, Chinese-language Arcade Idle market for iPad Safari: eight river scenes reached by ferry, a stack on your back, crowds of customers, hireable helpers, conveyor belts and machines, a herb apothecary and a lakeside inn. Personal use only; no ads or purchases.

See `CHANGELOG.md` for what this iteration changed and `GDD.md` for the design and economy tables.

## 更新部署（中文说明：同一个 Netlify 项目，网址不变）

存档保存在 iPad 的浏览器里，并且**跟网址绑定**。只要网址不变、Home Screen 图标不删，进度就一直在。

**每次更新这样做：**

1. 解压 **Petal-Ferry-Market-Deploy.zip**，确认解压出来的文件夹里直接就有 `index.html`。
2. 在电脑上登录 Netlify，打开你**已有的**那个站点（Sites → 点进去），进入 **Deploys** 页面。
3. 把整个文件夹拖到 Deploys 页面上写着 "Drag and drop your site output folder here" 的区域。几秒后状态变成 Published 就完成了，网址和以前一样。
4. 在 iPad 上打开游戏：如果游戏已经开着，屏幕上方会出现"**新版本可用，点此更新**"，点它就行（会先保存再刷新）；如果没开着，直接从图标启动就是新版本。
5. 打开 设置，最底下会显示版本号和构建时间，可以核对是否更新成功。

**不要做的事：**

- 不要去 [Netlify Drop](https://app.netlify.com/drop) 首页新建站点：那会得到一个**新网址**，新网址上是空白进度。
- 不要删除 Home Screen 上的图标再重新添加，也不要在 Safari 里"清除网站数据"：这两样都会清空本地存档。
- 不要改站点名称或自定义域名（网址一变，旧存档就找不到了）。如果一定要换网址，先在设置里**导出存档码/下载备份文件**，到新网址再导入。
- **导入存档要在主屏幕图标打开的游戏里做，不要在 Safari 里做**：Safari 和主屏幕图标各有一份独立的存档，在 Safari 里导入不会改变图标里的进度。导出也一样，在你平时玩的那个入口里操作。
- 更新前顺手导出一份存档码也不错（设置 → 存档与备份 → 导出存档码），虽然不是必须的。

**首次安装：** 在 iPad Safari 打开网址，**分享 → 添加到主屏幕**，横屏从图标启动。第一次点击后才会有声音。游戏需要 HTTPS，直接双击 `index.html` 打不开。

## 用 GitHub + Netlify 自动部署（中文说明）

以后不用再拖 zip：把源码放到 GitHub，Netlify 从源码自动构建、自动上线，**网址不变，存档不变**。源码包里已经带了 `netlify.toml`（构建命令、发布目录、Node 版本）和 `.nvmrc`。

**第一次：把源码传到 GitHub**

1. 在 GitHub 新建一个仓库（Private 即可），例如 `petal-ferry-market`，不要勾选"添加 README"。
2. 解压 **Petal-Ferry-Market-Source.zip**。方法一（网页）：打开新仓库页面，点 **Add file → Upload files**，把解压出来的 `petal-ferry-market` 文件夹里的**全部内容**（不是外层文件夹本身）拖进去，写一句提交说明，点 **Commit changes**。方法二（GitHub Desktop）：Add → Add existing repository，选解压出来的文件夹（里面已经有一个 git 提交），然后 Publish repository。
3. 以后每次更新：把新版源码覆盖上传（或在 GitHub Desktop 里 Commit 并 Push）。

**把现有 Netlify 站点连到这个仓库（不要新建站点）**

1. 登录 Netlify，打开你现在的站点 → **Site configuration**（旧版叫 Site settings）→ **Build & deploy** → **Continuous deployment**。
2. 点 **Link repository**（或 **Link to Git repository**），选 GitHub，授权后选刚才的仓库和 `main` 分支。
3. 构建设置会自动从 `netlify.toml` 读取：Build command `npm ci && npm run build`，Publish directory `dist`，Node 22。如果页面要求手动填写，就照这三项填。
4. 保存后 Netlify 立刻构建一次。因为是同一个站点，网址和以前完全一样，iPad 上的存档不受影响。

**怎么确认部署成功**

1. 在 Netlify 站点页面打开 **Deploys**：最上面一条显示 **Published** 并且是绿色就成功了；显示 **Failed** 时点进去看日志（通常是构建命令出错）。
2. 在 iPad 上打开游戏（已经开着的话，几分钟内上方会出现"新版本可用，点此更新"），进入 设置，最底下的**版本号和构建时间**应该和 `package.json` 里的版本一致。
3. 部署后第一次打开会照常显示存档，不需要做任何事；如果想保险，更新前在设置里导出一次存档码。

**注意**

- 仍然不要在 Netlify Drop 首页新建站点，不要删除主屏幕图标，不要清除网站数据。
- 仓库里不要放 `node_modules`、`dist`（`.gitignore` 已排除），Netlify 会自己安装依赖并构建。

## Deploy (English)

Continuous deployment: push the source to a GitHub repository and link it to the **existing** Netlify site (Site configuration → Build & deploy → Link repository). `netlify.toml` sets `npm ci && npm run build`, publish `dist`, Node 22, and no-store caching for `version.json`. The URL stays the same, so the save stays. Manual alternative:

1. Unzip **Petal-Ferry-Market-Deploy.zip**; `index.html` must sit directly inside the folder.
2. Log in to Netlify, open your **existing** site, go to **Deploys**, and drag the folder onto the page. The URL stays the same, so the save stays with it.
3. On the iPad, if the game is open, tap **新版本可用** at the top (it saves first, then reloads). Settings shows the version and build time at the bottom.
4. Never create a new site on Netlify Drop for an update, never delete the Home Screen icon or clear website data: both lose the local save. Export a save code first if you must change the URL.

The game needs HTTPS (or `localhost`); double-clicking `index.html` will not work.

## Playing

- Drag anywhere on the ground to walk (floating joystick). Walk past 花田 to fill your stack, stand by 包花台 to unload, carry bouquets to 货架, then stand at 收银台 to serve the queue. Coins drop on the counter; walk over them.
- Signs with a price are pads: stand on them to pay gradually, or tap the price button at the bottom of the screen. 招工牌 hires a helper, 建造位 builds a machine, pink signs are decorations, and the broken dock at the end of each scene is the ferry to the next scene once the goal is reached.
- Top right: map (travel), sound, settings. Bottom right: 伙伴 (staff overview and upgrades), 升级 (stack, walk speed, machines).
- Everything you unlocked keeps running while you are in another scene or away.

## The estate (1.12.0)

Reed Landing (芦苇渡) now runs 78 tiles wide. East of the village lies an open estate: a flowing flower meadow you can sweep (it regrows), a winding path, a pond, the barn with a cow pasture (milk → cheese, and with honeycomb → ice cream), a sheep pen (wool → yarn), a farm shop, and an orchard. Ducks, cows and sheep wander in their pens, look up when you pass, and can be tapped for a small petting bonus once every 45 seconds. Milk also goes to the tea terraces' milk-tea table, yarn to the market street's knitting table (scarves), cheese to the windmill bakery and ice cream to the night stall. Since 1.13.0 the estate is bought as three parcels of land (fenced and overgrown until then); the passenger dock is on the shore just east of the meadow. Wandering turns up rare wildflowers, mushrooms, butterflies, fallen apples, three hidden chests and a picnic spot. A gentle day and night (16-minute days on the real clock), occasional light rain that waters the herbs, birds and wind in the grass; each can be turned off in Settings. A minimap sits under the counters; tap it for the full map with points of interest that show you the way. Buy a bicycle, then a pony, in 升级 and ride with the button above 伙伴. See GDD 7d and 7e.

## Bigger scenes (1.14.0)

Every other scene grew about 26 tiles east into open land with its own landmarks: a stream and footbridge on the herb hillside, a lake and gazebo by the inn, a canal park in the river town, a moon gate and lantern pond at the night market, a beach at the fishing harbour, a second windmill and sunflowers at the windmill village, and a hilltop pavilion with bamboo on the tea terraces. Each has finds, a hidden chest and a resting place. The working areas did not move; the lanes everywhere are now winding paths, and passenger docks sit on the shore by the shops. See GDD 7f.

## New shops (1.15.0)

Shops are small businesses inside a scene, each with its own plot to save up for, three products sold only at its own counter, its own helpers, hire pads and machines, and one mechanic of its own. Ingredients from other scenes arrive on the ordinary boat. The first is the **饺子铺 Dumpling House** in the night market's open land: chives grow in the courtyard, flour and duck eggs come by boat, an assembly line makes dough, filling and raw dumplings, and a big steamer stacks up to six baskets and steams them all at once (24 dumplings per stack). A second plot adds a frying pan for pan-fried dumplings and a pot for sweet rice balls. The second (1.16.0) is the **陶艺坊 Pottery Studio** on both banks of the herb hillside's stream: clay dug by the water, a potter's wheel, a big kiln that fires eight blanks at once and now and then turns out a rare 窑变 glaze that a collector buys on the spot, a pot press, and a vase table that puts bouquets from the village into cups. The third (1.17.0) is the **拉面馆 Noodle House** in the windmill village: the second windmill grinds its own wheat, the noodle master pulls each dough six times (2, 4 … 64 strands) into eight portions, three pans make plain, scallion-oil and egg noodles, and customers sit down at tables on a plank deck to eat while a cleaner clears the bowls. The world map shows each shop as a goal with its price, or as open. See GDD 7h for the six ideas proposed and the measurements.

## The town (1.18.0)

A new scene, 小镇, reached by ferry from the tea terraces (300 items sold there and 150,000 coins). It starts as an empty meadow with a town square by the pier. Tap 建造 to open build mode: tap a building card, drag the ghost (it snaps to the grid, green where it fits, red where it does not) and tap ✓; drag a road to paint it; tap a building to move, turn or remove it (80 % back); 撤销 takes back the last action. Dragging the map pans it and never places anything. Homes fill with residents once a road joins them to the square; they walk the roads to the town's shops (早点铺, 花店), which sell goods shipped in by boat. The town grows a level as it fills, opening more land and bigger homes. Since 1.19.0 the town grows: building sites (faster with a builder or with you standing by), decorations (flower beds, benches, street lamps, a fountain, parks, a bandstand) that make nearby homes happier, residents who wish for goods from your other scenes, litter that a street cleaner sweeps, two more shops, and levels that need happiness as well as residents. See GDD 7i for the design of the town and of the coming cozy defense scene.

Since 1.22.0 roads have their own tool (GDD 7j): 小路 turns it on until 退出铺路. One finger draws a road under the finger (a fast swipe fills every cell in between), 直线 lays a straight road or one with a single corner, 橡皮 takes road up along the finger (80 % back); the stroke shows as joined road with its price above the finger and is laid when the finger lifts, as one action. 撤销 / 重做, 自动连路 (the shortest roads to every building no road reaches, shown with their price first), a sign over every building without a road, and two fingers to pan and pinch-zoom (also ＋ / －) in every build mode.

## 守护田园 Field Guard (1.20.0)

A cozy defense scene, reached by a second ferry from the windmill village (300 items sold there and 120,000 coins). A long valley: three dirt paths wind from the west edge to a golden pumpkin field and its red storehouse. Between waves, tap 建造 and place scarecrows, sprinklers (they also slow everything nearby) and a watchdog kennel beside the paths, with the same one-finger build mode as the town (drag, snap, green/red, move, remove for 80 %, undo; the paths stay free). Tap 下一波 when ready: rabbits hop along the paths and, from wave 2, crows fly straight for the field. Defenses frighten them gently; a frightened one turns tail with a puff, a squeak and its coins. One that reaches the field takes a couple of pumpkins, never anything else. A wave with nothing lost pays a bonus and a cartful of pumpkins with a fanfare. Waves grow by three each time and only come when you tap. The field's pumpkins ship by boat to the town's breakfast shop. Since 1.21.0: field mice in little swarms and moles that dig under the path (only cats and net traps catch them); cats, bee hives, net traps (the one defense that goes on a path) and wind chimes; every defense goes up to level 3 for coins and goods shipped into the valley's supply shed (scarves, honey, grilled and dried fish, yarn, clay cups); and a 自动来波 switch that lets waves come on their own, even while you are in another scene. See GDD 7i.

## Save conversion in 1.4.0 (中文见更新说明)

Income grew about 2.5× (sweep harvests, batch piles, bulk buyers, faster processing), so every cost is multiplied by `ECON = 2.5` in `src/data.ts`, and the v4 → v5 migration multiplies cash, pad progress, offline income rate and coin drops by the same factor. Unlocks, staff, machines and upgrade levels carry over unchanged; the stack upgrade keeps its level with the new, larger capacity; the harvest tool starts at level 0. Field stock is capped to the new 40 plants; shelf and crate stock is kept. The player sees a one-time 存档已按新经济换算 toast.

## Backups and save safety

- Autosave every 5 seconds, after every purchase, and immediately on pagehide / visibilitychange / freeze / blur (iPad can close the app abruptly). `navigator.storage.persist()` is requested at launch.
- Every save carries a schema version (currently 13). Older saves migrate one step at a time (1 → 2 → … → 13); unknown fields are kept, nothing is reset. `PFM1.` … `PFM12.` codes import fine. Since 1.9.0 a save records the slot order of every shelf, crate and landing pile (`cols`), and loading remaps counts by item, so product lists can grow or change order without a positional migration (run `node tools/cols.mjs > src/cols-v<N>.json` before changing lists only if a build older than 1.9.0 must still be migrated). On every load the station slot arrays are padded to the current item lists (`repair()`), so adding products to shelves can never corrupt a save again (1.6.0 fixed exactly that), and the v7 migration returns or refunds goods that were stranded where nothing could use them, listing them once in a 存档已整理 panel.
- Five rolling snapshots (every 2 minutes of play, plus after purchases) live next to the main save. If the main save is missing or corrupted, the newest valid snapshot is restored automatically and a toast says so.
- **设置 → 存档与备份 → 导出存档码**: copies a `PFM3.` code and offers **下载备份文件** (a `.json` file for the Files app). **导入存档码** accepts a pasted code or **从文件导入**, with a confirmation step. Settings shows "上次备份：N 天前" and reminds you after 3 days.
- There is no service worker, so an update can never clear IndexedDB. The game polls `version.json` (at launch and when it returns to the foreground, at most every 5 minutes); a newer build shows **新版本可用** after saving, and only reloads when you tap it.

Safari and the Home Screen icon can keep separate data; use the same URL and launch method.

### Keep your real save as a test fixture

Put your exported code in a text file under `tests/fixtures/` (for example `tests/fixtures/my-ipad.txt`, one code per file). `npm test` then checks, on every build, that the code decodes, migrates to the current schema with money, unlocks, staff, machines, upgrades and station state intact, imports through the settings UI in a headless browser, and survives a reload; `tests/saves.mjs` also prints what the migration tidied up for that save. The fixtures shipped in the repository are bot-played saves (`v2-bot45`, `v3-bot60`) plus `v5-stale`, a 1.4.0-shaped save with short slot arrays and stranded goods.

## Custom music and sounds

Put MP3s in the deploy folder's `audio/` directory and list them in `audio/audio.json`:

```json
{ "files": ["music-village.mp3", "music-inn.mp3", "sfx-cash.mp3"], "probe": false }
```

Names: `music-village`, `music-hill`, `music-inn`, `music-town`, `music-night`, `music-pier`, `music-wind`, `music-tea`, and `sfx-pick`, `sfx-put`, `sfx-cash`, `sfx-unlock`, `sfx-gold`, `sfx-ready`, `sfx-hire`, `sfx-build`, `sfx-sail`, `sfx-pay`, `sfx-sad`, `sfx-rush`, `sfx-tip`, `sfx-region`, `sfx-ship`. Unlisted names keep the built-in synthesized versions. `audio/README.txt` repeats this.

## Game feel (1.4.0, movement retuned in 1.5.0 and again in 1.6.0)

- Movement: 2.6 tiles/s base (five +8 % upgrades to 3.6), velocity smoothing with a 6/s chase so starts and stops are gentle; dust puffs while running. Settings → 移动速度 (慢/正常/快) scales it ×0.8/1/1.2. The camera keeps a 70 × 30 px dead zone and eases toward the player (4/s); shake is rare (20+ plants in one step), at most 2 px, and Settings → 镜头晃动 turns it off.
- Staff wear full job-colour vests with a white collar and a distinct hat (farm green + straw hat, kitchen white + toque, inn blue + bandana, shipping orange + dock cap, shop yellow + cap, craft purple + beret) and a ringed job badge above the head; Settings → 显示伙伴名字 adds their name. Customers wear warm casual pastels only, with visors, flower pins, bows or glasses, show the item they want in a thought bubble, stroll before browsing and carry a bag after buying. In the 伙伴 panel, tapping a helper's row (or its 找到 button) glides the camera to them.
- Harvesting: fields are walkable; each has 40 plant slots (bit mask `st.m`). Plants within the tool's radius (1.15 / 1.4 / 1.7 / 2.2 / 3 tiles for 木镰刀 / 铁镰刀 / 长柄大镰刀 / 推式割草机 / 小型收割车; the mower is pushed low in front and the cart trails behind on turning wheels, both small and behind the character, shown only inside fields unless Settings → 显示收割工具 says otherwise; a ground ring shows the reach, and the upgrade row previews the next tool) are cut at 14–45 per second, fly onto the stack in arcs, and regrow 2 every 0.5–0.9 s with a pop. Big sweeps shake the camera; quick pickups form a streak with rising pitch and bonuses at 10/25/50/100.
- Quantities: stack 10 → 120, shelves/crates/landings/benches hold 40, batch sources (eggs ×4, honeycomb ×3, fish ×35 per tide), bulk buyers (2–16 items), coin piles that stream to the player, rolling money counter with 万/亿 formatting.
- Settings → 特效强度 (低/中/高) scales particles and shake. `tests/feel.mjs` (with `VIDEO=dir`) records the feel as a webm plus screenshots.

## Debug panel

Tap the **top-left coin counter five times within 2.4 seconds**: +500 / +5,000 cash, 解锁全部区域, 召来20位客人, 送所有机器, 模拟离开1小时 (runs offline earnings and the boat's missed trips), 鸟瞰整个场景 (the whole scene from above), 下雨 (rain now, on/off), 时间快进一分钟 (a sixteenth of a day), 5× speed, frame-rate display, reset (clears the save) and erase. Cash and unlocks from the panel are real in the current save.

## Cross-scene deliveries

Every scene has a 发货箱 crate and a 到货区 landing pile on its pier once the second scene is open. One delivery boat calls at all open piers on a schedule (30 s, upgradable in 升级 to 22 s and 15 s; 30/50/80 items per trip). On each call it first unloads everything bound for a scene onto that scene's landing pile, then loads every crate, so goods ride the boat for one period with their icons on deck and arrive on the next call. A crate only accepts goods that some open scene can use, and the boat only loads what the destination's open counters can still take (minus what already waits on its landing pile or on the boat): nothing is ever shipped to a place that does not need it, and surplus stays on the output pile or sells locally. Tap a crate to see contents, destinations, the next load, the boat's cargo and the countdown. Shops each sell three to five products of their own kind and every product is sold in one or two fitting places (1.11.0); logistics is request-driven: counters, workshops and crates post what they need, and helpers, conveyors, sorters and the boat fill those requests. Tap a counter to choose what it accepts and a target stock, a conveyor to filter what it carries, a helper to assign products or routes; a ⚠ badge explains any request that cannot be filled. Every production station, field, crate and landing pile near the player shows a 发往/送往 sign with its transport method; every product row (and every item on the stack) has a 详情 card with price, origin, uses, counters, transport and demand; 物流总览 draws live routes with travelling markers, goods per minute, shortages and surpluses. Each item has a per-boat limit (不限 / 关 / 5 / 10 / 20) and a destination choice: 自动 scores the places that ask for it by room × import premium × demand wave and shares each load in proportion, or one named destination, or 不发. Requests are finite (a workshop keeps six batches of each ingredient, a counter half a shelf, unless you set a target), and the boat shares its hold between the piers in proportion to what waits at each, so one scene's exports can never fill it every call. Tap 详情 on any product row for its info card (price, origin, uses, counters per scene with their price, current demand). 物流总览 (from the map or a crate) draws the eight scenes, the routes of the last five minutes with goods per minute, and the shortage list. Every production station and crate near the player shows a 发往：… sign with the transport method.

Staff and machines on the shore row: 发货员 (hire pad left of the crate) carries finished goods to the crate; 码头搬运工 (hire pad right of the landing pile) carries arrivals to the counters; a 传送带 build pad feeds the crate from the main output pile (it yields to the player standing at that pile); a 码头吊臂 build pad unloads the landing pile by itself. Before a dock worker or crane exists, a free dock hand (a handcart by the pile) carries one arrival every 4 s, so the chain never stalls. Walking past the landing pile also picks up what the counters need. Goods that wait on a landing pile for 12 s raise the gentle hint 码头有货待取 with an arrow to the pile; a crate whose goods have no destination room says 目的地已满，先留着. Shelves that ran out of an imported item show 缺货：需要某地的某物, and the hint bar points to the right dock or landing pile. Deliveries continue while you are elsewhere; while the game is closed, up to 30 boat trips are caught up on return, with crates and landings worked between trips.

## Known issues

- Balance was tuned with an automated player; expect a person to reach scene 2 around 15 minutes, the first conveyor around 20–25, scene 3 around 40–45. Once the night market is automated there is nothing left to buy; a prestige or decoration sink is the next design step.
- Helpers and customers walk through each other and through the player.
- The inn's single housekeeper is slow with six rooms until upgraded or the towel rail is built.
- Headless tests cannot check real iPad audio, the Safari toolbar or sustained frame rate; please confirm on the device.

## Next steps

- Prestige loop or seasonal decorations as a late-game cash sink.
- Second helper per job (or a helper level that adds an assistant) for the inn and the kitchen.
- Optional offline start (service worker) so the Home Screen icon launches without a connection.
- Quests / daily goals that use the competing-task system.

## Developer notes

Node 22.12+. In the source folder run `npm ci`, then `npm run dev` or `npm run build` (output in `dist/`). Set `CHROME` to a Chromium binary and run `npm test` after building:

```bash
npm run build
CHROME=/path/to/chromium npm test
```

- `tests/sim.mjs`: pure-simulation checks (stacking, hires, belts, herb loop, inn loop, 30 simulated minutes).
- `tests/boat.mjs`: the shipping chain with no help from the player (crate → boat → landing pile → counter) from the source scene and from the destination scene, with an old save's short slot arrays, with goods nobody uses (never shipped), the per-destination stock limit, offline trips, and the 码头有货待取 warning.
- `tests/auto.mjs`: fully automated chains with no player (eggs → café, jam → bakery and café, a filtered conveyor, the sorter, a helper assigned to one product, counter accept/target, warnings).
- `tests/estate.mjs`: the estate (1.12.0): milk → cheese / ice cream / milk tea and wool → yarn → scarf with no player, the farm shop, the bakery and night stall buyers, animals wandering, greeting and petting, the v11 → v12 migration.
- `tests/explore.mjs`: land parcels and fences, never getting stuck, discoveries, chests and the picnic, riding, rain and the day, the v12 → v13 migration.
- `tests/scenes.mjs`: every scene grew, docks on the shore, every station, pad, dock, chest and resting place reachable from the landing, the open land pays out, helpers saved inside a landmark step out.
- `tests/routes.mjs [--table] [--gaps]`: the routing audit: every route between stations in a scene and the jobs and machines that carry it; fails if a route has no job.
- `tests/delivery.mjs`: on the 240-minute bot save (and `tests/fixtures/my-ipad.txt` when present): bread and jam reach the jam bun table and buns are made; cheese reaches the farm shop and, by boat, the windmill bakery counter; the 需要雇佣 line appears without the helper, names the job and pad, goes away after hiring, and says busy when a hired helper has not come.
- `tests/shops.mjs [shop]`: every new shop (`dumpling`, `pottery`, `noodle`) on the 90- and 240-minute bot saves (and `tests/fixtures/my-ipad.txt` when present): each helper is named by the 需要雇佣 line when missing; with its staff hired the shop runs 15 minutes alone (ingredients arrive by boat, every station makes its product, customers buy every product, big batches, rare glazes, customers eating in); its state survives a save and load.
- `tests/shops-play.mjs [shop]` (browser): the shop as a goal in the top hint and on the map, buying the plot and the opening banner, running with its staff at a smooth frame rate, the staff overview, the 需要雇佣 line; `SHOTS=dir` saves the pictures.
- `tests/town.mjs`: the town on the 240-minute bot save (and `tests/fixtures/my-ipad.txt` when present): placing, refusing (square, area, level, overlap), moving, turning, removing (80 %), undoing, road strokes; roads join buildings to the square; residents move in only where a road leads and walk the roads to the shops and buy; the boat stocks the shops; the layout survives a save and load; older saves get an empty town.
- `tests/town-play.mjs` (browser, touch as on an iPad): build mode, a painted road stroke laid on ✓, a ghost red on the square and green by the road, panning places nothing, select / turn / move / remove / undo, residents, frame rate, day and night, the layout after a reload; `SHOTS=dir` saves the pictures.
- `tests/town-grow.mjs`: building sites (alone, with the builder, with the player by), happiness from decorations and its effect on spending, litter and the street cleaner, wishes granted by sales, level 3 waiting for happiness, the town running on its own with its staff, save/load and the 14 → 15 migration.
- `tests/town-grow-play.mjs` (browser): a big grown town's frame rate, build mode with happiness on the homes, a park's reach ring, a building site, day and night; `SHOTS=dir` saves the pictures.
- `tests/guard.mjs`: 守护田园 on the 240-minute bot save (and `tests/fixtures/my-ipad.txt` when present): placing (never on a path, another defense or the field), moving, selling (80 %), undo; wave 1 undefended is lost (only pumpkins go), the same wave defended is cleared with coins and the bonus, wave 2 with crows too; stragglers run off after the wave; leaving mid-wave ends it with nothing lost; the layout and the wave counter survive a save and load; pumpkins ship to the town's breakfast shop; older saves get the valley empty.
- `tests/road.mjs`: the road tool's rules: cells along any finger movement are side-joined end to end, straight and L-shaped roads, the eraser (80 %), undo and redo for roads and buildings, 自动连路 (loose roads used, every building joined, a chime each), loading a save forgets the previous one's history, and a town saved by 1.21.0 (`tests/fixtures/v16-town.txt`) loads with every road, building and defense exactly in place.
- `tests/road-play.mjs` (browser, iPad size, touch): a fast swipe lays a continuous road, a fast diagonal swipe a side-joined one, 直线 straight and L-shaped roads exactly, the eraser, undo and redo, two fingers pan and pinch-zoom and lay nothing, the sign over a building with no road and 自动连路 (plan and price first), the time from a pointer move to the tile drawn and the frame rate while drawing and laying a long road in a big town, a building ghost's price on ✓ and a second finger putting it back, the roads after a reload; `SHOTS=dir` saves the pictures, `LATENCY=1` prints every latency sample.
- `tests/guard-depth.mjs`: mice and moles in later waves; moles pass under everything but cats and net traps; a net trap on a path catches three and is set again; a wind chime slows without frightening; upgrades need shed goods brought by boat, are stronger, undo and selling give back; 自动来波 runs waves while the player is away; a wave of 71 is cheap; levels, nets and the switch survive a save.
- `tests/guard-depth-play.mjs` (browser): the new cards, a net trap red beside a path and green on it, upgrading a hive (and undoing it), 自动来波 counting down and bringing wave 9 (47 pests) at a smooth frame rate, everything after a reload; `SHOTS=dir` saves the pictures.
- `tests/guard-play.mjs` (browser, touch as on an iPad): 下一波 shows in the valley, build mode with the defense cards, a ghost red on a path and green beside it, select / move / remove / undo, 14 defenses placed by touch, a wave frightened off and cleared with coins, the frame rate during the wave, the layout and wave counter after a reload; `SHOTS=dir` saves the pictures.
- `tests/shots-glaze.mjs`, `tests/shots-pull.mjs`: pull-request pictures of the kiln's rare glaze and of the noodle pulling table (`SHOTS=dir`).
- `tests/hint.mjs` (browser): the same lines on screen after importing modified bot saves, hiring on the pad, the staff overview's 搬： lines; `SHOTS=dir` saves the pictures.
- `tests/autodiag.mjs [minutes]`: automation diagnostic (full piles, starved stations, idle helpers, blocked belts).
- `tests/mkstale.mjs`: regenerates `tests/fixtures/v5-stale.txt`.
- `tests/shots-ship.mjs`, `tests/shots-tools.mjs`, `tests/shots-staff.mjs`, `tests/shots-cart.mjs`, `tests/shots-auto.mjs`, `tests/shots-estate.mjs`, `tests/shots-explore.mjs`, `tests/shots-scenes.mjs`: the pull-request screenshots (`SHOTS=dir`).
- `tests/pace.mjs [minutes]`: pacing bot; prints the unlock timeline and income per 5 minutes (`npm run pace`).
- `tests/play.mjs`: headless browser checklist (joystick, stack, hires working alone, crowds and queues, conveyor, ferry, herb loop, inn loop, save round-trip, no console errors).
- `tests/layout.mjs`: HUD bounds at iPad sizes, resize, pagehide/pageshow.
- `tests/perf.mjs`: frame rate with 40 customers and all machines.
- `tests/migrate.mjs`: imports a v1 code made by the previous build's encoder, then every fixture in `tests/fixtures/` through the UI.
- `tests/saves.mjs`: decodes and migrates every fixture, compares progress field by field, keeps unknown fields, runs the result.
- `tests/update.mjs`: corrupts the main save and checks recovery from a rolling snapshot; mocks a newer `version.json` and checks the update button.
- `tests/mkfixture.mjs [minutes] [name]`: writes a bot-played fixture with the current encoder.
- `tests/shot.mjs`: scripted screenshots (`STEPS="dbg;tap #unlockall;..." SHOTS=dir node tests/shot.mjs`).

Text lives in `src/zh-Hans.csv`; `tools/prepare.mjs` (run by the build) regenerates `src/text.json`, `index.html`, the manifest and the version stamps (`src/version.json`, `public/version.json`), and rejects Latin letters in the Chinese column. World data (scenes, stations, jobs, machines, prices) is in `src/data.ts`, rules in `src/game.ts`, art in `src/art.ts` (`npm run icons` regenerates the icons), rendering in `src/scene.ts`, HUD in `src/main.ts`, music in `src/audio.ts`.
