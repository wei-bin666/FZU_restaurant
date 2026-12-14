(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(require("./data.js"));
  } else {
    root.FzuBrain = factory(root.DishData);
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function (D) {
  "use strict";

  const INTENTS = {
    SYMPTOM: "symptom",
    TASTE: "taste",
    RECOMMEND: "recommend",
    INFO: "info",
    MORE: "more",
    CONFIRM: "confirm",
    RECORDS: "records",
    SPENDING: "spending",
    ACTION: "action",
    CHAT: "chat",
    MEDICAL: "medical",
    BUDGET: "budget",
    GREETING: "greeting",
    THANKS: "thanks",
    BYE: "bye",
    UNKNOWN: "unknown",
  };

  const RECOMMEND_RE =
    /不知道吃什么|不知道吃啥|不知道咋选|吃什么好|吃啥好|吃啥呢|看着办|随便|你决定|你帮我选|帮我选|帮我推荐|推荐一下|推荐点|推荐啥|来点建议|安排一下|安排下|纠结|选择困难|有啥好吃|有什么好吃|不知道选/;

  const GREETING_RE = /^(你好|您好|hi|hello|hey|在吗|在不在|早上好|中午好|晚上好|早)/i;
  const THANKS_RE = /谢谢|感谢|辛苦|太棒了|真好/;
  const BYE_RE = /再见|拜拜|回头聊|下次聊/;
  const INFO_RE =
    /热量|多少卡|几卡|卡路里|多少大卡|营养|成分|哪个食堂|哪个窗口|在哪|多少钱|价格/;
  const MORE_RE =
    /还有(别的|其他|别的吗|吗)|换(一?个|一批|几个|点)|别的|其他的|再来(点|一)|没有别的/;
  const CONFIRM_RE = /^(好|好的|行|可以|就要这个|就这个|听你的|那就这个|ok|嗯嗯|那就它)/i;

  const RECORDS_RE =
    /(今天|昨天|昨日|前天|这周|本周|上周|最近三天|最近3天|最近一周|最近七天|这几天)[^。！？]{0,8}(吃了|喝过|吃过|吃的是|喝的是)(什么|啥|哪些)|(吃了|喝过|吃过|吃的是|喝的是)(什么|啥|哪些)|饮食记录|我的记录|看看.{0,3}记录|查.{0,3}记录|(这|本|上)周.{0,4}(吃了|喝过)/;

  const SPENDING_RE =
    /花(了|费|销)?[^。！？]{0,8}(多少|几块|几元)|花销|开销|支出|消费|花了多少钱|总共花|一共花/;

  const MEDICAL_RE =
    /吃什么药|用什么药|能吃什么药|能不能吃药|布洛芬|退烧药|感冒药|消炎药|抗生素|怎么治|怎么缓解|严重吗|要不要去医院|用不用去医院|该不该去医院|挂什么科|是什么病|会不会有事/;

  const SELF_RE =
    /你是谁|你叫什么|介绍一下你自己|介绍下你自己|你是机器人|你是ai|你是AI|你是干什么的|你能做什么|你会什么|有什么功能/;

  const META_RE =
    /模型|大模型|调用|算法|推荐(逻辑|原理|流程)|怎么(样)?推荐|如何推荐|怎么实现|如何实现|工作原理|工作机制|背后的/;

  const CHEAP_RE = /便宜|平价|省钱|实惠|吃土|穷学生/;
  const PREMIUM_RE = /吃顿好的|吃好的|好一点|奢侈|犒劳|改善伙食|丰盛/;

  const ACTION_RECORD_RE =
    /(?:我|俺)?(?:今天|昨天|前天)?(?:早上|上午|中午|下午|晚上|早餐|午餐|晚餐|早饭|午饭|晚饭)?(?:吃|喝)了|帮我记(?:一下|一笔|账)|记一下(?:我)?(?:今天|昨天|前天)?(?:吃|喝)/;

  const ACTION_DISH_RE =
    /(?:食谱库|菜单|菜谱).{0,8}(?:加|添加|新增)|(?:加|添加|新增)(?:一)?(?:道|个|份)?(?:新)?(?:菜品|菜)/;

  function detectAction(text, dishes, now) {
    const t = normalizeText(text);
    if (!t) return null;
    const today = now instanceof Date ? now : new Date();

    if (ACTION_DISH_RE.test(t)) {
      const nameMatch = t.match(
        /(?:加|添加|新增)(?:一)?(?:道|个|份)?(?:新)?(?:菜品|菜)?[「"'“]?([^，,。.；;、\d]{2,12})/
      );
      const dishName = nameMatch
        ? nameMatch[1].trim().replace(/^叫/, "")
        : "";
      const price = (t.match(/(\d+(?:\.\d+)?)(?:块|元)/) || [])[1];
      const calories = (t.match(/(\d+)(?:大卡|千卡|卡)/) || [])[1];
      // 铜盘校区仅有京元饭堂一间食堂，食堂名固定，不再臆造其他校区/食堂
      const canteen = "京元饭堂";

      return {
        action: "add_dish",
        params: {
          dishName,
          canteen: canteen || "",
          price: price ? Number(price) : 0,
          calories: calories ? Number(calories) : 0,
        },
      };
    }

    if (ACTION_RECORD_RE.test(t)) {
      const dish = (Array.isArray(dishes) ? dishes : [])
        .filter((item) => t.includes(normalizeText(item.name)))
        .sort(
          (a, b) =>
            normalizeText(b.name).length - normalizeText(a.name).length
        )[0];
      if (!dish) return null;

      let mealType = "lunch";
      if (/早餐|早饭|早上|上午/.test(t)) mealType = "breakfast";
      else if (/晚餐|晚饭|晚上|夜宵/.test(t)) mealType = "dinner";
      else if (/午餐|午饭|中午|下午/.test(t)) mealType = "lunch";
      else {
        const hour = today.getHours();
        mealType = hour < 10 ? "breakfast" : hour < 15 ? "lunch" : "dinner";
      }

      let date = D.dateString(today);
      if (/昨天|昨日/.test(t)) {
        date = D.dateString(
          new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1)
        );
      } else if (/前天/.test(t)) {
        date = D.dateString(
          new Date(today.getFullYear(), today.getMonth(), today.getDate() - 2)
        );
      }

      return {
        action: "add_record",
        params: { dishName: dish.name, mealType, date },
      };
    }

    return null;
  }

  function parseBudget(text) {
    const normalizedText = normalizeText(text);
    const direct = normalizedText.match(/(\d+(?:\.\d+)?)(?:块钱|块|元)/);
    const budgetMatch = normalizedText.match(
      /预算(?:是|就|大概|在)?(\d+(?:\.\d+)?)/
    );
    const raw = (direct && direct[1]) || (budgetMatch && budgetMatch[1]);
    if (!raw) return null;
    const amount = Number(raw);
    if (!Number.isFinite(amount) || amount <= 0 || amount > 500) return null;
    return Math.round(amount * 10) / 10;
  }

  /* ---------- 基础工具 ---------- */

  function normalizeText(text) {
    return String(text == null ? "" : text).replace(
      /[\s,，。！？!?.、~～:：;；"“”'‘’]/g,
      ""
    );
  }

  function unique(list) {
    return Array.from(new Set(list));
  }

  function pick(list) {
    return list[Math.floor(Math.random() * list.length)];
  }

  /* ---------- 理解 ---------- */

  function extractSymptoms(text) {
    const normalized = normalizeText(text);
    if (!normalized) return [];
    return D.SYMPTOMS.filter((symptom) =>
      (symptom.keywords || []).some((keyword) => normalized.includes(keyword))
    );
  }

  function findDish(text, dishes) {
    const normalized = normalizeText(text);
    let best = null;
    (dishes || []).forEach((dish) => {
      const name = normalizeText(dish.name);
      if (!name || !normalized.includes(name)) return;
      if (!best || name.length > normalizeText(best.name).length) best = dish;
    });
    return best;
  }

  function parse(text, dishes) {
    const normalized = normalizeText(text);
    const symptoms = extractSymptoms(text);
    const taste = D.matchDishes(text, dishes || []);
    const dish = findDish(text, dishes || []);
    return {
      normalized,
      symptoms,
      taste,
      dish,
      wantsInfo: Boolean(dish && INFO_RE.test(normalized)),
      wantsRecommend: RECOMMEND_RE.test(normalized),
    };
  }

  function createContext() {
    return {
      lastIntent: null,
      lastSymptoms: [],
      lastDishes: [],
      lastTaste: null,
      turn: 0,
    };
  }

  function nextContext(context, patch) {
    return Object.assign({}, createContext(), context || {}, patch, {
      turn: Number(context && context.turn) + 1 || 1,
    });
  }

  /* ---------- 计划与渲染描述 ---------- */

  function subForDiagnosis(diagnosis) {
    if (!diagnosis || !diagnosis.hasData) return "先记录几顿饭吧";
    const parts = [];
    if (diagnosis.symptoms.length) parts.push(diagnosis.symptoms[0].badge);
    if (diagnosis.analysis.gaps.length) {
      parts.push(
        `补${diagnosis.analysis.gaps
          .slice(0, 2)
          .map((gap) => gap.label)
          .join("、")}`
      );
    } else if (diagnosis.needsFresh) {
      parts.push("清爽解腻");
    }
    return parts.join(" · ") || "营养均衡，保持就好";
  }

  function planFor(meals, dishes, symptomKeys) {
    const diagnosis = D.diagnose(meals, symptomKeys);
    if (!diagnosis.hasData) {
      return {
        diagnosis,
        picks: [],
        focusMap: {},
        badgeMap: {},
        noData: true,
        sub: "先记录几顿饭吧",
      };
    }

    const picks = D.recommendForDiagnosis(diagnosis, dishes, 5);
    const focusMap = {};
    const badgeMap = {};
    picks.forEach((item) => {
      focusMap[item.dish.id] = item.hits || [];
      badgeMap[item.dish.id] = item.badges || [];
    });

    return {
      diagnosis,
      picks,
      focusMap,
      badgeMap,
      noData: false,
      sub: subForDiagnosis(diagnosis),
    };
  }

  function renderDiagnosis(plan) {
    return {
      mode: "diagnosis",
      dishes: plan.picks.map((item) => item.dish),
      focusMap: plan.focusMap,
      badgeMap: plan.badgeMap,
      sub: plan.sub,
      query: null,
    };
  }

  function emptyRender(mode, sub) {
    return {
      mode,
      dishes: [],
      focusMap: {},
      badgeMap: {},
      sub,
      query: null,
    };
  }

  function tasteSub(taste) {
    const labelText = taste.labels.join("、");
    if (!taste.dishes.length) return "暂时没有匹配的菜品";
    if (taste.relaxed) return `按「${labelText}」宽松匹配`;
    return `按「${labelText}」为你筛选`;
  }

  /* ---------- 各类回复 ---------- */

  function noDishesReply(intent, context) {
    return {
      intent,
      text: "食谱库里还没有菜品，先去右上角「管理食谱库」加几道，我才好帮你搭配。",
      render: emptyRender("blank", "食谱库还是空的"),
      context,
    };
  }

  function greetingReply(context) {
    return {
      intent: INTENTS.GREETING,
      text: pick([
        "你好呀，今天感觉怎么样？想吃点什么可以直接说，身体哪里不舒服也能跟我讲。",
        "嗨，我在呢。说说你今天想吃什么，或者哪里不太舒服，我帮你一起想。",
      ]),
      render: null,
      context: nextContext(context, { lastIntent: INTENTS.GREETING }),
    };
  }

  function thanksReply(context) {
    return {
      intent: INTENTS.THANKS,
      text: pick([
        "不客气～好好吃饭比什么都重要。",
        "能帮上就好，记得按时吃饭呀。",
      ]),
      render: null,
      context: nextContext(context, { lastIntent: INTENTS.THANKS }),
    };
  }

  function byeReply(context) {
    return {
      intent: INTENTS.BYE,
      text: "好嘞，去吃饭吧，别饿着。有需要随时回来找我。",
      render: null,
      context: nextContext(context, { lastIntent: INTENTS.BYE }),
    };
  }

  function clarifyReply(context) {
    const hasSymptoms = (context.lastSymptoms || []).length > 0;
    let text;

    if (hasSymptoms) {
      const labels = context.lastSymptoms
        .map((key) => D.SYMPTOM_MAP[key] && D.SYMPTOM_MAP[key].label)
        .filter(Boolean)
        .join("、");
      text = `刚才的${labels}我记着呢～如果你是想让我按这个再推荐点吃的，回「推荐」就行；我也可以帮你看最近的饮食记录和花销。`;
    } else {
      text = pick([
        "这个问题我这边给不了专业答案～不过吃饭的事我在行：可以帮你看最近的饮食记录、算本月花销，或者按预算挑菜。你想先看哪个？",
        "这个我没法回答，不过今天别忘了补点蔬菜和蛋白质。想看具体吃什么，可以说「帮我推荐」或者「15 块能吃什么」。",
        "这超出我的范围啦。我能帮的是：查饮食记录、看营养缺口、按预算或口味选菜、给身体不适一点饮食建议。",
      ]);
    }

    return {
      intent: INTENTS.UNKNOWN,
      text,
      render: null,
      context: nextContext(context, { lastIntent: INTENTS.UNKNOWN }),
    };
  }

  function tasteReply(taste, rawText, context, options) {
    const budget =
      options && typeof options.budget === "number" ? options.budget : null;
    const labelText = taste.labels.join("、");
    const pool =
      budget == null
        ? taste.dishes
        : taste.dishes.filter(
            (dish) => Number(dish.price) > 0 && dish.price <= budget + 0.001
          );

    if (budget != null && !pool.length) {
      return {
        intent: INTENTS.TASTE,
        text: `按「${labelText}」和 ${budget} 元预算，食谱库里暂时没有合适的菜。要不要放宽一点预算，或者换个口味？`,
        render: null,
        context: nextContext(context, { lastIntent: INTENTS.TASTE }),
      };
    }

    const list = pool.length ? pool : taste.dishes;
    let text;

    if (!list.length) {
      text = `按「${labelText}」帮你看了一圈，食谱库里暂时没有合适的菜，换个说法试试？`;
    } else if (taste.relaxed && budget == null) {
      text = `「${labelText}」这个组合有点难同时满足，我把相关的菜都列出来了，一共 ${list.length} 道，看看有没有中意的。`;
    } else {
      const budgetNote = budget == null ? "" : `（${budget} 元预算内）`;
      const lead = pick([
        `收到！按「${labelText}」给你挑了这几样${budgetNote}：`,
        `明白了，想吃${labelText}的，${
          budget == null ? "安排：" : `${budget} 元预算内安排：`
        }`,
        `好嘞，「${labelText}」路线${budgetNote}，这 ${list.length} 道都可以试试：`,
      ]);
      const hint = D.healthHintFor(list);
      text = `${lead}\n${hint || "卡片下面能看到每份的营养素含量。"}`;
    }

    return {
      intent: INTENTS.TASTE,
      text,
      render: {
        mode: "taste",
        dishes: list,
        focusMap: null,
        badgeMap: null,
        sub:
          budget == null
            ? tasteSub(taste)
            : `￥${budget.toFixed(0)} 预算内 · 按「${labelText}」筛选`,
        query: rawText,
      },
      context: nextContext(context, {
        lastIntent: INTENTS.TASTE,
        lastTaste: taste.labels,
        lastDishes: list
          .slice(0, 5)
          .map((dish) => ({ id: dish.id, name: dish.name })),
      }),
    };
  }

  function budgetReply(text, budget, premium, dishes, meals, selected, context) {
    const priced = (Array.isArray(dishes) ? dishes : []).filter(
      (dish) => Number(dish.price) > 0
    );
    const affordable =
      budget == null
        ? priced
        : priced.filter((dish) => dish.price <= budget + 0.001);

    if (!priced.length) {
      return {
        intent: INTENTS.BUDGET,
        text: "食谱库里还没有填写价格的菜品。先去「管理食谱库」补上价格，我就能按预算帮你挑了。",
        render: null,
        context: nextContext(context, { lastIntent: INTENTS.BUDGET }),
      };
    }

    if (!affordable.length) {
      const cheapest = priced.slice().sort((a, b) => a.price - b.price)[0];
      return {
        intent: INTENTS.BUDGET,
        text: `${budget} 元以内暂时没有菜品，最便宜的是「${cheapest.name}」（￥${cheapest.price.toFixed(1)}）。要不要稍微放宽一点预算？`,
        render: null,
        context: nextContext(context, { lastIntent: INTENTS.BUDGET }),
      };
    }

    const keys = unique([...(selected || []), ...(context.lastSymptoms || [])]);
    const plan = planFor(meals, affordable, keys);
    let ranked = plan.picks.slice();

    if (!ranked.length) {
      ranked = affordable
        .slice()
        .sort((a, b) => a.price - b.price)
        .slice(0, 4)
        .map((dish) => ({ dish, score: 0, hits: [], badges: [] }));
    }

    if (premium) {
      ranked.sort((a, b) => b.dish.price - a.dish.price || b.score - a.score);
    }

    const picks = ranked.slice(0, 4);
    const focusMap = {};
    const badgeMap = {};
    picks.forEach((item) => {
      focusMap[item.dish.id] = item.hits || [];
      badgeMap[item.dish.id] = item.badges || [];
    });

    const lines = [];
    if (budget != null) {
      lines.push(`${budget} 元预算内，一共有 ${affordable.length} 道可选：`);
    } else {
      lines.push("想吃好一点的话，这几道比较值得：");
    }

    const first = picks[0].dish;
    const companion = plan.picks
      .map((item) => item.dish)
      .find(
        (dish) =>
          dish.id !== first.id &&
          (budget == null || first.price + dish.price <= budget + 0.001)
      );

    if (companion) {
      const total = Math.round((first.price + companion.price) * 10) / 10;
      lines.push(
        `推荐「${first.name}」（￥${first.price.toFixed(1)}）配「${companion.name}」（￥${companion.price.toFixed(1)}），一共 ${total.toFixed(1)} 元。`
      );
    } else {
      lines.push(
        `推荐「${first.name}」（￥${first.price.toFixed(1)}），单品就在预算内。`
      );
    }

    if (budget != null) {
      const maxPrice = Math.max.apply(
        null,
        affordable.map((dish) => dish.price)
      );
      lines.push(`这些菜最贵的也就 ${maxPrice.toFixed(1)} 元，随便挑不会超支。`);
    }

    return {
      intent: INTENTS.BUDGET,
      text: lines.join("\n"),
      render: {
        mode: "budget",
        dishes: picks.map((item) => item.dish),
        focusMap,
        badgeMap,
        sub:
          budget != null
            ? `￥${budget.toFixed(0)} 预算内 · ${affordable.length} 道可选`
            : "吃点好的",
        query: null,
      },
      context: nextContext(context, {
        lastIntent: INTENTS.BUDGET,
        lastDishes: picks.map((item) => ({
          id: item.dish.id,
          name: item.dish.name,
        })),
      }),
    };
  }

  function infoReply(dish, context) {
    const nutrition = D.NUTRIENTS.map(
      (nutrient) =>
        `${nutrient.label} ${dish.nutrition[nutrient.key]}${nutrient.unit}`
    ).join("、");
    const hot = dish.calories >= 500;
    const text =
      `「${dish.name}」在${dish.canteen}的${dish.windowName}，每份大概 ${dish.calories} 大卡。` +
      `营养上含${nutrition}。` +
      (hot
        ? "热量偏高，吃的时候最好配一份蔬菜或清汤。"
        : "热量比较友好，搭配一份主食就是不错的一餐。");

    return {
      intent: INTENTS.INFO,
      text,
      render: {
        mode: "single",
        dishes: [dish],
        focusMap: null,
        badgeMap: null,
        sub: `「${dish.name}」的营养明细`,
        query: null,
      },
      context: nextContext(context, {
        lastIntent: INTENTS.INFO,
        lastDishes: [{ id: dish.id, name: dish.name }],
      }),
    };
  }

  function consultationReply(options) {
    const { symptoms, context, dishes, meals, selected, mode } = options;

    if (!dishes.length) return noDishesReply(INTENTS.SYMPTOM, context);

    const keys = unique([
      ...(selected || []),
      ...symptoms.map((symptom) => symptom.key),
      ...(mode === "carry" ? context.lastSymptoms || [] : []),
    ]);
    const plan = planFor(meals, dishes, keys);
    const names = symptoms.map((symptom) => symptom.label).join("、");
    const lines = [];

    if (mode === "carry") {
      lines.push(`接着说${names}这件事。`);
    } else if (mode === "selection") {
      lines.push(`你之前在身体反馈里勾了「${names}」，这次我一起考虑进来了。`);
    } else {
      lines.push(
        pick([
          `${names}确实挺影响状态的，先别硬扛。`,
          `听起来不太好受，咱们先看看${names}是怎么回事。`,
          `${names}这种信号别忽略，我从饮食上帮你捋一捋。`,
        ])
      );
    }

    if (mode !== "carry") {
      symptoms.slice(0, 2).forEach((symptom) => {
        if (symptom.explain) lines.push(symptom.explain);
      });
    }

    if (plan.noData) {
      lines.push(
        "我这边还没看到你的饮食记录，先在「饮食记录」里补两顿，我就能结合你最近的吃法一起算了。"
      );
      const fallback = D.recommendBalanced(dishes, 4).map((item) => item.dish);
      const flag = symptoms.map((symptom) => symptom.redFlags).filter(Boolean)[0];
      if (flag) lines.push(flag);
      return {
        intent: INTENTS.SYMPTOM,
        text: lines.join("\n"),
        render: {
          mode: "diagnosis",
          dishes: fallback,
          focusMap: {},
          badgeMap: {},
          sub: "先看看这些清淡的",
          query: null,
        },
        context: nextContext(context, {
          lastIntent: INTENTS.SYMPTOM,
          lastSymptoms: unique(symptoms.map((symptom) => symptom.key)).slice(0, 4),
          lastDishes: fallback.map((dish) => ({ id: dish.id, name: dish.name })),
        }),
      };
    }

    const analysis = plan.diagnosis.analysis;
    const repetition = plan.diagnosis.repetition;

    if (mode !== "carry") {
      if (repetition.repetitive && repetition.top) {
        const top = repetition.top;
        const span =
          top.streak >= 2 ? `连续 ${top.streak} 天` : `最近 ${top.dayCount} 天里`;
        lines.push(
          `我翻了下你最近的记录：${span}有 ${top.count} 顿都是「${top.dishName}」，` +
            `${top.calories >= 600 ? "油水偏重" : "菜色太单一"}，蔬菜和维生素确实有点跟不上。`
        );
      } else if (analysis.gaps.length) {
        const gaps = analysis.gaps.slice(0, 2).map((gap) => gap.label);
        lines.push(
          `你最近 ${analysis.days} 天的记录里，${gaps.join("和")}也补得不太够。`
        );
      }
    }

    if (plan.picks.length) {
      const first = plan.picks[0].dish;
      const second = plan.picks[1] ? plan.picks[1].dish : null;
      const combo = second
        ? `「${first.name}」配「${second.name}」`
        : `「${first.name}」`;
      const place =
        second && second.canteen !== first.canteen
          ? `${first.canteen}和${second.canteen}`
          : first.canteen;
      const nutrients = unique(
        plan.picks.flatMap((item) => (item.hits || []).slice(0, 2))
      )
        .map((key) => D.NUTRIENT_MAP[key].label)
        .slice(0, 3);
      const benefit = nutrients.length
        ? `，正好补点${nutrients.join("、")}`
        : "";
      lines.push(
        `今天先别吃太油腻，去${place}试试${combo}${benefit}，清淡好消化。`
      );
    } else {
      lines.push("食谱库里暂时没有特别合适的菜，先加几道清淡的，我再帮你配。");
    }

    const flag = symptoms.map((symptom) => symptom.redFlags).filter(Boolean)[0];
    if (flag) lines.push(flag);
    lines.push("（这是饮食建议，不能替代医生诊断。）");

    return {
      intent: INTENTS.SYMPTOM,
      text: lines.join("\n"),
      render: renderDiagnosis(plan),
      context: nextContext(context, {
        lastIntent: INTENTS.SYMPTOM,
        lastSymptoms: unique([
          ...symptoms.map((symptom) => symptom.key),
          ...(mode === "carry" ? context.lastSymptoms || [] : []),
        ]).slice(0, 4),
        lastDishes: plan.picks.map((item) => ({
          id: item.dish.id,
          name: item.dish.name,
        })),
      }),
    };
  }

  function recommendReply(options) {
    const { context, dishes, meals, selected } = options;

    if (!dishes.length) return noDishesReply(INTENTS.RECOMMEND, context);

    const selectedSymptoms = (selected || [])
      .map((key) => D.SYMPTOM_MAP[key])
      .filter(Boolean);
    if (selectedSymptoms.length) {
      return consultationReply({
        symptoms: selectedSymptoms,
        context,
        dishes,
        meals,
        selected,
        mode: "selection",
      });
    }

    const carryKeys = context.lastSymptoms || [];
    if (carryKeys.length) {
      const carrySymptoms = carryKeys
        .map((key) => D.SYMPTOM_MAP[key])
        .filter(Boolean);
      if (carrySymptoms.length) {
        return consultationReply({
          symptoms: carrySymptoms,
          context,
          dishes,
          meals,
          selected,
          mode: "carry",
        });
      }
    }

    const plan = planFor(meals, dishes, selected);
    if (plan.noData) {
      return {
        intent: INTENTS.RECOMMEND,
        text: "我还没看到你的饮食记录～先去右上角「饮食记录」补两顿，我就能算出你缺什么了。现在也可以直接说想吃什么口味。",
        render: emptyRender("empty", "先记录几顿饭吧"),
        context: nextContext(context, { lastIntent: INTENTS.RECOMMEND }),
      };
    }

    const diagnosis = plan.diagnosis;
    const analysis = diagnosis.analysis;
    const repetition = diagnosis.repetition;
    const lines = [];

    const gapLabels = analysis.gaps.slice(0, 2).map((gap) => gap.label);
    let covered = false;

    if (repetition.repetitive && repetition.top) {
      const top = repetition.top;
      const span =
        top.streak >= 2 ? `连续 ${top.streak} 天` : `最近 ${top.dayCount} 天里`;
      const weak = gapLabels.length
        ? `${gapLabels.join("和")}跟不太上`
        : "蔬菜和维生素跟不太上";
      lines.push(
        `我看你${span}有 ${top.count} 顿都在吃「${top.dishName}」，` +
          `${top.calories >= 600 ? "油水偏重" : "口味有点单一"}，${weak}。`
      );
      covered = true;
    } else if (repetition.monotonous) {
      lines.push(
        `最近几天的菜色有点单调，来回都是那几样，` +
          `${gapLabels.length ? `${gapLabels.join("和")}也补得不够` : "营养容易不均衡"}。`
      );
      covered = true;
    } else {
      lines.push(
        `我看了你最近 ${analysis.days} 天的 ${analysis.count} 顿饭，菜色还挺有变化的。`
      );
    }

    if (!covered) {
      if (gapLabels.length) {
        lines.push(`不过${gapLabels.join("和")}补得明显不够。`);
      } else {
        lines.push("各项营养都还算均衡，这点保持得不错。");
      }
    }

    if (plan.picks.length) {
      const names = plan.picks
        .slice(0, 2)
        .map((item) => `「${item.dish.name}」`);
      lines.push(
        `今天不如换个口味，试试${names.join("和")}，` +
          (diagnosis.needsFresh
            ? "刚好补上你急需的营养，也能解解腻。"
            : "正好把今天缺的那部分补回来。")
      );
    } else {
      lines.push("食谱库里暂时没有特别对口的菜，去添几道再看看吧。");
    }

    return {
      intent: INTENTS.RECOMMEND,
      text: lines.join("\n"),
      render: renderDiagnosis(plan),
      context: nextContext(context, {
        lastIntent: INTENTS.RECOMMEND,
        lastDishes: plan.picks.map((item) => ({
          id: item.dish.id,
          name: item.dish.name,
        })),
      }),
    };
  }

  function moreReply(options) {
    const { context, dishes, meals, selected } = options;
    const lastIds = new Set((context.lastDishes || []).map((dish) => dish.id));
    const candidates = (dishes || []).filter((dish) => !lastIds.has(dish.id));

    if (!candidates.length) {
      return {
        intent: INTENTS.MORE,
        text: "食谱库里的菜基本都给你翻过一遍啦，要不要先去「管理食谱库」添几道新的？",
        render: null,
        context: nextContext(context, { lastIntent: INTENTS.MORE }),
      };
    }

    const tasteLabels = context.lastTaste || [];
    if (tasteLabels.length) {
      const taste = D.matchDishes(tasteLabels.join(" "), candidates);
      if (taste.recognized) {
        if (!taste.dishes.length) {
          return {
            intent: INTENTS.MORE,
            text: `「${tasteLabels.join("、")}」的菜基本都在上面啦，暂时没有更多了。要不要换个口味，或者让我按你最近缺的营养推荐？`,
            render: null,
            context: nextContext(context, { lastIntent: INTENTS.MORE }),
          };
        }
        return {
          intent: INTENTS.MORE,
          text: `换一批，这几样同样符合「${tasteLabels.join("、")}」的口味：`,
          render: {
            mode: "taste",
            dishes: taste.dishes,
            focusMap: null,
            badgeMap: null,
            sub: tasteSub(taste),
            query: tasteLabels.join(" "),
          },
          context: nextContext(context, {
            lastIntent: INTENTS.MORE,
            lastDishes: taste.dishes.map((dish) => ({
              id: dish.id,
              name: dish.name,
            })),
          }),
        };
      }
    }

    const keys = unique([...(selected || []), ...(context.lastSymptoms || [])]);
    const plan = planFor(meals, candidates, keys);

    if (plan.noData || !plan.picks.length) {
      return {
        intent: INTENTS.MORE,
        text: "暂时没有更多合适的了，可以先补几条饮食记录，我再帮你换一批。",
        render: null,
        context: nextContext(context, { lastIntent: INTENTS.MORE }),
      };
    }

    return {
      intent: INTENTS.MORE,
      text: "换一批，这几样也不错，看看有没有合胃口的：",
      render: renderDiagnosis(plan),
      context: nextContext(context, {
        lastIntent: INTENTS.MORE,
        lastDishes: plan.picks.map((item) => ({
          id: item.dish.id,
          name: item.dish.name,
        })),
      }),
    };
  }

  function confirmReply(context, dishes) {
    const last = (context.lastDishes || [])[0];
    if (!last) return clarifyReply(context);

    const dish = (dishes || []).find((item) => item.id === last.id);
    const hint = dish ? D.healthHintFor([dish]) : "";
    const place = dish ? `，在${dish.canteen}的${dish.windowName}` : "";

    return {
      intent: INTENTS.CONFIRM,
      text: `那就「${last.name}」啦${place}。${hint || "记得再配点蔬菜，吃得更均衡。"}`,
      render: dish
        ? {
            mode: "single",
            dishes: [dish],
            focusMap: null,
            badgeMap: null,
            sub: `「${dish.name}」的营养明细`,
            query: null,
          }
        : null,
      context: nextContext(context, {
        lastIntent: INTENTS.CONFIRM,
        lastDishes: dish ? [{ id: dish.id, name: dish.name }] : context.lastDishes,
      }),
    };
  }

  /* ---------- 事实查询 / 闲聊 / 医学咨询 ---------- */

  function resolveRecordRange(text, now) {
    const t = normalizeText(text);
    const base = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const day = (offset) => {
      const copy = new Date(base.getTime());
      copy.setDate(copy.getDate() + offset);
      return D.dateString(copy);
    };

    if (/今天|今日|刚才|刚刚/.test(t)) {
      return { key: "today", label: "今天", dates: [day(0)] };
    }
    if (/昨天|昨日/.test(t)) {
      return { key: "yesterday", label: "昨天", dates: [day(-1)] };
    }
    if (/前天/.test(t)) {
      return { key: "before", label: "前天", dates: [day(-2)] };
    }
    if (/上周/.test(t)) {
      const weekday = (base.getDay() + 6) % 7;
      const dates = [];
      for (let index = 0; index < 7; index += 1) {
        dates.push(day(-weekday - 7 + index));
      }
      return { key: "lastWeek", label: "上周", dates };
    }
    if (/这周|本周|这一周/.test(t)) {
      const weekday = (base.getDay() + 6) % 7;
      const dates = [];
      for (let index = -weekday; index <= 0; index += 1) {
        dates.push(day(index));
      }
      return { key: "week", label: "这周", dates };
    }
    if (/最近一周|近一周|最近七天|近七天/.test(t)) {
      return {
        key: "last7",
        label: "最近一周",
        dates: Array.from({ length: 7 }, (_, index) => day(-index)),
      };
    }
    if (/最近三天|近三天|这三天/.test(t)) {
      return {
        key: "last3",
        label: "最近三天",
        dates: [day(0), day(-1), day(-2)],
      };
    }
    if (/这几天|最近几天/.test(t)) {
      return {
        key: "recent",
        label: "最近几天",
        dates: [day(0), day(-1), day(-2)],
      };
    }
    return { key: "all", label: "最近", dates: null };
  }

  function recordDateLabel(dateStr, now) {
    const parts = dateStr.split("-").map(Number);
    const date = new Date(parts[0], parts[1] - 1, parts[2]);
    const weekday = "日一二三四五六"[date.getDay()];
    const label = `${parts[1]}月${parts[2]}日 周${weekday}`;
    if (dateStr === D.dateString(now)) {
      return `今天（${parts[1]}月${parts[2]}日）`;
    }
    const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
    if (dateStr === D.dateString(yesterday)) {
      return `昨天（${parts[1]}月${parts[2]}日）`;
    }
    return label;
  }

  function recordsReply(text, meals, context) {
    const now = new Date();
    const range = resolveRecordRange(text, now);
    const all = (Array.isArray(meals) ? meals : []).filter(
      (meal) => meal && meal.date && meal.dishName
    );
    const baseContext = nextContext(context, { lastIntent: INTENTS.RECORDS });

    if (!all.length) {
      return {
        intent: INTENTS.RECORDS,
        text: "你还没有任何饮食记录。可以在右上角「饮食记录」里补几顿，之后问我就方便了。",
        render: null,
        context: baseContext,
      };
    }

    const list = range.dates
      ? all.filter((meal) => range.dates.includes(meal.date))
      : all;

    if (!list.length) {
      return {
        intent: INTENTS.RECORDS,
        text: `${range.label}还没有饮食记录。要不要现在补一条？`,
        render: null,
        context: baseContext,
      };
    }

    const sorted = list.slice().sort((a, b) => {
      if (a.date !== b.date) return b.date.localeCompare(a.date);
      const order = { dinner: 0, lunch: 1, breakfast: 2 };
      return (order[a.meal] || 3) - (order[b.meal] || 3);
    });

    const groups = new Map();
    sorted.forEach((meal) => {
      if (!groups.has(meal.date)) groups.set(meal.date, []);
      groups.get(meal.date).push(meal);
    });

    const dates = Array.from(groups.keys());
    const shownDates = dates.slice(0, 3);
    const multiDay = shownDates.length > 1;

    const lines = [];
    if (range.key === "all") {
      const dayCount = new Set(all.map((meal) => meal.date)).size;
      lines.push(
        `你一共记录了 ${all.length} 条饮食记录，覆盖 ${dayCount} 天：`
      );
    } else {
      lines.push(`${range.label}你记录了 ${list.length} 顿：`);
    }

    shownDates.forEach((date) => {
      if (multiDay) lines.push(`${recordDateLabel(date, now)}：`);
      groups.get(date).slice(0, 4).forEach((meal) => {
        const slot = D.MEAL_LABELS[meal.meal] || "用餐";
        const place = meal.canteen ? ` · ${meal.canteen}` : "";
        lines.push(
          `· ${slot}：${meal.dishName}${place}，约 ${meal.calories} 大卡`
        );
      });
    });

    if (dates.length > shownDates.length) {
      lines.push(
        `（还有 ${dates.length - shownDates.length} 天的记录没展开，可以在「饮食记录」里看全部。）`
      );
    }

    if (range.key === "today" || range.key === "yesterday") {
      const total = list.reduce(
        (sum, meal) => sum + (Number(meal.calories) || 0),
        0
      );
      lines.push(`${range.label}合计约 ${total} 大卡。`);
    }

    return {
      intent: INTENTS.RECORDS,
      text: lines.join("\n"),
      render: null,
      context: baseContext,
    };
  }

  function spendingScope(text) {
    const t = normalizeText(text);
    if (/昨天|昨日/.test(t)) return { key: "yesterday", label: "昨天" };
    if (/今天|今日/.test(t)) return { key: "today", label: "今天" };
    if (/上月|上个月/.test(t)) return { key: "lastMonth", label: "上个月" };
    if (/这周|本周/.test(t)) return { key: "week", label: "本周" };
    if (/本月|这个月|这月/.test(t)) return { key: "month", label: "本月" };
    if (/最近|这几天/.test(t)) return { key: "week", label: "最近几天" };
    return { key: "month", label: "本月" };
  }

  function spendingReply(text, meals, context) {
    const summary = D.summarizeSpending(meals);
    const scope = spendingScope(text);
    const data = summary[scope.key] || summary.month;
    const baseContext = nextContext(context, { lastIntent: INTENTS.SPENDING });

    if (!data.count) {
      const missing =
        summary.missingPriceCount > 0
          ? `有 ${summary.missingPriceCount} 条记录还没填价格。`
          : "";
      return {
        intent: INTENTS.SPENDING,
        text: `${scope.label}还没有可以统计的饮食花费。${missing}可以在「饮食记录」里补一条，或给菜品补上价格。`,
        render: null,
        context: baseContext,
      };
    }

    const lines = [];
    lines.push(
      `${scope.label}你记了 ${data.count} 顿，一共花了 ￥${data.total.toFixed(1)}` +
        (data.days > 1 ? `，日均 ￥${data.average.toFixed(1)}。` : "。")
    );

    data.items.slice(0, 3).forEach((meal) => {
      const slot = D.MEAL_LABELS[meal.meal] || "用餐";
      lines.push(
        `· ${slot}：${meal.dishName} ￥${Number(meal.price).toFixed(1)}`
      );
    });

    const most = data.items
      .slice()
      .sort((a, b) => Number(b.price) - Number(a.price))[0];
    if (most && data.count > 1) {
      lines.push(
        `最贵的一顿是「${most.dishName}」（￥${Number(most.price).toFixed(1)}）。`
      );
    }

    if (summary.missingPriceCount > 0) {
      lines.push(`另有 ${summary.missingPriceCount} 条旧记录没填价格，没有算进来。`);
    }

    return {
      intent: INTENTS.SPENDING,
      text: lines.join("\n"),
      render: null,
      context: baseContext,
    };
  }

  function medicalReply(text, context) {
    const symptoms = extractSymptoms(text);
    const lines = [
      "涉及用药或治疗的问题，我不能给你具体建议，最好问一下医生或校医院。",
    ];
    const primary = symptoms[0];
    if (primary && primary.explain) lines.push(primary.explain);
    lines.push("这几天饮食上先清淡一点、多喝水；如果症状持续或加重，别硬扛。");
    lines.push("（这只是日常饮食建议，不能替代医生诊断。）");

    return {
      intent: INTENTS.MEDICAL,
      text: lines.join("\n"),
      render: null,
      context: nextContext(context, { lastIntent: INTENTS.MEDICAL }),
    };
  }

  function introReply(context) {
    return {
      intent: INTENTS.CHAT,
      text: "我是「福大智能干饭管家」里的营养师助手，会看你最近的饮食记录，帮你分析缺什么、该吃什么。你可以问我「我昨天吃了什么」，也可以直接说「不知道吃啥」。",
      render: null,
      context: nextContext(context, { lastIntent: INTENTS.CHAT }),
    };
  }

  function metaReply(context) {
    return {
      intent: INTENTS.CHAT,
      text:
        "我的推荐流程大致是：先读你最近几天的饮食记录，算出铁、锌、维生素A/C 和蛋白质的缺口；再结合你勾选的症状、口味和预算，从食谱库里按营养、价格、热量给菜品打分排序；最后用云端模型把这些数据组织成自然语言。" +
        "\nAPI Key 和完整提示词都只保存在后端，不会下发到页面。你可以继续问我「我昨天吃了什么」「本月花销」，或者「15 块能吃什么」。",
      render: null,
      context: nextContext(context, { lastIntent: INTENTS.CHAT }),
    };
  }

  /* ---------- 入口 ---------- */

  function respond(input) {
    const payload = input || {};
    const text = String(payload.text == null ? "" : payload.text).trim();
    const dishes = payload.dishes || [];
    const meals = payload.meals || [];
    const selected = payload.selectedSymptoms || [];
    const context = Object.assign(createContext(), payload.context || {});
    const understood = parse(text, dishes);
    const normalized = understood.normalized;

    if (!normalized) {
      return clarifyReply(context);
    }

    if (understood.wantsInfo && understood.dish) {
      return infoReply(understood.dish, context);
    }

    // 用药/就医类问题优先走常识与免责，不做菜品推荐
    if (MEDICAL_RE.test(normalized)) {
      return medicalReply(text, context);
    }

    // 事实查询：只读饮食记录，不推荐、不更新卡片
    if (RECORDS_RE.test(normalized)) {
      return recordsReply(text, meals, context);
    }

    // 花销查询：只统计金额，不推荐、不更新卡片
    if (SPENDING_RE.test(normalized)) {
      return spendingReply(text, meals, context);
    }

    if (understood.symptoms.length) {
      return consultationReply({
        symptoms: understood.symptoms,
        context,
        dishes,
        meals,
        selected,
        mode: "chat",
      });
    }

    // 本地工具调用：记录饮食 / 新增菜品（AI 不可用时的兜底）
    const localTool = detectAction(text, dishes, new Date());
    if (localTool) {
      return {
        intent: INTENTS.ACTION,
        text: "",
        action: localTool.action,
        params: localTool.params,
        render: null,
        context: nextContext(context, { lastIntent: INTENTS.ACTION }),
      };
    }

    // 预算 / 想吃好一点：按价格筛选，仍可与口味、营养叠加
    let budget = parseBudget(normalized);
    if (budget == null && CHEAP_RE.test(normalized)) budget = 12;
    const premium = PREMIUM_RE.test(normalized);
    if (budget != null || premium) {
      if (understood.taste.recognized) {
        return tasteReply(understood.taste, text, context, { budget });
      }
      return budgetReply(text, budget, premium, dishes, meals, selected, context);
    }

    if (META_RE.test(normalized)) {
      return metaReply(context);
    }

    if (SELF_RE.test(normalized)) {
      return introReply(context);
    }

    if (GREETING_RE.test(normalized) && normalized.length <= 10) {
      return greetingReply(context);
    }

    if (THANKS_RE.test(normalized) && normalized.length <= 12) {
      return thanksReply(context);
    }

    if (BYE_RE.test(normalized) && normalized.length <= 10) {
      return byeReply(context);
    }

    if (understood.taste.recognized) {
      return tasteReply(understood.taste, text, context);
    }

    if (understood.wantsRecommend) {
      return recommendReply({ context, dishes, meals, selected });
    }

    if (MORE_RE.test(normalized)) {
      return moreReply({ context, dishes, meals, selected });
    }

    if (CONFIRM_RE.test(normalized)) {
      return confirmReply(context, dishes);
    }

    return clarifyReply(context);
  }

  return {
    INTENTS,
    respond,
    parse,
    extractSymptoms,
    findDish,
    parseBudget,
    spendingReply,
    planFor,
    createContext,
    subForDiagnosis,
  };
});