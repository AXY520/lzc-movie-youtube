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
  { value: "slowtv", label: "实景慢直播" },
];
const libraryFilters = [
  { value: "watchlater", label: "稍后观看" },
  { value: "history", label: "观看历史" },
  { value: "liked", label: "赞过的视频" },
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
  hasMore: false, nextCursor: "", notice: "", loggedIn: false, ...fields,
});
const signedOut = { loggedIn: false, name: "", handle: "", avatar: "", updatedAt: 0 };
const signedIn = { loggedIn: true, name: "星球观测员", handle: "@observer", avatar: channel.avatar, updatedAt: 1 };

function host(t, { settings = {}, lang = "zh", actions = {}, proxy = true } = {}) {
  const calls = [];
  const playback = [];
  const dialogs = [];
  const errors = [];
  const successes = [];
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
    authStatus: () => signedOut,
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
      toast: { error: (error) => errors.push(error), success: (notice) => successes.push(notice) },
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
    result, playback, dialogs, errors, successes, prefs, translations, proxied,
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
  assert.deepEqual(result.page.toolbarActions.value.map(({ label }) => label), ["Sign in", "Import subscriptions"]);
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
    for (const tab of ["home", "updates", "channels", "library", "explore"]) {
      assert.equal(bundle[`settings.defaultTab.options.${tab}`], bundle[tab]);
    }
    assert.equal(Object.keys(bundle).some((key) => key.startsWith("settings.youtubeCookie.")), false);
  }
});

test("channel pills switch feed tabs and the mobile subfilter folds only when there are more than four options", async (t) => {
  const dom = useDom(t);
  const extension = host(t, { actions: {
    listFeed: ({ tab, subFilter }) => feed({
      subFilters: tab === "explore" ? categories : tab === "channels" ? channelFilters : tab === "library" ? libraryFilters : [],
      activeSubFilter: subFilter || (tab === "channels" ? "all" : tab === "explore" ? "music" : ""),
      subsCount: subscribedChannels.length,
    }),
  } });
  const page = mountPage(t, extension, dom, true);
  await page.mounted;
  const mainPills = byClass(page.render(), "yly-filter-left");
  assert.deepEqual(nodes(mainPills).filter((node) => node.type === "button").map(text),
    ["推荐首页", "订阅更新", "订阅频道", "我的片单", "探索发现"]);
  assert.equal(button(mainPills, "订阅更新").props["aria-pressed"], true);
  await button(page.render(), "推荐首页").props.onClick();
  assert.equal(button(page.render(), "推荐首页").props["aria-pressed"], true);
  assert.equal(byClass(page.render(), "yly-subfilter-row"), undefined);
  await button(page.render(), "订阅频道").props.onClick();
  const select = component(byClass(page.render(), "yly-subfilter-row"), "Select");
  assert.equal(select.props.modelValue, "all");
  assert.deepEqual(select.props.options.map(({ label }) => label), ["全部订阅", ...subscribedChannels.map(({ name }) => name)]);
  dom.scroller.scrollTop = 120;
  await select.props["onUpdate:modelValue"](subscribedChannels[3].channelId);
  assert.equal(dom.scroller.scrollTop, 0);
  assert.equal(extension.requests("listFeed").at(-1).subFilter, subscribedChannels[3].channelId);
  await button(page.render(), "我的片单").props.onClick();
  const library = () => byClass(page.render(), "yly-subfilter-row");
  assert.deepEqual(nodes(library()).filter((node) => node.type === "button").map(text), libraryFilters.map(({ label }) => label));
  assert.equal(button(library(), "稍后观看").props["aria-pressed"], true);
  for (const { value, label } of [libraryFilters[1], libraryFilters[2], libraryFilters[0]]) {
    await button(library(), label).props.onClick();
    assert.equal(button(library(), label).props["aria-pressed"], true);
    assert.equal(extension.requests("listFeed").at(-1).subFilter, value);
  }
  await button(page.render(), "探索发现").props.onClick();
  const exploreSelect = component(byClass(page.render(), "yly-subfilter-row"), "Select");
  assert.deepEqual(exploreSelect.props.options, categories);
  assert.equal(exploreSelect.props.modelValue, "music");
  await exploreSelect.props["onUpdate:modelValue"]("live");
  assert.equal(extension.requests("listFeed").at(-1).subFilter, "live");
  await button(page.render(), "订阅更新").props.onClick();
  assert.equal(byClass(page.render(), "yly-subfilter-row"), undefined);
  assert.deepEqual(extension.requests("listFeed").map(({ tab }) => tab),
    ["updates", "home", "channels", "channels", "library", "library", "library", "library", "explore", "explore", "updates"]);
  assert.equal(extension.result.page.toolbarActions.value[1].label, "订阅管理 (4)");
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

test("the signed-out Updates empty state opens account and subscription import, while local updates stay browsable", async (t) => {
  let imported = false;
  const extension = host(t, { actions: {
    listFeed: ({ tab }) => feed({ items: imported && tab === "updates" ? [video(1)] : [], subsCount: Number(imported) }),
  } });
  const page = mountPage(t, extension, useDom(t));
  await page.mounted;
  assert.equal(component(page.render(), "EmptyState").props.title, "还没有订阅频道");
  const empty = byClass(page.render(), "yly-feed-empty");
  assert.equal(dialogButton(empty, "登录 YouTube 账号").props.variant, "primary");
  dialogButton(empty, "登录 YouTube 账号").props.onClick();
  assert.equal(extension.dialogs[0].component.name, "AccountDialog");
  await mountDialog(t, extension.dialogs[0]);
  extension.dialogs[0].close();
  dialogButton(empty, "导入订阅").props.onClick();
  assert.equal(extension.dialogs[1].title, "订阅管理与批量导入");
  imported = true;
  await byClass(page.render(), "yly-pill-action").props.onClick();
  assert.equal(byClass(page.render(), "yly-feed-empty"), undefined);
  assert.equal(cardNodes(page.render()).length, 1);
  assert.equal(extension.result.page.toolbarActions.value[1].label, "订阅管理 (1)");
});

test("signed-out Recommended and My Library offer account import and a way to Explore", async (t) => {
  const extension = host(t, { settings: { defaultTab: "home" }, actions: {
    listFeed: () => feed({ items: [], subsCount: 3 }),
  } });
  const page = mountPage(t, extension, useDom(t));
  await page.mounted;
  assert.equal(extension.requests("listFeed")[0].tab, "home");
  for (const [tab, hint] of [
    ["推荐首页", "登录后即可在这里查看 YouTube 为你推荐的视频。"],
    ["我的片单", "登录后即可查看稍后观看、观看历史和赞过的视频。"],
  ]) {
    await button(page.render(), tab).props.onClick();
    const empty = byClass(page.render(), "yly-feed-empty");
    assert.equal(component(empty, "EmptyState").props.text, hint);
    const login = dialogButton(empty, "登录 YouTube 账号");
    assert.equal(login.props.variant, "primary");
    login.props.onClick();
    const entry = extension.dialogs.at(-1);
    assert.equal(entry.component.name, "AccountDialog");
    const render = await mountDialog(t, entry);
    assert.equal(dialogButton(render(), "验证并登录").props.disabled, true);
    entry.close();
    await dialogButton(empty, "去探索发现").props.onClick();
    assert.equal(extension.requests("listFeed").at(-1).tab, "explore");
    assert.equal(byClass(page.render(), "yly-feed-empty"), undefined);
  }
  await button(page.render(), "我的片单").props.onClick();
  await submit(page, "missing");
  assert.equal(component(page.render(), "EmptyState").props.title, "没有找到匹配的视频");
  assert.equal(byClass(page.render(), "yly-feed-empty"), undefined);
});

test("account dialog imports a cookies.txt file, pasted JSON and cURL, reloads the selected list and signs out", async (t) => {
  let account = signedOut;
  let finishImport;
  const fixtures = [
    { text: "# Netscape HTTP Cookie File\n.youtube.com\tTRUE\t/\tTRUE\t0\tSID\tfixture", auth: signedIn },
    { text: '[{"name":"SID","value":"fixture","domain":".youtube.com"}]', auth: { ...signedIn, avatar: "", name: "", updatedAt: 2 } },
    { text: "curl 'https://www.youtube.com/' -H 'cookie: SID=fixture'", auth: { ...signedIn, avatar: "", handle: "", name: "YouTube 账号", updatedAt: 3 } },
  ];
  const extension = host(t, { settings: { defaultTab: "library" }, actions: {
    authStatus: () => account,
    listFeed: () => feed({ loggedIn: account.loggedIn, items: account.loggedIn ? [video(account.updatedAt)] : [] }),
    importCookie: ({ text }) => new Promise((resolve) => {
      assert.equal(fixtures.some((fixture) => fixture.text === text), true);
      finishImport = (auth) => {
        account = auth;
        resolve({ ok: true, auth, ...(auth.updatedAt === 1 && { notice: "YouTube 登录成功" }) });
      };
    }),
    logout() { account = signedOut; return account; },
  } });
  const page = mountPage(t, extension, useDom(t));
  await page.mounted;
  assert.deepEqual(extension.requests("authStatus"), [undefined]);
  assert.deepEqual([extension.requests("listFeed")[0].tab, extension.requests("listFeed")[0].subFilter], ["library", "watchlater"]);
  await button(page.render(), "观看历史").props.onClick();
  const actions = () => extension.result.page.toolbarActions.value;
  assert.deepEqual(actions().map(({ label, dot }) => [label, dot]), [["登录账号", undefined], ["导入订阅", undefined]]);
  for (const [index, fixture] of fixtures.entries()) {
    actions()[0].onClick();
    actions()[0].onClick();
    assert.equal(extension.dialogs.length, index + 1);
    const entry = extension.dialogs.at(-1);
    const render = await mountDialog(t, entry);
    if (index > 0) {
      const identity = byClass(render(), "yly-account-profile");
      const avatar = byClass(identity, "yly-channel-avatar");
      if (index === 1) {
        assert.match(text(identity), /星球观测员.*@observer/);
        assert.equal(avatar.props.src, "/api/plugins/lzc-movie-youtube/serve/img?url=" + encodeURIComponent(signedIn.avatar));
      } else {
        assert.equal(text(avatar), "o");
      }
      assert.match(text(render()), /已按当前微服用户独立保存/);
      dialogButton(render(), "更新 Cookie").props.onClick();
    }
    assert.match(text(render()), /Get cookies\.txt LOCALLY.*Cookie-Editor.*复制为 cURL.*无痕窗口/);
    const paste = () => component(render(), "Textarea").props;
    assert.equal(paste().modelValue, "");
    assert.equal(paste().spellcheck, false);
    if (index === 0) {
      const file = nodes(render()).find(({ type }) => type === "input");
      assert.equal(file.props.accept, ".txt,.json,.curl,.sh,*/*");
      let opened = false;
      file.props.ref.value = { click() { opened = true; } };
      dialogButton(render(), "选择 Cookie 文件").props.onClick();
      assert.equal(opened, true);
      const target = { value: "cookies.txt", files: [{ text: async () => fixture.text }] };
      await file.props.onChange({ target });
      assert.equal(target.value, "");
      assert.equal(paste().modelValue, fixture.text);
    } else {
      paste()["onUpdate:modelValue"](fixture.text);
    }
    const verify = () => dialogButton(render(), "验证并登录").props;
    assert.equal(verify().disabled, false);
    const request = verify().onClick();
    assert.equal(verify().loading, true);
    assert.equal(verify().disabled, true);
    await verify().onClick();
    assert.deepEqual(extension.requests("importCookie"), fixtures.slice(0, index + 1).map(({ text }) => ({ text })));
    finishImport(fixture.auth);
    await request;
    await waitForRender();
    assert.equal(entry.closed, true);
    assert.equal(actions()[0].label, fixture.auth.name || fixture.auth.handle || "YouTube 账号");
    assert.equal(actions()[0].dot, "success");
    assert.equal(actions()[1].label, "订阅管理 (0)");
    assert.deepEqual(extension.requests("listFeed").at(-1), {
      tab: "library", subFilter: "history", keyword: "", page: 1, pageSize: 24, cursor: "", forceRefresh: true,
    });
    assert.equal(cardNodes(page.render())[0].props.item.videoId, video(fixture.auth.updatedAt).videoId);
  }
  assert.deepEqual(extension.successes, Array(3).fill("YouTube 登录成功"));
  actions()[0].onClick();
  const entry = extension.dialogs.at(-1);
  const render = await mountDialog(t, entry);
  await dialogButton(render(), "退出登录").props.onClick();
  await waitForRender();
  assert.deepEqual(extension.requests("logout"), [undefined]);
  assert.equal(entry.closed, true);
  assert.deepEqual(actions().map(({ label, dot }) => [label, dot]), [["登录账号", undefined], ["导入订阅", undefined]]);
  assert.equal(extension.requests("listFeed").length, 6);
  assert.equal(extension.requests("listFeed").at(-1).subFilter, "history");
  assert.equal(extension.requests("listFeed").at(-1).forceRefresh, true);
  assert.equal(cardNodes(page.render()).length, 0);
  assert.equal(dialogButton(page.render(), "登录 YouTube 账号").props.disabled, undefined);
});

test("incomplete cookies keep the English dialog open and an expired feed clears the account badge", async (t) => {
  const expired = "YouTube 登录已失效，请重新导入 Cookie";
  const incomplete = "未检测到完整登录凭证，请使用扩展导出 cookies.txt / JSON 或右键网络请求「复制为 cURL」粘贴";
  const extension = host(t, { lang: "en", settings: { defaultTab: "home" }, actions: {
    authStatus: () => ({ ...signedIn, name: "YouTube 账号", handle: "" }),
    listFeed: ({ forceRefresh }) => forceRefresh
      ? feed({ items: [], loggedIn: false, notice: expired + "。2 个频道的 RSS 暂不可用" }) : feed({ loggedIn: true }),
    importCookie: () => ({ ok: false, notice: incomplete }),
  } });
  const page = mountPage(t, extension, useDom(t));
  await page.mounted;
  assert.equal(extension.result.page.toolbarActions.value[0].dot, "success");
  assert.equal(extension.result.page.toolbarActions.value[0].label, "YouTube Account");
  await byClass(page.render(), "yly-pill-action").props.onClick();
  assert.equal(extension.result.page.toolbarActions.value[0].label, "Sign in");
  assert.match(text(page.render()), /Your YouTube session has expired.*RSS is unavailable for 2 channels/);
  dialogButton(page.render(), "Sign in to YouTube").props.onClick();
  const entry = extension.dialogs.at(-1);
  const render = await mountDialog(t, entry);
  component(render(), "Textarea").props["onUpdate:modelValue"]("SID=fixture");
  await dialogButton(render(), "Verify and Sign In").props.onClick();
  assert.match(text(render()), /The sign-in cookies are incomplete/);
  assert.equal(entry.closed, false);
  assert.equal(component(render(), "Textarea").props.modelValue, "SID=fixture");
  assert.equal(extension.requests("listFeed").length, 2);
});

test("a late account check and feed started before logout cannot restore the signed-in view", async (t) => {
  let finishStatus;
  let finishFeed;
  let account = signedIn;
  let statusReads = 0;
  const extension = host(t, { settings: { defaultTab: "home" }, actions: {
    authStatus: () => ++statusReads === 1 ? account : new Promise((resolve) => { finishStatus = resolve; }),
    listFeed: ({ tab, forceRefresh }) => tab === "library" && !forceRefresh
      ? new Promise((resolve) => { finishFeed = resolve; })
      : feed({ loggedIn: account.loggedIn, items: account.loggedIn ? [video(3)] : [] }),
    logout() { account = signedOut; return account; },
  } });
  const page = mountPage(t, extension, useDom(t));
  await page.mounted;
  page.deactivated[0]();
  await page.activated[0]();
  const obsolete = button(page.render(), "我的片单").props.onClick();
  const actions = () => extension.result.page.toolbarActions.value;
  actions()[0].onClick();
  const render = await mountDialog(t, extension.dialogs.at(-1));
  await dialogButton(render(), "退出登录").props.onClick();
  await waitForRender();
  finishStatus(signedIn);
  finishFeed(feed({ loggedIn: true, items: [video(8)] }));
  await obsolete;
  await waitForRender();
  assert.equal(actions()[0].label, "登录账号");
  assert.equal(cardNodes(page.render()).length, 0);
  assert.equal(extension.requests("listFeed").at(-1).forceRefresh, true);
});

test("Watch Later removes from the card and details, refreshes on success and keeps the item on failure", async (t) => {
  const saved = [video(2), video(3)];
  let finishRemoval;
  const extension = host(t, { lang: "en", settings: { defaultTab: "library" }, actions: {
    authStatus: () => signedIn,
    listFeed: ({ subFilter }) => feed({ items: subFilter === "watchlater" ? saved : [video(1)], loggedIn: true }),
    inspectVideo: () => ({ ...video(3), ok: true }),
    removeFromWatchLater: ({ videoId }) => new Promise((resolve) => {
      finishRemoval = (ok) => {
        if (ok) saved.splice(saved.findIndex((item) => item.videoId === videoId), 1);
        resolve(ok ? { ok } : { ok, notice: "YouTube 账号操作失败，请稍后重试" });
      };
    }),
  } });
  const page = mountPage(t, extension, useDom(t));
  await page.mounted;
  const cards = () => cardNodes(page.render());
  const findRemove = (tree) => nodes(tree).find((node) => node.props["aria-label"] === "Remove from Watch Later");
  for (const filter of ["Watch History", "Liked Videos"]) {
    await button(page.render(), filter).props.onClick();
    assert.equal(findRemove(cardRender(cards()[0])()), undefined);
  }
  await button(page.render(), "Watch Later").props.onClick();
  const first = cardRender(cards()[0]);
  const remove = findRemove(first());
  assert.ok(remove);
  let stopped = false;
  const pending = remove.props.onClick({ stopPropagation() { stopped = true; } });
  assert.equal(stopped, true);
  assert.equal(findRemove(first()).props.disabled, true);
  await remove.props.onClick(clickEvent());
  assert.deepEqual(extension.requests("removeFromWatchLater"), [{ videoId: video(2).videoId }]);
  finishRemoval(true);
  await pending;
  assert.deepEqual(cards().map(({ props }) => props.item.videoId), [video(3).videoId]);
  assert.equal(extension.requests("listFeed").at(-1).forceRefresh, true);
  assert.deepEqual(extension.successes, ["Removed from Watch Later"]);

  button(cardRender(cards()[0])(), "···").props.onClick(clickEvent());
  const entry = extension.dialogs.at(-1);
  const render = await mountDialog(t, entry);
  const fromDetail = () => dialogButton(render(), "Remove from Watch Later").props.onClick();
  const failed = fromDetail();
  finishRemoval(false);
  await failed;
  assert.equal(entry.closed, false);
  assert.deepEqual(extension.errors, ["Could not remove the video from Watch Later. Try again."]);
  assert.equal(cards().length, 1);
  const retried = fromDetail();
  finishRemoval(true);
  await retried;
  assert.equal(entry.closed, true);
  assert.equal(cards().length, 0);
  assert.equal(extension.requests("listFeed").at(-1).subFilter, "watchlater");
  assert.deepEqual(extension.requests("removeFromWatchLater").slice(1), Array(2).fill({ videoId: video(3).videoId }));
});

test("all Explore categories pass continuation cursors through infinite scroll", async (t) => {
  const dom = useDom(t);
  const extension = host(t, { settings: { defaultTab: "explore" }, actions: {
    listFeed: ({ page, subFilter }) => {
      const activeSubFilter = subFilter || "music";
      return feed({
        subFilters: categories, activeSubFilter, items: [video(page)],
        hasMore: page === 1, nextCursor: page === 1 ? activeSubFilter + "-next" : "",
      });
    },
  } });
  const page = mountPage(t, extension, dom);
  await page.mounted;
  for (const { value, label } of categories) {
    await button(page.render(), label).props.onClick();
    page.render();
    dom.observers.at(-1).callback([{ isIntersecting: true }]);
    await waitForRender();
    const { tab, subFilter, page: number, cursor } = extension.requests("listFeed").at(-1);
    assert.deepEqual([tab, subFilter, number, cursor], ["explore", value, 2, value + "-next"]);
    assert.equal(cardNodes(page.render()).length, 2);
  }
});

test("Teleport appears only in unfiltered Slow TV and plays a random live card with the first 30 queue entries", async (t) => {
  const dom = useDom(t);
  const items = Array.from({ length: 32 }, (_, index) => ({ ...video(index + 1), isLive: [1, 2, 31].includes(index) }));
  let roll = 0.4;
  t.mock.method(Math, "random", () => roll);
  const extension = host(t, { settings: { defaultTab: "explore" }, actions: {
    listFeed: ({ tab, subFilter, keyword, page }) => {
      if (tab !== "explore") return feed({ activeSubFilter: "all" });
      const activeSubFilter = subFilter || "music";
      const slowTv = activeSubFilter === "slowtv" && !keyword;
      return feed({
        subFilters: categories, activeSubFilter,
        items: slowTv ? page === 1 ? items.slice(0, 24) : items.slice(24) : [video(1)],
        hasMore: slowTv && page === 1, nextCursor: slowTv && page === 1 ? "slow-next" : "",
      });
    },
    preparePlay: ({ videoId, playlist }) => ({ ok: true, startIndex: playlist.findIndex(item => item.videoId === videoId),
      items: playlist.map(item => ({ ...item, url: "/master/" + item.videoId })) }),
  } });
  const page = mountPage(t, extension, dom);
  await page.mounted;
  const teleport = () => byClass(page.render(), "yly-teleport-pills");
  for (const { label } of categories.slice(0, -1)) {
    await button(page.render(), label).props.onClick();
    assert.equal(teleport(), undefined);
  }
  await button(page.render(), "实景慢直播").props.onClick();
  await dialogButton(page.render(), "加载更多").props.onClick();
  const action = () => button(teleport(), "随机瞬移");
  assert.ok(hasClass(action(), "yly-pill"));
  await action().props.onClick();
  roll = 0;
  await action().props.onClick();
  await action().props.onClick();
  assert.deepEqual(extension.requests("preparePlay"), [items[2], items[1], items[2]].map(item => ({
    videoId: item.videoId, playlist: items.slice(0, 30).map(playlistEntry),
  })));
  assert.deepEqual(extension.playback.map(({ startIndex }) => startIndex), [2, 1, 2]);
  assert.equal(extension.playback[0].items.length, 30);
  assert.equal(extension.playback[0].items[2].isLive, true);

  await submit(page, "tokyo");
  assert.equal(teleport(), undefined);
  await byClass(page.render(), "yly-search-clear").props.onClick();
  assert.ok(teleport());
  for (const label of ["推荐首页", "订阅更新", "订阅频道", "我的片单"]) {
    await button(page.render(), label).props.onClick();
    assert.equal(teleport(), undefined);
  }
});

test("mobile Slow TV keeps Teleport beside the category Select and handles empty or failed feeds", async (t) => {
  const dom = useDom(t);
  let error = false;
  const extension = host(t, { lang: "en", settings: { defaultTab: "explore" }, actions: {
    listFeed: ({ subFilter }) => {
      if (subFilter === "slowtv" && error) throw new Error("Unavailable");
      return feed({ subFilters: categories, activeSubFilter: subFilter || "music", items: [] });
    },
  } });
  const page = mountPage(t, extension, dom, true);
  await page.mounted;
  const row = () => byClass(page.render(), "yly-subfilter-row");
  const select = () => component(row(), "Select");
  assert.deepEqual(select().props.options.map(({ label }) => label), ["Music", "Gaming", "News", "Live", "Slow TV"]);
  assert.equal(byClass(row(), "yly-teleport-pills"), undefined);
  await select().props["onUpdate:modelValue"]("slowtv");
  assert.equal(select().props.modelValue, "slowtv");
  await button(row(), "Teleport").props.onClick();
  assert.deepEqual(extension.errors, ["No live Slow TV streams are available right now"]);
  assert.deepEqual(extension.requests("preparePlay"), []);
  await select().props["onUpdate:modelValue"]("live");
  error = true;
  await select().props["onUpdate:modelValue"]("slowtv");
  assert.equal(byClass(row(), "yly-teleport-pills"), undefined);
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
  actions.value[1].onClick();
  actions.value[1].onClick();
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
  assert.equal(actions.value[1].label, "订阅管理 (1)");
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

test("scroll bursts check the latest position once per frame and cancel pending frames when hidden, deactivated or unmounted", async (t) => {
  const dom = useDom(t);
  const extension = host(t, { actions: {
    listFeed: ({ page }) => feed({ items: [video(page)], hasMore: true, nextCursor: `page-${page}` }),
  } });
  const page = mountPage(t, extension, dom);
  await page.mounted;
  page.render();

  const frames = new Map();
  const cancelled = [];
  let nextFrame = 0;
  const { requestAnimationFrame, cancelAnimationFrame } = globalThis;
  globalThis.requestAnimationFrame = (callback) => {
    const id = nextFrame++;
    frames.set(id, callback);
    return id;
  };
  globalThis.cancelAnimationFrame = (id) => {
    cancelled.push(id);
    frames.delete(id);
  };
  t.after(() => {
    if (requestAnimationFrame === undefined) delete globalThis.requestAnimationFrame;
    else globalThis.requestAnimationFrame = requestAnimationFrame;
    if (cancelAnimationFrame === undefined) delete globalThis.cancelAnimationFrame;
    else globalThis.cancelAnimationFrame = cancelAnimationFrame;
  });

  let scrollTop = 0;
  let layoutReads = 0;
  Object.defineProperty(dom.scroller, "scrollTop", {
    get() { layoutReads++; return scrollTop; },
  });
  const { fn: scroll } = dom.listeners.get("scroll");
  scroll();
  scroll();
  scrollTop = 1800;
  scroll();
  assert.equal(layoutReads, 0);
  assert.deepEqual([...frames.keys()], [0]);
  const frame = frames.get(0);
  frames.delete(0);
  frame();
  await waitForRender();
  assert.equal(layoutReads, 1);
  assert.deepEqual(extension.requests("listFeed").map(({ page }) => page), [1, 2]);

  scroll();
  dom.stack.ariaHidden = true;
  dom.mutations.at(-1).callback();
  scroll();
  assert.deepEqual(cancelled, [1]);
  assert.equal(frames.size, 0);
  dom.stack.ariaHidden = false;
  dom.mutations.at(-1).callback();
  await waitForRender();

  scroll();
  page.deactivated.forEach((hook) => hook());
  scroll();
  assert.deepEqual(cancelled, [1, 2]);
  assert.equal(frames.size, 0);
  await Promise.all(page.activated.map((hook) => hook()));

  scroll();
  assert.deepEqual([...frames.keys()], [3]);
  page.unmount();
  assert.deepEqual(cancelled, [1, 2, 3]);
  assert.equal(frames.size, 0);
  assert.equal(dom.listeners.has("scroll"), false);
  assert.equal(layoutReads, 1);
  assert.equal(extension.requests("listFeed").length, 2);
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

test("cards share compact number formatters across renders and use a separate formatter for each locale", (t) => {
  const NumberFormat = Intl.NumberFormat;
  const formatter = t.mock.method(Intl, "NumberFormat", function (locale, options) {
    return new NumberFormat(locale, options);
  });
  const en = host(t, { lang: "en" }).result.homeSections[0].itemComponent;
  const zh = host(t, { lang: "zh" }).result.homeSections[0].itemComponent;
  const item = { ...video(1), views: 123_000 };
  const english = cardRender(setup(en, { item }).render());
  const chinese = cardRender(setup(zh, { item }).render());
  const subtitle = (render) => component(render(), "TileCard").props.subtitle;
  const chineseCount = new NumberFormat("zh-CN", { notation: "compact" }).format(item.views);
  const chineseSubtitle = `${channel.name} · ${chineseCount} 次观看 · ${item.publishedText}`;
  assert.match(subtitle(english), /123K views/);
  assert.match(subtitle(english), /123K views/);
  assert.match(subtitle(cardRender(setup(en, { item: { ...video(2), views: 456_000 } }).render())), /456K views/);
  assert.equal(subtitle(chinese), chineseSubtitle);
  assert.equal(subtitle(chinese), chineseSubtitle);
  assert.match(subtitle(english), /123K views/);
  assert.deepEqual(formatter.mock.calls.map(({ arguments: args }) => args), [
    ["en", { notation: "compact" }], ["zh-CN", { notation: "compact" }],
  ]);
});

test("video cards isolate offscreen rendering and keep the keyboard outline inside the card", () => {
  const cardRule = css.match(/\.yly-video-card\s*\{([^}]+)\}/)?.[1] ?? "";
  assert.match(cardRule, /content-visibility:\s*auto;/);
  assert.match(cardRule, /contain-intrinsic-size:\s*auto 200px;/);
  assert.match(css, /\.yly-video-card > \[role="button"\]:focus-visible > :first-child\s*\{[^}]*outline-offset:\s*-2px;/);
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
  assert.equal(byClass(render(), "yly-video-thumb").props.decoding, "async");
  assert.equal(byClass(render(), "yly-channel-avatar").props.decoding, "async");
  assert.equal(byClass(render(), "yly-channel-avatar").props.loading, "lazy");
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
