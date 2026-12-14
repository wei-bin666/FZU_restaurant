(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  } else {
    root.DishData = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const STORAGE_KEY = "fzu-dining-dishes-v1";
  const MEALS_KEY = "fzu-dining-meals-v1";
  const SYMPTOMS_KEY = "fzu-dining-symptoms-v1";
  const MAX_CALORIES = 2000;
  const MAX_TAGS = 6;
  const MAX_TAG_LENGTH = 8;
  const GAP_THRESHOLD = 0.7;
  const RECENT_WINDOW = 7;
  const RECENT_DAYS = 3;

  const CAMPUS = "福州大学铜盘校区";
  const CANTEENS = ["京元饭堂"];
  const WINDOWS = [
    "兰州拉面",
    "现炒小锅菜",
    "炖汤",
    "福大人家",
    "沙县小吃",
    "鱼你沸腾",
    "赣饭佬",
    "鹤小面",
    "南昌瓦罐",
    "南浦拌饭",
    "牛伯叔铁锅炖",
    "小街胡同",
    "咸菜饭",
    "港式烧腊",
    "京元滑蛋饭",
    "老上海馄饨",
    "骨汤水饺",
    "悦轻荷轻餐",
    "粥品面点",
    "匠心卤",
    "犇犇牛肉面",
    "大内脆皮鸭",
    "川悦冒菜",
    "爱米渔",
    "北海小镇",
    "猪角猪脚饭",
  ];
  const COMMON_TAGS = [
    "清淡",
    "低卡",
    "高蛋白",
    "肉食",
    "重口",
    "素食",
    "暖胃",
    "家常",
    "面食",
    "饭食",
    "汤品",
    "轻食",
  ];
  const MEAL_LABELS = {
    breakfast: "早餐",
    lunch: "午餐",
    dinner: "晚餐",
  };

  const NUTRIENTS = [
    { key: "iron", label: "铁", short: "铁", unit: "mg", target: 12, max: 50 },
    { key: "zinc", label: "锌", short: "锌", unit: "mg", target: 10, max: 50 },
    {
      key: "vitaminA",
      label: "维生素A",
      short: "维A",
      unit: "μg",
      target: 800,
      max: 5000,
    },
    {
      key: "vitaminC",
      label: "维生素C",
      short: "维C",
      unit: "mg",
      target: 100,
      max: 1000,
    },
    {
      key: "protein",
      label: "蛋白质",
      short: "蛋白",
      unit: "g",
      target: 60,
      max: 200,
    },
  ];

  const NUTRIENT_MAP = NUTRIENTS.reduce((map, item) => {
    map[item.key] = item;
    return map;
  }, {});

  const SYMPTOMS = [
    {
      key: "fatigue",
      label: "容易疲劳",
      badge: "缓解疲劳",
      quick: true,
      keywords: ["疲劳", "容易累", "很累", "好累", "累死", "乏力", "没精神", "没力气", "疲惫", "犯困", "提不起劲"],
      nutrients: ["iron", "vitaminC", "protein"],
      explain:
        "总是提不起劲，饮食上常见于铁、维生素C和蛋白质吃得不够，也可能和睡得晚、压力大有关。",
      redFlags: "如果疲劳持续好几周，或者稍微活动就心慌气短，建议去校医院查一下。",
    },
    {
      key: "mouthSores",
      label: "嘴角起泡",
      badge: "呵护嘴角",
      quick: true,
      keywords: ["嘴角起泡", "嘴角起", "嘴角烂", "口角炎", "嘴唇起泡", "嘴唇起", "嘴角裂", "嘴角破"],
      nutrients: ["vitaminA", "vitaminC", "zinc"],
      explain:
        "嘴角反复起泡、开裂，常和维生素A、维生素C以及锌的摄入不足有关，熬夜也会加重。",
      redFlags: "如果一两周都不见好、反复发作，建议去看看。",
    },
    {
      key: "hairLoss",
      label: "掉头发",
      badge: "改善掉发",
      quick: true,
      keywords: ["掉头发", "掉发", "脱发", "头发一把", "头发变少", "一抓一把"],
      nutrients: ["iron", "zinc", "protein"],
      explain:
        "掉发原因很多，营养上和铁、锌、蛋白质关系最密切，节食减肥或者长期吃得太素也容易加重。",
      redFlags: "如果掉发量突然明显增多，或者伴随头皮瘙痒、红斑，建议就医排查。",
    },
    {
      key: "drySkin",
      label: "皮肤干燥",
      badge: "滋润皮肤",
      quick: true,
      keywords: ["皮肤干", "皮肤很干", "皮肤好干", "皮肤干燥", "起皮", "脱皮", "皮肤粗糙", "皮肤紧绷"],
      nutrients: ["vitaminA", "vitaminC"],
      explain:
        "皮肤干、起皮，常见于维生素A和维生素C不足，也和喝水少、气候干燥、洗澡水太烫有关。",
      redFlags: "",
    },
    {
      key: "appetite",
      label: "食欲不振",
      badge: "帮你开胃",
      quick: true,
      keywords: ["没胃口", "食欲不振", "不想吃", "吃不下", "没食欲", "吃两口就饱"],
      nutrients: ["zinc", "protein"],
      explain:
        "胃口差不一定是缺营养，但锌和蛋白质吃得太少，确实会让食欲越来越差，形成恶性循环。",
      redFlags: "如果长时间吃不下、体重明显下降，建议尽早就医。",
    },
    {
      key: "dizzy",
      label: "头晕",
      badge: "缓解头晕",
      quick: true,
      keywords: ["头晕", "头昏", "眩晕", "发晕", "有点晕", "眼前发黑", "站不稳", "天旋地转"],
      nutrients: ["iron", "vitaminC", "protein"],
      explain:
        "头晕常和铁、维生素C和蛋白质摄入不足有关，也可能和睡眠不足、低血糖，或者久坐后起身太猛有关。",
      redFlags: "如果头晕同时发烧、站不稳、心慌，或者持续不缓解，建议尽快就医。",
    },
    {
      key: "fever",
      label: "发烧",
      badge: "清淡补水",
      quick: false,
      keywords: ["发烧", "发热", "低烧", "高烧", "体温高", "烧得慌", "烧到"],
      nutrients: [],
      prefers: "fresh",
      explain:
        "发烧时身体水分和电解质流失得快，重点是补水补电解质，吃得清淡好消化一点，先别急着大鱼大肉。",
      redFlags: "体温超过 38.5℃、两天不退，或者伴随剧烈头痛、呼吸困难，请及时就医。",
    },
    {
      key: "tongueSore",
      label: "舌头起包",
      badge: "呵护口腔",
      quick: false,
      keywords: ["舌头起包", "舌头起", "舌头疼", "舌头起泡", "舌头上", "口腔溃疡", "口腔溃", "嘴里起泡", "嘴里起", "嘴巴起泡", "嘴巴起", "口疮", "上火"],
      nutrients: ["vitaminC", "zinc"],
      prefers: "fresh",
      explain:
        "舌头起包、口腔溃疡，常见于维生素B族和维生素C摄入不足，也和熬夜、压力大、吃饭时不小心咬到有关。",
      redFlags: "一般一到两周会自愈；如果反复发作，或者超过两周都不好，建议看口腔科。",
    },
    {
      key: "soreThroat",
      label: "嗓子疼",
      badge: "润喉补水",
      quick: false,
      keywords: ["嗓子疼", "喉咙痛", "咽痛", "嗓子发炎", "喉咙干", "嗓子干"],
      nutrients: ["vitaminC"],
      prefers: "fresh",
      explain:
        "嗓子疼的时候最重要的是多喝温水、吃点清淡的，维生素C对黏膜修复有帮助。",
      redFlags: "如果伴随高烧、吞咽困难，或者三天还不见好，建议就医。",
    },
    {
      key: "stomach",
      label: "胃不舒服",
      badge: "清淡养胃",
      quick: false,
      keywords: ["胃疼", "胃痛", "胃不舒服", "胃胀", "反酸", "恶心", "烧心", "胃里难受", "胃有点", "胃里"],
      nutrients: [],
      prefers: "light",
      explain:
        "胃不舒服时先别碰重油重辣和冰的，选清淡、软烂、温热的食物更稳妥，也别空腹喝咖啡。",
      redFlags: "如果出现剧烈腹痛、呕血或黑便，请立即就医。",
    },
    {
      key: "constipation",
      label: "便秘",
      badge: "清爽多纤维",
      quick: false,
      keywords: ["便秘", "拉不出", "排便困难", "大便干", "几天没上厕所"],
      nutrients: [],
      prefers: "veggie",
      explain:
        "便秘更常和膳食纤维、喝水少以及久坐有关，多吃蔬菜水果、多喝水，通常比单补某一种营养素更有效。",
      redFlags: "如果长期便秘，或者伴随明显腹痛、便血，建议就医。",
    },
    {
      key: "insomnia",
      label: "失眠",
      badge: "睡前清淡",
      quick: false,
      keywords: ["失眠", "睡不着", "睡不好", "入睡难", "总醒", "熬夜"],
      nutrients: [],
      prefers: "light",
      explain:
        "失眠和饮食是间接关系：晚餐吃太饱、太油，或者下午之后喝咖啡、奶茶，都可能让人更难入睡。",
      redFlags: "如果长期失眠已经影响白天状态，建议寻求专业帮助。",
    },
  ];

  const SYMPTOM_MAP = SYMPTOMS.reduce((map, item) => {
    map[item.key] = item;
    return map;
  }, {});

  const DEFAULT_DISHES = [
    { id: "c1", name: "肉多多拉面", canteen: "京元饭堂", windowName: "兰州拉面", tags: ["面食","肉食"], calories: 620, price: 20, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 28 } },
    { id: "c2", name: "红烧牛肉面", canteen: "京元饭堂", windowName: "兰州拉面", tags: ["面食","肉食"], calories: 560, price: 15, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 26 } },
    { id: "c3", name: "香菇鸡汤面", canteen: "京元饭堂", windowName: "兰州拉面", tags: ["面食","暖胃"], calories: 480, price: 13, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 20 } },
    { id: "c4", name: "西红柿鸡蛋面", canteen: "京元饭堂", windowName: "兰州拉面", tags: ["面食","清淡","家常"], calories: 450, price: 13, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 16 } },
    { id: "c5", name: "牛肉炒拉面", canteen: "京元饭堂", windowName: "兰州拉面", tags: ["面食","肉食"], calories: 540, price: 14, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 24 } },
    { id: "c6", name: "牛肉拉面", canteen: "京元饭堂", windowName: "兰州拉面", tags: ["面食","肉食"], calories: 520, price: 15, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 24 } },
    { id: "c7", name: "麻辣牛肉面", canteen: "京元饭堂", windowName: "兰州拉面", tags: ["面食","重口"], calories: 570, price: 15, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 25 } },
    { id: "c8", name: "牛肉刀削面", canteen: "京元饭堂", windowName: "兰州拉面", tags: ["面食"], calories: 460, price: 10, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 18 } },
    { id: "c9", name: "酸汤牛肉面", canteen: "京元饭堂", windowName: "兰州拉面", tags: ["面食","肉食"], calories: 530, price: 15, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 24 } },
    { id: "c10", name: "牛肉凉面", canteen: "京元饭堂", windowName: "兰州拉面", tags: ["面食"], calories: 470, price: 13, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 20 } },
    { id: "c11", name: "青椒牛肉盖面", canteen: "京元饭堂", windowName: "兰州拉面", tags: ["面食","肉食"], calories: 520, price: 13, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 24 } },
    { id: "c12", name: "土豆牛肉盖面", canteen: "京元饭堂", windowName: "兰州拉面", tags: ["面食","肉食"], calories: 580, price: 15, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 25 } },
    { id: "c13", name: "牛肉烩面", canteen: "京元饭堂", windowName: "兰州拉面", tags: ["面食","肉食"], calories: 600, price: 16, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 26 } },
    { id: "c14", name: "葱油拌面", canteen: "京元饭堂", windowName: "兰州拉面", tags: ["面食","清淡"], calories: 440, price: 10, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 12 } },
    { id: "c15", name: "红烧牛肉盖饭", canteen: "京元饭堂", windowName: "兰州拉面", tags: ["饭食","肉食"], calories: 620, price: 15, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 26 } },
    { id: "c16", name: "土豆牛肉盖饭", canteen: "京元饭堂", windowName: "兰州拉面", tags: ["饭食","肉食"], calories: 640, price: 15, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 26 } },
    { id: "c17", name: "牛肉蛋炒饭", canteen: "京元饭堂", windowName: "兰州拉面", tags: ["饭食"], calories: 580, price: 13, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 22 } },
    { id: "c18", name: "大盘鸡拌面", canteen: "京元饭堂", windowName: "兰州拉面", tags: ["面食","肉食","重口"], calories: 600, price: 13, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 26 } },
    { id: "c19", name: "榕城荔枝肉", canteen: "京元饭堂", windowName: "现炒小锅菜", tags: ["肉食","家常"], calories: 260, price: 5, nutrition: { iron: 2.6, zinc: 3.2, vitaminA: 60, vitaminC: 6, protein: 14 } },
    { id: "c20", name: "姜葱炒花蛤", canteen: "京元饭堂", windowName: "现炒小锅菜", tags: ["清淡","高蛋白"], calories: 180, price: 5, nutrition: { iron: 2.6, zinc: 3.2, vitaminA: 60, vitaminC: 6, protein: 16 } },
    { id: "c21", name: "萝卜排骨汤", canteen: "京元饭堂", windowName: "炖汤", tags: ["清淡","暖胃","汤品"], calories: 150, price: 6, nutrition: { iron: 1.8, zinc: 2, vitaminA: 100, vitaminC: 12, protein: 14 } },
    { id: "c22", name: "虫草老鸭汤", canteen: "京元饭堂", windowName: "炖汤", tags: ["汤品","滋补"], calories: 160, price: 6, nutrition: { iron: 1.8, zinc: 2, vitaminA: 100, vitaminC: 12, protein: 18 } },
    { id: "c23", name: "广式酱鸭", canteen: "京元饭堂", windowName: "现炒小锅菜", tags: ["肉食"], calories: 320, price: 6, nutrition: { iron: 2.6, zinc: 3.2, vitaminA: 60, vitaminC: 6, protein: 20 } },
    { id: "c24", name: "香菇滑鸡", canteen: "京元饭堂", windowName: "现炒小锅菜", tags: ["肉食","家常"], calories: 280, price: 6, nutrition: { iron: 2.6, zinc: 3.2, vitaminA: 60, vitaminC: 6, protein: 22 } },
    { id: "c25", name: "红烧肉", canteen: "京元饭堂", windowName: "现炒小锅菜", tags: ["肉食","重口","高热量"], calories: 480, price: 6, nutrition: { iron: 2.6, zinc: 3.2, vitaminA: 60, vitaminC: 6, protein: 15 } },
    { id: "c26", name: "香煎鸡扒", canteen: "京元饭堂", windowName: "现炒小锅菜", tags: ["肉食","高蛋白"], calories: 360, price: 6, nutrition: { iron: 2.6, zinc: 3.2, vitaminA: 60, vitaminC: 6, protein: 24 } },
    { id: "c27", name: "口水鸡", canteen: "京元饭堂", windowName: "现炒小锅菜", tags: ["肉食","重口"], calories: 300, price: 6, nutrition: { iron: 2.6, zinc: 3.2, vitaminA: 60, vitaminC: 6, protein: 22 } },
    { id: "c28", name: "绝味猪排", canteen: "京元饭堂", windowName: "现炒小锅菜", tags: ["肉食"], calories: 380, price: 6, nutrition: { iron: 2.6, zinc: 3.2, vitaminA: 60, vitaminC: 6, protein: 22 } },
    { id: "c29", name: "松子鱼", canteen: "京元饭堂", windowName: "现炒小锅菜", tags: ["肉食"], calories: 300, price: 7, nutrition: { iron: 2.6, zinc: 3.2, vitaminA: 60, vitaminC: 6, protein: 20 } },
    { id: "c30", name: "香油大虾", canteen: "京元饭堂", windowName: "现炒小锅菜", tags: ["高蛋白","清淡"], calories: 220, price: 7, nutrition: { iron: 2.6, zinc: 3.2, vitaminA: 60, vitaminC: 6, protein: 22 } },
    { id: "c31", name: "淮山炒木耳", canteen: "京元饭堂", windowName: "现炒小锅菜", tags: ["清淡","素食","低卡"], calories: 120, price: 3, nutrition: { iron: 1.4, zinc: 0.9, vitaminA: 220, vitaminC: 35, protein: 4 } },
    { id: "c32", name: "酸菜炒笋", canteen: "京元饭堂", windowName: "现炒小锅菜", tags: ["清淡","素食","低卡"], calories: 110, price: 3, nutrition: { iron: 1.4, zinc: 0.9, vitaminA: 220, vitaminC: 35, protein: 3 } },
    { id: "c33", name: "红烧日本豆腐", canteen: "京元饭堂", windowName: "现炒小锅菜", tags: ["素食","家常"], calories: 140, price: 3, nutrition: { iron: 1.4, zinc: 0.9, vitaminA: 220, vitaminC: 35, protein: 6 } },
    { id: "c34", name: "清炒西兰花", canteen: "京元饭堂", windowName: "现炒小锅菜", tags: ["清淡","素食","低卡"], calories: 90, price: 3, nutrition: { iron: 1.4, zinc: 0.9, vitaminA: 220, vitaminC: 35, protein: 4 } },
    { id: "c35", name: "家常豆腐", canteen: "京元饭堂", windowName: "现炒小锅菜", tags: ["素食","家常"], calories: 150, price: 3, nutrition: { iron: 1.4, zinc: 0.9, vitaminA: 220, vitaminC: 35, protein: 7 } },
    { id: "c36", name: "虎皮尖椒", canteen: "京元饭堂", windowName: "现炒小锅菜", tags: ["素食","微辣"], calories: 130, price: 3, nutrition: { iron: 1.4, zinc: 0.9, vitaminA: 220, vitaminC: 35, protein: 3 } },
    { id: "c37", name: "苦瓜炒蛋", canteen: "京元饭堂", windowName: "现炒小锅菜", tags: ["素食","清淡"], calories: 140, price: 3, nutrition: { iron: 1.4, zinc: 0.9, vitaminA: 220, vitaminC: 35, protein: 7 } },
    { id: "c38", name: "西红柿炒蛋", canteen: "京元饭堂", windowName: "现炒小锅菜", tags: ["素食","家常","清淡"], calories: 150, price: 3, nutrition: { iron: 1.4, zinc: 0.9, vitaminA: 220, vitaminC: 35, protein: 8 } },
    { id: "c39", name: "卤水面筋", canteen: "京元饭堂", windowName: "现炒小锅菜", tags: ["素食"], calories: 180, price: 3, nutrition: { iron: 1.4, zinc: 0.9, vitaminA: 220, vitaminC: 35, protein: 9 } },
    { id: "c40", name: "清炒莴笋", canteen: "京元饭堂", windowName: "现炒小锅菜", tags: ["清淡","素食","低卡"], calories: 80, price: 3, nutrition: { iron: 1.4, zinc: 0.9, vitaminA: 220, vitaminC: 35, protein: 3 } },
    { id: "c41", name: "虾米南瓜", canteen: "京元饭堂", windowName: "现炒小锅菜", tags: ["素食","清淡"], calories: 130, price: 3, nutrition: { iron: 1.4, zinc: 0.9, vitaminA: 220, vitaminC: 35, protein: 4 } },
    { id: "c42", name: "干锅花菜", canteen: "京元饭堂", windowName: "现炒小锅菜", tags: ["素食","家常"], calories: 140, price: 3, nutrition: { iron: 1.4, zinc: 0.9, vitaminA: 220, vitaminC: 35, protein: 4 } },
    { id: "c43", name: "肉末蒸蛋", canteen: "京元饭堂", windowName: "现炒小锅菜", tags: ["家常","清淡"], calories: 160, price: 3, nutrition: { iron: 1.4, zinc: 0.9, vitaminA: 220, vitaminC: 35, protein: 9 } },
    { id: "c44", name: "醋溜白菜", canteen: "京元饭堂", windowName: "现炒小锅菜", tags: ["清淡","素食","低卡"], calories: 70, price: 1, nutrition: { iron: 1.4, zinc: 0.9, vitaminA: 220, vitaminC: 35, protein: 2 } },
    { id: "c45", name: "干锅包菜", canteen: "京元饭堂", windowName: "现炒小锅菜", tags: ["素食","家常"], calories: 110, price: 1.5, nutrition: { iron: 1.4, zinc: 0.9, vitaminA: 220, vitaminC: 35, protein: 3 } },
    { id: "c46", name: "清炒冬瓜", canteen: "京元饭堂", windowName: "现炒小锅菜", tags: ["清淡","素食","低卡"], calories: 60, price: 2, nutrition: { iron: 1.4, zinc: 0.9, vitaminA: 220, vitaminC: 35, protein: 2 } },
    { id: "c47", name: "油淋上海青", canteen: "京元饭堂", windowName: "现炒小锅菜", tags: ["清淡","素食","低卡"], calories: 70, price: 2, nutrition: { iron: 1.4, zinc: 0.9, vitaminA: 220, vitaminC: 35, protein: 2 } },
    { id: "c48", name: "蒜蓉空心菜", canteen: "京元饭堂", windowName: "现炒小锅菜", tags: ["清淡","素食","低卡"], calories: 70, price: 2, nutrition: { iron: 1.4, zinc: 0.9, vitaminA: 220, vitaminC: 35, protein: 2 } },
    { id: "c49", name: "芙蓉蒸蛋", canteen: "京元饭堂", windowName: "现炒小锅菜", tags: ["家常","清淡"], calories: 120, price: 2, nutrition: { iron: 1.4, zinc: 0.9, vitaminA: 220, vitaminC: 35, protein: 7 } },
    { id: "c50", name: "酸辣土豆丝", canteen: "京元饭堂", windowName: "现炒小锅菜", tags: ["素食","微辣"], calories: 120, price: 2, nutrition: { iron: 1.4, zinc: 0.9, vitaminA: 220, vitaminC: 35, protein: 3 } },
    { id: "c51", name: "清炒油麦菜", canteen: "京元饭堂", windowName: "现炒小锅菜", tags: ["清淡","素食","低卡"], calories: 60, price: 2, nutrition: { iron: 1.4, zinc: 0.9, vitaminA: 220, vitaminC: 35, protein: 2 } },
    { id: "c52", name: "麻婆豆腐", canteen: "京元饭堂", windowName: "现炒小锅菜", tags: ["素食","重口"], calories: 160, price: 2, nutrition: { iron: 1.4, zinc: 0.9, vitaminA: 220, vitaminC: 35, protein: 8 } },
    { id: "c53", name: "辣味海带丝", canteen: "京元饭堂", windowName: "现炒小锅菜", tags: ["素食","微辣"], calories: 90, price: 2, nutrition: { iron: 1.4, zinc: 0.9, vitaminA: 220, vitaminC: 35, protein: 3 } },
    { id: "c54", name: "干锅土豆片", canteen: "京元饭堂", windowName: "现炒小锅菜", tags: ["素食","家常"], calories: 150, price: 2.5, nutrition: { iron: 1.4, zinc: 0.9, vitaminA: 220, vitaminC: 35, protein: 3 } },
    { id: "c55", name: "醋溜藕丁", canteen: "京元饭堂", windowName: "现炒小锅菜", tags: ["素食","清淡"], calories: 120, price: 3, nutrition: { iron: 1.4, zinc: 0.9, vitaminA: 220, vitaminC: 35, protein: 3 } },
    { id: "c56", name: "西芹炒香干", canteen: "京元饭堂", windowName: "现炒小锅菜", tags: ["素食","家常"], calories: 140, price: 3, nutrition: { iron: 1.4, zinc: 0.9, vitaminA: 220, vitaminC: 35, protein: 7 } },
    { id: "c57", name: "红油腐竹", canteen: "京元饭堂", windowName: "现炒小锅菜", tags: ["素食","重口"], calories: 180, price: 3, nutrition: { iron: 1.4, zinc: 0.9, vitaminA: 220, vitaminC: 35, protein: 9 } },
    { id: "c58", name: "白灼秋葵", canteen: "京元饭堂", windowName: "现炒小锅菜", tags: ["清淡","素食","低卡"], calories: 80, price: 3, nutrition: { iron: 1.4, zinc: 0.9, vitaminA: 220, vitaminC: 35, protein: 3 } },
    { id: "c59", name: "红烧茄子", canteen: "京元饭堂", windowName: "现炒小锅菜", tags: ["素食","家常"], calories: 150, price: 3, nutrition: { iron: 1.4, zinc: 0.9, vitaminA: 220, vitaminC: 35, protein: 3 } },
    { id: "c60", name: "木耳肉丝", canteen: "京元饭堂", windowName: "现炒小锅菜", tags: ["肉食","家常"], calories: 200, price: 4, nutrition: { iron: 2.6, zinc: 3.2, vitaminA: 60, vitaminC: 6, protein: 14 } },
    { id: "c61", name: "什锦炒河粉", canteen: "京元饭堂", windowName: "现炒小锅菜", tags: ["面食"], calories: 380, price: 4, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 10 } },
    { id: "c62", name: "香肠炒蛋", canteen: "京元饭堂", windowName: "现炒小锅菜", tags: ["肉食","家常"], calories: 220, price: 4, nutrition: { iron: 2.6, zinc: 3.2, vitaminA: 60, vitaminC: 6, protein: 12 } },
    { id: "c63", name: "蒜苔炒培根", canteen: "京元饭堂", windowName: "现炒小锅菜", tags: ["肉食"], calories: 240, price: 5, nutrition: { iron: 2.6, zinc: 3.2, vitaminA: 60, vitaminC: 6, protein: 14 } },
    { id: "c64", name: "平菇炒肉", canteen: "京元饭堂", windowName: "现炒小锅菜", tags: ["肉食","家常"], calories: 200, price: 5, nutrition: { iron: 2.6, zinc: 3.2, vitaminA: 60, vitaminC: 6, protein: 14 } },
    { id: "c65", name: "青椒炒肉片", canteen: "京元饭堂", windowName: "现炒小锅菜", tags: ["肉食","家常"], calories: 240, price: 5, nutrition: { iron: 2.6, zinc: 3.2, vitaminA: 60, vitaminC: 6, protein: 16 } },
    { id: "c66", name: "川香回锅肉", canteen: "京元饭堂", windowName: "现炒小锅菜", tags: ["肉食","重口"], calories: 380, price: 5, nutrition: { iron: 2.6, zinc: 3.2, vitaminA: 60, vitaminC: 6, protein: 16 } },
    { id: "c67", name: "香卤鸡腿", canteen: "京元饭堂", windowName: "现炒小锅菜", tags: ["肉食","高蛋白"], calories: 220, price: 5, nutrition: { iron: 2.6, zinc: 3.2, vitaminA: 60, vitaminC: 6, protein: 18 } },
    { id: "c68", name: "手工肉丸子", canteen: "京元饭堂", windowName: "福大人家", tags: ["肉食"], calories: 90, price: 1, nutrition: { iron: 2.6, zinc: 3.2, vitaminA: 60, vitaminC: 6, protein: 6 } },
    { id: "c69", name: "荔枝肉", canteen: "京元饭堂", windowName: "福大人家", tags: ["肉食","家常"], calories: 280, price: 6, nutrition: { iron: 2.6, zinc: 3.2, vitaminA: 60, vitaminC: 6, protein: 14 } },
    { id: "c70", name: "照烧鸡肉", canteen: "京元饭堂", windowName: "福大人家", tags: ["肉食","高蛋白"], calories: 300, price: 6, nutrition: { iron: 2.6, zinc: 3.2, vitaminA: 60, vitaminC: 6, protein: 22 } },
    { id: "c71", name: "锅包肉", canteen: "京元饭堂", windowName: "福大人家", tags: ["肉食","重口"], calories: 360, price: 7, nutrition: { iron: 2.6, zinc: 3.2, vitaminA: 60, vitaminC: 6, protein: 16 } },
    { id: "c72", name: "可乐翅根", canteen: "京元饭堂", windowName: "福大人家", tags: ["肉食"], calories: 340, price: 7, nutrition: { iron: 2.6, zinc: 3.2, vitaminA: 60, vitaminC: 6, protein: 20 } },
    { id: "c73", name: "椒麻鸡", canteen: "京元饭堂", windowName: "福大人家", tags: ["肉食","重口"], calories: 280, price: 7, nutrition: { iron: 2.6, zinc: 3.2, vitaminA: 60, vitaminC: 6, protein: 22 } },
    { id: "c74", name: "红烧鸡肉", canteen: "京元饭堂", windowName: "福大人家", tags: ["肉食"], calories: 320, price: 7, nutrition: { iron: 2.6, zinc: 3.2, vitaminA: 60, vitaminC: 6, protein: 22 } },
    { id: "c75", name: "江西炒鸭", canteen: "京元饭堂", windowName: "福大人家", tags: ["肉食","微辣"], calories: 300, price: 7, nutrition: { iron: 2.6, zinc: 3.2, vitaminA: 60, vitaminC: 6, protein: 20 } },
    { id: "c76", name: "青椒肉片", canteen: "京元饭堂", windowName: "福大人家", tags: ["肉食","家常"], calories: 240, price: 8, nutrition: { iron: 2.6, zinc: 3.2, vitaminA: 60, vitaminC: 6, protein: 16 } },
    { id: "c77", name: "东坡肉", canteen: "京元饭堂", windowName: "福大人家", tags: ["肉食","高热量"], calories: 460, price: 8, nutrition: { iron: 2.6, zinc: 3.2, vitaminA: 60, vitaminC: 6, protein: 14 } },
    { id: "c78", name: "牛肉炖土豆", canteen: "京元饭堂", windowName: "福大人家", tags: ["肉食","高蛋白"], calories: 320, price: 8, nutrition: { iron: 2.6, zinc: 3.2, vitaminA: 60, vitaminC: 6, protein: 22 } },
    { id: "c79", name: "麻婆豆腐", canteen: "京元饭堂", windowName: "福大人家", tags: ["素食","重口"], calories: 160, price: 2, nutrition: { iron: 1.4, zinc: 0.9, vitaminA: 220, vitaminC: 35, protein: 8 } },
    { id: "c80", name: "干锅土豆片", canteen: "京元饭堂", windowName: "福大人家", tags: ["素食","家常"], calories: 150, price: 3, nutrition: { iron: 1.4, zinc: 0.9, vitaminA: 220, vitaminC: 35, protein: 3 } },
    { id: "c81", name: "鸡腿饭", canteen: "京元饭堂", windowName: "沙县小吃", tags: ["饭食","肉食"], calories: 560, price: 12, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 24 } },
    { id: "c82", name: "鸭腿饭", canteen: "京元饭堂", windowName: "沙县小吃", tags: ["饭食","肉食"], calories: 580, price: 15, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 26 } },
    { id: "c83", name: "台式卤肉饭", canteen: "京元饭堂", windowName: "沙县小吃", tags: ["饭食","肉食"], calories: 600, price: 13, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 18 } },
    { id: "c84", name: "梅菜扣肉饭", canteen: "京元饭堂", windowName: "沙县小吃", tags: ["饭食","肉食","重口"], calories: 620, price: 15, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 18 } },
    { id: "c85", name: "香辣鸡杂饭", canteen: "京元饭堂", windowName: "沙县小吃", tags: ["饭食","肉食","重口"], calories: 560, price: 15, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 22 } },
    { id: "c86", name: "腐竹烧肉饭", canteen: "京元饭堂", windowName: "沙县小吃", tags: ["饭食","肉食"], calories: 580, price: 14, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 18 } },
    { id: "c87", name: "鱼香茄子饭", canteen: "京元饭堂", windowName: "沙县小吃", tags: ["饭食","家常"], calories: 520, price: 13, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 12 } },
    { id: "c88", name: "扁肉", canteen: "京元饭堂", windowName: "沙县小吃", tags: ["小吃","面食"], calories: 320, price: 7, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 14 } },
    { id: "c89", name: "拌面", canteen: "京元饭堂", windowName: "沙县小吃", tags: ["面食"], calories: 420, price: 7, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 12 } },
    { id: "c90", name: "蒸饺", canteen: "京元饭堂", windowName: "沙县小吃", tags: ["小吃"], calories: 300, price: 5, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 14 } },
    { id: "c91", name: "牛肉面", canteen: "京元饭堂", windowName: "沙县小吃", tags: ["面食","肉食"], calories: 480, price: 8, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 20 } },
    { id: "c92", name: "杂酱面", canteen: "京元饭堂", windowName: "沙县小吃", tags: ["面食"], calories: 460, price: 8, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 16 } },
    { id: "c93", name: "金汤肥牛面", canteen: "京元饭堂", windowName: "沙县小吃", tags: ["面食","肉食"], calories: 560, price: 15, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 24 } },
    { id: "c94", name: "藤椒番茄鱼片", canteen: "京元饭堂", windowName: "鱼你沸腾", tags: ["肉食","高蛋白"], calories: 420, price: 13.9, nutrition: { iron: 2.6, zinc: 3.2, vitaminA: 60, vitaminC: 6, protein: 26 } },
    { id: "c95", name: "麻辣肉片", canteen: "京元饭堂", windowName: "鱼你沸腾", tags: ["肉食","重口"], calories: 480, price: 14.9, nutrition: { iron: 2.6, zinc: 3.2, vitaminA: 60, vitaminC: 6, protein: 24 } },
    { id: "c96", name: "老坛酸菜鱼片", canteen: "京元饭堂", windowName: "鱼你沸腾", tags: ["肉食","重口"], calories: 440, price: 13.9, nutrition: { iron: 2.6, zinc: 3.2, vitaminA: 60, vitaminC: 6, protein: 26 } },
    { id: "c97", name: "青椒牛蛙", canteen: "京元饭堂", windowName: "鱼你沸腾", tags: ["肉食","重口"], calories: 460, price: 14.9, nutrition: { iron: 2.6, zinc: 3.2, vitaminA: 60, vitaminC: 6, protein: 24 } },
    { id: "c98", name: "小笋炒肉", canteen: "京元饭堂", windowName: "赣饭佬", tags: ["饭食","肉食"], calories: 420, price: 14, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 18 } },
    { id: "c99", name: "梅干菜烧鸡", canteen: "京元饭堂", windowName: "赣饭佬", tags: ["饭食","肉食"], calories: 460, price: 14, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 24 } },
    { id: "c100", name: "多味小炒鸡", canteen: "京元饭堂", windowName: "赣饭佬", tags: ["饭食","肉食","重口"], calories: 440, price: 13, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 24 } },
    { id: "c101", name: "外婆菜炒蛋", canteen: "京元饭堂", windowName: "赣饭佬", tags: ["饭食","家常"], calories: 400, price: 12, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 14 } },
    { id: "c102", name: "川味回锅肉", canteen: "京元饭堂", windowName: "赣饭佬", tags: ["饭食","肉食","重口"], calories: 520, price: 14, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 18 } },
    { id: "c103", name: "孜然肉片", canteen: "京元饭堂", windowName: "赣饭佬", tags: ["饭食","肉食"], calories: 440, price: 13, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 18 } },
    { id: "c104", name: "香菇烧鸡", canteen: "京元饭堂", windowName: "赣饭佬", tags: ["饭食","肉食"], calories: 440, price: 13, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 24 } },
    { id: "c105", name: "酸辣鸡杂", canteen: "京元饭堂", windowName: "赣饭佬", tags: ["饭食","肉食","重口"], calories: 420, price: 13, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 20 } },
    { id: "c106", name: "辣椒炒肉", canteen: "京元饭堂", windowName: "赣饭佬", tags: ["饭食","肉食","重口"], calories: 460, price: 14, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 20 } },
    { id: "c107", name: "小炒黄牛肉", canteen: "京元饭堂", windowName: "赣饭佬", tags: ["饭食","肉食","高蛋白"], calories: 480, price: 16, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 26 } },
    { id: "c108", name: "干溜豌杂面", canteen: "京元饭堂", windowName: "鹤小面", tags: ["面食","重口"], calories: 480, price: 11, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 16 } },
    { id: "c109", name: "重庆小面", canteen: "京元饭堂", windowName: "鹤小面", tags: ["面食","重口"], calories: 460, price: 11, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 14 } },
    { id: "c110", name: "肉沫酸辣粉", canteen: "京元饭堂", windowName: "鹤小面", tags: ["面食","重口"], calories: 440, price: 11, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 14 } },
    { id: "c111", name: "招牌杂酱面", canteen: "京元饭堂", windowName: "鹤小面", tags: ["面食"], calories: 500, price: 12, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 16 } },
    { id: "c112", name: "牛肉担担面", canteen: "京元饭堂", windowName: "鹤小面", tags: ["面食","肉食"], calories: 560, price: 15, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 24 } },
    { id: "c113", name: "螺蛳粉", canteen: "京元饭堂", windowName: "鹤小面", tags: ["面食","重口"], calories: 480, price: 12, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 14 } },
    { id: "c114", name: "热干面", canteen: "京元饭堂", windowName: "鹤小面", tags: ["面食"], calories: 420, price: 6, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 12 } },
    { id: "c115", name: "凉皮", canteen: "京元饭堂", windowName: "鹤小面", tags: ["面食","清淡"], calories: 360, price: 8, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 8 } },
    { id: "c116", name: "西红柿鸡蛋面", canteen: "京元饭堂", windowName: "鹤小面", tags: ["面食","清淡"], calories: 420, price: 9, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 14 } },
    { id: "c117", name: "红烧肥肠面", canteen: "京元饭堂", windowName: "鹤小面", tags: ["面食","肉食","重口"], calories: 560, price: 14, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 22 } },
    { id: "c118", name: "红烧排骨面", canteen: "京元饭堂", windowName: "鹤小面", tags: ["面食","肉食"], calories: 560, price: 15, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 24 } },
    { id: "c119", name: "蜀味酸辣粉", canteen: "京元饭堂", windowName: "鹤小面", tags: ["面食","重口"], calories: 440, price: 12, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 12 } },
    { id: "c120", name: "鸡蛋肉饼汤", canteen: "京元饭堂", windowName: "南昌瓦罐", tags: ["汤品","清淡"], calories: 160, price: 6, nutrition: { iron: 1.8, zinc: 2, vitaminA: 100, vitaminC: 12, protein: 14 } },
    { id: "c121", name: "香菇肉饼汤", canteen: "京元饭堂", windowName: "南昌瓦罐", tags: ["汤品","清淡"], calories: 180, price: 6, nutrition: { iron: 1.8, zinc: 2, vitaminA: 100, vitaminC: 12, protein: 16 } },
    { id: "c122", name: "皮蛋肉饼汤", canteen: "京元饭堂", windowName: "南昌瓦罐", tags: ["汤品"], calories: 180, price: 6, nutrition: { iron: 1.8, zinc: 2, vitaminA: 100, vitaminC: 12, protein: 16 } },
    { id: "c123", name: "虫草花枸杞肉饼汤", canteen: "京元饭堂", windowName: "南昌瓦罐", tags: ["汤品","滋补"], calories: 160, price: 6, nutrition: { iron: 1.8, zinc: 2, vitaminA: 100, vitaminC: 12, protein: 16 } },
    { id: "c124", name: "萝卜排骨汤", canteen: "京元饭堂", windowName: "南昌瓦罐", tags: ["汤品","清淡"], calories: 150, price: 6, nutrition: { iron: 1.8, zinc: 2, vitaminA: 100, vitaminC: 12, protein: 14 } },
    { id: "c125", name: "海带排骨汤", canteen: "京元饭堂", windowName: "南昌瓦罐", tags: ["汤品","清淡"], calories: 160, price: 6, nutrition: { iron: 1.8, zinc: 2, vitaminA: 100, vitaminC: 12, protein: 14 } },
    { id: "c126", name: "莲藕排骨汤", canteen: "京元饭堂", windowName: "南昌瓦罐", tags: ["汤品","清淡"], calories: 180, price: 6, nutrition: { iron: 1.8, zinc: 2, vitaminA: 100, vitaminC: 12, protein: 14 } },
    { id: "c127", name: "玉米排骨汤", canteen: "京元饭堂", windowName: "南昌瓦罐", tags: ["汤品","清淡"], calories: 180, price: 6, nutrition: { iron: 1.8, zinc: 2, vitaminA: 100, vitaminC: 12, protein: 14 } },
    { id: "c128", name: "茶树菇排骨汤", canteen: "京元饭堂", windowName: "南昌瓦罐", tags: ["汤品","清淡"], calories: 160, price: 6, nutrition: { iron: 1.8, zinc: 2, vitaminA: 100, vitaminC: 12, protein: 14 } },
    { id: "c129", name: "香酥大鸡排饭", canteen: "京元饭堂", windowName: "南浦拌饭", tags: ["饭食","肉食"], calories: 620, price: 12.8, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 26 } },
    { id: "c130", name: "芝士卡拉面", canteen: "京元饭堂", windowName: "南浦拌饭", tags: ["面食"], calories: 560, price: 13.8, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 18 } },
    { id: "c131", name: "泡菜五花肉拌饭", canteen: "京元饭堂", windowName: "南浦拌饭", tags: ["饭食","肉食","重口"], calories: 640, price: 12.8, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 18 } },
    { id: "c132", name: "烤肉拌饭", canteen: "京元饭堂", windowName: "南浦拌饭", tags: ["饭食","肉食"], calories: 600, price: 13.8, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 22 } },
    { id: "c133", name: "韩式炸鸡拌饭", canteen: "京元饭堂", windowName: "南浦拌饭", tags: ["饭食","肉食","高热量"], calories: 680, price: 16.8, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 24 } },
    { id: "c134", name: "招牌肥牛拌饭", canteen: "京元饭堂", windowName: "南浦拌饭", tags: ["饭食","肉食"], calories: 640, price: 15.8, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 24 } },
    { id: "c135", name: "香辣鸡排拌饭", canteen: "京元饭堂", windowName: "南浦拌饭", tags: ["饭食","肉食","重口"], calories: 660, price: 15.8, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 24 } },
    { id: "c136", name: "招牌地锅鸡", canteen: "京元饭堂", windowName: "牛伯叔铁锅炖", tags: ["肉食","重口"], calories: 620, price: 15, nutrition: { iron: 2.6, zinc: 3.2, vitaminA: 60, vitaminC: 6, protein: 26 } },
    { id: "c137", name: "地锅肉片面", canteen: "京元饭堂", windowName: "牛伯叔铁锅炖", tags: ["面食","肉食"], calories: 560, price: 13, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 20 } },
    { id: "c138", name: "地锅鸡片面", canteen: "京元饭堂", windowName: "牛伯叔铁锅炖", tags: ["面食","肉食"], calories: 580, price: 14, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 22 } },
    { id: "c139", name: "地锅酥肉面", canteen: "京元饭堂", windowName: "牛伯叔铁锅炖", tags: ["面食","肉食"], calories: 600, price: 14, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 20 } },
    { id: "c140", name: "招牌黑金红烧肉饭", canteen: "京元饭堂", windowName: "牛伯叔铁锅炖", tags: ["饭食","肉食","重口"], calories: 640, price: 13.9, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 18 } },
    { id: "c141", name: "烟火烧烤煎肉饭", canteen: "京元饭堂", windowName: "牛伯叔铁锅炖", tags: ["饭食","肉食"], calories: 620, price: 13, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 22 } },
    { id: "c142", name: "初恋糖醋贝贝鸡饭", canteen: "京元饭堂", windowName: "牛伯叔铁锅炖", tags: ["饭食","肉食"], calories: 600, price: 13, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 24 } },
    { id: "c143", name: "红烧牛肉面", canteen: "京元饭堂", windowName: "小街胡同", tags: ["面食","肉食"], calories: 540, price: 13, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 24 } },
    { id: "c144", name: "招牌牛杂面", canteen: "京元饭堂", windowName: "小街胡同", tags: ["面食","肉食"], calories: 560, price: 17, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 26 } },
    { id: "c145", name: "秘制牛肉面", canteen: "京元饭堂", windowName: "小街胡同", tags: ["面食","肉食"], calories: 540, price: 13, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 24 } },
    { id: "c146", name: "鸡丝汤面", canteen: "京元饭堂", windowName: "小街胡同", tags: ["面食","清淡"], calories: 460, price: 13, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 18 } },
    { id: "c147", name: "牛肉汤面", canteen: "京元饭堂", windowName: "小街胡同", tags: ["面食","肉食"], calories: 520, price: 15, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 24 } },
    { id: "c148", name: "牛肚汤面", canteen: "京元饭堂", windowName: "小街胡同", tags: ["面食","肉食"], calories: 520, price: 15, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 22 } },
    { id: "c149", name: "酸辣汤面", canteen: "京元饭堂", windowName: "小街胡同", tags: ["面食","重口"], calories: 440, price: 13, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 12 } },
    { id: "c150", name: "蔬菜汤面", canteen: "京元饭堂", windowName: "小街胡同", tags: ["面食","清淡","素食"], calories: 360, price: 9, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 8 } },
    { id: "c151", name: "肉沫炸酱面", canteen: "京元饭堂", windowName: "小街胡同", tags: ["面食"], calories: 480, price: 11, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 14 } },
    { id: "c152", name: "麻酱鸡丝拌面", canteen: "京元饭堂", windowName: "小街胡同", tags: ["面食"], calories: 540, price: 17, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 20 } },
    { id: "c153", name: "西红柿鸡蛋拌面", canteen: "京元饭堂", windowName: "小街胡同", tags: ["面食","清淡"], calories: 460, price: 12, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 14 } },
    { id: "c154", name: "火鸡拌面", canteen: "京元饭堂", windowName: "小街胡同", tags: ["面食","重口"], calories: 440, price: 10, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 12 } },
    { id: "c155", name: "蜜汁叉烧饭", canteen: "京元饭堂", windowName: "咸菜饭", tags: ["饭食","肉食"], calories: 620, price: 9.9, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 22 } },
    { id: "c156", name: "招牌口水鸡套餐", canteen: "京元饭堂", windowName: "咸菜饭", tags: ["饭食","肉食","重口"], calories: 600, price: 13, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 24 } },
    { id: "c157", name: "黑椒肉排套餐", canteen: "京元饭堂", windowName: "咸菜饭", tags: ["饭食","肉食"], calories: 640, price: 13, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 24 } },
    { id: "c158", name: "香酥鸡排套餐", canteen: "京元饭堂", windowName: "咸菜饭", tags: ["饭食","肉食"], calories: 660, price: 13, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 26 } },
    { id: "c159", name: "葱油烤鸭套餐", canteen: "京元饭堂", windowName: "咸菜饭", tags: ["饭食","肉食"], calories: 620, price: 13, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 26 } },
    { id: "c160", name: "卤肉套餐", canteen: "京元饭堂", windowName: "咸菜饭", tags: ["饭食","肉食"], calories: 640, price: 13, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 18 } },
    { id: "c161", name: "照烧鸡套餐", canteen: "京元饭堂", windowName: "咸菜饭", tags: ["饭食","肉食"], calories: 620, price: 14, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 26 } },
    { id: "c162", name: "梅菜扣肉套餐", canteen: "京元饭堂", windowName: "咸菜饭", tags: ["饭食","肉食"], calories: 640, price: 14, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 18 } },
    { id: "c163", name: "荔枝肉套餐", canteen: "京元饭堂", windowName: "咸菜饭", tags: ["饭食","肉食"], calories: 600, price: 14, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 20 } },
    { id: "c164", name: "可乐鸡翅套餐", canteen: "京元饭堂", windowName: "咸菜饭", tags: ["饭食","肉食"], calories: 660, price: 16, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 26 } },
    { id: "c165", name: "黑椒肉片", canteen: "京元饭堂", windowName: "咸菜饭", tags: ["肉食"], calories: 300, price: 7, nutrition: { iron: 2.6, zinc: 3.2, vitaminA: 60, vitaminC: 6, protein: 22 } },
    { id: "c166", name: "农家小酥肉", canteen: "京元饭堂", windowName: "咸菜饭", tags: ["肉食"], calories: 340, price: 7, nutrition: { iron: 2.6, zinc: 3.2, vitaminA: 60, vitaminC: 6, protein: 16 } },
    { id: "c167", name: "红烧排骨", canteen: "京元饭堂", windowName: "咸菜饭", tags: ["肉食"], calories: 360, price: 9, nutrition: { iron: 2.6, zinc: 3.2, vitaminA: 60, vitaminC: 6, protein: 22 } },
    { id: "c168", name: "辣椒炒肉片", canteen: "京元饭堂", windowName: "咸菜饭", tags: ["肉食","重口"], calories: 320, price: 9, nutrition: { iron: 2.6, zinc: 3.2, vitaminA: 60, vitaminC: 6, protein: 20 } },
    { id: "c169", name: "脆皮烧鸭饭", canteen: "京元饭堂", windowName: "港式烧腊", tags: ["饭食","肉食"], calories: 640, price: 13, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 26 } },
    { id: "c170", name: "烧鸭腿饭", canteen: "京元饭堂", windowName: "港式烧腊", tags: ["饭食","肉食"], calories: 620, price: 12, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 26 } },
    { id: "c171", name: "蜜汁叉烧饭", canteen: "京元饭堂", windowName: "港式烧腊", tags: ["饭食","肉食"], calories: 660, price: 14, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 24 } },
    { id: "c172", name: "脆皮五花饭", canteen: "京元饭堂", windowName: "港式烧腊", tags: ["饭食","肉食","重口"], calories: 680, price: 14, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 20 } },
    { id: "c173", name: "黑椒猪排饭", canteen: "京元饭堂", windowName: "港式烧腊", tags: ["饭食","肉食"], calories: 620, price: 12, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 24 } },
    { id: "c174", name: "广式鸡排饭", canteen: "京元饭堂", windowName: "港式烧腊", tags: ["饭食","肉食"], calories: 560, price: 10, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 24 } },
    { id: "c175", name: "滑蛋肉片盖饭", canteen: "京元饭堂", windowName: "港式烧腊", tags: ["饭食","肉食"], calories: 600, price: 14, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 22 } },
    { id: "c176", name: "火腿鸡蛋盖饭", canteen: "京元饭堂", windowName: "港式烧腊", tags: ["饭食","家常"], calories: 580, price: 12, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 16 } },
    { id: "c177", name: "青椒肉丝盖饭", canteen: "京元饭堂", windowName: "港式烧腊", tags: ["饭食","肉食"], calories: 600, price: 13, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 20 } },
    { id: "c178", name: "土豆肉丝盖饭", canteen: "京元饭堂", windowName: "港式烧腊", tags: ["饭食","家常"], calories: 580, price: 13, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 16 } },
    { id: "c179", name: "番茄滑蛋饭", canteen: "京元饭堂", windowName: "京元滑蛋饭", tags: ["饭食","清淡","家常"], calories: 480, price: 9.8, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 16 } },
    { id: "c180", name: "香肠滑蛋饭", canteen: "京元饭堂", windowName: "京元滑蛋饭", tags: ["饭食","家常"], calories: 540, price: 11, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 18 } },
    { id: "c181", name: "番茄肉沫滑蛋饭", canteen: "京元饭堂", windowName: "京元滑蛋饭", tags: ["饭食","家常"], calories: 540, price: 11, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 18 } },
    { id: "c182", name: "肉沫茄子滑蛋饭", canteen: "京元饭堂", windowName: "京元滑蛋饭", tags: ["饭食","家常"], calories: 560, price: 12, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 16 } },
    { id: "c183", name: "鱼香肉丝滑蛋饭", canteen: "京元饭堂", windowName: "京元滑蛋饭", tags: ["饭食","肉食"], calories: 580, price: 12.9, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 20 } },
    { id: "c184", name: "咖喱鸡块滑蛋饭", canteen: "京元饭堂", windowName: "京元滑蛋饭", tags: ["饭食","肉食"], calories: 600, price: 13, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 24 } },
    { id: "c185", name: "广式腊肠滑蛋饭", canteen: "京元饭堂", windowName: "京元滑蛋饭", tags: ["饭食","肉食"], calories: 600, price: 13, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 20 } },
    { id: "c186", name: "番茄虾仁滑蛋饭", canteen: "京元饭堂", windowName: "京元滑蛋饭", tags: ["饭食","高蛋白","清淡"], calories: 560, price: 15.9, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 26 } },
    { id: "c187", name: "烈火牛肉滑蛋饭", canteen: "京元饭堂", windowName: "京元滑蛋饭", tags: ["饭食","肉食","高蛋白"], calories: 640, price: 15.9, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 28 } },
    { id: "c188", name: "金牌鲜肉馄饨", canteen: "京元饭堂", windowName: "老上海馄饨", tags: ["面食","清淡"], calories: 320, price: 8, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 16 } },
    { id: "c189", name: "紫菜虾米馄饨", canteen: "京元饭堂", windowName: "老上海馄饨", tags: ["面食","清淡"], calories: 320, price: 9, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 16 } },
    { id: "c190", name: "香菇鲜肉馄饨", canteen: "京元饭堂", windowName: "老上海馄饨", tags: ["面食","清淡"], calories: 340, price: 9, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 18 } },
    { id: "c191", name: "玉米鲜肉馄饨", canteen: "京元饭堂", windowName: "老上海馄饨", tags: ["面食","清淡"], calories: 340, price: 9, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 16 } },
    { id: "c192", name: "虾仁鲜肉馄饨", canteen: "京元饭堂", windowName: "老上海馄饨", tags: ["面食","高蛋白"], calories: 360, price: 10, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 20 } },
    { id: "c193", name: "蟹黄鲜肉馄饨", canteen: "京元饭堂", windowName: "老上海馄饨", tags: ["面食","高蛋白"], calories: 380, price: 10, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 20 } },
    { id: "c194", name: "莆田咸饭", canteen: "京元饭堂", windowName: "老上海馄饨", tags: ["饭食"], calories: 440, price: 7, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 12 } },
    { id: "c195", name: "港式馄饨面", canteen: "京元饭堂", windowName: "老上海馄饨", tags: ["面食"], calories: 480, price: 13, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 18 } },
    { id: "c196", name: "闽南猪脚面", canteen: "京元饭堂", windowName: "老上海馄饨", tags: ["面食","肉食"], calories: 540, price: 14, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 22 } },
    { id: "c197", name: "酱香肥肠面", canteen: "京元饭堂", windowName: "老上海馄饨", tags: ["面食","肉食","重口"], calories: 560, price: 14, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 20 } },
    { id: "c198", name: "玉米鲜肉饺", canteen: "京元饭堂", windowName: "骨汤水饺", tags: ["面食","清淡"], calories: 380, price: 11, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 16 } },
    { id: "c199", name: "荠菜鲜肉饺", canteen: "京元饭堂", windowName: "骨汤水饺", tags: ["面食","清淡"], calories: 380, price: 11, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 16 } },
    { id: "c200", name: "白菜鲜肉饺", canteen: "京元饭堂", windowName: "骨汤水饺", tags: ["面食","清淡"], calories: 360, price: 11, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 14 } },
    { id: "c201", name: "香菇鲜肉饺", canteen: "京元饭堂", windowName: "骨汤水饺", tags: ["面食","清淡"], calories: 380, price: 11, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 16 } },
    { id: "c202", name: "牛肉大葱饺", canteen: "京元饭堂", windowName: "骨汤水饺", tags: ["面食","肉食"], calories: 460, price: 23, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 24 } },
    { id: "c203", name: "虾仁三鲜饺", canteen: "京元饭堂", windowName: "骨汤水饺", tags: ["面食","高蛋白"], calories: 420, price: 17, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 22 } },
    { id: "c204", name: "手工鲜肉大馄饨", canteen: "京元饭堂", windowName: "骨汤水饺", tags: ["面食","清淡"], calories: 360, price: 11, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 16 } },
    { id: "c205", name: "福州鱼丸", canteen: "京元饭堂", windowName: "骨汤水饺", tags: ["小吃","清淡"], calories: 180, price: 6, nutrition: { iron: 1.8, zinc: 2, vitaminA: 100, vitaminC: 12, protein: 12 } },
    { id: "c206", name: "香煎鸡排谷物饭", canteen: "京元饭堂", windowName: "悦轻荷轻餐", tags: ["轻食","高蛋白"], calories: 520, price: 12, nutrition: { iron: 1.6, zinc: 1.8, vitaminA: 260, vitaminC: 40, protein: 26 } },
    { id: "c207", name: "奥尔良鸡腿谷物饭", canteen: "京元饭堂", windowName: "悦轻荷轻餐", tags: ["轻食","高蛋白"], calories: 560, price: 13, nutrition: { iron: 1.6, zinc: 1.8, vitaminA: 260, vitaminC: 40, protein: 26 } },
    { id: "c208", name: "孜然鸡胸谷物饭", canteen: "京元饭堂", windowName: "悦轻荷轻餐", tags: ["轻食","高蛋白","低卡"], calories: 500, price: 13, nutrition: { iron: 1.6, zinc: 1.8, vitaminA: 260, vitaminC: 40, protein: 28 } },
    { id: "c209", name: "照烧鸡腿谷物饭", canteen: "京元饭堂", windowName: "悦轻荷轻餐", tags: ["轻食","高蛋白"], calories: 560, price: 13, nutrition: { iron: 1.6, zinc: 1.8, vitaminA: 260, vitaminC: 40, protein: 26 } },
    { id: "c210", name: "金枪鱼泥谷物饭", canteen: "京元饭堂", windowName: "悦轻荷轻餐", tags: ["轻食","高蛋白","低卡"], calories: 480, price: 15, nutrition: { iron: 1.6, zinc: 1.8, vitaminA: 260, vitaminC: 40, protein: 26 } },
    { id: "c211", name: "香煎鸡排沙拉", canteen: "京元饭堂", windowName: "悦轻荷轻餐", tags: ["轻食","低卡","高蛋白"], calories: 320, price: 12, nutrition: { iron: 1.6, zinc: 1.8, vitaminA: 260, vitaminC: 40, protein: 26 } },
    { id: "c212", name: "奥尔良鸡腿沙拉", canteen: "京元饭堂", windowName: "悦轻荷轻餐", tags: ["轻食","低卡","高蛋白"], calories: 360, price: 13, nutrition: { iron: 1.6, zinc: 1.8, vitaminA: 260, vitaminC: 40, protein: 26 } },
    { id: "c213", name: "黑椒鸡胸沙拉", canteen: "京元饭堂", windowName: "悦轻荷轻餐", tags: ["轻食","低卡","高蛋白"], calories: 300, price: 13, nutrition: { iron: 1.6, zinc: 1.8, vitaminA: 260, vitaminC: 40, protein: 28 } },
    { id: "c214", name: "白粥", canteen: "京元饭堂", windowName: "粥品面点", tags: ["清淡","低卡","素食"], calories: 90, price: 1, nutrition: { iron: 1.8, zinc: 2, vitaminA: 100, vitaminC: 12, protein: 3 } },
    { id: "c215", name: "黑米八宝粥", canteen: "京元饭堂", windowName: "粥品面点", tags: ["清淡","素食"], calories: 220, price: 4, nutrition: { iron: 1.8, zinc: 2, vitaminA: 100, vitaminC: 12, protein: 6 } },
    { id: "c216", name: "小米南瓜粥", canteen: "京元饭堂", windowName: "粥品面点", tags: ["清淡","素食","低卡"], calories: 180, price: 4, nutrition: { iron: 1.8, zinc: 2, vitaminA: 100, vitaminC: 12, protein: 5 } },
    { id: "c217", name: "香菇鸡肉粥", canteen: "京元饭堂", windowName: "粥品面点", tags: ["清淡","暖胃"], calories: 240, price: 4, nutrition: { iron: 1.8, zinc: 2, vitaminA: 100, vitaminC: 12, protein: 14 } },
    { id: "c218", name: "原味豆浆", canteen: "京元饭堂", windowName: "粥品面点", tags: ["清淡","素食"], calories: 120, price: 2, nutrition: { iron: 1.8, zinc: 2, vitaminA: 100, vitaminC: 12, protein: 8 } },
    { id: "c219", name: "鲜肉包", canteen: "京元饭堂", windowName: "粥品面点", tags: ["面点"], calories: 200, price: 2, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 8 } },
    { id: "c220", name: "香菇青菜包", canteen: "京元饭堂", windowName: "粥品面点", tags: ["面点","素食"], calories: 180, price: 2, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 6 } },
    { id: "c221", name: "牛肉包", canteen: "京元饭堂", windowName: "粥品面点", tags: ["面点","肉食"], calories: 240, price: 3, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 10 } },
    { id: "c222", name: "红糖开花馒头", canteen: "京元饭堂", windowName: "粥品面点", tags: ["面点","素食"], calories: 160, price: 1.5, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 5 } },
    { id: "c223", name: "烧麦", canteen: "京元饭堂", windowName: "粥品面点", tags: ["面点"], calories: 180, price: 2, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 7 } },
    { id: "c224", name: "手工白馒头", canteen: "京元饭堂", windowName: "粥品面点", tags: ["面点","素食","低卡"], calories: 140, price: 1, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 5 } },
    { id: "c225", name: "牛肉饼", canteen: "京元饭堂", windowName: "粥品面点", tags: ["面点","肉食"], calories: 320, price: 4.5, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 12 } },
    { id: "c226", name: "手抓饼", canteen: "京元饭堂", windowName: "粥品面点", tags: ["面点"], calories: 420, price: 7, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 12 } },
    { id: "c227", name: "锅包肉饭", canteen: "京元饭堂", windowName: "匠心卤", tags: ["饭食","肉食","重口"], calories: 600, price: 13, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 20 } },
    { id: "c228", name: "招牌肘子饭", canteen: "京元饭堂", windowName: "匠心卤", tags: ["饭食","肉食"], calories: 660, price: 15, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 22 } },
    { id: "c229", name: "卤肉饭", canteen: "京元饭堂", windowName: "匠心卤", tags: ["饭食","肉食"], calories: 620, price: 14, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 18 } },
    { id: "c230", name: "白切鸡饭", canteen: "京元饭堂", windowName: "匠心卤", tags: ["饭食","肉食","清淡"], calories: 580, price: 14, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 26 } },
    { id: "c231", name: "椒麻鸡饭", canteen: "京元饭堂", windowName: "匠心卤", tags: ["饭食","肉食","重口"], calories: 600, price: 14, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 24 } },
    { id: "c232", name: "卤汁鸡腿饭", canteen: "京元饭堂", windowName: "匠心卤", tags: ["饭食","肉食"], calories: 560, price: 11, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 24 } },
    { id: "c233", name: "卤汁鸭腿饭", canteen: "京元饭堂", windowName: "匠心卤", tags: ["饭食","肉食"], calories: 580, price: 13, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 26 } },
    { id: "c234", name: "麻婆豆腐饭", canteen: "京元饭堂", windowName: "匠心卤", tags: ["饭食","素食","重口"], calories: 480, price: 9, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 12 } },
    { id: "c235", name: "牛肉拌粉", canteen: "京元饭堂", windowName: "犇犇牛肉面", tags: ["面食","肉食"], calories: 520, price: 14, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 24 } },
    { id: "c236", name: "牛杂拌粉", canteen: "京元饭堂", windowName: "犇犇牛肉面", tags: ["面食","肉食"], calories: 540, price: 14, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 22 } },
    { id: "c237", name: "红烧牛肉粉", canteen: "京元饭堂", windowName: "犇犇牛肉面", tags: ["面食","肉食"], calories: 560, price: 15, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 24 } },
    { id: "c238", name: "牛肉汤", canteen: "京元饭堂", windowName: "犇犇牛肉面", tags: ["汤品","肉食"], calories: 240, price: 10, nutrition: { iron: 1.8, zinc: 2, vitaminA: 100, vitaminC: 12, protein: 22 } },
    { id: "c239", name: "牛杂汤", canteen: "京元饭堂", windowName: "犇犇牛肉面", tags: ["汤品","肉食"], calories: 220, price: 10, nutrition: { iron: 1.8, zinc: 2, vitaminA: 100, vitaminC: 12, protein: 20 } },
    { id: "c240", name: "牛肉丸汤", canteen: "京元饭堂", windowName: "犇犇牛肉面", tags: ["汤品","肉食"], calories: 220, price: 10, nutrition: { iron: 1.8, zinc: 2, vitaminA: 100, vitaminC: 12, protein: 18 } },
    { id: "c241", name: "牛肉粉", canteen: "京元饭堂", windowName: "犇犇牛肉面", tags: ["面食","肉食"], calories: 520, price: 14, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 24 } },
    { id: "c242", name: "牛杂粉", canteen: "京元饭堂", windowName: "犇犇牛肉面", tags: ["面食","肉食"], calories: 520, price: 14, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 22 } },
    { id: "c243", name: "瘦肉粉", canteen: "京元饭堂", windowName: "犇犇牛肉面", tags: ["面食"], calories: 440, price: 11, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 16 } },
    { id: "c244", name: "猪肝粉", canteen: "京元饭堂", windowName: "犇犇牛肉面", tags: ["面食"], calories: 440, price: 11, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 18 } },
    { id: "c245", name: "招牌脆皮鸭饭", canteen: "京元饭堂", windowName: "大内脆皮鸭", tags: ["饭食","肉食"], calories: 640, price: 13, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 26 } },
    { id: "c246", name: "脆皮五花饭", canteen: "京元饭堂", windowName: "大内脆皮鸭", tags: ["饭食","肉食","重口"], calories: 680, price: 14, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 20 } },
    { id: "c247", name: "蜜汁黑金叉烧饭", canteen: "京元饭堂", windowName: "大内脆皮鸭", tags: ["饭食","肉食"], calories: 660, price: 14, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 24 } },
    { id: "c248", name: "黑椒鸡扒饭", canteen: "京元饭堂", windowName: "大内脆皮鸭", tags: ["饭食","肉食"], calories: 620, price: 14, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 26 } },
    { id: "c249", name: "麻辣香锅饭", canteen: "京元饭堂", windowName: "大内脆皮鸭", tags: ["饭食","肉食","重口"], calories: 640, price: 12, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 22 } },
    { id: "c250", name: "香油鸡饭", canteen: "京元饭堂", windowName: "大内脆皮鸭", tags: ["饭食","肉食"], calories: 600, price: 13, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 26 } },
    { id: "c251", name: "冒菜·五花肉套餐", canteen: "京元饭堂", windowName: "川悦冒菜", tags: ["肉食","重口"], calories: 520, price: 11, nutrition: { iron: 2.6, zinc: 3.2, vitaminA: 60, vitaminC: 6, protein: 20 } },
    { id: "c252", name: "冒菜·里脊肉套餐", canteen: "京元饭堂", windowName: "川悦冒菜", tags: ["肉食","重口"], calories: 500, price: 11, nutrition: { iron: 2.6, zinc: 3.2, vitaminA: 60, vitaminC: 6, protein: 22 } },
    { id: "c253", name: "冒菜·肥牛套餐", canteen: "京元饭堂", windowName: "川悦冒菜", tags: ["肉食","重口"], calories: 560, price: 14, nutrition: { iron: 2.6, zinc: 3.2, vitaminA: 60, vitaminC: 6, protein: 24 } },
    { id: "c254", name: "水煮肉片", canteen: "京元饭堂", windowName: "爱米渔", tags: ["肉食","重口"], calories: 480, price: 13, nutrition: { iron: 2.6, zinc: 3.2, vitaminA: 60, vitaminC: 6, protein: 22 } },
    { id: "c255", name: "水煮鸡腿肉", canteen: "京元饭堂", windowName: "爱米渔", tags: ["肉食","重口"], calories: 460, price: 13, nutrition: { iron: 2.6, zinc: 3.2, vitaminA: 60, vitaminC: 6, protein: 24 } },
    { id: "c256", name: "水煮黑鱼", canteen: "京元饭堂", windowName: "爱米渔", tags: ["肉食","高蛋白"], calories: 420, price: 14, nutrition: { iron: 2.6, zinc: 3.2, vitaminA: 60, vitaminC: 6, protein: 26 } },
    { id: "c257", name: "水煮龙利鱼", canteen: "京元饭堂", windowName: "爱米渔", tags: ["肉食","高蛋白"], calories: 400, price: 14, nutrition: { iron: 2.6, zinc: 3.2, vitaminA: 60, vitaminC: 6, protein: 26 } },
    { id: "c258", name: "水煮牛肉", canteen: "京元饭堂", windowName: "爱米渔", tags: ["肉食","高蛋白"], calories: 500, price: 15, nutrition: { iron: 2.6, zinc: 3.2, vitaminA: 60, vitaminC: 6, protein: 28 } },
    { id: "c259", name: "水煮鲜虾", canteen: "京元饭堂", windowName: "爱米渔", tags: ["肉食","高蛋白"], calories: 440, price: 15, nutrition: { iron: 2.6, zinc: 3.2, vitaminA: 60, vitaminC: 6, protein: 24 } },
    { id: "c260", name: "牛肉粉", canteen: "京元饭堂", windowName: "爱米渔", tags: ["面食","肉食"], calories: 520, price: 14, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 24 } },
    { id: "c261", name: "龙利鱼粉", canteen: "京元饭堂", windowName: "爱米渔", tags: ["面食","高蛋白"], calories: 440, price: 13, nutrition: { iron: 2, zinc: 2.2, vitaminA: 120, vitaminC: 10, protein: 22 } },
    { id: "c262", name: "鸡腿饭", canteen: "京元饭堂", windowName: "北海小镇", tags: ["饭食","肉食"], calories: 560, price: 12, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 24 } },
    { id: "c263", name: "鸭腿饭", canteen: "京元饭堂", windowName: "北海小镇", tags: ["饭食","肉食"], calories: 580, price: 13, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 26 } },
    { id: "c264", name: "照烧鸡排套餐", canteen: "京元饭堂", windowName: "北海小镇", tags: ["饭食","肉食"], calories: 600, price: 13, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 26 } },
    { id: "c265", name: "吮指脆皮鸡排饭", canteen: "京元饭堂", windowName: "猪角猪脚饭", tags: ["饭食","肉食"], calories: 660, price: 15, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 26 } },
    { id: "c266", name: "隆江猪脚饭", canteen: "京元饭堂", windowName: "猪角猪脚饭", tags: ["饭食","肉食"], calories: 680, price: 15, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 24 } },
    { id: "c267", name: "台湾卤肉饭", canteen: "京元饭堂", windowName: "猪角猪脚饭", tags: ["饭食","肉食"], calories: 640, price: 14, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 18 } },
    { id: "c268", name: "五香卤鸡腿饭", canteen: "京元饭堂", windowName: "猪角猪脚饭", tags: ["饭食","肉食"], calories: 620, price: 14, nutrition: { iron: 2.2, zinc: 2.8, vitaminA: 90, vitaminC: 8, protein: 26 } },
  ];

  const RULES = [
    {
      label: "清淡",
      words: ["清淡", "清口", "不辣", "养胃", "少油"],
      test: (dish) =>
        hasTag(dish, ["清淡", "清口", "不辣", "养胃", "少油"]) ||
        /清蒸|白灼|清汤|清炒/.test(dish.name),
    },
    {
      label: "低卡",
      words: ["减肥", "减脂", "低卡", "低脂", "轻食", "瘦", "热量"],
      test: (dish) =>
        dish.calories <= 350 || hasTag(dish, ["低卡", "减脂", "轻食"]),
    },
    {
      label: "肉食",
      words: ["肉", "荤", "鸡", "鱼", "牛", "猪", "排骨", "蛋白"],
      test: (dish) =>
        hasTag(dish, ["肉", "荤", "鸡", "鱼", "牛", "猪", "排骨", "蛋白"]) ||
        /鸡腿|鸡胸|滑鸡|烤鸡|炸鸡|烧鸡|鱼|牛|猪|排骨|肉/.test(dish.name),
    },
    {
      label: "重口",
      words: ["重口", "辣", "够味", "香辣", "下饭", "微辣"],
      test: (dish) =>
        hasTag(dish, ["重口", "辣", "香辣", "下饭", "微辣"]) ||
        /香辣|麻辣|红烧|干锅/.test(dish.name),
    },
    {
      label: "素食",
      words: ["素", "蔬菜", "青菜", "吃草"],
      test: (dish) => hasTag(dish, ["素", "蔬"]) || /豆腐|时蔬|青菜/.test(dish.name),
    },
  ];

  const TAG_TONE = {
    清淡: "green",
    低卡: "green",
    减脂: "green",
    轻食: "green",
    素食: "green",
    肉食: "orange",
    重口: "orange",
    香辣: "orange",
    微辣: "orange",
    高热量: "orange",
    高蛋白: "neutral",
    暖胃: "neutral",
    家常: "neutral",
    面食: "neutral",
    饭食: "neutral",
    汤品: "neutral",
    滋补: "neutral",
    小吃: "neutral",
    面点: "neutral",
  };

  function createId(prefix) {
    return (
      (prefix || "d") +
      "-" +
      Date.now().toString(36) +
      "-" +
      Math.random().toString(36).slice(2, 7)
    );
  }

  function hasTag(dish, words) {
    return (dish.tags || []).some((tag) =>
      words.some((word) => tag.includes(word))
    );
  }

  function parseTags(value) {
    const list = Array.isArray(value)
      ? value
      : String(value == null ? "" : value).split(/[,，、;；\s]+/);
    const seen = new Set();
    const result = [];

    for (const item of list) {
      const tag = String(item).trim().replace(/^#+/, "");
      if (!tag || tag.length > MAX_TAG_LENGTH) continue;
      if (seen.has(tag)) continue;
      seen.add(tag);
      result.push(tag);
      if (result.length >= MAX_TAGS) break;
    }

    return result;
  }

  function clampCalories(value) {
    const number = Number(value);
    if (!Number.isFinite(number)) return 0;
    return Math.min(Math.max(Math.round(number), 0), MAX_CALORIES);
  }

  function normalizePrice(value) {
    const number = Number(value);
    if (!Number.isFinite(number) || number <= 0) return 0;
    return Math.round(Math.min(number, 200) * 10) / 10;
  }

  function emptyNutrition() {
    return NUTRIENTS.reduce((result, item) => {
      result[item.key] = 0;
      return result;
    }, {});
  }

  function normalizeNutrition(raw) {
    return NUTRIENTS.reduce((result, item) => {
      const rawValue = Number(raw && raw[item.key]);
      result[item.key] = Number.isFinite(rawValue) && rawValue > 0
        ? Math.round(Math.min(rawValue, item.max) * 10) / 10
        : 0;
      return result;
    }, {});
  }

  function nutritionShare(key, value) {
    const nutrient = NUTRIENT_MAP[key];
    if (!nutrient) return 0;
    return (Number(value) || 0) / nutrient.target;
  }

  function nutrientLevel(key, value) {
    const share = nutritionShare(key, value);
    if (share >= 0.35) return "high";
    if (share >= 0.15) return "mid";
    return "low";
  }

  function normalizeDish(raw) {
    if (!raw || typeof raw !== "object") return null;
    const name = String(raw.name == null ? "" : raw.name).trim();
    if (!name) return null;

    const preset = DEFAULT_DISHES.find((dish) => dish.name === name);
    let nutrition = normalizeNutrition(raw.nutrition);
    if (!raw.nutrition && preset) nutrition = { ...preset.nutrition };

    let price = normalizePrice(raw.price);
    if (raw.price == null && preset) price = preset.price;

    return {
      id: raw.id ? String(raw.id) : createId("d"),
      name: name.slice(0, 20),
      canteen: String(raw.canteen || "未标注食堂").trim().slice(0, 20),
      windowName: String(raw.windowName || raw.window || "综合窗口")
        .trim()
        .slice(0, 20),
      tags: parseTags(raw.tags),
      calories: clampCalories(raw.calories),
      price,
      nutrition,
    };
  }

  function cloneDefaults() {
    return DEFAULT_DISHES.map((dish) => ({
      ...dish,
      tags: dish.tags.slice(),
      nutrition: { ...dish.nutrition },
    }));
  }

  function validateDish(draft) {
    const errors = {};
    const name = String((draft && draft.name) || "").trim();
    const canteen = String((draft && draft.canteen) || "").trim();
    const windowName = String(
      (draft && (draft.windowName || draft.window)) || ""
    ).trim();
    const tags = parseTags(draft && draft.tags);
    const calories = Number(draft && draft.calories);

    if (!name) errors.name = "请填写菜品名称";
    else if (name.length > 20) errors.name = "菜名最多 20 个字";

    if (!canteen) errors.canteen = "请填写所属食堂";
    else if (canteen.length > 20) errors.canteen = "食堂名称最多 20 个字";

    if (!windowName) errors.window = "请填写窗口名称";
    else if (windowName.length > 20) errors.window = "窗口名称最多 20 个字";

    if (!tags.length) errors.tags = "至少填写一个口味标签";

    if (!Number.isFinite(calories) || calories < 1 || calories > MAX_CALORIES) {
      errors.calories = `热量需在 1 - ${MAX_CALORIES} 大卡之间`;
    }

    const price = Number(draft && draft.price);
    if (!Number.isFinite(price) || price <= 0 || price > 200) {
      errors.price = "价格需在 0.1 - 200 元之间";
    }

    const badNutrients = [];
    NUTRIENTS.forEach((item) => {
      const raw = draft && draft.nutrition ? draft.nutrition[item.key] : 0;
      if (raw === "" || raw == null) return;
      const value = Number(raw);
      if (!Number.isFinite(value) || value < 0 || value > item.max) {
        badNutrients.push(item.label);
      }
    });
    if (badNutrients.length) {
      errors.nutrition = `${badNutrients.join("、")}的数值超出合理范围`;
    }

    return { ok: Object.keys(errors).length === 0, errors };
  }

  function matchDishes(text, dishes) {
    const source = Array.isArray(dishes) ? dishes : [];
    const query = String(text || "");
    const hits = RULES.filter((rule) =>
      rule.words.some((word) => query.includes(word))
    );

    if (!hits.length) {
      return { recognized: false, dishes: [], labels: [], relaxed: false };
    }

    const groups = hits.map((rule) => source.filter(rule.test));
    let result = groups.reduce(
      (acc, group) => acc.filter((dish) => group.includes(dish)),
      groups[0]
    );
    let relaxed = false;

    if (!result.length) {
      result = Array.from(new Set(groups.flat()));
      relaxed = true;
    }

    return {
      recognized: true,
      dishes: result,
      labels: hits.map((rule) => rule.label),
      relaxed,
    };
  }

  function heatColor(calories) {
    if (calories <= 250) return "#4FA97A";
    if (calories <= 450) return "#DFA03C";
    return "#DE6B4A";
  }

  function dateString(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function shiftDate(base, days) {
    const copy = new Date(base.getFullYear(), base.getMonth(), base.getDate());
    copy.setDate(copy.getDate() + days);
    return copy;
  }

  function normalizeMeal(raw) {
    if (!raw || typeof raw !== "object") return null;
    const date = String(raw.date || "").slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
    const dishName = String(raw.dishName || "").trim();
    if (!dishName) return null;
    const meal = Object.prototype.hasOwnProperty.call(MEAL_LABELS, raw.meal)
      ? raw.meal
      : "lunch";

    return {
      id: raw.id ? String(raw.id) : createId("m"),
      date,
      meal,
      dishId: String(raw.dishId || ""),
      dishName: dishName.slice(0, 20),
      canteen: String(raw.canteen || "").trim().slice(0, 20),
      windowName: String(raw.windowName || "").trim().slice(0, 20),
      calories: clampCalories(raw.calories),
      price: normalizePrice(raw.price),
      nutrition: normalizeNutrition(raw.nutrition),
      createdAt: Number(raw.createdAt) || 0,
    };
  }

  function createDefaultMeals(today) {
    const base = today instanceof Date ? today : new Date();
    const plan = [
      [-1, "lunch", "红烧牛肉面"],
      [-1, "dinner", "牛肉蛋炒饭"],
      [-2, "lunch", "红烧牛肉面"],
      [-2, "dinner", "香菇滑鸡"],
      [-3, "lunch", "红烧牛肉面"],
      [-3, "dinner", "大盘鸡拌面"],
    ];

    return plan.map(([offset, meal, name], index) => {
      const dish = DEFAULT_DISHES.find((item) => item.name === name);
      return {
        id: `m-seed-${index + 1}`,
        date: dateString(shiftDate(base, offset)),
        meal,
        dishId: dish.id,
        dishName: dish.name,
        canteen: dish.canteen,
        windowName: dish.windowName,
        calories: dish.calories,
        price: dish.price,
        nutrition: { ...dish.nutrition },
        createdAt: Date.now() - index * 1000,
      };
    });
  }

  function loadMeals(storage) {
    if (!storage) {
      return { meals: createDefaultMeals(), seeded: true, error: "unavailable" };
    }

    let raw = null;
    try {
      raw = storage.getItem(MEALS_KEY);
    } catch (error) {
      return { meals: createDefaultMeals(), seeded: true, error: "read" };
    }

    if (!raw) {
      const meals = createDefaultMeals();
      saveMeals(storage, meals);
      return { meals, seeded: true, error: null };
    }

    let parsed = null;
    try {
      parsed = JSON.parse(raw);
    } catch (error) {
      const meals = createDefaultMeals();
      saveMeals(storage, meals);
      return { meals, seeded: true, error: "parse" };
    }

    const list = Array.isArray(parsed)
      ? parsed.map(normalizeMeal).filter(Boolean)
      : [];

    if (!list.length) {
      const meals = createDefaultMeals();
      saveMeals(storage, meals);
      return { meals, seeded: true, error: "empty" };
    }

    // 旧版示例记录（未被用户改动）升级为"连续三天同菜"的新示例
    const allSeed =
      list.length === 6 &&
      list.every((meal) => String(meal.id).startsWith("m-seed-"));
    const upgraded = list.some(
      (meal) => meal.id === "m-seed-1" && meal.dishName === "红烧牛肉面"
    );
    if (allSeed && !upgraded) {
      const meals = createDefaultMeals();
      saveMeals(storage, meals);
      return { meals, seeded: true, error: null };
    }

    return { meals: list, seeded: false, error: null };
  }

  function saveMeals(storage, meals) {
    if (!storage) return false;
    try {
      storage.setItem(MEALS_KEY, JSON.stringify(meals));
      return true;
    } catch (error) {
      return false;
    }
  }

  function loadSymptoms(storage) {
    if (!storage) return { symptoms: [], error: "unavailable" };
    let raw = null;
    try {
      raw = storage.getItem(SYMPTOMS_KEY);
    } catch (error) {
      return { symptoms: [], error: "read" };
    }
    if (!raw) return { symptoms: [], error: null };

    try {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return { symptoms: [], error: "parse" };
      const keys = parsed.filter((key) => SYMPTOM_MAP[key]).slice(0, SYMPTOMS.length);
      return { symptoms: Array.from(new Set(keys)), error: null };
    } catch (error) {
      return { symptoms: [], error: "parse" };
    }
  }

  function saveSymptoms(storage, symptoms) {
    if (!storage) return false;
    try {
      storage.setItem(SYMPTOMS_KEY, JSON.stringify(symptoms || []));
      return true;
    } catch (error) {
      return false;
    }
  }

  function selectRecentMeals(meals, options) {
    const config = options || {};
    const now = config.now instanceof Date ? config.now : new Date();
    const maxDays = config.maxDays || RECENT_DAYS;
    const windowDays = config.windowDays || RECENT_WINDOW;
    const list = (Array.isArray(meals) ? meals : []).filter(
      (meal) => meal && meal.date && meal.dishName
    );

    if (!list.length) {
      return { list, recent: [], dates: [], subset: [], days: 0, maxDays, now };
    }

    const today = dateString(now);
    const start = dateString(shiftDate(now, -(windowDays - 1)));
    let recent = list.filter((meal) => meal.date >= start && meal.date <= today);

    if (!recent.length) {
      recent = list
        .slice()
        .sort((a, b) => b.date.localeCompare(a.date))
        .slice(0, 12);
    }

    const dates = Array.from(new Set(recent.map((meal) => meal.date)))
      .sort((a, b) => b.localeCompare(a))
      .slice(0, maxDays);
    const subset = recent.filter((meal) => dates.includes(meal.date));

    return {
      list,
      recent,
      dates,
      subset,
      days: dates.length || 1,
      maxDays,
      now,
    };
  }

  function analyzeMeals(meals, options) {
    const selection = selectRecentMeals(meals, options);
    const { subset, dates } = selection;

    if (!subset.length) {
      return {
        hasData: false,
        days: 0,
        count: 0,
        dates: [],
        totals: emptyNutrition(),
        ratios: {},
        gaps: [],
        balanced: false,
      };
    }

    const days = dates.length || 1;
    const totals = emptyNutrition();
    subset.forEach((meal) => {
      NUTRIENTS.forEach((item) => {
        totals[item.key] += Number(meal.nutrition && meal.nutrition[item.key]) || 0;
      });
    });
    NUTRIENTS.forEach((item) => {
      totals[item.key] = Math.round(totals[item.key] * 10) / 10;
    });

    const ratios = {};
    const gaps = [];
    NUTRIENTS.forEach((item) => {
      const target = item.target * days;
      const ratio = target > 0 ? totals[item.key] / target : 0;
      ratios[item.key] = ratio;
      if (ratio < GAP_THRESHOLD) {
        gaps.push({
          key: item.key,
          label: item.label,
          short: item.short,
          unit: item.unit,
          target: item.target,
          ratio,
          total: totals[item.key],
          days,
        });
      }
    });
    gaps.sort((a, b) => a.ratio - b.ratio);

    return {
      hasData: true,
      days,
      count: subset.length,
      dates,
      totals,
      ratios,
      gaps,
      balanced: gaps.length === 0,
    };
  }

  function summarizeSpending(meals, options) {
    const config = options || {};
    const now = config.now instanceof Date ? config.now : new Date();
    const records = (Array.isArray(meals) ? meals : []).filter(
      (meal) => meal && meal.date && meal.dishName
    );
    const priced = records.filter((meal) => Number(meal.price) > 0);

    const todayStr = dateString(now);
    const yesterdayStr = dateString(shiftDate(now, -1));
    const weekday = (now.getDay() + 6) % 7;
    const weekStart = dateString(shiftDate(now, -weekday));
    const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
    const lastMonthStart = dateString(
      new Date(now.getFullYear(), now.getMonth() - 1, 1)
    );
    const lastMonthEnd = dateString(new Date(now.getFullYear(), now.getMonth(), 0));

    const summarize = (items) => {
      const total =
        Math.round(
          items.reduce((sum, meal) => sum + Number(meal.price || 0), 0) * 10
        ) / 10;
      const days = new Set(items.map((meal) => meal.date)).size;
      return {
        total,
        count: items.length,
        days,
        average: days ? Math.round((total / days) * 10) / 10 : 0,
        items: items.slice().sort((a, b) => b.date.localeCompare(a.date)),
      };
    };

    const within = (meal, start, end) =>
      meal.date >= start && meal.date <= end;

    return {
      today: summarize(priced.filter((meal) => meal.date === todayStr)),
      yesterday: summarize(priced.filter((meal) => meal.date === yesterdayStr)),
      week: summarize(priced.filter((meal) => within(meal, weekStart, todayStr))),
      month: summarize(priced.filter((meal) => within(meal, monthStart, todayStr))),
      lastMonth: summarize(
        priced.filter((meal) => within(meal, lastMonthStart, lastMonthEnd))
      ),
      all: summarize(priced),
      missingPriceCount: records.length - priced.length,
      weekStart,
      monthStart,
    };
  }

  function analyzeRepetition(meals, options) {
    const config = options || {};
    const selection = selectRecentMeals(meals, {
      ...config,
      maxDays: config.maxDays || 5,
    });
    const subset = selection.subset;

    if (!subset.length) {
      return {
        hasData: false,
        items: [],
        top: null,
        repetitive: false,
        monotonous: false,
        variety: 0,
        heavyRatio: 0,
        count: 0,
      };
    }

    const byDish = new Map();
    subset.forEach((meal) => {
      if (!byDish.has(meal.dishName)) {
        byDish.set(meal.dishName, {
          dishName: meal.dishName,
          dates: new Set(),
          count: 0,
          calories: 0,
        });
      }
      const entry = byDish.get(meal.dishName);
      entry.dates.add(meal.date);
      entry.count += 1;
      entry.calories = Math.max(entry.calories, meal.calories || 0);
    });

    const items = Array.from(byDish.values())
      .map((entry) => {
        const sorted = Array.from(entry.dates).sort((a, b) => b.localeCompare(a));
        let streak = 1;
        for (let index = 1; index < sorted.length; index += 1) {
          const previous = new Date(`${sorted[index - 1]}T00:00:00`);
          const current = new Date(`${sorted[index]}T00:00:00`);
          const diffDays = Math.round((previous - current) / 86400000);
          if (diffDays === 1) streak += 1;
          else break;
        }
        return {
          dishName: entry.dishName,
          dayCount: entry.dates.size,
          count: entry.count,
          streak,
          calories: entry.calories,
          dates: sorted,
        };
      })
      .sort(
        (a, b) =>
          b.streak - a.streak || b.dayCount - a.dayCount || b.count - a.count
      );

    const top = items[0] || null;
    const repetitive = items.some((item) => item.streak >= 2 || item.dayCount >= 3);
    const variety = items.length;
    const monotonous =
      repetitive || (variety <= 2 && subset.length >= 4);
    const heavyCount = subset.filter((meal) => (meal.calories || 0) >= 600).length;

    return {
      hasData: true,
      items,
      top,
      repetitive,
      monotonous,
      variety,
      heavyRatio: subset.length ? heavyCount / subset.length : 0,
      count: subset.length,
    };
  }

  function diagnose(meals, symptomKeys, options) {
    const analysis = analyzeMeals(meals, options);
    const repetition = analyzeRepetition(meals, options);
    const keys = Array.isArray(symptomKeys) ? symptomKeys : [];
    const symptoms = Array.from(new Set(keys))
      .map((key) => SYMPTOM_MAP[key])
      .filter(Boolean)
      .map((symptom) => ({
        key: symptom.key,
        label: symptom.label,
        badge: symptom.badge,
        quick: Boolean(symptom.quick),
        nutrients: symptom.nutrients.slice(),
        prefers: symptom.prefers || null,
        explain: symptom.explain || "",
        redFlags: symptom.redFlags || "",
      }));

    const focusMap = new Map();
    analysis.gaps.forEach((gap) => {
      focusMap.set(gap.key, {
        key: gap.key,
        label: gap.label,
        short: gap.short,
        weight: 0.6 + (1 - Math.min(gap.ratio, 1)),
        fromGap: true,
        fromSymptom: false,
      });
    });

    symptoms.forEach((symptom) => {
      symptom.nutrients.forEach((key) => {
        const nutrient = NUTRIENT_MAP[key];
        if (!nutrient) return;
        const existing = focusMap.get(key);
        if (existing) {
          existing.weight = Math.min(existing.weight + 0.45, 2.2);
          existing.fromSymptom = true;
        } else {
          focusMap.set(key, {
            key,
            label: nutrient.label,
            short: nutrient.short,
            weight: 0.85,
            fromGap: false,
            fromSymptom: true,
          });
        }
      });
    });

    const focus = Array.from(focusMap.values()).sort(
      (a, b) => b.weight - a.weight
    );

    const preferences = {
      fresh: symptoms.some((symptom) => symptom.prefers === "fresh"),
      light: symptoms.some((symptom) => symptom.prefers === "light"),
      veggie: symptoms.some((symptom) => symptom.prefers === "veggie"),
    };
    const needsFresh =
      repetition.monotonous ||
      repetition.heavyRatio >= 0.5 ||
      preferences.fresh ||
      preferences.light;

    return {
      hasData: analysis.hasData,
      analysis,
      repetition,
      symptoms,
      focus,
      preferences,
      needsFresh,
    };
  }

  function isFreshDish(dish) {
    const tags = dish.tags || [];
    return (
      tags.includes("清淡") ||
      tags.includes("素食") ||
      tags.includes("低卡") ||
      dish.calories <= 380 ||
      /时蔬|沙拉|汤|青菜|白灼/.test(dish.name)
    );
  }

  function preferenceMatches(dish, preference) {
    if (preference === "veggie") {
      return (
        hasTag(dish, ["素", "蔬"]) ||
        /时蔬|青菜|沙拉|蔬菜|豆腐/.test(dish.name)
      );
    }
    if (preference === "light") {
      return (
        hasTag(dish, ["清淡", "暖胃"]) ||
        /汤|粥|面|蒸|炖/.test(dish.name)
      );
    }
    return isFreshDish(dish);
  }

  function collectSymptomBadges(dish, symptoms) {
    const nutrition = dish.nutrition || {};
    const badges = [];

    symptoms.forEach((symptom) => {
      if (badges.length >= 2) return;
      const threshold = Math.min(2, symptom.nutrients.length);
      const covered = symptom.nutrients.filter(
        (key) => nutritionShare(key, nutrition[key]) >= 0.25
      ).length;
      if (threshold > 0 && covered >= threshold) {
        if (!badges.some((badge) => badge.text === symptom.badge)) {
          badges.push({
            text: symptom.badge,
            tone: "warm",
            symptom: symptom.key,
          });
        }
      }
    });

    return badges.slice(0, 2);
  }

  function pickSymptomBadge(dish, symptoms) {
    return collectSymptomBadges(dish, symptoms)[0] || null;
  }

  function recommendForDiagnosis(diagnosis, dishes, limit) {
    const source = Array.isArray(dishes) ? dishes : [];
    const max = limit || 5;
    const focus = (diagnosis && diagnosis.focus) || [];
    const symptoms = (diagnosis && diagnosis.symptoms) || [];
    const needsFresh = Boolean(diagnosis && diagnosis.needsFresh);
    const preferences = (diagnosis && diagnosis.preferences) || {};
    const comfort =
      needsFresh ||
      preferences.fresh ||
      preferences.light ||
      preferences.veggie;
    const scored = [];

    source.forEach((dish) => {
      const nutrition = dish.nutrition || {};
      let score = 0;
      const hits = [];

      focus.forEach((item) => {
        const share = nutritionShare(item.key, nutrition[item.key]);
        if (share <= 0) return;
        score += share * item.weight;
        if (share >= 0.12) hits.push(item.key);
      });

      const fresh = isFreshDish(dish);
      if (comfort) {
        if (fresh) score += 0.5;
        if (dish.calories >= 650) score -= 0.35;
        else if (dish.calories <= 300) score += 0.15;
      }
      if (preferences.veggie && preferenceMatches(dish, "veggie")) {
        score += 0.45;
      }
      if (preferences.light) {
        if (hasTag(dish, ["清淡", "暖胃"])) score += 0.2;
        if (hasTag(dish, ["重口"])) score -= 0.25;
      }
      if (dish.calories > 600) score *= 0.92;

      const softMatch = ["fresh", "light", "veggie"].some(
        (preference) =>
          preferences[preference] && preferenceMatches(dish, preference)
      );

      if (!hits.length && !(comfort && (fresh || softMatch))) return;
      if (score <= 0) return;

      scored.push({ dish, score, hits, badges: [] });
    });

    if (!scored.length) {
      return recommendBalanced(source, max).map((item) => ({
        dish: item.dish,
        score: item.score,
        hits: [],
        badges: [],
      }));
    }

    scored.sort(
      (a, b) => b.score - a.score || a.dish.calories - b.dish.calories
    );
    const top = scored.slice(0, max);

    top.forEach((item, index) => {
      const badges = collectSymptomBadges(item.dish, symptoms);

      if (
        index < 3 &&
        needsFresh &&
        isFreshDish(item.dish) &&
        badges.length < 2 &&
        !badges.some((badge) => badge.text === "解腻推荐")
      ) {
        badges.push({ text: "解腻推荐", tone: "fresh" });
      }

      if (index < 2 && badges.length < 2) {
        const preferenceSymptom = symptoms.find(
          (symptom) =>
            symptom.prefers &&
            preferenceMatches(item.dish, symptom.prefers) &&
            !badges.some((badge) => badge.text === symptom.badge)
        );
        if (preferenceSymptom) {
          badges.push({
            text: preferenceSymptom.badge,
            tone: "warm",
            symptom: preferenceSymptom.key,
          });
        }
      }

      item.badges = badges.slice(0, 2);
    });

    return top;
  }

  function recommendForGaps(gaps, dishes, limit) {
    const source = Array.isArray(dishes) ? dishes : [];
    const max = limit || 5;
    const scored = [];

    source.forEach((dish) => {
      const nutrition = dish.nutrition || {};
      let score = 0;
      const hits = [];

      gaps.forEach((gap) => {
        const share = nutritionShare(gap.key, nutrition[gap.key]);
        if (share <= 0) return;
        score += share * (1 + (1 - Math.min(gap.ratio, 1)));
        if (share >= 0.12) hits.push(gap.key);
      });

      if (!hits.length || score <= 0) return;
      if (dish.calories > 600) score *= 0.9;
      scored.push({ dish, score, hits });
    });

    scored.sort(
      (a, b) => b.score - a.score || a.dish.calories - b.dish.calories
    );
    return scored.slice(0, max);
  }

  function recommendBalanced(dishes, limit) {
    const source = Array.isArray(dishes) ? dishes : [];
    const max = limit || 4;
    const scored = source.map((dish) => {
      const nutrition = dish.nutrition || {};
      const score = NUTRIENTS.reduce(
        (sum, item) =>
          sum + Math.min(nutritionShare(item.key, nutrition[item.key]), 0.5),
        0
      );
      return { dish, score, hits: [] };
    });

    scored.sort(
      (a, b) => b.score - a.score || a.dish.calories - b.dish.calories
    );
    return scored.slice(0, max);
  }

  function healthHintFor(dishes) {
    const list = Array.isArray(dishes) ? dishes : [];
    const hot = list
      .filter((dish) => dish.calories >= 500)
      .sort((a, b) => b.calories - a.calories)[0];
    if (!hot) return "";
    return `小提示：${hot.name}每份约 ${hot.calories} 大卡，热量偏高，建议搭配一份蔬菜或清汤一起吃。`;
  }

  function loadDishes(storage) {
    const fallback = () => ({
      dishes: cloneDefaults(),
      source: "default",
      error: null,
    });

    if (!storage) return { ...fallback(), error: "unavailable" };

    let raw = null;
    try {
      raw = storage.getItem(STORAGE_KEY);
    } catch (error) {
      return { ...fallback(), error: "read" };
    }

    if (!raw) {
      saveDishes(storage, cloneDefaults());
      return fallback();
    }

    let parsed = null;
    try {
      parsed = JSON.parse(raw);
    } catch (error) {
      saveDishes(storage, cloneDefaults());
      return { ...fallback(), error: "parse" };
    }

    const list = Array.isArray(parsed)
      ? parsed.map(normalizeDish).filter(Boolean)
      : [];

    if (!list.length) {
      saveDishes(storage, cloneDefaults());
      return { ...fallback(), error: "empty" };
    }

    const legacyNames = new Set([
      "清蒸鲈鱼片",
      "番茄鸡蛋面",
      "香菇滑鸡饭",
      "香辣鸡腿饭",
      "白灼时蔬",
      "红烧牛肉饭",
      "麻婆豆腐",
      "玉米排骨汤",
      "鸡胸肉沙拉",
      "扬州炒饭",
    ]);
    const hasCurrent = list.some(
      (dish) => /^c\d+$/.test(dish.id) || dish.name === "肉多多拉面"
    );
    if (!hasCurrent) {
      const customs = list.filter(
        (dish) => !legacyNames.has(dish.name) && !/^d\d+$/.test(dish.id)
      );
      const merged = [...cloneDefaults(), ...customs];
      saveDishes(storage, merged);
      return { dishes: merged, source: "migrated", error: null };
    }

    return { dishes: list, source: "stored", error: null };
  }

  function saveDishes(storage, dishes) {
    if (!storage) return false;
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify(dishes));
      return true;
    } catch (error) {
      return false;
    }
  }

  return {
    STORAGE_KEY,
    MEALS_KEY,
    SYMPTOMS_KEY,
    MAX_CALORIES,
    MAX_TAGS,
    GAP_THRESHOLD,
    CAMPUS,
    CANTEENS,
    WINDOWS,
    COMMON_TAGS,
    MEAL_LABELS,
    NUTRIENTS,
    NUTRIENT_MAP,
    SYMPTOMS,
    SYMPTOM_MAP,
    DEFAULT_DISHES,
    TAG_TONE,
    createId,
    parseTags,
    normalizeDish,
    normalizeNutrition,
    cloneDefaults,
    validateDish,
    matchDishes,
    heatColor,
    nutrientLevel,
    nutritionShare,
    dateString,
    normalizeMeal,
    createDefaultMeals,
    loadMeals,
    saveMeals,
    loadSymptoms,
    saveSymptoms,
    selectRecentMeals,
    analyzeMeals,
    summarizeSpending,
    analyzeRepetition,
    diagnose,
    isFreshDish,
    preferenceMatches,
    pickSymptomBadge,
    collectSymptomBadges,
    recommendForDiagnosis,
    recommendForGaps,
    recommendBalanced,
    healthHintFor,
    loadDishes,
    saveDishes,
  };
});