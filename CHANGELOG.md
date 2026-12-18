# 更新说明

## 1.17.0（2026-12-18）：新店开张——风车面包村的拉面馆

给玩家的话：进度照旧保留（存档版本不变，仍是第 13 版）。拉面馆是另外加的地块，原来的东西都没动；只有开阔地里那两个大草垛挪到了边上，给拉面馆的后厨腾地方（草垛只是风景，不存档）。

### 拉面馆（风车面包村，第二座风车）
- 新地块 **拉面馆**（35,000）：第二座风车开始为面馆磨面，风车叶子真的转起来了。风车西边是撒着面粉的后厨院子，东边是挂着蓝白小旗的木板平台，上面有面馆柜台和圆桌。
- **面馆麦田** → **磨面坊**（在风车脚下，1 捆麦穗 → 3 袋面粉，风大磨得快）→ **拉面台**。
- **拉面连击**：一块面团放上拉面台，师傅一拉一扯——2 根、4 根、8 根、16 根、32 根、64 根，每拉一下都"嗒"一声、扬起一点面粉、蹦出一个越来越大的"×2 … ×64"，面条越拉越宽越拉越多（上方写"几根"）；拉满六下一刀切成 8 份。
- 三口锅：**汤面锅**（阳春面）、**葱油锅**（拉面 + 小葱 → 葱油拌面）、**鸡蛋面锅**（拉面 + 鸭蛋 → 鸡蛋面）。鸭蛋坐船从芦苇渡来，小葱在面馆自己的葱地里长。
- 第二块地 **葱油·鸡蛋面**（20,000）：葱地、葱油锅、鸡蛋面锅和第三张桌子。
- 只卖自己的三样：**阳春面、葱油拌面、鸡蛋面**，别处都不卖。
- **堂食**：客人在收银台付了钱，会找一张空桌坐下吃（桌上摆着他点的那碗面，写着"用餐中"），吃完桌子要收拾；没有空桌就打包带走。

### 拉面馆的伙伴和机器
- **磨面工 麦穗**：割麦穗送到磨面坊，把面粉送到拉面台。
- **拉面师傅 老面**：把拉面送到三口锅，把小葱送到葱油锅。
- **服务员 小碗**：把面端到柜台。
- **保洁员 擦擦**：收拾桌子。
- **收银员 面面**：站面馆的收银台。
- 机器：磨面坊→拉面台**传送带**、**压面机**（拉面快一倍）、**自助收银机**。
- 面馆自己种麦、自己磨面：面包村原来的麦农和面包师不会把面馆的面粉拿去烤面包，面馆的伙伴也不会去拿面包坊的面粉。
- 伙伴都雇齐以后，拉面馆不用你管也能一直做、一直卖；缺人时站点上方写"缺葱油拌面 · 需要雇佣：服务员"，有箭头指向招工牌。

### 顺手修好的
- 在已经自动化的场景里攒钱时，顶部提示以前总叫你"去找风车磨坊吧"之类，盖住了下一个目标；现在直接显示下一个目标。
- 桌上吃的东西改成客人点的那样（河畔镇餐桌照旧是汉堡）。

### 关于你的存档
- 这一版不迁移存档。
- 这次的消息里**还是没有附上存档码**；放进 `tests/fixtures/my-ipad.txt` 后，测试会同样检查拉面馆。

---

## 1.16.0（2026-12-18）：新店开张——药草坡的陶艺坊

给玩家的话：进度照旧保留（存档版本不变，仍是第 13 版）。陶艺坊是另外加的地块，原来的东西一个都没动。

### 陶艺坊（药草坡，小溪两岸的开阔地）
- 新地块 **陶艺坊**（17,500）：小溪西岸是夯土院子（陶土坑、拉坯台），东岸是石板院子（大窑、收银台、柜台），中间一条传送带从小溪上面过；芦席上晾着一排排花盆。
- **陶土坑**：在溪边挖陶土，走进去就能挖。
- **拉坯台**：1 块陶土 → 4 个杯坯。
- **大窑**：杯坯一件件码进窑口（上方写"窑里 5/8件"），码满或者一会儿没有新的就封窑烧，窑口火苗乱窜、烟囱冒烟，一窑最多出 16 个陶杯。
- **窑变**：每一窑都有机会出一件稀有的**窑变釉**（至少每七窑一件）——一只蓝金色的瓶子从窑里升起来，金币和星星四散，飘出"窑变！+448"，收藏家当场买走，不用你在旁边。
- 第二块地 **花盆·插花**（10,000）：**塑盆台**（2 块陶土 → 3 个花盆）和 **插花台**（陶杯 + 一束雏菊花束 → 4 瓶插花瓶）。花束坐船从芦苇渡来。
- 只卖自己的三样：**陶杯、花盆、插花瓶**，别处都不卖。
- 客人从药草坡东边进来，在小桥边的收银台排队，头上冒着想买什么的小气泡。

### 陶艺坊的伙伴和机器
- **陶工 阿泥**：挖陶土，送到拉坯台和塑盆台。
- **窑工 老火**：把杯坯码进大窑，把陶杯送到插花台。
- **店伙计 小陶**：把陶杯、花盆、插花瓶摆上柜台。
- **收银员 瓷瓷**：站陶艺坊的收银台。
- 药草坡的码头搬运工把到货区的花束送到插花台；芦苇渡的发货员负责把花束放进发货箱。
- 机器：拉坯台→大窑的**传送带**（从小溪上过）、**鼓风箱**（大窑快一倍）、**自助收银机**。
- 伙伴都雇齐以后，陶艺坊不用你管也能一直做、一直卖；缺人时站点上方写"缺杯坯 · 需要雇佣：窑工"，有箭头指向招工牌。

### 怎么找到它
- 世界地图上药草坡那一行写着"新店：陶艺坊"和价格，开张后写"陶艺坊已开张"；顶部提示把它当成下一个攒钱目标；开张有横幅和音效。

### 关于你的存档
- 这一版不迁移存档。
- 这次的消息里**还是没有附上存档码**；放进 `tests/fixtures/my-ipad.txt` 后，测试会同样检查陶艺坊。

---

## 1.15.0（2026-12-18）：新店开张——花灯夜市的饺子铺

给玩家的话：进度照旧保留（存档版本不变，仍是第 13 版）。新店是另外加的地块，原来的站点、伙伴、机器、库存一个都没动；只有夜市开阔地里的荷花池和凉亭往东挪了一点，给饺子铺腾出院子。

### 饺子铺（花灯夜市，月亮门后面的开阔地）
- 新地块 **饺子铺**（22,500）：一个挂满灯笼串的石板小院，红色雨棚下的饺子铺柜台，院子里有一片韭菜园。
- **一条小流水线**：和面台（1 袋面粉 → 4 个面团）、调馅台（鸭蛋 + 韭菜 → 4 份饺子馅）、包饺子台（面团 + 馅 → 3 盘生饺子）。
- **大蒸笼**：生饺子一笼一笼往上摞，最多 6 层，摞满（或者一会儿没有新的）就一起盖盖儿蒸，蒸好"砰"地一下出来一大堆——满笼 24 个蒸饺。蒸笼上方写着 几/6层。
- 第二块地 **煎饺·汤圆**（12,500）：煎饺锅（1 盘生饺子 → 4 个煎饺）和汤圆锅（面团 + 麦芽糖 → 5 个汤圆）。
- 只卖自己的三样：**蒸饺、煎饺、汤圆**，别处都不卖。
- 原料：面粉坐船从河畔镇 / 风车村来，鸭蛋坐船从芦苇渡来，韭菜院子里长，麦芽糖来自夜市的糖画摊。
- 饺子铺的客人从夜市东边进来，在柜台前排队，头上冒着想吃什么的小气泡；开了店的场景客人多七成。

### 饺子铺的伙伴和机器
- **和面师 小麦团**：搬韭菜、面团、饺子馅、麦芽糖。
- **蒸笼师 阿包**：把生饺子送进蒸笼和煎锅。
- **跑堂 小笼**：把蒸饺、煎饺、汤圆端到柜台。
- **收银员 汤汤**：站饺子铺柜台。
- 糖画摊的糖画师也会顺路把麦芽糖送到汤圆锅。
- 机器：包饺子台→大蒸笼的**传送带**、大蒸笼→柜台的**传菜带**（蒸饺沿着后面一路滑到柜台）、**自动蒸笼**（蒸得快一倍）、柜台**自助付款**。
- 伙伴都雇齐以后，饺子铺不用你管也能一直做、一直卖。缺人时站点上方照样写"缺生饺子 · 需要雇佣：蒸笼师"，有箭头指向招工牌。

### 顺手修好的
- **伙伴面板里的头像是空白的**（以前就有）：现在每位伙伴都有头像了。
- 顶部提示不再叫你去运"还没有地方做"的东西（比如还没买庄园时的冰淇淋），而是先提示下一个目标。
- 攒钱提示改成"下一个目标：饺子铺，还差9313"，读起来更顺。

### 怎么找到它
- **世界地图**上花灯夜市那一行会写"新店：饺子铺（22,500）"，开张后写"饺子铺已开张"。
- 顶部提示会把饺子铺当成下一个攒钱目标。
- 开张时有横幅"新店开张：饺子铺！"和一串上扬的音效；蒸笼摞上一层、冒蒸汽、出笼都有各自的声音。

### 关于你的存档
- 这一版不迁移存档，新站点和新货品都是追加的，原来的东西按名字对应，一点不动。
- 这次的消息里**还是没有附上存档码**。把导出的 `PFM…` 码存成 `tests/fixtures/my-ipad.txt`，测试会自动用它检查：能完整读入；饺子铺开张、雇齐伙伴后不用你管就能做出并卖出蒸饺、煎饺、汤圆；存读档后蒸笼里摞了几层都还在。

---

## 1.14.2（2026-12-18）：果酱面包台没有果酱、奶酪没人送——修好了，也会告诉你该雇谁

给玩家的话：进度照旧保留（存档版本不变）。这次只改"谁去搬货"和"缺货时的提示"，不动地图和存档里的东西。

### 修好的问题
- **补货员只顾货架、从不往发货箱放货**（1.11.0 起）：村里的货架总被顾客买空，补货员的"补货架"请求永远排在"往发货箱放草莓酱 / 蜂蜜"前面，于是没雇发货员时，**芦苇渡的货一样都运不出去**——风车村的果酱面包台因此永远等不到果酱。现在一个请求如果很久没人送，会一点点往前排，伙伴会轮流照顾到每条线路。用 240 分钟的测试存档跑 20 分钟：以前送到风车村的果酱 0 罐，现在 10–14 罐，果酱面包做出来了。
- **伙伴优先做近处的活**：同样急的请求，先做走得近的。
- **花海的花有人搬了**：采花工也会把庄园花海的花送到包花台（先采近处的花田）。
- **码头吊臂和码头小推车**会照柜台设的"收 / 不收"和目标库存来放货，先给最缺的柜台。

### 缺货时告诉你为什么、该雇谁
- 站点上方的提示更具体了：
  - **缺面包 · 需要雇佣：面包师**——这条线路只有还没雇的伙伴能搬；旁边有箭头指向那块招工牌，招工牌上有跳动的标记，顶部提示也会带你走过去。
  - **缺面包 · 面包师阿松在忙**——已经雇了，但他半分钟都没顾上这里。
  - **缺奶酪 · 芦苇渡需要雇佣：发货员**——东西在别的场景，但那边没人把它放进发货箱。
  - **缺奶酪 · 先在芦苇渡买下：东坡地**——还没有地方做这样东西，先买哪块地 / 哪个地块。
  - 原来的"等小船运来""缺少原料"照旧。
- 柜台和站点面板里的"当前需求"也用同样的说法。
- **伙伴**面板里每位伙伴下面多一行"搬："，写清楚他从哪搬什么到哪，例如：
  "搬：面粉 风车磨坊→面包炉 · 面包 面包炉→面包铺、果酱面包台、发货箱 · 果酱面包 果酱面包台→面包铺、发货箱"。还没雇的伙伴也写着雇来以后搬什么。

### 每条线路都有人能搬
- 检查了全部 108 条"从哪个站点搬到哪个站点"的线路：每条至少有一种伙伴负责（表见 PR 说明）。唯一的缺口是庄园花海→包花台，已经交给采花工。

### 关于你的存档
- 这一版不迁移存档，所有东西按名字对应。
- 这次的消息里**还是没有附上存档码**。把导出的 `PFM…` 码存成 `tests/fixtures/my-ipad.txt`，测试会自动用它检查：能完整读入、果酱面包台拿到面包和果酱并做出果酱面包、奶酪送到农场小店并坐船到风车村面包铺、提示在没雇人时出现、雇了以后消失。

---

# 更新说明

## 1.14.0（2026-12-18）：其他七个场景也变大了

给玩家的话：进度照旧保留（存档版本不变，仍是第 13 版）。每个场景原来干活的那一片**一点没动**（站点、等级、库存、伙伴、传送带都在原地），只是往东多了一大片可以逛的地方。

### 每个场景都多了一片开阔地（往东约 26 格）
- **药草坡**：从山上石头间流下来的小溪和小瀑布，一座木桥；野生药草坡、一堆大石头，树下有长椅。
- **湖畔客栈**：一片湖，北岸有栈桥、睡莲；湖边的凉亭；一片松林。
- **河畔镇**：一条石岸小运河和石拱桥；圆形花坛、垂柳、路灯；公园里的八角亭。
- **花灯夜市**：一座月洞门，漂着花灯的小池塘，一路挂着灯笼，红色的灯亭。
- **渔港码头**：一片沙滩，潮水坑、沙滩伞和毛巾、沙堡，尽头一堆礁石；沙滩上能捡贝壳。
- **风车面包村**：第二座大风车、草垛、两片向日葵。
- **茶山梯田**：小山包上的观景亭、一片竹林、几行茶树、山间薄雾。

### 不再是方格子
- 所有场景（包括芦苇渡）原来笔直的沙土路改成**弯弯曲曲的小路**，宽窄有变化；所有站点仍在原来的路上。

### 小发现、歇脚处和宝箱
- 每片新开阔地里都能碰到野花、蝴蝶、蘑菇（沙滩上是贝壳），走过去就收下。
- 每个场景都有一个**藏起来的宝箱**（越往后的场景奖励越多），和一个**歇脚处**（长椅、凉亭、沙滩伞、草垛……）：站一会儿有一点奖励；所有歇脚处合起来五分钟一次。
- 全图上标出"歇脚处"，"已发现"里多了贝壳；宝箱一共 10 个。
- 小鸟在每个场景的空地上啄食（夜市除外），走近会飞走。

### 渡口
- 各场景的渡口都挪到了**岸边**（原来工作区东头的位置），坐船来时就在店铺旁边上岸，不用走到新地的尽头。

### 不会卡住
- 存档里的人物、伙伴、顾客如果正好在新地标（小溪、湖、亭子、风车、草垛、石头）的位置上，会自动挪到最近的空地。新测试会在每个场景里从渡口出发走一遍，确认每个站点、招工牌、建造位、渡口、宝箱和歇脚处都走得到。

### 关于你的存档
- 这次没有存档迁移：所有东西按名字对应，干活的区域没有动。
- 仍然没有收到你的存档码，请存成 `tests/fixtures/my-ipad.txt`。

---

# 更新说明

## 1.13.0（2026-12-18）：扩地、闲逛时的小发现、天气和昼夜、小地图、自行车和小马

给玩家的话：进度照旧保留（存档升到第 13 版，自动迁移）。新加的都是"慢慢逛"的东西，不赶时间。

### 扩地
- 花海以东的庄园分成三块地，一块一块买：**东坡地**（牛棚、池塘、牧场）→ **羊坡地**（羊圈、农场小店）→ **果园地**（果园、又一片花海、野餐点）。
- 没买的地在一道木栏后面，长着高草、荆棘和石头；买下时栏杆拆掉、镜头转过去看新地方，牛棚、池塘、果树这些才出现。
- 坐船回芦苇渡改在**花海东边的岸边渡口**上岸，离村子很近，不用再穿过整个庄园。

### 闲逛时的小发现（小奖励，不赶时间）
- 草地里偶尔长出**稀有野花**（铃兰、蓝铃花、野百合，四叶草最难找），会一闪一闪；树下和岸边有**蘑菇**；花丛上飞着**蝴蝶**，走过去就"捉住"（然后放飞）。
- 果园的苹果树会**掉苹果**，走过去捡。
- 每块新地都藏着一个**宝箱**：走近时先看到一点闪光，再走近才看得见，打开一次。
- 果园里的**野餐垫**：站上去歇一会儿，有一点奖励，五分钟一次。
- 全图上能看到已经发现了多少（野花、蘑菇、蝴蝶、苹果、宝箱）。

### 天气、昼夜和周围的小生命
- **昼夜**：一天 16 分钟，按真实时间走；清晨偏暖、傍晚偏橙、夜里淡淡的蓝，标签和按钮不受影响；夜里灯柱会亮、有萤火虫。
- **小雨**：偶尔下两分钟，画面稍暗、有雨丝和水面涟漪；**下雨时药草田会被浇水**。
- 庄园里有在地上啄食的小鸟（走近会飞走），天上有飞鸟，草叶随风摆动，偶尔一阵风吹过。
- 设置里可以分别关掉"昼夜变化""天气""小地图"。

### 小地图和全图
- 左上角的**小地图**：店铺（黄点）、码头和发货箱（蓝点）、可以买的地（绿点）、伙伴、动物、你（橙点）和现在看到的范围。
- 点小地图打开**全图**：店铺、田、码头、动物、可以买的地和价格、野餐点都标出来；点一个就会像平常一样用花瓣给你指路。地图面板里也有"本场景全图"。

### 自行车和小马
- 升级 →"代步"：先买**自行车**（步行速度的 1.7 倍），再买**小马**（2.1 倍）。买了以后"伙伴"上面多一个"骑车 / 骑马 / 下来"按钮。
- 骑的时候起步和停下更柔和，不晃；骑着不能收割（花田里要下来），取货放货照常。

### 修正
- 存档里的人物如果正好站在某个东西里面（例如布局改动后），会自动挪到最近的空地；站在没买的地里会回到渡口。

### 关于你的存档
- 第 12 版里已经买了牧场 / 羊圈 / 农场小店的存档，会自动得到对应的那几块地，什么都不会消失。
- 仍然没有收到你的存档码，请存成 `tests/fixtures/my-ipad.txt`。

---

# 更新说明

## 1.12.0（2026-12-18）：芦苇渡长出了一座庄园

给玩家的话：进度照旧保留（存档升到第 12 版，自动迁移，只多了"每只动物上次被摸的时间"）。芦苇渡往东扩大了一倍多，原来的店、田、伙伴、机器都在原地，库存和等级一样不少。

### 庄园
- 芦苇渡从 46 格宽扩到 78 格：原来的村子在西边不动，往东是一片开阔的庄园。
- **花海**：一大片连成一体的花田（六块），花是散开种的，不再是方方正正的小格子。走进去就能收割，割完会慢慢长回来；花海的花和花田一样送到包花台。
- 弯弯曲曲的土路从村口一路通到东边码头，中间分出一条小路上牛棚。路边有**池塘**（芦苇、石头、睡莲）、果树、野花。
- **牛棚和牧场**：买下牧场后，四头奶牛在围栏里慢慢走。奶桶出牛奶，奶酪坊做**奶酪**，冰淇淋机用牛奶 + 蜂巢蜜做**冰淇淋**；可以雇挤奶工，也可以建一条奶桶 → 奶酪坊的传送带。
- **羊圈**：五只绵羊。剪毛台出羊毛，纺车纺成**毛线**；可以雇牧羊人和传送带。
- **农场小店**：卖牛奶、奶酪、冰淇淋、毛线，有自己的收银台和收银员。
- **果园**：两排苹果树，树下落着苹果（下一阶段可以捡）。
- 鸭舍的五只鸭子现在也在院子里走来走去。

### 动物
- 动物会在自己的围栏里随意走、停下来歇一会儿；你走近时它们会抬头、跳一下、叫一声（嘎 / 哞 / 咩），然后过一阵才会再理你。
- **点一下身边的动物就能摸摸它**：+15 铜钱，每只每 45 秒一次；离得远会提示"走近一点"。动物不挡路、不影响点按柜台。

### 新商品去哪儿（每样 1–2 处，按 1.11.0 的规则）
| 商品 | 产地 | 用于 | 出售 |
|---|---|---|---|
| 牛奶 | 芦苇渡·奶桶 | 奶酪、冰淇淋、茶山·奶茶台 | 芦苇渡·农场小店 |
| 奶酪 | 芦苇渡·奶酪坊 | — | 农场小店；风车面包村·面包铺 |
| 冰淇淋 | 芦苇渡·冰淇淋机（牛奶 + 蜂巢蜜） | — | 农场小店；花灯夜市·夜市摊 |
| 奶茶 | 茶山梯田·奶茶台（炒茶 + 牛奶） | — | 茶山梯田·茶摊 |
| 羊毛 | 芦苇渡·剪毛台 | 纺车 | — |
| 毛线 | 芦苇渡·纺车 | 河畔镇·织围巾台 | 农场小店 |
| 围巾 | 河畔镇·织围巾台 | — | 河畔镇·市集街摊位 |

- 新地块：牧场、羊圈、农场小店（芦苇渡），织围巾台（河畔镇），奶茶台（茶山梯田）。买之前什么都不会变。

### 关于你的存档
- 所有站点、伙伴、机器按名字对应，位置没变的照旧；新加的站点从空的开始。
- 从别的场景坐船回芦苇渡，现在在**东边的新码头**上岸，要穿过庄园走回村子（第 4 阶段会加自行车 / 小马和小地图）。
- 仍然没有收到你的存档码，请存成 `tests/fixtures/my-ipad.txt`，测试会自动加上它。

---

# 更新说明

## 1.11.0（2026-12-18）：按需求送货的自动化、店铺各有专长

给玩家的话：进度照旧保留（存档升到第 11 版，自动迁移）。这次店铺卖的东西变少、变专了，所以**存档里放在"现在不再卖它"的柜台上的库存会退回产地或按基础价折现**，第一次打开时会列出来。

### 店铺各有专长（替代 1.9.0 的"到处都能卖"）
- 每家店只卖 3–5 种对口商品，每种成品只在 1–2 处出售：产地 + 至多一个顺理成章的外地买家。跨场景运的主要是原料（草莓酱、面包运到果酱吐司台；蜂蜜运到蜜茶台；草莓酱运到果酱面包台）。
- 保留的组合配方：面包 + 草莓酱 → 果酱吐司（客栈）/ 果酱面包（风车村）；炒茶 + 蜂蜜 → 蜜茶。去掉了花灯在海鲜摊和茶摊、草莓酱在八处零售之类的牵强搭配。
- 发货箱里每样货的目的地按钮简化为：自动 → 各个目的地 → 不发；份数百分比的分配按钮去掉了。
- 完整的商品 → 店铺表见 GDD 第 7 节。

### 自动化按"需求"送货
- 每个柜台、工作台、发货箱、客房、洗手间都会**提出需求**：缺什么、缺多少。伙伴、传送带、分拣带、吊臂、小推车和小船都是来**填这些需求**的，所以对的货自然去对的地方。等得最久的需求先满足；伙伴先走自己的线路，空下来才帮本场景里没人管的线路补位（例如果酱吐司台做好的吐司，现在任何闲着的伙伴都会送到咖啡柜台）。
- **默认目标库存**：工作台每样原料只存 6 批的量，柜台存半架（20 件），其余存满。以前什么都要装到 40，小船会一趟趟给药铺运蜂蜜，而果酱吐司台等 4 个面包等不到；现在每个需求都是有限的，轮得到。
- **小船按份装货**：装货时给后面的码头按它们等运的货量留舱位，一个场景内每样货也各占一份。原来第一个码头的第一样货就能把船装满。
- **可以自己定**（什么都不设也照常运转）：
  - 点任何柜台 / 工作台 / 出餐台：每样货可以 收 / 不收，目标库存 默认 / 10 / 20 / 全部。
  - 点任何传送带、分拣带、缆车、毛巾索道：看它运什么、从哪到哪、带上有几件、目的地现在要什么；可以让它不运某样货。
  - 点任何伙伴（或"伙伴"面板里的"分工"）：只搬哪些货、走哪些线路。
  - 发货箱：每样货的目的地（自动 / 某地 / 不发）和每班数量。
- 新机器 **分拣传送带**：湖畔客栈一条从到货区出发，把面包和草莓酱分到果酱吐司台、把鸭蛋分到咖啡柜台；河畔镇一条把采藕台的莲藕分给煎台和炸锅，谁缺给谁。
- 填不上的需求会有 ⚠ 标记并说明原因：缺少原料：鸭蛋 / 没人搬运 / 等小船运来（到货区有码头工或吊臂就不算"没人搬运"）。
- 点按：伙伴站在柜台或发货箱前面时，点到哪个离得近就打开哪个；传送带的尽头连着柜台或发货箱时，点柜台开柜台，点带身才开传送带。

### 自动化链路审计
审计方法和结果（哪里堵、哪里送错、改完后的对比）见本次 PR 说明；主要发现：出口原料到了外地总是缺（客栈的果酱吐司台 100% 时间没面包）、一个补货员管几样货时存量少的那样老断货、进口原料做出来的成品没人搬到柜台。

### 关于你的存档
- 迁移规则：柜台不再卖的货 → 退回产地的成品堆（放不下的按基础价折现）；发货箱里没有去处的货、船上运往不再需要它的场景的货同样处理；打开游戏时弹出清单。
- 所有版本的迁移现在共用同一步"按商品对位"：没有记录货位顺序的旧存档（第 8 版之前）一律按第 8 版快照读取，再按商品名搬到今天的货位，被取消的货才退回或折现。此前第 6→7 版那一步按今天的货单读旧数组，很老的存档可能把一样货认成另一样；修好后 1.3 时代的测试存档里的汉堡正确退回汉堡台。
- 这次消息里仍然没有收到你的存档码，请存成 `tests/fixtures/my-ipad.txt`。

---

# 更新说明

## 1.10.0（2026-12-18）：收割工具不挡路了

给玩家的话：进度照旧保留（存档升到第 10 版，自动迁移，只多了一个设置项）。

### 收割工具
- 推式割草机和小型收割车缩小到不到角色一半高（原来和角色差不多大），割草机**低低地推在身前**，收割车**拖在身后**；两样都画在角色身后，永远不会挡住角色、背篓里的东西或田里的植物。要是它们会盖住某个柜台、堆放的货或牌子，就自动半透明。
- **只在田里收割时才出现**：走在路上时，镰刀和大镰刀缩小挂在背篓下面，割草机和收割车收起来不画。
- 工具纯粹是画出来的，不影响走路、碰撞和点按。范围圈也淡了一些。
- 设置新增 **显示收割工具**：总是显示 / 只在收割时（默认）/ 隐藏。

---

# 更新说明

## 1.9.0（2026-12-18）：货可以发到更多地方

给玩家的话：进度照旧保留（存档升到第 9 版，自动迁移）。这次只加买家、改面板，不改价格。

### 更多买家
- **炒茶**：除了茶山的茶馆、茶摊和蜜茶台，现在湖畔客栈的咖啡柜台和花灯夜市的夜市摊也卖（客栈 ×1.6、夜市 ×1.9 的外地价）。
- **花灯**：除了夜市摊、海鲜摊、茶摊，芦苇渡的货架和河畔镇的市集街摊位也卖。
- **草本茶**：渔港码头的海鲜摊也卖。
- 草莓酱照旧可以去八个地方（咖啡柜台做果酱吐司、风车村做果酱面包、七处柜台零售）；蜂蜜七处、烤鱼四处、面包五处、果酱面包四处……全表见 GDD 第 7b 节。

### 发货箱面板
- **自动分配**照旧：按需求、出价、起伏综合打分，每班按比例分给各个目的地；没有开放柜台要的货不发（1.6.0）。
- **手动**：每个目的地的按钮现在写明"份数 · 百分比"（例如 2份 · 50%），目的地名字旁有 ↑/↓ 表示当前需求起伏，行里仍有外地售价和"当前需求"件数。

### 存档更稳
- 以前存档里货架、发货箱、到货区的库存是"按位置"存的，加商品就可能错位（1.6.0 已修过一次格子数）。现在每份存档自带每个柜台的商品顺序（`cols`），读档时按商品名对号入座，以后无论怎么加、怎么调顺序都不会把面包的库存算到别的货上。本次升级到第 9 版时，用 1.8.0 的顺序快照把旧库存一一对上。

---

# 更新说明

## 1.8.0（2026-12-18）：货往哪里去，一看就知道

给玩家的话：进度照旧保留，存档格式不变（第 8 版）。这次不改价格和数量，只把"货去哪儿"讲清楚。

### 全部产品盘点
- 38 种产品逐一核对了产地、用途、销售点和运输方式，每一种都有去处（见 GDD 第 7b 节的表，本次 PR 里也附了同一张表）。盘点工具修正了两处：干净毛巾的产地现在写明是洗衣房；运输一栏分别写出传送带、缆车、毛巾索道、伙伴、小船，以及到岸后"到货区→柜台（小推车/搬运工/吊臂）"。

### 牌子
- 走近任何**生产台、田地、发货箱、到货区**（4.5 格内），上方都会出现"发往：……"或"送往：……"的牌子，写明去哪里、用什么运：传送带 / 缆车 / 伙伴搬运 / 你来搬 / 小船，到货区则是 码头小推车 / 伙伴搬运（搬运工）/ 吊臂。

### 详情卡
- 任何产品都能点开详情：发货箱、到货区、货架、工作台的产出**和原料**、采集点、出餐台、以及背篓里的每一样，旁边都有"详情"。卡片里有：是什么、基础价、产地、用途、哪些场景的哪些柜台在卖（各自单价）、**运输方式**（传送带 / 缆车 / 伙伴搬运 / 小船运到哪些场景 / 到货区→柜台 / 你来搬）、以及现在各处还要多少（带 ↑ 需求指示）。

### 物流总览
- 航线图上每条正在运货的航线多了一个沿线移动的小圆点，方向一眼看清；图下方有图例（实线：最近 5 分钟实际运量；虚线：下一班的计划）。
- 除了"缺货"，新增"**盈余与积压**"：发货箱里没地方要的货、到货区里柜台已满等着的货、快满的成品堆，都列出来并说明原因。
- 小船上的货物图标、到岸的"到货 ×N"横幅照旧。

---

# 更新说明

## 1.7.0（2026-12-18）：收割工具重做、一眼分清伙伴和客人

给玩家的话：进度照旧保留（存档升到第 8 版，自动迁移）。你买过的收割工具会按新的五档对应过去，不会退档。

### 收割工具：五档，每一档都像一份奖励
- 新的五档：**木镰刀 → 铁镰刀 → 长柄大镰刀 → 推式割草机 → 小型收割车**，材质从木头到铁、铜、红漆，最后是带柔光和星光的金色收割车。统一的画风：柔和描边、清晰轮廓，在 iPad 上缩小了也认得出。
- 旧存档对应：原来的镰刀 = 木镰刀；原来的大镰刀、推式割草机、收割机各升一档（长柄大镰刀、推式割草机、小型收割车），范围和速度和以前一样，等于白得一把铁镰刀。
- 范围 1.15 / 1.4 / 1.7 / 2.2 / 3 格，每秒 14 / 17 / 21 / 30 / 45 株；升级价 380 / 800 / 1500 / 3500。
- 镰刀和大镰刀拿在手里挥动；割草机和收割车推在身前，轮子跟着走路转。割草时脚下有一圈和工具同色的范围圈；割草机起会冒火星，收割车走过还留下一串花瓣。
- 升级面板里"收割工具"一行并排显示现在的工具和下一把；买到新工具时面板关上，新工具带着闪光升起、名字飘出来，提示栏会带你去最近的田里试一试。
- 工具图都在 `src/art.ts` 的 `tool()` 里，以后可以直接换成真正的美术。

### 伙伴和客人
- 伙伴整件马甲都是工种颜色（农活绿、厨房白、客栈蓝、物流橙、店面黄、手艺紫），白领子、口袋、名牌；帽子也更大更分明：宽檐草帽、高厨师帽、系结头巾、带锚徽的长檐鸭舌帽、黄色店帽、斜戴贝雷帽。头顶的工种徽章加了同色圆环。
- 客人只穿暖色便装（玫瑰粉、桃色、沙色、鼠尾草绿……），绝不用制服色；配饰各不相同：遮阳帽檐、花发夹、蝴蝶结发带、圆眼镜、围巾、小背包，再也不会和草帽农工或蓝头巾管家撞衫。
- 客人进场时三分之二会先在路上溜达一段再去逛货架；伙伴照旧直来直去。
- "伙伴"面板里点整行（不只是"找到"按钮）就能把镜头移到那位伙伴身上并高亮。设置里的"显示伙伴名字"照旧。

---

# 更新说明

## 1.6.0（2026-12-17）：送货链条修好了、走路更稳、货只发到需要的地方

给玩家的话：进度照旧保留（存档升到第 7 版，自动迁移，零钱、解锁、伙伴、机器、升级一样不少）。这次会**整理一次存档**：以前被发到没人需要之处的货会退回产地或按基础价折现，第一次打开时会把清单列给你看。

### 送货链条：三个 bug 的根源都找到了
- **根源一（最主要）**：1.5.0 给货架、发货箱、到货区加了很多新商品，但旧存档里这些柜台的"格子数"没有跟着变多。新格子的库存不是 0 而是"空的"，于是小船算目的地空位时得到"不是数"，发货箱里的货**永远装不上船**（你看到的 a）；运到的货落进不存在的格子就**消失**（b）；搬运工、吊臂找不到要送的柜台，**货在码头没人搬**（c）。现在读档时自动把格子补齐、把坏值归零，以后再加商品也不会再犯。
- **根源二**：小船把"到货区本身的容量"当成需求，还数了两遍，所以会把花束、鸭蛋、蜂蜜运到还没开咖啡馆、蜜茶台的场景，堆在码头没人要。现在只有当目的地有**开放的柜台或工作台**要这件货、而且还有空位时才会发；每个目的地每种货都有库存上限：到货区存量 + 船上在途 ≤ 那里的柜台还吃得下的量。
- **根源三**：发货箱会收下没有去处的货（比如只开了药草坡时放进去的鸭蛋盒），然后一直放着。现在发货箱只收有去处的货，发货员、传送带也一样；多余的留在产地的成品堆上或在本地卖。
- 小船改成"**这一班装、下一班卸**"：靠岸时先卸货再装货，货会在船上看得见地走一程再到岸；码头牌子有倒计时，船上画着货物图标，到岸时码头上方弹"到货 ×N"。
- 到货区新增**免费小帮手**：没雇码头搬运工、没建吊臂时，它每 4 秒把一件到货搬到需要的柜台（码头边有辆小推车），链条永远不会卡死；雇了搬运工就快得多。离线时也照样算。
- 到货区的货等了 12 秒还没搬完，提示栏会温柔地提醒"**码头有货待取**"并用箭头指过去；发货箱里的货暂时没有目的地有空位时，牌子会写"目的地已满，先留着"。
- 新增自动测试 `tests/boat.mjs`：把货放进发货箱 → 船按时来 → 装货 → 开走 → 到岸 → 卸货 → 搬到柜台，全程不用人帮忙；分别在出发场景、目的地场景、旧存档格式、离线、"没地方要"等情况下验证。

### 走路不晕了（再调一次）
- 基础步行速度 3.5 → **2.6 格/秒**（约降 26%），速度升级每级只加 8%（最高 3.6）。你已买的速度等级原样保留。
- 起步、停下更柔和（约 0.75 秒到满速，不再急停）；镜头跟随更慢更稳，仍有死区；镜头晃动只在一次割 20 株以上时轻轻抖 2 像素，设置里可关。伙伴步速相应放慢（2.7 起）。
- 设置里的"移动速度（慢/正常/快）"和"镜头晃动（开/关）"照旧。

### 关于你的存档
- 整理规则：发货箱里没有任何开放场景需要的货 → 退回本场景的成品堆（放不下的按基础价折现）；到货区里本场景没有开放柜台要的货 → 退回产地的成品堆或折现；船上运往不需要它的场景的货同样处理。整理结果会在打开游戏时弹出（"存档已整理"），关掉后不再出现。
- 这次消息里仍然没有收到你的存档码（结尾处是空的）。把导出的存档码存成 `tests/fixtures/my-ipad.txt` 放进仓库，每次 `npm test` 都会检查它能完整加载、迁移后零钱/解锁/伙伴/机器/升级都在，并打印整理清单。

---

# 更新说明

## 1.5.0（2026-12-17）：走得稳、看得清、货有去处、自动部署

给玩家的话：进度照旧保留（存档升到第 6 版，自动迁移）。这次不改价格和数量。

### 走路不晕了
- 基础步行速度从 4.8 降到 3.5 格/秒（约降 27%），速度升级每级只加 12%，最高 5.6。
- 起步和停下都更柔和，没有急刹。镜头改为"死区 + 缓动"跟随：小幅走动画面不动，走远了才慢慢跟过来，不再一步一抖。
- 镜头晃动只在很大的收割（一次 12 株以上）时轻轻抖一下，幅度很小。
- 设置新增 **移动速度（慢/正常/快）** 和 **镜头晃动（开/关）**。
- 爽感靠特效、大数量、快加工来保留；伙伴的速度也相应放慢了一些。

### 一眼分清伙伴和客人
- 伙伴穿统一制服：围裙/马甲颜色按工种——农活绿色（草帽）、厨房白色（厨师帽）、客栈蓝色（头巾）、物流橙色（鸭舌帽）、店面黄色、手艺紫色。
- 每位伙伴头顶有工种小图标（镰刀、平底锅、扫帚、箱子、钱币、灯笼）。
- 客人穿浅色便装（绝不用制服色），逛货架时头顶气泡会显示想买的东西，买完提着购物袋离开。
- "伙伴"面板每个人多了"**找到**"按钮：镜头会移过去并高亮；在别的场景会先坐船过去再定位。
- 设置新增 **显示伙伴名字**（名字常驻头顶）。

### 货往哪里去，一看就知道
- 做了一遍全部 38 种产品的盘点（产地、用途、销售、运输），每种产品现在都有去处，见 GDD 的产品表。
- 走近任何生产台或发货箱，上方会出现"**发往：……**"的牌子，写明去哪里、用什么运（传送带 / 伙伴搬运 / 你来搬 / 小船）。
- 货架、到货区、发货箱、工作台里的每样货都有"**详情**"：是什么、基础价、产地、用途、哪些场景的哪些柜台在卖（各自单价）、现在还要多少。
- 地图和发货箱里新增 **物流总览**：所有场景的示意图，航线会动（实线是最近 5 分钟真的在运，虚线是下一班的计划），标出每分钟运多少、哪里缺货、小船下一站去哪。
- 小船装货开走时船上能看到货物；到岸时该场景会弹"**到货：面包×8**"。

### 货可以发到很多地方了
- 每种产品都有多个买家：例如草莓酱可以去咖啡柜台、药铺、市集街、夜市摊、海鲜摊、面包铺、茶摊，还能在客栈做成**果酱吐司**（新产品，面包 + 果酱）、在风车村做成果酱面包。鸭蛋、烤鱼、花灯、糖画、鱼干等也都多了去处。
- 不同场景出价不同（外地货溢价：药草坡 ×1.3、湖畔客栈 ×1.6、河畔镇 ×1.4、花灯夜市 ×1.9、渔港 ×1.5、风车村 ×1.4、茶山 ×1.5），需求还会缓缓起伏（约四分钟一个周期），面板里用"↑"标出现在最想要的地方。
- 发货箱每样货可以选 **自动分配**（按需求、出价、起伏综合打分，每班按分数比例分给各个目的地，出价高的拿得多，但有空位的柜台都分得到，不让任何柜台断货）或 **手动**（给每个目的地设 1～3 份的比例，或只发一处），仍可限制每班数量或不发。
- 船上的每件货都带着目的地，到了才卸；没到就留在船上等下一班。
- 你站在工作台前时，通往发货箱的传送带会先让你拿，不会把刚做好的货抢走。

### 自动部署
- 源码包里新增 `netlify.toml` 和 `.nvmrc`，并已初始化为 git 仓库。README 里有中文步骤：把源码放到 GitHub、把**现有**的 Netlify 站点连到仓库（网址不变，存档不变）、怎么确认部署成功。
- 这次我没有你的 GitHub 访问权限，所以没有替你推送。

---

# 更新说明

## 1.4.0（2026-12-17）：爽感大更新——更快、更多、更爽

给玩家的话：进度照旧保留。这次数量和价格都变大了，你的存档会**自动换算**（见下文"存档换算"），不会变穷也不会凭空暴富。

### 跑得更快
- 基础步行速度 3.2 → 4.8 格/秒（快了 50%），摇杆一推就起步、一松就停，不再拖泥带水。
- 步行升级最高到 9.6 格/秒（基础的 2 倍）。跑起来脚下会扬起小尘土。
- 伙伴的步行速度也相应提高（3.6 起步），搬运量 10 起步（原来 4），干活也更快。

### 收割像割草一样爽
- 花田、莓果丛、药草田、麦田、茶园都变成了**可以走进去的田**，每块田有 40 株。走过去时，工具会把身边一圈的植物一把割掉：植物弹一下、断掉，花瓣和碎叶飞出，收成一株接一株划着弧线飞上背篓，连续收割时"啪"声会越来越高。
- 一次割多了，镜头会轻轻一抖，角色会挤压弹起。田里很快重新长出来（"噗"地弹回来），可以来回扫。
- 新升级 **收割工具**：镰刀 → 大镰刀 → 推式割草机 → 收割机，范围从 1.15 格到 3 格，工具会画在手里。
- 掉在地上的钱和货会被吸到身边（吸附半径加大），连续捡拾 10/25/50/100 次有小奖励和"连击"提示。
- 其他动作也加了同样的效果：从堆里拿东西一件件飞进背篓，卸货一件件飞出去，鱼从渔船哗啦啦倒进筐里，钱币成串飞向柜台，数字会滚动上涨。

### 数量都变大了
- 背篓 10 起步，升级最高 **120** 件，背上的堆又高又晃。货架、发货箱、到货区、每个工作台都能放 40 件。
- 鸭窝一次下 4 个蛋，蜂箱一次 3 块蜜脾，渔船一潮 **35 条鱼**（筐装 60），荷塘、磨坊、备品架都是成批出。
- 客人经常成批买（2～12 件，大单 16 件），卖得多钱币就堆成一堆。
- 金额用中文大数显示：1.2万、3.5亿。

### 少等待，多奖励
- 所有加工时间缩短一半以上（包花 3 秒 → 1.2 秒，烤鱼 5 → 2，炒茶 5 → 2……），收银 1.25 秒 → 0.6 秒，客房 16 秒 → 10 秒，餐桌 14 → 8。
- 小船班次 30/22/15 秒，每次运 30/50/80 件；传送带速度翻倍，一条带上最多 20 件。
- 设置里新增 **特效强度（低/中/高）**，手机发热或太花时可以调低；粒子、钱币、物品都用对象池，40 位客人 + 满屏特效仍是 60 帧。

### 存档换算（请读一下）
- 新经济的收入大约是旧版的 2.5 倍（收割成片、客人批量买、加工更快），所以**所有价格 ×2.5**（招工、建造、地块、渡口、升级）。
- 打开新版本时，旧存档的 **零钱 ×2.5**，正在支付中的招工牌/建造位的已付金额也 ×2.5，离线收益速率同样换算。解锁、伙伴、机器、升级等级原样保留；背篓等级不变但容量变大（例如 2 级原来 9 件，现在 24 件）。收割工具从 0 级开始。
- 田里的存量会按新的 40 株上限换算；货架、发货箱里的库存原样保留。
- 换算只做一次，启动时会有一条"存档已按新经济换算：零钱 ×2.5"的提示。

### 其他
- 升级面板多了"收割工具"一行；设置多了"特效强度"。
- 给你看效果：源码包里的 `tests/feel.mjs` 会录一段 webm 并截图（收割、渔获、收钱），本次已附上 `feel.webm` 和 feel-*.png。

---

# 更新说明

## 1.3.0（2026-12-17）：发货员、码头搬运工、吊臂和发货箱设置

给玩家的话：进度照旧保留。存档格式升到第 4 版（设置里能看到），旧存档和旧存档码都会自动升级。

### 送货链条可以完全自动化了
- 每个码头多了一个 **到货区**：小船到岸后先把货卸在这里，再由你、码头搬运工或吊臂送到柜台。走过到货区就会自动把柜台需要的货捡到背篓里。
- **发货员（招工牌在发货箱左边）**：从成品堆把货背到发货箱，小船一到就装船。
- **码头搬运工（招工牌在到货区右边）**：把到货区的货背到需要它的柜台或餐台。
- 两种伙伴都在"伙伴"面板里，和别的伙伴一样可以升级步行速度、搬运量、干活速度。
- 机器（建造位在岸边两端）：**传送带** 把主要成品直接送进发货箱；**码头吊臂** 自动把到货送到柜台。
- 发货员、搬运工、传送带和吊臂在你去别的场景时照常工作；游戏关闭时，每一班船之间也会补算一次装箱和卸货。

### 发货箱可以自己设置
- 点一下发货箱：能看到箱内库存、每样货送往哪里、**下一班将装运什么**、**船上现在有什么**，以及下一班倒计时。
- 每样货可以在 自动 / 不发 / 每班最多 2 件 / 4 件 / 8 件 之间切换。"自动"会只发别的场景缺的货。设置会跟存档一起保存。
- 到货区点一下能看到堆放的货和各自要送去的柜台。

### 其他
- 提示栏新增"码头到货了，把某物送到某柜台"。
- 升级面板里新增这两种伙伴，经济表和文案表同步更新。
- 本次没有改动三个新场景，它们的码头同样支持发货员、搬运工、传送带和吊臂。

### 关于你的存档
- 这次消息里存档码的位置还是占位文字"[paste your save code here]"，所以我没有收到真正的存档码。把存档码存成 `tests/fixtures/我的存档.txt` 放进源码包（或者发给我），每次构建都会自动检查它能完整加载。

---

# 更新说明

## 1.2.0（2026-12-17）：存档更安全、送货小船修好了、菜单不再跳、三个新场景

给玩家的话：这次更新不会丢你的进度。打开新版本时，旧存档会自动升级到新格式（设置里能看到版本号），升级前的那份会留作备份。

### 存档再也不怕丢
- 每隔 5 秒自动存一次，切到别的应用、锁屏、关闭页面时也会立刻存。
- 游戏会悄悄保留最近 5 份自动备份（每 2 分钟一份，每次购买后也存一份）。如果主存档坏了，启动时会自动从最近一份完好的备份恢复，并弹出提示告诉你。
- 设置 → 存档与备份：
  - **导出存档码**：复制一串存档码，并可以 **下载备份文件**（.json），存进 iPad 的"文件"里。
  - **导入存档码**：可以粘贴存档码，也可以 **从文件导入**，确认后才会覆盖。
  - 会显示"上次备份：几天前"，超过 3 天没备份时开局会温柔地提醒一句。
- 设置底部显示当前 **版本号和构建时间**，方便确认更新是否上线。
- 更新时不会自动刷新：发现服务器有新版本，会先保存，再在屏幕上方显示"**新版本可用，点此更新**"，由你决定什么时候刷新。
- 旧版本的存档码（PFM1、PFM2）都能导入。

### 送货小船（跨场景补货）修好了
- 以前要先买"送货小船"机器，并且货只送往货架，很难看出有没有送到。现在：每个场景的码头都有一个 **发货箱**，开通第二个场景后就能用，不用买机器。
- 小船按固定班次（每 36 秒一班，可升级到 28 秒、20 秒，每次运 8/12/16 件）在所有码头之间巡回：先把别的场景需要的货卸到柜台，再把发货箱里的货装走。码头牌子上有 **"下一班 N 秒"** 倒计时，小船靠岸和离开都看得见。
- 把东西放进发货箱的办法：自己走过去卸下背篓，或者让补货员帮忙（他们现在会优先装箱）。
- 缺货的柜台会直接写明 **"缺货：需要某地的某物"**，并且提示栏会指到对应场景的码头。
- 你不在那个场景、甚至关掉游戏时，小船照样按班次送货（最多补算 30 班）。
- 调试面板新增 **"模拟离开 1 小时"**，用来检验离线送货和离线收益。
- 药草坡的药铺现在也卖芦苇渡的蜂蜜，所以第一次需要送货的时机提前了，并配有引导。

### 升级菜单不再跳回顶部
- 购买后列表不再整个重建，只更新那一行，滚动位置保持不变；伙伴面板、设置、调试面板同样如此。
- 新增筛选：**全部 / 自己 / 伙伴 / 机器**，以及按场景筛选；可以打开"**可买的排前面**"。
- 买得起的项目会高亮；**长按价格可以连续升级**（滑动时不会误买）。

### 三个新场景（坐船依次解锁）
| 场景 | 新玩法 | 产出 | 需要别处的货 |
|------|--------|------|---------------|
| 渔港码头 | 渔获随 **潮汐** 分批到来（每 45 秒一潮，渔船开进来），要赶在潮水间把鱼烤好 | 烤鱼、鱼干 | 河畔镇的脆藕片、芦苇渡的蜂蜜 |
| 风车面包村 | **风力** 慢慢变化（0.6×～1.8×），风大时风车磨面飞快 | 面包、果酱面包 | 芦苇渡的果酱、药草坡的草本茶 |
| 茶山梯田 | **缆车** 把高坡的茶青吊运下来；茶馆按桌给客人上茶 | 炒茶、蜜茶、茶馆茶座 | 芦苇渡的蜂蜜、风车村的面包 |

每个场景都有自己的配色、环境细节和一段新音乐，招工牌、机器、发货箱一应俱全。解锁顺序：花灯夜市 → 渔港码头（20000）→ 风车面包村（28000）→ 茶山梯田（38000）。

### 其他
- 只在你所在的场景弹出"客房该打扫"这类提示，不再被别的场景打扰。
- 出发前背篓里的东西会放回原处，不会把别处用不上的货带来带去。

### 已知问题
- 存档安全测试目前用的是机器人玩出来的存档；把你的存档码放进 `tests/fixtures/` 里，它就会成为每次构建都要通过的固定测试（见 README）。
- 伙伴和客人之间不碰撞。
- 真机上的音频、Safari 工具栏和长时间帧率，仍请在 iPad 上确认。

---

# Changelog: the "big iteration" build

Build date: 2026-12-17. Save format v2 (`PFM2.` codes). v1 saves and `PFM1.` codes migrate automatically.

## Step 1: why the old build felt boring (ranked by impact)

Compared against My Perfect Hotel, Burger Please!, My Mini Mart and Herb Garden / Charmcraft Idle:

1. **No stack, so no "flow".** Items were taken four at a time and deposited by standing still. The genre's core feel is a tall wobbling stack on your back that fills and empties item by item with pops and sounds while you keep walking. Without it every trip felt like a menu action, not a motion.
2. **Almost no customers.** One or two shoppers trickled in, so the market never looked alive and there was never pressure. Reference games keep 15–40 visible people queuing, browsing and leaving with bags.
3. **One small screen.** The whole game fit on one screen, so there was nothing to walk toward, nothing hidden, no sense of a world opening up. Hotel/mart games are several screens wide with fenced-off areas you can see before you can afford them.
4. **Nothing to buy every minute.** Unlocks came as a handful of plots. The reference games put a purchasable pad in front of you every 30–60 seconds early on (hire, build, decorate, expand) so the cash counter always has a purpose.
5. **Staff were a menu, not characters.** Hiring happened in a panel. In the genre you walk onto a pad near the job, cash drains visibly, a named helper appears with a celebration and then you watch them work and upgrade them.
6. **No automation fantasy.** There were no conveyors or machines, so progress never changed the shape of the work; it only made numbers bigger.
7. **Thin feedback.** Few particles, no coin fountains, no number pops, no customer emotes, no building bounce and no music, so even correct actions felt flat.
8. **No competing demands.** Only one chain existed, so you never had to choose between the register queue, an empty shelf and a crop waiting to be picked.

Everything below addresses those points in that order of priority.

## Step 2: stacking

- Visible stack on the player's back: starts at 5, upgradable to 28 (`背篓容量` upgrade, 8 levels).
- Walking past any source auto-collects one item at a time with a pop and a sound until the stack is full. The player only grabs what some station in the scene can still use, so a stack can never clog with unusable items.
- Standing at a station or shelf auto-unloads the whole stack item by item. Benches, shelves, crates, tables and rooms show visible piles.
- Helpers carry visible stacks (4, then 7, 10, 13 with carry upgrades). Belts and the towel rail move single items in a line.
- Before a ferry ride the leftover stack is put back on its home pile so nothing travels to a scene that cannot use it.

## Step 3: bigger world

- Five scenes, each 40–56 tiles wide (3–4 screens on iPad). The camera follows the player; a petal trail and an edge arrow point at the current goal.
- 芦苇渡 (village: flowers, eggs, berries, honey, market), 药草坡 (herb garden + apothecary), 湖畔客栈 (inn with rooms, laundry, bathroom, café, hot spring), 河畔镇 (lotus-burger kitchen, tables, bigger market street), 花灯夜市 (lantern workshop and sugar-painting stall).
- Each scene ends in a broken dock with the next scene visible through fences. Reach the scene goal (sales, check-ins or meals served), then pay to repair the ferry.
- Ferry-ride transition: a short voyage over water with the player on deck, music crossfading to the new track.
- Delivery crates (送货小船) ship finished goods between scenes every 18 s; foreign goods sell for 1.5×.
- Staff and machines keep working in every unlocked scene while you are elsewhere (lightweight straight-line simulation off screen). Away earnings use the rolling automatic income rate.
- World map screen (top-right button) with status, goal progress and 出发 buttons.
- Per-scene palette, terrain, ambient details (petals, birds, ripples, fireflies, lanterns, bunting) and music track.

## Step 4: herb garden, apothecary and inn

- Herbs: mint (4 s), chrysanthemum (6 s), osmanthus (8 s), each needing water from the well (or a sprinkler). Recipes: dried herbs (2 mint), herbal tea (dried + mum), osmanthus balm (2 osm + dried). Sells for 20 / 44 / 80 versus 12 for a bouquet. Buy plots to unlock the higher herbs and recipes.
- Inn: guests queue at the front desk; the player (or receptionist / kiosk) checks them in and collects 60. Guests stay 16 s, leave the room dirty and usually tip. Rooms must be cleaned and get a fresh towel before the next guest. The shared bathroom consumes one roll of paper per check-in; when it is empty guests get unhappy and the line backs up. Towels come from the laundry (stackable), paper from the supply shelf.
- Expansion: rooms 3–6, then the café (sells bouquets, tea and jam shipped in) and the hot spring (towel service, 28 per soak).

## Step 5: staff

- 22 jobs, each with a hire pad next to its workplace: walk on and cash drains, or tap the price. Names, looks and titles are in the CSV.
- Carry jobs follow routes, attend jobs serve counters, tend jobs clean rooms/tables. Each helper has walk, carry and work-speed upgrades (3 levels) from the 伙伴 panel, which lists everyone with scene, level and next cost.
- First hire is a celebration (banner, confetti, sound). Early helpers walk at 2.35 tiles/s versus the player's 3.2.
- Measured first hire: about 1.1 minutes for an optimal bot, 2–3 minutes for a person.

## Step 6: customers

- Spawn interval `base / (1 + 0.09 × reputation)` where reputation = open plots + hires + machines; cap `min(40, 10 + 2 × reputation)` per scene. Crowds reach 30–40 per scene mid-game, 100+ across all scenes.
- Customers walk in from the map edge, browse the shelf (question bubble), queue neatly at the counter, pay, and leave carrying their purchase; inn guests walk to a room, diners sit at tables.
- 20 looks × shirts, random walk speeds, single and multi-item buyers (up to 3), big-order customers (4 items) and generous tippers (+15 at the till, +20 tips).
- Rush hour every 5–6.5 minutes for 45 s: double spawn rate and 1.25× sales, with a banner and a HUD badge.
- Busy indicators: a crowd badge with the queue length appears on any counter with 3+ waiting; impatient customers show dots, then an exclamation, then leave.
- Object pooling for sprites, culling by camera range; 60 fps in headless Chromium with 40 customers.

## Step 7: machines

- Conveyor belts with visibly moving items (bed→bench, nest→packing, bush→jam pot, mint→rack, pond→griddle, mill→oven, paper→lantern bench), sprinkler, self-checkout, delivery boat, automatic washer, check-in kiosk, towel rail, double griddle.
- Fixed build spots with a gear sign. Each requires a number of hires first (7+ for the first belt), so the first conveyor arrives after the second scene opens (bot 14.9 min, person ~20–25 min).
- Two upgrade levels (speed/capacity) in the 升级 panel.
- "已自动化" badge and celebration when a scene's main chain is fully covered by staff or machines.

## Step 8: game feel and economy

- Coins fly to the counter and are picked up by walking over them, number pops, building bounce on purchase, confetti on unlocks, petal trail to the next goal, arrows at the screen edge, emotes above customers.
- Sounds for pickup, unload, sale, tip, unlock, hire, build, ferry, rush, sad customer.
- Early cadence: a new pad is affordable roughly every 30–60 s for the first ten minutes (duck yard at 0.5 min, cashier 1.1, picker 1.8, egg collector 2.4, stocker 2.8, berry garden 3.2 …).
- Rebalanced prices, pad costs, machine costs and gate fees; see GDD.md for the tables and the 100-minute pacing run.

## Step 9: music and sound

- Procedural cozy loops composed in code (Web Audio): one per scene, 8-bar phrases with pad, bass, melody, arpeggio, hats and a soft kick, seeded per track. 1.5 s crossfade on travel.
- Separate music and SFX sliders in settings, saved with the game. Audio starts only after the first tap.
- Custom audio: drop MP3s into `/audio/` and list them in `audio/audio.json` (see `audio/README.txt`): `music-village/hill/inn/town/night.mp3` and `sfx-*.mp3`.

## Technical

- Pointer-event floating joystick, no scroll/zoom/selection/long-press, visualViewport handling for the Safari toolbar, Add to Home Screen manifest and icons regenerated.
- All new text in `src/zh-Hans.csv` (377 keys), no hard-coded strings. Art stays behind the single `src/art.ts` layer.
- Debug panel (tap the coin counter 5× in 2.4 s) keeps the old options and adds 解锁全部区域, 召来20位客人, 送所有机器.
- Save v2 with generic validation; v1 IndexedDB saves and `PFM1.` codes migrate (plots map to the new village, extra zones and the removed cleaner are refunded).
- Tests: `tests/sim.mjs` (pure simulation), `tests/pace.mjs` (pacing bot), `tests/play.mjs` (full browser checklist), `tests/layout.mjs`, `tests/perf.mjs`, `tests/migrate.mjs`. All pass on this build with no console errors.

## Bugs found by the pacing bot and fixed before delivery

- Decorations could be bought repeatedly (now one-shot).
- The inn→town gate read the wrong scene's goal statistic, so the town could never unlock.
- A server helper carrying a burger to a full pass counter waited forever instead of serving; the counter then never drained.
- A stack of water buckets could never be emptied once a sprinkler was built; pouring is now always allowed.
- The player could fill the stack with items nothing could take (e.g. 18 rolls of toilet paper) and carry them to other scenes.
- Helpers fed raw dried herbs to the shelf and starved the tea pot; route scoring now prefers higher-tier recipes.

## Known issues

- Economy is tuned with an optimal bot; a person will be 30–50% slower. Late game (night market fully automated) earns ~4,000/min and nothing is left to buy, so a prestige/decoration sink is the natural next step.
- One housekeeper per inn is a bottleneck with six rooms; upgrade her work speed or build the towel rail.
- Helpers and customers do not collide with each other or with the player.
- Headless tests cannot verify real iPad audio, toolbar behaviour or sustained battery/frame rate; please check on the device.
