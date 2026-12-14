const D = window.DishData;

const CHATS_KEY = "fzu-dining-chats-v1";
const SIDEBAR_KEY = "fzu-sidebar-collapsed-v1";

const el = {
  messages: document.getElementById("messages"),
  chatScroll: document.getElementById("chatScroll"),
  composer: document.getElementById("composer"),
  input: document.getElementById("input"),
  cards: document.getElementById("cards"),
  count: document.getElementById("count"),
  resultsSub: document.getElementById("resultsSub"),
  suggests: document.getElementById("suggests"),
  recommendBtn: document.getElementById("recommendBtn"),
  resetBtn: document.getElementById("resetBtn"),

  historySidebar: document.getElementById("historySidebar"),
  historyBackdrop: document.getElementById("historyBackdrop"),
  historyList: document.getElementById("historyList"),
  toggleHistoryBtn: document.getElementById("toggleHistoryBtn"),
  collapseHistoryBtn: document.getElementById("collapseHistoryBtn"),
  newChatBtn: document.getElementById("newChatBtn"),

  openMealsBtn: document.getElementById("openMealsBtn"),
  mealsModal: document.getElementById("mealsModal"),
  mealsMeta: document.getElementById("mealsMeta"),
  mealsHint: document.getElementById("mealsHint"),
  mealForm: document.getElementById("mealForm"),
  mealDate: document.getElementById("mealDate"),
  mealSeg: document.getElementById("mealSeg"),
  mealDish: document.getElementById("mealDish"),
  mealError: document.getElementById("mealError"),
  mealsList: document.getElementById("mealsList"),
  todaySpend: document.getElementById("todaySpend"),
  todaySpendMeta: document.getElementById("todaySpendMeta"),
  weekSpend: document.getElementById("weekSpend"),
  weekSpendMeta: document.getElementById("weekSpendMeta"),
  monthSpend: document.getElementById("monthSpend"),
  monthSpendMeta: document.getElementById("monthSpendMeta"),
  clearMealsBtn: document.getElementById("clearMealsBtn"),
  symptomList: document.getElementById("symptomList"),
  mealsViewSwitch: document.getElementById("mealsViewSwitch"),
  chartsView: document.getElementById("chartsView"),
  spendingChart: document.getElementById("spendingChart"),
  spendingEmpty: document.getElementById("spendingEmpty"),
  nutritionChart: document.getElementById("nutritionChart"),
  nutritionEmpty: document.getElementById("nutritionEmpty"),

  openLibraryBtn: document.getElementById("openLibraryBtn"),
  libraryModal: document.getElementById("libraryModal"),
  libraryMeta: document.getElementById("libraryMeta"),
  librarySearch: document.getElementById("librarySearch"),
  addDishBtn: document.getElementById("addDishBtn"),
  dishTbody: document.getElementById("dishTbody"),
  tableEmpty: document.getElementById("tableEmpty"),
  storageHint: document.getElementById("storageHint"),
  restoreBtn: document.getElementById("restoreBtn"),

  formModal: document.getElementById("formModal"),
  dishForm: document.getElementById("dishForm"),
  formTitle: document.getElementById("formTitle"),
  formSub: document.getElementById("formSub"),
  fName: document.getElementById("fName"),
  fCanteen: document.getElementById("fCanteen"),
  fWindow: document.getElementById("fWindow"),
  fTags: document.getElementById("fTags"),
  fCalories: document.getElementById("fCalories"),
  fPrice: document.getElementById("fPrice"),
  tagPicks: document.getElementById("tagPicks"),

  mobileTabbar: document.getElementById("mobileTabbar"),
  mobileResultsBadge: document.getElementById("mobileResultsBadge"),

  toast: document.getElementById("toast"),
};

const NUTRIENT_INPUTS = Array.from(document.querySelectorAll("[data-nutrient]"));

const state = {
  dishes: [],
  meals: [],
  symptoms: [],
  conversationSymptoms: [],
  lastQuery: null,
  lastMode: null,
  chatHistory: [],
  lastRecommendation: null,
  aiState: "checking",
  aiLastError: null,
  filter: "",
  editingId: null,
  storageOk: false,
  mealSlot: "lunch",
  mealsView: "list",
  armedDeleteId: null,
  armedDeleteTimer: null,
  armedRestore: false,
  armedRestoreTimer: null,
  armedClearMeals: false,
  armedClearTimer: null,
  toastTimer: null,
  focusReturn: null,
  seededMeals: false,
  chats: [],
  currentChatId: null,
  chatMessages: [],
  sidebarOpen: true,
  echartsRetries: 0,
  echartsRetryTimer: null,
};

const FIELD_MAP = {
  fName: "name",
  fCanteen: "canteen",
  fWindow: "window",
  fTags: "tags",
  fCalories: "calories",
  fPrice: "price",
};


const PIN_ICON =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
  'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<path d="M12 21s7-5.7 7-11a7 7 0 1 0-14 0c0 5.3 7 11 7 11z"/>' +
  '<circle cx="12" cy="10" r="2.4"/></svg>';

const BOWL_ICON =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" ' +
  'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<path d="M3 11h18a9 9 0 0 1-9 9 9 9 0 0 1-9-9z"/>' +
  '<path d="M8.5 7.5c0-1.4 1.2-2 1.2-3.5"/>' +
  '<path d="M13 7.5c0-1.4 1.2-2 1.2-3.5"/></svg>';

const SPARK_ICON =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
  'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<path d="M12 3.4l1.8 4.4 4.7.4-3.6 3 1.1 4.6L12 13.4l-4 2.4 1.1-4.6-3.6-3 4.7-.4z"/></svg>';

/* ---------- 本地存储 ---------- */

function detectStorage() {
  try {
    const probe = "__fzu_probe__";
    window.localStorage.setItem(probe, "1");
    window.localStorage.removeItem(probe);
    return window.localStorage;
  } catch (error) {
    return null;
  }
}

const storage = detectStorage();
const loaded = D.loadDishes(storage);
const loadedMeals = D.loadMeals(storage);
const loadedSymptoms = D.loadSymptoms(storage);

state.dishes = loaded.dishes;
state.meals = loadedMeals.meals;
state.symptoms = loadedSymptoms.symptoms;
state.storageOk = Boolean(storage) && loaded.error !== "read";
state.seededMeals = Boolean(loadedMeals.seeded);


/* ---------- 通用工具 ---------- */

const pick = (list) => list[Math.floor(Math.random() * list.length)];

function toast(message) {
  el.toast.textContent = message;
  el.toast.classList.add("show");
  window.clearTimeout(state.toastTimer);
  state.toastTimer = window.setTimeout(() => {
    el.toast.classList.remove("show");
  }, 2500);
}

function scrollChatToEnd() {
  el.chatScroll.scrollTop = el.chatScroll.scrollHeight;
}

/* ---------- 右侧推荐 ---------- */

function createTag(tag, extraClass) {
  const span = document.createElement("span");
  span.className = `tag tag-${D.TAG_TONE[tag] || "neutral"}${extraClass ? " " + extraClass : ""}`;
  span.textContent = tag;
  return span;
}

function createBadge(badge) {
  const chip = document.createElement("span");
  chip.className = `dish-badge tone-${badge.tone || "fresh"}`;
  chip.innerHTML = SPARK_ICON;
  const label = document.createElement("span");
  label.textContent = badge.text;
  chip.append(label);
  return chip;
}

function createNutrientGrid(dish, focusKeys) {
  const grid = document.createElement("div");
  grid.className = "nutrient-grid";
  const focuses = Array.isArray(focusKeys) ? focusKeys : [];

  D.NUTRIENTS.forEach((nutrient) => {
    const value = Number(dish.nutrition && dish.nutrition[nutrient.key]) || 0;
    const cell = document.createElement("div");
    cell.className = `nutrient-cell${focuses.includes(nutrient.key) ? " is-focus" : ""}`;
    cell.title = `${nutrient.label} ${value}${nutrient.unit}`;

    const label = document.createElement("span");
    label.className = "nutrient-label";
    label.textContent = nutrient.short;

    const amount = document.createElement("span");
    amount.className = "nutrient-value";
    amount.textContent = value;

    cell.append(label, amount);
    grid.append(cell);
  });

  return grid;
}

function createDishCard(dish, index, focusMap, badgeMap, reasonMap) {
  const card = document.createElement("article");
  card.className = "dish-card";
  card.style.animationDelay = `${index * 55}ms`;
  const focusKeys = (focusMap && focusMap[dish.id]) || [];
  const badges = (badgeMap && badgeMap[dish.id]) || [];
  const reason = reasonMap && reasonMap[dish.id];

  if (badges.length) {
    const badgeRow = document.createElement("div");
    badgeRow.className = "dish-badges";
    badges.forEach((badge) => badgeRow.append(createBadge(badge)));
    card.append(badgeRow);
  }

  const top = document.createElement("div");
  top.className = "dish-top";

  const name = document.createElement("div");
  name.className = "dish-name";
  name.textContent = dish.name;

  const cal = document.createElement("div");
  cal.className = "cal";
  const ratio = Math.min(dish.calories / 800, 1);
  cal.style.setProperty("--p", ratio.toFixed(3));
  cal.style.setProperty("--ring", D.heatColor(dish.calories));
  cal.innerHTML =
    `<span class="cal-inner"><span class="cal-num">${dish.calories}</span>` +
    `<span class="cal-unit">大卡</span></span>`;

  top.append(name, cal);

  const meta = document.createElement("div");
  meta.className = "dish-meta";

  if (Number(dish.price) > 0) {
    const price = document.createElement("span");
    price.className = "dish-price";
    price.textContent = `￥${dish.price.toFixed(1)}`;
    meta.append(price);
  }

  const pin = document.createElement("span");
  pin.className = "dish-pin";
  pin.innerHTML = PIN_ICON;
  meta.append(pin);

  const metaText = document.createElement("span");
  metaText.textContent = `${dish.canteen} · ${dish.windowName}`;
  meta.append(metaText);

  const tags = document.createElement("div");
  tags.className = "dish-tags";
  dish.tags.forEach((tag) => tags.append(createTag(tag)));

  const nutrients = createNutrientGrid(dish, focusKeys);

  card.append(top, meta, tags, nutrients);

  if (focusKeys.length) {
    const focus = document.createElement("div");
    focus.className = "dish-focus";
    focus.innerHTML = SPARK_ICON;
    const focusText = document.createElement("span");
    focusText.textContent = `重点补 ${focusKeys
      .map((key) => D.NUTRIENT_MAP[key].label)
      .join("、")}`;
    focus.append(focusText);
    card.append(focus);
  }

  return card;
}

function createState(mode, onAction) {
  const box = document.createElement("div");
  box.className = "state";

  const icon = document.createElement("div");
  icon.className = "state-icon";
  icon.innerHTML = BOWL_ICON;

  const title = document.createElement("h3");
  const desc = document.createElement("p");
  const action = document.createElement("button");
  action.type = "button";
  action.className = "chip";

  if (mode === "blank") {
    title.textContent = "食谱库还是空的";
    desc.textContent = "打开食谱库添加第一道菜，推荐就会从这里长出来。";
    action.textContent = "去添加菜品";
  } else if (mode === "gap") {
    title.textContent = "暂时没有对口的菜";
    desc.textContent = "现有食谱库里没有能明显补上这些营养的菜，不妨去添加几道。";
    action.textContent = "去管理食谱库";
  } else if (mode === "empty") {
    title.textContent = "没找到合适的菜";
    desc.textContent = "换个说法再试试，或者点「帮我推荐」看看营养缺口。";
    action.textContent = "看看全部菜品";
  } else {
    title.textContent = "还没有推荐";
    desc.textContent = "在左边告诉我你的口味，推荐的菜品就会出现在这里。";
    action.textContent = "看看全部菜品";
  }

  action.addEventListener("click", onAction);
  box.append(icon, title, desc, action);
  return box;
}

function renderCards(list, options = {}) {
  const {
    sub,
    mode = "result",
    focusMap = null,
    badgeMap = null,
  } = options;
  el.cards.replaceChildren();

  if (!list.length) {
    el.count.textContent = "0 道";
    el.cards.append(
      createState(
        mode === "blank" || mode === "gap" ? mode : "empty",
        () => {
          if (mode === "blank") openLibrary({ withForm: true });
          else if (mode === "gap") openLibrary();
          else showAll();
        }
      )
    );
  } else {
    el.count.textContent = `${list.length} 道`;
    list.forEach((dish, index) => {
      el.cards.append(createDishCard(dish, index, focusMap, badgeMap));
    });
  }

  if (sub) el.resultsSub.textContent = sub;
  el.cards.scrollTop = 0;

  // 页面下半部分已经收起，把推荐卡片同时镜像到对话流里
  paintInlineCards(list, { sub, focusMap, badgeMap });
}

const REC_MAX_CARDS = 12;

function paintInlineCards(list, options = {}) {
  if (!Array.isArray(list) || !list.length) return;

  const shown = list.slice(0, REC_MAX_CARDS);
  const block = document.createElement("div");
  block.className = "rec-block";

  if (options.sub) {
    const sub = document.createElement("p");
    sub.className = "rec-sub";
    sub.textContent = options.sub;
    block.append(sub);
  }

  const rail = document.createElement("div");
  rail.className = "rec-rail";
  shown.forEach((dish, index) => {
    rail.append(createDishCard(dish, index, options.focusMap, options.badgeMap));
  });

  if (list.length > shown.length) {
    const more = document.createElement("button");
    more.type = "button";
    more.className = "rec-more";
    more.textContent = `还有 ${list.length - shown.length} 道\n去食谱库看全部`;
    more.addEventListener("click", () => openLibrary());
    rail.append(more);
  }

  block.append(rail);

  // 连续刷新时只保留最新一块，避免对话被重复推荐撑长
  const last = el.messages.lastElementChild;
  if (last && last.classList && last.classList.contains("rec-block")) {
    last.remove();
  }

  el.messages.append(block);
  scrollChatToEnd();
}

function showAll() {
  renderCards(state.dishes, {
    sub: state.dishes.length
      ? `食谱库共 ${state.dishes.length} 道菜品，先随便看看`
      : "食谱库还是空的，先添加几道菜吧",
    mode: state.dishes.length ? "all" : "blank",
  });
}

function subTextFor(result) {
  const labelText = result.labels.join("、");
  if (!result.dishes.length) return "暂时没有匹配的菜品";
  if (result.relaxed) return `按「${labelText}」宽松匹配`;
  return `按「${labelText}」为你筛选`;
}

function renderDiagnosisPlan(plan) {
  if (!state.dishes.length) {
    renderCards([], { sub: "食谱库还是空的，先添加几道菜吧", mode: "blank" });
    return;
  }
  if (plan.noData || !plan.diagnosis.hasData) {
    renderCards([], { sub: "先记录几顿饭吧", mode: "empty" });
    return;
  }
  if (!plan.picks.length) {
    renderCards([], {
      sub: "食谱库里暂时没有能补这些营养的菜",
      mode: "gap",
    });
    return;
  }

  renderCards(
    plan.picks.map((item) => item.dish),
    {
      sub: plan.sub || FzuBrain.subForDiagnosis(plan.diagnosis),
      mode: "diagnosis",
      focusMap: plan.focusMap,
      badgeMap: plan.badgeMap,
    }
  );
}

function refreshResults() {
  if (!state.dishes.length) {
    renderCards([], { sub: "食谱库还是空的，先添加几道菜吧", mode: "blank" });
    return;
  }

  if (state.lastMode === "diagnosis") {
    const keys = Array.from(
      new Set([
        ...(Array.isArray(state.symptoms) ? state.symptoms : []),
        ...(Array.isArray(state.conversationSymptoms)
          ? state.conversationSymptoms
          : []),
      ])
    );
    renderDiagnosisPlan(FzuBrain.planFor(state.meals, state.dishes, keys));
    return;
  }

  if (state.lastMode === "taste" && state.lastQuery) {
    const result = D.matchDishes(state.lastQuery, state.dishes);
    if (result.recognized) {
      const visible = result.dishes.slice(0, 30);
      const visibleSub =
        result.dishes.length > 30
          ? `${subTextFor(result)} · 共 ${result.dishes.length} 道，展示前 30 道`
          : subTextFor(result);
      renderCards(visible, { sub: visibleSub, mode: "result" });
      return;
    }
  }

  showAll();
}

/* ---------- 左侧对话 ---------- */

/* ---------- 历史对话 ---------- */

function readChats() {
  if (!storage) return [];
  try {
    const raw = storage.getItem(CHATS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];

    return parsed
      .filter((chat) => chat && chat.id && Array.isArray(chat.messages))
      .map((chat) => ({
        id: String(chat.id),
        title: String(chat.title || "新对话").slice(0, 30),
        createdAt: Number(chat.createdAt) || Date.now(),
        updatedAt:
          Number(chat.updatedAt) || Number(chat.createdAt) || Date.now(),
        messages: chat.messages
          .filter(
            (message) =>
              message &&
              (message.role === "user" || message.role === "bot") &&
              message.text
          )
          .map((message) => ({
            role: message.role,
            text: String(message.text).slice(0, 4000),
            at: Number(message.at) || Date.now(),
          })),
      }))
      .filter((chat) => chat.messages.length > 0);
  } catch (error) {
    return [];
  }
}

function saveChats(list) {
  if (!storage) return;
  try {
    storage.setItem(CHATS_KEY, JSON.stringify(list.slice(0, 30)));
  } catch (error) {
    // 存储已满或被禁用时静默失败，不影响当前对话
  }
}

function persistCurrentChat() {
  if (!state.chatMessages.length) return;
  if (!state.chatMessages.some((message) => message.role === "user")) return;

  const now = Date.now();
  let chat = state.chats.find((item) => item.id === state.currentChatId);

  if (!chat) {
    chat = {
      id: D.createId("c"),
      title: "",
      createdAt: now,
      updatedAt: now,
      messages: [],
    };
    state.currentChatId = chat.id;
  }

  chat.messages = state.chatMessages
    .slice(-200)
    .map((message) => ({ ...message }));
  chat.updatedAt = now;

  const firstUser = chat.messages.find((message) => message.role === "user");
  chat.title = (firstUser ? firstUser.text : "新对话").trim().slice(0, 24);

  state.chats = [chat, ...state.chats.filter((item) => item.id !== chat.id)]
    .slice(0, 30);

  saveChats(state.chats);
  renderChatHistory();
}

function chatGroupOf(ts) {
  const today = D.dateString(new Date());
  const yesterday = D.dateString(new Date(Date.now() - 86400000));
  const key = D.dateString(new Date(ts));

  if (key === today) return { order: 0, label: "今天" };
  if (key === yesterday) return { order: 1, label: "昨天" };
  if (Date.now() - ts < 7 * 86400000) return { order: 2, label: "近 7 天" };
  return { order: 3, label: "更早" };
}

function chatTimeLabel(ts) {
  const date = new Date(ts);
  const now = new Date();

  if (D.dateString(date) === D.dateString(now)) {
    return `${String(date.getHours()).padStart(2, "0")}:${String(
      date.getMinutes()
    ).padStart(2, "0")}`;
  }
  return `${date.getMonth() + 1}/${date.getDate()}`;
}

function renderChatHistory() {
  const list = state.chats
    .slice()
    .sort((a, b) => b.updatedAt - a.updatedAt);

  el.historyList.replaceChildren();

  if (!list.length) {
    const empty = document.createElement("div");
    empty.className = "history-empty";
    empty.textContent = "还没有历史对话。发一句消息，就会自动保存在这里。";
    el.historyList.append(empty);
    return;
  }

  const groups = new Map();
  list.forEach((chat) => {
    const group = chatGroupOf(chat.updatedAt);
    if (!groups.has(group.order)) {
      groups.set(group.order, { label: group.label, items: [] });
    }
    groups.get(group.order).items.push(chat);
  });

  Array.from(groups.keys())
    .sort((a, b) => a - b)
    .forEach((order) => {
      const group = groups.get(order);
      const section = document.createElement("div");
      section.className = "history-group";

      const title = document.createElement("div");
      title.className = "history-group-title";
      title.textContent = group.label;
      section.append(title);

      group.items.forEach((chat) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "history-item";
        btn.classList.toggle("is-active", chat.id === state.currentChatId);
        btn.title = `${chatTimeLabel(chat.updatedAt)} · ${
          chat.messages.length
        } 条消息`;

        const label = document.createElement("span");
        label.className = "history-item-title";
        label.textContent = chat.title || "新对话";

        const time = document.createElement("span");
        time.className = "history-item-time";
        time.textContent = chatTimeLabel(chat.updatedAt);

        btn.append(label, time);
        btn.addEventListener("click", () => loadChat(chat.id));
        section.append(btn);
      });

      el.historyList.append(section);
    });
}

function isMobileLayout() {
  if (typeof window.matchMedia !== "function") return false;
  return window.matchMedia("(max-width: 940px)").matches;
}

function applySidebar(open) {
  state.sidebarOpen = Boolean(open);
  document.body.classList.toggle("sidebar-collapsed", !state.sidebarOpen);

  if (el.historyBackdrop) {
    el.historyBackdrop.hidden = !(state.sidebarOpen && isMobileLayout());
  }
  if (el.toggleHistoryBtn) {
    el.toggleHistoryBtn.setAttribute(
      "aria-expanded",
      String(state.sidebarOpen)
    );
  }

  if (!isMobileLayout() && storage) {
    try {
      storage.setItem(SIDEBAR_KEY, state.sidebarOpen ? "0" : "1");
    } catch (error) {
      // 忽略存储异常
    }
  }
}

function startNewChat(options = {}) {
  persistCurrentChat();

  state.currentChatId = null;
  state.chatMessages = [];
  state.chatHistory = [];
  state.chatContext = FzuBrain.createContext();
  state.conversationSymptoms = [];
  state.lastQuery = null;
  state.lastMode = null;

  el.messages.replaceChildren();
  el.input.value = "";
  el.composer.classList.add("is-empty");
  greet();

  renderChatHistory();

  if (isMobileLayout()) applySidebar(false);
  if (options.refreshCards) showAll();
  el.input.focus();
}

function loadChat(id) {
  if (!id) return;
  if (id === state.currentChatId) {
    if (isMobileLayout()) applySidebar(false);
    return;
  }

  persistCurrentChat();

  const chat = state.chats.find((item) => item.id === id);
  if (!chat) return;

  state.currentChatId = chat.id;
  state.chatMessages = chat.messages.map((message) => ({ ...message }));
  state.chatContext = FzuBrain.createContext();
  state.conversationSymptoms = [];
  state.lastQuery = null;
  state.lastMode = null;
  state.chatHistory = chat.messages
    .slice(-10)
    .map((message) => ({
      role: message.role === "user" ? "user" : "assistant",
      content: message.text,
    }));

  el.messages.replaceChildren();
  chat.messages.forEach((message) =>
    addMessage(message.role, message.text, { persist: false })
  );

  el.input.value = "";
  el.composer.classList.add("is-empty");
  el.chatScroll.scrollTop = el.chatScroll.scrollHeight;

  renderChatHistory();
  if (isMobileLayout()) applySidebar(false);
}

function addMessage(role, text, options = {}) {
  const message = document.createElement("div");
  message.className = `msg msg-${role}`;

  const avatar = document.createElement("div");
  avatar.className = "avatar";
  avatar.textContent = role === "bot" ? "AI" : "你";

  const bubble = document.createElement("div");
  bubble.className = "bubble";
  bubble.textContent = text;

  message.append(avatar, bubble);
  el.messages.append(message);
  scrollChatToEnd();

  if (options.persist !== false) {
    state.chatMessages.push({ role, text: String(text), at: Date.now() });
    persistCurrentChat();
  }

  return message;
}

function addTyping() {
  const message = document.createElement("div");
  message.className = "msg msg-bot";

  const avatar = document.createElement("div");
  avatar.className = "avatar";
  avatar.textContent = "AI";

  const bubble = document.createElement("div");
  bubble.className = "bubble typing";
  bubble.innerHTML = "<i></i><i></i><i></i>";

  message.append(avatar, bubble);
  el.messages.append(message);
  scrollChatToEnd();
  return message;
}

/* ---------- AI 接入 ---------- */

function aiStatus() {
  if (typeof FzuAI === "undefined") {
    return { mode: "local", enabled: false, model: "", reason: "missing_client" };
  }
  return FzuAI.status();
}

function aiErrorMessage(error) {
  if (!error) return "未知错误";

  const codeMap = {
    ai_not_configured: "后端未启用模型，请检查 .env 并重启服务",
    ai_auth_failed: "认证失败：API Key 无效、过期或没有权限",
    ai_model_forbidden: "模型未开通或当前 Key 无访问权限",
    ai_model_not_found: "模型或接口地址不存在",
    ai_rate_limited: "调用额度不足或被限流",
    ai_bad_request: "请求被模型拒绝",
    ai_timeout: "请求超时，模型响应过慢或网络不通",
    ai_network_error: "无法连接模型服务，请检查网络、代理与接口地址",
    ai_upstream_5xx: "模型服务端错误",
    ai_upstream_invalid_json: "模型服务返回的不是 JSON",
    ai_empty_content: "模型返回内容为空",
    model_output_unparsable: "模型回复格式无法解析",
    ai_disabled: "后端 AI 未启用",
  };

  const message =
    error.message || codeMap[error.code] || "AI 调用失败";
  const meta = [];
  if (error.code) meta.push(error.code);
  if (error.upstreamStatus) meta.push(`HTTP ${error.upstreamStatus}`);
  if (error.requestId) meta.push(`请求号 ${error.requestId}`);
  return meta.length ? `${message}（${meta.join(" · ")}）` : message;
}

function updateAIStatus() {
  const wrap = document.getElementById("aiStatus");
  const label = document.getElementById("aiStatusText");
  if (!wrap || !label) return;

  const status = aiStatus();
  const failed = Boolean(state.aiLastError);
  const online = status.mode === "ai" && !failed;

  wrap.classList.toggle("failed", failed);
  wrap.classList.toggle("local", !online && !failed);

  if (failed) {
    label.textContent = "AI 连接失败";
    wrap.title = aiErrorMessage(state.aiLastError);
  } else if (online) {
    label.textContent = "AI 营养师在线";
    wrap.title = `已连接大模型${status.model ? `：${status.model}` : ""}`;
  } else {
    label.textContent = "本地智能模式";
    wrap.title = "未配置模型或服务不可达，当前使用本地语义引擎";
  }
}

function addAISystemNotice(error) {
  const row = document.createElement("div");
  row.className = "msg msg-system";

  const bubble = document.createElement("div");
  bubble.className = "bubble system-bubble";

  const title = document.createElement("strong");
  title.textContent = "AI 调用失败，本次已使用本地模式";

  const reason = document.createElement("span");
  reason.textContent = aiErrorMessage(error);

  const hint = document.createElement("span");
  hint.textContent =
    "详细原因已打印在后端终端，请对照 npm start 中的 [AI][请求号] 日志排查。";

  bubble.append(title, reason, hint);
  row.append(bubble);
  el.messages.append(row);
  scrollChatToEnd();
}

function noteLocalFallback(error) {
  state.aiLastError = error || null;
  updateAIStatus();
  toast("AI 调用失败，详情见聊天记录与终端日志");
}

function buildAnalysisPayload() {
  const selected = Array.isArray(state.symptoms) ? state.symptoms : [];
  const carried = Array.isArray(state.conversationSymptoms)
    ? state.conversationSymptoms
    : [];
  const keys = Array.from(new Set([...selected, ...carried]));
  const diagnosis = D.diagnose(state.meals, keys);
  if (!diagnosis.hasData) return null;

  const top = diagnosis.repetition.top;
  return {
    days: diagnosis.analysis.days,
    mealCount: diagnosis.analysis.count,
    gaps: diagnosis.analysis.gaps.map((gap) => ({
      key: gap.key,
      nutrient: gap.label,
      percentOfTarget: Math.round(gap.ratio * 100),
    })),
    repetition: top
      ? {
          dish: top.dishName,
          days: top.dayCount,
          meals: top.count,
          streak: top.streak,
        }
      : null,
    symptoms: diagnosis.symptoms.map((symptom) => symptom.label),
  };
}

function buildSpendingPayload() {
  const summary = D.summarizeSpending(state.meals);
  const slim = (data) => ({
    total: data.total,
    count: data.count,
    days: data.days,
    average: data.average,
  });

  return {
    today: slim(summary.today),
    yesterday: slim(summary.yesterday),
    week: slim(summary.week),
    month: slim(summary.month),
    missingPriceCount: summary.missingPriceCount,
  };
}

function badgeTone(text) {
  return /解腻|清爽|补水|润喉/.test(text) ? "fresh" : "warm";
}

function applyBudgetFilter(render, budget) {
  if (!render || typeof budget !== "number") return render;
  const list = render.dishes.filter(
    (dish) => Number(dish.price) > 0 && dish.price <= budget + 0.001
  );
  if (!list.length) return null;
  return { ...render, dishes: list };
}

function readActionType(action) {
  return typeof action === "string" ? action : action && action.type;
}

function readActionParams(action) {
  if (!action || typeof action !== "object") return {};
  return action.params && typeof action.params === "object"
    ? action.params
    : {};
}

function mealLabelToSlot(value) {
  const text = String(value || "").toLowerCase();
  if (/早|breakfast/.test(text)) return "breakfast";
  if (/晚|dinner/.test(text)) return "dinner";
  return "lunch";
}

function normalizeActionDate(value) {
  const text = String(value || "").trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return text;
  return D.dateString(new Date());
}

function executeAddRecord(params) {
  const name = String(params.dishName || "").trim().slice(0, 20);
  if (!name) {
    return {
      ok: false,
      reply: "没听清是哪道菜，可以说「我吃了红烧牛肉饭」这样～",
    };
  }

  const dish =
    state.dishes.find((item) => item.name === name) ||
    state.dishes.find(
      (item) => item.name.includes(name) || name.includes(item.name)
    ) ||
    null;

  const meal = mealLabelToSlot(params.mealType);
  const date = normalizeActionDate(params.date);

  const record = {
    id: D.createId("m"),
    date,
    meal,
    dishId: dish ? dish.id : "",
    dishName: dish ? dish.name : name,
    canteen: dish ? dish.canteen : String(params.canteen || "").slice(0, 20),
    windowName: dish ? dish.windowName : "",
    calories: dish ? dish.calories : Number(params.calories) || 0,
    price: dish ? dish.price : Number(params.price) || 0,
    nutrition: dish
      ? { ...dish.nutrition }
      : D.normalizeNutrition(params.nutrition),
    createdAt: Date.now(),
  };

  state.meals = [record, ...state.meals];
  D.saveMeals(storage, state.meals);
  renderMeals();
  refreshResults();

  const slotLabel = D.MEAL_LABELS[meal] || "用餐";
  const priceText = record.price > 0 ? `（￥${record.price.toFixed(1)}）` : "";
  const extra = dish ? "" : "；食谱库里没有这道菜，已按名称记录";
  return {
    ok: true,
    reply: `已为你记录${slotLabel}：${record.dishName}${priceText}${extra}。`,
  };
}

function executeAddDish(params) {
  const name = String(params.dishName || "").trim().slice(0, 20);
  if (!name) {
    return {
      ok: false,
      reply: "新菜名还没说，比如「在食谱库加一道减脂沙拉」。",
    };
  }
  if (state.dishes.some((item) => item.name === name)) {
    return {
      ok: false,
      reply: `食谱库里已经有「${name}」了，换个名字或直接修改它吧。`,
    };
  }

  const canteen = String(params.canteen || "").trim().slice(0, 20);
  const price = Number(params.price);
  const calories = Number(params.calories);

  if (!canteen) {
    return {
      ok: false,
      reply: `还需要告诉我「${name}」在哪个食堂，比如京元饭堂。`,
    };
  }
  if (!Number.isFinite(price) || price <= 0 || price > 200) {
    return { ok: false, reply: `「${name}」的价格还没确认，比如 15 元。` };
  }
  if (!Number.isFinite(calories) || calories <= 0 || calories > 2000) {
    return { ok: false, reply: `「${name}」的热量还没确认，比如 300 大卡。` };
  }

  const dish = {
    id: D.createId("d"),
    name,
    canteen,
    windowName: String(params.windowName || "综合窗口").slice(0, 20),
    tags: D.parseTags(
      Array.isArray(params.tags) && params.tags.length
        ? params.tags
        : ["家常"]
    ),
    calories: Math.round(calories),
    price: Math.round(price * 10) / 10,
    nutrition: D.normalizeNutrition(params.nutrition || {}),
  };

  commitDishes([dish, ...state.dishes]);

  return {
    ok: true,
    reply: `已把「${name}」加入食谱库（${dish.canteen} · ￥${dish.price.toFixed(
      1
    )} · ${dish.calories} 大卡）。`,
  };
}

function executeToolAction(action, extraParams) {
  const type = readActionType(action);
  const fromAction = readActionParams(action);
  const params = Object.keys(fromAction).length
    ? fromAction
    : extraParams && typeof extraParams === "object"
    ? extraParams
    : {};

  if (type === "add_record") return executeAddRecord(params);
  if (type === "add_dish") return executeAddDish(params);
  return null;
}

function resolveAIRender(action) {
  const type = typeof action === "string" ? action : action && action.type;
  if (!type || type === "none") return null;

  const items = action && Array.isArray(action.items) ? action.items : [];
  if (!items.length) return null;

  const dishMap = new Map(state.dishes.map((dish) => [dish.id, dish]));
  const focusKeys = Array.isArray(action.focusNutrients)
    ? action.focusNutrients
    : [];
  const picked = [];
  const focusMap = {};
  const badgeMap = {};

  items.forEach((item) => {
    const dish = dishMap.get(item.dishId);
    if (!dish) return;
    if (picked.some((existing) => existing.id === dish.id)) return;

    picked.push(dish);
    focusMap[dish.id] = focusKeys.filter(
      (key) =>
        D.nutritionShare(key, dish.nutrition && dish.nutrition[key]) >= 0.12
    );
    badgeMap[dish.id] = (Array.isArray(item.badges) ? item.badges : [])
      .map((text) => ({
        text: String(text).slice(0, 10),
        tone: badgeTone(String(text)),
      }))
      .slice(0, 2);
  });

  if (!picked.length) return fallback || null;

  return {
    mode: action.type === "filter" ? "taste" : "diagnosis",
    dishes: picked,
    focusMap,
    badgeMap,
    sub:
      action.subtitle ||
      (action.type === "filter" ? "按口味为你筛选" : "AI 营养师推荐"),
    query: null,
  };
}

async function sendMessage(rawText) {
  const text = String(rawText || "").trim();
  if (!text) {
    el.composer.animate(
      [
        { transform: "translateX(0)" },
        { transform: "translateX(-5px)" },
        { transform: "translateX(5px)" },
        { transform: "translateX(0)" },
      ],
      { duration: 260, easing: "ease-in-out" }
    );
    el.input.focus();
    return;
  }

  addMessage("user", text);
  el.input.value = "";
  el.composer.classList.add("is-empty");

  const typing = addTyping();
  const history = state.chatHistory.slice(-10);
  state.chatHistory.push({ role: "user", content: text });

  const local = FzuBrain.respond({
    text,
    dishes: state.dishes,
    meals: state.meals,
    selectedSymptoms: state.symptoms,
    context: state.chatContext,
  });

  let replyText = local.text;
  let renderResult = local.render;
  let usedAI = false;
  let aiError = null;

  // 事实查询由本地数据精确回答；闲聊/医学咨询不触发卡片更新
  const localIntent = local.intent;
  const expectJson = [
    "taste",
    "symptom",
    "recommend",
    "budget",
    "action",
  ].includes(localIntent);
  const budget =
    typeof FzuBrain.parseBudget === "function"
      ? FzuBrain.parseBudget(text)
      : null;
  const skipModel =
    localIntent === "records" || localIntent === "spending";
  const allowsCardUpdate = ![
    "records",
    "spending",
    "chat",
    "medical",
    "greeting",
    "thanks",
    "bye",
    "unknown",
  ].includes(localIntent);

  if (
    aiStatus().mode === "ai" &&
    typeof FzuAI !== "undefined" &&
    !skipModel
  ) {
    try {
      const ai = await FzuAI.chat({
        message: text,
        history,
        meals: state.meals.slice(0, 30),
        symptoms: state.symptoms,
        dishes: state.dishes.slice(0, 300),
        analysis: buildAnalysisPayload(),
        spending: buildSpendingPayload(),
        expectJson,
      });

      if (ai && typeof ai.reply === "string" && ai.reply.trim()) {
        replyText = ai.reply.trim();
        const toolResult = executeToolAction(ai.action, ai.params);
        if (toolResult) {
          replyText = toolResult.reply;
          renderResult = null;
        } else {
          renderResult = allowsCardUpdate ? resolveAIRender(ai.action) : null;
          if (renderResult && typeof budget === "number") {
            renderResult = applyBudgetFilter(renderResult, budget);
          }
        }
        state.aiLastError = null;
        usedAI = true;
      }
    } catch (error) {
      aiError = error;
      noteLocalFallback(error);
    }
  }

  if (!usedAI) {
    const localTool = executeToolAction(local.action, local.params);
    if (localTool) {
      replyText = localTool.reply;
      renderResult = null;
    }
  }

  state.chatHistory.push({ role: "assistant", content: replyText });
  state.chatHistory = state.chatHistory.slice(-12);

  state.chatContext = local.context;
  const lastSymptoms = local.context && local.context.lastSymptoms;
  state.conversationSymptoms = Array.isArray(lastSymptoms)
    ? lastSymptoms
    : [];

  if (renderResult) {
    state.lastMode =
      renderResult.mode === "diagnosis" || renderResult.mode === "taste"
        ? renderResult.mode
        : null;
    state.lastQuery = renderResult.query || null;
  }

  window.setTimeout(() => {
    typing.remove();
    addMessage("bot", replyText);

    // 先出回复气泡，再把推荐卡片接在这条回复后面
    if (renderResult) {
      const mode = renderResult.mode;
      let visibleDishes = renderResult.dishes;
      let visibleSub = renderResult.sub;
      if (mode === "taste" && visibleDishes.length > 30) {
        visibleSub = `${visibleSub} · 共 ${visibleDishes.length} 道，展示前 30 道`;
        visibleDishes = visibleDishes.slice(0, 30);
      }
      renderCards(visibleDishes, {
        sub: visibleSub,
        mode,
        focusMap: renderResult.focusMap,
        badgeMap: renderResult.badgeMap,
      });
    }

    if (aiError) addAISystemNotice(aiError);
    updateAIStatus();
  }, usedAI ? 120 : 560);
}

/* ---------- 食谱库表格 ---------- */

function createRow(dish) {
  const tr = document.createElement("tr");

  const nameCell = document.createElement("td");
  const nameWrap = document.createElement("div");
  nameWrap.className = "cell-name";
  const dot = document.createElement("span");
  dot.className = "heat-dot";
  dot.style.background = D.heatColor(dish.calories);
  const nameText = document.createElement("span");
  nameText.textContent = dish.name;
  nameWrap.append(dot, nameText);
  nameCell.append(nameWrap);

  const canteenCell = document.createElement("td");
  const canteenWrap = document.createElement("div");
  canteenWrap.className = "cell-canteen";
  const canteenName = document.createElement("b");
  canteenName.textContent = dish.canteen;
  const windowName = document.createElement("span");
  windowName.textContent = dish.windowName;
  canteenWrap.append(canteenName, windowName);
  canteenCell.append(canteenWrap);

  const tagsCell = document.createElement("td");
  const tagsWrap = document.createElement("div");
  tagsWrap.className = "cell-tags";
  if (dish.tags.length) {
    dish.tags.forEach((tag) => tagsWrap.append(createTag(tag)));
  } else {
    const none = document.createElement("span");
    none.className = "cell-muted";
    none.textContent = "未标注";
    tagsWrap.append(none);
  }
  tagsCell.append(tagsWrap);

  const nutritionCell = document.createElement("td");
  const nutritionWrap = document.createElement("div");
  nutritionWrap.className = "cell-nutrition";
  D.NUTRIENTS.forEach((nutrient) => {
    const chip = document.createElement("span");
    chip.className = "cell-nutrient";
    chip.textContent = `${nutrient.short} ${dish.nutrition[nutrient.key]}`;
    nutritionWrap.append(chip);
  });
  nutritionCell.append(nutritionWrap);

  const priceCell = document.createElement("td");
  priceCell.className = "cell-price";
  const priceValue = document.createElement("span");
  priceValue.className = "price-value";
  priceValue.textContent =
    Number(dish.price) > 0 ? `￥${dish.price.toFixed(1)}` : "—";
  priceCell.append(priceValue);

  const calCell = document.createElement("td");
  calCell.className = "cell-cal";
  const calValue = document.createElement("span");
  calValue.className = "cal-value";
  calValue.style.color = D.heatColor(dish.calories);
  calValue.textContent = dish.calories;
  const calUnit = document.createElement("span");
  calUnit.className = "cal-unit-sm";
  calUnit.textContent = "大卡";
  calCell.append(calValue, calUnit);

  const opsCell = document.createElement("td");
  const opsWrap = document.createElement("div");
  opsWrap.className = "cell-ops";

  const editBtn = document.createElement("button");
  editBtn.type = "button";
  editBtn.className = "mini-btn";
  editBtn.dataset.action = "edit";
  editBtn.dataset.id = dish.id;
  editBtn.textContent = "修改";

  const deleteBtn = document.createElement("button");
  deleteBtn.type = "button";
  deleteBtn.className = "mini-btn";
  deleteBtn.dataset.action = "delete";
  deleteBtn.dataset.id = dish.id;
  deleteBtn.textContent = "删除";

  opsWrap.append(editBtn, deleteBtn);
  opsCell.append(opsWrap);

  tr.append(
    nameCell,
    canteenCell,
    tagsCell,
    nutritionCell,
    priceCell,
    calCell,
    opsCell
  );
  return tr;
}

function renderTable() {
  const query = state.filter.trim().toLowerCase();
  const list = query
    ? state.dishes.filter((dish) =>
        [dish.name, dish.canteen, dish.windowName, dish.tags.join(" ")]
          .join(" ")
          .toLowerCase()
          .includes(query)
      )
    : state.dishes;

  el.dishTbody.replaceChildren();
  list.forEach((dish) => el.dishTbody.append(createRow(dish)));

  if (!list.length) {
    el.tableEmpty.hidden = false;
    el.tableEmpty.textContent = state.dishes.length
      ? `没有找到与「${state.filter.trim()}」相关的菜品`
      : "食谱库还是空的，点左上角的「添加新菜品」开始吧。";
  } else {
    el.tableEmpty.hidden = true;
    el.tableEmpty.textContent = "";
  }

  updateLibraryMeta();
}

function updateBrandSub() {
  const node = document.getElementById("brandSub");
  if (!node) return;
  node.textContent = state.dishes.length
    ? `铜盘校区 · 京元饭堂 · ${state.dishes.length} 道菜`
    : "铜盘校区 · 京元饭堂";
}

function updateLibraryMeta() {
  const count = state.dishes.length;
  updateBrandSub();
  el.libraryMeta.textContent = state.storageOk
    ? `共 ${count} 道菜品 · 修改后自动保存`
    : `共 ${count} 道菜品 · 本地存储不可用`;
  el.storageHint.textContent = state.storageOk
    ? "数据保存在本机浏览器（localStorage），刷新不丢失"
    : "浏览器禁用了本地存储，刷新后会回到默认数据";
}

function clearArmedDelete() {
  window.clearTimeout(state.armedDeleteTimer);
  state.armedDeleteTimer = null;
  if (!state.armedDeleteId) return;
  const btn = el.dishTbody.querySelector(
    `button[data-action="delete"][data-id="${state.armedDeleteId}"]`
  );
  if (btn) {
    btn.classList.remove("is-armed");
    btn.textContent = "删除";
  }
  state.armedDeleteId = null;
}

function handleDelete(dish, btn) {
  if (state.armedDeleteId !== dish.id) {
    clearArmedDelete();
    state.armedDeleteId = dish.id;
    btn.classList.add("is-armed");
    btn.textContent = "确认删除";
    state.armedDeleteTimer = window.setTimeout(clearArmedDelete, 3600);
    return;
  }

  clearArmedDelete();
  commitDishes(state.dishes.filter((item) => item.id !== dish.id));
  toast(`已删除「${dish.name}」`);
}

function resetRestore() {
  window.clearTimeout(state.armedRestoreTimer);
  state.armedRestoreTimer = null;
  state.armedRestore = false;
  el.restoreBtn.textContent = "恢复默认菜品";
  el.restoreBtn.classList.remove("is-armed-ghost");
}

function commitDishes(nextDishes) {
  state.dishes = nextDishes;
  const saved = D.saveDishes(storage, nextDishes);
  if (!saved) {
    state.storageOk = false;
    toast("本地保存失败，修改仅在当前页面生效");
  }
  renderTable();
  refreshResults();
  if (!el.mealsModal.hidden) renderDishOptions();
}

/* ---------- 饮食记录 ---------- */

function formatMealDate(dateString) {
  const parts = dateString.split("-").map(Number);
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  const week = "日一二三四五六"[date.getDay()];
  const label = `${parts[1]}月${parts[2]}日 周${week}`;
  return dateString === D.dateString(new Date()) ? `今天 · ${label}` : label;
}

function renderDishOptions() {
  el.mealDish.replaceChildren();

  if (!state.dishes.length) {
    const option = document.createElement("option");
    option.value = "";
    option.textContent = "食谱库暂无菜品";
    el.mealDish.append(option);
    el.mealDish.disabled = true;
    return;
  }

  el.mealDish.disabled = false;
  const groups = new Map();
  state.dishes.forEach((dish) => {
    if (!groups.has(dish.canteen)) groups.set(dish.canteen, []);
    groups.get(dish.canteen).push(dish);
  });

  groups.forEach((list, canteen) => {
    const group = document.createElement("optgroup");
    group.label = canteen;
    list.forEach((dish) => {
      const option = document.createElement("option");
      option.value = dish.id;
      option.textContent = `${dish.name} · ${dish.calories} 大卡`;
      group.append(option);
    });
    el.mealDish.append(group);
  });
}

function createMealItem(meal) {
  const item = document.createElement("div");
  item.className = "meal-item";

  const badge = document.createElement("span");
  badge.className = `meal-badge meal-${meal.meal}`;
  badge.textContent = D.MEAL_LABELS[meal.meal] || "用餐";

  const info = document.createElement("div");
  info.className = "meal-info";
  const name = document.createElement("b");
  name.textContent = meal.dishName;
  const sub = document.createElement("span");
  const place = meal.canteen ? `${meal.canteen} · ` : "";
  sub.textContent = `${place}${meal.calories} 大卡`;
  info.append(name, sub);

  const nutrients = document.createElement("div");
  nutrients.className = "meal-nutrients";
  ["protein", "iron", "vitaminC"].forEach((key) => {
    const nutrient = D.NUTRIENT_MAP[key];
    const chip = document.createElement("span");
    chip.textContent = `${nutrient.short} ${meal.nutrition[key]}${nutrient.unit}`;
    nutrients.append(chip);
  });

  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "mini-btn meal-remove";
  remove.dataset.remove = meal.id;
  remove.textContent = "删除";

  const price = document.createElement("span");
  price.className = "meal-price";
  price.textContent =
    Number(meal.price) > 0 ? `￥${meal.price.toFixed(1)}` : "未定价";

  item.append(badge, info, nutrients, price, remove);
  return item;
}

function renderSpending() {
  if (!el.weekSpend) return;
  const summary = D.summarizeSpending(state.meals);

  const apply = (data, valueEl, metaEl) => {
    if (!valueEl || !metaEl) return;
    valueEl.textContent = `￥${data.total.toFixed(1)}`;
    metaEl.textContent = data.count
      ? `${data.count} 顿 · 日均 ￥${data.average.toFixed(1)}`
      : "还没有记录";
  };

  apply(summary.today, el.todaySpend, el.todaySpendMeta);
  apply(summary.week, el.weekSpend, el.weekSpendMeta);
  apply(summary.month, el.monthSpend, el.monthSpendMeta);
}

let spendingChartInstance = null;
let nutritionChartInstance = null;

function buildSpendingSeries() {
  const now = new Date();
  const days = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const date = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() - offset
    );
    const key = D.dateString(date);
    const total = state.meals
      .filter((meal) => meal.date === key)
      .reduce((sum, meal) => sum + (Number(meal.price) || 0), 0);
    days.push({
      date: key,
      label: `${date.getMonth() + 1}/${date.getDate()}`,
      total: Math.round(total * 10) / 10,
    });
  }
  return days;
}

function buildNutritionSeries() {
  const analysis = D.analyzeMeals(state.meals);
  if (!analysis.hasData) {
    return { hasData: false, labels: [], values: [], days: 0 };
  }

  const days = Math.max(analysis.days, 1);
  const labels = D.NUTRIENTS.map((nutrient) => nutrient.label);
  const values = D.NUTRIENTS.map((nutrient) => {
    const average = (analysis.totals[nutrient.key] || 0) / days;
    return Math.round((average / nutrient.target) * 100);
  });

  return { hasData: true, labels, values, days };
}

function renderCharts() {
  if (el.mealsModal.hidden || state.mealsView !== "chart") return;

  if (typeof echarts === "undefined") {
    state.echartsRetries = (state.echartsRetries || 0) + 1;

    if (state.echartsRetries <= 5) {
      if (el.spendingEmpty) {
        el.spendingEmpty.hidden = false;
        el.spendingEmpty.textContent = "图表库加载中…";
      }
      window.clearTimeout(state.echartsRetryTimer);
      state.echartsRetryTimer = window.setTimeout(() => {
        state.echartsRetryTimer = null;
        renderCharts();
      }, 600);
    } else if (el.spendingEmpty) {
      el.spendingEmpty.hidden = false;
      el.spendingEmpty.textContent = "图表库加载失败，请检查网络后重试";
    }
    return;
  }

  state.echartsRetries = 0;

  const spending = buildSpendingSeries();
  const hasSpending = spending.some((day) => day.total > 0);
  el.spendingEmpty.hidden = hasSpending;

  if (!spendingChartInstance) {
    spendingChartInstance = echarts.init(el.spendingChart);
  }

  spendingChartInstance.setOption(
    {
      animationDuration: 600,
      grid: { left: 6, right: 14, top: 18, bottom: 4, containLabel: true },
      tooltip: {
        trigger: "axis",
        backgroundColor: "rgba(27,58,43,.94)",
        borderWidth: 0,
        textStyle: { color: "#fff", fontSize: 12 },
        valueFormatter: (value) => `￥${Number(value).toFixed(1)}`,
      },
      xAxis: {
        type: "category",
        boundaryGap: false,
        data: spending.map((day) => day.label),
        axisTick: { show: false },
        axisLine: { lineStyle: { color: "#DCE6DD" } },
        axisLabel: { color: "#87968D", fontSize: 11 },
      },
      yAxis: {
        type: "value",
        minInterval: 1,
        axisTick: { show: false },
        axisLine: { show: false },
        axisLabel: {
          color: "#87968D",
          fontSize: 11,
          formatter: "￥{value}",
        },
        splitLine: { lineStyle: { color: "#F0F5F0" } },
      },
      series: [
        {
          type: "line",
          smooth: true,
          symbolSize: 7,
          data: spending.map((day) => day.total),
          lineStyle: { width: 3, color: "#3AA068" },
          itemStyle: {
            color: "#2F8F5B",
            borderColor: "#fff",
            borderWidth: 2,
          },
          areaStyle: {
            color: {
              type: "linear",
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: "rgba(58,160,104,0.26)" },
                { offset: 1, color: "rgba(58,160,104,0.02)" },
              ],
            },
          },
        },
      ],
    },
    true
  );

  const nutrition = buildNutritionSeries();
  el.nutritionEmpty.hidden = nutrition.hasData;

  if (!nutrition.hasData) {
    if (nutritionChartInstance) nutritionChartInstance.clear();
    return;
  }

  const maxValue = Math.max(
    120,
    Math.ceil(Math.max(...nutrition.values) / 50) * 50
  );

  if (!nutritionChartInstance) {
    nutritionChartInstance = echarts.init(el.nutritionChart);
  }

  nutritionChartInstance.setOption(
    {
      animationDuration: 600,
      tooltip: {
        backgroundColor: "rgba(27,58,43,.94)",
        borderWidth: 0,
        textStyle: { color: "#fff", fontSize: 12 },
        formatter: (params) => {
          const value = params.value;
          if (Array.isArray(value)) {
            return nutrition.labels
              .map((label, index) => `${label}：${value[index]}%`)
              .join("<br/>");
          }
          return `${params.name}：${params.value}%`;
        },
      },
      legend: {
        bottom: 0,
        icon: "roundRect",
        itemWidth: 10,
        itemHeight: 6,
        textStyle: { color: "#5E6F65", fontSize: 11 },
      },
      radar: {
        indicator: nutrition.labels.map((name) => ({ name, max: maxValue })),
        radius: "60%",
        center: ["50%", "52%"],
        splitNumber: 3,
        axisName: { color: "#5E6F65", fontSize: 11 },
        splitLine: { lineStyle: { color: "#E9F0EA" } },
        splitArea: { areaStyle: { color: ["#FBFDFA", "#F6FAF6"] } },
        axisLine: { lineStyle: { color: "#E9F0EA" } },
      },
      series: [
        {
          type: "radar",
          data: [
            {
              value: nutrition.values,
              name: `最近 ${nutrition.days} 天日均`,
              symbol: "circle",
              symbolSize: 5,
              lineStyle: { color: "#2F8F5B", width: 2 },
              itemStyle: { color: "#2F8F5B" },
              areaStyle: { color: "rgba(58,160,104,0.22)" },
            },
            {
              value: nutrition.labels.map(() => 100),
              name: "每日推荐",
              symbol: "none",
              lineStyle: { color: "#E0A03C", width: 1.5, type: "dashed" },
              areaStyle: { opacity: 0 },
            },
          ],
        },
      ],
    },
    true
  );

  spendingChartInstance.resize();
  nutritionChartInstance.resize();
}

function applyMealsView(view) {
  state.mealsView = view === "chart" ? "chart" : "list";
  const isChart = state.mealsView === "chart";

  el.mealsList.hidden = isChart;
  el.chartsView.hidden = !isChart;

  Array.from(el.mealsViewSwitch.querySelectorAll("button")).forEach((btn) => {
    btn.setAttribute(
      "aria-pressed",
      String(btn.dataset.view === state.mealsView)
    );
  });

  if (isChart) {
    requestAnimationFrame(() => {
      renderCharts();
      if (spendingChartInstance) spendingChartInstance.resize();
      if (nutritionChartInstance) nutritionChartInstance.resize();
    });
  }
}

function renderMeals() {
  const sorted = state.meals.slice().sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    const order = { dinner: 0, lunch: 1, breakfast: 2 };
    return (order[a.meal] || 3) - (order[b.meal] || 3);
  });

  el.mealsList.replaceChildren();

  if (!sorted.length) {
    const empty = document.createElement("div");
    empty.className = "meals-empty";
    empty.textContent =
      "还没有记录。选好日期、餐次和菜品，点「添加记录」就能让 AI 了解你的饮食。";
    el.mealsList.append(empty);
  } else {
    const groups = new Map();
    sorted.forEach((meal) => {
      if (!groups.has(meal.date)) groups.set(meal.date, []);
      groups.get(meal.date).push(meal);
    });

    groups.forEach((items, date) => {
      const day = document.createElement("section");
      day.className = "meal-day";

      const head = document.createElement("div");
      head.className = "meal-day-head";
      const label = document.createElement("span");
      label.textContent = formatMealDate(date);
      const count = document.createElement("span");
      count.textContent = `${items.length} 条`;
      head.append(label, count);

      const body = document.createElement("div");
      body.className = "meal-day-body";
      items.forEach((meal) => body.append(createMealItem(meal)));

      day.append(head, body);
      el.mealsList.append(day);
    });
  }

  const days = new Set(state.meals.map((meal) => meal.date)).size;
  el.mealsMeta.textContent = `共 ${state.meals.length} 条记录 · 覆盖 ${days} 天`;
  renderSpending();

  if (state.mealsView === "chart" && !el.mealsModal.hidden) {
    requestAnimationFrame(() => renderCharts());
  }
}

function renderSymptoms() {
  el.symptomList.replaceChildren();

  D.SYMPTOMS.filter((symptom) => symptom.quick).forEach((symptom) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "symptom-chip";
    btn.dataset.symptom = symptom.key;
    btn.setAttribute("aria-pressed", String(state.symptoms.includes(symptom.key)));
    btn.textContent = symptom.label;
    btn.title = symptom.nutrients.length
      ? `可能和${symptom.nutrients
          .map((key) => D.NUTRIENT_MAP[key].label)
          .join("、")}摄入不足有关`
      : "可以告诉我，我会一起考虑";
    el.symptomList.append(btn);
  });
}

function updateMealsHint() {
  el.mealsHint.textContent = state.storageOk
    ? "记录保存在本机浏览器，AI 会分析最近 3 天"
    : "本地存储不可用，刷新后记录会重置";
}

function showMealError(message) {
  el.mealError.textContent = message;
  el.mealError.hidden = !message;
}

function resetClearMeals() {
  window.clearTimeout(state.armedClearTimer);
  state.armedClearTimer = null;
  state.armedClearMeals = false;
  el.clearMealsBtn.textContent = "清空记录";
  el.clearMealsBtn.classList.remove("is-armed-ghost");
}

/* ---------- 弹窗 ---------- */

function syncBodyLock() {
  const anyOpen =
    !el.libraryModal.hidden || !el.formModal.hidden || !el.mealsModal.hidden;
  document.body.classList.toggle("modal-open", anyOpen);
}

function openModal(modal, focusTarget) {
  modal.hidden = false;
  syncBodyLock();
  const target = focusTarget || modal.querySelector(".modal-panel");
  window.setTimeout(() => {
    if (target && typeof target.focus === "function") {
      target.focus({ preventScroll: true });
    }
  }, 60);
}

function closeModal(modal) {
  if (modal.hidden) return;
  modal.hidden = true;
  syncBodyLock();
}

function openLibrary(options = {}) {
  if (el.libraryModal.hidden) state.focusReturn = document.activeElement;
  if (!el.mealsModal.hidden) closeMeals();
  state.filter = "";
  el.librarySearch.value = "";
  renderTable();
  openModal(el.libraryModal, el.librarySearch);
  if (options.withForm) openForm(null);
}

function closeLibrary() {
  clearArmedDelete();
  resetRestore();
  closeModal(el.libraryModal);
  restoreFocus();
}

function openMeals() {
  if (el.mealsModal.hidden) state.focusReturn = document.activeElement;
  if (!el.libraryModal.hidden) closeLibrary();
  el.mealDate.max = D.dateString(new Date());
  el.mealDate.value = D.dateString(new Date());
  showMealError("");
  renderDishOptions();
  renderMeals();
  renderSymptoms();
  updateMealsHint();
  openModal(el.mealsModal, el.mealDate);
  applyMealsView(state.mealsView);
}

function closeMeals() {
  resetClearMeals();
  closeModal(el.mealsModal);
  restoreFocus();
}

function restoreFocus() {
  if (!el.libraryModal.hidden || !el.formModal.hidden || !el.mealsModal.hidden) {
    return;
  }
  const target = state.focusReturn;
  if (target && document.contains(target) && typeof target.focus === "function") {
    target.focus({ preventScroll: true });
  }
}

function closeForm() {
  state.editingId = null;
  closeModal(el.formModal);
}

/* ---------- 菜品表单 ---------- */

function clearFieldError(inputId) {
  const input = document.getElementById(inputId);
  if (input) input.classList.remove("invalid");
  const box = el.dishForm.querySelector(`.field-error[data-for="${inputId}"]`);
  if (box) {
    box.hidden = true;
    box.textContent = "";
  }
}

function clearFieldErrors() {
  Object.keys(FIELD_MAP).forEach(clearFieldError);
  clearFieldError("nutrition");
  NUTRIENT_INPUTS.forEach((input) => input.classList.remove("invalid"));
}

function showFieldErrors(errors) {
  Object.entries(FIELD_MAP).forEach(([inputId, key]) => {
    const input = document.getElementById(inputId);
    const box = el.dishForm.querySelector(`.field-error[data-for="${inputId}"]`);
    const message = errors[key];
    input.classList.toggle("invalid", Boolean(message));
    box.textContent = message || "";
    box.hidden = !message;
  });

  const box = el.dishForm.querySelector('.field-error[data-for="nutrition"]');
  box.textContent = errors.nutrition || "";
  box.hidden = !errors.nutrition;

  NUTRIENT_INPUTS.forEach((input) => {
    const nutrient = D.NUTRIENT_MAP[input.dataset.nutrient];
    const raw = input.value === "" ? 0 : Number(input.value);
    const bad = !Number.isFinite(raw) || raw < 0 || raw > nutrient.max;
    input.classList.toggle("invalid", Boolean(errors.nutrition) && bad);
  });
}

function renderTagPicks() {
  const current = new Set(D.parseTags(el.fTags.value));
  el.tagPicks.replaceChildren();

  D.COMMON_TAGS.forEach((tag) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "tag-pick";
    btn.textContent = tag;
    btn.setAttribute("aria-pressed", current.has(tag) ? "true" : "false");
    btn.addEventListener("click", () => {
      const next = new Set(D.parseTags(el.fTags.value));
      if (next.has(tag)) next.delete(tag);
      else next.add(tag);
      el.fTags.value = Array.from(next).join("，");
      clearFieldError("fTags");
      renderTagPicks();
    });
    el.tagPicks.append(btn);
  });
}

function openForm(dish) {
  state.editingId = dish ? dish.id : null;
  el.formTitle.textContent = dish ? "修改菜品" : "添加新菜品";
  el.formSub.textContent = dish
    ? "修改后会立刻同步到营养推荐"
    : "填好之后自动保存到食谱库";
  el.fName.value = dish ? dish.name : "";
  el.fCanteen.value = dish ? dish.canteen : "";
  el.fWindow.value = dish ? dish.windowName : "";
  el.fTags.value = dish ? dish.tags.join("，") : "";
  el.fCalories.value = dish ? String(dish.calories) : "";
  el.fPrice.value = dish ? String(dish.price) : "";

  NUTRIENT_INPUTS.forEach((input) => {
    const key = input.dataset.nutrient;
    input.value = dish ? String(dish.nutrition[key]) : "";
  });

  clearFieldErrors();
  renderTagPicks();
  openModal(el.formModal, el.fName);
}

/* ---------- 事件绑定 ---------- */

el.composer.addEventListener("submit", (event) => {
  event.preventDefault();
  sendMessage(el.input.value);
});

el.input.addEventListener("input", () => {
  el.composer.classList.toggle("is-empty", !el.input.value.trim());
});

el.suggests.addEventListener("click", (event) => {
  const chip = event.target.closest(".chip");
  if (!chip) return;
  sendMessage(chip.dataset.text || chip.textContent);
  el.input.focus();
});

el.recommendBtn.addEventListener("click", () => {
  sendMessage("帮我推荐");
  el.input.focus();
});

el.resetBtn.addEventListener("click", () => {
  startNewChat({ refreshCards: true });
});

el.toggleHistoryBtn.addEventListener("click", () => {
  applySidebar(!state.sidebarOpen);
});

el.collapseHistoryBtn.addEventListener("click", () => applySidebar(false));

el.newChatBtn.addEventListener("click", () => startNewChat());

el.historyBackdrop.addEventListener("click", () => applySidebar(false));

el.openMealsBtn.addEventListener("click", () => openMeals());
el.openLibraryBtn.addEventListener("click", () => openLibrary());

el.librarySearch.addEventListener("input", () => {
  state.filter = el.librarySearch.value;
  renderTable();
});

el.addDishBtn.addEventListener("click", () => openForm(null));

el.dishTbody.addEventListener("click", (event) => {
  const btn = event.target.closest("button[data-action]");
  if (!btn) return;
  const dish = state.dishes.find((item) => item.id === btn.dataset.id);
  if (!dish) return;
  if (btn.dataset.action === "edit") {
    clearArmedDelete();
    openForm(dish);
  } else {
    handleDelete(dish, btn);
  }
});

el.restoreBtn.addEventListener("click", () => {
  if (!state.armedRestore) {
    state.armedRestore = true;
    el.restoreBtn.textContent = "再点一次确认恢复";
    el.restoreBtn.classList.add("is-armed-ghost");
    state.armedRestoreTimer = window.setTimeout(resetRestore, 3600);
    return;
  }

  resetRestore();
  state.lastQuery = null;
  commitDishes(D.cloneDefaults());
  toast("已恢复 10 道默认菜品");
});

el.mealSeg.addEventListener("click", (event) => {
  const btn = event.target.closest("button[data-meal]");
  if (!btn) return;
  state.mealSlot = btn.dataset.meal;
  el.mealSeg.querySelectorAll("button").forEach((item) => {
    item.setAttribute("aria-pressed", String(item === btn));
  });
});

el.mealForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const date = el.mealDate.value;
  const dish = state.dishes.find((item) => item.id === el.mealDish.value);

  if (!date) {
    showMealError("请先选择日期");
    el.mealDate.focus();
    return;
  }
  if (!dish) {
    showMealError("食谱库里还没有菜品，先去添加几道吧");
    return;
  }

  showMealError("");
  const record = {
    id: D.createId("m"),
    date,
    meal: state.mealSlot,
    dishId: dish.id,
    dishName: dish.name,
    canteen: dish.canteen,
    windowName: dish.windowName,
    calories: dish.calories,
    price: dish.price,
    nutrition: { ...dish.nutrition },
    createdAt: Date.now(),
  };

  state.meals = [record, ...state.meals];
  if (!D.saveMeals(storage, state.meals)) {
    state.storageOk = false;
    toast("本地存储不可用，记录仅在当前页面生效");
  }
  renderMeals();
  refreshResults();
  toast(`已记录${D.MEAL_LABELS[state.mealSlot]}：${dish.name}`);
});

el.mealsList.addEventListener("click", (event) => {
  const btn = event.target.closest("button[data-remove]");
  if (!btn) return;
  const meal = state.meals.find((item) => item.id === btn.dataset.remove);
  if (!meal) return;
  state.meals = state.meals.filter((item) => item.id !== meal.id);
  D.saveMeals(storage, state.meals);
  renderMeals();
  refreshResults();
  toast(`已删除${D.MEAL_LABELS[meal.meal] || ""}记录`);
});

el.symptomList.addEventListener("click", (event) => {
  const btn = event.target.closest("button[data-symptom]");
  if (!btn || !D.SYMPTOM_MAP[btn.dataset.symptom]) return;
  const key = btn.dataset.symptom;

  if (state.symptoms.includes(key)) {
    state.symptoms = state.symptoms.filter((item) => item !== key);
  } else {
    state.symptoms = [...state.symptoms, key];
  }

  btn.setAttribute("aria-pressed", String(state.symptoms.includes(key)));
  D.saveSymptoms(storage, state.symptoms);
  if (state.lastMode === "diagnosis") refreshResults();
});

el.clearMealsBtn.addEventListener("click", () => {
  if (!state.armedClearMeals) {
    state.armedClearMeals = true;
    el.clearMealsBtn.textContent = "再点一次确认清空";
    el.clearMealsBtn.classList.add("is-armed-ghost");
    state.armedClearTimer = window.setTimeout(resetClearMeals, 3600);
    return;
  }

  resetClearMeals();
  state.meals = [];
  D.saveMeals(storage, state.meals);
  renderMeals();
  refreshResults();
  toast("饮食记录已清空");
});

el.mealDate.addEventListener("input", () => showMealError(""));

el.mealsViewSwitch.addEventListener("click", (event) => {
  const btn = event.target.closest("button[data-view]");
  if (!btn) return;
  applyMealsView(btn.dataset.view);
});

let lastMobileLayout = isMobileLayout();

window.addEventListener("resize", () => {
  const mobile = isMobileLayout();
  if (mobile !== lastMobileLayout) {
    lastMobileLayout = mobile;
    applySidebar(!mobile);
  }

  if (state.mealsView === "chart" && !el.mealsModal.hidden) {
    if (spendingChartInstance) spendingChartInstance.resize();
    if (nutritionChartInstance) nutritionChartInstance.resize();
  }
});

el.dishForm.addEventListener("input", (event) => {
  const input = event.target;

  if (input.dataset && input.dataset.nutrient) {
    input.classList.remove("invalid");
    clearFieldError("nutrition");
    return;
  }

  if (!input.id || !FIELD_MAP[input.id]) return;
  clearFieldError(input.id);
  if (input.id === "fTags") renderTagPicks();
});

el.dishForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const nutrition = {};
  NUTRIENT_INPUTS.forEach((input) => {
    nutrition[input.dataset.nutrient] =
      input.value === "" ? 0 : Number(input.value);
  });

  const draft = {
    name: el.fName.value,
    canteen: el.fCanteen.value,
    windowName: el.fWindow.value,
    tags: D.parseTags(el.fTags.value),
    calories: el.fCalories.value === "" ? NaN : Number(el.fCalories.value),
    price: el.fPrice.value === "" ? NaN : Number(el.fPrice.value),
    nutrition,
  };

  const { ok, errors } = D.validateDish(draft);
  showFieldErrors(errors);

  if (!ok) {
    const firstInvalid = el.dishForm.querySelector(
      "input.invalid, .field-error:not([hidden])"
    );
    if (firstInvalid && firstInvalid.tagName === "INPUT") firstInvalid.focus();
    return;
  }

  const editingId = state.editingId;
  const dish = D.normalizeDish({ ...draft, id: editingId || undefined });
  const next = editingId
    ? state.dishes.map((item) => (item.id === editingId ? dish : item))
    : [dish, ...state.dishes];

  commitDishes(next);
  closeForm();
  toast(editingId ? `已更新「${dish.name}」` : `已添加「${dish.name}」`);
});

document.addEventListener("click", (event) => {
  const trigger = event.target.closest("[data-close]");
  if (!trigger) return;
  if (trigger.dataset.close === "library") closeLibrary();
  else if (trigger.dataset.close === "meals") closeMeals();
  else closeForm();
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    if (!el.formModal.hidden) {
      closeForm();
      return;
    }
    if (!el.mealsModal.hidden) {
      closeMeals();
      return;
    }
    if (!el.libraryModal.hidden) closeLibrary();
    return;
  }

  if (event.key !== "Tab") return;

  const modal = !el.formModal.hidden
    ? el.formModal
    : !el.mealsModal.hidden
    ? el.mealsModal
    : !el.libraryModal.hidden
    ? el.libraryModal
    : null;
  if (!modal) return;

  const panel = modal.querySelector(".modal-panel");
  const focusables = Array.from(
    panel.querySelectorAll(
      'button:not([disabled]), input:not([disabled]), select:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
    )
  ).filter((node) => node.offsetParent !== null || node === panel);

  if (!focusables.length) return;

  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  const active = document.activeElement;

  if (!panel.contains(active)) {
    event.preventDefault();
    first.focus();
    return;
  }

  if (event.shiftKey && (active === first || active === panel)) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && active === last) {
    event.preventDefault();
    first.focus();
  }
});

/* ---------- 初始化 ---------- */

function greet() {
  addMessage(
    "bot",
    "你好呀，我是你的 AI 营养师。能聊天、能听症状，也能按你的饮食记录出主意。"
  );
  addMessage(
    "bot",
    "试试跟我说「有点头晕」「舌头起了个包」，或者直接说「看着办吧，我也不知道吃啥」。"
  );
}

state.chats = readChats();

greet();
el.composer.classList.add("is-empty");
updateBrandSub();
updateLibraryMeta();
updateMealsHint();
renderChatHistory();

let savedCollapsed = false;
try {
  savedCollapsed = Boolean(storage && storage.getItem(SIDEBAR_KEY) === "1");
} catch (error) {
  savedCollapsed = false;
}
applySidebar(isMobileLayout() ? false : !savedCollapsed);

if (typeof FzuAI !== "undefined") {
  FzuAI.init()
    .then(() => updateAIStatus())
    .catch(() => updateAIStatus());
} else {
  updateAIStatus();
}

if (loaded.error === "parse" || loaded.error === "empty") {
  window.setTimeout(() => toast("本地食谱数据异常，已恢复默认菜品"), 700);
} else if (!state.storageOk) {
  window.setTimeout(() => toast("本地存储不可用，修改仅在本次会话生效"), 700);
} else if (state.seededMeals) {
  window.setTimeout(() => toast("已准备最近 3 天的示例饮食记录"), 1800);
}