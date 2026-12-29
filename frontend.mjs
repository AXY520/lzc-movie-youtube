import { computed, defineComponent, h, nextTick, onActivated, onBeforeUnmount, onDeactivated, onMounted, ref, watch } from "vue";

const zh = {
  "manifest.name": "YouTube 订阅",
  "manifest.description": "浏览 YouTube 订阅更新与频道投稿，导入订阅并播放视频、Shorts 和播放列表，支持断点续播与 AI 双语字幕。",
  "settings.defaultTab.label": "默认频道",
  "settings.defaultTab.description": "首次打开 YouTube 订阅时默认选中的频道",
  "settings.defaultTab.options.home": "推荐首页",
  "settings.defaultTab.options.updates": "订阅更新",
  "settings.defaultTab.options.channels": "订阅频道",
  "settings.defaultTab.options.library": "我的片单",
  "settings.defaultTab.options.explore": "探索发现",
  "settings.preferredQuality.label": "首选清晰度",
  "settings.preferredQuality.description": "优先使用此清晰度，实际画质取决于视频源",
  "settings.preferredQuality.options.2160": "4K 2160p",
  "settings.preferredQuality.options.1440": "2K 1440p",
  "settings.preferredQuality.options.1080": "1080p 全高清",
  "settings.preferredQuality.options.720": "720p 高清",
  "settings.preferredQuality.options.480": "480p 标清",
  "settings.preferredCodec.label": "首选编码",
  "settings.preferredCodec.description": "有多个可播放的编码时优先使用所选编码",
  "settings.preferredCodec.options.avc": "H.264 / AVC（2K 和 4K 自动使用 AV1）",
  "settings.preferredCodec.options.av1": "优先 AV1",
  "settings.subtitleMode.label": "默认字幕",
  "settings.subtitleMode.description": "选择视频播放时默认使用的字幕模式",
  "settings.subtitleMode.options.auto": "优先中文，其次英语或原文字幕",
  "settings.subtitleMode.options.original": "优先原文字幕",
  "settings.subtitleMode.options.off": "默认关闭字幕",
  "settings.enableAiSubtitle.label": "启用 AI 字幕",
  "settings.enableAiSubtitle.description": "允许播放时使用 AI 翻译字幕",
  "settings.aiApiBase.label": "AI API 地址",
  "settings.aiApiBase.description": "用于翻译字幕的 OpenAI 兼容 API 基础地址",
  "settings.aiApiKey.label": "AI API 密钥",
  "settings.aiApiKey.description": "用于调用字幕翻译 API 的密钥",
  "settings.aiModel.label": "AI 模型",
  "settings.aiModel.description": "用于翻译字幕的模型名称",
  "settings.aiTargetLang.label": "字幕目标语言",
  "settings.aiTargetLang.description": "AI 翻译字幕所使用的目标语言",
  "settings.aiTargetLang.options.zh-CN": "简体中文",
  "settings.aiTargetLang.options.zh-TW": "繁體中文",
  "settings.aiTargetLang.options.en": "English",
  "settings.aiBilingual.label": "显示双语字幕",
  "settings.aiBilingual.description": "同时保留原文和 AI 译文",
  "settings.showHomeSection.label": "在影视首页展示 YouTube 栏目",
  "settings.showHomeSection.description": "在懒猫影视首页显示「YouTube 更新」",
  "settings.refreshOnOpen.label": "每次打开自动刷新",
  "settings.refreshOnOpen.description": "进入或切回 YouTube 订阅时自动刷新当前列表",
  home: "推荐首页",
  updates: "订阅更新",
  channels: "订阅频道",
  library: "我的片单",
  explore: "探索发现",
  watchlater: "稍后观看",
  history: "观看历史",
  liked: "赞过的视频",
  playlistSection: "片单",
  homeUpdates: "YouTube 更新",
  searchSection: "YouTube 视频",
  channel: "频道",
  category: "分类",
  allSubscriptions: "全部订阅",
  music: "音乐",
  gaming: "游戏",
  news: "新闻",
  live: "直播",
  slowtv: "实景慢直播",
  teleport: "随机瞬移",
  teleportEmpty: "当前没有在线的实景慢直播",
  searchPlaceholder: "搜索视频、频道、链接或 @handle",
  clearSearch: "清空搜索",
  refresh: "刷新",
  retry: "重试",
  loadMore: "加载更多",
  allLoaded: "已加载全部",
  loadFailed: "视频加载失败",
  emptyFeed: "当前频道没有视频",
  emptySearch: "没有找到匹配的视频",
  noSubscriptions: "还没有订阅频道",
  noSubscriptionsHint: "导入已有订阅，或搜索频道并添加订阅。",
  signInTitle: "登录 YouTube 账号",
  homeSignInHint: "登录后即可在这里查看 YouTube 为你推荐的视频。",
  librarySignInHint: "登录后即可查看稍后观看、观看历史和赞过的视频。",
  updatesSignInHint: "登录可查看 YouTube 订阅更新，也可以导入本地订阅。",
  goExplore: "去探索发现",
  accountTitle: "YouTube 账号",
  accountSignIn: "登录账号",
  accountSaved: "已按当前微服用户独立保存，已解锁个性化推荐首页、官方订阅流与稍后观看。",
  cookieExtensionTitle: "用扩展导出",
  cookieExtensionHint: "用 Get cookies.txt LOCALLY 导出 cookies.txt，或在 Cookie-Editor 点「Export JSON」，然后选择文件或直接粘贴。",
  cookieCurlTitle: "从浏览器复制 cURL",
  cookieCurlHint: "在 YouTube 按 F12 → 网络并刷新页面，右键任意 youtube.com 请求，选择「复制为 cURL」，把整段粘贴到下方即可自动提取。",
  cookieIncognitoHint: "建议在无痕窗口登录复制后直接关闭窗口（勿点退出登录），有效期更长。",
  cookiePlaceholder: "粘贴 cookies.txt、Cookie-Editor JSON、完整 cURL 或原始 Cookie",
  chooseCookieFile: "选择 Cookie 文件",
  cookieFileFailed: "无法读取 Cookie 文件",
  verifyCookie: "验证并登录",
  updateCookie: "更新 Cookie",
  loginSuccess: "YouTube 登录成功",
  loginFailed: "YouTube 登录失败，请检查 Cookie 后重试",
  logout: "退出登录",
  logoutFailed: "退出登录失败，请重试",
  removeWatchLater: "移出稍后观看",
  removedWatchLater: "已移出稍后观看",
  removeWatchLaterFailed: "移出稍后观看失败，请重试",
  noticeSeparator: "。",
  viewChannel: "查看频道",
  subscribe: "订阅",
  subscribed: "已订阅",
  unsubscribe: "取消订阅",
  subscriptionFailed: "订阅操作失败",
  subscriptionsFailed: "订阅列表加载失败",
  importSubs: "导入订阅",
  manageSubs: "订阅管理 ({{count}})",
  importTitle: "订阅管理与批量导入",
  importPlaceholder: "粘贴 Google Takeout 的 subscriptions.csv、YouTube OPML XML，或每行一个 @handle、频道链接或频道 ID",
  chooseFile: "选择文件",
  fileFailed: "无法读取订阅文件",
  startImport: "开始导入",
  importFailed: "导入订阅失败",
  importResult: "新增 {{added}} · 已存在 {{existing}} · 失败 {{failed}}",
  videoDetails: "视频详情",
  detailTitle: "视频详情与播放选项",
  detailsFailed: "视频详情加载失败",
  playFailed: "播放失败",
  progressFailed: "播放进度保存失败",
  completed: "已完成",
  watched: "已看 {{percent}}%",
  watchedTime: "已看 {{time}}",
  rssUnavailable: "{{count}} 个频道的 RSS 暂不可用",
  importUnrecognized: "{{count}} 条记录无法识别或解析",
  requestFailed: "YouTube 请求失败（HTTP {{status}}）",
  playbackUnavailable: "YouTube 播放暂不可用（{{reason}}）",
  viewCount: "{{count}} 次观看",
  numberLocale: "zh-CN",
  quality: "清晰度",
  codec: "编码",
  audio: "音轨语言",
  subtitle: "默认字幕",
  useSetting: "使用插件设置",
  noSubtitle: "关闭字幕",
  autoCaption: "{{label}}（自动生成）",
  defaultAudio: "{{label}}（默认）",
  aiSubtitle: "AI 双语字幕",
  aiEnabled: "AI 双语字幕已启用",
  aiNotConfigured: "可在插件设置中配置 AI 字幕接口",
  playlist: "播放列表",
  episode: "第 {{index}} 集",
  playVideo: "播放视频",
  playEpisode: "从该集播放",
};

const en = {
  "manifest.name": "YouTube Subscriptions",
  "manifest.description": "Browse YouTube subscriptions and channel uploads, import subscriptions, and play videos, Shorts, and playlists with resume and AI bilingual subtitles.",
  "settings.defaultTab.label": "Default tab",
  "settings.defaultTab.description": "The tab selected when first opening YouTube Subscriptions",
  "settings.defaultTab.options.home": "Recommended",
  "settings.defaultTab.options.updates": "Updates",
  "settings.defaultTab.options.channels": "Subscriptions",
  "settings.defaultTab.options.library": "My Library",
  "settings.defaultTab.options.explore": "Explore",
  "settings.preferredQuality.label": "Preferred quality",
  "settings.preferredQuality.description": "Prefer this video quality when it is available",
  "settings.preferredQuality.options.2160": "4K 2160p",
  "settings.preferredQuality.options.1440": "2K 1440p",
  "settings.preferredQuality.options.1080": "1080p Full HD",
  "settings.preferredQuality.options.720": "720p HD",
  "settings.preferredQuality.options.480": "480p SD",
  "settings.preferredCodec.label": "Preferred codec",
  "settings.preferredCodec.description": "Prefer this codec when multiple playable codecs are available",
  "settings.preferredCodec.options.avc": "H.264 / AVC (AV1 for 2K and 4K)",
  "settings.preferredCodec.options.av1": "Prefer AV1",
  "settings.subtitleMode.label": "Default subtitles",
  "settings.subtitleMode.description": "Choose the default subtitle mode during playback",
  "settings.subtitleMode.options.auto": "Prefer Chinese, then English or the original language",
  "settings.subtitleMode.options.original": "Prefer the original language",
  "settings.subtitleMode.options.off": "Subtitles off by default",
  "settings.enableAiSubtitle.label": "Enable AI subtitles",
  "settings.enableAiSubtitle.description": "Allow AI-translated subtitles during playback",
  "settings.aiApiBase.label": "AI API base URL",
  "settings.aiApiBase.description": "Base URL of the OpenAI-compatible subtitle translation API",
  "settings.aiApiKey.label": "AI API key",
  "settings.aiApiKey.description": "API key used to translate subtitles",
  "settings.aiModel.label": "AI model",
  "settings.aiModel.description": "Model used to translate subtitles",
  "settings.aiTargetLang.label": "Subtitle target language",
  "settings.aiTargetLang.description": "Target language for AI subtitle translation",
  "settings.aiTargetLang.options.zh-CN": "Simplified Chinese",
  "settings.aiTargetLang.options.zh-TW": "Traditional Chinese",
  "settings.aiTargetLang.options.en": "English",
  "settings.aiBilingual.label": "Show bilingual subtitles",
  "settings.aiBilingual.description": "Show the original text alongside the AI translation",
  "settings.showHomeSection.label": "Show YouTube on Home",
  "settings.showHomeSection.description": "Show YouTube Updates on the LazyCat Movie home screen",
  "settings.refreshOnOpen.label": "Refresh on open",
  "settings.refreshOnOpen.description": "Refresh the current list when opening or returning to YouTube Subscriptions",
  home: "Recommended",
  updates: "Updates",
  channels: "Subscriptions",
  library: "My Library",
  explore: "Explore",
  watchlater: "Watch Later",
  history: "Watch History",
  liked: "Liked Videos",
  playlistSection: "Library lists",
  homeUpdates: "YouTube Updates",
  searchSection: "YouTube Videos",
  channel: "Channel",
  category: "Category",
  allSubscriptions: "All subscriptions",
  music: "Music",
  gaming: "Gaming",
  news: "News",
  live: "Live",
  slowtv: "Slow TV",
  teleport: "Teleport",
  teleportEmpty: "No live Slow TV streams are available right now",
  searchPlaceholder: "Search videos, channels, links, or @handle",
  clearSearch: "Clear search",
  refresh: "Refresh",
  retry: "Retry",
  loadMore: "Load more",
  allLoaded: "All videos loaded",
  loadFailed: "Could not load videos",
  emptyFeed: "There are no videos in this channel",
  emptySearch: "No matching videos",
  noSubscriptions: "You have no subscriptions yet",
  noSubscriptionsHint: "Import your subscriptions or search for a channel to subscribe.",
  signInTitle: "Sign in to YouTube",
  homeSignInHint: "Sign in to see videos YouTube recommends for you.",
  librarySignInHint: "Sign in to see Watch Later, Watch History, and Liked Videos.",
  updatesSignInHint: "Sign in to see your YouTube subscription feed, or import subscriptions manually.",
  goExplore: "Go to Explore",
  accountTitle: "YouTube Account",
  accountSignIn: "Sign in",
  accountSaved: "Your session is saved to your LazyCat account. You can now view personalized recommendations, your YouTube subscription feed, and Watch Later.",
  cookieExtensionTitle: "Export with an extension",
  cookieExtensionHint: "Export cookies.txt with Get cookies.txt LOCALLY, or select Export JSON in Cookie-Editor. Choose the file below or paste its contents.",
  cookieCurlTitle: "Copy as cURL from your browser",
  cookieCurlHint: "On YouTube, press F12, open Network, and reload the page. Right-click any youtube.com request, select Copy as cURL, and paste the entire command below.",
  cookieIncognitoHint: "For a longer-lasting session, sign in using an incognito window, copy the cookie, and close the window without signing out.",
  cookiePlaceholder: "Paste cookies.txt, Cookie-Editor JSON, a full cURL command, or a raw Cookie header",
  chooseCookieFile: "Choose Cookie File",
  cookieFileFailed: "Could not read the cookie file",
  verifyCookie: "Verify and Sign In",
  updateCookie: "Update Cookie",
  loginSuccess: "Signed in to YouTube",
  loginFailed: "Could not sign in to YouTube. Check the cookie and try again.",
  logout: "Sign Out",
  logoutFailed: "Could not sign out. Try again.",
  removeWatchLater: "Remove from Watch Later",
  removedWatchLater: "Removed from Watch Later",
  removeWatchLaterFailed: "Could not remove the video from Watch Later. Try again.",
  noticeSeparator: " ",
  viewChannel: "View channel",
  subscribe: "Subscribe",
  subscribed: "Subscribed",
  unsubscribe: "Unsubscribe",
  subscriptionFailed: "Could not update the subscription",
  subscriptionsFailed: "Could not load subscriptions",
  importSubs: "Import subscriptions",
  manageSubs: "Manage subscriptions ({{count}})",
  importTitle: "Manage and import subscriptions",
  importPlaceholder: "Paste subscriptions.csv from Google Takeout, YouTube OPML XML, or one @handle, channel URL, or channel ID per line",
  chooseFile: "Choose file",
  fileFailed: "Could not read the subscription file",
  startImport: "Start import",
  importFailed: "Could not import subscriptions",
  importResult: "Added {{added}} · Already subscribed {{existing}} · Failed {{failed}}",
  videoDetails: "Video details",
  detailTitle: "Video details and playback options",
  detailsFailed: "Could not load video details",
  playFailed: "Playback failed",
  progressFailed: "Could not save playback progress",
  completed: "Completed",
  watched: "{{percent}}% watched",
  watchedTime: "Watched {{time}}",
  rssUnavailable: "RSS is unavailable for {{count}} channels",
  importUnrecognized: "Could not identify or resolve {{count}} entries",
  requestFailed: "YouTube request failed (HTTP {{status}})",
  playbackUnavailable: "YouTube playback is unavailable ({{reason}})",
  viewCount: "{{count}} views",
  numberLocale: "en",
  quality: "Quality",
  codec: "Codec",
  audio: "Audio language",
  subtitle: "Default subtitles",
  useSetting: "Use plugin setting",
  noSubtitle: "Subtitles off",
  autoCaption: "{{label}} (auto-generated)",
  defaultAudio: "{{label}} (default)",
  aiSubtitle: "AI bilingual subtitles",
  aiEnabled: "AI bilingual subtitles enabled",
  aiNotConfigured: "Configure the AI subtitle API in plugin settings",
  playlist: "Playlist",
  episode: "Episode {{index}}",
  playVideo: "Play video",
  playEpisode: "Play from this episode",
};

const LOGIN_GUIDE_NOTICES = {
  home: "导入 YouTube Cookie 后可解锁个性化「推荐首页」无限流",
  library: "导入 YouTube Cookie 后可查看稍后观看、观看历史和赞过的视频",
  updates: "暂无订阅，可搜索或粘贴频道链接添加",
};
const AUTH_EXPIRED_NOTICE = "YouTube 登录已失效，请重新导入 Cookie";
const WATCH_LATER_LOGIN_NOTICE = "请先导入 YouTube Cookie 后再移除稍后观看的视频";
const ACCOUNT_ACTION_FAILED = "YouTube 账号操作失败，请稍后重试";

const BACKEND_MESSAGES = {
  "全部订阅": "All subscriptions",
  "音乐": "Music",
  "游戏": "Gaming",
  "新闻": "News",
  "直播": "Live",
  "暂无订阅": "You have no subscriptions yet",
  "暂无订阅频道": "You have no subscriptions yet",
  "部分频道投稿暂时无法获取，请稍后刷新": "Some channel uploads are unavailable. Refresh to try again.",
  "已识别频道": "Channel found",
  "已识别 YouTube 频道": "YouTube channel found",
  "已识别视频，点击即可播放": "Video found. Select it to play.",
  "已识别播放列表": "Playlist found",
  "请输入有效的 YouTube 视频链接或 ID": "Enter a valid YouTube video URL or ID",
  "请输入有效的 YouTube 频道链接、@handle 或频道 ID": "Enter a YouTube channel URL, @handle, or channel ID",
  "请输入订阅内容": "Enter subscriptions to import",
  "未找到可导入的频道": "No channels found to import",
  "YouTube 搜索暂不可用": "YouTube search is temporarily unavailable",
  "YouTube 暂不可用，请稍后重试": "YouTube is temporarily unavailable. Try again later.",
  "视频搜索暂不可用，请稍后重试": "Video search is temporarily unavailable. Try again later.",
  "暂无可播放的视频流": "No playable stream is available",
  "无法获取视频播放地址": "Could not resolve the video stream",
  "视频不可用": "This video is unavailable",
  "视频为私享视频": "This video is private",
  "AI 字幕未配置": "AI subtitles are not configured",
  "翻页已过期，请重新刷新列表": "This page has expired. Refresh the list to continue.",
  [LOGIN_GUIDE_NOTICES.updates]: "Search for a channel or paste a channel link to subscribe.",
  "找不到该 YouTube 频道": "Could not find this YouTube channel",
  "YouTube 网络请求失败，请稍后重试": "Could not connect to YouTube. Try again later.",
  "YouTube 返回了无法读取的数据": "YouTube returned unreadable data",
  "YouTube 列表暂不可用，请稍后重试": "The YouTube feed is temporarily unavailable. Try again later.",
  "YouTube 播放暂不可用": "YouTube playback is temporarily unavailable",
  "YouTube 未返回可播放的媒体流": "YouTube did not provide a playable stream",
  "YouTube 视频标识无效": "Invalid YouTube video ID",
  "YouTube 频道标识无效": "Invalid YouTube channel ID",
  "导入内容超过 1 MiB，请分批粘贴": "The import exceeds 1 MiB. Paste it in smaller batches.",
  "请粘贴 YouTube 频道、CSV 或 OPML": "Paste YouTube channels, CSV, or OPML to import",
  [AUTH_EXPIRED_NOTICE]: "Your YouTube session has expired. Import your cookies again.",
  [AUTH_EXPIRED_NOTICE + "，已切换到本地订阅"]: "Your YouTube session has expired. Import your cookies again. Showing local subscriptions.",
  "未检测到完整登录凭证，请使用扩展导出 cookies.txt / JSON 或右键网络请求「复制为 cURL」粘贴": "The sign-in cookies are incomplete. Export cookies.txt or JSON with an extension, or copy a network request as cURL and paste it here.",
  "导入内容超过 1 MiB，请仅导出 YouTube 网站的 Cookie": "The import exceeds 1 MiB. Export cookies for YouTube only.",
  [LOGIN_GUIDE_NOTICES.home]: "Import your YouTube cookies to browse personalized recommendations.",
  [LOGIN_GUIDE_NOTICES.library]: "Import your YouTube cookies to see Watch Later, Watch History, and Liked Videos.",
  "YouTube 官方订阅暂不可用，已切换到本地订阅": "Your YouTube subscription feed is unavailable. Showing local subscriptions.",
  "YouTube 官方订阅频道暂不可用": "Your YouTube subscriptions are temporarily unavailable.",
  "YouTube 搜索续页暂不可用，请稍后重试": "Could not load more YouTube search results. Try again later.",
  [ACCOUNT_ACTION_FAILED]: "Could not update your YouTube account. Try again later.",
  "无法验证 YouTube 登录，请确认网页已登录并重新导入 Cookie": "Could not verify your YouTube session. Make sure you are signed in to YouTube in your browser and import the cookies again.",
  "本次导入已取消，请重新导入 Cookie": "The import was canceled. Import your cookies again.",
  [WATCH_LATER_LOGIN_NOTICE]: "Import your YouTube cookies before removing videos from Watch Later.",
  "YouTube 登录成功": "Signed in to YouTube",
  "已移出稍后观看": "Removed from Watch Later",
  "移出稍后观看失败": "Could not remove the video from Watch Later.",
  "播放列表": "Playlist",
};

const NOTICE_PATTERNS = [
  [/^(?<count>\d+) 个频道的 RSS 暂不可用$/, "rssUnavailable"],
  [/^(?<count>\d+) 条记录无法识别或解析$/, "importUnrecognized"],
  [/^YouTube 请求失败（HTTP (?<status>\d+)）$/, "requestFailed"],
  [/^YouTube 播放暂不可用（(?<reason>.+)）$/, "playbackUnavailable"],
];

Object.assign(zh, Object.fromEntries(Object.keys(BACKEND_MESSAGES).map((message) => [message, message])));
Object.assign(en, BACKEND_MESSAGES);

const TABS = ["home", "updates", "channels", "library", "explore"];
const LIBRARY_FILTERS = ["watchlater", "history", "liked"];
const EXPLORE_FILTERS = ["music", "gaming", "news", "live", "slowtv"];
const PAGE_SIZE = 24;
const PLAYLIST_LIMIT = 30;
const EPISODE_PAGE_SIZE = 50;
const EPISODE_QUEUE_LIMIT = 100;
const SCROLL_MARGIN = 320;

function list(value) {
  return Array.isArray(value) ? value : [];
}

function defaultSubFilter(tab) {
  return tab === "library" ? LIBRARY_FILTERS[0] : "";
}

function publicAccount(status) {
  if (!status?.loggedIn) return { loggedIn: false };
  const { name, handle, avatar } = status;
  return { loggedIn: true, name: name === "YouTube 账号" ? "" : name, handle, avatar };
}

function videoKey(video) {
  return String(video.videoId || video.id || "");
}

function mergeVideos(previous, incoming) {
  const items = previous.slice();
  const seen = new Set(items.map(videoKey));
  for (const video of incoming) {
    if (!video) continue;
    const key = videoKey(video);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    items.push(video);
  }
  return items;
}

function playlistEntry({ videoId, id, title, cover, duration, isLive }) {
  return { videoId: videoId || id, title, cover, duration, isLive };
}

function toAbsoluteHttpUrl(value) {
  const input = String(value ?? "").trim();
  if (!input) return "";
  try {
    const url = new URL(input, globalThis.window?.location?.origin ?? "http://localhost");
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
}

function formatDuration(value) {
  const seconds = Math.floor(Number(value));
  if (!Number.isFinite(seconds) || seconds <= 0) return "";
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds / 60) % 60;
  const rest = String(seconds % 60).padStart(2, "0");
  return hours ? `${hours}:${String(minutes).padStart(2, "0")}:${rest}` : `${minutes}:${rest}`;
}

const compactNumberFormats = new Map();

function formatCompactNumber(value, locale) {
  let formatter = compactNumberFormats.get(locale);
  if (!formatter) {
    formatter = new Intl.NumberFormat(locale, { notation: "compact" });
    compactNumberFormats.set(locale, formatter);
  }
  return formatter.format(value);
}

function findScrollParent(element) {
  for (let parent = element?.parentElement; parent && parent !== document.body && parent !== document.documentElement; parent = parent.parentElement) {
    if (["auto", "scroll", "overlay"].includes(window.getComputedStyle(parent).overflowY)) return parent;
  }
  return null;
}

function scrollPills(event) {
  const element = event.currentTarget;
  const max = element.scrollWidth - element.clientWidth;
  const delta = event.deltaY;
  if (max <= 0 || !delta || Math.abs(event.deltaX) >= Math.abs(delta)) return;
  if ((delta < 0 && element.scrollLeft <= 0) || (delta > 0 && element.scrollLeft >= max - 1)) return;
  event.preventDefault();
  const step = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? element.clientWidth : 1;
  element.scrollLeft += delta * step;
}

function toolbarIcon(kind) {
  const refresh = kind === "refresh";
  return h("svg", {
    class: refresh ? "yly-refresh-icon" : "yly-search-icon",
    viewBox: "0 0 16 16",
    fill: "none",
    stroke: "currentColor",
    "stroke-width": "1.5",
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    "aria-hidden": "true",
  }, refresh
    ? [h("path", { d: "M13.2 8a5.2 5.2 0 1 1-1.35-3.5M13.2 3v2.6h-2.6" })]
    : [h("circle", { cx: 7, cy: 7, r: 4.75 }), h("path", { d: "m10.7 10.7 3.3 3.3" })]);
}

const YOUTUBE_IMAGE_HOST = /^(?:i[0-9]?\.ytimg\.com|img\.youtube\.com|yt[0-9]\.googleusercontent\.com|yt[0-9]\.ggpht\.com|lh[0-9]\.googleusercontent\.com)$/i;

export function register(ctx) {
  const disposeTranslations = ctx.ui.registerTranslations({ zh, en });
  const t = (key, params) => ctx.ui.t(key, params);
  const { Button, EmptyState, FormItem, Loading, Select, Textarea, TileCard } = ctx.ui.components;
  const subscriptions = ref(null);
  const subsCount = ref(0);
  const subscriptionBusy = ref(false);
  const subscriptionRevision = ref(0);
  const auth = ref(null);
  const authRevision = ref(0);
  const accountBusy = ref("");
  const removingWatchLater = ref(new Set());
  const videoProgress = ref(new Map());
  let pageSnapshot = null;
  let authRequest;
  let accountDialog;
  let subscriptionDialog;
  let openChannelOnPage;
  let disposed = false;

  function imageUrl(rawUrl) {
    const normalized = toAbsoluteHttpUrl(rawUrl);
    if (!normalized) return "";
    if (!ctx.plugin?.getServeUrl) return normalized;
    try {
      const parsed = new URL(normalized);
      if (parsed.origin === globalThis.window?.location?.origin) return normalized;
      if (parsed.protocol === "https:" && YOUTUBE_IMAGE_HOST.test(parsed.hostname)) {
        return ctx.plugin.getServeUrl("img", { url: normalized });
      }
    } catch {
      return normalized;
    }
    return normalized;
  }

  function message(error, fallback) {
    return translateNotice(error?.message || fallback);
  }

  function translateNotice(notice) {
    const parts = notice.split("。");
    if (parts.length > 1 && parts.every(Boolean)) return parts.map(translateNotice).join(t("noticeSeparator"));
    for (const [pattern, key] of NOTICE_PATTERNS) {
      const match = pattern.exec(notice);
      if (match) return t(key, match.groups);
    }
    return t(notice);
  }

  function responseError(result, fallback) {
    return new Error(result?.error || result?.notice || fallback);
  }

  function accountLabel() {
    return auth.value?.name || auth.value?.handle || t("accountTitle");
  }

  function refreshAuth() {
    if (authRequest) return authRequest;
    const request = ctx.plugin.invoke("authStatus").then((status) => {
      if (!disposed && authRequest === request && typeof status?.loggedIn === "boolean") {
        auth.value = publicAccount(status);
      }
    }).catch(() => {
      // The feed can still report the session state if the account check fails.
    }).finally(() => {
      if (authRequest === request) authRequest = undefined;
    });
    authRequest = request;
    return request;
  }

  function syncFeedAuth(loggedIn) {
    if (typeof loggedIn !== "boolean" || loggedIn === auth.value?.loggedIn) return;
    auth.value = { loggedIn };
    if (loggedIn) void refreshAuth();
    else authRequest = undefined;
  }

  function progressFor(video) {
    if (video.isLive) return null;
    const saved = videoProgress.value.get(videoKey(video));
    const duration = Number(saved?.duration || video.duration);
    const position = Number(saved?.position ?? video.progressSec);
    if ((saved?.completed ?? video.completed) || (duration > 0 && position >= duration)) {
      return { percent: 100, label: t("completed") };
    }
    if (!(position > 0)) return null;
    if (!(duration > 0)) return { label: t("watchedTime", { time: formatDuration(position) }) };
    const percent = Math.max(1, Math.floor(100 * position / duration));
    return { percent, label: t("watched", { percent }) };
  }

  async function playVideo(video, overrides = {}) {
    const result = await ctx.plugin.invoke("preparePlay", {
      videoId: videoKey(video),
      ...(video.playlistId ? { playlistId: video.playlistId } : {}),
      ...overrides,
    });
    if (!result?.ok) throw responseError(result, "playFailed");

    const sources = list(result.items);
    const requestedIndex = Math.max(0, Math.min(sources.length - 1, Math.trunc(Number(result.startIndex)) || 0));
    const items = [];
    const identities = new Map();
    let startIndex = 0;
    for (const [index, source] of sources.entries()) {
      const url = toAbsoluteHttpUrl(source?.url);
      if (!url) continue;
      const id = String(source.id ?? source.videoId ?? index);
      const logo = toAbsoluteHttpUrl(source.logo);
      if (index <= requestedIndex) startIndex = items.length;
      items.push({
        id,
        title: String(source.title || video.title || id),
        url,
        ...(logo ? { logo } : {}),
        isLive: Boolean(source.isLive),
        startTime: source.startTime,
        duration: source.duration,
      });
      identities.set(id, {
        videoId: source.videoId || (index === requestedIndex ? videoKey(video) : ""),
        duration: source.duration,
        isLive: source.isLive,
      });
    }
    if (!items.length) throw new Error("playFailed");

    let reportedFailure = false;
    await ctx.player.playCustomStream({
      items,
      startIndex,
      async onProgress({ itemId, positionSec, durationSec, trigger }) {
        const item = identities.get(String(itemId));
        if (!item?.videoId) return;
        const duration = Number(durationSec) || Number(item.duration);
        const position = Number(positionSec);
        if (!item.isLive && Number.isFinite(position) && position >= 0) {
          const completed = position === 0
            ? videoProgress.value.get(item.videoId)?.completed ?? (item.videoId === videoKey(video) && video.completed)
            : duration > 0 && position >= duration * 0.95;
          videoProgress.value = new Map(videoProgress.value).set(item.videoId, { position, duration, completed });
        }
        try {
          const response = await ctx.plugin.invoke("reportProgress", {
            itemId, videoId: item.videoId, positionSec, durationSec, trigger,
          });
          if (response?.ok === false) throw new Error();
        } catch {
          if (!reportedFailure) ctx.ui.toast.error(t("progressFailed"));
          reportedFailure = true;
        }
      },
    });
  }

  function setSubscriptions(result) {
    const items = list(result.items);
    subscriptions.value = items;
    subsCount.value = result.count ?? items.length;
  }

  function isSubscribed(channel) {
    return subscriptions.value
      ? subscriptions.value.some((item) => item.channelId === channel.channelId)
      : Boolean(channel.subscribed);
  }

  async function changeSubscriptions(action, payload, fallback) {
    if (subscriptionBusy.value) return;
    subscriptionBusy.value = true;
    try {
      const result = await ctx.plugin.invoke(action, payload);
      if (!result || result.ok === false || (action === "toggleSubscription" && result.notice)) {
        throw responseError(result, fallback);
      }
      setSubscriptions(result);
      subscriptionRevision.value++;
      return result;
    } finally {
      subscriptionBusy.value = false;
    }
  }

  async function toggleSubscription(channel) {
    const { channelId, name, avatar, handle, subscribersText } = channel;
    try {
      await changeSubscriptions("toggleSubscription", { channelId, name, avatar, handle, subscribersText }, "subscriptionFailed");
    } catch (err) {
      ctx.ui.toast.error(message(err, "subscriptionFailed"));
    }
  }

  function subscriptionButton(channel, manage = false) {
    if (!channel?.channelId) return null;
    const active = isSubscribed(channel);
    const label = t(manage ? "unsubscribe" : active ? "subscribed" : "subscribe");
    return h("button", {
      class: ["yly-subscribe-pill", active && "yly-subscribe-active"],
      type: "button",
      disabled: subscriptionBusy.value,
      "aria-pressed": manage ? undefined : active,
      title: t(active || manage ? "unsubscribe" : "subscribe"),
      onClick: () => toggleSubscription(channel),
    }, label);
  }

  function channelName(channel) {
    return channel.name || channel.handle || channel.channelId;
  }

  function channelIdentity(channel) {
    const name = channelName(channel) || "";
    const avatar = imageUrl(channel.avatar);
    const meta = [channel.handle && channel.handle !== name && channel.handle, channel.subscribersText].filter(Boolean).join(" · ");
    return [
      avatar
        ? h("img", { class: "yly-channel-avatar", src: avatar, alt: "", loading: "lazy", decoding: "async", referrerpolicy: "no-referrer" })
        : h("span", { class: "yly-channel-avatar", "aria-hidden": "true" }, Array.from(name.replace(/^@/, ""))[0]),
      h("span", { class: "yly-channel-info" }, [
        h("span", { class: "yly-channel-name", title: name }, name),
        meta ? h("span", { class: "yly-channel-meta", title: meta }, meta) : null,
      ]),
    ];
  }

  function renderError(error, retry) {
    return h("div", { class: "yly-error", role: "alert" }, [
      h("span", null, error),
      retry ? h(Button, { size: "small", onClick: retry }, () => t("retry")) : null,
    ]);
  }

  const AccountDialog = defineComponent({
    name: "AccountDialog",
    props: { onDismiss: Function, onAuth: Function },
    setup(props) {
      const editing = ref(false);
      const input = ref("");
      const fileInput = ref(null);
      const reading = ref(false);
      const error = ref("");
      let dismissed = false;

      onBeforeUnmount(() => {
        dismissed = true;
        input.value = "";
        props.onDismiss?.();
      });

      async function readFile(event) {
        const element = event.target;
        const file = element.files?.[0];
        element.value = "";
        if (!file || reading.value || accountBusy.value) return;
        reading.value = true;
        error.value = "";
        try {
          const contents = await file.text();
          if (!dismissed) input.value = contents;
        } catch {
          if (!dismissed) error.value = t("cookieFileFailed");
        } finally {
          reading.value = false;
        }
      }

      async function verifyCookie() {
        if (!input.value.trim() || reading.value || accountBusy.value) return;
        accountBusy.value = "import";
        error.value = "";
        try {
          const result = await ctx.plugin.invoke("importCookie", { text: input.value });
          if (!result?.ok || !result.auth?.loggedIn) throw responseError(result, "loginFailed");
          input.value = "";
          ctx.ui.toast.success(translateNotice(result.notice || "loginSuccess"));
          props.onAuth?.(result.auth);
        } catch (err) {
          error.value = message(err, "loginFailed");
        } finally {
          accountBusy.value = "";
        }
      }

      async function signOut() {
        if (accountBusy.value) return;
        accountBusy.value = "logout";
        error.value = "";
        try {
          const status = await ctx.plugin.invoke("logout");
          if (status?.loggedIn !== false) throw responseError(status, "logoutFailed");
          props.onAuth?.(status);
        } catch (err) {
          error.value = message(err, "logoutFailed");
        } finally {
          accountBusy.value = "";
        }
      }

      return () => {
        const busy = Boolean(accountBusy.value);
        const showProfile = auth.value?.loggedIn && !editing.value;
        return h("div", { class: "yly-dialog yly-account-dialog" }, [
          showProfile ? [
            h("div", { class: ["yly-video-banner", "yly-account-profile"] },
              channelIdentity({ ...auth.value, name: accountLabel() })),
            h("p", { class: "yly-account-hint" }, t("accountSaved")),
            h("div", { class: "yly-dialog-actions" }, [
              h(Button, { size: "small", disabled: busy, loading: accountBusy.value === "logout", onClick: signOut },
                () => t("logout")),
              h(Button, {
                size: "small", variant: "primary", disabled: busy,
                onClick() { error.value = ""; editing.value = true; },
              }, () => t("updateCookie")),
            ]),
          ] : [
            h("ol", { class: "yly-cookie-guide" }, [
              h("li", null, [
                h("strong", null, t("cookieExtensionTitle")),
                h("span", null, t("cookieExtensionHint")),
              ]),
              h("li", null, [
                h("strong", null, t("cookieCurlTitle")),
                h("span", null, t("cookieCurlHint")),
              ]),
            ]),
            h("p", { class: "yly-account-hint" }, t("cookieIncognitoHint")),
            h("div", { class: "yly-cookie-file" }, [
              h("input", { ref: fileInput, type: "file", accept: ".txt,.json,.curl,.sh,*/*", hidden: true, onChange: readFile }),
              h(Button, {
                size: "small", disabled: busy || reading.value, loading: reading.value,
                onClick: () => fileInput.value?.click(),
              }, () => t("chooseCookieFile")),
            ]),
            h(Textarea, {
              modelValue: input.value,
              placeholder: t("cookiePlaceholder"),
              "aria-label": t("cookiePlaceholder"),
              autocomplete: "off",
              autocapitalize: "off",
              spellcheck: false,
              rows: 5,
              disabled: busy || reading.value,
              "onUpdate:modelValue": (value) => { input.value = value; },
            }),
            h("div", { class: "yly-dialog-actions" }, [
              h(Button, {
                variant: "primary", size: "small", disabled: busy || reading.value || !input.value.trim(),
                loading: accountBusy.value === "import", onClick: verifyCookie,
              }, () => t("verifyCookie")),
            ]),
          ],
          error.value ? renderError(error.value) : null,
        ]);
      };
    },
  });

  function openAccount() {
    if (accountDialog || disposed) return;
    if (!auth.value) void refreshAuth();
    const handle = ctx.ui.openDialog({
      title: t("accountTitle"),
      component: AccountDialog,
      props: {
        onDismiss() {
          if (accountDialog === handle) accountDialog = undefined;
        },
        onAuth(status) {
          if (disposed) return;
          accountDialog?.close();
          authRequest = undefined;
          auth.value = publicAccount(status);
          pageSnapshot = null;
          authRevision.value++;
        },
      },
    });
    accountDialog = handle;
  }

  const ImportSubsDialog = defineComponent({
    name: "ImportSubsDialog",
    props: { onDismiss: Function, onViewChannel: Function },
    setup(props) {
      const input = ref("");
      const fileInput = ref(null);
      const reading = ref(false);
      const importing = ref(false);
      const loading = ref(false);
      const listError = ref("");
      const importError = ref("");
      const stats = ref(null);

      async function loadSubscriptions() {
        const revision = subscriptionRevision.value;
        loading.value = true;
        listError.value = "";
        try {
          const result = await ctx.plugin.invoke("listSubscriptions");
          if (!result || result.ok === false) throw responseError(result, "subscriptionsFailed");
          if (revision === subscriptionRevision.value) setSubscriptions(result);
        } catch (err) {
          listError.value = message(err, "subscriptionsFailed");
        } finally {
          loading.value = false;
        }
      }

      async function readFile(event) {
        const element = event.target;
        const file = element.files?.[0];
        if (!file || reading.value || importing.value) return;
        reading.value = true;
        importError.value = "";
        stats.value = null;
        try {
          input.value = await file.text();
        } catch {
          importError.value = t("fileFailed");
        } finally {
          element.value = "";
          reading.value = false;
        }
      }

      async function importSubscriptions() {
        if (importing.value || reading.value || subscriptionBusy.value || !input.value.trim()) return;
        importing.value = true;
        importError.value = "";
        stats.value = null;
        try {
          const result = await changeSubscriptions("importSubscriptions", { text: input.value }, "importFailed");
          if (result) {
            stats.value = result;
            listError.value = "";
          }
        } catch (err) {
          importError.value = message(err, "importFailed");
        } finally {
          importing.value = false;
        }
      }

      onMounted(loadSubscriptions);
      onBeforeUnmount(() => props.onDismiss?.());

      return () => h("div", { class: "yly-dialog" }, [
        h(Textarea, {
          modelValue: input.value,
          placeholder: t("importPlaceholder"),
          "aria-label": t("importPlaceholder"),
          rows: 5,
          disabled: importing.value || reading.value,
          "onUpdate:modelValue": (value) => { input.value = value; },
        }),
        h("div", { class: "yly-import-actions" }, [
          h("input", { ref: fileInput, type: "file", accept: ".csv,.opml,.xml,.txt", hidden: true, onChange: readFile }),
          h(Button, {
            disabled: importing.value || reading.value,
            size: "small",
            onClick: () => fileInput.value?.click(),
          }, () => t("chooseFile")),
          h(Button, {
            variant: "primary",
            size: "small",
            disabled: subscriptionBusy.value || importing.value || reading.value || !input.value.trim(),
            loading: importing.value,
            onClick: importSubscriptions,
          }, () => t("startImport")),
        ]),
        importError.value ? renderError(importError.value) : null,
        stats.value ? h("div", { class: "yly-notice", role: "status" }, [
          h("span", null, t("importResult", stats.value)),
          stats.value.notice ? h("span", null, translateNotice(stats.value.notice)) : null,
        ]) : null,
        h("section", { class: "yly-subscriptions" }, [
          h("h3", { class: "yly-episode-heading" }, t("channels")),
          listError.value ? renderError(listError.value, loadSubscriptions) : null,
          loading.value ? h(Loading) : null,
          !loading.value && !listError.value && !subscriptions.value?.length
            ? h(EmptyState, { title: t("noSubscriptions") }) : null,
          subscriptions.value?.length ? h("ul", { class: "yly-subscription-list" },
            subscriptions.value.map((channel) => h("li", { class: "yly-subscription-row", key: channel.channelId }, [
              h("button", { type: "button", class: "yly-channel-profile", onClick: () => props.onViewChannel(channel) },
                channelIdentity(channel)),
              subscriptionButton(channel, true),
            ]))) : null,
        ]),
      ]);
    },
  });

  function openSubscriptions() {
    if (subscriptionDialog || disposed) return;
    const handle = ctx.ui.openDialog({
      title: t("importTitle"),
      component: ImportSubsDialog,
      props: {
        onDismiss() {
          if (subscriptionDialog === handle) subscriptionDialog = undefined;
        },
        onViewChannel(channel) {
          handle.close();
          return openChannelOnPage?.(channel);
        },
      },
    });
    subscriptionDialog = handle;
  }

  const VideoDetailDialog = defineComponent({
    name: "VideoDetailDialog",
    props: { video: { type: Object, required: true }, onClose: Function, onRemoveWatchLater: Function },
    setup(props) {
      const info = ref(null);
      const error = ref("");
      const loading = ref(true);
      const playing = ref(false);
      const selectedId = ref(videoKey(props.video));
      const quality = ref("");
      const codec = ref("");
      const audioLang = ref("");
      const subtitleId = ref("");
      const loadingEpisodes = ref(false);
      const episodeError = ref("");
      let episodePage = 1;

      async function inspect() {
        loading.value = true;
        error.value = "";
        try {
          const result = await ctx.plugin.invoke("inspectVideo", {
            videoId: videoKey(props.video),
            ...(props.video.playlistId ? { playlistId: props.video.playlistId } : {}),
          });
          if (!result?.ok) throw responseError(result, "detailsFailed");
          info.value = result;
          selectedId.value = videoKey(result) || videoKey(props.video);
          episodePage = 1;
        } catch (err) {
          error.value = message(err, "detailsFailed");
        } finally {
          loading.value = false;
        }
      }

      onMounted(inspect);

      async function loadEpisodes() {
        const current = info.value;
        const playlist = current?.playlist;
        if (!playlist?.nextCursor || loadingEpisodes.value) return;
        loadingEpisodes.value = true;
        episodeError.value = "";
        const page = episodePage + 1;
        try {
          const result = await ctx.plugin.invoke("listFeed", {
            tab: "explore", subFilter: "", keyword: `https://www.youtube.com/playlist?list=${encodeURIComponent(playlist.id)}`,
            page, pageSize: EPISODE_PAGE_SIZE, cursor: playlist.nextCursor, forceRefresh: false,
          });
          if (result.notice && !result.items?.length) throw responseError(result, "loadFailed");
          info.value = { ...current, playlist: {
            ...playlist, items: mergeVideos(list(playlist.items), list(result.items)), nextCursor: result.nextCursor,
          } };
          episodePage = page;
        } catch (err) {
          episodeError.value = message(err, "loadFailed");
        } finally {
          loadingEpisodes.value = false;
        }
      }

      async function playSelection() {
        if (playing.value || !info.value) return;
        const current = info.value;
        const episodes = list(current.playlist?.items);
        const selectedIndex = episodes.findIndex((entry) => videoKey(entry) === selectedId.value);
        const video = { ...props.video, ...current, ...episodes[selectedIndex], videoId: selectedId.value };
        const playlistId = current.playlist?.id || props.video.playlistId;
        const queueStart = Math.max(0, Math.min(selectedIndex - EPISODE_PAGE_SIZE, episodes.length - EPISODE_QUEUE_LIMIT));
        const queue = episodes.slice(queueStart, queueStart + EPISODE_QUEUE_LIMIT);
        playing.value = true;
        try {
          await playVideo(video, {
            ...(playlistId ? { playlistId } : {}),
            ...(queue.length ? { playlist: queue.map(playlistEntry) } : {}),
            ...(quality.value ? { quality: Number(quality.value) } : {}),
            ...(codec.value ? { codec: codec.value } : {}),
            ...(audioLang.value ? { audioLang: audioLang.value } : {}),
            ...(subtitleId.value ? { subtitleId: subtitleId.value } : {}),
          });
          props.onClose?.();
        } catch (err) {
          ctx.ui.toast.error(message(err, "playFailed"));
        } finally {
          playing.value = false;
        }
      }

      function playOption(key, model, options, update = (value) => { model.value = value; }) {
        const label = t(key);
        return h(FormItem, { label }, () => h(Select, {
          modelValue: model.value,
          options: [{ value: "", label: t("useSetting") }, ...options],
          "aria-label": label,
          "onUpdate:modelValue": update,
        }));
      }

      function renderEpisodes(playlist) {
        const entries = list(playlist?.items);
        if (!entries.length && !playlist?.nextCursor) return null;
        return h("section", { class: "yly-episode-section" }, [
          h("h3", { class: "yly-episode-heading" }, !playlist.title || playlist.title === "播放列表" ? t("playlist") : playlist.title),
          h("ul", { class: "yly-episodes" }, entries.map((entry, index) => {
            const id = videoKey(entry);
            const active = selectedId.value === id;
            const duration = entry.isLive ? t("live") : entry.durationText || formatDuration(entry.duration);
            return h("li", { key: `${id}:${index}` }, [
              h("button", {
                class: ["yly-episode", active && "yly-episode-active"],
                type: "button",
                disabled: !id,
                "aria-pressed": active,
                onClick: () => { selectedId.value = id; },
              }, [
                h("span", { class: "yly-episode-title" }, entry.title || t("episode", { index: index + 1 })),
                duration ? h("span", { class: "yly-episode-meta" }, duration) : null,
              ]),
            ]);
          })),
          episodeError.value ? renderError(episodeError.value, loadEpisodes) : playlist.nextCursor ? h(Button, {
            size: "small", variant: "text", disabled: loadingEpisodes.value, loading: loadingEpisodes.value, onClick: loadEpisodes,
          }, () => t("loadMore")) : null,
        ]);
      }

      return () => {
        const current = info.value ?? props.video;
        const id = videoKey(props.video);
        const canRemove = id && props.onRemoveWatchLater && auth.value?.loggedIn;
        const removing = removingWatchLater.value.has(id);
        const channel = current.channel ?? props.video.channel;
        const cover = imageUrl(current.cover || props.video.cover);
        const qualities = list(current.qualities);
        const codecs = [...new Set(qualities
          .filter((entry) => !quality.value || String(entry.height) === quality.value)
          .flatMap((entry) => list(entry.codecs)))];
        const audio = new Map();
        for (const track of list(current.audioTracks)) {
          const value = track.lang || track.id;
          if (!value || (audio.has(value) && !track.isDefault)) continue;
          const label = track.label || value;
          audio.set(value, { value, label: track.isDefault ? t("defaultAudio", { label }) : label });
        }
        const subtitles = list(current.subtitles).map((entry) => {
          const label = entry.label || entry.lang || entry.id;
          return { value: entry.id, label: entry.isAuto ? t("autoCaption", { label }) : label };
        });
        if (current.aiSubtitleEnabled && current.aiSubtitleConfigured && subtitles.length > 0) {
          subtitles.push({ value: "ai", label: t("aiSubtitle") });
        }
        return h("div", { class: "yly-dialog" }, [
          h("div", { class: "yly-video-banner" }, [
            cover ? h("img", { class: "yly-video-thumb", src: cover, alt: "", decoding: "async", referrerpolicy: "no-referrer" }) : null,
            h("div", { class: "yly-video-info" }, [
              h("div", { class: "yly-video-title" }, current.title || props.video.title),
              channel ? h("div", { class: "yly-video-owner" }, [
                ...channelIdentity(channel),
                subscriptionButton(channel),
              ]) : null,
            ]),
          ]),
          loading.value ? h("div", { class: "yly-page-center" }, [h(Loading)]) : null,
          error.value ? renderError(error.value, inspect) : null,
          info.value ? [
            current.aiSubtitleEnabled && (!current.aiSubtitleConfigured || subtitles.length > 0) ? h("div", { class: "yly-ai-status" }, [
              current.aiSubtitleConfigured ? h("span", { class: "yly-notice" }, t("aiEnabled"))
                : h("span", { class: "yly-notice" }, t("aiNotConfigured")),
            ]) : null,
            current.description ? h("p", { class: "yly-description" }, current.description) : null,
            h("div", { class: "yly-play-options" }, [
              playOption("quality", quality, qualities.map((entry) => ({
                value: String(entry.height), label: t(entry.label || `${entry.height}p`),
              })), (value) => {
                quality.value = value;
                if (codec.value && value &&
                    !qualities.some((entry) => String(entry.height) === value && list(entry.codecs).includes(codec.value))) {
                  codec.value = "";
                }
              }),
              playOption("codec", codec, codecs.map((value) => ({ value, label: value.toUpperCase() }))),
              audio.size > 1 ? playOption("audio", audioLang, [...audio.values()]) : null,
              playOption("subtitle", subtitleId, [{ value: "off", label: t("noSubtitle") }, ...subtitles]),
            ]),
            renderEpisodes(current.playlist),
          ] : null,
          info.value || canRemove ? h("div", { class: "yly-dialog-actions" }, [
            canRemove ? h(Button, {
              disabled: removing || playing.value,
              loading: removing,
              async onClick() {
                if (await props.onRemoveWatchLater(id)) props.onClose?.();
              },
            }, () => t("removeWatchLater")) : null,
            info.value ? h(Button, {
              variant: "primary", disabled: playing.value || removing, loading: playing.value, onClick: playSelection,
            }, () => t(current.playlist?.items?.length ? "playEpisode" : "playVideo")) : null,
          ]) : null,
        ]);
      };
    },
  });

  const YlyVideoCard = defineComponent({
    name: "YlyVideoCard",
    props: {
      item: { type: Object, required: true },
      getPlaylistItems: Function,
      isMobile: Boolean,
      onRemoveWatchLater: Function,
    },
    setup(props) {
      const playing = ref(false);

      async function play() {
        if (playing.value) return;
        playing.value = true;
        try {
          const items = props.getPlaylistItems?.();
          const playlist = items?.slice(0, PLAYLIST_LIMIT).map(playlistEntry);
          await playVideo(props.item, playlist?.length ? { playlist } : undefined);
        } catch (err) {
          ctx.ui.toast.error(message(err, "playFailed"));
        } finally {
          playing.value = false;
        }
      }

      function showDetails(event) {
        event?.stopPropagation();
        const handle = ctx.ui.openDialog({
          title: t("detailTitle"),
          component: VideoDetailDialog,
          props: {
            video: props.item, onClose: () => handle.close(), onRemoveWatchLater: props.onRemoveWatchLater,
          },
        });
      }

      return () => {
        const video = props.item;
        const id = videoKey(video);
        const canRemove = id && props.onRemoveWatchLater && auth.value?.loggedIn;
        const progress = progressFor(video);
        const views = video.views > 0
          ? t("viewCount", { count: formatCompactNumber(video.views, t("numberLocale")) })
          : video.viewsText;
        const metadata = [video.channel?.name, views, video.publishedText].filter(Boolean).join(" · ");
        return h("div", { class: "yly-video-card" }, [
          h(TileCard, {
            title: String(video.title || videoKey(video)),
            subtitle: metadata,
            imageUrl: imageUrl(video.cover),
            imageFit: "cover",
            playable: true,
            meta: video.isLive ? t("live") : video.durationText || formatDuration(video.duration),
            onClick: play,
            onPlay: play,
          }),
          progress ? h("div", { class: "yly-video-overlay" }, [
            h("div", {
              class: ["yly-video-progress", progress.percent == null && "yly-video-progress-indeterminate"],
              role: "progressbar",
              "aria-label": video.title || videoKey(video),
              "aria-valuemin": 0,
              "aria-valuemax": 100,
              "aria-valuenow": progress.percent,
              "aria-valuetext": progress.label,
            }, [h("span", { style: { width: `${progress.percent ?? 100}%` } })]),
          ]) : null,
          h("div", { class: ["yly-card-actions", props.isMobile && "yly-card-actions-visible"] }, [
            canRemove ? h("button", {
              class: "yly-icon-btn",
              type: "button",
              title: t("removeWatchLater"),
              "aria-label": t("removeWatchLater"),
              disabled: removingWatchLater.value.has(id),
              onClick(event) {
                event.stopPropagation();
                return props.onRemoveWatchLater(id);
              },
            }, "×") : null,
            h("button", {
              class: "yly-icon-btn",
              type: "button",
              title: t("videoDetails"),
              "aria-label": t("videoDetails"),
              onClick: showDetails,
            }, "···"),
          ]),
        ]);
      };
    },
  });

  function pills(options, selected, label, onSelect) {
    return h("div", { class: "yly-pills-scroll", onWheel: scrollPills }, [
      h("div", { class: "yly-pills", role: "group", "aria-label": label }, options.map((option) => {
        const active = option.value === selected;
        return h("button", {
          key: option.value,
          type: "button",
          class: ["yly-pill", active && "yly-pill-active"],
          "aria-pressed": active,
          onClick: () => onSelect(option.value),
        }, [
          h("span", null, option.label),
          typeof option.count === "number" ? h("span", { class: "yly-pill-count" }, String(option.count)) : null,
        ]);
      })),
    ]);
  }

  function renderMatchedChannel(channel, open) {
    return h("div", { class: "yly-channel-card", key: channel.channelId }, [
      h("div", { class: "yly-channel-profile" }, channelIdentity(channel)),
      h("div", { class: "yly-channel-actions" }, [
        h("button", {
          class: "yly-subscribe-pill",
          type: "button",
          onClick: () => open(channel),
        }, t("viewChannel")),
        subscriptionButton(channel),
      ]),
    ]);
  }

  const YouTubePage = defineComponent({
    name: "YlyYouTubePage",
    props: { isMobile: Boolean },
    setup(props) {
      const root = ref(null);
      const sentinel = ref(null);
      const feed = ref(pageSnapshot);
      const tab = ref(feed.value?.tab ?? "updates");
      const subFilter = ref(feed.value?.subFilter ?? defaultSubFilter(tab.value));
      const keyword = ref(feed.value?.keyword ?? "");
      const previewChannel = ref(feed.value?.previewChannel ?? null);
      const busy = ref(feed.value ? "" : "replace");
      const error = ref("");
      const appendError = ref("");
      const teleporting = ref(false);
      let lastTeleportId = "";
      let settings = {};
      let requestSeq = 0;
      let debounceTimer;
      let composing = false;
      let scrollParent;
      let scrollTarget;
      let scrollFrame;
      let scrollObserver;
      let pageObserver;
      let stackPage;
      let wasHidden = false;
      let mounted = false;
      let active = true;
      let opening;
      let autoTopUps = 0;
      let emptyAppends = 0;

      const hidden = () => Boolean(stackPage && (
        stackPage.classList.contains("rs-page-hidden") || stackPage.getAttribute("aria-hidden") === "true"
      ));
      const canUsePage = () => mounted && active && !hidden();

      function viewportIsUnderfilled() {
        const scroller = scrollParent ?? globalThis.document?.scrollingElement;
        return scroller && scroller.clientHeight > 0 && scroller.scrollHeight <= scroller.clientHeight;
      }

      function nearBottom() {
        if (scrollParent) {
          return scrollParent.scrollHeight - scrollParent.clientHeight - scrollParent.scrollTop <= SCROLL_MARGIN;
        }
        return sentinel.value?.getBoundingClientRect?.().top <= (globalThis.window?.innerHeight ?? 0) + SCROLL_MARGIN;
      }

      function maybeLoadMore(shortOnly = false) {
        if (!canUsePage() || busy.value || appendError.value || composing || debounceTimer != null || !feed.value?.hasMore) return;
        if (viewportIsUnderfilled()) {
          if (autoTopUps >= 2) return;
          autoTopUps++;
        } else if (shortOnly) {
          return;
        }
        void loadFeed({ append: true });
      }

      function checkScroll() {
        scrollFrame = undefined;
        if (canUsePage() && nearBottom()) maybeLoadMore();
      }

      function onScroll() {
        if (scrollFrame != null || !canUsePage()) return;
        if (typeof globalThis.requestAnimationFrame === "function" && typeof globalThis.cancelAnimationFrame === "function") {
          scrollFrame = globalThis.requestAnimationFrame(checkScroll);
        } else checkScroll();
      }

      function cancelScrollFrame() {
        if (scrollFrame == null) return;
        globalThis.cancelAnimationFrame(scrollFrame);
        scrollFrame = undefined;
      }

      async function loadFeed({ append = false, clear = false, forceRefresh = false } = {}) {
        if (append && (busy.value || !feed.value?.hasMore || composing || debounceTimer != null)) return;
        const previous = feed.value;
        const revision = subscriptionRevision.value;
        const accountRevision = authRevision.value;
        const seq = ++requestSeq;
        const query = {
          tab: tab.value,
          subFilter: subFilter.value,
          keyword: append ? previous.keyword : keyword.value.trim(),
          page: append ? previous.nextPage : 1,
          pageSize: PAGE_SIZE,
          cursor: append ? previous.nextCursor : "",
          forceRefresh,
        };
        const channel = query.tab === "channels" && !query.keyword && previewChannel.value?.channelId === query.subFilter
          ? previewChannel.value : null;
        const channelQuery = channel && { ...query, keyword: `https://www.youtube.com/channel/${encodeURIComponent(channel.channelId)}` };
        busy.value = append ? "append" : "replace";
        appendError.value = "";
        if (!append) {
          error.value = "";
          autoTopUps = 0;
          emptyAppends = 0;
          if (clear) feed.value = null;
        }

        let retryEmptyAppend = false;
        try {
          let useChannelLink = Boolean(channelQuery && append && previous.useChannelLink);
          let result = await ctx.plugin.invoke("listFeed", useChannelLink ? channelQuery : query);
          if (seq !== requestSeq || accountRevision !== authRevision.value) return;
          let subFilters = result.subFilters;
          if (channelQuery && !useChannelLink && String(result.activeSubFilter ?? query.subFilter) !== query.subFilter) {
            result = await ctx.plugin.invoke("listFeed", channelQuery);
            if (seq !== requestSeq || accountRevision !== authRevision.value) return;
            subFilters = result.subFilters?.length ? result.subFilters : subFilters;
            useChannelLink = true;
          }
          const items = mergeVideos(append ? previous.items : [], list(result.items));
          const resultFilter = String(result.activeSubFilter ?? query.subFilter);
          const currentFilter = useChannelLink || (query.tab === "library" && !LIBRARY_FILTERS.includes(resultFilter))
            ? query.subFilter : resultFilter;
          syncFeedAuth(result.loggedIn);
          if (revision === subscriptionRevision.value && Number.isFinite(result.subsCount)) subsCount.value = result.subsCount;
          feed.value = {
            tab: query.tab,
            subFilter: currentFilter,
            keyword: query.keyword,
            previewChannel: channel,
            useChannelLink,
            items,
            subFilters: append && !subFilters?.length ? previous.subFilters : list(subFilters),
            matchedChannels: channel ? [] : append && !result.matchedChannels?.length
              ? previous.matchedChannels : list(result.matchedChannels),
            notice: result.notice ?? (append ? previous.notice : ""),
            hasMore: Boolean(result.hasMore),
            nextCursor: result.nextCursor ?? "",
            nextPage: query.page + 1,
            subscriptionRevision: revision,
            authRevision: accountRevision,
          };
          subFilter.value = currentFilter;
          pageSnapshot = feed.value;
          emptyAppends = append && items.length === previous.items.length ? emptyAppends + 1 : 0;
          retryEmptyAppend = emptyAppends > 0 && emptyAppends <= 2;
        } catch (err) {
          if (seq !== requestSeq || accountRevision !== authRevision.value) return;
          const label = message(err, "loadFailed");
          if (append) appendError.value = label;
          else if (feed.value) ctx.ui.toast.error(label);
          else error.value = label;
        } finally {
          if (seq === requestSeq) busy.value = "";
        }
        await nextTick();
        if (seq !== requestSeq) return;
        if (retryEmptyAppend && nearBottom()) maybeLoadMore();
        else maybeLoadMore(true);
      }

      function stopDebounce() {
        clearTimeout(debounceTimer);
        debounceTimer = undefined;
      }

      function reload({ toTop = false, ...options } = {}) {
        stopDebounce();
        if (toTop) {
          if (scrollParent) scrollParent.scrollTop = 0;
          else globalThis.window?.scrollTo?.(0, 0);
        }
        return loadFeed(options);
      }

      function selectTab(value) {
        if (value === tab.value) return;
        tab.value = value;
        subFilter.value = defaultSubFilter(value);
        previewChannel.value = null;
        return reload({ clear: true, toTop: true });
      }

      function selectSubFilter(value) {
        if (value === subFilter.value) return;
        subFilter.value = value;
        if (previewChannel.value?.channelId !== value) previewChannel.value = null;
        return reload({ clear: true, toTop: true });
      }

      function openChannel(channel) {
        tab.value = "channels";
        subFilter.value = channel.channelId;
        previewChannel.value = channel;
        keyword.value = "";
        return reload({ clear: true, toTop: true });
      }

      function submitSearch() {
        if (keyword.value.trim()) previewChannel.value = null;
        return reload({ clear: true, toTop: true });
      }

      function changeKeyword(event) {
        keyword.value = event.target.value;
        stopDebounce();
        if (composing || event.isComposing) return;
        debounceTimer = setTimeout(() => {
          debounceTimer = undefined;
          if (canUsePage()) void submitSearch();
        }, 280);
      }

      function clearSearch() {
        keyword.value = "";
        return submitSearch();
      }

      function onWatchLater() {
        return feed.value?.tab === "library" && feed.value.subFilter === "watchlater" && !feed.value.keyword;
      }

      async function removeWatchLater(videoId) {
        if (!onWatchLater() || !auth.value?.loggedIn || removingWatchLater.value.has(videoId)) return false;
        const revision = authRevision.value;
        removingWatchLater.value.add(videoId);
        try {
          const result = await ctx.plugin.invoke("removeFromWatchLater", { videoId });
          if (disposed || revision !== authRevision.value) return false;
          if (!result?.ok) {
            const failure = result?.notice === ACCOUNT_ACTION_FAILED ? null : result;
            throw responseError(failure, "removeWatchLaterFailed");
          }
          ctx.ui.toast.success(translateNotice(result.notice || "removedWatchLater"));
          if (onWatchLater()) {
            feed.value = { ...feed.value, items: feed.value.items.filter((item) => videoKey(item) !== videoId) };
            pageSnapshot = feed.value;
            if (canUsePage()) await reload({ forceRefresh: true });
          }
          return true;
        } catch (err) {
          if (disposed || revision !== authRevision.value) return false;
          ctx.ui.toast.error(message(err, "removeWatchLaterFailed"));
          if (err?.message === AUTH_EXPIRED_NOTICE || err?.message === WATCH_LATER_LOGIN_NOTICE) {
            syncFeedAuth(false);
            if (canUsePage()) void reload({ clear: true, forceRefresh: true });
          }
          return false;
        } finally {
          removingWatchLater.value.delete(videoId);
        }
      }

      function setupScrollObserver() {
        scrollObserver?.disconnect();
        scrollObserver = undefined;
        if (typeof IntersectionObserver === "undefined" || !sentinel.value) return;
        scrollObserver = new IntersectionObserver((entries) => {
          if (entries.some((entry) => entry.isIntersecting)) maybeLoadMore();
        }, { root: scrollParent ?? null, rootMargin: `${SCROLL_MARGIN}px 0px` });
        scrollObserver.observe(sentinel.value);
      }

      function checkOnOpen() {
        if (!canUsePage() || opening) return opening;
        void refreshAuth();
        opening = (async () => {
          try {
            settings = (await ctx.plugin.getSettings())?.settings ?? settings;
          } catch {
            // Keep the last readable settings during a temporary host failure.
          }
          if (!canUsePage()) return;
          if (!feed.value && requestSeq === 0 && TABS.includes(settings.defaultTab)) {
            tab.value = settings.defaultTab;
            subFilter.value = defaultSubFilter(tab.value);
          }
          const autoRefresh = settings.refreshOnOpen !== false;
          const edited = Boolean(feed.value && keyword.value.trim() !== feed.value.keyword);
          const accountChanged = Boolean(feed.value && feed.value.authRevision !== authRevision.value);
          if (autoRefresh || !feed.value?.items.length || feed.value.subscriptionRevision !== subscriptionRevision.value || edited || accountChanged) {
            void reload({ clear: edited || accountChanged, toTop: edited, forceRefresh: autoRefresh || accountChanged });
          } else maybeLoadMore(true);
        })().finally(() => { opening = undefined; });
        return opening;
      }

      watch(sentinel, setupScrollObserver, { flush: "post" });
      watch(subscriptionRevision, () => {
        if (canUsePage()) void reload();
      });
      watch(authRevision, () => {
        if (canUsePage()) void reload({ clear: true, forceRefresh: true });
        else feed.value = null;
      });
      onMounted(() => {
        mounted = true;
        openChannelOnPage = openChannel;
        if (root.value && typeof window !== "undefined") {
          scrollParent = findScrollParent(root.value);
          scrollTarget = scrollParent ?? window;
          scrollTarget.addEventListener("scroll", onScroll, { passive: true });
          setupScrollObserver();
          stackPage = root.value.closest(".rs-page");
          if (stackPage && typeof MutationObserver !== "undefined") {
            wasHidden = hidden();
            pageObserver = new MutationObserver(() => {
              const nowHidden = hidden();
              const returning = wasHidden && !nowHidden;
              wasHidden = nowHidden;
              if (nowHidden) cancelScrollFrame();
              if (returning) void checkOnOpen();
            });
            pageObserver.observe(stackPage, { attributes: true, attributeFilter: ["class", "aria-hidden"] });
          }
        }
        return checkOnOpen();
      });
      onActivated(() => {
        active = true;
        openChannelOnPage = openChannel;
        return checkOnOpen();
      });
      onDeactivated(() => {
        active = false;
        cancelScrollFrame();
        if (openChannelOnPage === openChannel) openChannelOnPage = undefined;
      });
      onBeforeUnmount(() => {
        mounted = false;
        cancelScrollFrame();
        requestSeq++;
        stopDebounce();
        if (openChannelOnPage === openChannel) openChannelOnPage = undefined;
        scrollTarget?.removeEventListener("scroll", onScroll);
        scrollObserver?.disconnect();
        pageObserver?.disconnect();
      });

      function renderSearch() {
        return h("div", { class: "yly-search-pill" }, [
          toolbarIcon("search"),
          h("input", {
            class: "yly-search-input",
            type: "text",
            inputmode: "search",
            value: keyword.value,
            placeholder: t("searchPlaceholder"),
            "aria-label": t("searchPlaceholder"),
            onInput: changeKeyword,
            onCompositionstart() { composing = true; stopDebounce(); },
            onCompositionend(event) { composing = false; changeKeyword(event); },
            onKeydown(event) {
              if (event.key === "Enter" && !composing && !event.isComposing && event.keyCode !== 229) {
                event.preventDefault();
                return submitSearch();
              }
            },
          }),
          keyword.value ? h("button", {
            class: "yly-search-clear",
            type: "button",
            title: t("clearSearch"),
            "aria-label": t("clearSearch"),
            onClick: clearSearch,
          }, "×") : null,
        ]);
      }

      function renderRefresh() {
        const refreshing = busy.value === "replace";
        return h("div", { class: ["yly-pills", "yly-action-pills"] }, [
          h("button", {
            class: ["yly-pill", "yly-pill-action"],
            type: "button",
            disabled: refreshing,
            "aria-busy": refreshing,
            onClick: () => reload({ forceRefresh: true }),
          }, [toolbarIcon("refresh"), h("span", null, t("refresh"))]),
        ]);
      }

      function showTeleport() {
        return tab.value === "explore" && subFilter.value === "slowtv" && !keyword.value &&
          !error.value && !appendError.value && !feed.value?.notice;
      }

      async function teleport() {
        if (teleporting.value || busy.value === "replace" || !showTeleport()) return;
        const items = feed.value?.items ?? [];
        if (!items.length) {
          ctx.ui.toast.error(t("teleportEmpty"));
          return;
        }
        const live = items.filter((item) => item.isLive);
        const candidates = live.length ? live : items;
        const alternatives = candidates.filter((item) => videoKey(item) !== lastTeleportId);
        const pool = alternatives.length ? alternatives : candidates;
        const picked = pool[Math.floor(Math.random() * pool.length)];
        teleporting.value = true;
        try {
          await playVideo(picked, { playlist: items.slice(0, PLAYLIST_LIMIT).map(playlistEntry) });
          lastTeleportId = videoKey(picked);
        } catch (err) {
          ctx.ui.toast.error(message(err, "playFailed"));
        } finally {
          teleporting.value = false;
        }
      }

      function renderSubFilters() {
        if (tab.value === "updates" || tab.value === "home") return null;
        const options = tab.value === "library"
          ? LIBRARY_FILTERS.map((value) => ({ value, label: t(value) }))
          : list(feed.value?.subFilters).map((option) => ({ ...option, value: String(option.value) }));
        if (tab.value === "channels") {
          if (!options.some(({ value }) => value === "all" || value === "")) {
            options.unshift({ value: "all", label: "全部订阅" });
          }
          if (options.length === 1) {
            options.push(...list(subscriptions.value).map((channel) => ({
              value: channel.channelId, label: channelName(channel),
            })));
          }
          const preview = previewChannel.value;
          if (preview && !options.some(({ value }) => value === preview.channelId)) {
            options.push({ value: preview.channelId, label: channelName(preview) });
          }
        }
        if (tab.value === "explore" && !options.length) {
          options.push(...EXPLORE_FILTERS.map((value) => ({ value, label: value })));
        }
        const label = t(tab.value === "library" ? "playlistSection" : tab.value === "explore" ? "category" : "channel");
        const filters = options.map((option) => ({
          ...option,
          label: tab.value === "explore" ? t(option.value) :
            option.value === "all" || option.value === "" ? t("allSubscriptions") : option.label,
        }));
        return h("div", { class: ["yly-filter-row", "yly-subfilter-row"] }, [
          !props.isMobile ? h("span", { class: "yly-filter-label" }, label) : null,
          props.isMobile && filters.length > 4
            ? h("div", { class: "yly-filter-select" }, [h(Select, {
                modelValue: subFilter.value,
                options: filters.map((option) => ({
                  value: option.value,
                  label: typeof option.count === "number" ? `${option.label} (${option.count})` : option.label,
                })),
                "aria-label": label,
                "onUpdate:modelValue": selectSubFilter,
              })])
            : pills(filters, subFilter.value, label, selectSubFilter),
          showTeleport() ? h("div", { class: ["yly-pills", "yly-action-pills", "yly-teleport-pills"] }, [
            h("button", {
              class: ["yly-pill", "yly-pill-action"],
              type: "button",
              disabled: teleporting.value || busy.value === "replace",
              "aria-busy": teleporting.value,
              onClick: teleport,
            }, t("teleport")),
          ]) : null,
        ]);
      }

      function renderSignInEmpty() {
        const updates = tab.value === "updates";
        const hint = updates ? "updatesSignInHint" : tab.value === "library" ? "librarySignInHint" : "homeSignInHint";
        const title = updates ? (subsCount.value ? "emptyFeed" : "noSubscriptions") : "signInTitle";
        return h("div", { class: "yly-feed-empty" }, [
          h(EmptyState, { title: t(title), text: t(hint) }),
          h("div", { class: "yly-empty-actions" }, [
            h(Button, { size: "small", variant: "primary", onClick: openAccount }, () => t("signInTitle")),
            updates
              ? h(Button, { size: "small", onClick: openSubscriptions }, () => t("importSubs"))
              : h(Button, { size: "small", onClick: () => selectTab("explore") }, () => t("goExplore")),
          ]),
        ]);
      }

      function renderFeed(items, matchingChannels) {
        if (!items.length && busy.value === "replace") return h("div", { class: "yly-page-center" }, [h(Loading)]);
        if (error.value) return renderError(error.value, () => reload());
        if (!items.length) {
          if (feed.value?.hasMore || matchingChannels.length) return null;
          const searching = Boolean(keyword.value.trim());
          if (!searching && !auth.value?.loggedIn && Object.hasOwn(LOGIN_GUIDE_NOTICES, tab.value)) return renderSignInEmpty();
          if (!searching && tab.value === "channels" && !subsCount.value && !previewChannel.value) {
            return h("div", { class: "yly-feed-empty" }, [
              h(EmptyState, { title: t("noSubscriptions"), text: t("noSubscriptionsHint") }),
              h("div", { class: "yly-empty-actions" }, [
                h(Button, { size: "small", variant: "primary", onClick: openSubscriptions }, () => t("importSubs")),
                h(Button, { size: "small", onClick: () => selectTab("explore") }, () => t("explore")),
              ]),
            ]);
          }
          return h(EmptyState, { title: t(searching ? "emptySearch" : "emptyFeed") });
        }
        const getPlaylistItems = () => items;
        const onRemoveWatchLater = onWatchLater() && auth.value?.loggedIn ? removeWatchLater : undefined;
        return h("div", { class: "yly-tile-grid" }, items.map((item) => h(YlyVideoCard, {
          key: videoKey(item), item, getPlaylistItems, isMobile: props.isMobile, onRemoveWatchLater,
        })));
      }

      function renderFooter(items) {
        if (feed.value?.hasMore) {
          return h("div", { ref: sentinel, class: "yly-page-footer" }, [
            appendError.value ? h("span", { role: "alert" }, appendError.value) : null,
            busy.value === "append" ? h(Loading) : h(Button, {
              size: "small", variant: "text", disabled: Boolean(busy.value), onClick: () => loadFeed({ append: true }),
            }, () => t(appendError.value ? "retry" : "loadMore")),
          ]);
        }
        return items.length && !busy.value ? h("div", { class: "yly-page-footer" }, t("allLoaded")) : null;
      }

      return () => {
        const options = TABS.map((value) => ({ value, label: t(value) }));
        const items = feed.value?.items ?? [];
        const matchingChannels = feed.value?.matchedChannels ?? [];
        const notice = feed.value?.notice;
        const showNotice = notice && (auth.value?.loggedIn || notice !== LOGIN_GUIDE_NOTICES[tab.value]);
        return h("div", { ref: root, class: ["yly-page-root", props.isMobile && "yly-page-mobile"] }, [
          h("div", { class: "yly-toolbar" }, [
            h("div", { class: "yly-filter-row" }, [
              h("div", { class: "yly-filter-left" }, [
                !props.isMobile ? h("span", { class: "yly-filter-label" }, t("channel")) : null,
                pills(options, tab.value, t("channel"), selectTab),
              ]),
              h("div", { class: "yly-row-right" }, [renderSearch(), renderRefresh()]),
            ]),
            renderSubFilters(),
          ]),
          showNotice ? h("div", { class: "yly-notice", role: "status" }, translateNotice(notice)) : null,
          matchingChannels.length ? h("div", { class: "yly-matched-channels", onWheel: scrollPills },
            matchingChannels.map((channel) => renderMatchedChannel(channel, openChannel))) : null,
          renderFeed(items, matchingChannels),
          renderFooter(items),
        ]);
      };
    },
  });

  const homeLists = { row: [], more: [], search: [] };
  let moreCursors = new Map();
  let searchState = { keyword: "", pageSize: 0, cursors: new Map() };

  function sectionCard(name, section) {
    return defineComponent({
      name,
      props: { item: Object, isMobile: Boolean },
      setup(props) {
        return () => h(YlyVideoCard, {
          item: props.item,
          isMobile: props.isMobile,
          getPlaylistItems: () => homeLists[section],
        });
      },
    });
  }

  function sectionResult(result, items) {
    return {
      items,
      hasMore: Boolean(result?.hasMore),
      notice: result?.notice ? translateNotice(result.notice) : undefined,
    };
  }

  return {
    page: {
      label: t("manifest.name"),
      title: t("manifest.name"),
      icon: "tv",
      toolbarActions: computed(() => [{
        label: auth.value?.loggedIn ? accountLabel() : t("accountSignIn"),
        ...(auth.value?.loggedIn ? { dot: "success" } : {}),
        onClick: openAccount,
      }, {
        label: auth.value?.loggedIn || subsCount.value > 0 ? t("manageSubs", { count: subsCount.value }) : t("importSubs"),
        onClick: openSubscriptions,
      }]),
      component: YouTubePage,
    },
    homeSections: [{
      id: "yt-updates",
      label: t("homeUpdates"),
      layout: "tile-row",
      defaultOrder: 26,
      itemKey: videoKey,
      itemComponent: sectionCard("YlyHomeUpdatesCard", "row"),
      async load({ signal } = {}) {
        const result = await ctx.plugin.invoke("homeVideos", { limit: 12 });
        const items = mergeVideos([], list(result?.items));
        if (!signal?.aborted) homeLists.row = items;
        return items;
      },
      morePage: {
        title: t("homeUpdates"),
        layout: "tile-grid",
        pageSize: PAGE_SIZE,
        itemKey: videoKey,
        itemComponent: sectionCard("YlyMoreUpdatesCard", "more"),
        emptyText: t("emptyFeed"),
        async load({ page, pageSize, signal }) {
          if (page === 1) moreCursors = new Map();
          const cursors = moreCursors;
          const result = await ctx.plugin.invoke("listFeed", {
            tab: "updates", subFilter: "", keyword: "", page, pageSize, cursor: cursors.get(page) ?? "", forceRefresh: false,
          });
          const items = mergeVideos([], list(result?.items));
          if (!signal?.aborted && moreCursors === cursors) {
            if (result?.nextCursor) cursors.set(page + 1, result.nextCursor);
            homeLists.more = page === 1 ? items : mergeVideos(homeLists.more, items);
          }
          return sectionResult(result, items);
        },
      },
    }],
    searchSections: [{
      id: "yt-search",
      label: t("searchSection"),
      layout: "tile-grid",
      order: 55,
      showInAll: true,
      pageSize: 20,
      itemKey: videoKey,
      itemComponent: sectionCard("YlySearchCard", "search"),
      emptyText: t("emptySearch"),
      async search({ keyword, page, pageSize, signal }) {
        if (page === 1 || searchState.keyword !== keyword || searchState.pageSize !== pageSize) {
          searchState = { keyword, pageSize, cursors: new Map() };
        }
        const state = searchState;
        const result = await ctx.plugin.invoke("searchVideos", { keyword, page, pageSize, cursor: state.cursors.get(page) ?? "" });
        const items = mergeVideos([], list(result?.items));
        if (!signal?.aborted && state === searchState) {
          if (result?.nextCursor) state.cursors.set(page + 1, result.nextCursor);
          homeLists.search = page === 1 ? items : mergeVideos(homeLists.search, items);
        }
        return sectionResult(result, items);
      },
    }],
    dispose() {
      disposed = true;
      accountDialog?.close();
      subscriptionDialog?.close();
      pageSnapshot = null;
      disposeTranslations();
    },
  };
}

export default register;
