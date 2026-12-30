// 根下城：資料表（貨物、建築、法令、繁榮階段）。數值都在這裡調。
(function(R){
const D={};
D.DAY=150;                       // 一天幾秒(1 倍速)
D.W=104;D.H=62;
D.T={AIR:0,DIRT:1,STONE:2,IRON:3,GOLD:4,CRYS:5,BED:6};
D.TN=['','泥土','岩石','鐵礦脈','金砂脈','晶脈','岩床'];
D.goods={
 wood:{n:'木材',v:3},stone:{n:'石材',v:3},shroom:{n:'蘑菇',v:3},wheat:{n:'麥子',v:3},bread:{n:'麵包',v:6},ale:{n:'麥酒',v:8},
 silk:{n:'蛛絲',v:5},cloth:{n:'衣裳',v:16},ore:{n:'鐵礦',v:6},tool:{n:'鐵器',v:16},gold:{n:'金砂',v:14},crys:{n:'晶石',v:16},gem:{n:'首飾',v:52}};
D.GK=Object.keys(D.goods);
D.cats=[['live','居住'],['make','生產'],['serve','服務'],['def','防衛'],['pub','公共']];
// w,h 尺寸；c 成本；t 需要的階段；job 名額；rec 配方{i 入,o 出,s 秒}；svc 服務{need,add,price,dur,cap,use}
D.B={
 hall:{n:'樹根大廳',w:5,h:3,c:{},t:9,cat:'pub',d:'國庫與總倉所在。盜匪會衝著它來。',store:120},
 nest:{n:'窩居',w:2,h:2,c:{wood:6},t:1,cat:'live',beds:2,rent:2,cozy:45,d:'兩張乾草床，便宜。'},
 brick:{n:'磚房',w:3,h:2,c:{wood:6,stone:12},t:2,cat:'live',beds:4,rent:5,cozy:75,d:'住四人，睡得比較好。'},
 manor:{n:'宅邸',w:4,h:3,c:{wood:16,stone:20,cloth:4},t:4,cat:'live',beds:2,rent:22,cozy:100,rich:180,d:'有錢人才租得起，能把閒錢收回來。'},
 farm:{n:'蘑菇田',w:4,h:2,c:{wood:8},t:1,cat:'make',job:2,under:1,rec:{i:{},o:{shroom:5},s:13},best:'rabbit',d:'地底種蘑菇，最基本的糧食。'},
 lumber:{n:'伐木場',w:3,h:2,c:{wood:5},t:1,cat:'make',job:2,sky:1,rec:{i:{},o:{wood:4},s:12},best:'rabbit',d:'只能蓋在地面。'},
 quarry:{n:'採石場',w:3,h:2,c:{wood:8},t:1,cat:'make',job:2,under:1,rec:{i:{},o:{stone:3},s:13},best:'mole',d:'慢慢鑿，石材用不完。'},
 field:{n:'麥田',w:5,h:1,c:{wood:6},t:2,cat:'make',job:2,sky:1,rec:{i:{},o:{wheat:5},s:13},best:'rabbit',d:'只能蓋在地面。做麵包和麥酒用。'},
 bakery:{n:'烘焙坊',w:3,h:2,c:{wood:8,stone:10},t:2,cat:'make',job:1,rec:{i:{wheat:3},o:{bread:5},s:10},best:'rabbit',d:'麥子烤成麵包，比蘑菇更飽也更討喜。'},
 brewery:{n:'釀酒坊',w:3,h:2,c:{wood:12,stone:6},t:2,cat:'make',job:1,rec:{i:{wheat:3},o:{ale:4},s:11},best:'otter',d:'麥子釀酒，給酒館賣。'},
 spider:{n:'養蛛室',w:3,h:2,c:{wood:12},t:2,cat:'make',job:1,under:1,rec:{i:{},o:{silk:3},s:12},best:'hog',d:'溫馴的織網蛛，固定吐絲。'},
 loom:{n:'織坊',w:3,h:2,c:{wood:14,stone:4},t:2,cat:'make',job:1,rec:{i:{silk:2},o:{cloth:3},s:12},best:'otter',d:'蛛絲織成衣裳，也是好賣的出口貨。'},
 mine:{n:'礦場',w:3,h:2,c:{wood:16,stone:12},t:3,cat:'make',job:3,deep:14,rec:{i:{},o:{ore:2},s:13,bonus:{gold:.3,crys:.16}},best:'mole',d:'要蓋在地下 14 格以下。偶爾挖到金砂和晶石。'},
 smith:{n:'鐵匠鋪',w:3,h:2,c:{wood:12,stone:16},t:3,cat:'make',job:1,rec:{i:{ore:2,wood:1},o:{tool:2},s:13},best:'hog',d:'鐵器會自動發給工人，全城生產快 25%。有工地要用時先留給工地。'},
 jewel:{n:'珠寶坊',w:3,h:2,c:{wood:10,stone:16,tool:2},t:3,cat:'make',job:1,rec:{i:{crys:1,gold:1},o:{gem:1},s:16},best:'otter',d:'晶石和金砂做成首飾，出口價最高。'},
 mint:{n:'鑄幣所',w:3,h:2,c:{wood:10,stone:20,tool:2},t:3,cat:'make',job:1,rec:{i:{gold:1},o:{},coin:32,s:10},best:'hog',d:'金砂直接鑄成錢，進國庫。'},
 kitchen:{n:'食堂',w:3,h:2,c:{wood:8},t:1,cat:'serve',job:1,svc:{need:'food',add:62,price:6,dur:3,cap:3,use:['bread','shroom']},d:'賣蘑菇和麵包。沒有食堂，大家只能餓著。'},
 bath:{n:'澡堂',w:3,h:2,c:{wood:8,stone:6},t:1,cat:'serve',job:1,svc:{need:'clean',add:80,price:5,dur:5,cap:3},d:'洗乾淨才不會生病。'},
 tavern:{n:'酒館',w:4,h:2,c:{wood:18,stone:4},t:2,cat:'serve',job:1,svc:{need:'fun',add:62,price:12,dur:6,cap:5,use:['ale']},d:'下工後喝一杯，要有麥酒。'},
 fiddle:{n:'說書角',w:2,h:2,c:{wood:8},t:1,cat:'serve',job:1,svc:{need:'fun',add:38,price:4,dur:4,cap:3},d:'聽故事解悶，便宜，效果普通。'},
 tailor:{n:'裁縫鋪',w:3,h:2,c:{wood:14,stone:6},t:2,cat:'serve',job:1,svc:{need:'cloth',add:100,price:16,dur:4,cap:2,use:['cloth']},d:'賣衣裳。'},
 clinic:{n:'診所',w:3,h:2,c:{wood:12,stone:8},t:2,cat:'serve',job:1,svc:{need:'heal',add:100,price:8,dur:6,cap:3},d:'治傷、治病。'},
 theatre:{n:'劇場',w:5,h:3,c:{wood:26,stone:20,cloth:6},t:3,cat:'serve',job:2,svc:{need:'fun',add:90,price:16,dur:7,cap:9},d:'一次能坐很多人，看完心情很好。'},
 gemshop:{n:'銀樓',w:3,h:2,c:{wood:10,stone:20,cloth:4},t:4,cat:'serve',job:1,svc:{need:'lux',add:100,price:90,dur:4,cap:2,use:['gem']},d:'把首飾賣給有錢人，回收他們的存款。'},
 gate:{n:'城門',w:1,h:2,c:{wood:6,stone:4},t:1,cat:'def',hp:220,d:'自己人能過，盜匪得先砸開。'},
 spike:{n:'尖刺',w:1,h:1,c:{wood:4},t:1,cat:'def',d:'盜匪踩過會受傷，自己人會繞開刺尖。'},
 tower:{n:'弩塔',w:2,h:3,c:{wood:14,stone:14},t:2,cat:'def',d:'自動射擊 9 格內的敵人，不用派人。'},
 guard:{n:'衛兵所',w:3,h:2,c:{wood:12,stone:12},t:2,cat:'def',job:3,best:'hog',d:'衛兵領薪水巡邏，有敵人就迎戰。'},
 store:{n:'倉庫',w:3,h:2,c:{wood:12},t:1,cat:'pub',store:80,d:'每種貨物的上限 +80，工人也能就近卸貨。'},
 market:{n:'貿易站',w:4,h:3,c:{wood:14,stone:4},t:1,cat:'pub',job:1,sky:1,best:'otter',d:'商隊每天來一趟，照你設的存量自動買賣。地面才能蓋。'},
 lamp:{n:'掛燈',w:1,h:1,c:{wood:2},t:1,cat:'pub',beauty:1,d:'照亮周圍，讓路過的居民安心。'},
 school:{n:'學堂',w:3,h:2,c:{wood:18,stone:14},t:3,cat:'pub',job:1,d:'有老師在，全城工作快 12%（最多兩間）。'},
 statue:{n:'雕像',w:2,h:2,c:{stone:40,tool:4},t:3,cat:'pub',beauty:5,d:'紀念開城的人，全城幸福 +2（最多三座）。'},
 heart:{n:'樹心聖殿',w:6,h:4,c:{wood:120,stone:160,cloth:30,tool:30,gem:12},t:5,cat:'pub',d:'喚醒巨樹的樹心，讓它再活一千年。蓋好就是建國大成。'}};
D.pri=['kitchen','farm','lumber','market','quarry','bath','bakery','field','fiddle','brewery','tavern','guard','spider','loom','tailor','clinic','mine','smith','school','theatre','mint','jewel','gemshop'];
D.tiers=[null,
 {n:'營地'},
 {n:'村落',pop:9,happy:45,b:['kitchen','farm','bath']},
 {n:'城鎮',pop:20,happy:48,b:['tavern','market','guard']},
 {n:'城邦',pop:34,happy:52,b:['tailor','clinic','theatre']},
 {n:'王國',pop:50,happy:56,b:['manor','gemshop','school']}];
D.sp={mole:{n:'鼴鼠',d:'挖掘很快'},hog:{n:'刺蝟',d:'能打、適合鐵匠'},rabbit:{n:'兔子',d:'跑得快、會種田'},otter:{n:'水獺',d:'手巧、會做生意'}};
D.traits={lazy:{n:'懶散',d:'工作慢 20%'},hard:{n:'勤快',d:'工作快 20%'},save:{n:'節儉',d:'不太花錢，存款容易卡在他手上'},spend:{n:'愛享受',d:'娛樂需求降得快'},neat:{n:'愛乾淨',d:'清潔需求降得快'},brave:{n:'勇敢',d:'遇敵會反擊'},sticky:{n:'手腳不乾淨',d:'又窮又餓時會偷國庫'}};
D.needs={food:'飽足',rest:'睡眠',clean:'清潔',fun:'娛樂',cloth:'衣著',lux:'奢華'};
D.laws={
 ration:{n:'配給制',t:1,d:'食堂免費。沒人會餓死，但國庫少一筆固定收入。'},
 closed:{n:'關城門',t:1,d:'不收新居民。'},
 overtime:{n:'加班令',t:2,d:'每天多做三小時，全員幸福 −8。'},
 militia:{n:'全民皆兵',t:2,d:'盜匪來時人人迎戰，會有傷亡，平時幸福 −3。'},
 festival:{n:'夜夜祭典',t:2,d:'每人每天花國庫 4 枚，全員幸福 +9。'},
 private:{n:'開放民營',t:3,d:'有錢的居民會買下服務店自己當老闆：國庫先拿到一筆錢，之後薪水由老闆付、營收歸老闆，國庫抽四成並收貨款。'},
 curfew:{n:'宵禁',t:3,d:'晚上八點後不准外出。沒有竊案，幸福 −4。'}};
D.names='阿苗,小栗,老根,豆包,麻糬,石頭,阿菇,糯米,胡桃,橡實,青苔,阿土,小滿,冬瓜,芋頭,木耳,花卷,阿福,竹筍,蘿蔔,小露,陶陶,松子,米糕,阿樹,紅豆,蓮藕,薄荷,阿岩,栗子,小葵,阿柴,茶茶,柚子,阿泥,銅板,阿穗,雪球,桂圓,南瓜,阿絨,棉棉,地瓜,板栗,小麥,阿棗,圓圓,鈴鐺,阿桐,毛豆,百合,阿藤,葫蘆,小釘,湯圓,杏仁,阿橘,燈芯,小鏟,阿沐'.split(',');
R.D=D;if(typeof module!=='undefined')module.exports=D;
})(typeof window!=='undefined'?window:globalThis);
