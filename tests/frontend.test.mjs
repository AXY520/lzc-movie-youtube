import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

const source = await readFile(new URL("../frontend.mjs", import.meta.url), "utf8");
const css = await readFile(new URL("../style.css", import.meta.url), "utf8");

const vue = `
  let hooks;
  const watchers = new WeakMap();

  export function defineComponent(component) { return component; }
  export function computed(get) { return { get value() { return get(); } }; }
  export function h(type, props, children) {
    return { type, props: props || {}, children };
  }
  export function ref(initial) {
    let current = initial;
    return {
      get value() { return current; },
      set value(next) {
        if (Object.is(current, next)) return;
        current = next;
        watchers.get(this)?.();
      },
    };
  }
  export function watch(ref, fn) { watchers.set(ref, fn); }
  export function nextTick(fn) { return Promise.resolve().then(fn); }
  export const onMounted = (fn) => hooks.mounted.push(fn);
  export const onActivated = (fn) => hooks.activated.push(fn);
  export const onDeactivated = (fn) => hooks.deactivated.push(fn);
  export const onBeforeUnmount = (fn) => hooks.unmount.push(fn);

  export function setup(component, props = {}) {
    hooks = { mounted: [], activated: [], deactivated: [], unmount: [] };
    return { ...hooks, render: component.setup(props) };
  }
`;

function moduleUrl(contents) {
  return "data:text/javascript;base64," + Buffer.from(contents).toString("base64");
}

const vueUrl = moduleUrl(vue);
const { setup } = await import(vueUrl);
const { register } = await import(moduleUrl(source.replace('from "vue"', 'from "' + vueUrl + '"')));

function nodes(value) {
  if (typeof value === "function") return nodes(value());
  if (Array.isArray(value)) return value.flatMap(nodes);
  if (!value || typeof value !== "object") return [];
  return [value, ...nodes(value.children)];
}

function text(value) {
  if (typeof value === "function") return text(value());
  if (Array.isArray(value)) return value.map(text).join("");
  if (value && typeof value === "object") return text(value.children);
  return typeof value === "string" ? value : "";
}

function hasClass(node, className) {
  return [node.props.class].flat().includes(className);
}

function byClass(tree, className) {
  return nodes(tree).find((node) => hasClass(node, className));
}

function button(tree, label) {
  const target = nodes(tree).find((node) => node.type === "button" && text(node) === label);
  assert.ok(target, "Missing button " + label);
  return target;
}

function component(tree, name) {
  const target = nodes(tree).find((node) => node.type?.name === name);
  assert.ok(target, "Missing component " + name);
  return target;
}

const waitForRender = () => new Promise((resolve) => setImmediate(resolve));
const clickEvent = () => ({ stopPropagation() {}, preventDefault() {} });

function useDom(t) {
  const old = Object.fromEntries(["window", "document", "IntersectionObserver", "MutationObserver"].map((key) => [key, globalThis[key]]));
  const observers = [];
  const mutations = [];
  const listeners = new Map();
  const stack = {
    hiddenClass: false,
    ariaHidden: false,
    classList: { contains(name) { return name === "rs-page-hidden" && stack.hiddenClass; } },
    getAttribute(name) { return name === "aria-hidden" ? String(this.ariaHidden) : null; },
  };
  const body = {};
  const scroller = {
    parentElement: body,
    clientHeight: 500,
    scrollHeight: 2400,
    scrollTop: 0,
    overflowY: "auto",
    addEventListener(name, fn, options) { listeners.set(name, { fn, options }); },
    removeEventListener(name, fn) {
      if (listeners.get(name)?.fn === fn) listeners.delete(name);
    },
  };
  const pageElement = {
    parentElement: { parentElement: scroller, overflowY: "visible" },
    closest(selector) { return selector === ".rs-page" ? stack : null; },
  };
  const sentinelElement = { getBoundingClientRect: () => ({ top: 1200 }) };
  globalThis.window = {
    location: { origin: "https://movie.example" },
    getComputedStyle: (element) => ({ overflowY: element.overflowY }),
  };
  globalThis.document = { body, documentElement: {} };
  globalThis.IntersectionObserver = class {
    constructor(callback, options) {
      Object.assign(this, { callback, options });
      observers.push(this);
    }
    observe(target) { this.target = target; }
    disconnect() { this.target = null; }
  };
  globalThis.MutationObserver = class {
    constructor(callback) {
      this.callback = callback;
      mutations.push(this);
    }
    observe(target, options) { Object.assign(this, { target, options }); }
    disconnect() { this.target = null; }
  };
  t.after(() => {
    for (const [key, value] of Object.entries(old)) {
      if (value === undefined) delete globalThis[key];
      else globalThis[key] = value;
    }
  });
  return { observers, mutations, listeners, stack, scroller, pageElement, sentinelElement };
}

function mountPage(t, extension, dom, isMobile = false) {
  const instance = setup(extension.result.page.component, { isMobile });
  let disposed = false;
  function render() {
    const tree = instance.render();
    tree.props.ref.value = dom.pageElement;
    const footer = byClass(tree, "yly-page-footer");
    if (footer?.props.ref) footer.props.ref.value = dom.sentinelElement;
    return tree;
  }
  render();
  const mounted = Promise.all(instance.mounted.map((hook) => hook())).then(waitForRender);
  function unmount() {
    if (disposed) return;
    disposed = true;
    instance.unmount.forEach((hook) => hook());
  }
  t.after(unmount);
  return { ...instance, render, mounted, unmount };
}

const channel = {
  channelId: "UC0123456789abcdefghijkl",
  name: "星球相机",
  handle: "@planetcam",
  avatar: "https://yt3.googleusercontent.com/avatar",
  subscribersText: "12.3K",
};
const video = (index) => ({
  id: "row-" + index,
  videoId: "video-" + index,
  title: "视频 " + index,
  channel,
  cover: "https://i.ytimg.com/vi/" + index + "/hqdefault.jpg",
  duration: 755,
  durationText: "12:35",
  viewsText: "12.3 万次观看",
  publishedText: "2026-12-28",
  isLive: false,
});
const playlistEntry = ({ videoId, title, cover, duration, isLive }) => ({ videoId, title, cover, duration, isLive });
const categories = [
  { value: "music", label: "音乐" },
  { value: "gaming", label: "游戏" },
  { value: "news", label: "新闻" },
  { value: "live", label: "直播" },
];
const subscribedChannels = Array.from({ length: 4 }, (_, index) => ({
  ...channel, channelId: channel.channelId + index, name: "频道 " + index,
}));
const channelFilters = [
  { value: "all", label: "全部订阅" },
  ...subscribedChannels.map(({ channelId, name }) => ({ value: channelId, label: name })),
];
const feed = (fields = {}) => ({
  items: [video(1)], matchedChannels: [], subFilters: [], subsCount: 0,
  hasMore: false, nextCursor: "", notice: "", ...fields,
});

function host(t, { settings = {}, lang = "zh", actions = {}, proxy = true } = {}) {
  const calls = [];
  const playback = [];
  const dialogs = [];
  const errors = [];
  const proxied = [];
  const prefs = { refreshOnOpen: false, ...settings };
  let translations;
  let settingsReads = 0;
  const components = Object.fromEntries(
    ["Button", "EmptyState", "FormItem", "Loading", "Select", "Textarea", "TileCard"].map((name) => [name, { name }]),
  );
  const defaults = {
    listFeed: () => feed(),
    searchVideos: () => ({ items: [], hasMore: false }),
    homeVideos: () => ({ items: [] }),
    listSubscriptions: () => ({ items: [] }),
    toggleSubscription: () => ({ subscribed: true, count: 1, items: [channel] }),
    reportProgress: () => ({ ok: true }),
  };
  const result = register({
    plugin: {
      async getSettings() {
        settingsReads++;
        return { settings: { ...prefs }, secretConfigured: {}, canManage: true };
      },
      async invoke(action, payload) {
        calls.push({ action, payload });
        const run = actions[action] ?? defaults[action];
        assert.ok(run, "Unexpected action " + action);
        return run(payload);
      },
      ...(proxy ? {
        getServeUrl(route, query = {}) {
          proxied.push({ route, query });
          const params = new URLSearchParams(Object.entries(query).map(([k, v]) => [k, String(v)]));
          return `/api/plugins/lzc-movie-youtube/serve/${route}?${params.toString()}`;
        },
      } : {}),
    },
    player: { async playCustomStream(request) { playback.push(request); } },
    ui: {
      components,
      registerTranslations(bundles) {
        translations = bundles;
        return () => {};
      },
      t(key, params) {
        return String(translations[lang]?.[key] ?? key).replace(/\{\{(\w+)\}\}/g, (_, name) => params?.[name] ?? "");
      },
      toast: { error: (error) => errors.push(error) },
      openDialog(options) {
        const entry = {
          ...options,
          closed: false,
          close() {
            if (entry.closed) return;
            entry.closed = true;
            entry.onUnmount?.();
          },
        };
        dialogs.push(entry);
        return { close: entry.close };
      },
    },
  });
  t.after(() => result.dispose());
  return {
    result, playback, dialogs, errors, prefs, translations, proxied,
    get settingsReads() { return settingsReads; },
    requests(action) { return calls.filter((call) => call.action === action).map((call) => call.payload); },
  };
}

async function mountDialog(t, entry) {
  const instance = setup(entry.component, entry.props);
  entry.onUnmount = () => instance.unmount.forEach((hook) => hook());
  t.after(entry.close);
  await Promise.all(instance.mounted.map((hook) => hook()));
  return instance.render;
}

function dialogButton(tree, label) {
  const node = nodes(tree).find((item) => item.type?.name === "Button" && text(item) === label);
  assert.ok(node, "Missing host button " + label);
  return node;
}

function cardNodes(tree) {
  return nodes(tree).filter((node) => node.type?.name === "YlyVideoCard");
}

function cardRender(card) {
  return setup(card.type, card.props).render;
}

function searchInput(page) {
  return byClass(page.render(), "yly-search-input");
}

function submit(page, keyword) {
  searchInput(page).props.onInput({ target: { value: keyword } });
  return searchInput(page).props.onKeydown({ key: "Enter", preventDefault() {} });
}

test("zero-build ESM, native placement and symmetrical bilingual manifest translations", (t) => {
  const imports = [...source.matchAll(/^\s*import\s+.*?\s+from\s+["']([^"']+)["']/gm)].map((match) => match[1]);
  assert.deepEqual(imports, ["vue"]);
  assert.doesNotMatch(source, /^\s*import\s*["']|\bimport\s*\(|^\s*import[^\n]*\.css/m);
  const { result, translations } = host(t, { lang: "en" });
  assert.equal(result.page.icon, "tv");
  assert.equal(Object.hasOwn(result.page, "placement"), false);
  assert.equal(result.page.label, "YouTube Subscriptions");
  assert.deepEqual(result.page.toolbarActions.value.map(({ label }) => label), ["Import subscriptions"]);
  assert.deepEqual(Object.keys(translations.zh).sort(), Object.keys(translations.en).sort());
  const settingKeys = [
    "defaultTab", "preferredQuality", "preferredCodec", "subtitleMode", "enableAiSubtitle", "aiApiBase",
    "aiApiKey", "aiModel", "aiTargetLang", "aiBilingual", "showHomeSection", "refreshOnOpen",
  ];
  for (const bundle of Object.values(translations)) {
    assert.ok(bundle["manifest.name"]);
    assert.ok(bundle["manifest.description"]);
    for (const key of settingKeys) {
      assert.ok(bundle[`settings.${key}.label`]);
      assert.ok(bundle[`settings.${key}.description`]);
    }
  }
});

test("channel pills switch feed tabs and the mobile subfilter folds only when there are more than four options", async (t) => {
  const dom = useDom(t);
  const extension = host(t, { actions: {
    listFeed: ({ tab, subFilter }) => feed({
      subFilters: tab === "explore" ? categories : tab === "channels" ? channelFilters : [],
      activeSubFilter: subFilter || (tab === "channels" ? "all" : tab === "explore" ? "music" : ""),
      subsCount: subscribedChannels.length,
    }),
  } });
  const page = mountPage(t, extension, dom, true);
  await page.mounted;
  const mainPills = byClass(page.render(), "yly-filter-left");
  assert.deepEqual(nodes(mainPills).filter((node) => node.type === "button").map(text), ["订阅更新", "订阅频道", "探索发现"]);
  assert.equal(button(mainPills, "订阅更新").props["aria-pressed"], true);
  await button(page.render(), "订阅频道").props.onClick();
  const select = component(byClass(page.render(), "yly-subfilter-row"), "Select");
  assert.equal(select.props.modelValue, "all");
  assert.deepEqual(select.props.options.map(({ label }) => label), ["全部订阅", ...subscribedChannels.map(({ name }) => name)]);
  dom.scroller.scrollTop = 120;
  await select.props["onUpdate:modelValue"](subscribedChannels[3].channelId);
  assert.equal(dom.scroller.scrollTop, 0);
  assert.equal(extension.requests("listFeed").at(-1).subFilter, subscribedChannels[3].channelId);
  await button(page.render(), "探索发现").props.onClick();
  const filters = byClass(page.render(), "yly-subfilter-row");
  assert.deepEqual(nodes(filters).filter((node) => node.type === "button").map(text), ["音乐", "游戏", "新闻", "直播"]);
  assert.equal(button(filters, "音乐").props["aria-pressed"], true);
  await button(filters, "直播").props.onClick();
  assert.equal(extension.requests("listFeed").at(-1).subFilter, "live");
  await button(page.render(), "订阅更新").props.onClick();
  assert.equal(byClass(page.render(), "yly-subfilter-row"), undefined);
  assert.deepEqual(extension.requests("listFeed").map(({ tab }) => tab), ["updates", "channels", "channels", "explore", "explore", "updates"]);
  assert.equal(extension.result.page.toolbarActions.value[0].label, "订阅管理 (4)");
});

test("search debounces 280 ms, handles composition and Enter, and switches a matched channel subscription", async (t) => {
  const dom = useDom(t);
  let subscribed = false;
  const extension = host(t, { actions: {
    listFeed: (query) => feed({
      matchedChannels: query.keyword === "星球" ? [{ ...channel, subscribed }] : [],
      activeSubFilter: query.subFilter,
      subsCount: Number(subscribed),
    }),
    toggleSubscription() {
      subscribed = !subscribed;
      return { subscribed, items: subscribed ? [channel] : [], count: Number(subscribed) };
    },
  } });
  const page = mountPage(t, extension, dom);
  await page.mounted;
  t.mock.timers.enable({ apis: ["setTimeout"] });
  searchInput(page).props.onCompositionstart();
  searchInput(page).props.onInput({ target: { value: "xing" }, isComposing: true });
  searchInput(page).props.onKeydown({ key: "Enter", isComposing: true });
  t.mock.timers.tick(300);
  assert.equal(extension.requests("listFeed").length, 1);
  searchInput(page).props.onCompositionend({ target: { value: "星" } });
  searchInput(page).props.onInput({ target: { value: "星球" } });
  t.mock.timers.tick(279);
  assert.equal(extension.requests("listFeed").length, 1);
  t.mock.timers.tick(1);
  await waitForRender();
  assert.equal(extension.requests("listFeed").at(-1).keyword, "星球");

  const matched = () => byClass(page.render(), "yly-matched-channels");
  assert.match(text(matched()), /星球相机.*@planetcam.*12\.3K/);
  assert.equal(byClass(matched(), "yly-channel-avatar").props.src, "/api/plugins/lzc-movie-youtube/serve/img?url=" + encodeURIComponent(channel.avatar));
  await button(matched(), "订阅").props.onClick();
  await waitForRender();
  assert.deepEqual(extension.requests("toggleSubscription"), [channel]);
  assert.equal(button(matched(), "已订阅").props["aria-pressed"], true);
  await button(matched(), "已订阅").props.onClick();
  await waitForRender();
  assert.equal(button(matched(), "订阅").props["aria-pressed"], false);
  await button(matched(), "查看频道").props.onClick();
  assert.equal(searchInput(page).props.value, "");
  assert.deepEqual(extension.requests("listFeed").at(-1), {
    tab: "channels", subFilter: channel.channelId, keyword: "", page: 1, pageSize: 24, cursor: "", forceRefresh: false,
  });

  for (const keyword of [
    "https://youtu.be/example0123",
    "https://www.youtube.com/shorts/example0123",
    "https://www.youtube.com/@planetcam",
    "@planetcam",
    "https://www.youtube.com/playlist?list=PL-example",
  ]) {
    await submit(page, keyword);
    assert.equal(extension.requests("listFeed").at(-1).keyword, keyword);
  }
  const count = extension.requests("listFeed").length;
  t.mock.timers.tick(300);
  assert.equal(extension.requests("listFeed").length, count);
  await byClass(page.render(), "yly-search-clear").props.onClick();
  assert.equal(extension.requests("listFeed").at(-1).keyword, "");
});

test("a matched channel outside local subscriptions can fall back to the channel URL and paginate", async (t) => {
  const url = "https://www.youtube.com/channel/" + channel.channelId;
  const extension = host(t, { actions: {
    listFeed: ({ keyword, page }) => {
      if (keyword === "星球") return feed({ matchedChannels: [channel] });
      if (keyword === url) return feed({ items: [video(page + 1)], hasMore: page === 1, nextCursor: "uploads" });
      return feed({ activeSubFilter: "all" });
    },
  } });
  const page = mountPage(t, extension, useDom(t));
  await page.mounted;
  await submit(page, "星球");
  await button(page.render(), "查看频道").props.onClick();
  assert.equal(extension.requests("listFeed").at(-1).keyword, url);
  assert.equal(searchInput(page).props.value, "");
  assert.equal(button(page.render(), channel.name).props["aria-pressed"], true);
  assert.equal(byClass(page.render(), "yly-matched-channels"), undefined);
  await dialogButton(page.render(), "加载更多").props.onClick();
  assert.deepEqual(extension.requests("listFeed").slice(-2).map(({ page, keyword, cursor }) => [page, keyword, cursor]), [
    [1, url, ""], [2, url, "uploads"],
  ]);
  assert.deepEqual(cardNodes(page.render()).map(({ props }) => props.item.videoId), [video(2).videoId, video(3).videoId]);
});

test("refresh keeps its label and fixed width while busy, and the page adds no settings controls", async (t) => {
  const dom = useDom(t);
  let finish;
  const extension = host(t, { actions: {
    listFeed: ({ forceRefresh }) => forceRefresh ? new Promise((resolve) => { finish = resolve; }) : feed(),
  } });
  const page = mountPage(t, extension, dom);
  await page.mounted;
  const refresh = () => byClass(byClass(page.render(), "yly-row-right"), "yly-pill-action");
  const icon = refresh().children[0].props.class;
  assert.equal(text(refresh()), "刷新");
  assert.equal(refresh().props.disabled, false);
  const pending = refresh().props.onClick();
  assert.equal(text(refresh()), "刷新");
  assert.equal(refresh().children[0].props.class, icon);
  assert.equal(refresh().props.disabled, true);
  assert.equal(extension.requests("listFeed").at(-1).forceRefresh, true);
  assert.doesNotMatch(text(page.render()), /刷新中/);
  finish(feed());
  await pending;
  assert.equal(refresh().props.disabled, false);
  assert.match(css, /\.yly-pill-action\s*\{[^}]*width:\s*86px/);
  assert.match(css, /\.yly-pill-action:disabled\s*\{[^}]*opacity:\s*0\.45/);
  assert.match(css, /\.yly-row-right\s*\{[^}]*margin-left:\s*auto/);
  assert.match(css, /\.yly-search-pill\s*\{[^}]*height:\s*32px;[^}]*background:\s*var\(--page-secondary\)/);
  const pageNodes = nodes(page.render());
  assert.deepEqual(pageNodes.filter(({ type }) => type === "input").map(({ props }) => props.type), ["text"]);
  assert.equal(pageNodes.some(({ type }) => ["Select", "Textarea", "FormItem"].includes(type?.name)), false);
});

test("the empty state opens the subscription dialog and can switch to Explore", async (t) => {
  const extension = host(t, { actions: { listFeed: () => feed({ items: [] }) } });
  const page = mountPage(t, extension, useDom(t));
  await page.mounted;
  assert.equal(component(page.render(), "EmptyState").props.title, "还没有订阅频道");
  const empty = byClass(page.render(), "yly-feed-empty");
  dialogButton(empty, "导入订阅").props.onClick();
  assert.equal(extension.dialogs[0].title, "订阅管理与批量导入");
  await dialogButton(empty, "探索发现").props.onClick();
  assert.equal(extension.requests("listFeed").at(-1).tab, "explore");
  assert.equal(byClass(page.render(), "yly-feed-empty"), undefined);
});

test("the subscription manager imports pasted Takeout CSV and local OPML, reloads, unsubscribes and opens channel uploads", async (t) => {
  const saved = new Map();
  const first = channel;
  const second = subscribedChannels[0];
  const csv = "\uFEFFChannel Id,Channel Url,Channel Title\r\n" + first.channelId + ",https://youtube.com/@planetcam,星球相机\r\n";
  const opml = '<opml><body><outline xmlUrl="https://www.youtube.com/feeds/videos.xml?channel_id=' + second.channelId + '"/></body></opml>';
  const extension = host(t, { actions: {
    listSubscriptions: () => ({ items: [...saved.values()] }),
    listFeed: ({ subFilter }) => feed({ activeSubFilter: subFilter, subsCount: saved.size, items: saved.size ? [video(1)] : [] }),
    importSubscriptions({ text }) {
      const entry = text === csv ? first : second;
      const exists = saved.has(entry.channelId);
      saved.set(entry.channelId, entry);
      return { ok: true, added: Number(!exists), existing: Number(exists), failed: Number(text === opml), total: saved.size, items: [...saved.values()] };
    },
    toggleSubscription({ channelId }) {
      saved.delete(channelId);
      return { subscribed: false, count: saved.size, items: [...saved.values()] };
    },
  } });
  const page = mountPage(t, extension, useDom(t));
  await page.mounted;
  const actions = extension.result.page.toolbarActions;
  actions.value[0].onClick();
  actions.value[0].onClick();
  assert.equal(extension.dialogs.length, 1);
  const entry = extension.dialogs[0];
  assert.equal(entry.component.name, "ImportSubsDialog");
  const render = await mountDialog(t, entry);
  assert.deepEqual(extension.requests("listSubscriptions"), [undefined]);
  assert.equal(dialogButton(render(), "开始导入").props.disabled, true);
  component(render(), "Textarea").props["onUpdate:modelValue"](csv);
  await dialogButton(render(), "开始导入").props.onClick();
  await waitForRender();
  assert.deepEqual(extension.requests("importSubscriptions"), [{ text: csv }]);
  assert.match(text(render()), /新增 1 · 已存在 0 · 失败 0/);
  assert.equal(actions.value[0].label, "订阅管理 (1)");
  assert.equal(extension.requests("listFeed").length, 2);

  const input = nodes(render()).find(({ type }) => type === "input");
  assert.equal(input.props.accept, ".csv,.opml,.xml,.txt");
  let openedFile = false;
  input.props.ref.value = { click() { openedFile = true; } };
  dialogButton(render(), "选择文件").props.onClick();
  assert.equal(openedFile, true);
  const target = { files: [{ text: async () => opml }], value: "subscriptions.opml" };
  await input.props.onChange({ target });
  assert.equal(target.value, "");
  assert.equal(component(render(), "Textarea").props.modelValue, opml);
  await dialogButton(render(), "开始导入").props.onClick();
  component(render(), "Textarea").props["onUpdate:modelValue"](opml);
  await dialogButton(render(), "开始导入").props.onClick();
  await waitForRender();
  assert.deepEqual(extension.requests("importSubscriptions").slice(1), [{ text: opml }, { text: opml }]);
  assert.match(text(render()), /新增 0 · 已存在 1 · 失败 1/);
  assert.equal(extension.requests("listFeed").length, 4);

  let rows = nodes(render()).filter((node) => hasClass(node, "yly-subscription-row"));
  assert.equal(rows.length, 2);
  await button(rows[1], "取消订阅").props.onClick();
  await waitForRender();
  assert.deepEqual(extension.requests("toggleSubscription"), [second]);
  assert.equal(extension.requests("listFeed").length, 5);
  rows = nodes(render()).filter((node) => hasClass(node, "yly-subscription-row"));
  assert.equal(rows.length, 1);
  await byClass(rows[0], "yly-channel-profile").props.onClick();
  assert.equal(entry.closed, true);
  const request = extension.requests("listFeed").at(-1);
  assert.deepEqual([request.tab, request.subFilter, request.keyword], ["channels", first.channelId, ""]);
});

test("intersection and passive scroll page the real scrolling container with request and item deduplication", async (t) => {
  const dom = useDom(t);
  let finishSecond;
  const extension = host(t, { actions: {
    listFeed: ({ page }) => {
      if (page === 1) return feed({ items: [video(1), { ...video(1), id: "another-row" }], hasMore: true, nextCursor: "first" });
      if (page === 2) return new Promise((resolve) => { finishSecond = resolve; });
      return feed({ items: [video(2), video(3)] });
    },
  } });
  const page = mountPage(t, extension, dom);
  await page.mounted;
  page.render();
  const observer = dom.observers.at(-1);
  const listener = dom.listeners.get("scroll");
  assert.deepEqual(observer.options, { root: dom.scroller, rootMargin: "320px 0px" });
  assert.equal(observer.target, dom.sentinelElement);
  assert.deepEqual(listener.options, { passive: true });
  observer.callback([{ isIntersecting: false }]);
  assert.equal(extension.requests("listFeed").length, 1);
  observer.callback([{ isIntersecting: true }]);
  dom.scroller.scrollTop = 1800;
  listener.fn();
  observer.callback([{ isIntersecting: true }]);
  assert.equal(extension.requests("listFeed").length, 2);
  finishSecond(feed({ items: [video(1), video(2), video(2)], hasMore: true, nextCursor: "second" }));
  await waitForRender();
  listener.fn();
  await waitForRender();
  assert.deepEqual(extension.requests("listFeed").map(({ page, cursor }) => [page, cursor]), [[1, ""], [2, "first"], [3, "second"]]);
  assert.deepEqual(cardNodes(page.render()).map((node) => node.props.item.videoId), [1, 2, 3].map((id) => video(id).videoId));
  page.unmount();
  assert.equal(dom.listeners.has("scroll"), false);
  assert.equal(observer.target, null);
});

test("an obsolete append cannot overwrite results from a newer tab", async (t) => {
  const dom = useDom(t);
  let finish;
  const extension = host(t, { actions: {
    listFeed: ({ tab, page }) => tab === "explore" ? feed({ items: [video(4)] }) :
      page === 1 ? feed({ hasMore: true }) : new Promise((resolve) => { finish = resolve; }),
  } });
  const page = mountPage(t, extension, dom);
  await page.mounted;
  page.render();
  dom.observers.at(-1).callback([{ isIntersecting: true }]);
  await button(page.render(), "探索发现").props.onClick();
  finish(feed({ items: [video(2)], hasMore: true, nextCursor: "obsolete" }));
  await waitForRender();
  assert.equal(button(page.render(), "探索发现").props["aria-pressed"], true);
  assert.deepEqual(cardNodes(page.render()).map(({ props }) => props.item), [video(4)]);
  assert.equal(extension.requests("listFeed").length, 3);
});

test("underfilled viewports top up exactly two pages automatically and keep manual loading available", async (t) => {
  const dom = useDom(t);
  dom.scroller.scrollHeight = dom.scroller.clientHeight;
  const extension = host(t, { actions: {
    listFeed: ({ page }) => feed({ items: page < 3 ? [] : [video(page)], hasMore: true }),
  } });
  const page = mountPage(t, extension, dom);
  await page.mounted;
  page.render();
  dom.observers.at(-1).callback([{ isIntersecting: true }]);
  dom.listeners.get("scroll").fn();
  await waitForRender();
  assert.deepEqual(extension.requests("listFeed").map(({ page }) => page), [1, 2, 3]);
  await dialogButton(page.render(), "加载更多").props.onClick();
  assert.equal(extension.requests("listFeed").at(-1).page, 4);
});

test("KeepAlive reads current settings on activation and retries empty snapshots even with refresh disabled", async (t) => {
  const dom = useDom(t);
  let items = [video(1)];
  const extension = host(t, { settings: { defaultTab: "explore" }, actions: { listFeed: () => feed({ items }) } });
  const page = mountPage(t, extension, dom);
  await page.mounted;
  assert.equal(extension.requests("listFeed")[0].tab, "explore");
  const mutation = dom.mutations[0];
  assert.equal(mutation.target, dom.stack);
  assert.deepEqual(mutation.options.attributeFilter, ["class", "aria-hidden"]);

  page.deactivated[0]();
  await page.activated[0]();
  assert.equal(extension.settingsReads, 2);
  assert.equal(extension.requests("listFeed").length, 1);

  items = [];
  extension.prefs.refreshOnOpen = true;
  dom.stack.ariaHidden = true;
  mutation.callback();
  dom.stack.ariaHidden = false;
  mutation.callback();
  await waitForRender();
  assert.equal(extension.settingsReads, 3);
  assert.equal(extension.requests("listFeed").at(-1).forceRefresh, true);
  assert.equal(cardNodes(page.render()).length, 0);

  extension.prefs.refreshOnOpen = false;
  page.deactivated[0]();
  await page.activated[0]();
  assert.equal(extension.requests("listFeed").length, 3);
  assert.equal(extension.requests("listFeed").at(-1).forceRefresh, false);

  page.unmount();
  items = [video(5)];
  const restored = mountPage(t, extension, dom);
  await restored.mounted;
  assert.equal(extension.requests("listFeed").length, 4);
  assert.deepEqual(cardNodes(restored.render()).map(({ props }) => props.item), [video(5)]);
});

test("cards proxy covers and pass absolute playback URLs, 30 entries, and live progress without headers", async (t) => {
  const dom = useDom(t);
  const items = Array.from({ length: 32 }, (_, index) => video(index + 1));
  const selected = items[30];
  const extension = host(t, { actions: {
    listFeed: ({ page }) => page === 1 ? feed({ items: items.slice(0, 24), hasMore: true }) : feed({ items: items.slice(24) }),
    preparePlay: () => ({ ok: true, items: [
      { id: "ignored", url: "file:///stream" },
      { id: "prior", videoId: items[0].videoId, title: items[0].title, url: "/stream/prior", logo: "/image/prior", isLive: true },
      {
        id: "selected", videoId: selected.videoId, title: selected.title, url: "/plugins/youtube/master?sig=1", logo: "//img.example/selected",
        headers: { Referer: "test-only" }, duration: 100, startTime: 20, isLive: false,
      },
    ], startIndex: 2 }),
  } });
  const page = mountPage(t, extension, dom);
  await page.mounted;
  await dialogButton(page.render(), "加载更多").props.onClick();
  const render = cardRender(cardNodes(page.render())[30]);
  const tile = () => component(render(), "TileCard");
  assert.equal(tile().props.imageUrl, "/api/plugins/lzc-movie-youtube/serve/img?url=" + encodeURIComponent(selected.cover));
  assert.equal(tile().props.imageFit, "cover");
  assert.equal(tile().props.playable, true);
  assert.equal(tile().props.meta, "12:35");
  assert.equal(tile().props.subtitle, [channel.name, selected.viewsText, selected.publishedText].join(" · "));
  assert.match(css, /\.yly-video-card[^{}]+\{[^{}]*aspect-ratio:\s*16\s*\/\s*9/);
  await tile().props.onClick();

  assert.deepEqual(extension.requests("preparePlay"), [{ videoId: selected.videoId, playlist: items.slice(0, 30).map(playlistEntry) }]);
  const [request] = extension.playback;
  assert.equal(request.startIndex, 1);
  assert.deepEqual(request.items, [
    { id: "prior", title: items[0].title, url: "https://movie.example/stream/prior", logo: "https://movie.example/image/prior", isLive: true, startTime: undefined, duration: undefined },
    {
      id: "selected", title: selected.title, url: "https://movie.example/plugins/youtube/master?sig=1",
      logo: "https://img.example/selected",
      isLive: false, startTime: 20, duration: 100,
    },
  ]);
  assert.equal(Object.hasOwn(request, "headers"), false);
  assert.equal(request.items.some((item) => Object.hasOwn(item, "headers")), false);
  await request.onProgress({ itemId: "selected", positionSec: 45, durationSec: 100, trigger: "interval" });
  assert.deepEqual(extension.requests("reportProgress"), [{
    itemId: "selected", videoId: selected.videoId, positionSec: 45, durationSec: 100, trigger: "interval",
  }]);
  assert.equal(byClass(render(), "yly-video-progress").children[0].props.style.width, "45%");
  await request.onProgress({ itemId: "selected", positionSec: 100, durationSec: 100, trigger: "close" });
  assert.equal(byClass(render(), "yly-video-progress").props["aria-valuetext"], "已完成");
});

test("details proxy artwork, select an episode and send quality, codec, language and subtitle overrides", async (t) => {
  const main = { ...video(1), playlistId: "PLsky" };
  const next = video(2);
  const extension = host(t, { actions: {
    listFeed: () => feed({ items: [main] }),
    inspectVideo: () => ({
      ...main, ok: true, description: "望远镜拍摄记录",
      qualities: [{ height: 2160, label: "2160p", codecs: ["av1"] }, { height: 1080, label: "1080p", codecs: ["avc", "av1"] }],
      audioTracks: [{ id: "original", lang: "en", label: "English", isDefault: true }, { id: "dubbing", lang: "ja", label: "日本語" }],
      subtitles: [{ id: ".en", lang: "en", label: "English", isAuto: false }, { id: "a.zh", lang: "zh", label: "中文", isAuto: true }],
      aiSubtitleEnabled: true, aiSubtitleConfigured: true,
      playlist: { id: "PLsky", title: "星空教程", items: [main, next] },
    }),
    preparePlay: ({ videoId }) => ({ ok: true, items: [{ videoId, url: "/stream" }], startIndex: 0 }),
  } });
  const page = mountPage(t, extension, useDom(t));
  await page.mounted;
  const card = cardRender(component(page.render(), "YlyVideoCard"));
  button(card(), "···").props.onClick(clickEvent());
  const entry = extension.dialogs[0];
  assert.equal(entry.title, "视频详情与播放选项");
  const render = await mountDialog(t, entry);
  assert.deepEqual(extension.requests("inspectVideo"), [{ videoId: main.videoId, playlistId: "PLsky" }]);
  assert.match(text(render()), /AI 双语字幕已启用.*望远镜拍摄记录.*星空教程/);
  assert.equal(byClass(render(), "yly-video-thumb").props.src, "/api/plugins/lzc-movie-youtube/serve/img?url=" + encodeURIComponent(main.cover));
  assert.equal(byClass(render(), "yly-channel-avatar").props.src, "/api/plugins/lzc-movie-youtube/serve/img?url=" + encodeURIComponent(channel.avatar));
  await button(render(), "订阅").props.onClick();
  assert.equal(button(render(), "已订阅").props["aria-pressed"], true);

  const selects = () => Object.fromEntries(nodes(render())
    .filter((node) => node.type?.name === "Select").map((node) => [node.props["aria-label"], node.props]));
  selects()["清晰度"]["onUpdate:modelValue"]("1080");
  selects()["编码"]["onUpdate:modelValue"]("avc");
  selects()["清晰度"]["onUpdate:modelValue"]("2160");
  assert.equal(selects()["编码"].modelValue, "");
  selects()["编码"]["onUpdate:modelValue"]("av1");
  selects()["音轨语言"]["onUpdate:modelValue"]("ja");
  assert.deepEqual(selects()["默认字幕"].options.map(({ value }) => value), ["", "off", ".en", "a.zh", "ai"]);
  for (const [index, subtitleId] of [".en", "ai"].entries()) {
    selects()["默认字幕"]["onUpdate:modelValue"](subtitleId);
    const episodes = () => nodes(render()).filter((node) => hasClass(node, "yly-episode"));
    episodes()[index].props.onClick();
    assert.equal(episodes()[index].props["aria-pressed"], true);
    await dialogButton(render(), "从该集播放").props.onClick();
    assert.deepEqual(extension.requests("preparePlay").at(-1), {
      videoId: [main, next][index].videoId, playlistId: "PLsky", playlist: [main, next].map(playlistEntry),
      quality: 2160, codec: "av1", audioLang: "ja", subtitleId,
    });
  }
  assert.equal(entry.closed, true);
});

test("detail exposes missing AI configuration and hides single-language audio; live cards fall back to raw artwork", async (t) => {
  const live = { ...video(1), isLive: true, progressSec: 10 };
  const extension = host(t, { proxy: false, lang: "en", actions: {
    listFeed: () => feed({ items: [live], notice: "部分频道投稿暂时无法获取，请稍后刷新" }),
    inspectVideo: () => ({
      ...live, ok: true, aiSubtitleEnabled: true, aiSubtitleConfigured: false,
      audioTracks: [{ id: "original", lang: "en", label: "English", isDefault: true }],
    }),
  } });
  const page = mountPage(t, extension, useDom(t));
  await page.mounted;
  assert.match(text(page.render()), /Some channel uploads are unavailable/);
  const renderCard = cardRender(component(page.render(), "YlyVideoCard"));
  assert.equal(component(renderCard(), "TileCard").props.imageUrl, live.cover);
  assert.equal(component(renderCard(), "TileCard").props.meta, "Live");
  assert.equal(byClass(renderCard(), "yly-video-progress"), undefined);
  button(renderCard(), "···").props.onClick(clickEvent());
  const render = await mountDialog(t, extension.dialogs[0]);
  assert.match(text(render()), /Configure the AI subtitle API in plugin settings/);
  const selects = nodes(render()).filter((node) => node.type?.name === "Select");
  assert.equal(selects.some((node) => node.props["aria-label"] === "Audio language"), false);
  assert.deepEqual(selects.find((node) => node.props["aria-label"] === "Default subtitles").props.options.map(({ value }) => value), ["", "off"]);
});

test("long playlists load additional episodes and can start an episode beyond the initial playback queue", async (t) => {
  const episodes = Array.from({ length: 150 }, (_, index) => video(index + 1));
  const extension = host(t, { actions: {
    listFeed: ({ page, keyword }) => keyword
      ? feed({ items: episodes.slice((page - 1) * 50, page * 50), nextCursor: page === 2 ? "third" : "" })
      : feed({ items: [{ ...episodes[0], playlistId: "PL-long" }] }),
    inspectVideo: () => ({
      ...episodes[0], ok: true, playlist: { id: "PL-long", items: episodes.slice(0, 50), nextCursor: "second" },
    }),
    preparePlay: ({ videoId }) => ({ ok: true, items: [{ videoId, url: "/stream" }] }),
  } });
  const page = mountPage(t, extension, useDom(t));
  await page.mounted;
  button(cardRender(component(page.render(), "YlyVideoCard"))(), "···").props.onClick(clickEvent());
  const render = await mountDialog(t, extension.dialogs[0]);
  await dialogButton(render(), "加载更多").props.onClick();
  await dialogButton(render(), "加载更多").props.onClick();
  assert.deepEqual(extension.requests("listFeed").slice(1).map(({ keyword, page, pageSize, cursor }) => [keyword, page, pageSize, cursor]), [
    ["https://www.youtube.com/playlist?list=PL-long", 2, 50, "second"],
    ["https://www.youtube.com/playlist?list=PL-long", 3, 50, "third"],
  ]);
  const choices = nodes(render()).filter((node) => hasClass(node, "yly-episode"));
  assert.equal(choices.length, 150);
  choices[139].props.onClick();
  await dialogButton(render(), "从该集播放").props.onClick();
  assert.deepEqual(extension.requests("preparePlay"), [{
    videoId: episodes[139].videoId, playlistId: "PL-long", playlist: episodes.slice(50).map(playlistEntry),
  }]);
});

test("RSS updates show elapsed progress when duration is unknown and translate feed notices", async (t) => {
  const extension = host(t, { lang: "en", actions: {
    listFeed: () => feed({
      items: [{ ...video(1), duration: 0, durationText: "", progressSec: 85 }],
      notice: "2 个频道的 RSS 暂不可用",
    }),
  } });
  const page = mountPage(t, extension, useDom(t));
  await page.mounted;
  assert.match(text(page.render()), /RSS is unavailable for 2 channels/);
  const render = cardRender(component(page.render(), "YlyVideoCard"));
  const progress = byClass(render(), "yly-video-progress-indeterminate");
  assert.equal(progress.props["aria-valuenow"], undefined);
  assert.equal(progress.props["aria-valuetext"], "Watched 1:25");
});

test("home section and global search delegate and retain independent playback queues and cursors", async (t) => {
  useDom(t);
  const home = [video(1), video(2)];
  const more = [video(3), video(4)];
  const results = [video(5), video(6)];
  const extension = host(t, { actions: {
    homeVideos: () => ({ items: home }),
    listFeed: ({ page }) => feed({ items: [more[page - 1]], hasMore: page === 1, nextCursor: page === 1 ? "updates-cursor" : "" }),
    searchVideos: ({ page }) => feed({ items: [results[page - 1]], hasMore: page === 1, nextCursor: page === 1 ? "search-cursor" : "" }),
    preparePlay: ({ videoId }) => ({ ok: true, items: [{ videoId, url: "/stream" }] }),
  } });
  const [row] = extension.result.homeSections;
  const { morePage } = row;
  const [search] = extension.result.searchSections;
  assert.deepEqual([row.id, row.layout, row.defaultOrder, morePage.layout], ["yt-updates", "tile-row", 26, "tile-grid"]);
  assert.deepEqual([search.id, search.layout, search.showInAll], ["yt-search", "tile-grid", true]);
  assert.deepEqual(await row.load(), home);
  assert.deepEqual(extension.requests("homeVideos"), [{ limit: 12 }]);
  assert.equal((await morePage.load({ page: 1, pageSize: 24 })).hasMore, true);
  assert.deepEqual((await morePage.load({ page: 2, pageSize: 24 })).items, [more[1]]);
  assert.deepEqual(extension.requests("listFeed").map(({ tab, cursor }) => [tab, cursor]), [["updates", ""], ["updates", "updates-cursor"]]);
  const link = "https://www.youtube.com/playlist?list=PLsky";
  assert.equal((await search.search({ keyword: link, page: 1, pageSize: 20 })).hasMore, true);
  assert.deepEqual((await search.search({ keyword: link, page: 2, pageSize: 20 })).items, [results[1]]);
  assert.deepEqual(extension.requests("searchVideos"), [
    { keyword: link, page: 1, pageSize: 20, cursor: "" },
    { keyword: link, page: 2, pageSize: 20, cursor: "search-cursor" },
  ]);
  for (const [section, items] of [[row, home], [morePage, more], [search, results]]) {
    const { render } = setup(section.itemComponent, { item: items[1] });
    const card = cardRender(component(render(), "YlyVideoCard"));
    await component(card(), "TileCard").props.onPlay();
    assert.deepEqual(extension.requests("preparePlay").at(-1), { videoId: items[1].videoId, playlist: items.map(playlistEntry) });
  }
  await search.search({ keyword: "天文", page: 1, pageSize: 20 });
  assert.deepEqual(extension.requests("searchVideos").at(-1), { keyword: "天文", page: 1, pageSize: 20, cursor: "" });
});
