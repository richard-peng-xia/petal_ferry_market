# 花渡小集 (Petal Ferry Market): design document, big-iteration sections

The original GDD was not included in the hand-over, so these sections describe the shipped design in full. All in-game text is Simplified Chinese; keys refer to `src/zh-Hans.csv`.

## 1. Vision

A cozy Arcade Idle for iPad Safari. You are a market keeper on a river: walk past things to pick them up, walk to things to unload, and spend coins on pads that hire helpers, build machines and open the next ferry. Progress changes the shape of the work (from carrying everything yourself to watching a chain run) and the shape of the world (from one village to five scenes reached by boat). No ads, no purchases.

## 2. World and scenes

| # | Scene | Width (tiles) | Theme | Unlock goal (in previous scene) | Ferry fee |
|---|-------|---------------|-------|----------------------------------|-----------|
| 1 | 芦苇渡 | 46 | flowers, eggs, berries, honey, village market | — | — |
| 2 | 药草坡 | 46 | herb terraces, drying rack, tea pot, balm stove, apothecary | 220 items sold in 芦苇渡 | 3,600 |
| 3 | 湖畔客栈 | 50 | front desk, 6 rooms, laundry, bathroom, café, hot spring | 250 items sold in 药草坡 | 6,000 |
| 4 | 河畔镇 | 56 | lotus pond, fryer, mill, oven, burger bench, pass, tables, market street | 80 check-ins at the inn | 9,000 |
| 5 | 花灯夜市 | 40 | coloured paper, candles, lantern bench, sugar pot, sugar-painting board, night stall | 100 meals served in 河畔镇 | 15,000 |
| 6 | 渔港码头 | 46 | catch basket (tide), fish grill, drying racks, seafood stall, lighthouse | 200 items sold in 花灯夜市 | 20,000 |
| 7 | 风车面包村 | 46 | wheat field, windmill (wind), bread oven, jam-bun table, bakery counter | 200 items sold in 渔港码头 | 28,000 |
| 8 | 茶山梯田 | 50 | two tea terraces, cable car, roaster, honey-tea table, tea house with tables, tea stall | 220 items sold in 风车面包村 | 38,000 |

- Each scene is 3–4 iPad screens wide. The camera follows the player; locked areas are visible behind fences and a broken dock.
- The gate shows the goal progress until reached, then its price; stand on it (cash drains) or tap 出发/修好渡口.
- The ferry ride is a 2.4 s overlay: water, ripples, the boat with the player and stack on deck, the destination name, music crossfade. The player arrives at the new scene's dock.
- Everything unlocked keeps running when you are elsewhere. Off-screen scenes use straight-line movement and the same production rules.
- Away earnings: a rolling average of non-player income (`rate`) × seconds away × 0.6, capped at 8 hours. The delivery boat's missed trips (up to 30) are run on return.

### 2b. Cross-scene supply: the delivery boat

- Each scene has a 发货箱 crate on the pier at the bottom shore. Crates exist as soon as the second scene is open. A crate accepts the products made in its scene that some shelf or counter elsewhere lists (derived from the data, not hand-written).
- One boat serves the whole river on a fixed schedule: period 30 / 22 / 15 s and cargo 30 / 50 / 80 by level (upgrade in 升级, 1,200 then 2,600 base). Each call docks at every open pier at once, in two phases (1.6.0): first everything on board bound for a scene is unloaded onto that scene's landing pile, then every crate is loaded. Goods therefore ride the boat for a whole period, with their icons on deck, and arrive on the next call.
- The crate tag shows 下一班 N 秒 and a progress bar; the boat sails in from the right 3 s before the trip, waits 2.5 s, then leaves to the left. Shelves with an imported item at zero show 缺货：需要{scene}的{item}; the hint system points to the crate in the producing scene (and to the item's source if the stack is empty).
- Imports by scene: 药草坡 sells village honey; 湖畔小咖啡 sells bouquets, tea, jam; 河畔镇 street shelf sells jam, honey, balm; 花灯夜市 sells bouquets, honey, tea; 渔港码头 sells crisps and honey; 风车面包村 sells tea and needs village jam for jam buns; 茶山梯田 sells bread and needs honey for honey tea. Foreign goods sell for 1.5× price.
- Helpers whose routes include the crate (stockers, the grill cook, the baker, the roaster) prefer an empty crate slot; the player can unload the stack into the crate at any time.
- **Landing pile (到货区):** the boat unloads imports onto the receiving scene's landing pile (40 per item), never straight onto a counter. From there the player (walking past picks up what the counters need), a 码头搬运工, a 码头吊臂, or, before any of those exist, the **free dock hand** (1.6.0: one item every `DOCK_HAND` = 4 s, drawn as a handcart by the pile, also counted offline) carries them to the shelves and counters that import them. The chain never stalls; hiring makes it fast.
- **Where goods may go (1.6.0):** `destinations(g, from)` lists only open scenes with an *open* counter or workshop that imports g. Room there = Σ free slots at those stations − what already waits on the landing pile − what is on the boat for that scene, capped by the landing pile's capacity: that is the per-destination stock limit. A crate accepts an item (`canShip`) only if some open scene uses it at all, and `need(crate, g)` = min(crate room, total destination room − crate stock), so clerks, belts and the player never fill a crate with goods that cannot sail; surplus stays on the output pile or sells locally. A crate whose goods have had no destination room for 8 s shows 目的地已满，先留着.
- **Waiting warnings (1.6.0):** `landWait[r]` counts the seconds a landing pile has held goods without emptying; past `LAND_WAIT` = 12 s the hint bar says 码头有货待取 with the edge arrow and petal trail to the pile (`g.waiting`), and the pile's tag turns highlighted. Arrivals show a 到货 ×n banner above the pile.
- **Shipping staff:** every exporting scene has a 发货员 hire pad on the shore left of the crate (routes: each export product's output pile → crate); every importing scene has a 码头搬运工 hire pad right of the landing pile (routes: landing pile → every importing shelf/counter, choosing among the items it holds). Both have walk / carry / work upgrades like other helpers and appear in 伙伴 and 升级.
- **Dock machines:** 传送带 from the scene's main export pile to the crate (shore build pad, left) and 码头吊臂 at the landing pile (right) that moves one arrival to a counter every 1.4 s (1.1 s, 0.8 s with levels).
- **Crate settings:** tapping a crate shows contents with destinations, the next boat's load, the boat's current cargo and the countdown. Each item cycles 自动 → 不发 → 2 → 4 → 8 per boat; automatic ships only what some open scene can still take. Settings are saved (`s.ship`).
- Offline: `settle()` runs `floor(elapsed / period)` trips (max 30). Between trips, scenes with a clerk or crate conveyor move up to 3 × carry (+12 with a belt) items from output piles into the crate (only as far as `need(crate, g)` allows), and scenes with a dock worker or crane move the same budget from the landing pile to counters; without them the free dock hand moves `period / 4` items per trip.

| Scene | 发货员 | 码头搬运工 | 传送带→发货箱 | 码头吊臂 | hires needed for machines |
|-------|--------|-----------|----------------|----------|---------------------------|
| 芦苇渡 | 150 | — | 900 | — | 7 |
| 药草坡 | 350 | 300 | 1,100 | 1,300 | 8 |
| 湖畔客栈 | 600 (1.19.0: jam toast for the town) | 450 | — | 2,200 | 10 |
| 河畔镇 | 900 | 800 | 2,700 | 2,900 | 14 |
| 花灯夜市 | — | 1,400 | — | 5,200 | 18 |
| 渔港码头 | 2,200 | 2,100 | 6,200 | 6,800 | 22 |
| 风车面包村 | 2,800 | 2,600 | 7,200 | 7,800 | 25 |
| 茶山梯田 | 3,500 | 3,300 | 8,500 | 9,500 | 28 |
| 小镇 | — | 2,400 (送货员) | — | 6,000 | 4 |
| 守护田园 | 1,600 | 1,800 (1.21.0: upgrade goods for the supply shed) | 3,000 | 5,000 | 6 |

Scenes with no exports (the inn, the night market) have no clerk; the village imports nothing, so it has no dock worker.

### 2c. New-scene mechanics

- **Tide (渔港码头):** the catch basket does not grow; every 45 s a tide brings 8 fish (cap 16), with a countdown tag, a 涨潮啦 banner and two sailboats crossing the water. Grill (5 s) and drying racks (7 s, 2 fish) turn them into 烤鱼 70 and 鱼干 46.
- **Wind (风车面包村):** a slow phase `wind` advances 1 rad / 30 s; wind factor = 0.6 + 1.2 × (0.5 + 0.5 sin φ), i.e. a 3-minute swell between 0.6× and 1.8×. The windmill's grind time is divided by the factor, its blades turn at that speed, and the tag reads 风力 ×1.4. Bread (2 flour, 5 s) sells for 48; jam buns (bread + village jam, 4 s) for 90.
- **Cable car (茶山梯田):** a `cable` machine behaves like a belt (0.9 items/s, wider spacing) but is drawn as towers, a wire and gondolas carrying leaves from the high terrace to the roaster. Roasted tea (2 leaves, 5 s) sells for 90; honey tea (roasted + village honey, 4 s) for 120; the tea house is a pass counter serving roasted tea at tables (12 s stay).

## 3. Core loop, stacking and the 1.4.0 game feel

- Stack capacity 10 → 120 (`背篓容量`, 8 levels), walk speed 2.6 → 3.6 tiles/s (5 levels of +8 %, i.e. `walkSpeed(u) = 2.6 × (1 + 0.08u)`; 1.4.0 ran 4.8 → 9.6, 1.5.0 lowered the base to 3.5 with +12 % levels, 1.6.0 lowered it another 26 % and flattened the levels because it still felt dizzying), harvest tool (1.7.0: five tiers) 木镰刀 → 铁镰刀 → 长柄大镰刀 → 推式割草机 → 小型收割车 (cut radius 1.15 / 1.4 / 1.7 / 2.2 / 3 tiles, 14 / 17 / 21 / 30 / 45 cuts per second; upgrade costs 150 / 320 / 600 / 1,400 base). Costs in `prices` (× ECON). Helpers walk 2.7 → 3.9 tiles/s.
- **Harvest tool presentation (1.7.0, resized in 1.10.0).** All five tools are painted by `tool(level)` in `src/art.ts` with one style: soft ink outline, a silhouette that reads at 60–100 px, materials wood → iron → copper → red enamel → enchanted gold with a halo, sparkles and a petal flag. Scale is `0.62 + 0.05 × level` (about half the character's height). Tiers 0–2 are held and swing while cutting (`swing`); tier 3 (mower) is pushed low in front and tier 4 (cart) trails behind on the stack side, both drawn behind the character (depth y − 1) with separate `wheel` sprites turned by distance walked (`toolWheels` gives the axle positions), and faded to 50 % when they would cover a station's piles or tag (`covers`). Settings → 显示收割工具 (`toolShow`: 0 always, 1 only while harvesting, 2 hidden; default 1): with 1, the tool is drawn only while the character is inside a sweep field (`near`); outside, held tools ride small on the back and pushed tools are put away. The drawing never affects movement, collisions or taps. While cutting, a `cutring<level>` ellipse the size of `cutRadius` lies on the ground in the tool's colour (alpha 0.22); tier 3+ throws sparks (`sparkle` fx) and tier 4 leaves a petal trail (`trail` fx) inside fields. The 升级 row shows the current and the next tool side by side; a purchase closes the panel, plays the `toolup` fx (the tool rises with a shine, sparks and its name), shows a banner and pins the nearest field as the hint.
- Movement: velocity chases the joystick with a 6/s lerp, so the character reaches most of its speed in a third of a second, full speed by three quarters, and glides to a stop over the same time; dust puffs while running. Settings → 移动速度 (慢 / 正常 / 快 = × 0.8 / 1 / 1.2, `paceFactor`) scales every speed level without touching the save's upgrade count.
- Camera: a 70 × 30 px dead zone around the player, then an exponential follow (`1 − e^(−4·dt)`); scene changes and the 伙伴 → 定位 button snap or glide to the target through `focusOn`. Shake happens only when 20 or more plants fall in one step, is capped at 2 px for 0.18 s, and Settings → 镜头晃动 turns it off entirely.
- **Sweep fields** (flowers, berries, mint, mum, osmanthus, wheat, both tea terraces) are walkable and hold 40 plant slots in an 8 × 5 grid (`slotPos`), tracked as a bit mask `st.m` with `st.n` as the count. Every step, plants within the tool radius are cut (up to the tool's rate and the stack's room, and only as many as the scene can absorb), each spawning a bend-and-snap effect with petals, an arcing item onto the stack, a pop whose pitch rises with the streak, and a squash on the character; six or more cuts in one step shake the camera. Fields regrow 2 plants every 0.5–0.9 s (slower when dry) with a pop-up animation. Helpers and belts take plants from the back of the field.
- **Batch piles** (nest 4 eggs / 2 s, hive 3 / 2.5 s, well 3 / 0.4 s, pond 4 / 2 s, mill 2 / 1.5 s, paper 2 / 1.2 s, coloured paper 3, candles 2, sugar 3, catch basket 35 per 40 s tide, cap 60) hand out one item every 0.05 s with the same arcing pickup effect; unloading streams items back the same way.
- **Streaks:** pickups within 1.2 s of each other count up; at 10 / 25 / 50 / 100 a bonus of 2 × streak coins drops with a banner. The HUD badge shows 连击 ×N.
- **Magnet:** coins and arrivals within 2.6 tiles are collected; a sale drops up to 10 coins (one per ~25 cash) that stream to the player; the money counter rolls toward the real value and uses 1.2万 / 3.5亿 formatting (`fmt`).
- Make stations hold 40 of each input and 40 outputs; processing takes 1.2–2.5 s (see section 7). Shelves, crates and landing piles hold 40 per item; counters (till / desk / pass) serve a customer in 0.6 s (desk 0.8 s).
- Settings → 特效强度 (低 / 中 / 高) scales particles, dust and shake; the renderer pools every sprite, keeps at most 400 live effects, and stays at 60 fps with 40 customers in headless Chromium.
- Coins earned by the player drop at the counter and are collected by walking over them; helper and machine income goes straight to the wallet (and counts toward away earnings).

## 4. Customers

- Customers wear casual, varied pastel clothes from the `casual` palette (never a uniform colour), carry a shopping bag once they have bought something, and show a thought bubble of the item they came for (`want`, chosen from the shelf or pass they are heading to). They wander, queue and browse; staff never do.

- Spawn interval per scene: `base / (1 + 0.09 × rep)` clamped to 0.8–9 s, where `rep = open plots + hires + machines`. Base: 3.1 (village), 3.3 (hill), 5.2 (inn), 2.7 (town), 2.2 (night).
- Cap per scene: `min(40, 10 + 2 × rep)`.
- States: enter → browse shelf (`?` bubble) → walk to queue → queue → pay → leave with the bag. Inn: queue at desk → check in → walk to room → stay 16 s → tip and leave (or visit the hot spring). Town: queue at the pass → sit at a free table → eat 14 s → leave a dirty table.
- Variety: 8 guest looks with hat and hair variations, 28 shirt colours, walk speed 0.85–1.2×; 50% buy 2–3 items, 35% buy 4–6, 15% buy 8–12; every 11th customer is a big order (16 items); every 17th is a generous tipper (+15 at the till, +20 tip at rooms / spring).
- Patience: dots after 14 s, exclamation later, leaving sad at 70 s (95 s at the desk). Sad leavers do not pay.
- Rush hour: after 10 orders, every 300 + random 90 s for 45 s: spawn ×2, sales ×1.25, banner + HUD badge.
- Busy indicator: a crowd badge with the count appears on counters with 3+ waiting; the next-goal hint also points at waiting customers when nobody attends.

## 5. Staff

Every job has a `type` (farm / kitchen / inn / ship / shop / craft). The type picks the uniform (`uniform` in `src/art.ts`, 1.7.0): the whole torso is a vest in the job colour with a white collar, pocket and name badge (farm green, kitchen white, inn blue, ship orange, shop yellow, craft purple) and a distinct hat (wide straw hat with a green band, tall toque, knotted bandana, long-peaked dock cap with an anchor badge, shop cap with a dark band, tilted beret). A job badge (`job-<type>`) with a ring in the job colour floats above every helper, with the helper's name under it when Settings → 显示伙伴名字 is on (default off). Customers draw from a warm casual palette (rose, peach, sand, sage; never a saturated uniform colour), get one of four head accessories (sun visor, flower pin, bow headband, round glasses) plus scarves, belts or a small backpack, show their wanted item in a thought bubble while browsing and carry a bag after buying. Two in three shoppers stroll along the path before browsing (`guests()` st 0, `w` as the stroll flag); staff walk their routes directly. The 伙伴 overview has a 找到 button per helper, and tapping anywhere on the row does the same: travel to their scene if needed, glide the camera to them and pulse a glow ring under their feet.

| Scene | Job (CSV) | Kind | Cost | Routes / station |
|-------|-----------|------|------|------------------|
| 芦苇渡 | 收银员 | attend | 60 | 收银台 |
| | 采花工 | carry | 90 | 花田 → 包花台 |
| | 补货员 | carry | 130 | benches → 货架 / 送货箱 |
| | 捡蛋工 | carry | 110 | 鸭窝 → 装盒台 |
| | 采莓工 | carry | 150 | 莓果丛 → 果酱锅 |
| | 养蜂人 | carry | 240 | 蜂箱 → 装瓶台 |
| 药草坡 | 浇水工 | carry | 220 | 水井 → herb beds |
| | 药草师 | carry | 300 | beds → 晒药架 / 茶壶 / 熬膏炉 |
| | 补货员 | carry | 380 | rack / pot / stove → 药铺柜台 / crate |
| | 药铺店员 | attend | 450 | 收银台 |
| 湖畔客栈 | 前台 | attend | 400 | 前台 |
| | 客房管家 | tend + carry | 550 | cleans rooms, 洗衣房 → rooms |
| | 洗衣工 | attend | 450 | 洗衣房 (makes towels) |
| | 补纸员 | carry | 350 | 备品架 → 公共洗手间, 洗衣房 → 温泉池 |
| | 咖啡店员 | attend | 700 | 咖啡柜台 |
| 河畔镇 | 炸藕片师傅 | carry | 800 | 荷塘 → 炸锅 → 货架 |
| | 收银员 | attend | 700 | 收银台 |
| | 厨师 | carry | 1,100 | pond → 煎台, 磨坊 → 面包炉, both → 汉堡台 |
| | 服务员 | attend + carry | 1,000 | 汉堡台 → 出餐台, serves the pass |
| | 保洁员 | tend | 800 | tables |
| 花灯夜市 | 扎灯匠 | carry | 1,500 | 彩纸架 / 蜡烛架 → 花灯作坊 |
| | 补货员 | carry | 1,600 | 花灯作坊 / 糖画板 → 夜市摊 / crate |
| | 收银员 | attend | 1,300 | 收银台 |
| | 糖画师 | carry | 1,800 | 糖锅 → 糖画板 |
| 渔港码头 | 渔夫 | carry | 2,000 | 渔获筐 → 烤鱼架 / 晒鱼架 |
| | 烤鱼师傅 | carry | 2,200 | grill / racks → 海鲜摊 / crate |
| | 收银员 | attend | 2,000 | 收银台 |
| 风车面包村 | 麦农 | carry | 2,600 | 麦田 → 风车磨坊 |
| | 面包师 | carry | 2,900 | mill → oven → 面包铺 / 果酱面包台 / crate |
| | 收银员 | attend | 2,400 | 收银台 |
| 茶山梯田 | 采茶工 | carry | 3,200 | terraces → 炒茶锅 |
| | 炒茶师 | carry | 3,500 | roaster → 茶摊 / 茶馆 / 蜜茶台 / crate |
| | 茶博士 | attend + carry | 3,000 | 茶馆 (serves tables) |
| | 保洁员 | tend | 2,800 | tea tables |
| | 收银员 | attend | 2,800 | 收银台 |

- Hire by standing on the pad (drains ≥ 14/s or 60% of the price per second) or tapping the price button.
- Upgrades per helper: walk 3.6 → 5.4 tiles/s, carry 10 → 34, work speed 1.0 → 1.75× (costs 0.9×, 1.5×, 2.4× the hire price, 3 levels each).
- Carry AI scores routes by `min(supply, need)` with bonuses for empty shelves (+10), higher-tier recipes (+8), rooms/bathroom (+15) and watering (+10). Attend jobs leave the counter only when a carry task exists; a full destination sends them back to the counter with the stack.
- The 伙伴 panel groups helpers by scene with level, next upgrade cost and a 带我去 button for unhired jobs.
- First hire triggers the `firsthire` celebration; a scene becomes 已自动化 when every any-of group in `autoRules` is covered (e.g. village: cashier or self-checkout, stocker, picker or belt).

## 6. Machines

| Scene | Machine (CSV) | Cost | Needs hires | Effect |
|-------|---------------|------|-------------|--------|
| 芦苇渡 | 传送带 花田→包花台 | 700 | 7 | 1.1 items/s (+0.4 per level), 12 on track |
| | 传送带 鸭窝→装盒台 | 900 | 8 | same |
| | 传送带 莓果丛→果酱锅 | 1,100 | 9 | same |
| | 自助收银机 | 1,000 | 6 | serves at 0.55× (+0.22 per level) |
| | 送货小船 | 1,200 | 7 | ships 4 (+2/level) items every 18 s (−4 s/level) |
| 药草坡 | 洒水器 | 800 | 7 | keeps all herb beds watered |
| | 传送带 薄荷→晒药架 | 900 | 7 | |
| | 自助收银机 | 1,200 | 8 | |
| | 送货小船 | 1,400 | 8 | |
| 湖畔客栈 | 自动洗衣机 | 1,800 | 10 | makes towels at 0.55× |
| | 自助入住机 | 2,000 | 10 | checks in at 0.55× |
| | 毛巾索道 | 2,600 | 11 | delivers towels to rooms |
| 河畔镇 | 传送带 荷塘→煎台 | 2,400 | 14 | |
| | 传送带 磨坊→面包炉 | 2,800 | 14 | |
| | 自助收银机 | 2,600 | 14 | |
| | 双头煎台 | 3,000 | 15 | griddle 2× (+0.5/level) |
| 花灯夜市 | 传送带 彩纸架→花灯作坊 | 4,500 | 18 | |
| | 自助收银机 | 5,000 | 18 | |
| 渔港码头 | 传送带 渔获筐→烤鱼架 | 6,000 | 22 | |
| | 自助收银机 | 6,500 | 22 | |
| 风车面包村 | 传送带 麦田→风车磨坊 | 7,000 | 25 | |
| | 自助收银机 | 7,500 | 25 | |
| | 双层面包炉 | 8,000 | 26 | oven 2× |
| 茶山梯田 | 传送带 低坡茶园→炒茶锅 | 8,000 | 28 | |
| | 缆车 高坡茶园→炒茶锅 | 10,000 | 28 | gondolas, 0.9 items/s |
| | 自助收银机 | 9,000 | 28 | |
| all | 送货小船 (boat upgrade) | 1,200 / 2,600 | — | period 36→28→20 s, cargo 8→12→16 |

Machine upgrades cost 0.6× then 1.1× the build price. Belts pull from a source pile and deliver to a make station or shelf, blocking when the destination is full. The per-scene 送货小船 machines of 1.1 were replaced by the shared boat; a save that had them starts with the boat at level 1 or 2.

## 7. Products and prices

| Product | Recipe | Time | Price |
|---------|--------|------|-------|
| 花束 bouquet | 2 flowers | 1.2 s | 12 |
| 鸭蛋盒 egg box | 2 eggs | 1.5 s | 16 |
| 莓果酱 jam | 2 berries | 2 s | 22 |
| 蜂蜜罐 honey jar | 2 honeycomb | 2 s | 34 |
| 干药草 dried herbs | 2 mint | 1.5 s | 20 |
| 草本茶 herbal tea | dried + mum | 2 s | 44 |
| 桂花膏 osmanthus balm | 2 osm + dried | 2.5 s | 80 |
| 炸藕片 lotus crisps | 2 lotus | 2 s | 26 |
| 藕饼 patty | lotus | 1.5 s | — |
| 面包 roll | flour | 2 s | — |
| 藕饼汉堡 burger | patty + roll | 1.2 s | 52 (served) |
| 客房 room night | — | 10 s stay | 60 + tip 6–18 |
| 温泉 soak | 1 towel | 6 s | 28 |
| 花灯 lantern | 2 coloured paper + candle | 2.4 s | 66 |
| 糖画 sugar painting | 2 sugar | 1.5 s | 38 |
| 烤鱼 grilled fish | fish | 2 s | 70 |
| 鱼干 dried fish | 2 fish | 2.5 s | 46 |
| 面包 bread | 2 flour (from the windmill, 2 s ÷ wind) | 2 s | 48 |
| 果酱面包 jam bun | bread + jam | 1.5 s | 90 |
| 炒茶 roasted tea | 2 tea leaves | 2 s | 90 (also served at the tea house) |
| 蜜茶 honey tea | roasted tea + honey | 1.5 s | 120 |

| 果酱吐司 jam toast | bread + jam (inn café) | 1.5 s | 100 |
| 蒸饺 steamed dumplings | raw dumplings, 6-basket steamer (饺子铺) | 3.5 s per stack | 20 each, 24 per stack |
| 煎饺 fried dumplings | raw dumplings (饺子铺) | 1.2 s | 24 each, 4 per pan |
| 汤圆 sweet rice balls | dough + malt sugar (饺子铺) | 1.4 s | 18 each, 5 per pot |
| 陶杯 clay cup | cup blank, 8-place kiln (陶艺坊) | 4.5 s per firing | 14 each, 16 per full kiln |
| (town) 早点铺 bread / jam / milk / golden pumpkins | shipped in | — | 48 / 22 / 18 / 26, ×1.7 in the town |
| (town) 花店 bouquets / flower pots / vases | shipped in | — | 12 / 18 / 40, ×1.7 in the town |
| (town) 家居小铺 clay cups / yarn / scarves | shipped in | — | 14 / 40 / 120, ×1.7 in the town |
| (town) 甜品铺 sugar paintings / milk tea / jam toast | shipped in | — | 38 / 110 / 100, ×1.7 in the town |
| 花盆 flower pot | 2 clay (陶艺坊) | 1.0 s | 18 each, 3 per press |
| 插花瓶 flower vase | cup + bouquet (陶艺坊) | 1.2 s | 40 each, 4 per bouquet |
| 阳春面 plain noodle soup | noodle portion (拉面馆) | 0.8 s | 30 a bowl, 2 per portion |
| 葱油拌面 scallion oil noodles | portion + scallion (拉面馆) | 1.0 s | 40 a bowl, 2 per portion |
| 鸡蛋面 egg noodles | portion + duck egg (拉面馆) | 1.0 s | 48 a bowl, 4 per egg |
| 金南瓜 golden pumpkin | grows in 守护田园's field: 2 every 2 s, up to 150; +8 × n for a clean wave n | — | 26 (only sold at the town's 早点铺, ×1.7) |

### 7b. Where every product goes (audit regenerated for 1.9.0)

`node tests/audit.mjs` walks the data and prints this table (1.8.0: towels now list the laundry as their origin, and the transport column names conveyors, cable cars, the towel rail, helpers, the boat and the landing-pile carry separately); the build fails the delivery if any product has no destination. Prices are the base price; a destination abroad pays `importPremium` × the base (芦苇渡 1.0, 药草坡 1.3, 湖畔客栈 1.6, 河畔镇 1.4, 花灯夜市 1.9, 渔港码头 1.5, 风车面包村 1.4, 茶山梯田 1.5), further scaled by that scene's demand wave.

| # | 产品 | 基础价 | 产地 | 用途（加工） | 销售/使用 | 运输 |
|---|------|--------|------|--------------|-----------|------|
| 0 | 小雏菊 | — | 芦苇渡·花田 | 芦苇渡·包花台→雏菊花束 | — | 传送带，伙伴，玩家 |
| 1 | 鸭蛋 | — | 芦苇渡·鸭窝 | 芦苇渡·装盒台→盒装鸭蛋 | — | 传送带，伙伴，玩家 |
| 2 | 草莓 | — | 芦苇渡·草莓丛 | 芦苇渡·果酱锅→草莓酱 | — | 传送带，伙伴，玩家 |
| 3 | 莲藕 | — | 河畔镇·采藕台 | 河畔镇·煎台→香煎藕饼、河畔镇·炸锅→脆藕片 | — | 传送带，伙伴，玩家 |
| 4 | 面粉 | — | 河畔镇·磨坊、风车面包村·风车磨坊 | 河畔镇·面包炉→小圆面包、风车面包村·面包炉→面包 | — | 传送带，伙伴，玩家 |
| 5 | 雏菊花束 | 12 | 芦苇渡·包花台 | — | 芦苇渡·货架、湖畔客栈·咖啡柜台、花灯夜市·夜市摊 | 伙伴，小船→湖畔客栈/花灯夜市，到货区→柜台（小推车/搬运工/吊臂），玩家 |
| 6 | 盒装鸭蛋 | 16 | 芦苇渡·装盒台 | — | 芦苇渡·货架、湖畔客栈·咖啡柜台、风车面包村·面包铺 | 伙伴，小船→湖畔客栈/风车面包村，到货区→柜台（小推车/搬运工/吊臂），玩家 |
| 7 | 草莓酱 | 22 | 芦苇渡·果酱锅 | 湖畔客栈·果酱吐司台→果酱吐司、风车面包村·果酱面包台→果酱面包 | 芦苇渡·货架、药草坡·药铺柜台、湖畔客栈·咖啡柜台、河畔镇·市集街摊位、花灯夜市·夜市摊、渔港码头·海鲜摊、风车面包村·面包铺、茶山梯田·茶摊 | 伙伴，小船→湖畔客栈/风车面包村/药草坡/河畔镇/花灯夜市/渔港码头/茶山梯田，到货区→柜台（小推车/搬运工/吊臂），玩家 |
| 8 | 脆藕片 | 26 | 河畔镇·炸锅 | — | 河畔镇·市集街摊位、渔港码头·海鲜摊 | 伙伴，小船→渔港码头，到货区→柜台（小推车/搬运工/吊臂），玩家 |
| 9 | 小圆面包 | — | 河畔镇·面包炉 | 河畔镇·汉堡台→藕饼汉堡 | — | 伙伴，玩家 |
| 10 | 香煎藕饼 | — | 河畔镇·煎台 | 河畔镇·汉堡台→藕饼汉堡 | — | 伙伴，玩家 |
| 11 | 藕饼汉堡 | 52 | 河畔镇·汉堡台 | — | 河畔镇·出餐台、花灯夜市·夜市摊 | 传送带，伙伴，小船→花灯夜市，到货区→柜台（小推车/搬运工/吊臂），玩家 |
| 12 | 薄荷 | — | 药草坡·薄荷田 | 药草坡·晒药架→干薄荷 | — | 传送带，伙伴，玩家 |
| 13 | 菊花 | — | 药草坡·菊花田 | 药草坡·茶壶→草本茶 | — | 伙伴，玩家 |
| 14 | 桂花 | — | 药草坡·桂花林 | 药草坡·熬膏炉→桂花香膏 | — | 伙伴，玩家 |
| 15 | 干薄荷 | 20 | 药草坡·晒药架 | 药草坡·茶壶→草本茶、药草坡·熬膏炉→桂花香膏 | 药草坡·药铺柜台 | 伙伴，玩家 |
| 16 | 草本茶 | 44 | 药草坡·茶壶 | — | 芦苇渡·货架、药草坡·药铺柜台、湖畔客栈·咖啡柜台、渔港码头·海鲜摊、风车面包村·面包铺 | 传送带，伙伴，小船→芦苇渡/湖畔客栈/渔港码头/风车面包村，到货区→柜台（小推车/搬运工/吊臂），玩家 |
| 17 | 桂花香膏 | 80 | 药草坡·熬膏炉 | — | 药草坡·药铺柜台、河畔镇·市集街摊位、茶山梯田·茶摊 | 伙伴，小船→河畔镇/茶山梯田，到货区→柜台（小推车/搬运工/吊臂），玩家 |
| 18 | 一桶水 | — | 药草坡·水井 | — | 药草坡·薄荷田、药草坡·菊花田、药草坡·桂花林 | 伙伴，玩家 |
| 19 | 干净毛巾 | — | 湖畔客栈·洗衣房 | — | 湖畔客栈·温泉池、湖畔客栈·客房 | 毛巾索道，伙伴，玩家 |
| 20 | 卫生纸 | — | 湖畔客栈·备品架 | — | 湖畔客栈·公共洗手间 | 伙伴，玩家 |
| 21 | 蜂巢蜜 | — | 芦苇渡·蜂箱 | 芦苇渡·装瓶台→瓶装蜂蜜 | — | 伙伴，玩家 |
| 22 | 瓶装蜂蜜 | 34 | 芦苇渡·装瓶台 | 茶山梯田·蜜茶台→蜜茶 | 芦苇渡·货架、药草坡·药铺柜台、河畔镇·市集街摊位、花灯夜市·夜市摊、渔港码头·海鲜摊、风车面包村·面包铺 | 传送带，伙伴，小船→茶山梯田/药草坡/河畔镇/花灯夜市/渔港码头/风车面包村，到货区→柜台（小推车/搬运工/吊臂），玩家 |
| 23 | 彩纸 | — | 花灯夜市·彩纸架 | 花灯夜市·花灯作坊→花灯 | — | 传送带，伙伴，玩家 |
| 24 | 蜡烛 | — | 花灯夜市·蜡烛架 | 花灯夜市·花灯作坊→花灯 | — | 伙伴，玩家 |
| 25 | 花灯 | 66 | 花灯夜市·花灯作坊 | — | 芦苇渡·货架、河畔镇·市集街摊位、花灯夜市·夜市摊、渔港码头·海鲜摊、茶山梯田·茶摊 | 伙伴，小船→芦苇渡/河畔镇/渔港码头/茶山梯田，到货区→柜台（小推车/搬运工/吊臂），玩家 |
| 26 | 麦芽糖 | — | 花灯夜市·糖锅 | 花灯夜市·糖画板→糖画 | — | 伙伴，玩家 |
| 27 | 糖画 | 38 | 花灯夜市·糖画板 | — | 花灯夜市·夜市摊、茶山梯田·茶摊 | 伙伴，小船→茶山梯田，到货区→柜台（小推车/搬运工/吊臂），玩家 |
| 28 | 鲜鱼 | — | 渔港码头·渔获筐 | 渔港码头·烤鱼架→烤鱼、渔港码头·晒鱼架→鱼干 | — | 传送带，伙伴，玩家 |
| 29 | 烤鱼 | 70 | 渔港码头·烤鱼架 | — | 湖畔客栈·咖啡柜台、花灯夜市·夜市摊、渔港码头·海鲜摊、风车面包村·面包铺 | 传送带，伙伴，小船→湖畔客栈/花灯夜市/风车面包村，到货区→柜台（小推车/搬运工/吊臂），玩家 |
| 30 | 麦穗 | — | 风车面包村·麦田 | 风车面包村·风车磨坊→面粉 | — | 传送带，伙伴，玩家 |
| 31 | 面包 | 48 | 风车面包村·面包炉 | 湖畔客栈·果酱吐司台→果酱吐司、风车面包村·果酱面包台→果酱面包 | 芦苇渡·货架、河畔镇·市集街摊位、渔港码头·海鲜摊、风车面包村·面包铺、茶山梯田·茶摊 | 传送带，伙伴，小船→湖畔客栈/芦苇渡/河畔镇/渔港码头/茶山梯田，到货区→柜台（小推车/搬运工/吊臂），玩家 |
| 32 | 茶青 | — | 茶山梯田·低坡茶园、茶山梯田·高坡茶园 | 茶山梯田·炒茶锅→炒茶 | — | 传送带，缆车，伙伴，玩家 |
| 33 | 炒茶 | 90 | 茶山梯田·炒茶锅 | 茶山梯田·蜜茶台→蜜茶 | 湖畔客栈·咖啡柜台、花灯夜市·夜市摊、茶山梯田·茶馆、茶山梯田·茶摊 | 伙伴，小船→湖畔客栈/花灯夜市，到货区→柜台（小推车/搬运工/吊臂），玩家 |
| 34 | 鱼干 | 46 | 渔港码头·晒鱼架 | — | 河畔镇·市集街摊位、花灯夜市·夜市摊、渔港码头·海鲜摊 | 伙伴，小船→河畔镇/花灯夜市，到货区→柜台（小推车/搬运工/吊臂），玩家 |
| 35 | 果酱面包 | 90 | 风车面包村·果酱面包台 | — | 药草坡·药铺柜台、湖畔客栈·咖啡柜台、风车面包村·面包铺、茶山梯田·茶摊 | 伙伴，小船→药草坡/湖畔客栈/茶山梯田，到货区→柜台（小推车/搬运工/吊臂），玩家 |
| 36 | 蜜茶 | 120 | 茶山梯田·蜜茶台 | — | 湖畔客栈·咖啡柜台、茶山梯田·茶摊 | 传送带，伙伴，小船→湖畔客栈，到货区→柜台（小推车/搬运工/吊臂），玩家 |
| 37 | 果酱吐司 | 100 | 湖畔客栈·果酱吐司台 | — | 芦苇渡·货架、湖畔客栈·咖啡柜台、风车面包村·面包铺 | 伙伴，小船→芦苇渡/风车面包村，到货区→柜台（小推车/搬运工/吊臂），玩家 |

### 7c. Shops with a theme, and pull logistics (1.11.0)

1.9.0 had spread products over many counters; 1.11.0 reverses that: each counter sells three to five products of its own kind, each product is sold in one or two fitting places (its home scene plus at most one natural outside buyer), and cross-scene shipping is mainly for recipe ingredients. The product → shop table is the design of record; `node tests/audit.mjs` regenerates the full table in 7b from the data.

原则：每家店 3–5 种对口商品；每种成品只在 1–2 处出售（产地 + 至多一个顺理成章的外地买家）；跨场景运的主要是**原料**；保留说得通的组合配方，去掉牵强的搭配。

| 商品 | 产地 | 用于（配方） | 出售 | 为什么 |
|---|---|---|---|---|
| 雏菊花束 | 芦苇渡·包花台 | — | 芦苇渡·货架 | 村里的花，村里卖 |
| 盒装鸭蛋 | 芦苇渡·装盒台 | — | 芦苇渡·货架；湖畔客栈·咖啡柜台 | 早餐蛋，咖啡馆的"轻食" |
| 草莓酱 | 芦苇渡·果酱锅 | 湖畔客栈·果酱吐司台；风车面包村·果酱面包台 | 芦苇渡·货架 | 作为原料运到两处面包配方；零售只在村里 |
| 瓶装蜂蜜 | 芦苇渡·装瓶台 | 茶山梯田·蜜茶台 | 芦苇渡·货架；药草坡·药铺柜台 | 蜂蜜是药铺的滋补品；蜜茶的原料 |
| 干薄荷 | 药草坡·晒药架 | 药草坡·茶壶、熬膏炉 | 药草坡·药铺柜台 | 只在药铺 |
| 草本茶 | 药草坡·茶壶 | — | 药草坡·药铺柜台；湖畔客栈·咖啡柜台 | 饮品，咖啡馆卖茶 |
| 桂花香膏 | 药草坡·熬膏炉 | — | 药草坡·药铺柜台；河畔镇·市集街摊位 | 市集街卖手工杂货 |
| 果酱吐司 | 湖畔客栈·果酱吐司台 | — | 湖畔客栈·咖啡柜台 | 咖啡馆的招牌轻食（面包 + 草莓酱） |
| 脆藕片 | 河畔镇·炸锅 | — | 河畔镇·市集街摊位；渔港码头·海鲜摊 | 炸物配烤鱼 |
| 藕饼汉堡 | 河畔镇·汉堡台 | — | 河畔镇·出餐台 | 只在镇上堂食 |
| 花灯 | 花灯夜市·花灯作坊 | — | 花灯夜市·夜市摊；河畔镇·市集街摊位 | 市集街卖手工杂货；不再去海鲜摊、茶摊 |
| 糖画 | 花灯夜市·糖画板 | — | 花灯夜市·夜市摊 | 只在夜市 |
| 烤鱼 | 渔港码头·烤鱼架 | — | 渔港码头·海鲜摊；花灯夜市·夜市摊 | 夜市小吃 |
| 鱼干 | 渔港码头·晒鱼架 | — | 渔港码头·海鲜摊；河畔镇·市集街摊位 | 市集街卖干货 |
| 面包 | 风车面包村·面包炉 | 湖畔客栈·果酱吐司台；风车面包村·果酱面包台 | 风车面包村·面包铺 | 面包只在面包铺卖；作为原料运到咖啡馆 |
| 果酱面包 | 风车面包村·果酱面包台 | — | 风车面包村·面包铺；湖畔客栈·咖啡柜台 | 咖啡馆的点心（面包 + 草莓酱） |
| 炒茶 | 茶山梯田·炒茶锅 | 茶山梯田·蜜茶台 | 茶山梯田·茶馆、茶摊 | 只在茶山 |
| 蜜茶 | 茶山梯田·蜜茶台 | — | 茶山梯田·茶摊；湖畔客栈·咖啡柜台 | 饮品，咖啡馆卖茶（炒茶 + 蜂蜜） |

每家店的货单：

| 店铺 | 商品 | 主题 |
|---|---|---|
| 芦苇渡·货架 | 雏菊花束、盒装鸭蛋、草莓酱、瓶装蜂蜜 | 村集市：本地产出 |
| 药草坡·药铺柜台 | 干薄荷、草本茶、桂花香膏、瓶装蜂蜜 | 药铺：草药与滋补 |
| 湖畔客栈·咖啡柜台 | 草本茶、蜜茶、果酱吐司、果酱面包、盒装鸭蛋 | 咖啡馆：饮品与轻食 |
| 河畔镇·市集街摊位 | 脆藕片、桂花香膏、鱼干、花灯 | 市集街：杂货与干货 |
| 河畔镇·出餐台 | 藕饼汉堡 | 堂食 |
| 花灯夜市·夜市摊 | 花灯、糖画、烤鱼 | 夜市：灯、糖、小吃 |
| 渔港码头·海鲜摊 | 烤鱼、鱼干、脆藕片 | 鱼档：鱼与炸物 |
| 风车面包村·面包铺 | 面包、果酱面包 | 面包铺：只卖面包 |
| 茶山梯田·茶馆 / 茶摊 | 炒茶 / 炒茶、蜜茶 | 茶 |

跨场景航线（全部是原料或唯一的外地买家）：芦苇渡→湖畔客栈（草莓酱、盒装鸭蛋）、芦苇渡→药草坡（蜂蜜）、芦苇渡→风车面包村（草莓酱）、芦苇渡→茶山梯田（蜂蜜）、药草坡→湖畔客栈（草本茶）、药草坡→河畔镇（香膏）、风车面包村→湖畔客栈（面包、果酱面包）、茶山梯田→湖畔客栈（蜜茶）、渔港码头→花灯夜市（烤鱼）、渔港码头→河畔镇（鱼干）、河畔镇→渔港码头（脆藕片）、花灯夜市→河畔镇（花灯）。每样货最多 2 个目的地，所以发货箱的"手动"从份数百分比简化为"只发某地 / 自动 / 不发"。


**Pull logistics.** Every counter, workshop, crate, room, bathroom and spring posts requests (`requests(r)`: station, item, amount, age); `need(to, g)` honours per-station choices (`cfg`: accepted products and a target stock; `defaultTarget`: six batches of each ingredient at a workshop, half a counter (20), a full pile elsewhere, so every request is finite and gets its turn). Helpers choose among their job's routes, filtered by their `staffCfg` (products, routes), scoring by `min(supply, need)` plus the request's age (longest-waiting first); only a carrier with nothing to do on its own routes takes one of the scene's `gapRoutes` (supply → taker pairs no hired helper covers). The boat loads crates in scene order with a fair share (`nextLoad`): a scene gets hold room in proportion to its `shippable` stock against the later stops', and within a scene each product gets its share, so the first product of the first scene can no longer fill the hold on every call. Conveyors carry only their `beltCfg` filter (default: what they can carry) and pull only while some destination asks for more than is on the track. Sorters (`kind: 'sorter'`, `path` to a junction plus one `branches` spur per destination; `Mach.carry` / `dest` per tracked item) take whatever waits on their pile and send each product down the spur of the destination with the biggest open request: 湖畔客栈 (landing pile → 果酱吐司台 / 咖啡柜台) and 河畔镇 (采藕台 → 煎台 / 炸锅). Crates keep `ShipRule` but the UI offers auto → one destination → off (`split` holds a single scene). `blocker(p, g)` explains an unfilled request: ingredient (no open scene makes it), boat (made abroad, not landed) or carrier (here, but no helper, dock worker, crane or belt will bring it); the renderer shows a ⚠ badge with the reason and the panels list every open request. Tapping a helper opens their assignment; tapping a conveyor, sorter, rail or cable car opens its panel.

### 7d. The estate (1.12.0)

芦苇渡 grew from 46 to 78 tiles. The village (x 0–28) is unchanged; east of it lies the estate:

| Area | Tiles | What is there |
|---|---|---|
| 花海 meadow | x 29–37, rows 10.4–14.6 | six sweepable patches (`v.m1`–`v.m6`, flowers, regrow like any field, cap 40 each); one carries the label, the others are `quiet`; plants are scattered per slot (`slotPos` jitter) so the patches read as one meadow |
| Pond | x 41–48, rows 10.6–12.9 | three solid `scenery` stations (`v.pond1–3`) painted by `estate()` in the terrain |
| Barn and pasture | x 37.6–52.8, rows 6.1–8.9 | 牧场 plot (1,400 base) opens 奶桶 (milk 2 per 3 s), 奶酪坊 (milk ×2 → cheese), 冰淇淋机 (milk ×2 + honeycomb → ice cream), 挤奶工, belt 奶桶 → 奶酪坊; four cows wander |
| Sheep pen | x 54.6–65.2, rows 6.1–8.9 | 羊圈 plot (2,000) opens 剪毛台 (wool 2 per 4 s), 纺车 (wool ×2 → yarn), 牧羊人, belt; five sheep |
| Farm shop | x 56–62, row 10.2 | 农场小店 plot (800): milk, cheese, ice cream, yarn; its own till and cashier |
| Orchard | x 65–75, top row | apple trees (`scenery`), fallen apples (pickable in stage 4) |
| Dock | x 37.4 (1.13.0) | the passenger dock on the shore east of the meadow; the ferry lands at (36.9, 13.4) |

Paths are painted, not grid lanes: a Catmull-Rom curve from the village lane to the dock with a branch to the barn door (`estate()` in `art.ts`).

**Animals** (`pens` in `data.ts`; `Market.animals(r)`, `animalsStep`, `pet`): ducks (in the duck yard once 鸭舍 is open), cows and sheep live in rectangles. Positions are not saved: each scene's herd is born inside its pens when first shown and rebuilt when a pen opens. They walk to random free points in their pen (0.7 tiles/s ducks, 0.42 cows and sheep), rest 1.5–5.5 s, and when the player comes within 1.7 tiles they look up, hop and call (嘎 / 哞 / 咩) and then ignore the player for 7 s. Tapping an animal within 2.6 tiles pets it: +6 × ECON coins, once per animal per 45 s (`s.pet[id]` = time). Animals never collide and never take taps from stations or helpers further away.

**New products** follow 7c (one or two places each): milk (base 18, farm shop; ingredient for cheese, ice cream and 茶山 milk tea), cheese (56, farm shop + 风车村 bakery), ice cream (64, farm shop + 夜市 stall), milk tea (110, 茶山 tea stall; 奶茶台 plot 12,000 base, 炒茶 + milk), wool (raw), yarn (40, farm shop; ingredient for scarves), scarf (120, 河畔镇 market street; 织围巾台 plot 2,600 base). New jobs: 挤奶工 (600), 牧羊人 (800), farm-shop cashier (500); new belts `v.belt4`, `v.belt5`.

Save schema 12: `pet` (animal id → last petted, ms). `up11` adds it; nothing else changes because every station, job and machine is keyed by id and new stations start empty.

### 7e. Land, discoveries, weather, maps and mounts (1.13.0)

**Land.** The estate is three parcels bought in order: 东坡地 (`v.p.l1`, 1,500 base, needs the bee garden), 羊坡地 (`v.p.l2`, 2,600, needs the pasture), 果园地 (`v.p.l3`, 3,600, needs 羊坡地). Each parcel's fence is a column of solid `scenery` stations with `until` set to the parcel's group (`Market.exists` hides them once it opens). Its plots, scenery (barn, pond, apple trees) and two more meadow patches carry the parcel's group. `estate()` paints the bought parcels tidy and the first locked one overgrown behind a rail fence; the scene repaints the terrain (new texture generation) when the set of bought parcels changes and pans to the new land (`land` effect). The passenger dock moved to the shore east of the meadow (x 37.4), arrival at (36.9, 13.4).

**Never stuck.** Each step, a player past the first standing fence is returned to the scene's arrival point, and a player inside any solid footprint steps to the nearest free spot (spiral search, `freeSpot`). This protects every save from layout changes, including stage 5's.

**Discoveries** (`zones`, `spots`, `appleTrees` in data; `findsStep` in game). In the current scene, every 6–12 s a find may appear at a free point of an open zone at least 2.5 tiles from the player: rare wildflowers (four kinds, the four-leaf clover rarest; ≤ 2 at a time; 120 s), mushrooms (≤ 3; 150 s), butterflies (≤ 4, flutter inside their zone at ≤ 0.5 tiles/s; 60 s). Apples fall every 18–32 s from a random orchard tree (≤ 3; 90 s). Walking within 0.7 tiles (butterflies 0.8) collects one: base reward 10 / 6 / 4 / 4 × ECON, counted in `found`. Three hidden chests (one per parcel, 240 / 400 / 640 base) show only as a glint until the player is within 3.2 tiles and open once (`chests`). The picnic blanket pays 30 base after 2.5 s standing still on it, once per five minutes (`picnic`). Finds are not saved.

**Weather and light.** Both run on the real clock so they continue while the game is closed. A day lasts 16 minutes (`dayPhase`): keyframed tint over the world but under labels and icons (dawn warm 0.14, day none, dusk orange 0.18, night blue 0.34); lantern decorations glow and fireflies drift at night. Rain (`rainLevel`): two minutes in about a third of all ten-minute windows, 15 s fade; streaks, ripples, +0.16 darker; while it rains (and the weather option is on) herb beds gain water. Wind blades sway in the open zones with a passing gust; ground birds peck in the estate and fly off within 2 tiles. Options: `daynight`, `weather`, `minimap` (all on).

**Maps.** The scene keeps a 720-px picture of its terrain (`mapThumb`). The minimap (top-left under the counters, 232 px wide, redrawn 4×/s) shows shops, docks, land for sale, helpers, animals, the visible area and the player; tapping it opens the full map (wide panel) with labelled points of interest (shops, fields, docks, animal pens, land for sale with price, the picnic spot). Tapping a point pins it, and the usual petal trail leads there.

**Mounts** (`mounts`; `buyMount`, `setRide`): bicycle 2,400 base (1.7× walking speed), pony 7,000 (2.1×), in 升级 once the first ferry route is open. A 骑车/骑马/下来 button sits above 伙伴. Riding eases in more gently (velocity smoothing 3.5/s instead of 6/s), hides the harvest tool and does not harvest; picking up and dropping goods still work.

Save schema 13: `mount`, `ride`, `chests`, `picnic`, `found`, `daynight`, `weather`, `minimap`. `up12` adds them and gives a save that already opened estate plots the parcels they stand on (`v.cow` → 东坡地, `v.sheep`/`v.farm` → 羊坡地).

### 7f. Bigger scenes (1.14.0)

Every scene keeps its working core exactly where it was (`Region.core`, the old width; 29.3 for the village, whose estate is 7d/7e) and grows 26 tiles east into open land painted by `wilds()`:

| Scene | Width | Open land |
|---|---|---|
| 药草坡 | 46 → 72 | a stream with a waterfall and a wooden footbridge (x 55; a column of solid posts with a gap at rows 7.7–10.5), wild herbs, a rock pile, a bench |
| 湖畔客栈 | 50 → 76 | a lake (x 57–66) with a boardwalk and lilies, a gazebo, a pine grove |
| 河畔镇 | 56 → 82 | a stone-edged canal and arch bridge (x 61), round flower beds, willows, lamp posts, a bandstand |
| 花灯夜市 | 40 → 66 | a moon gate, a pond with floating lanterns, lantern posts, a red pavilion |
| 渔港码头 | 46 → 72 | a sandy beach with tide pools, an umbrella and towel, a sandcastle, rocks; shells to find |
| 风车面包村 | 46 → 72 | a second windmill, haystacks, two sunflower fields |
| 茶山梯田 | 50 → 76 | a hilltop pavilion, a bamboo grove, tea rows, mist |

Landmarks the player walks around are solid `scenery` stations. Each scene's passenger dock moved to the shore at its old x (row 14.9; arrival at x − 0.5, row 13.4), so the ferry still lands by the shops. Every open land has a find zone (shells instead of wildflowers on the beach), a hidden chest (320–680 base × ECON, rising with the scene) and a resting place (`picnic` spots; one shared five-minute cooldown), and perches for ground birds (`perches`). The straight sand lanes of every core became winding paths (Catmull-Rom curves stamped along gently waving centre lines) that still pass under every station row.

Saves: nothing saved moves, so there is no schema change. On showing a scene, helpers and customers saved inside a solid footprint step to the nearest free spot once (the player already does every step). `tests/scenes.mjs` walks a quarter-tile grid from each scene's landing and checks that every station, pad, dock, chest and resting place is within reach.

### 7g. Who carries what, and telling the player (1.14.2)

**Fairness.** `pick()` scores a candidate carry by the open request (amount, age, kind bonuses, as in 7c) plus a starvation term: `min(40, max(0, unfed − 15) × 0.8)`, where `unfed` is the time since that request (station : item) last received anything from a helper or machine (`fedAt`), capped by how long it has been open. A request fed all the time stays low; one nobody has served climbs past it within about a minute, so a helper with many routes serves every one in turn. A small distance term (−0.12 per tile walked to the source and on to the destination) prefers nearby work. Before this, the village stocker refilled the shelf (which customers empty as fast as it is filled) and never took jam or honey to the crate, so without a shipping clerk nothing left the village.

**Coverage.** `tests/routes.mjs` lists every same-scene route from a station that has a product (source, workshop, laundry, landing pile) to a station that takes it (workshop, counter, pass, crate, room, bathroom, spring, herb bed), with the jobs whose routes include it and the machines that move it, and fails if a route has no job. 108 routes (123 since 1.15.0); the meadow patches were the only gap and now belong to the flower picker. Cranes and the free dock hand give arrivals to the counter or workshop with the biggest request (`taker`, honouring accept and target).

**Why a station waits** (`why(p, g)`, text by `needText`): nothing wrong (stock, on its way, still being made); `hire` (only unhired jobs cover the route: name the job, mark its hire pad, arrow beside the line, the top hint leads there); `busy` (a covering helper has been hired for at least 20 s and nothing has been delivered here for 20 s); `abroad` (made in another scene, nobody there puts it in the crate: name that scene's job); `unlock` (nothing open makes it: name the first plot or parcel to buy); `boat`; `ingredient`; `carrier` (no job covers it; should not happen). Actionable lines (hire, abroad, busy, unlock) take priority over the plain 缺货 label. The staff overview shows each helper's routes grouped by product and source (`carryText`), also for helpers not hired yet.

### 7h. New shops (1.15.0)

A shop is a small business of its own inside a scene: one plot to buy (a clear goal to save up for), its own 3 products sold at its own counter and nowhere else, its own helpers in their own job colours with their own hire pads, and its own machines, so that it runs alone once fully staffed. Ingredients from other scenes come by the ordinary boat (they are added to `importsOf`, so the crates, clerk routes and dock routes are generated as for any station); finished goods are sold where they are made. Shops are listed in `shops` (data.ts): scene, name, plot, groups, till; the world map, the guide, the opening banner and the tests read that list.

Proposal (six ideas, the first three built):

| # | Shop | Scene | Sells | Ingredients | One special mechanic | Built |
|---|------|-------|-------|-------------|----------------------|-------|
| 1 | 饺子铺 Dumpling House | 花灯夜市, a new lantern-lit courtyard behind the moon gate | 蒸饺, 煎饺, 汤圆 | flour by boat (河畔镇 / 风车村), duck eggs by boat (芦苇渡), chives grown on site, malt sugar from the sugar stall | assembly line (dough + filling → wrap) into a 6-tier batch steamer: baskets stack up one by one, then the whole stack steams at once and 24 dumplings pop out | 1.15.0 |
| 2 | 陶艺坊 Pottery Studio | 药草坡, by the stream in the open land | 陶杯, 花盆, 插花瓶 | clay dug from the stream bank on site; bouquets by boat (芦苇渡) | kiln firing: a full kiln fires at once, and each firing can turn out a rare glazed piece (worth about 3×) with a reveal | 1.16.0 |
| 3 | 拉面馆 Noodle House | 风车面包村, the second windmill becomes a working mill | 阳春面, 葱油拌面, 鸡蛋面 | flour from the mill on site, scallions grown on site, eggs by boat | pull streak: every pull doubles the strands (1 → 2 → … → 64), so one dough becomes a big batch of bowls; diners sit at tables and leave bowls for a busser | 1.17.0 |
| 4 | 花店 Florist | 芦苇渡 estate | 花篮, 花环, 胸花 | flowers from the meadows | mixed orders: a customer wants a basket of three different flowers | no: bouquets already sell at the village; needs several flower kinds per order |
| 5 | 冰淇淋车 Ice Cream Cart | 渔港码头 beach | cones, sundaes | milk by boat (estate), berries | a cart that drives to where the crowd is; hot days sell double | no: ice cream already sells at the estate (one product in at most two places) |
| 6 | 风筝铺 Kite Shop | 茶山梯田 ridge | kites, fans, wind chimes | paper by boat (夜市), bamboo grown on site | gusts: when the wind is up, kites fly over the shop and customers rush in | later: the wind mechanic belongs to the windmill village |

The user's other suggestions (knitting shop, bubble tea) overlap the estate's yarn, scarves and milk tea.

**饺子铺 Dumpling House** (花灯夜市, plot 饺子铺 9,000, then 煎饺·汤圆 5,000; base values, 22,500 and 12,500 in game). The courtyard is paved, with lantern strings, a red-canopied counter and the moon gate; the pond and pavilion moved a little east to make room. Its customers come in from the east edge of the scene, so the queue at the dumpling counter does not cross the old night market. Each open shop adds 70 % to its scene's customer rate.

| Station | Recipe | Time | Out |
|---------|--------|------|-----|
| 韭菜园 chive garden | (grows, cap 40, walk through to cut) | 0.5 s | 1 chive |
| 和面台 dough table | 1 flour | 0.8 s | 4 dough |
| 调馅台 filling table | 1 duck egg + 1 chive | 0.8 s | 4 filling |
| 包饺子台 wrapping table | 1 dough + 1 filling | 0.6 s | 3 raw dumplings |
| 大蒸笼 big steamer | 1 raw per basket, up to 6 baskets | 3.5 s per stack (1.75 s with the auto steamer) | 4 per basket, 24 per full stack |
| 煎饺锅 frying pan | 1 raw | 1.2 s | 4 fried |
| 汤圆锅 rice-ball pot | 1 dough + 1 malt sugar | 1.4 s | 5 rice balls |

Products (base prices, per piece): 蒸饺 20, 煎饺 24, 汤圆 18. The yields are high on purpose: one sack of flour from the boat becomes 12 dumplings, so the shop feels like a flood of food and is not starved by the starting boat (30 items per trip).

Staff: 和面师 小麦团 (kitchen colour; chives → filling table, dough → wrapping table and rice-ball pot, filling → wrapping table, malt sugar → rice-ball pot), 蒸笼师 阿包 (kitchen; raw dumplings → steamer and pan), 跑堂 小笼 (shop colour; steamed, fried and rice balls → counter), cashier 汤汤 at the dumpling counter. The sugar artist of the sweet stall also brings malt sugar to the rice-ball pot. Machines: a conveyor from the wrapping table to the steamer (3,200), the 传菜带 serving conveyor from the steamer behind the cookers to the counter (3,600), the auto steamer (4,000: halves the steaming time) and self-pay at the counter (3,600). The night market dock worker brings flour and eggs from the landing pile; the clerks of 芦苇渡 and 河畔镇 put them in their crates. With one carrier for everything cooked, the counter stood empty while 58 steamed dumplings waited at the steamer, so the runner and the serving conveyor were added.

Measured (`tests/shops.mjs`, no player): on the 90-minute bot save with the shop and its four helpers, 15 minutes make about 580 steamed, 560 fried and 600 rice balls in 32 stacks; customers buy about 520 / 500 / 560 of them, 520 customers queue at the counter, and the whole island earns 180,000 instead of 146,000 (the counter alone about 27,000, in line with the other counters of that stage). Plots and staff cost about 58,000 in game coins, so the shop pays for itself in about half an hour.

Routing audit (`node tests/routes.mjs --table`): 123 routes in all, none without a job. The dumpling house's rows:

| 场景 | 货 | 从 | 到 | 谁来搬（雇佣） | 机器 |
|---|---|---|---|---|---|
| 花灯夜市 | 麦芽糖 | 糖锅 | 汤圆锅 | 糖画师、和面师 | — |
| 花灯夜市 | 韭菜 | 韭菜园 | 调馅台 | 和面师 | — |
| 花灯夜市 | 面团 | 和面台 | 包饺子台 | 和面师 | — |
| 花灯夜市 | 面团 | 和面台 | 汤圆锅 | 和面师 | — |
| 花灯夜市 | 饺子馅 | 调馅台 | 包饺子台 | 和面师 | — |
| 花灯夜市 | 生饺子 | 包饺子台 | 大蒸笼 | 蒸笼师 | 传送带 |
| 花灯夜市 | 生饺子 | 包饺子台 | 煎饺锅 | 蒸笼师 | — |
| 花灯夜市 | 蒸饺 | 大蒸笼 | 饺子铺柜台 | 跑堂 | 传菜带 |
| 花灯夜市 | 汤圆 | 汤圆锅 | 饺子铺柜台 | 跑堂 | — |
| 花灯夜市 | 煎饺 | 煎饺锅 | 饺子铺柜台 | 跑堂 | — |
| 花灯夜市 | 面粉 | 到货区 | 和面台 | 码头搬运工 | 码头吊臂、码头小推车 |
| 花灯夜市 | 鸭蛋 | 到货区 | 调馅台 | 码头搬运工 | 码头吊臂、码头小推车 |

**陶艺坊 Pottery Studio** (1.16.0; 药草坡, plot 陶艺坊 7,000, then 花盆·插花 4,000; base values, 17,500 and 10,000 in game). It spans both banks of the hillside stream: a packed-earth yard on the west with the clay pit and the wheel, flagstones on the east with the kiln and the counter, a conveyor over the water between them, pots drying on reed mats. Its customers come in from the east edge, cross nothing, and queue at the till beside the bridge.

| Station | Recipe | Time | Out |
|---------|--------|------|-----|
| 陶土坑 clay pit | (dug by the stream, cap 40, walk through to dig) | 0.45 s | 1 clay |
| 拉坯台 potter's wheel | 1 clay | 0.7 s | 4 cup blanks |
| 大窑 big kiln | 1 blank per place, up to 8 | 4.5 s per firing (2.25 s with the bellows) | 2 cups per place, 16 per full kiln |
| 塑盆台 pot press | 2 clay | 1.0 s | 3 flower pots |
| 插花台 vase table | 1 cup + 1 bouquet | 1.2 s | 4 vases |

Products (per piece): 陶杯 14, 花盆 18, 插花瓶 40. **窑变 (the kiln's mechanic):** every firing has a 12 % chance, and at least every seventh firing is sure, to turn out a rare glaze: a deep blue and gold vase rises out of the kiln in a shower of coins and sparkles with "窑变！+448", a fanfare plays, and a collector pays twice the value of a full kiln on the spot (the sale needs no player). The kiln shows the blanks in rows in its mouth (窑里 5/8件), flames while it fires and smoke from the chimney.

Staff: 陶工 阿泥 (craft colour; clay → wheel and press), 窑工 老火 (craft; blanks → kiln, cups → vase table), 店伙计 小陶 (shop colour; cups, pots and vases → counter), cashier 瓷瓷. The hillside dock worker brings bouquets from the landing pile to the vase table; the village clerk ships them. Machines: the conveyor from the wheel to the kiln (1,800), the bellows (2,400: the kiln fires twice as fast) and self-pay (2,000).

Measured (`tests/shops.mjs`, no player, 15 minutes on the 90-minute bot save): about 590 clay, 430 blanks, 760 cups in 87 firings (at most 12 cups a firing: the kiln fires once nothing more has come for 2.5 s), 730 pots, 200 vases (bouquets by boat are the limit); customers buy about 620 cups, 690 pots and 200 vases, 440 customers at the counter; 15 rare glazes. The island earns 193,000 instead of 157,000: the pottery counter about 29,500, the glazes 6,700. Plots and staff cost about 41,000 in game coins.

Routing (132 routes in all, none without a job); the pottery's rows:

| 场景 | 货 | 从 | 到 | 谁来搬（雇佣） | 机器 |
|---|---|---|---|---|---|
| 药草坡 | 陶土 | 陶土坑 | 拉坯台 | 陶工 | — |
| 药草坡 | 陶土 | 陶土坑 | 塑盆台 | 陶工 | — |
| 药草坡 | 杯坯 | 拉坯台 | 大窑 | 窑工 | 传送带 |
| 药草坡 | 陶杯 | 大窑 | 陶艺坊柜台 | 店伙计 | — |
| 药草坡 | 陶杯 | 大窑 | 插花台 | 窑工 | — |
| 药草坡 | 花盆 | 塑盆台 | 陶艺坊柜台 | 店伙计 | — |
| 药草坡 | 插花瓶 | 插花台 | 陶艺坊柜台 | 店伙计、码头搬运工 | — |
| 药草坡 | 雏菊花束 | 到货区 | 插花台 | 码头搬运工 | 码头吊臂、码头小推车 |

**拉面馆 Noodle House** (1.17.0; 风车面包村, plot 拉面馆 14,000, then 葱油·鸡蛋面 8,000; base values, 35,000 and 20,000 in game). Built around the second windmill, which now grinds for it: its blades turn (the mill station draws them, the painted ones are left out once the shop is open). West of the windmill is a floury kitchen yard; east of it a plank dining deck under strings of blue and white flags, with the noodle counter and round tables. The two hay bales that stood in the kitchen yard moved to the edges.

| Station | Recipe | Time | Out |
|---------|--------|------|-----|
| 面馆麦田 wheat patch | (grows, cap 40, walk through to cut) | 0.5 s | 1 wheat |
| 磨面坊 millstone house (at the windmill) | 1 wheat | 1.5 s ÷ wind | 3 flour |
| 拉面台 pulling table | 1 flour | 2.8 s: 6 pulls and a cut, 0.4 s each (twice as fast with the noodle press) | 8 portions |
| 汤面锅 soup pot | 1 portion | 0.8 s | 2 阳春面 |
| 葱油锅 scallion oil pan | 1 portion + 1 scallion | 1.0 s | 2 葱油拌面 |
| 鸡蛋面锅 egg noodle pan | 1 portion + 1 duck egg | 1.0 s | 4 鸡蛋面 |
| 葱地 scallion patch | (grows, cap 40) | 0.5 s | 1 scallion |

Products (per bowl): 阳春面 30, 葱油拌面 40, 鸡蛋面 48.

**The pull streak (its mechanic).** A dough lands on the table and the noodle master's hands pull it: 2, 4, 8, 16, 32, 64 strands, each pull with a tick, a puff of flour and a number that pops up bigger each time (×2 … ×64), the strands stretching wider and doubling on the table (the label counts 根); after the sixth pull they are cut into eight portions at once. Pulling is its own station kind (`pull`: the number of pulls; `m` counts them, `w` marks a dough on the table, `p` the time to the next pull), so a save made mid-pull resumes there.

**Eating in.** The noodle till has `dine`: after paying, a customer sits down at a free table of the scene (three round tables on the deck; the third comes with the second plot) and eats for 6 s, the table shows their own bowl (用餐中), then it needs clearing; the cleaner clears it. With no free table they take their noodles away. (Tables now show the diner's own dish everywhere; the town's still show burgers. The dirty-table notice asks for any hired table cleaner of that scene.)

**Kept apart.** The noodle house grows and mills its own wheat. Its wheat patch, mill and pulling table are `keep: 'w.noodle'` stations: products go between them and their own shop only, so the village bakery's farmer and baker never carry to or from them, its flour never goes to the bakery's oven or the crate, and the route audit lists no such routes (`linked(a, b)` in data.ts, used by the audit, idle helpers' extra routes and the 需要雇佣 line).

Staff: 磨面工 麦穗 (farm colour; wheat → mill, flour → pulling table), 拉面师傅 老面 (kitchen; noodles → the three pans, scallions → scallion oil pan), 服务员 小碗 (bowls → counter), 保洁员 擦擦 (clears the tables), cashier 面面. The windmill village dock worker brings duck eggs from the landing pile; the village clerk ships them. Machines: a conveyor from the mill to the pulling table (4,000), the noodle press 压面机 (5,000: pulls twice as fast) and self-pay (4,000).

Measured (`tests/shops.mjs`, no player, 15 minutes on the 240-minute bot save; the 90-minute save has not reached the windmill village): about 45 wheat → 126 flour → 640 portions in 80 doughs; 700 plain, 380 scallion oil and 108 egg noodle bowls (eggs by boat are the limit); customers buy about 660 / 370 / 104, 478 customers at the counter, 177 sit down to eat and 175 tables are cleared. The island earns 297,000 instead of 258,000 (the noodle counter about 41,000, with the night market the busiest of that stage). Plots and staff cost about 88,000 in game coins.

Routing (142 routes in all, none without a job); the noodle house's rows:

| 场景 | 货 | 从 | 到 | 谁来搬（雇佣） | 机器 |
|---|---|---|---|---|---|
| 风车面包村 | 麦穗 | 面馆麦田 | 磨面坊 | 磨面工 | — |
| 风车面包村 | 面粉 | 磨面坊 | 拉面台 | 磨面工 | 传送带 |
| 风车面包村 | 拉面 | 拉面台 | 汤面锅 | 拉面师傅 | — |
| 风车面包村 | 拉面 | 拉面台 | 葱油锅 | 拉面师傅 | — |
| 风车面包村 | 拉面 | 拉面台 | 鸡蛋面锅 | 拉面师傅 | — |
| 风车面包村 | 阳春面 | 汤面锅 | 面馆柜台 | 服务员 | — |
| 风车面包村 | 葱油拌面 | 葱油锅 | 面馆柜台 | 服务员 | — |
| 风车面包村 | 鸡蛋面 | 鸡蛋面锅 | 面馆柜台 | 服务员、码头搬运工 | — |
| 风车面包村 | 小葱 | 葱地 | 葱油锅 | 拉面师傅 | — |
| 风车面包村 | 鸭蛋 | 到货区 | 鸡蛋面锅 | 码头搬运工 | 码头吊臂、码头小推车 |

### 7i. Two new kinds of scene: designs (1.18.0)

Both new scenes play differently from the shop-and-carry scenes, stay cozy (no timers that punish, nothing violent, losing only ever costs a little of what was produced), and tie into the rest of the island through the boat.

#### A. 小镇建造 The Town (built in 1.18.0–1.19.0)

**Layout.** Scene 9 (`TOWN = 8`), 90 tiles of open meadow reached by ferry from the tea terraces. The player arrives at a cobbled town square by the pier (bottom left) with a notice board; the main street runs along the shore to the passenger dock. Everything else is an empty soft grid of one-tile cells (rows 4–12), opened eastwards as the town grows: 34 cells at level 1, then 50, 66 and the whole meadow. Trees ring the top and the far end; wildflowers line the shore.

**Core loop.** Build mode → lay roads from the square → put homes beside them → residents move in (one every moment, only into homes a road reaches) → residents walk the roads to the town's shops and buy → coins → more homes and shops → the town levels up (by residents in 1.18.0; by residents and happiness from 1.19.0), opening more land and bigger buildings. In 1.19.0: decorations and parks raise happiness nearby, happy residents spend more and attract more; residents ask for goods from the other scenes; town staff let it run alone.

**Build mode (iPad, one finger).** 建造 (above 伙伴, only in the town) opens a bar of building cards (picture, name, price; locked kinds show the level they need). Tapping a card puts a ghost of the building in the middle of the view. Dragging the ghost (anywhere on it or by the big round handle above it) moves it; it snaps to the grid; its footprint cells are green where it fits and red where it does not (on the square, on something else, past the opened land, a kind not unlocked, not enough coins). A tap on the map moves the ghost there. Nothing is built until the big ✓ button: dragging anywhere else pans the view, so scrolling the map can never place anything. After ✓ the ghost stays out one footprint further on, so a row of houses is ✓ ✓ ✓. A road ghost paints: dragging it lays a stroke of cells (always joined side to side), ✓ lays them all as one action. Tapping a building selects it (its cells light up): 移动 picks it up as a ghost (✓ puts it down), 旋转 turns it a quarter (homes) or mirrors it (shops), 拆除 takes it down for 80 % of its price. 撤销 takes back the last action (placing is refunded in full; up to 30 actions this session). 完成 leaves build mode.

**Buildings (1.18.0).** Road (1 cell, 50), cottage (2×2, houses 3, 1,000), townhouse (3×2, houses 8, level 2, 4,000), apartment block (3×3, houses 20, level 3, 12,000), 早点铺 breakfast shop (4×2, 7,500) and 花店 florist (4×2, 9,000). A building works once a road beside it (or the square) leads to the square; until then 缺路 floats over it and nobody moves in. Each shop can be built once.

**Shops.** A shop is a counter and a till (stations, painted into the shop's front) and its shopkeeper's hire pad; they move with the building, so the existing systems all apply: the landing pile and the town's dock worker stock them, queues form on the road in front, the shopkeeper (or the player) serves, 需要雇佣 lines show what is missing. Each sells three goods shipped in from the other scenes, each of them sold in at most two places: 早点铺 bread (windmill village), strawberry jam and milk (village); 花店 daisy bouquets (village), flower pots and flower vases (pottery studio). Shipped goods fetch the town's premium (×1.7).

**Residents.** Homes fill one resident every 1.2 s. Shoppers come out of homes (weighted by who lives there), walk the roads (a breadth-first route over road cells, then the last step to the counter), queue, buy, and walk home. The more residents, the more often one comes out (every 26 ÷ (residents + 1) seconds, at most 4 + residents ÷ 2 out at once).

**Connection to the island.** The town makes nothing: everything it sells comes by boat, so it pulls on the whole supply chain (more clerks, more boat trips). From 1.19.0 its residents ask for specific goods.

**Unlock.** The tea terraces' new ferry (渡口 on its shore): 300 items sold in the tea terraces and 150,000 coins. Shown on the world map and as the next goal once the tea terraces are done.

**What makes it fun.** A blank meadow that becomes the player's own place; immediate feedback (bounce, dust, hearts and +1 as people move in, the town square filling with walkers); short placing actions with a forgiving undo; lights in the windows at night.

**Save.** Schema 14: `town = { b: [{ i, k, x, y, r, n }], road: [cell], next, lv }`. Validation checks kinds, cells inside the grid, no two things on one cell, residents within each home's room. Saves before 1.18.0 get an empty town; the per-scene counters grow by one. The undo history is not saved.

**The town grows (1.19.0).**

*Building sites.* Homes, shops and the bigger decorations go up as a building site first: scaffolding over the footprint, the building showing through as it rises, 盖房中 n %. Alone a site takes its time (cottage 4 s, townhouse 7 s, apartment block 12 s, shop 8 s, fountain 3 s, park 5 s, bandstand 6 s); the player standing by makes it three times as fast, and the builder (建筑工 阿砖, hired on the square) walks to the nearest site and makes it about five times as fast, with sparks. When it is finished it bounces and pops with sparkles and 盖好啦. A shop opens, and people move into a home, only when it is finished. Roads, flower beds, benches and lamps are done at once.

*Decorations.* 花坛 flower bed (1×1, 150, +8 within 2.6), 长椅 bench (1×1, 200, +6 within 2.6), 路灯 street lamp (1×1, 300, +5 within 3.2, aglow at night), 喷泉 fountain (2×2, 2,000, +16 within 4.6, level 2), 小公园 little park (3×3, 4,000, +26 within 6, level 2), 音乐台 bandstand (3×2, 7,500, +34 within 7, level 3). A decoration needs no road. While its ghost is out, a golden ring shows how far its happiness reaches.

*Happiness.* Each home: 45, plus its decorations (each counts fully at the home and half at the edge of its reach; at most +45), plus 6 for each stocked town shop within 14 tiles (at most +18), minus 5 for each piece of litter within 3 tiles (at most −20), plus 10 while a granted wish glows (5 minutes), minus 3 for each wish open over 3 minutes; 0–100. The town's happiness is the residents' average. Happy residents buy more (a shopper's basket × (0.6 + happiness ÷ 100): about 5 items at 30, 9 at 90), move in faster (every 1.2 × (1.6 − happiness ÷ 100) s) and pay more town income (every 10 s, residents × (0.3 + happiness ÷ 100) coins, a coin popping up by the notice board). In build mode each home shows n/max人 ♥happiness, and the bar shows the town's level, residents, happiness and what the next level needs.

*Levels.* Level 2: 14 residents. Level 3: 40 residents and happiness 55. Level 4: 100 residents and happiness 65. Each opens more land (34 → 50 → 66 → 89 cells) and new kinds: townhouse, fountain, park, homeware shop at 2; apartment block, bandstand, sweet shop at 3. A level, once reached, is kept.

*Litter.* A busy town leaves fallen leaves and wrappers on its roads (about one every 240 ÷ residents seconds, at most 24). The street cleaner (清洁工 扫扫, hired on the square) sweeps the nearest one; the player sweeps what they walk over (+2).

*Wishes.* Up to three at a time, one every 25 s while there is room: "居民想要面包啦" for something the town's open shops sell, 10 + 5 per 10 residents of it (at most 60). It shows on a board above the notice board (item, got/needed, a bar). Residents buying it in the town's shops grant it: twice its value in coins, a banner and a fanfare, and the glow. Nothing is ever lost when a wish waits.

*Two more shops.* 家居小铺 homeware (level 2, 12,500): clay cups (pottery studio), yarn (village farm shop), scarves (river town). 甜品铺 sweet shop (level 3, 16,000): sugar paintings (night market), milk tea (tea terraces), jam toast (inn café). Each of these products is now sold in two places. The inn's clerk (600) ships jam toast.

*Staff.* Shopkeepers (one per shop), the deliverer (送货员: the town's dock worker), the builder and the street cleaner. With all of them hired the town counts as running on its own (自动化): on the 240-minute bot save a town of 8 homes and 2 shops left alone for 15 minutes keeps selling (190 sales), grants wishes and keeps its streets clean.

*Night.* Windows glow; street lamps light up with a halo; the bandstand's bulbs come on.

*Performance.* Roads are baked into strips of 22 cells (redrawn only when the roads change) instead of one image per cell; on the headless browser a town of 65 buildings and 190 residents runs at about 51 frames a second (60 in a small town).

*Save.* Schema 15: `town.joy`, `town.wish` (item, needed, got, open for), `town.litter` (road cells), `town.done`, `town.boost`; each building has `p` (how far built). A 1.18.0 town migrates with everything it built finished.

Routing (161 routes in all, none without a job); the town's rows:

| 场景 | 货 | 从 | 到 | 谁来搬（雇佣） | 机器 |
|---|---|---|---|---|---|
| 小镇 | 面包 | 到货区 | 早点铺柜台 | 送货员 | 码头吊臂、码头小推车 |
| 小镇 | 草莓酱 | 到货区 | 早点铺柜台 | 送货员 | 码头吊臂、码头小推车 |
| 小镇 | 牛奶 | 到货区 | 早点铺柜台 | 送货员 | 码头吊臂、码头小推车 |
| 小镇 | 雏菊花束 | 到货区 | 花店柜台 | 送货员 | 码头吊臂、码头小推车 |
| 小镇 | 花盆 | 到货区 | 花店柜台 | 送货员 | 码头吊臂、码头小推车 |
| 小镇 | 插花瓶 | 到货区 | 花店柜台 | 送货员 | 码头吊臂、码头小推车 |
| 小镇 | 陶杯 | 到货区 | 家居小铺柜台 | 送货员 | 码头吊臂、码头小推车 |
| 小镇 | 毛线 | 到货区 | 家居小铺柜台 | 送货员 | 码头吊臂、码头小推车 |
| 小镇 | 围巾 | 到货区 | 家居小铺柜台 | 送货员 | 码头吊臂、码头小推车 |
| 小镇 | 糖画 | 到货区 | 甜品铺柜台 | 送货员 | 码头吊臂、码头小推车 |
| 小镇 | 奶茶 | 到货区 | 甜品铺柜台 | 送货员 | 码头吊臂、码头小推车 |
| 小镇 | 果酱吐司 | 到货区 | 甜品铺柜台 | 送货员 | 码头吊臂、码头小推车 |

#### B. 守护田园 Cozy Defense (built in 1.20.0–1.21.0)

**Layout.** Scene 10, a wide valley reached by a second ferry from the windmill village. On the east side a big golden pumpkin field with a red storehouse; three winding dirt paths come in from the woods (top left), the hills (left) and under the fence (bottom left) and meet at the field. Soft grid cells beside the paths take defenses; the paths themselves stay free.

**Core loop.** Between waves the player places and upgrades defenses beside the paths (same build mode as the town: drag, snap, green/red, move, sell for 80 %, undo). 下一波 starts a wave; pests walk (or fly) the paths toward the field; defenses frighten them; a frightened pest runs back off the map with a puff and a squeak and drops coins. A pest that reaches the field takes a pumpkin and leaves with it. A wave ends when every pest has run off or left; a fully defended wave gives a bonus (coins and a cartful of pumpkins) with a fanfare. The field grows pumpkins all the time; the storehouse keeps them; they ship out by boat.

**Pests (gentle).** Crows fly straight over the paths (fast, flimsy), rabbits hop the paths (medium), moles dig under (only cats and net traps can catch them), field mice come in swarms (small, many). Each has "fright" instead of health.

**Defenses.** Scarecrow (frightens crows and rabbits around it), sprinkler (soaks and slows everything in a circle), watchdog (runs at the nearest pest), cat (pounces on mice and moles), bee hive (a buzzing cloud over the path), net trap (catches the first few pests to cross, then resets), wind chime (everything nearby walks slower). Each has three levels.

**Connection to the island.** Upgrades cost coins and goods shipped in: bee hives want honey jars, cats want dried fish treats, the watchdog wants grilled fish, the scarecrow wants a scarf. The pumpkins (a new product, 金南瓜) are sold at the town's breakfast shop and used at one workshop (decided in 1.20.0), so the defense feeds the town.

**Gentle difficulty.** Losing a wave costs only pumpkins, never buildings, levels or coins; the next wave is never forced (a clear wave counter and a 下一波 button), with an option for waves to come on their own every so often. Waves grow by count and mix, not by unfair speed.

**Unlock.** The windmill village's second ferry: 300 items sold there and 120,000 coins.

**What makes it fun.** Big waves streaming in, a satisfying chain of puffs and squeaks as they turn tail, coins bursting out, a cheerful fanfare for a clean wave; planning where a cat or a hive goes; seeing the field stay full.

**A light link with the town (considered).** Rabbits might now and then nibble the town's flower beds; kept out unless it stays fun and never stressful.

**The defense core as built (1.20.0).**

*The valley.* Scene 10 (`GUARD = 9`), 74 tiles wide, reached by the windmill village's second ferry (渡口 on its shore, east of the first): 300 items sold in the windmill village and 120,000 coins; it shows on the world map under the windmill village and as the next goal there. The player lands at the pier on the west, beside the crate. Three dirt paths come in from the west edge (top, middle, bottom) and wind 58 tiles east to the golden pumpkin field (金南瓜田, columns 58–72) and its red storehouse. Defenses go on the soft grid (rows 4–13, columns 2–56), never on a path (a cell whose middle is within 0.85 of a path), on another defense or in the field: about 266 free cells, 83 places for a 2×2 kennel.

*Build mode.* The town's build mode, unchanged for the finger: 建造 → cards (稻草人, 洒水器, 看门狗) → a ghost in the middle of the view → drag it (or its handle; in the top rows the handle hangs below it, so it never goes off screen) → green where it fits, red on a path, on another defense or in the field → ✓ builds, and the ghost stays out a cell further on → tap a defense to 移动 or 拆除 (80 % back) → 撤销 → 完成. While building, every defense shows its reach as a golden ring and the path cells are marked as off limits.

*Pests (1.20.0).* 兔子 rabbit: hops along its path at 1.45 tiles a second; fright 10; 6 coins. 乌鸦 crow (from wave 2): flies straight from its path's start to the field, over everything, at 2.2 tiles a second; fright 6; 5 coins. A pest has fright instead of health: when it is full, the pest turns round with a puff, a 吱！ and its coins, and runs back off the west edge. Nothing is ever hurt.

*Defenses (1.20.0).* 稻草人 scarecrow (1×1, 750): frightens everything within 2.8 tiles, 5 a second. 洒水器 sprinkler (1×1, 1,130): 1.6 a second within 2.4, and everything there walks 45 % slower, so the others have longer. 看门狗 watchdog (2×2 kennel, 3,000): the dog runs at the nearest pest within 4.8 tiles of the kennel (4.6 tiles a second), frightens it hard (14 a second), then trots home. Levels 2–3 and the other defenses come in 1.21.0.

*Waves.* Wave n brings 6 + 3n pests (9, 12, 15, …), a crow every third one from wave 2, spread over the three paths about half a second apart with a short pause after every six. 下一波（第n波）starts it; while it runs the button shows 第n波 · gone/total. Waves come only when the player taps (the option to let them come on their own is 1.21.0). A pest that reaches the field takes 2 pumpkins (one more every third wave), floats one off, and runs away with it. When every pest has run off or left, the wave is over: a clean wave pays 40 × n coins, adds 8 × n pumpkins, counts as 全清 and bursts coins with 全部赶跑啦！ and a fanfare; otherwise a gentle note says how many got through. Either way the next wave is ready, and nothing but some pumpkins is ever lost. Leaving the valley in the middle of a wave simply ends it (no reward, nothing lost, the counter stays). The last ones still running off when a wave ends finish their run.

*Measured (tests/guard.mjs, 240-minute bot save).* Wave 1 undefended: all 9 rabbits reach the field and take 18 pumpkins. The same wave with 9 scarecrows, 3 sprinklers and a watchdog (13,000 coins of defenses): all 9 frightened off, nothing lost, about 100 coins from the pests plus the 40 bonus. Wave 2 (with crows): 12 frightened off, nothing lost. In the browser 14 defenses placed by touch clear wave 1 at 60 frames a second.

*Pumpkins and the island.* The field grows 2 golden pumpkins every 2 s (up to 150). The valley's shipping clerk (发货员 瓜瓜, 4,000; or the crate belt) carries them to the crate; the boat takes them to the town, where the deliverer stocks the breakfast shop (早点铺: bread, jam, milk and now golden pumpkins, for pumpkin porridge; ×1.7). That is the pumpkin's one shop (the rule allows two; the second use is for 1.21.0). With the clerk or the belt the valley counts as running on its own. The boat now loads its stops in turn, starting at a different scene each trip, so a full boat never leaves the last scene's goods behind for good (on the bot save 26–32 pumpkins reached the town in 8 minutes).

*Feel.* Rabbits hop (two frames), crows flap, a frightened one turns round with a small !, puffs, 吱！ and coins at each fright, a pumpkin floating off when one gets through, the 第n波来啦！ banner and a two-tone horn, the clean-wave fanfare. The valley has its own music ('guard': a bright 108-bpm pastoral march).

*Save.* Schema 16: `guard = { d: [{ i, k, x, y, r, lv }], next, wave, best, cleared, auto }`. Validation checks kinds, cells inside the grid, not on a path or in the field, no two on one cell, levels 1–3. Saves before 1.20.0 get the valley empty (wave 1 next); the per-scene counters grow by one. A wave in progress is not saved (a reload is like leaving: the wave ends, nothing lost).

Routing (163 routes in all, none without a job); the pumpkin's rows:

| 场景 | 货 | 从 | 到 | 谁来搬（雇佣） | 机器 |
|---|---|---|---|---|---|
| 守护田园 | 金南瓜 | 金南瓜田 | 发货箱 | 发货员 | 传送带 |
| 小镇 | 金南瓜 | 到货区 | 早点铺柜台 | 送货员 | 码头吊臂、码头小推车 |

**The defense in depth (1.21.0).**

*Two more pests.* 田鼠 field mice (from wave 3) come in little swarms of three, quick (1.9 tiles a second) and easily frightened (fright 3, 2 coins each). 鼹鼠 moles (from wave 4) dig along under the path, slowly (1.0), fright 12, 10 coins: they show as a moving mound of earth, a pink nose popping out now and then. Nothing above ground reaches a mole: scarecrows, sprinklers, hives and the watchdog cannot frighten it; only a cat or a net trap can (and a wind chime slows it). Wave n is still 6 + 3n slots, but from wave 3 every fifth slot is a swarm of three mice and from wave 4 every seventh is a mole: wave 3 brings 21 (8 rabbits, 4 crows, 9 mice), wave 6 34, wave 10 50, wave 15 71.

*Four more defenses.* 猫咪 cat (a basket, 1×1, 2,250): the cat pounces on the nearest mouse, mole or rabbit within 4.2 tiles at 5.2 tiles a second, 16 fright a second, then strolls home. 蜂箱 bee hive (1×1, 1,750): a buzzing cloud, 4 a second within 3.0, on rabbits, crows and mice. 网兜陷阱 net trap (1×1, 1,000): the one defense that goes **on** a path (red beside one, green on it; in build mode the path cells light up green while its ghost is out): it catches the first three ground pests to cross it, moles included (each is let go with a fright and its coins), then lies sprung, faded, and is set again 6 s later. 风铃 wind chime (1×1, 1,250): everything within 3.4 tiles walks 35 % slower, moles and crows too, without being frightened, so the others have longer.

*Levels.* Every defense goes up to level 3: tap it in build mode and 升级. Level 2 costs its price again; level 3 twice its price. Most also want goods from the other scenes: scarecrow 2 (then 4) scarves, watchdog 3 (6) grilled fish, cat 3 (6) dried fish treats, bee hive 3 (6) honey jars, net trap 2 (4) yarn, wind chime 2 (4) clay cups; the sprinkler only coins. Each level: reach ×1.15 then ×1.3, fright ×1.6 then ×2.3, slowing +8 then +16 points, a net catches 3 → 5 → 8, chasers run 15 % / 30 % faster. Level stars show under the defense; the scarecrow wears a blue scarf, the chime's tubes become clay cups. 撤销 takes an upgrade back with its coins and goods; selling gives back 80 % of all the coins spent on it.

*The supply shed.* 补给小屋 on the valley's shore (east of the passenger dock) holds up to 20 of each upgrade good. It sells nothing; it is simply a destination: the boat ships those goods to the valley like any other import (auto mode sends what the shed has room for), they land on the landing pile, and the valley's dock worker (码头搬运工 田田, 4,500) or the dock crane (12,500) carries them in, or the player does. Selecting a defense shows "小屋里有瓶装蜂蜜 4/3" for its next level, and an upgrade refused for lack of goods says so. On the bot save, with the dock worker hired, honey reached the shed in under 3 minutes.

*自动来波.* A switch under 下一波. On: the next wave comes by itself 15 s after the last one ends (the button counts down: 第9波 12秒后来; tapping it starts the wave at once), and waves keep coming and resolving while the player is in another scene, with coins, bonuses and the odd stolen pumpkin as usual (no banners or sounds away from the valley). Off (the default): waves wait for the button, and leaving ends a wave quietly. Waves do not run while the game is closed. On the bot save, with a strong layout, four minutes in the village with it on cleared six waves.

*Hints.* Before wave 4 with no cat or net trap: 鼹鼠从地底下走，只有猫咪和网兜陷阱抓得到. When an upgrade is affordable and nothing is upgraded yet: 在「建造」里点一下守卫就能升级…. The build bar shows what the next wave brings (第9波：兔子×14 田鼠×21 乌鸦×8 鼹鼠×4).

*Feel.* Bees buzz around a hive, a chime sways, a sprinkler sprays while a wave is on; a pest caught in a net flies off with the net; an upgrade bounces the defense with stars and sparkles, a banner (蜂箱升到2级啦！) and the tier chime.

*Performance.* A wave 15 (71 pests, with 24 defenses) takes about 0.5 ms a simulation step for the whole island; the browser holds 60 frames a second through a wave 9 of 47.

*Save.* Still schema 16: the new kinds, the levels and the auto switch were already in its shape (`lv`, `auto`); validation now requires a net trap to stand on a path and everything else beside one. The shed's stock is an ordinary station slot list.

*Considered and left out.* Pests visiting the town's gardens: it would make the town, the calm scene, something to guard; kept out so it stays stress-free. The pumpkin stays sold in one place (the breakfast shop).

Routing (169 routes in all, none without a job); the supply shed's rows:

| 场景 | 货 | 从 | 到 | 谁来搬（雇佣） | 机器 |
|---|---|---|---|---|---|
| 守护田园 | 围巾 | 到货区 | 补给小屋 | 码头搬运工 | 码头吊臂、码头小推车 |
| 守护田园 | 瓶装蜂蜜 | 到货区 | 补给小屋 | 码头搬运工 | 码头吊臂、码头小推车 |
| 守护田园 | 烤鱼 | 到货区 | 补给小屋 | 码头搬运工 | 码头吊臂、码头小推车 |
| 守护田园 | 鱼干 | 到货区 | 补给小屋 | 码头搬运工 | 码头吊臂、码头小推车 |
| 守护田园 | 毛线 | 到货区 | 补给小屋 | 码头搬运工 | 码头吊臂、码头小推车 |
| 守护田园 | 陶杯 | 到货区 | 补给小屋 | 码头搬运工 | 码头吊臂、码头小推车 |

**Performance (both scenes).** Every building, road tile and pest uses the scene's pooled images (no new objects per frame), only what is near the camera is drawn, building pictures are cached per kind/turn/night, and scenes the player is not in run a light simulation (residents walk in straight lines off screen).

### 7j. The road tool (1.22.0)

Road building in the town was slow and unresponsive on the iPad. Diagnosed first, in a headless browser at iPad size with touch input, on a grown town (65 buildings, 117 road cells), ranked by impact:

1. **A one-finger drag painted only if it started on the road ghost** (one cell, or its handle above it); anywhere else it panned the map. A drag starting two cells from the ghost moved the view eight cells and laid nothing.
2. **One road took five steps, and the tool closed after each:** tap 小路 → the ghost appears in the middle of the view, not where the road should go → drag it to the start → paint → ✓; after ✓ the ghost was gone, so the next road began again with the card. Touching the ghost again to extend a stroke threw the unconfirmed stroke away.
3. **Taking road up was one cell per two taps** (tap a cell, then 拆除); no dragging.
4. **The stroke was not under the finger:** it kept the offset from where the ghost was grabbed (from the handle, about two rows below the finger), after an 8 px dead zone.
5. **A weak preview:** the stroke showed as plain cross tiles under green squares, below the buildings (tall houses hid it), not joined to anything; a cell count but no price; cells that could not take road were skipped silently; and ✓ refused the whole stroke when the coins did not cover all of it.
6. **No two-finger gestures and no zoom:** a second finger took over as a pan; the view showed about 18 × 12 cells. In build mode the camera also followed the finger with easing and a 70 px dead zone, so panning was not 1:1.
7. **A hitch on every road change:** all visible road strips were baked again in the next frame (9–12 ms of drawing; a 26–42 ms frame in the big town).
8. **Latency once a stroke was painting was fine:** the tile under the finger was drawn 1–3 ms after the move reached the page, within the frame. The headless browser itself takes about 50 ms to deliver any touch (the same for walking), which is not the game's.
9. No redo.

**The road tool.** 小路 turns it on, and it stays on (through any number of strokes) until 退出铺路. The bar becomes big buttons: 画路 / 直线 / 橡皮 (one switch), 自动连路, 撤销, 重做, 退出铺路; the cards step aside; the buildings turn see-through so the roads behind them show.

- *画路:* one finger down paints the cell under it at once, and every cell the finger passes over: between two touch samples, however far apart (a fast swipe), the cells along the line are filled in side by side, never corner to corner. Going back over the last cell takes it out again.
- *直线:* from the cell pressed to the cell under the finger, a straight road, or an L with one corner (along the first way the finger went, then the other); it follows the finger until it lifts.
- *橡皮:* every road cell the finger passes over is marked to come up (red); lifting takes them up, 80 % back.
- *Preview and price:* while the finger is down the stroke shows as the road it will be, each tile joined to its neighbours, to the roads it meets (which are drawn joined too) and to the square, popping up as it appears with a soft tick that rises along the stroke; green where it can go, red where it cannot (a building, the square, land not open yet), amber past what the coins cover. The price floats above the finger (铺14格 · 700; 还差… when short; 拆7格 · 返还280 for the eraser) and on the info line. Lifting lays it all as one action (and one undo): as much as the coins cover, the tiles popping into place, and a little chime and sparkle (连上路啦！) for each building that the road has just joined to the square.
- *Roads join themselves:* every tile is drawn for its neighbours (straight, corner, T, crossing, end), so corners and junctions need nothing.
- *撤销 / 重做:* the last 30 actions, for roads, the eraser and buildings (placing, moving, removing); a new action forgets what was undone; redo refuses (and keeps) what no longer fits.
- *Two fingers* pan and pinch-zoom the map (0.55× to 1.8×) and never lay anything: a second finger arriving mid-stroke drops the stroke. ＋ / － on the right zoom too. One finger outside the road tool pans as before, now 1:1 with the finger and up and down as well.
- *Snapping:* the cell under the finger, every time; a finger past the edge of the land slides along it. Near the left or right edge of the screen the view moves on at a steady 8 cells a second while drawing or dragging a ghost.
- *自动连路* (in the road tool, or on a selected building no road reaches): the shortest roads from the square's network to every building that has none (or to the selected one), over free land, using any loose road already there for free; later buildings may use the roads planned for earlier ones. The plan shows first, with its price and how many buildings it joins up (and how many it cannot reach); ✓ 铺上 lays it, ✕ drops it.
- *Buildings without a road* carry a round sign (a bit of road and a red !) above them, bobbing, everywhere in the town; in build mode with 缺路 under it; the info line counts them (2栋还没连上路).

**Responsiveness.** A stroke is only a list of cells while the finger is down: each move adds the new cells (a few comparisons) and nothing else; the stroke is drawn from it in the next frame (the move is handled → the tile is on screen in 1–3 ms, within the frame). Everything heavier waits for the finger to lift: the roads are laid (1–4 ms), the shops' routes, the residents' paths and happiness follow in the next steps as usual, and the save waits 250 ms (several changes in a row are saved once). The road picture is no longer baked again whole: only the 3 × 3 cells around each changed cell are painted again in place (2–3 ms for 40 cells), so laying a long road shows no hitch (the longest frame after laying: 20–24 ms, against 26–42 ms before, in the headless browser where idle frames vary as much). Drawing a long road in the big town holds 60 frames a second.

**The same for buildings and defenses.** In build mode everywhere (the town's buildings and decorations, 守护田园's defenses): two fingers pan and pinch-zoom; a second finger while dragging a ghost puts it back where it was and places nothing; the ghost is grabbed anywhere on it, within a cell around it or by its handle; its price is on ✓ (✓ 放在这里 · 1,000); and 重做 sits beside 撤销.

**Save.** Unchanged (schema 16): roads are still the list of their cells. A town saved by 1.21.0 (tests/fixtures/v16-town.txt) loads with every road, building and defense exactly where it was. Loading or importing a save now also forgets the previous save's undo and redo history and road cache, and lays the town's shops out for the loaded town (before, after an import the shop counters stayed where the previous save had them, out of sight, until the town next changed, and 撤销 could have replayed an action from the save that was loaded before).

All pad, hire, machine, gate and upgrade costs in this document are the 1.1–1.3 base values; the game multiplies them by `ECON = 2.5` since 1.4.0 (e.g. the cashier costs 150, the first gate 9,000), and older saves convert their cash by the same factor.

Sources: flowers 2 per 3.4 s (cap 12), eggs 2 per 4.2 s, berries 2 per 5 s, honeycomb 2 per 6 s, mint 2 per 4 s, mum 2 per 6 s, osm 2 per 8 s (herbs grow at 0.3× when dry; water lasts 75 s), well 2 per 0.6 s, lotus 3 per 4 s (cap 16), flour 1 per 4 s, paper 1 per 2.4 s, coloured paper 2 per 3.5 s, candle 1 per 5 s, sugar 2 per 4 s.

## 8. Plots and decorations

| Scene | Pad | Cost |
|-------|-----|------|
| 芦苇渡 | 鸭舍 48 · 莓果园 160 · 蜜蜂花园 420 · 花盆 120 · 长椅 200 · 灯柱 360 | |
| 药草坡 | 菊花田 450 · 桂花林 1,100 · 小鸟水盆 350 · 花盆 500 · 长椅 700 · **陶艺坊 7,000 · 花盆·插花 4,000** | |
| 湖畔客栈 | 客房3–6: 900 / 1,500 / 2,400 / 3,600 · 湖畔小咖啡 2,000 · 温泉池 3,200 · 灯柱 800 · 花盆 1,000 · 长椅 1,300 | |
| 河畔镇 | 水磨面包房 3,000 · 餐桌3 2,200 · 餐桌4 3,200 · 彩旗 1,500 · 小喷泉 2,400 · 灯柱 1,800 · 长椅 1,600 | |
| 花灯夜市 | 糖画摊 4,000 · 花灯树 3,000 · 彩旗 2,400 · 长椅 2,000 · **饺子铺 9,000 · 煎饺·汤圆 5,000** | |
| 渔港码头 | 晒鱼场 5,000 · 彩旗 3,500 · 灯柱 4,000 · 长椅 3,000 | |
| 风车面包村 | 果酱面包坊 7,000 · 彩旗 3,600 · 花盆 4,200 · 长椅 4,000 · **拉面馆 14,000 · 葱油·鸡蛋面 8,000** | |
| 茶山梯田 | 高坡茶园 9,000 · 蜜茶台 11,000 · 第三张茶桌 8,000 · 灯柱 4,500 · 小鸟水盆 4,000 · 长椅 4,200 · **渡口 → 小镇 60,000** | |
| 小镇 | built freely: road 20 a cell · cottage 400 · townhouse 1,600 · apartment 4,800 · 早点铺 3,000 · 花店 3,600 · 家居小铺 5,000 · 甜品铺 6,400 · 花坛 60 · 长椅 80 · 路灯 120 · 喷泉 800 · 小公园 1,600 · 音乐台 3,000 (base values; ×2.5 in game) | |

Decorations raise reputation (more customers) and are deliberately the most expensive items in each scene.

## 9. Pacing: measured with the bot, estimated for a person

`node tests/pace.mjs 100` drives a greedy player through the simulation (walks real paths, buys the cheapest affordable pad, keeps counters served). A person is typically 1.3–1.5× slower.

| Milestone | Bot | Person (estimate) | Target from the brief |
|-----------|-----|-------------------|-----------------------|
| First hire (收银员) | 0.7 min | 1.5–2 min | ~3 min |
| Village chain automated | 2.0 min | 3–4 min | |
| First machine (self-checkout) | 5.2 min | 7–9 min | |
| Scene 2 (药草坡) | 8.1 min | 11–14 min | ~20 min |
| First conveyor | 15.7 min | 20–25 min | ~25 min |
| Scene 3 (湖畔客栈) | 24 min | 32–38 min | ~45 min |
| Scene 4 (河畔镇) | 51 min | 65–75 min | |
| Scene 5 (花灯夜市) | ~72 min | 95–110 min | |
| Scene 6 (渔港码头) | ~88 min | 115–130 min | |
| Scene 7 (风车面包村) | ~105 min | 135–155 min | |
| Scene 8 (茶山梯田) | ~135 min | 175–195 min | |

(1.6.0 bot run, 60 minutes, walking at 2.6 tiles/s: first hire 1.3 min, first machine 6.8 min, scene 2 at 9.8 min, scene 3 at 27.6 min, scene 4 at 53.8 min; income per 5 minutes 4,000 at minute 5, 9,400–16,000 at 15–35, 19,000–28,000 at 40–55. The second speed cut barely moves the early milestones, and scene 4 arrives nine minutes earlier than in 1.5.0 because imported goods now reach the counters.)

(1.5.0 bot run, 90 minutes, with the slower walk: first hire 1.1 min, first machine 5.7 min, scene 2 at 8.8 min, scene 3 at 27.3 min, scene 4 at 62.8 min; income per 5 minutes 5,800 at minute 5, 10,000–14,000 at 10–40, 16,000–26,000 at 55–90. The 27 % lower base speed costs the bot about 10 % on the early milestones and 20 % on scene 4, because sweeping, batch piles, staff and boats, not walking, carry the mid game. The table above keeps the 1.4.0 figures; add roughly 10–20 % for 1.5.0.)

(1.4.0 bot run with ECON 2.5: income per 5 minutes is 5,400 at minute 5, ~13,000 at 10–30, ~25,000–30,000 at 35–70 and ~49,000 at 85, i.e. about 2.5× the 1.3.0 figures, which is why costs and saved cash scale by 2.5.)

With eight scenes the bot's income keeps rising: ~4,000/min at scene 5, ~5,500/min at scene 6–7, ~6,200/min once the tea terraces are automated (160 customers on the map, 35 helpers, 21 machines).

Income per 5 minutes (bot run, after purchases), with scene, hires and machines at the end of each window:

| Minute | Income | Scene | Hires | Machines | Customers on map |
|--------|--------|-------|-------|----------|------------------|
| 5 | 1,699 | 1 | 6 | 0 | 18 |
| 10 | 5,344 | 2 | 7 | 1 | 31 |
| 15 | 4,114 | 2 | 10 | 3 | 41 |
| 20 | 6,633 | 2 | 10 | 4 | 40 |
| 25 | 5,908 | 2 | 10 | 4 | 40 |
| 30 | 2,770 | 3 | 14 | 4 | 64 |
| 35 | 9,457 | 3 | 15 | 4 | 65 |
| 40 | 11,087 | 3 | 15 | 7 | 60 |
| 45 | 10,741 | 3 | 15 | 7 | 66 |
| 50 | 9,059 | 4 | 16 | 8 | 80 |
| 55 | 8,476 | 4 | 17 | 9 | 80 |
| 60 | 10,269 | 4 | 20 | 10 | 78 |
| 65 | 18,411 | 4 | 20 | 11 | 76 |
| 70 | 9,669 | 5 | 23 | 11 | 106 |
| 75 | 19,744 | 5 | 24 | 12 | 106 |
| 80–100 | ~20,000 | 5 | 24 | 13 | ~105 |

The dips at minutes 30 and 70 are the arrival in a new scene: the player stops working the old chain and the new one is not staffed yet. That is intentional: a new scene should feel like starting over for a few minutes.

## 10. Game feel

- Feedback: pop + sound on every pickup and unload, coins arc to the counter, number pops, building bounce on purchase, confetti and banner on unlocks/hires/machines, "已自动化" badge, petal trail to the current goal, screen-edge arrow, customer emotes (?, …, !, ♥, star), rush banner.
- Competing tasks: the hint system ranks tutorial, carrying items, upkeep (paper, dirty rooms/tables, towels), unattended queues, first-visit hints, the next affordable pad, the gate goal, ready outputs.
- Early cadence: a new pad is affordable every 30–60 s for the first ten minutes.

## 11. Music and sound

- `src/audio.ts` composes one loop per scene (village, hill, inn, town, night, pier, wind, tea) from a seed: chord pad, bass, melody, arpeggio, hats, soft kick, 8 bars at 66–104 BPM (the inn track is a waltz), scheduled with look-ahead. Tracks crossfade (1.5 s) when the scene changes. SFX are short synthesised notes.
- Settings: separate 音乐 / 音效 sliders and 静音, saved with the game. Audio unlocks on the first touch.
- Shops (1.15.0): a basket landing on the steamer plays a short tick, the steam a falling hiss of notes, a finished stack the gold chime, and a shop opening a rising seven-note fanfare. The kiln (1.16.0) uses the same tick and hiss, and a rare glaze the fanfare. Every noodle pull (1.17.0) ticks.
- Custom tracks: `audio/audio.json` lists MP3s in `/audio/` (`music-village.mp3` … `sfx-cash.mp3`); listed files replace the synthesized ones.

## 12. Save and migration

- Schema v13 state (1.12.0 adds `pet`, see 7d; 1.13.0 adds `mount`, `ride`, `chests`, `picnic`, `found`, `daynight`, `weather`, `minimap`, see 7e): cash, region, player, stack, open pads, per-station state (with plant masks `m`), hires, machines, guests (with `want`), upgrades [stack, walk, tool], `fx` effects level, `pace` (移动速度), `shake` (镜头晃动), `labels` (伙伴名牌), `toolShow` (显示收割工具, 1.10.0), `cfg` / `staffCfg` / `beltCfg` (1.11.0 logistics choices), stats, settings, `exported` (last manual backup), `wind` phase, `boat` {level, countdown, cargo as `{g, to}`}, `ship` (per-crate `ShipRule`s: limit, mode, split), `tidy` (what the last migration moved or refunded, shown once), `cols` (1.9.0: the slot order, as item ids, of every counted station at save time, stamped by `stampCols` on every write and export). IndexedDB `petal-ferry-v1`; `PFM13.` backup codes (gzip + CRC; two-digit schema numbers since 1.10.0).
- Save moments: every 5 s of play, after purchases, on pagehide / visibilitychange / freeze / blur, before an update reload. Persistent storage is requested.
- Rolling snapshots `auto0..auto4` (every 2 min, plus 20 s after a purchase); `previous` (the save before the last write); `backup` (pre-import). Load order: current → previous → newest valid snapshot → backup, with a toast naming an automatic recovery.
- Migration chain: v1 → v2 (`up1`: zones to plots, staff to jobs, refunds) → v3 (`up2`: boat from any ferry machines, vectors padded to the scene count, state for removed stations dropped) → v4 (`up3`: empty shipping settings, unknown station/job/machine ids dropped) → v5 (`up4`: cash, pad progress, income rate and coin drops × ECON, upgrades padded with the tool level, effects level, field masks from counts, boat countdown clamped) → v6 (`up5`: pace 1 / shake on / labels on, guests get an empty `want`, boat cargo numbers become `{g, to: −1}` so cargo already at sea unloads at the next scene that wants it, shipping limits become `{limit, mode: 'auto', split: {}}`) → v7 (`up6`, 1.6.0: every station's slot array is brought to today's item list by `reconcile()` (1.11.0: a save without a recorded order is read in the v8 snapshot order, `src/cols-v8.json`, the oldest layout on record, and the counts move to the slot of the same item; stock of a product the station no longer lists goes home or is refunded and is listed in `tidy`), then goods stranded where nothing can use them are returned to their output pile or refunded at the base price and listed in `tidy`: crate items no open scene uses, landing-pile items no open counter in that scene takes, boat cargo bound for such a scene) → v8 (`up7`, 1.7.0: the harvest tool gains a tier, so a tool level ≥ 1 becomes level + 1 and keeps its reach) → v9 (`up8`, 1.9.0: shelf lists grew and some landing-pile orders changed; the same `reconcile()` against the v8 snapshot, `tools/cols.mjs` takes such snapshots). From v9 on every save records `cols`, and `repair()` remaps by item whenever they differ from the current lists, so adding or reordering products never needs a positional migration again. → v10 (`up9`, 1.10.0: `toolShow` = 1) → v11 (`up10`, 1.11.0: counters stopped listing many products; `reconcile()` with the save's `cols` (or the v10 snapshot `src/cols-v10.json`) sends stock of a dropped product back to its output pile or refunds it at the base price, as it does crate stock and cargo with no remaining destination; `cfg`, `staffCfg`, `beltCfg` start empty) → v12 (`up11`, 1.12.0: `pet` = {}) → v13 (`up12`, 1.13.0: mount, discoveries and options; land parcels for estate plots already opened) → v14 (`up13`, 1.18.0: an empty town, per-scene counters padded) → v15 (`up14`, 1.19.0: every town building finished, happiness, wishes and litter fields) → v16 (`up15`, 1.20.0: an empty 守护田园, wave 1 next, per-scene counters padded). Walk-speed upgrade levels are kept as levels, so a save with 3 speed upgrades keeps 3; the new base simply makes each level worth 2.6 × 0.08 tiles/s. Unknown fields are kept at every step; `valid()` accepts extra fields.
- **Why v7 exists.** 1.5.0 added products to shelves, crates and landing piles, but a save made earlier kept the shorter slot arrays (`st[id].i`). Slots beyond the old length read as `undefined`: `room()` became NaN, so `destinations()` planned `null` loads and the boat never collected the crate; unloading did `undefined++` and arrivals vanished; `need()` was NaN so dock workers, cranes and helpers never carried. `repair()` now runs on every load (not only in the migration), so a future build that lists more products cannot reintroduce the bug, and the runtime accessor `sta()` pads on access as a last line of defence. `tests/fixtures/v5-stale.txt` (made by `tests/mkstale.mjs`) is a 1.4.0-shaped save with short arrays and stranded goods that every test run migrates.
- Updates: no service worker. `version.json` is polled; a newer build shows 新版本可用 after saving and reloads only on tap. Settings shows version and build time.
- Fixtures in `tests/fixtures/*.txt` are decoded, migrated, compared and imported through the UI on every `npm test`; the comparison prints what the v7 migration tidied up for each fixture. The player's real iPad save belongs in `tests/fixtures/my-ipad.txt` (still not received as of 1.20.0: every round's tests pick it up automatically once it is there).

## 12b. Menus

- Panels rebuild only when their content set changes; purchases update the row in place (label, disabled state, affordable highlight) through per-row live updaters refreshed by the HUD tick, and a same-title rebuild restores the previous scroll offset.
- 升级 has tabs (全部 / 自己 / 伙伴 / 机器), a scene filter once a second scene is open, and 可买的排前面 sorting. A long press (420 ms, then every 230 ms) repeats a purchase; moving the pointer more than 10 px cancels it, and a scroll never triggers a buy because purchases use click events.

## 12c. Scene ideas considered for this round

| Scene | Theme | New mechanic | Produces | Needs from elsewhere | Built |
|-------|-------|--------------|----------|----------------------|-------|
| 渔港码头 Fishing Pier | sea, boardwalk, lighthouse | tide schedule: catch arrives in bursts, boats sail in | grilled fish, dried fish | crisps (town), honey (village) | yes |
| 风车面包村 Windmill Village | wheat gold | wind factor changes mill speed, blades turn | bread, jam buns | jam (village), tea (hill) | yes |
| 茶山梯田 Tea Terraces | misty mountain | cable car from the high terrace; tea house tables | roasted tea, honey tea, served tea | honey (village), bread (windmill) | yes |
| 雪山木屋 Snowy Lodge | snow, fireplace | warmth meter: firewood keeps guests from leaving | cocoa, lodge nights | sugar (night market), towels (inn) | later |
| 水上花市 Floating Flower Market | boats as stalls | customers row up to stalls; stall boats drift | bouquets, lotus lanterns | flowers (village), lanterns (night) | later |
| 陶艺窑坊 Pottery Kiln Village | clay, kilns | batch firing: a kiln fires 8 at once on a timer | teacups, jam jars | tea (terraces), jam (village) | later |

The three built were chosen because each changes how production feels (bursts, a varying rate, a vertical transport) rather than only adding a recipe; the snow lodge overlaps the inn and the pottery village overlaps the night market's crafting loop.

## 13. Debug panel

Tap the coin counter 5× within 2.4 s: +500, +5,000, 解锁全部区域, 召来20位客人, 送所有机器, 模拟离开1小时, 5× speed, FPS display, reset / erase.

## 14. Technical notes

- Phaser 3.90 canvas renderer with pooled images redrawn from state, canvas-painted art (`src/art.ts` is the only asset layer), chunked terrain per scene, culling by camera range.
- Simulation (`src/game.ts`, `src/data.ts`) is pure and runs at 30 Hz with render interpolation; the same code runs in Node for `tests/sim.mjs` and `tests/pace.mjs`.
- Pointer-event joystick, `touch-action: none`, visualViewport resize, landscape prompt, Home Screen manifest.
- Localization: `src/zh-Hans.csv` → `src/text.json` + `index.html` + manifest via `tools/prepare.mjs`; Latin letters in the Chinese column are rejected at build time.
- Deployment: `netlify.toml` (build `npm ci && npm run build`, publish `dist`, Node 22 via `NODE_VERSION` and `.nvmrc`, `version.json` served with `no-store` so the update check always sees the newest build). Linking the existing Netlify site to a GitHub repository keeps the URL and the browser storage, so saves survive every deploy; the steps are in README.md.
