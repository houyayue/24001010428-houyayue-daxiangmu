/*
姓名：侯雅月 | 学号：24001010428
时间：2026-12-10 | 大模型：DeepSeek-V4.1-Flash
说明：汽车之家首页交互 —— 数据渲染、Tab 切换、Swiper 轮播、搜索记录、语音找车、返回顶部
*/
(function () {
  "use strict";

  var hou_cars = [];
  var hou_articles = [];
  var hou_focus_swiper = null;
  var hou_voice_media = null;
  var hou_voice_chunks = [];
  var hou_voice_stream = null;

  function hou_esc(hou_value) {
    if (window.hou_escape_html) {
      return window.hou_escape_html(hou_value);
    }
    return String(hou_value == null ? "" : hou_value);
  }

  function hou_cover(hou_path) {
    if (window.hou_asset) {
      return window.hou_asset(hou_path);
    }
    return "images/" + (hou_path || "hou_car_01.jpg");
  }

  function hou_money(hou_price) {
    var hou_text = String(hou_price == null ? "" : hou_price);
    if (!hou_text) {
      return "暂无报价";
    }
    if (hou_text.indexOf("万") >= 0) {
      return hou_text;
    }
    return hou_text + "万";
  }

  function hou_car_name(hou_car) {
    return (hou_car.hou_brand || "") + " " + (hou_car.hou_series || "");
  }

  /* ---------------- 静态补充数据 ---------------- */

  var HOU_FALLBACK_CARS = [
    { hou_id: 1, hou_brand: "比亚迪", hou_series: "汉EV", hou_price: "20.98万", hou_cover: "hou_car_01.jpg", hou_car_type: "轿车", hou_view_count: 98600 },
    { hou_id: 2, hou_brand: "比亚迪", hou_series: "宋PLUS", hou_price: "15.98万", hou_cover: "hou_car_02.jpg", hou_car_type: "SUV", hou_view_count: 91200 },
    { hou_id: 3, hou_brand: "特斯拉", hou_series: "Model Y", hou_price: "26.35万", hou_cover: "hou_car_03.jpg", hou_car_type: "SUV", hou_view_count: 88300 },
    { hou_id: 4, hou_brand: "大众", hou_series: "途观L", hou_price: "18.68万", hou_cover: "hou_car_04.jpg", hou_car_type: "SUV", hou_view_count: 76400 },
    { hou_id: 5, hou_brand: "丰田", hou_series: "凯美瑞", hou_price: "17.18万", hou_cover: "hou_car_05.jpg", hou_car_type: "轿车", hou_view_count: 73100 },
    { hou_id: 6, hou_brand: "本田", hou_series: "CR-V", hou_price: "18.59万", hou_cover: "hou_car_06.jpg", hou_car_type: "SUV", hou_view_count: 69800 },
    { hou_id: 7, hou_brand: "吉利", hou_series: "星越L", hou_price: "13.72万", hou_cover: "hou_car_07.jpg", hou_car_type: "SUV", hou_view_count: 65300 },
    { hou_id: 8, hou_brand: "长安", hou_series: "CS75 PLUS", hou_price: "11.79万", hou_cover: "hou_car_08.jpg", hou_car_type: "SUV", hou_view_count: 62100 },
    { hou_id: 9, hou_brand: "理想", hou_series: "L7", hou_price: "30.18万", hou_cover: "hou_car_09.jpg", hou_car_type: "SUV", hou_view_count: 58900 },
    { hou_id: 10, hou_brand: "蔚来", hou_series: "ES6", hou_price: "33.80万", hou_cover: "hou_car_10.jpg", hou_car_type: "SUV", hou_view_count: 55200 },
    { hou_id: 11, hou_brand: "小鹏", hou_series: "G6", hou_price: "17.68万", hou_cover: "hou_car_11.jpg", hou_car_type: "SUV", hou_view_count: 51700 },
    { hou_id: 12, hou_brand: "问界", hou_series: "M7", hou_price: "24.98万", hou_cover: "hou_car_12.jpg", hou_car_type: "SUV", hou_view_count: 48600 },
    { hou_id: 13, hou_brand: "宝马", hou_series: "3系", hou_price: "31.99万", hou_cover: "hou_car_13.jpg", hou_car_type: "轿车", hou_view_count: 45200 },
    { hou_id: 14, hou_brand: "奔驰", hou_series: "C级", hou_price: "33.48万", hou_cover: "hou_car_14.jpg", hou_car_type: "轿车", hou_view_count: 41800 },
    { hou_id: 15, hou_brand: "奥迪", hou_series: "A4L", hou_price: "28.98万", hou_cover: "hou_car_15.jpg", hou_car_type: "轿车", hou_view_count: 38400 },
    { hou_id: 16, hou_brand: "别克", hou_series: "GL8", hou_price: "23.29万", hou_cover: "hou_car_16.jpg", hou_car_type: "MPV", hou_view_count: 35100 },
    { hou_id: 17, hou_brand: "丰田", hou_series: "赛那", hou_price: "29.98万", hou_cover: "hou_car_17.jpg", hou_car_type: "MPV", hou_view_count: 31900 },
    { hou_id: 18, hou_brand: "五菱", hou_series: "凯捷", hou_price: "8.58万", hou_cover: "hou_car_18.jpg", hou_car_type: "MPV", hou_view_count: 28700 },
    { hou_id: 19, hou_brand: "日产", hou_series: "轩逸", hou_price: "7.99万", hou_cover: "hou_car_19.jpg", hou_car_type: "轿车", hou_view_count: 25400 },
    { hou_id: 20, hou_brand: "奇瑞", hou_series: "瑞虎8", hou_price: "9.99万", hou_cover: "hou_car_20.jpg", hou_car_type: "SUV", hou_view_count: 22100 }
  ];

  var HOU_PICK_TABS = {
    hot: {
      links: ["报价", "图库", "论坛"],
      rows: [
        ["SUV", [["RAV4荣放"], ["钛7", "热门"], ["华境S"], ["长城H10"], ["id. AURA T6"], ["唐新能源"]]],
        ["紧凑型车", [["速腾"], ["秦PLUS", "新车"], ["朗逸"], ["卡罗拉"], ["轩逸"], ["MG4"]]],
        ["中型车", [["凯美瑞"], ["亚洲龙", "新车"], ["宝马3系"], ["迈腾"], ["雅阁"], ["奥迪A4L"]]]
      ]
    },
    "5-8": {
      links: ["报价", "图库", "论坛"],
      rows: [
        ["轿车", [["星愿"], ["海鸥"], ["QQ3 EV"], ["朗逸"], ["秦PLUS"], ["MG4"]]],
        ["SUV", [["元UP"], ["零跑A10"], ["长安启源Q05"], ["缤越"], ["瑞虎7"], ["欧拉5"]]],
        ["新能源", [["星愿"], ["海鸥"], ["元UP"], ["QQ3 EV"], ["零跑A10"], ["长安启源Q05"]]]
      ]
    },
    "8-15": {
      links: ["报价", "图库", "论坛"],
      rows: [
        ["轿车", [["星愿"], ["海鸥"], ["QQ3 EV"], ["朗逸"], ["速腾"], ["秦PLUS"]]],
        ["SUV", [["ID.AURA T6"], ["元UP"], ["家越07"], ["零跑A10"], ["本田CR-V"], ["长安启源Q05"]]],
        ["新能源", [["星愿"], ["ID.AURA T6"], ["海鸥"], ["元UP"], ["家越07"], ["QQ3 EV"]]]
      ]
    },
    "15-20": {
      links: ["报价", "图库", "论坛"],
      rows: [
        ["轿车", [["凯美瑞"], ["亚洲龙"], ["迈腾"], ["速腾"], ["秦PLUS"], ["雅阁"]]],
        ["SUV", [["钛7"], ["ID.AURA T6"], ["RAV4荣放"], ["唐新能源"], ["华境S"], ["家越07"]]],
        ["新能源", [["钛7"], ["ID.AURA T6"], ["唐新能源"], ["华境S"], ["家越07"], ["秦PLUS"]]]
      ]
    },
    "20-30": {
      links: ["报价", "图库", "论坛"],
      rows: [
        ["轿车", [["宝马3系"], ["凯美瑞"], ["亚洲龙"], ["迈腾"], ["奥迪A4L"], ["雅阁"]]],
        ["SUV", [["钛7"], ["RAV4荣放"], ["唐新能源"], ["华境S"], ["Model Y"], ["长城H10"]]],
        ["新能源", [["钛7"], ["唐新能源"], ["华境S"], ["Model Y"], ["长城H10"], ["宝马iX3"]]]
      ]
    },
    "30-50": {
      links: ["报价", "图库", "论坛"],
      rows: [
        ["轿车", [["奥迪A6L"], ["宝马3系"], ["奔驰E级"], ["宝马5系"], ["奥迪A4L"], ["奔驰C级"]]],
        ["SUV", [["Model Y"], ["宝马iX3"], ["钛9"], ["奥迪Q5L"], ["大唐"], ["奔驰GLC"]]],
        ["新能源", [["Model Y"], ["宝马iX3"], ["钛9"], ["大唐"], ["岚图泰山"], ["岚图梦想家"]]]
      ]
    },
    rec: {
      kind: "promo",
      items: [
        { n: "极氪007", d: "真实购车返现", b: "点击查看" },
        { n: "比亚迪大唐", d: "全家出行更安心", b: "立即查看" },
        { n: "腾势Z9S", d: "18个月免费闪充", b: "立即咨询" },
        { n: "元UP 301KM", d: "限时优惠7.48万起", b: "立即咨询" },
        { n: "大众ID. ERA 5S", d: "千底五权益可享", b: "立即查看" }
      ]
    },
    used: {
      links: [],
      rows: [
        ["紧凑型车", [["轩逸", null, "2.3万起 · 56辆"], ["卡罗拉", null, "3.9万起 · 55辆"], ["高尔夫", null, "1.95万起 · 49辆"], ["思域", null, "1.98万起 · 42辆"], ["宝来", null, "2.56万起 · 34辆"], ["速腾", null, "2.75万起 · 34辆"]]],
        ["中型车", [["奔驰C级", null, "7.98万起 · 20辆"], ["奥迪A4L", null, "6.8万起 · 30辆"], ["雅阁", null, "2.98万起 · 94辆"], ["宝马3系", null, "4.4万起 · 97辆"], ["迈腾", null, "3.5万起 · 67辆"], ["凯美瑞", null, "3.95万起 · 68辆"]]],
        ["SUV", [["Cayenne", null, "5.98万起 · 23辆"], ["揽胜", null, "10.8万起 · 25辆"], ["宝马X5(进口)", null, "2.8万起 · 33辆"], ["汉兰达", null, "7.88万起 · 92辆"], ["普拉多", null, "14.9万起 · 71辆"], ["普拉多(进口)", null, "13.8万起 · 64辆"]]]
      ]
    },
    biz: {
      links: ["报价", "图库", "论坛"],
      rows: [
        ["皮卡", [["鲨鱼"], ["福特F-150猛禽"], ["炮"], ["游骑侠Ranger"], ["山海炮"], ["D-MAX"]]],
        ["微面", [["五菱宏光"], ["五菱之光新能源"], ["五菱宏光新能源"], ["大拿V1"], ["远程星享V"], ["五菱之光"]]],
        ["轻客", [["全顺T8"], ["全顺"], ["江铃福顺"], ["先锋官V"], ["五菱扬光"], ["大拿V1L"]]]
      ]
    },
    moto: {
      links: ["参配", "图片"],
      rows: [
        ["跑车", [["张雪机车500RR"], ["张雪机车820RR"], ["春风450SR"], ["川崎Ninja H2"], ["春风250SR"], ["豪爵铃木GSX250R"]]],
        ["街车", [["张雪机车820R"], ["张雪机车500F"], ["本田CB400F"], ["本田CB500 Super"], ["豪爵铃木骊驰GW"], ["春风450NK"]]],
        ["踏板", [["豪爵UHR150"], ["新大洲本田NS150"], ["五羊本田NWT150"], ["雅马哈NMAX"], ["本田NSS350"], ["九号远航家M"]]]
      ]
    },
    subsidy: {
      kind: "subsidy",
      items: [
        ["比亚迪秦PLUS", "500元现金补贴"],
        ["奇瑞瑞虎8", "500元现金补贴"],
        ["比亚迪宋L EV", "500元现金级补贴"],
        ["奇瑞艾瑞泽8", "500元现金补贴"]
      ],
      brands: ["奥迪", "SRM", "VOLVO", "菱势", "大众", "更多 >"]
    }
  };

  var HOU_PICK_THUMBS = ["元UP", "理想L6", "小米Ultra EV", "腾势D9", "ID. ERA 8X", "汉", "海鸥", "红旗天工08", "岚图梦想家", "沃尔沃XC60", "腾势Z9GT"];

  var HOU_TOP_HOT = {
    hot: [
      ["新款智己LS9今日开启预售", "458.4万"],
      ["吉利银河M8上市 限时16.98万起", "377.0万"],
      ["全新奥迪TT量产版谍照曝光", "340.8万"],
      ["尊界品牌第三款车将于2027年上市", "254.9万"],
      ["捷途旅行者7黑武士版/自由者7黑武...", "217.4万"],
      ["长安启源Q05全球累计销量破20万辆", "164.6万"],
      ["小鹏GX第40000台正式交付", "146.6万"],
      ["12月10日油价调整搁浅", "135.6万"],
      ["极氪009光辉开启预售", "122.5万"],
      ["比亚迪天神之眼不额外收费", "112.8万"]
    ],
    offer: [
      { t: "北汽星途5X", d: "限时换新价12.69万元起", b: "了解详情", img: "hou_thumb_09.png" },
      { t: "选车先看优惠不花冤枉钱", d: "购车钜惠享不停", b: "点击领取", img: "hou_thumb_05.png" },
      { t: "比亚迪元PLUS延保", d: "享原厂延保服务", b: "查报单价", img: "hou_thumb_02.png" },
      { t: "腾势D9九屏互联", d: "免费OTA升级 全家出行更智能", b: "立即咨询", img: "hou_thumb_04.png" }
    ],
    newcar: [
      { date: "2026-12-09", tag: "新加车型", t: "AION RT", p: "9.98-13.08万", img: "hou_thumb_08.png" },
      { date: "2026-12-09", tag: "全新车系", t: "银河M8", p: "17.98-22.58万", img: "hou_thumb_06.png" },
      { date: "2026-12-10", tag: "新加车型", t: "奔驰E级", p: "36.98-50.98万", img: "hou_thumb_03.png" },
      { date: "2026-12-10", tag: "新加车型", t: "红旗天工08", p: "20.98-25.98万", img: "hou_thumb_01.png" }
    ]
  };

  var HOU_MCN = [
    { t: "全网首发！抢先体验全新问界M7", d: "06:12", v: "12.8万次播放", a: "新车首测" },
    { t: "20万级纯电SUV怎么选？这四台别错过", d: "08:45", v: "9.6万次播放", a: "选车智囊团" },
    { t: "实测比亚迪汉EV 715km续航达成率", d: "05:30", v: "7.2万次播放", a: "超级测试" },
    { t: "小鹏G6城市NGP到底好不好用", d: "10:08", v: "15.4万次播放", a: "智能车工作室" },
    { t: "家用MPV大横评 赛那/GL8/凯捷", d: "09:21", v: "6.8万次播放", a: "之家试车" },
    { t: "理想L7长途油耗实测 结果意外", d: "07:15", v: "8.9万次播放", a: "运行日记" },
    { t: "奥迪A4L赛道体验 底盘很惊喜", d: "04:52", v: "5.6万次播放", a: "极速三分半" },
    { t: "10万级家轿推荐 轩逸还值得买吗", d: "06:40", v: "11.2万次播放", a: "车市物语" }
  ];

  var HOU_LIVE = [
    { t: "广州车展新车抢先看", v: "1.2万人观看" },
    { t: "汉EV长测直播 续航挑战", v: "8600人观看" },
    { t: "Model Y对比小鹏G6 现场拆解", v: "2.4万人观看" },
    { t: "二手车避坑指南 专家在线答疑", v: "5300人观看" }
  ];

  var HOU_VIDEO_TABS = {
    latest: [
      { t: "宝马iX3：后驱操控+扎实续航，豪华纯电SUV", d: "01:53", a: "车族风" },
      { t: "美国车企怕了？美国众议院居然要把中国车禁售到2042年", d: "04:21", a: "车市物语" },
      { t: "上汽大众ID. ERA赛道体验，把德系底盘功底带进新能源", d: "06:56", a: "凤凰网汽车" },
      { t: "同样是纯电方盒，环游者EV和钛3路子完全不一样", d: "05:15", a: "汽车鉴闻" },
      { t: "场地试驾领克900L，空间够大操控更亮眼！", d: "06:35", a: "AL频道" },
      { t: "“狼系”双子星，与众08猎影版&与众09", d: "06:04", a: "齐宇时间" }
    ],
    newcar: [
      { t: "新车首发！全新宾利添越SPEED", d: "01:37", a: "新车擎报站" },
      { t: "2025款劳斯莱斯库里南Series II", d: "01:37", a: "新车擎报站" },
      { t: "3.5T V6+双联屏设计，2025日产途乐", d: "02:08", a: "新车擎报站" },
      { t: "同级唯一六维电安全认证，全新QQ3宁德版上市，安全感直接拉满", d: "02:24", a: "汽车言究生" },
      { t: "2.0混动回来了！新款雅阁实车曝光，香不香看定价？", d: "01:44", a: "车域无疆" },
      { t: "比亚迪宋Ultra EV，告别里程焦虑，高效续航从容出发", d: "05:12", a: "比亚迪" }
    ],
    smart: [
      { t: "一身名牌，却刚刚及格？荣威家越07智驾晚高峰实录", d: "10:04", a: "智能车工作室" },
      { t: "越野老登啪啪打脸！如今盘山路你都开智驾旅行了吗？", d: "04:27", a: "越野老登" },
      { t: "特斯拉FSD v14中美体验对比，不足真比惊喜多？", d: "08:51", a: "拆开说" },
      { t: "智界RX城区智驾复盘：华为乾崑ADS Max 5.0.2是版本答案吗？", d: "07:06", a: "Benchmarker" },
      { t: "小鹏VLA 2.0加持，与众08辅助驾驶什么水平？", d: "08:36", a: "类星频道" },
      { t: "大众 ID. ERA 5X 还在嫌自家车外观老气？这款颜值戳中审美", d: "04:10", a: "大众" }
    ],
    review: [
      { t: "驾驶领克10+合法跑山，1:46.524夺冠！", d: "04:56", a: "之家试车" },
      { t: "高配置/大空间/城市NOA 13万不到纯电家轿也能既要又要", d: "01:33", a: "之家选车" },
      { t: "乘坐储物深体验 ID.AURA T6 / 阿尔法 T7 / MONA L05表现如何？", d: "02:29", a: "之家选车" },
      { t: "领克900L实拍讲解", d: "06:27", a: "小司看车" },
      { t: "内饰改了！全新智己LS9，9系车型里侧面比例最协调的一台？", d: "03:20", a: "田文CarLife" },
      { t: "岚图泰山搭载华为乾崑智驾，过闸机走环岛跑ETC全程不用慌", d: "03:50", a: "岚图汽车" }
    ],
    guide: [
      { t: "谁说买15万级增程SUV只能随波逐流？三车“性格盲盒”即将揭晓！", d: "01:19", a: "之家选车" },
      { t: "24.98万起的斯巴鲁森林人，“不聪明”但让人放心，你能接受吗？", d: "03:00", a: "明日车场" },
      { t: "入门版就诚意十足！第三代比亚迪唐选买指南", d: "08:15", a: "之家选车" },
      { t: "大众帕萨特：智能座舱+省油动力，均衡务实B级座驾", d: "01:51", a: "车族风" },
      { t: "生日局安排上，红旗HS6请客一起吃火锅。", d: "02:38", a: "张大大说车" },
      { t: "杭州打卡到了小黄人享界V8", d: "03:20", a: "cooli" }
    ],
    offroad: [
      { t: "成都天府赛车场 体验全新钛影原型赛车", d: "00:59", a: "汽车之家赛车队" },
      { t: "原厂35寸AT胎！满血华为智驾！猛士M817 大师版·独闯荒野！", d: "15:28", a: "越野老登" },
      { t: "2026 China GT 汽车之家赛车队纪录片采访花絮", d: "08:51", a: "汽车之家赛车队" },
      { t: "永远的93号！马奎斯瓦伦西亚退役纪念短片", d: "02:16", a: "亨利的海布里" },
      { t: "领克09四驱极境，能野也能享受", d: "04:35", a: "琦哥玩车" },
      { t: "2026 F1阿布扎比站正赛车队无线电全复盘", d: "15:47", a: "亨利的海布里" }
    ],
    culture: [
      { t: "一家酒店，竟是广州汽车梦开始的地方？", d: "02:58", a: "汽车之家" },
      { t: "全场最经典车型！老上海牌拉力赛车 也来参加CRC了？", d: "04:25", a: "汽车之家赛车队" },
      { t: "大众速腾家族简史", d: "02:36", a: "逆时光" },
      { t: "三缸毁了多少别克好车？别克在华车型历史", d: "10:41", a: "汽车FANS舰长" },
      { t: "现在已经没有这么帅的宝马了！", d: "03:41", a: "车瘾少年" },
      { t: "中国汽车设计 从“被看见”到“被理解”", d: "06:06", a: "大浩评车" }
    ]
  };

  var HOU_FORUM_TABS = {
    hot: [
      { t: "灰色低调耐看 喜提欧拉7旅行版", a: "爱吃大白兔兔", b: "新车 首提" },
      { t: "逃离城市计划 伴我行罗泉古镇打卡", a: "开着叉车玩漂移" },
      { t: "半年一万公里 极氪8X体验总结分享", a: "雷霆王123" }
    ],
    energy: [
      { t: "豪华不只表面 二代蓝山凭啥出圈", a: "Doctor 杨" },
      { t: "灰色低调耐看 喜提欧拉7旅行版", a: "爱吃大白兔兔", b: "新车 首提" },
      { t: "半年一万公里 极氪8X体验总结分享", a: "雷霆王123" }
    ],
    model: [
      { t: "换套穿搭当车模 享界S9气场真压不住", a: "拾一束星光" },
      { t: "豹纹御姐上线！宏光MINIEV洗个澡", a: "丝姬" },
      { t: "最真诚的表白 长腿美女邂逅小鹏P7", a: "Yoky_Shaw" }
    ],
    suv: [
      { t: "省油这点很满意 RAV4荣放提车分享", a: "济宁车友7072853" },
      { t: "油耗低口碑好 威兰达提车作业分享", a: "名字无法显示8889" },
      { t: "符合购车初衷 皇冠陆放提车分享", a: "Good112670" }
    ]
  };

  var HOU_FORUM_POSTS = [
    {
      t: "中北线皮卡露营车环穿哈拉湖之旅",
      a: "xionghaizi",
      bullets: ["方程豹鲨鱼皮卡国内正式上市了", "用车成本很低 海狮05 EV提车分享", "玩一玩 试驾MINI COOPER S艺术家", "车机功能很多 魏牌 V8X提车作业分享"]
    },
    {
      t: "性价比拉满 别克君威提车作业分享",
      a: "芝士奶盖7301",
      bullets: ["见证中国新能源发展历史", "天下名泉 天籁自驾济南济南趵突泉", "二代魏牌蓝山实拍从六座到方盒子", "卫生间什么方案才是真正最优解"]
    }
  ];

  var HOU_OWNER_PRICES = [
    { n: "2026款 奥迪E5 Sportback 先锋型", p: "24.09万" },
    { n: "2026款 奔驰E 300 L 时尚型", p: "41.98万" },
    { n: "2026款 极氪001 95度四驱 Max版", p: "25.48万" },
    { n: "2025款 Model Y L 长续航全轮驱...", p: "32.95万" }
  ];

  var HOU_OFFER_CARDS = [
    { t: "C级全享座驾 海豹07", d: "比亚迪海洋大连锦业4S店", tel: "95013048134", img: "hou_thumb_02.png" },
    { t: "帝豪优惠9000元 欢迎莅临赏鉴", d: "吉利汽车大连东洲北站汽车城店", tel: "95013031821", img: "hou_thumb_07.png" },
    { t: "秦MAX正价销售9.99万起 欢迎到店垂询", d: "比亚迪王朝大连龙威鼎盛店", tel: "95013053580", img: "hou_thumb_01.png" },
    { t: "奔驰GLC现直降8.48万 欢迎垂询", d: "奔驰利星大连", tel: "95013087543", img: "hou_thumb_03.png" },
    { t: "坦克500新能源正价销售37.5万起可试驾", d: "大连吉朗华北·坦克", tel: "95013054385", img: "hou_thumb_04.png" },
    { t: "探险者目前价格稳定 售价30.98万元起", d: "大连六和汽车", tel: "95013055655", img: "hou_thumb_05.png" }
  ];

  var HOU_PRICE_NEWS = [
    {
      img: "hou_thumb_06.png",
      t: "揽胜目前价格稳定 欢迎莅临赏鉴",
      tel: "95013044598",
      links: [
        "五菱扬光L欢迎垂询 让利高达7000元",
        "购长城H6L让利2.4万 欢迎莅临赏鉴",
        "领克08 EM-P优惠1.9万 欢迎赏鉴",
        "家越07让利促销中 目前优惠高达8000元"
      ]
    },
    {
      img: "hou_thumb_02.png",
      t: "海豹07欢迎到店品鉴 售价11.98万元起",
      tel: "95013034330",
      links: [
        "艾瑞泽7欢迎到店垂询 售价8.39万元起",
        "iCAR V25售价11.98万起 欢迎到店垂询",
        "红旗HS6 PHEV限时优惠2.05万 欢迎试驾",
        "北汽星旅5X新能源促销中 12.99万起"
      ]
    }
  ];

  var HOU_DEALER_PROMOS = [
    { n: "星愿", drop: "0.30", img: "hou_thumb_08.png" },
    { n: "朗逸", drop: "4.90", img: "hou_thumb_09.png" },
    { n: "RAV4荣放", drop: "2.50", img: "hou_thumb_06.png" },
    { n: "奥迪A6L", drop: "16.89", img: "hou_thumb_03.png" }
  ];

  var HOU_DEALER_LOGOS = [
    { n: "大连中升之宝BM...", p: "宝马2系限时降4.4万元", tel: "95013056184", b: "BMW", c: "#0166b1" },
    { n: "大连德宝佳宝马...", p: "购宝马X6价格直降8.2万", tel: "95013083796", b: "BMW", c: "#0166b1" },
    { n: "大连天宝哈弗4S店", p: "长城H6L 新能源可试驾", tel: "95013081368", b: "哈弗", c: "#c8102e" },
    { n: "五菱汽车大连鑫菱...", p: "购五菱星光S直让1.97万", tel: "95013056984", b: "五菱", c: "#c8102e" },
    { n: "上汽大众体验中心...", p: "ID. ERA 5X售价9.99万起", tel: "95013039891", b: "VW", c: "#0b2c5e" },
    { n: "大连山东路中升裕...", p: "卡罗拉锐放欢迎到店品鉴", tel: "95013044906", b: "丰田", c: "#c8102e" }
  ];

  var HOU_SUBSIDY = [
    { t: "比亚迪汉EV", p: "补贴后 18.98万起" },
    { t: "小鹏G6", p: "补贴后 15.68万起" },
    { t: "理想L7", p: "补贴后 28.18万起" },
    { t: "问界M7", p: "补贴后 22.98万起" },
    { t: "蔚来ES6", p: "补贴后 31.80万起" },
    { t: "特斯拉Model Y", p: "补贴后 24.35万起" }
  ];

  var HOU_USED_CARS = [
    { t: "奔驰V级 2021款 V 260 L 长轴距豪华版", y: "2022年", km: "6.00万公里", p: "23.50万", s: "46.71万", img: "hou_car_16.jpg" },
    { t: "奔驰GLE进口 2021款 GLE 350 4MATIC 时尚型", y: "2021年", km: "6.00万公里", p: "27.30万", s: "52.89万", img: "hou_car_09.jpg" },
    { t: "宝马3系 2022款 改款 330Li xDrive M运动曜夜套装", y: "2022年", km: "3.30万公里", p: "17.50万", s: "26.99万", img: "hou_car_13.jpg" },
    { t: "本田CR-V 2021款 锐·混动 2.0L 两驱净致版", y: "2021年", km: "6.60万公里", p: "17.98万", s: "8.90万", img: "hou_car_06.jpg" },
    { t: "探险者 2020款 EcoBoost 285 四驱运动版ST-LINE 6座", y: "2020年", km: "11.80万公里", p: "21.98万", s: "14.60万", img: "hou_car_12.jpg" },
    { t: "奔驰GLE进口 2015款 GLE 400 4MATIC", y: "2016年", km: "8.40万公里", p: "25.98万", s: "60.12万", img: "hou_car_10.jpg" }
  ];

  var HOU_USED_BRANDS = [
    ["丰田", "丰", "#d71920"], ["奥迪", "奥", "#111111"], ["奔驰", "奔", "#111111"], ["大众", "众", "#0b2c5e"],
    ["宝马", "宝", "#0166b1"], ["本田", "本", "#d71920"], ["马自达", "马", "#111111"], ["雷克萨斯", "雷", "#111111"],
    ["日产", "日", "#c8102e"], ["路虎", "路", "#1b5e20"], ["福特", "福", "#0b3f8f"], ["保时捷", "保", "#b8860b"]
  ];

  var HOU_USED_PRICES = ["3万以下", "3-5万", "5-8万", "8-10万", "10-15万", "15-20万", "20-30万", "30-50万", "50-70万", "70万以上"];

  var HOU_USED_SERIES = ["本田XR-V", "宝马X5(进口)", "Cayenne", "宝马3系", "奥迪A6L", "探险者", "奥迪Q3", "宝来", "宝马7系", "远景X6", "发现", "奔驰GLE", "奥迪Q5", "捷达VS5", "揽胜运动版"];

  var HOU_CLUB = [
    "汉EV车友会 · 大连站", "Model Y车友会 · 滨城", "CR-V车友会 · 自驾游", "星越L车友会 · 露营",
    "凯美瑞车友会 · 城市行", "理想L7车友会 · 家庭日", "宝马3系车友会 · 赛道体验", "途观L车友会 · 海边巡游"
  ];

  var HOU_FINANCE_CARDS = [
    { t: "Model 3", down: "11.6万", month: "9892元", term: "12期", img: "hou_car_03.jpg" },
    { t: "秦PLUS", down: "6.83万", month: "3883元", term: "12期", img: "hou_car_01.jpg" },
    { t: "小米SU7", down: "6.48万", month: "12893元", term: "12期", img: "hou_car_11.jpg" },
    { t: "奥迪A4L", down: "12.23万", month: "15653元", term: "12期", img: "hou_car_15.jpg" },
    { t: "奔驰C级", down: "9.23万", month: "18381元", term: "12期", img: "hou_car_14.jpg" },
    { t: "奥迪A6L", down: "12.59万", month: "25069元", term: "12期", img: "hou_car_13.jpg" }
  ];

  var HOU_FIN_BRANDS = [
    ["特斯拉", "特", "#d71920"], ["比亚迪", "比", "#d71920"], ["小米汽车", "MI", "#ff6900"], ["奥迪", "奥", "#111111"],
    ["奔驰", "奔", "#111111"], ["红旗", "红", "#d71920"], ["理想汽车", "理", "#111111"], ["丰田", "丰", "#d71920"],
    ["五菱汽车", "五", "#c8102e"], ["本田", "本", "#d71920"], ["大众", "众", "#0b2c5e"], ["别克", "别", "#c8102e"]
  ];

  var HOU_FIN_PRICES = ["8万以下", "8-10万", "10-15万", "15-20万", "20-30万", "更多"];

  var HOU_FIN_FEATURES = ["贴息", "低首付", "低月供", "快速审批", "更多"];

  var HOU_FOUR_RANK = [
    { t: "新能源销量榜", v: [["比亚迪汉EV", "2.8万"], ["特斯拉Model Y", "2.4万"], ["小鹏G6", "1.9万"], ["理想L7", "1.7万"], ["问界M7", "1.5万"], ["蔚来ES6", "1.2万"], ["宋PLUS", "1.1万"]] },
    { t: "新能源电耗榜", v: [["小鹏G6", "12.1kWh"], ["特斯拉Model Y", "12.6kWh"], ["比亚迪汉EV", "13.2kWh"], ["蔚来ES6", "15.8kWh"], ["理想L7", "18.4kWh"], ["问界M7", "19.1kWh"], ["宋PLUS", "14.6kWh"]] },
    { t: "新能源续航榜", v: [["比亚迪汉EV", "715km"], ["蔚来ES6", "625km"], ["小鹏G6", "700km"], ["特斯拉Model Y", "660km"], ["问界M7", "610km"], ["理想L7", "210km"], ["宋PLUS", "605km"]] },
    { t: "新能源保值榜", v: [["特斯拉Model Y", "72.6%"], ["比亚迪汉EV", "68.4%"], ["理想L7", "65.8%"], ["小鹏G6", "63.2%"], ["问界M7", "61.5%"], ["蔚来ES6", "58.9%"], ["宋PLUS", "57.3%"]] }
  ];

  /* ---------------- 工具 ---------------- */

  function hou_rotate(hou_list, hou_offset) {
    if (!hou_list.length) {
      return hou_list;
    }
    var hou_n = hou_offset % hou_list.length;
    return hou_list.slice(hou_n).concat(hou_list.slice(0, hou_n));
  }

  function hou_pick_cars(hou_index) {
    if (!hou_cars.length) {
      return HOU_FALLBACK_CARS;
    }
    return hou_cars;
  }

  /* ---------------- 渲染 ---------------- */

  var hou_current_pick = "hot";

  function hou_render_matrix(hou_key) {
    if (hou_key) {
      hou_current_pick = hou_key;
    }
    var hou_mount = document.getElementById("hou_brand_matrix");
    if (!hou_mount) {
      return;
    }
    var hou_conf = HOU_PICK_TABS[hou_current_pick] || HOU_PICK_TABS.hot;
    var hou_cars_local = hou_pick_cars();

    if (hou_conf.kind === "promo") {
      hou_mount.innerHTML = '<div class="hou_ah_promo_row">' + hou_conf.items.map(function (hou_item, hou_i) {
        var hou_car = hou_cars_local[hou_i % hou_cars_local.length];
        return '<div class="hou_ah_promo_card"><h4>' + hou_esc(hou_item.n) + "</h4><p>" + hou_esc(hou_item.d) +
          '</p><button type="button">' + hou_esc(hou_item.b) + '</button><img src="' + hou_cover(hou_car.hou_cover) + '" alt="' + hou_esc(hou_item.n) + '"></div>';
      }).join("") + "</div>";
      return;
    }

    if (hou_conf.kind === "subsidy") {
      var hou_cards = hou_conf.items.map(function (hou_item, hou_i) {
        var hou_car = hou_cars_local[hou_i % hou_cars_local.length];
        return '<div class="hou_ah_sub_card"><h4>' + hou_esc(hou_item[0]) + "</h4><p>" + hou_esc(hou_item[1]) +
          '</p><span class="hou_ah_qiang">抢</span><img src="' + hou_cover(hou_car.hou_cover) + '" alt="' + hou_esc(hou_item[0]) + '"></div>';
      }).join("");
      var hou_brands = hou_conf.brands.map(function (hou_name) {
        return '<a href="car-list.html">' + hou_esc(hou_name) + "</a>";
      }).join("");
      hou_mount.innerHTML = '<div class="hou_ah_sub_row"><div class="hou_ah_sub_cards">' + hou_cards + '</div><div class="hou_ah_sub_brands">' + hou_brands + "</div></div>";
      return;
    }

    var hou_html = "";
    hou_conf.rows.forEach(function (hou_row) {
      hou_html += '<div class="hou_ah_brand_row"><div class="hou_ah_brand_label">' + hou_esc(hou_row[0]) + '</div><div class="hou_ah_brand_cells">';
      hou_row[1].forEach(function (hou_item) {
        var hou_name = hou_item[0];
        var hou_tag = hou_item[1];
        var hou_sub = hou_item[2];
        hou_html += '<div class="hou_ah_brand_cell"><strong>' + hou_esc(hou_name);
        if (hou_tag) {
          hou_html += '<span class="hou_ah_cell_tag">' + hou_esc(hou_tag) + "</span>";
        }
        hou_html += "</strong>";
        if (hou_sub) {
          hou_html += '<span class="hou_ah_cell_sub">' + hou_esc(hou_sub) + "</span>";
        } else if (hou_conf.links && hou_conf.links.length) {
          hou_html += '<div class="hou_ah_cell_links">' + hou_conf.links.map(function (hou_link) {
            return '<a href="car-list.html">' + hou_esc(hou_link) + "</a>";
          }).join("") + "</div>";
        }
        hou_html += "</div>";
      });
      hou_html += "</div></div>";
    });
    hou_mount.innerHTML = hou_html;
  }

  function hou_render_thumbs() {
    var hou_mount = document.getElementById("hou_pick_thumbs");
    if (!hou_mount) {
      return;
    }
    var hou_cars_local = hou_pick_cars();
    hou_mount.innerHTML = HOU_PICK_THUMBS.map(function (hou_name, hou_i) {
      var hou_car = hou_cars_local[hou_i % hou_cars_local.length];
      var hou_src = "images/hou_thumb_" + String(hou_i + 1).padStart(2, "0") + ".png";
      return '<a class="hou_ah_thumb" href="car-detail.html?id=' + hou_esc(hou_car.hou_id) + '"><img src="' + hou_src + '" alt="' + hou_esc(hou_name) + '">' + hou_esc(hou_name) + "</a>";
    }).join("");
  }

  function hou_render_top_hot(hou_key) {
    var hou_mount = document.getElementById("hou_top_hot");
    if (!hou_mount) {
      return;
    }
    if (hou_key === "offer") {
      hou_mount.innerHTML = HOU_TOP_HOT.offer.map(function (hou_item) {
        return (
          '<div class="hou_ah_hot_offer"><div><h4>' + hou_esc(hou_item.t) + "</h4><p>" + hou_esc(hou_item.d) + "</p>" +
          '<button type="button">' + hou_esc(hou_item.b) + '</button></div><img src="' + hou_cover(hou_item.img) + '" alt=""></div>'
        );
      }).join("");
      return;
    }
    if (hou_key === "newcar") {
      hou_mount.innerHTML = HOU_TOP_HOT.newcar.map(function (hou_item) {
        return (
          '<div class="hou_ah_hot_new"><div class="hou_ah_hot_new_info"><span class="hou_ah_hot_date">' + hou_esc(hou_item.date) + "</span>" +
          '<span class="hou_ah_hot_tag">' + hou_esc(hou_item.tag) + "</span><h4>" + hou_esc(hou_item.t) + "</h4><p>" + hou_esc(hou_item.p) + "</p></div>" +
          '<img src="' + hou_cover(hou_item.img) + '" alt=""></div>'
        );
      }).join("");
      return;
    }
    hou_mount.innerHTML = '<ul class="hou_ah_hot_list">' + HOU_TOP_HOT.hot.map(function (hou_item, hou_i) {
      return '<li><span class="hou_ah_hot_no">' + (hou_i + 1) + '</span><span class="hou_ah_hot_title">' + hou_esc(hou_item[0]) + '</span><span class="hou_ah_hot_val">' + hou_esc(hou_item[1]) + "</span></li>";
    }).join("") + "</ul>";
  }

  function hou_render_selects() {
    var hou_brand_select = document.getElementById("hou_ah_brand_select");
    var hou_series_select = document.getElementById("hou_ah_series_select");
    if (!hou_brand_select || !hou_series_select) {
      return;
    }
    var hou_map = {};
    hou_pick_cars().forEach(function (hou_car) {
      if (!hou_map[hou_car.hou_brand]) {
        hou_map[hou_car.hou_brand] = [];
      }
      hou_map[hou_car.hou_brand].push(hou_car.hou_series);
    });
    var hou_html = '<option value="">请选择品牌 / 车系</option>';
    Object.keys(hou_map).forEach(function (hou_brand) {
      hou_html += '<option value="' + hou_esc(hou_brand) + '">' + hou_esc(hou_brand) + "</option>";
    });
    hou_brand_select.innerHTML = hou_html;
    hou_brand_select.addEventListener("change", function () {
      var hou_list = hou_map[hou_brand_select.value] || [];
      var hou_opt = '<option value="">请选择车型（可不选）</option>';
      hou_list.forEach(function (hou_series) {
        hou_opt += '<option value="' + hou_esc(hou_series) + '">' + hou_esc(hou_series) + "</option>";
      });
      hou_series_select.innerHTML = hou_opt;
    });
  }

  function hou_render_focus() {
    var hou_mount = document.getElementById("hou_focus_cols");
    if (!hou_mount) {
      return;
    }
    var hou_titles = hou_articles.length
      ? hou_articles.map(function (hou_article) { return hou_article.hou_title; })
      : [
          "11月新能源销量出炉 比亚迪继续领跑", "全新蔚来ES7预售 35.8万起", "坦克300新版本上市 售19.98万起",
          "宝马3系中期改款谍照曝光", "小鹏G6城市NGP推送 覆盖更多城市", "理想L7第20万辆下线",
          "本田CR-V混动版到店 油耗5L", "奥迪A4L终端优惠加大", "奔驰C级纯电版路试谍照",
          "问界M7大定突破 交付提速", "星越L新增车型 售13.72万", "轩逸经典改款上市 7.99万起"
        ];
    var hou_html = "";
    hou_titles.slice(0, 12).forEach(function (hou_title) {
      hou_html += '<a href="article-list.html">' + hou_esc(hou_title) + "</a>";
    });
    hou_mount.innerHTML = hou_html;
  }

  function hou_render_ads() {
    var hou_mount = document.getElementById("hou_ad_strip");
    if (!hou_mount) {
      return;
    }
    var hou_ads = [
      { img: "hou_car_02.jpg", t: "宋Pro新能源 终身保修", c: "立即询价" },
      { img: "hou_car_01.jpg", t: "红旗天工07 置换享补贴", c: "立即询价" },
      { img: "hou_car_11.jpg", t: "风神L7 云T7 享换新补贴", c: "立即询价" },
      { img: "hou_car_14.jpg", t: "大众ID.ERA 5S 优惠来袭", c: "立即询价" }
    ];
    var hou_html = "";
    hou_ads.forEach(function (hou_ad) {
      hou_html += '<a class="hou_ah_ad_card" href="car-list.html"><img src="' + hou_cover(hou_ad.img) + '" alt="' + hou_esc(hou_ad.t) + '"><h4>' + hou_esc(hou_ad.t) + "</h4><button type=\"button\">" + hou_esc(hou_ad.c) + "</button></a>";
    });
    hou_mount.innerHTML = hou_html;
  }

  function hou_video_card_html(hou_item, hou_index) {
    var hou_car = hou_pick_cars()[hou_index % hou_pick_cars().length];
    return (
      '<a class="hou_ah_video_card" href="article-list.html">' +
      '<div class="hou_ah_cover"><img src="' + hou_cover(hou_car.hou_cover) + '" alt="' + hou_esc(hou_item.t) + '"><span class="hou_ah_play">▶</span><span class="hou_ah_duration">' + hou_esc(hou_item.d) + "</span></div>" +
      "<h4>" + hou_esc(hou_item.t) + "</h4><span class=\"hou_ah_meta\">" + hou_esc(hou_item.a || hou_item.v) + "</span></a>"
    );
  }

  function hou_render_mcn(hou_offset) {
    var hou_list = hou_rotate(HOU_MCN, hou_offset || 0);
    var hou_m1 = document.getElementById("hou_mcn_grid");
    var hou_m2 = document.getElementById("hou_mcn_grid2");
    if (hou_m1) {
      hou_m1.innerHTML = hou_list.slice(0, 4).map(function (hou_item, hou_i) { return hou_video_card_html(hou_item, hou_i + (hou_offset || 0)); }).join("");
    }
    if (hou_m2) {
      hou_m2.innerHTML = hou_list.slice(4, 8).map(function (hou_item, hou_i) { return hou_video_card_html(hou_item, hou_i + 4 + (hou_offset || 0)); }).join("");
    }
  }

  function hou_render_live() {
    var hou_mount = document.getElementById("hou_live_grid");
    if (!hou_mount) {
      return;
    }
    hou_mount.innerHTML = HOU_LIVE.map(function (hou_item, hou_i) {
      var hou_car = hou_pick_cars()[hou_i % hou_pick_cars().length];
      return (
        '<a class="hou_ah_video_card hou_ah_live_card" href="article-list.html"><div class="hou_ah_cover">' +
        '<img src="' + hou_cover(hou_car.hou_cover) + '" alt="' + hou_esc(hou_item.t) + '">' +
        '<span class="hou_ah_live_badge">直播</span><span class="hou_ah_live_views">' + hou_esc(hou_item.v) + "</span></div><h4>" + hou_esc(hou_item.t) + "</h4></a>"
      );
    }).join("");
  }

  function hou_render_videos(hou_tab) {
    var hou_keys = ["latest", "newcar", "smart", "review", "guide", "offroad", "culture"];
    var hou_index = hou_tab || 0;
    var hou_list = HOU_VIDEO_TABS[hou_keys[hou_index]] || HOU_VIDEO_TABS.latest;
    var hou_mount = document.getElementById("hou_video_grid");
    var hou_rank = document.getElementById("hou_video_rank");
    if (hou_mount) {
      hou_mount.innerHTML = hou_list.map(function (hou_item, hou_i) {
        return hou_video_card_html(hou_item, hou_i + hou_index * 6);
      }).join("");
    }
    if (hou_rank) {
      var hou_all = [];
      hou_keys.forEach(function (hou_key) {
        hou_all = hou_all.concat(HOU_VIDEO_TABS[hou_key]);
      });
      var hou_views = ["12.8万", "11.2万", "9.6万", "8.9万", "7.6万", "6.8万", "5.9万", "5.1万", "4.3万", "3.8万"];
      hou_rank.innerHTML = hou_all.slice(0, 10).map(function (hou_item, hou_i) {
        return '<li><span class="hou_ah_rank_no">' + (hou_i + 1) + '</span><span class="hou_ah_rank_name">' + hou_esc(hou_item.t) + '</span><span class="hou_ah_rank_val">' + hou_views[hou_i] + "</span></li>";
      }).join("");
    }
  }

  function hou_render_articles(hou_tab) {
    var hou_keys = ["latest", "guide", "review", "news", "use", "culture", "travel", "tech", "race", "creator", "energy", "industry"];
    var hou_index = hou_tab || 0;
    var hou_list = HOU_ARTICLE_TABS[hou_keys[hou_index]] || HOU_ARTICLE_TABS.latest;
    var hou_cars_local = hou_pick_cars();
    var hou_mount = document.getElementById("hou_article_grid");
    var hou_rank = document.getElementById("hou_article_rank");
    if (hou_mount) {
      hou_mount.innerHTML = hou_list.map(function (hou_item, hou_i) {
        var hou_seq = hou_index * 6 + hou_i;
        var hou_car = hou_cars_local[hou_seq % hou_cars_local.length];
        var hou_id = (hou_seq % 20) + 1;
        return (
          '<a class="hou_ah_article_card" href="article-detail.html?id=' + hou_id + '"><div class="hou_ah_cover">' +
          '<img src="' + hou_cover(hou_car.hou_cover) + '" alt="' + hou_esc(hou_item.t) + '"></div><h4>' + hou_esc(hou_item.t) +
          "</h4><p>" + hou_esc(hou_item.a) + "</p></a>"
        );
      }).join("");
    }
    if (hou_rank) {
      var hou_all = [];
      hou_keys.forEach(function (hou_key) {
        hou_all = hou_all.concat(HOU_ARTICLE_TABS[hou_key] || []);
      });
      hou_rank.innerHTML = hou_all.slice(0, 10).map(function (hou_item, hou_i) {
        return '<li><span class="hou_ah_rank_no">' + (hou_i + 1) + '</span><span class="hou_ah_rank_name">' + hou_esc(hou_item.t) + "</span></li>";
      }).join("");
    }
  }

  var HOU_ARTICLE_TABS = {
    latest: [
      { t: "覆盖全国超1600个区县 蔚来10000座充换电站达成！", a: "车闻" },
      { t: "“两连降”之后 12月10日24时国内油价不作调整", a: "车闻" },
      { t: "每延期一天交付即赠送一天免费闪充权益 腾势N8延期交付补偿权益", a: "车闻" },
      { t: "传奇飞行员博格丹珠海航展猛士展台：“空中大师”对话“越野大师”", a: "梁海文" },
      { t: "焕新价18.98万 北京越野BJ40增程激光雷达版上市 综合续航1300km", a: "车闻" },
      { t: "理想MEGA配21.4英寸大屏，全家出行再也没人喊无聊了", a: "理想汽车" }
    ],
    guide: [
      { t: "9.98万的红旗H5是不是坑？我把星瑞、轩逸拉出来逐项比了一遍", a: "周翱" },
      { t: "9万多买星舰7，本想买个入门版，没想到配置更高的还便宜6000元", a: "周翱" },
      { t: "9万多买SUV，本以为要处处将就，星舰7车主的体验却不一样", a: "周翱" },
      { t: "10.68万的天籁，一年油费保险保养要花多少？", a: "周翱" },
      { t: "20万预算 极氪MIX和特斯拉Model Y怎么选？", a: "周翱" },
      { t: "车价预算13万 紧凑型和中型纯电SUV到底差在哪", a: "周翱" }
    ],
    review: [
      { t: "20万级大五座旗舰又来一位！吉利星越L PLUS静态体验", a: "之家试车" },
      { t: "EA211 增程器+Momenta R7能乱杀吗？试驾上汽大众ID.ERA 8X", a: "之家试车" },
      { t: "一台SUV，凭什么成了鸿蒙智行里“最运动”的车？", a: "之家试车" },
      { t: "试驾荣威家越07 配置给足还有高阶驾驶辅助", a: "之家试车" },
      { t: "华系旗舰又一员 试驾奕境X9", a: "之家试车" },
      { t: "补齐原有短板 试驾一汽-大众 ID. AURA T6", a: "之家试车" }
    ],
    use: [
      { t: "快乐平安过大年 春节用车小贴士", a: "罗奥雨" },
      { t: "主打一个日常好陪伴 30天上手比亚迪秦L", a: "王子平" },
      { t: "米其林竞驰5好用吗？有什么特性呢？", a: "张立祥" },
      { t: "上汽奥迪Q6 30天用车体验 儿童节自驾游", a: "周翱" },
      { t: "摆脱充电续航焦虑 春节充电攻略来喽", a: "张岳男" },
      { t: "开启出行全新篇章", a: "品质座驾" }
    ],
    culture: [
      { t: "一图看懂2026都灵车展 | 展位地图、参展车型与试驾信息全收录", a: "吴沛哲" },
      { t: "2026都灵车展有哪些不能错过？这份亮点清单为你划重点", a: "吴沛哲" },
      { t: "金蛇狂舞 盘点汽车世界的“蛇”之力量", a: "庞坤" },
      { t: "一点东京改装车展的小感想", a: "张立祥" },
      { t: "逆时光-汽红旗CA770修复 Vol.12（全剧终）", a: "郭松" },
      { t: "开启出行全新篇章", a: "品质座驾" }
    ],
    travel: [
      { t: "时隔50年逛军博 北京-大同另类游记(上)", a: "李昊鹏" },
      { t: "当地民众上街反战了？带爸妈日本自驾游", a: "李昊鹏" },
      { t: "队友不够接力来凑？川渝三地老友记", a: "李昊鹏" },
      { t: "探秘神秘核工程 带着爸妈游8D魔幻重庆", a: "李昊鹏" },
      { t: "日系在泰国不灵了？曼谷“自发光”游记", a: "李昊鹏" },
      { t: "崇礼滑雪+玩四驱车？2026最不搭噶游记", a: "李昊鹏" }
    ],
    tech: [
      { t: "“拆解”小米龙甲电池 拒绝速成的新势力是如何造电池的？", a: "冷晓阳" },
      { t: "奥迪OLED灯光技术演进：聊聊Q9上的第三代OLED", a: "冷晓阳" },
      { t: "400Wh/kg固态电池、自研碳化硅芯片，奇瑞前沿技术何时装车？", a: "冷晓阳" },
      { t: "理想汽车Livis Day收官 “具身智能”成技术新方向", a: "冷晓阳" },
      { t: "路线冲突真有那么大吗？主动悬架技术之争", a: "卫江鹏" },
      { t: "德系机皇“借鉴”日系技术？新宝马S58发动机技术解读", a: "唐朝" }
    ],
    race: [
      { t: "领跑全场 汽车之家红旗赛车队卫冕之路", a: "梁奇" },
      { t: "五战五胜 红旗赛车队获得CEC年度总冠军", a: "梁奇" },
      { t: "四冠到手 汽车之家红旗赛车队CEC夺冠", a: "梁奇" },
      { t: "有得有失 领克03+ TCR运动杯冠亚带回", a: "梁奇" },
      { t: "逆境翻盘 红旗赛车队CEC鄂尔多斯夺冠", a: "梁奇" },
      { t: "配置堪比GT4赛车？伊兰特NCDP统规赛", a: "梁奇" }
    ],
    creator: [
      { t: "抱紧华为仍在亏损，江淮转型“咬紧牙关”", a: "车壹条" },
      { t: "智驾凭什么不能收费？", a: "马路咖啡in" },
      { t: "海狮08纯电版自驾九寨沟，往返900km，体验如何？", a: "一同选车" },
      { t: "换电站4346座、充电站5654座，蔚来万座补能网络释放了哪些信号？", a: "鑫仔撩车" },
      { t: "吉利银河11月销近16.34万辆 零跑交付超11.18万辆", a: "车坛显眼包" },
      { t: "15万级混动SUV怎么挑？吉利星越L PLUS与丰田RAV4荣放一起聊聊！", a: "玩车日记" }
    ],
    energy: [
      { t: "覆盖全国超1600个区县 蔚来10000座充换电站达成！", a: "车闻" },
      { t: "每延期一天交付即赠送一天免费闪充权益 腾势N8延期交付补偿权益", a: "车闻" },
      { t: "全球限量3台 firefly萤火虫限量版将于12月11日亮相", a: "车闻" },
      { t: "焕新价18.98万 北京越野BJ40增程激光雷达版上市 综合续航1300km", a: "车闻" },
      { t: "已开启预订 乾崑智驾+鸿蒙座舱 华境S五座版将于12月18日上市", a: "车闻" },
      { t: "涉及座舱舒享/安全智控等 尊界V800/V680开启OTA升级", a: "车闻" }
    ],
    industry: [
      { t: "阿维塔王金海：与华为共创的T09，在50万级旗舰SUV中技术密度最高", a: "高宇航" },
      { t: "即将完成300万台交付，关久旸：吉利银河的发展远不止“快”", a: "张宇喆" },
      { t: "从追赶中国速度到重塑豪华价值，张明霞：奔驰坚持“守正出奇”", a: "彭斐" },
      { t: "皮卡市场竞争加剧，吉利雷达王孟杰：拒绝价格战，做深垂类需求", a: "张宇喆" },
      { t: "四年一换代是健康节奏，长城汽车魏建军：信任一旦失去很难重建", a: "彭斐" },
      { t: "不止无人物流车，张大伟：上汽大通拥有无人物流全局运力调度能力", a: "张宇喆" }
    ]
  };
  HOU_ARTICLE_TABS.news = HOU_ARTICLE_TABS.latest;

  function HOU_FOCUS_FALLBACK_ARTICLES() {
    var hou_titles = [
      "11月新能源销量出炉 比亚迪继续领跑", "全新蔚来ES7预售 35.8万起", "坦克300新版本上市 售19.98万起",
      "宝马3系中期改款谍照曝光", "小鹏G6城市NGP推送 覆盖更多城市", "理想L7第20万辆下线",
      "本田CR-V混动版到店 油耗5L", "奥迪A4L终端优惠加大", "奔驰C级纯电版路试谍照",
      "问界M7大定突破 交付提速", "星越L新增车型 售13.72万", "轩逸经典改款上市 7.99万起"
    ];
    return hou_titles.map(function (hou_title, hou_i) {
      var hou_car = HOU_FALLBACK_CARS[hou_i % HOU_FALLBACK_CARS.length];
      return { hou_id: hou_i + 1, hou_title: hou_title, hou_cover: hou_car.hou_cover, hou_category: "车闻", hou_view_count: 12000 + hou_i * 800 };
    });
  }

  function hou_render_forum(hou_tab) {
    var hou_keys = ["hot", "energy", "model", "suv"];
    var hou_index = hou_tab || 0;
    var hou_list = HOU_FORUM_TABS[hou_keys[hou_index]] || HOU_FORUM_TABS.hot;
    var hou_big = document.getElementById("hou_forum_big");
    var hou_posts = document.getElementById("hou_forum_posts");
    var hou_owner = document.getElementById("hou_forum_owner");
    var hou_cars_local = hou_pick_cars();
    if (hou_big) {
      hou_big.innerHTML = hou_list.map(function (hou_item, hou_i) {
        var hou_car = hou_cars_local[(hou_index * 3 + hou_i) % hou_cars_local.length];
        return (
          '<a class="hou_ah_forum_big" href="article-list.html"><img src="' + hou_cover(hou_car.hou_cover) + '" alt="' + hou_esc(hou_item.t) + '">' +
          (hou_item.b ? '<span class="hou_ah_forum_badge">' + hou_esc(hou_item.b) + "</span>" : "") +
          '<div class="hou_ah_forum_cap"><h4>' + hou_esc(hou_item.t) + "</h4><p>" + hou_esc(hou_item.a) + "</p></div></a>"
        );
      }).join("");
    }
    if (hou_posts) {
      hou_posts.innerHTML = HOU_FORUM_POSTS.map(function (hou_item, hou_i) {
        var hou_car = hou_cars_local[(hou_i + 6) % hou_cars_local.length];
        return (
          '<div class="hou_ah_post_col"><a class="hou_ah_post_head" href="article-list.html"><img src="' + hou_cover(hou_car.hou_cover) + '" alt="">' +
          "<div><h4>" + hou_esc(hou_item.t) + "</h4><p>" + hou_esc(hou_item.a) + "</p></div></a><ul>" +
          hou_item.bullets.map(function (hou_b) { return '<li><a href="article-list.html">' + hou_esc(hou_b) + "</a></li>"; }).join("") +
          "</ul></div>"
        );
      }).join("");
    }
    if (hou_owner) {
      hou_owner.innerHTML = HOU_OWNER_PRICES.map(function (hou_item, hou_i) {
        var hou_car = hou_cars_local[(hou_i + 2) % hou_cars_local.length];
        return '<li><img src="' + hou_cover(hou_car.hou_cover) + '" alt=""><div><p>' + hou_esc(hou_item.n) + "</p><strong>" + hou_esc(hou_item.p) + "</strong></div></li>";
      }).join("");
    }
  }

  var HOU_KOUBEI_TABS = {
    hot: [
      { s: "4.50", car: "ID.AURA T6", c: 576, u: "乌鲁木齐车友6026542", v: "2026款 660 Max 激光雷达版", st: "4.57", img: "05", id: 6, txt: "提大众ID.AURA T6有段时间了，不吹不黑，分享一波普通家庭的真实用车感受，给正在观望的朋友一个参考。先说最打动我的德系底盘质感，真的是同价位很能打的存在。日常市区通勤、过减速带和坑洼..." },
      { s: "4.50", car: "海狮08", c: 380, u: "wangbb520", v: "2026款 EV 800KM 6座 四驱旗舰型", st: "4.71", img: "02", id: 11, txt: "从今年比亚迪发布闪充技术后就一直关注他们的新车，以前的元plus在市区上下班使用非常出色，但如果需要长途旅行的话，就容易产生补能焦虑，而且随着孩子长大后，空间也显得有点局促了。海狮08..." },
      { s: "4.47", car: "钛7", c: 3430, u: "中山车友1345993", v: "2026款 EV 675KM 后驱闪充版", st: "4.86", img: "09", id: 9, txt: "买钛7主要就是为了家里人坐得舒服，最满意的是空间，接孩子周末带父母吃饭，大家坐进去不用互相迁就，东西多了也能往车里放，一家人出门比以前从容不少。" }
    ],
    energy: [
      { s: "4.50", car: "ID.AURA T6", c: 577, u: "aaa37ngcq54", v: "2026款 660 Max 激光雷达版", st: "5.00", img: "05", id: 6, txt: "不知不觉我的大众ID.6已经跑了3500公里！专门跑了一趟大连到沈阳的长途自驾，好好感受了一把它的实力。十月末气温已经凉下来，高速保持110-120巡航，满电实际跑出大约397公里，这个续航表现..." },
      { s: "4.50", car: "海狮08", c: 380, u: "广州车友9285283", v: "2026款 EV 900KM 5座 尊荣型", st: "4.71", img: "02", id: 11, txt: "海狮08后驱提车记：这是我人生第一次买纯电，我为什么最终选了它关注海狮08不是一天两天了，从发布9.2，看实车到试驾，前前后后跑了两趟4S店，9.8下定。家里本来有油车，这次是专门添一台纯..." },
      { s: "4.47", car: "钛7", c: 3430, u: "中山车友1345993", v: "2026款 EV 675KM 后驱闪充版", st: "4.86", img: "09", id: 9, txt: "买钛7主要就是为了家里人坐得舒服，最满意的是空间，接孩子周末带父母吃饭，大家坐进去不用互相迁就，东西多了也能往车里放，一家人出门比以前从容不少。" }
    ],
    sedan: [
      { s: "4.40", car: "MG 07", c: 915, u: "只欧树人", v: "2026款 纯电 610 激光雷达版", st: "5.00", img: "03", id: 5, txt: "第一眼看到这外观确实爱上了，属于不是跑车行列千篇一律的外观了，有自己的小心思设计，感受到空间的大小都是相当满意，较于前油车车主而言这操控体验已经可以算是质的飞跃了，智驾在白..." },
      { s: "4.56", car: "方程S", c: 414, u: "法师爱的颠三倒四", v: "2026款 900KM云辇M后驱版", st: "4.86", img: "06", id: 2, txt: "最满意的是它给人的整体感觉，停好车我会回头看一眼。接孩子放学，有家长凑上来问这是什么车，说没想到现在国产车有这个质感。日常代步安静省心，堵车走走停停也不烦人，这点比我预期的好。" },
      { s: "4.55", car: "星愿", c: 2574, u: "时间是吧双刃剑", v: "2026款 480km 探索版", st: "5.00", img: "01", id: 1, txt: "这车开下来，最先让我点头的是模样耐看、便顺顺手，进货摆摊都不耽误，往后日常花钱也省。我本来对小车没抱太高期待，真用了这段时间才发现，它在好开好停和能装之间平衡得不错，属于越用越..." }
    ],
    suv: [
      { s: "4.50", car: "ID.AURA T6", c: 576, u: "aaa37ngcq54", v: "2026款 660 Max 激光雷达版", st: "5.00", img: "05", id: 6, txt: "不知不觉我的大众ID.6已经跑了3500公里！专门跑了一趟大连到沈阳的长途自驾，好好感受了一把它的实力。十月末气温已经凉下来，高速保持110-120巡航，满电实际跑出大约397公里，这个续航表现..." },
      { s: "4.50", car: "海狮08", c: 380, u: "广州车友9285283", v: "2026款 EV 900KM 5座 尊荣型", st: "4.71", img: "02", id: 11, txt: "海狮08后驱提车记：这是我人生第一次买纯电，我为什么最终选了它关注海狮08不是一天两天了，从发布9.2，看实车到试驾，前前后后跑了两趟4S店，9.8下定。家里本来有油车，这次是专门添一台纯..." },
      { s: "4.47", car: "钛7", c: 3430, u: "中山车友1345993", v: "2026款 EV 675KM 后驱闪充版", st: "4.86", img: "09", id: 9, txt: "买钛7主要就是为了家里人坐得舒服，最满意的是空间，接孩子周末带父母吃饭，大家坐进去不用互相迁就，东西多了也能往车里放，一家人出门比以前从容不少。" }
    ],
    mpv: [
      { s: "4.58", car: "赛那SIENNA", c: 622, u: "还是爷爷给力", v: "2027款 2.5L 双擎四驱臻享版", st: "4.71", img: "04", id: 17, txt: "提车那会儿开回小区，邻居围着看了两圈，还问这台赛那SIENNA落地多少，问是不是四十多万，我说三十二万六他们都不太信，我妈坐进第二排第一句好像都是这椅子能躺，比她想的舒服。周末一家人出..." },
      { s: "4.59", car: "岚图梦想家", c: 1987, u: "李拜天啊啊啊啊", v: "2026款 梦想家9 PHEV Ultra+", st: "4.71", img: "09", id: 9, txt: "当时直接选择Ultra+就是为了到位，在经过一些路况较差的道路时，车内并没有感觉到明显的震动。华为智驾长途驾驶很安心，开了很久也不会感到疲劳，三个座位都有通风和按摩功能，爷爷坐在..." },
      { s: "4.51", car: "极氪009", c: 438, u: "太太太好了", v: "2026款 七座Ultra+齐家版", st: "4.86", img: "04", id: 4, txt: "这台车最让我惊艳的，绝对是把舒适和安静做到了极致。以前开SUV，高速上风噪胎噪加上孩子闹腾，一趟下来脑瓜子嗡嗡的。后来朋友推荐我买MPV，我对比了很久，最后换了009，关上车门，车里车..." }
    ]
  };

  var HOU_CARLIB_ITEMS = [
    { d: "新世代双肾格栅", n: "宝马3系", img: "06", id: 13 },
    { d: "可变空间露营能手", n: "小米澎程N90", img: "02", id: 11 },
    { d: "十万价位实力轿跑", n: "MG 07", img: "03", id: 5 },
    { d: "图灵VLA二代", n: "小鹏 MONA L05", img: "01", id: 11 },
    { d: "十万级大六座颜值标杆", n: "星光L", img: "10", id: 8 },
    { d: "城野兼顾硬朗线条", n: "传祺越7", img: "09", id: 4 }
  ];

  function hou_car_card_html(hou_car, hou_tag) {
    return (
      '<a class="hou_ah_car_card" href="car-detail.html?id=' + hou_esc(hou_car.hou_id) + '" data-hou-car="' + hou_esc(hou_car.hou_id) + '">' +
      '<div class="hou_ah_cover"><img src="' + hou_cover(hou_car.hou_cover) + '" alt="' + hou_esc(hou_car_name(hou_car)) + '"></div>' +
      "<h4>" + hou_esc(hou_car_name(hou_car)) + "</h4><p>" + hou_esc(hou_money(hou_car.hou_price)) + (hou_tag ? " · " + hou_esc(hou_tag) : "") + "</p></a>"
    );
  }

  function hou_render_carlib() {
    var hou_mount = document.getElementById("hou_carlib_grid");
    if (hou_mount) {
      hou_mount.innerHTML = HOU_CARLIB_ITEMS.map(function (hou_item) {
        return (
          '<a class="hou_ah_carlib_card" href="car-detail.html?id=' + hou_item.id + '" data-hou-car="' + hou_item.id + '">' +
          '<div class="hou_ah_carlib_img"><img src="images/hou_thumb_' + hou_item.img + '.png" alt="' + hou_esc(hou_item.n) + '"></div>' +
          "<p>" + hou_esc(hou_item.d) + " <strong>" + hou_esc(hou_item.n) + "</strong></p></a>"
        );
      }).join("");
    }
    hou_bind_car_history();
  }

  function hou_render_sales(hou_offset) {
    var hou_rank = document.getElementById("hou_sales_rank");
    if (!hou_rank) {
      return;
    }
    var hou_list = hou_pick_cars().slice().sort(function (a, b) {
      return (b.hou_view_count || 0) - (a.hou_view_count || 0);
    });
    hou_rank.innerHTML = hou_rotate(hou_list, hou_offset || 0).slice(0, 10).map(function (hou_car, hou_i) {
      var hou_count = ((hou_car.hou_view_count || 0) / 10000).toFixed(1);
      return '<li><span class="hou_ah_rank_no">' + (hou_i + 1) + '</span><span class="hou_ah_rank_name">' + hou_esc(hou_car_name(hou_car)) + '</span><span class="hou_ah_rank_val">' + hou_count + "万</span></li>";
    }).join("");
  }

  function hou_render_koubei(hou_offset) {
    var hou_mount = document.getElementById("hou_koubei_grid");
    var hou_rank = document.getElementById("hou_koubei_rank");
    var hou_keys = ["hot", "energy", "sedan", "suv", "mpv"];
    var hou_index = hou_offset || 0;
    var hou_list = HOU_KOUBEI_TABS[hou_keys[hou_index]] || HOU_KOUBEI_TABS.hot;
    if (hou_mount) {
      hou_mount.innerHTML = hou_list.map(function (hou_item) {
        return (
          '<a class="hou_ah_koubei_card" href="car-detail.html?id=' + hou_item.id + '">' +
          '<div class="hou_ah_kb_top"><span class="hou_ah_kb_score">' + hou_item.s + '<small>分</small></span>' +
          '<span class="hou_ah_kb_all">全部评分 &gt;</span><img src="images/hou_thumb_' + hou_item.img + '.png" alt="' + hou_esc(hou_item.car) + '"></div>' +
          '<div class="hou_ah_kb_name">' + hou_esc(hou_item.car) + '</div><div class="hou_ah_kb_count">共' + hou_item.c + '篇口碑</div>' +
          '<div class="hou_ah_kb_user"><i></i>' + hou_esc(hou_item.u) + '</div>' +
          '<div class="hou_ah_kb_ver">' + hou_esc(hou_item.v) + '</div>' +
          '<div class="hou_ah_kb_stars">★★★★★<b>' + hou_item.st + "</b></div>" +
          '<p class="hou_ah_kb_text">' + hou_esc(hou_item.txt) + "</p></a>"
        );
      }).join("");
    }
    if (hou_rank) {
      var hou_all = [];
      hou_keys.forEach(function (hou_key) {
        hou_all = hou_all.concat(HOU_KOUBEI_TABS[hou_key] || []);
      });
      hou_rank.innerHTML = hou_all.slice(0, 10).map(function (hou_item, hou_i) {
        return '<li><span class="hou_ah_rank_no">' + (hou_i + 1) + '</span><span class="hou_ah_rank_name">' + hou_esc(hou_item.car) + "口碑</span><span class=\"hou_ah_rank_val\">" + hou_item.s + "</span></li>";
      }).join("");
    }
  }

  function hou_render_offers() {
    var hou_mount = document.getElementById("hou_offer_grid");
    if (hou_mount) {
      hou_mount.innerHTML = HOU_OFFER_CARDS.map(function (hou_item) {
        return (
          '<div class="hou_ah_offer_card">' +
            '<div class="hou_ah_offer_top"><h4>' + hou_esc(hou_item.t) + '</h4><img src="' + hou_cover(hou_item.img) + '" alt=""></div>' +
            '<p class="hou_ah_offer_dealer">' + hou_esc(hou_item.d) + '</p>' +
            '<div class="hou_ah_offer_btns">' +
              '<button class="hou_ah_offer_bid" type="button">获取底价</button>' +
              '<button class="hou_ah_offer_tel" type="button">' +
                '<svg viewBox="0 0 24 24" width="11" height="11" fill="currentColor" aria-hidden="true"><path d="M6.6 10.8a15.5 15.5 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.2.2 2.4.6 3.6.1.3 0 .7-.2 1l-2.3 2.2z"/></svg>' +
                hou_esc(hou_item.tel) +
              '</button>' +
            '</div>' +
          '</div>'
        );
      }).join("");
    }
    var hou_news = document.getElementById("hou_price_news");
    if (hou_news) {
      hou_news.innerHTML = HOU_PRICE_NEWS.map(function (hou_col) {
        return (
          '<div class="hou_ah_offer_news_col">' +
            '<div class="hou_ah_offer_news_feature">' +
              '<img src="' + hou_cover(hou_col.img) + '" alt="">' +
              '<div><a href="car-list.html">' + hou_esc(hou_col.t) + '</a>' +
              '<span>咨询电话：' + hou_esc(hou_col.tel) + '</span></div>' +
            '</div>' +
            '<div class="hou_ah_offer_news_links">' +
              hou_col.links.map(function (hou_text) {
                return '<a href="car-list.html">' + hou_esc(hou_text) + "</a>";
              }).join("") +
            '</div>' +
          '</div>'
        );
      }).join("");
    }
    var hou_sub = document.getElementById("hou_subsidy_grid");
    if (hou_sub) {
      hou_sub.innerHTML = HOU_SUBSIDY.map(function (hou_item, hou_i) {
        var hou_car = hou_pick_cars()[hou_i % hou_pick_cars().length];
        return '<div class="hou_ah_subsidy_card"><img src="' + hou_cover(hou_car.hou_cover) + '" alt=""><h4>' + hou_esc(hou_item.t) + "</h4><p>" + hou_esc(hou_item.p) + "</p></div>";
      }).join("");
    }
  }

  function hou_render_dealers() {
    var hou_promo = document.getElementById("hou_dealer_promo");
    if (hou_promo) {
      hou_promo.innerHTML = HOU_DEALER_PROMOS.map(function (hou_item) {
        return (
          '<div class="hou_ah_offer_promo_item"><img src="' + hou_cover(hou_item.img) + '" alt="">' +
            '<div><strong>' + hou_esc(hou_item.n) + '</strong><em>最高 <b>↓' + hou_esc(hou_item.drop) + '万</b></em></div>' +
          '</div>'
        );
      }).join("");
    }
    var hou_row = document.getElementById("hou_dealer_row");
    if (hou_row) {
      hou_row.innerHTML = HOU_DEALER_LOGOS.map(function (hou_item) {
        return (
          '<div class="hou_ah_dealer_logo">' +
            '<span class="hou_ah_dealer_logo_badge" style="color:' + hou_item.c + '">' + hou_esc(hou_item.b) + '</span>' +
            '<div class="hou_ah_dealer_logo_body">' +
              '<strong>' + hou_esc(hou_item.n) + '</strong>' +
              '<em>' + hou_esc(hou_item.p) + '</em>' +
              '<span>' + hou_esc(hou_item.tel) + '</span>' +
            '</div>' +
          '</div>'
        );
      }).join("");
    }
  }

  function hou_render_price_rank(hou_offset) {
    var hou_mount = document.getElementById("hou_price_rank");
    if (!hou_mount) {
      return;
    }
    var hou_list = hou_pick_cars();
    hou_mount.innerHTML = hou_rotate(hou_list, hou_offset || 0).slice(0, 8).map(function (hou_car, hou_i) {
      return '<li><span class="hou_ah_rank_no">' + (hou_i + 1) + '</span><span class="hou_ah_rank_name">' + hou_esc(hou_car_name(hou_car)) + '</span><span class="hou_ah_rank_val">降' + (1 + (hou_i % 4)) + ".2万</span></li>";
    }).join("");
  }

  function hou_render_side_lists() {
    var hou_brands = document.getElementById("hou_brand_side");
    if (hou_brands) {
      hou_brands.innerHTML = ["比亚迪", "特斯拉", "丰田", "本田", "大众", "吉利", "宝马", "奔驰"].map(function (hou_name) {
        return "<span><i></i>" + hou_esc(hou_name) + "</span>";
      }).join("");
    }
    var hou_good = document.getElementById("hou_goodcars");
    if (hou_good) {
      hou_good.innerHTML = ["汉EV 直降2万", "小鹏G6 限时礼", "理想L7 金融贴息", "问界M7 置换礼", "CR-V 到店礼"].map(function (hou_text) {
        return '<a href="car-list.html"><span>' + hou_esc(hou_text) + "</span><em>抢</em></a>";
      }).join("");
    }
  }

  function hou_render_used(hou_offset) {
    var hou_mount = document.getElementById("hou_used_grid");
    if (hou_mount) {
      hou_mount.innerHTML = hou_rotate(HOU_USED_CARS, hou_offset || 0).slice(0, 6).map(function (hou_item) {
        return (
          '<div class="hou_ah_used_card"><img src="' + hou_cover(hou_item.img) + '" alt=""><h4>' + hou_esc(hou_item.t) + "</h4>" +
          '<div class="hou_ah_used_meta">' + hou_esc(hou_item.y) + "<em>|</em>" + hou_esc(hou_item.km) + "</div>" +
          '<div class="hou_ah_used_price_row"><strong>' + hou_esc(hou_item.p) + "</strong><span>比新车省: <b>" + hou_esc(hou_item.s) + "</b></span>" +
          '<button type="button">砍价</button></div></div>'
        );
      }).join("");
    }
    var hou_brands = document.getElementById("hou_used_brands");
    if (hou_brands) {
      hou_brands.innerHTML = HOU_USED_BRANDS.map(function (hou_item) {
        return '<span><i style="color:' + hou_item[2] + '">' + hou_esc(hou_item[1]) + "</i>" + hou_esc(hou_item[0]) + "</span>";
      }).join("");
    }
    var hou_prices = document.getElementById("hou_used_prices");
    if (hou_prices) {
      hou_prices.innerHTML = HOU_USED_PRICES.map(function (hou_text) {
        return '<a href="car-list.html">' + hou_esc(hou_text) + "</a>";
      }).join("");
    }
    var hou_series = document.getElementById("hou_used_series");
    if (hou_series) {
      hou_series.innerHTML = HOU_USED_SERIES.map(function (hou_name) {
        return '<a href="car-list.html">' + hou_esc(hou_name) + "</a>";
      }).join("");
    }
  }

  function hou_render_club() {
    var hou_mount = document.getElementById("hou_club_grid");
    if (hou_mount) {
      hou_mount.innerHTML = HOU_CLUB.map(function (hou_name, hou_i) {
        var hou_car = hou_pick_cars()[hou_i % hou_pick_cars().length];
        return '<a class="hou_ah_club_card" href="article-list.html"><img src="' + hou_cover(hou_car.hou_cover) + '" alt=""><span>' + hou_esc(hou_name) + "</span></a>";
      }).join("");
    }
    var hou_act = document.getElementById("hou_activity_list");
    if (hou_act) {
      hou_act.innerHTML = ["周末海边自驾游招募", "车友会露营体验日", "新能源车主沙龙", "亲子工厂参观活动"].map(function (hou_text, hou_i) {
        var hou_car = hou_pick_cars()[(hou_i + 3) % hou_pick_cars().length];
        return '<a class="hou_ah_activity" href="article-list.html"><img src="' + hou_cover(hou_car.hou_cover) + '" alt=""><div><h4>' + hou_esc(hou_text) + "</h4><p>大连 · 12月" + (12 + hou_i) + "日 · 限30人</p></div></a>";
      }).join("");
    }
  }

  function hou_render_finance() {
    var hou_mount = document.getElementById("hou_finance_grid");
    if (hou_mount) {
      hou_mount.innerHTML = HOU_FINANCE_CARDS.map(function (hou_item) {
        return (
          '<div class="hou_ah_finance_card"><img src="' + hou_cover(hou_item.img) + '" alt=""><h4>' + hou_esc(hou_item.t) + "</h4>" +
          '<div class="hou_ah_finance_nums"><div><b>' + hou_esc(hou_item.down) + "</b><span>首付</span></div>" +
          "<div><b>" + hou_esc(hou_item.month) + "</b><span>月供</span></div>" +
          '<div><b class="is-term">' + hou_esc(hou_item.term) + "</b><span>期数</span></div></div></div>"
        );
      }).join("");
    }
    var hou_brands = document.getElementById("hou_fin_brands");
    if (hou_brands) {
      hou_brands.innerHTML = HOU_FIN_BRANDS.map(function (hou_item) {
        return '<span><i style="color:' + hou_item[2] + '">' + hou_esc(hou_item[1]) + "</i>" + hou_esc(hou_item[0]) + "</span>";
      }).join("");
    }
    var hou_prices = document.getElementById("hou_fin_prices");
    if (hou_prices) {
      hou_prices.innerHTML = HOU_FIN_PRICES.map(function (hou_text) {
        return '<a href="car-list.html"' + (hou_text === "更多" ? ' class="is-more"' : "") + ">" + hou_esc(hou_text) + "</a>";
      }).join("");
    }
    var hou_features = document.getElementById("hou_fin_features");
    if (hou_features) {
      hou_features.innerHTML = HOU_FIN_FEATURES.map(function (hou_text) {
        return '<a href="car-list.html"' + (hou_text === "更多" ? ' class="is-more"' : "") + ">" + hou_esc(hou_text) + "</a>";
      }).join("");
    }
  }

  function hou_render_four_rank() {
    var hou_mount = document.getElementById("hou_four_rank");
    if (!hou_mount) {
      return;
    }
    hou_mount.innerHTML = HOU_FOUR_RANK.map(function (hou_block) {
      var hou_items = hou_block.v.map(function (hou_item, hou_i) {
        return '<li><span class="hou_ah_rank_no">' + (hou_i + 1) + '</span><span class="hou_ah_rank_name">' + hou_esc(hou_item[0]) + '</span><span class="hou_ah_rank_val">' + hou_esc(hou_item[1]) + "</span></li>";
      }).join("");
      return '<div class="hou_ah_rank_box"><div class="hou_ah_rank_head"><h3>' + hou_esc(hou_block.t) + '</h3><a class="hou_ah_sec_more" href="car-list.html">更多 &gt;</a></div><ul class="hou_ah_rank_list">' + hou_items + "</ul></div>";
    }).join("");
  }

  function hou_bind_car_history() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-hou-car]"), function (hou_el) {
      if (hou_el.getAttribute("data-hou-bound")) {
        return;
      }
      hou_el.setAttribute("data-hou-bound", "1");
      hou_el.addEventListener("click", function () {
        var hou_id = hou_el.getAttribute("data-hou-car");
        var hou_car = hou_pick_cars().filter(function (hou_item) {
          return String(hou_item.hou_id) === String(hou_id);
        })[0];
        if (hou_car && window.hou_add_history) {
          window.hou_add_history(hou_car);
        }
      });
    });
  }

  /* ---------------- 交互 ---------------- */

  function hou_bind_tabs() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-hou-tabs]"), function (hou_group) {
      var hou_name = hou_group.getAttribute("data-hou-tabs");
      var hou_buttons = hou_group.querySelectorAll("button");
      Array.prototype.forEach.call(hou_buttons, function (hou_btn, hou_index) {
        hou_btn.addEventListener("click", function () {
          Array.prototype.forEach.call(hou_buttons, function (hou_b) {
            hou_b.classList.remove("is-active");
          });
          hou_btn.classList.add("is-active");
          hou_switch_group(hou_name, hou_index);
        });
      });
    });
  }

  function hou_switch_group(hou_name, hou_index) {
    var hou_offset = hou_index * 2;
    if (hou_name === "mcn") {
      hou_render_mcn(hou_offset);
    } else if (hou_name === "video") {
      hou_render_videos(hou_index);
    } else if (hou_name === "article") {
      hou_render_articles(hou_index);
    } else if (hou_name === "forum") {
      hou_render_forum(hou_index);
    } else if (hou_name === "carlib") {
      hou_render_carlib(hou_offset);
    } else if (hou_name === "sales") {
      hou_render_sales(hou_offset);
    } else if (hou_name === "koubei") {
      hou_render_koubei(hou_index);
    } else if (hou_name === "price") {
      hou_render_price_rank(hou_offset);
    } else if (hou_name === "used") {
      hou_render_used(hou_offset);
    } else if (hou_name === "tophot") {
      var hou_keys = ["hot", "offer", "newcar"];
      hou_render_top_hot(hou_keys[hou_index] || "hot");
    }
  }

  function hou_bind_pick() {
    Array.prototype.forEach.call(document.querySelectorAll(".hou_ah_pick_type"), function (hou_item) {
      hou_item.addEventListener("click", function () {
        Array.prototype.forEach.call(document.querySelectorAll(".hou_ah_pick_type"), function (hou_other) {
          hou_other.classList.remove("is-active");
        });
        hou_item.classList.add("is-active");
        hou_render_matrix();
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-newcar]"), function (hou_item) {
      hou_item.addEventListener("click", function () {
        Array.prototype.forEach.call(document.querySelectorAll("[data-newcar]"), function (hou_other) {
          hou_other.classList.remove("is-active");
        });
        hou_item.classList.add("is-active");
      });
    });
    var hou_buttons = document.querySelectorAll("#hou_ah_price_tabs button");
    Array.prototype.forEach.call(hou_buttons, function (hou_btn) {
      hou_btn.addEventListener("click", function () {
        Array.prototype.forEach.call(hou_buttons, function (hou_b) {
          hou_b.classList.remove("is-active");
        });
        hou_btn.classList.add("is-active");
        hou_render_matrix(hou_btn.getAttribute("data-range"));
      });
    });
    var hou_pick_btn = document.getElementById("hou_ah_pick_btn");
    if (hou_pick_btn) {
      hou_pick_btn.addEventListener("click", function () {
        var hou_brand = document.getElementById("hou_ah_brand_select").value;
        var hou_series = document.getElementById("hou_ah_series_select").value;
        var hou_url = "car-list.html";
        var hou_params = [];
        if (hou_brand) {
          hou_params.push("brand=" + encodeURIComponent(hou_brand));
        }
        if (hou_series) {
          hou_params.push("keyword=" + encodeURIComponent(hou_series));
        }
        if (hou_params.length) {
          hou_url += "?" + hou_params.join("&");
        }
        location.href = hou_url;
      });
    }
  }

  function hou_bind_search() {
    var hou_form = document.getElementById("hou_ah_search_form");
    if (!hou_form) {
      return;
    }
    hou_form.addEventListener("submit", function () {
      var hou_input = document.getElementById("hou_ah_search_input");
      var hou_keyword = hou_input ? hou_input.value.trim() : "";
      if (hou_keyword && window.hou_add_search) {
        window.hou_add_search(hou_keyword);
      }
    });
  }

  function hou_bind_backtop() {
    var hou_btn = document.getElementById("hou_ah_backtop");
    if (!hou_btn) {
      return;
    }
    window.addEventListener("scroll", function () {
      if (window.pageYOffset > 500) {
        hou_btn.classList.add("is-show");
      } else {
        hou_btn.classList.remove("is-show");
      }
    });
    hou_btn.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  function hou_bind_quick_ai() {
    var hou_btn = document.getElementById("hou_ah_quick_ai");
    if (!hou_btn) {
      return;
    }
    hou_btn.addEventListener("click", function () {
      var hou_toggle = document.getElementById("hou_chat_toggle");
      if (hou_toggle) {
        hou_toggle.click();
      }
    });
  }

  function hou_voice_result(hou_text) {
    var hou_box = document.getElementById("hou_ah_voice_result");
    if (hou_box) {
      hou_box.textContent = hou_text;
    }
  }

  function hou_bind_voice() {
    var hou_open = document.getElementById("hou_ah_voice_open");
    var hou_mask = document.getElementById("hou_ah_voice_mask");
    var hou_close = document.getElementById("hou_ah_voice_close");
    var hou_record = document.getElementById("hou_ah_voice_record");
    if (!hou_open || !hou_mask || !hou_record) {
      return;
    }
    hou_open.addEventListener("click", function () {
      hou_mask.classList.add("is-show");
      hou_voice_result("等待录音…");
    });
    if (hou_close) {
      hou_close.addEventListener("click", function () {
        hou_mask.classList.remove("is-show");
        hou_stop_voice();
      });
    }
    hou_record.addEventListener("click", function () {
      if (hou_voice_media && hou_voice_media.state === "recording") {
        hou_stop_voice();
        return;
      }
      hou_start_voice();
    });
  }

  function hou_start_voice() {
    var hou_record = document.getElementById("hou_ah_voice_record");
    if (!navigator.mediaDevices || !window.MediaRecorder) {
      hou_voice_result("当前浏览器不支持录音，请使用 Chrome / Edge 并允许麦克风权限。");
      return;
    }
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (hou_stream) {
      hou_voice_stream = hou_stream;
      hou_voice_chunks = [];
      hou_voice_media = new MediaRecorder(hou_stream);
      hou_voice_media.ondataavailable = function (hou_event) {
        if (hou_event.data && hou_event.data.size) {
          hou_voice_chunks.push(hou_event.data);
        }
      };
      hou_voice_media.onstop = function () {
        var hou_blob = new Blob(hou_voice_chunks, { type: hou_voice_media.mimeType || "audio/webm" });
        if (hou_voice_stream) {
          hou_voice_stream.getTracks().forEach(function (hou_track) { hou_track.stop(); });
        }
        hou_voice_result("正在识别语音并生成购车建议…");
        var hou_form_data = new FormData();
        hou_form_data.append("hou_audio", hou_blob, "hou_voice.webm");
        fetch(window.hou_supabase_url + "/functions/v1/hou-ai-voice-ask", {
          method: "POST",
          headers: {
            apikey: window.hou_supabase_key,
            Authorization: "Bearer " + (window.hou_get_token() || window.hou_supabase_key)
          },
          body: hou_form_data
        }).then(function (hou_res) {
          return hou_res.json();
        }).then(function (hou_json) {
          console.log("[hou-index] 语音提问返回", hou_json);
          if (hou_json && hou_json.code === 0 && hou_json.data) {
            hou_voice_result("识别内容：\n" + (hou_json.data.hou_text || "") + "\n\n购车建议：\n" + (hou_json.data.hou_reply || ""));
          } else {
            hou_voice_result((hou_json && hou_json.message) || "语音提问失败，请稍后再试。");
          }
        }).catch(function (hou_error) {
          console.error("[hou-index] 语音提问失败", hou_error);
          hou_voice_result("语音提问失败，请检查网络或 Edge Function 配置。");
        });
      };
      hou_voice_media.start();
      hou_record.classList.add("is-recording");
      hou_record.textContent = "结束录音";
      hou_voice_result("正在录音…再次点击按钮结束。");
    }).catch(function (hou_error) {
      console.error("[hou-index] 麦克风启动失败", hou_error);
      hou_voice_result("无法访问麦克风，请检查浏览器权限（需 localhost 访问）。");
    });
  }

  function hou_stop_voice() {
    var hou_record = document.getElementById("hou_ah_voice_record");
    if (hou_voice_media && hou_voice_media.state === "recording") {
      hou_voice_media.stop();
    }
    if (hou_record) {
      hou_record.classList.remove("is-recording");
      hou_record.textContent = "开始录音";
    }
  }

  function hou_init_particles() {
    var hou_canvas = document.getElementById("hou_ah_banner_canvas");
    if (!hou_canvas || !hou_canvas.getContext) {
      console.error("[hou-index] Canvas 不受支持，粒子背景未启动");
      return;
    }
    var hou_ctx = hou_canvas.getContext("2d");
    if (!hou_ctx) {
      console.error("[hou-index] 无法获取 Canvas 2D 上下文");
      return;
    }
    var hou_width = 0;
    var hou_height = 0;
    var hou_ratio = 1;
    var hou_dots = [];

    function hou_resize() {
      var hou_rect = hou_canvas.getBoundingClientRect();
      hou_width = hou_rect.width || 900;
      hou_height = hou_rect.height || 88;
      hou_ratio = Math.min(window.devicePixelRatio || 1, 2);
      hou_canvas.width = Math.floor(hou_width * hou_ratio);
      hou_canvas.height = Math.floor(hou_height * hou_ratio);
      hou_ctx.setTransform(hou_ratio, 0, 0, hou_ratio, 0, 0);
    }

    function hou_create_dots() {
      hou_dots = [];
      var hou_count = Math.max(24, Math.floor(hou_width / 22));
      for (var hou_i = 0; hou_i < hou_count; hou_i += 1) {
        hou_dots.push({
          x: Math.random() * hou_width,
          y: Math.random() * hou_height,
          r: Math.random() * 1.6 + 0.6,
          vy: Math.random() * 0.35 + 0.12,
          alpha: Math.random() * 0.5 + 0.25
        });
      }
    }

    function hou_draw() {
      hou_ctx.clearRect(0, 0, hou_width, hou_height);
      for (var hou_i = 0; hou_i < hou_dots.length; hou_i += 1) {
        var hou_dot = hou_dots[hou_i];
        hou_dot.y -= hou_dot.vy;
        if (hou_dot.y < -4) {
          hou_dot.y = hou_height + 4;
          hou_dot.x = Math.random() * hou_width;
        }
        hou_ctx.beginPath();
        hou_ctx.arc(hou_dot.x, hou_dot.y, hou_dot.r, 0, Math.PI * 2);
        hou_ctx.fillStyle = "rgba(255, 255, 255, " + hou_dot.alpha + ")";
        hou_ctx.fill();
      }
      requestAnimationFrame(hou_draw);
    }

    window.addEventListener("resize", function () {
      hou_resize();
      hou_create_dots();
    });
    hou_resize();
    hou_create_dots();
    hou_draw();
  }

  function hou_init_swiper() {
    if (typeof Swiper === "undefined") {
      return;
    }
    hou_focus_swiper = new Swiper("#hou_focus_swiper", {
      loop: true,
      autoplay: { delay: 4000, disableOnInteraction: false },
      pagination: { el: ".hou_ah_focus_pagination", clickable: true },
      speed: 600
    });
  }

  function hou_load_data() {
    var hou_promise_car = window.hou_select
      ? window.hou_select("hou_car", function (hou_q) { return hou_q.order("hou_id", { ascending: true }); }).catch(function (hou_error) {
          console.error("[hou-index] 车型数据加载失败，使用本地备用数据", hou_error);
          return [];
        })
      : Promise.resolve([]);
    var hou_promise_article = window.hou_select
      ? window.hou_select("hou_article", function (hou_q) { return hou_q.order("hou_id", { ascending: true }); }).catch(function (hou_error) {
          console.error("[hou-index] 资讯数据加载失败，使用本地备用数据", hou_error);
          return [];
        })
      : Promise.resolve([]);
    return Promise.all([hou_promise_car, hou_promise_article]).then(function (hou_result) {
      hou_cars = hou_result[0] && hou_result[0].length ? hou_result[0] : [];
      hou_articles = hou_result[1] && hou_result[1].length ? hou_result[1] : [];
      hou_render_all();
    });
  }

  function hou_render_all() {
    hou_render_matrix();
    hou_render_thumbs();
    hou_render_top_hot("hot");
    hou_render_selects();
    hou_render_focus();
    hou_render_ads();
    hou_render_mcn(0);
    hou_render_live();
    hou_render_videos(0);
    hou_render_articles(0);
    hou_render_forum(0);
    hou_render_carlib(0);
    hou_render_sales(0);
    hou_render_koubei(0);
    hou_render_offers();
    hou_render_dealers();
    hou_render_used(0);
    hou_render_club();
    hou_render_finance();
    hou_render_four_rank();
    hou_bind_car_history();
  }

  function hou_init() {
    hou_init_swiper();
    hou_init_particles();
    hou_bind_tabs();
    hou_bind_pick();
    hou_bind_search();
    hou_bind_backtop();
    hou_bind_quick_ai();
    hou_bind_voice();
    hou_load_data();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", hou_init);
  } else {
    hou_init();
  }
})();
