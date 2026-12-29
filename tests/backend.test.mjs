import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";

const source = readFileSync(new URL("../backend.js", import.meta.url), "utf8");
const manifest = JSON.parse(readFileSync(new URL("../plugin.json", import.meta.url), "utf8"));
const script = new vm.Script(source, { filename: "backend.js" });
const VIDEO = "TestVideo01";
const SECOND = "TestVideo02";
const THIRD = "TestVideo03";
const CHANNEL = "UCBJycsmduvYEL83R_U4JriQ";
const PLAYLIST = "PLabcdef123456";
const IOS_UA = "com.google.ios.youtube/20.10.4 (iPhone16,2; U; CPU iOS 18_3_2 like Mac OS X;)";
const CDN = "https://rr1---example.googlevideo.com";
const VTT = "text/vtt; charset=utf-8";

function channelId(index) {
  return "UC" + String(index).padStart(22, "0");
}

function asBase64(bytes) {
  return btoa(Array.from(bytes, byte => String.fromCharCode(byte)).join(""));
}

function createSandbox(transport, settings = {}) {
  const kv = new Map();
  const cache = new Map();
  const requests = [];
  const batches = [];
  const ranges = [];
  let now = Date.now();

  async function send(url, options) {
    const { timeoutMs = 10000, ...init } = options;
    requests.push({ url, timeoutMs, ...init });
    return transport(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
  }

  async function one(url, options) {
    const response = await send(url, options);
    const body = options.method === "HEAD" ? "" : await response.text();
    return { ok: response.ok, status: response.status, url: response.url || url,
      headers: { get: name => response.headers.get(name) }, text: () => body, json: () => JSON.parse(body) };
  }

  const host = {
    settings: { get: key => settings[key] },
    kv: {
      get(key) {
        const entry = kv.get(key);
        return entry && entry.expires > now ? { found: true, value: structuredClone(entry.value) } : { found: false };
      },
      set(key, value, options) {
        assert.equal(options?.scope, undefined);
        const ttl = options?.ttlSec;
        kv.set(key, { value: structuredClone(value), ttl, expires: ttl ? now + ttl * 1000 : Infinity });
      },
    },
    cache: {
      get(key, options) {
        const entry = cache.get(key);
        assert.equal(options.encoding, key.startsWith("yt:sidx:") || key.startsWith("yt:img:") ? "base64" : "utf8");
        if (!entry || entry.expires <= now) return { found: false };
        return options.encoding === "base64" ? { found: true, valueBase64: asBase64(entry.bytes), contentType: entry.contentType } :
          { found: true, value: entry.body, contentType: entry.contentType };
      },
      put(key, body, { ttlSec, contentType }) {
        assert.equal(contentType, VTT);
        cache.set(key, { body, contentType, ttl: ttlSec, expires: now + ttlSec * 1000 });
        return { ok: true };
      },
      delete(key) {
        cache.delete(key);
        return { ok: true };
      },
      async fetchToCache({ key, url, headers, ttlSec, timeoutMs, maxBytes }) {
        const isRange = Boolean(headers?.Range);
        if (isRange) assert.match(headers.Range, /^bytes=\d+-\d+$/);
        const response = await send(url, { headers, timeoutMs });
        const status = response.status;
        if (isRange ? status !== 206 : (status < 200 || status >= 300)) {
          if (isRange) ranges.push({ url, range: headers.Range, status });
          await response.body?.cancel();
          throw new Error("Upstream HTTP " + status);
        }
        const bytes = new Uint8Array(await response.arrayBuffer());
        assert.ok(bytes.length <= maxBytes);
        const contentType = response.headers.get("content-type") || "";
        if (isRange) ranges.push({ url, range: headers.Range, status, bytes });
        cache.set(key, { bytes, contentType, ttl: ttlSec, expires: now + ttlSec * 1000 });
        return { ok: true, size: bytes.length, contentType };
      },
    },
    crypto: {
      randomHex: bytes => randomBytes(bytes).toString("hex"),
      hash: (algorithm, input) => createHash(algorithm).update(Uint8Array.from(atob(input), char => char.charCodeAt(0))).digest("base64"),
    },
    async fetch(target, options = {}) {
      if (!Array.isArray(target)) return one(target, options);
      assert.ok(target.length > 0 && target.length <= 8);
      const log = { size: target.length, maxInFlight: 0 };
      batches.push(log);
      let inFlight = 0;
      return Promise.all(Array.from(target, async ({ url, ...init }) => {
        inFlight++;
        log.maxInFlight = Math.max(log.maxInFlight, inFlight);
        try { return await one(url, init); }
        catch (error) { return { ok: false, error: error.message, status: 0 }; }
        finally { inFlight--; }
      }));
    },
    serve: {
      signUrl(route, params, options) {
        assert.ok(manifest.contributes.serve.some(entry => entry.route === route && entry.auth === "signed"));
        assert.match(options.pathSuffix, /^[a-z]+\.[a-z0-9]+$/);
        assert.ok(options.ttlSec > 0);
        const url = new URL("https://movie.invalid/s/plugins/" + manifest.id + "/" + route + "/" + options.pathSuffix);
        for (const [name, value] of Object.entries(params)) url.searchParams.set(name, String(value));
        for (const [name, value] of Object.entries({ u: "test", sig: "mock-signature", exp: now / 1000 + options.ttlSec })) {
          assert.equal(Object.hasOwn(params, name), false);
          url.searchParams.set(name, String(value));
        }
        return url.href;
      },
    },
  };

  function load() {
    const module = { exports: {} };
    const context = vm.createContext({ module, host, URL, URLSearchParams, atob, btoa, TextEncoder, TextDecoder,
      Date: class extends Date { static now() { return now; } } }, { codeGeneration: { strings: false, wasm: false } });
    for (const key of ["process", "Buffer", "require", "setTimeout", "setInterval", "fetch"]) {
      assert.equal(vm.runInContext("typeof " + key, context), "undefined");
    }
    script.runInContext(context);
    return module.exports;
  }

  return {
    kv, cache, requests, batches, ranges,
    advance(ms) { now += ms; },
    async action(name, params) { return structuredClone(await load().actions[name](params)); },
    async route(link, extras = {}) {
      const url = new URL(link);
      assert.equal(url.origin, "https://movie.invalid");
      const parts = url.pathname.split("/");
      const signed = parts[1] === "s";
      if (signed) assert.equal(url.searchParams.get("sig"), "mock-signature");
      const route = signed ? parts[4] : parts[5];
      const query = Object.fromEntries(url.searchParams);
      return structuredClone(await load().serve[route]({ query, ...extras }));
    },
  };
}

function json(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

function requestBody(options) {
  return JSON.parse(options.body);
}

function manifestUris(result, tag = "") {
  assert.equal(result.status, 200, result.body);
  return result.body.split("\n").filter(line => tag ? line.startsWith(tag) : /^https:\/\/movie\.invalid\//.test(line))
    .flatMap(line => tag ? Array.from(line.matchAll(/URI="([^"]+)"/g), match => match[1]) : [line]);
}

test("manifest declares the v2 frontend, permissions, signed routes, and secret settings", () => {
  assert.deepEqual(Object.fromEntries(["apiVersion", "id", "name", "version", "minAppVersion", "author", "repository"]
    .map(key => [key, manifest[key]])), {
    apiVersion: "2.0", id: "lzc-movie-youtube", name: "YouTube 订阅", version: "1.0.2",
    minAppVersion: "1.0.8", author: "AXY520", repository: "https://github.com/AXY520/lzc-movie-youtube",
  });
  assert.deepEqual(manifest.runtime, { backend: "backend.js", frontend: { entry: "frontend.mjs", style: "style.css" } });
  assert.deepEqual(manifest.permissions, ["network:private", "storage"]);
  assert.deepEqual(manifest.contributes.serve, [
    ...["master", "media", "seg", "sub", "vtt", "stream"].map(route => ({ route, auth: "signed" })),
    { route: "img", auth: "user", cache: { scope: "user", ttlSec: 86400 } },
  ]);
  assert.match(manifest.description, /CSV\/OPML.*4K.*AI/);
  assert.equal(manifest.uninstall.dataDescription.en, "Subscribed YouTube channels and playback resume progress");
  const defaults = {
    defaultTab: ["select", "updates", ["updates", "channels", "explore"]],
    preferredQuality: ["select", "2160", ["2160", "1440", "1080", "720", "480"]],
    preferredCodec: ["select", "avc", ["avc", "av1"]],
    subtitleMode: ["select", "auto", ["auto", "original", "off"]],
    enableAiSubtitle: ["boolean", false], aiApiBase: ["string", "https://api.openai.com/v1"],
    aiApiKey: ["password", undefined], aiModel: ["string", "gpt-4o-mini"],
    aiTargetLang: ["select", "zh-CN", ["zh-CN", "zh-TW", "en"]], aiBilingual: ["boolean", true],
    showHomeSection: ["boolean", true], refreshOnOpen: ["boolean", true],
  };
  assert.deepEqual(manifest.settings.map(entry => entry.key), Object.keys(defaults));
  for (const entry of manifest.settings) {
    const [type, initial, values] = defaults[entry.key];
    assert.match(entry.key, /^[a-z][a-zA-Z0-9]*$/);
    assert.equal(entry.type, type);
    assert.equal(entry.default, initial);
    assert.deepEqual(entry.options?.map(option => option.value), values);
    assert.equal(entry.dependsOn, entry.key.startsWith("ai") ? "enableAiSubtitle" : undefined);
    assert.equal(entry.secret, entry.key === "aiApiKey" ? true : undefined);
    assert.equal(entry.frontendReadable, entry.key === "aiApiKey" ? undefined : true);
  }
});

test("RSS batches eight channels, parses entities and metadata, sorts and paginates with per-channel TTL", async () => {
  const sandbox = createSandbox((url) => {
    const ref = new URL(url);
    assert.equal(ref.pathname, "/feeds/videos.xml");
    const channel = ref.searchParams.get("channel_id");
    const index = Number(channel.slice(2));
    if (index === 9) throw new Error("one RSS server failed");
    const video = "RssVideo" + String(index).padStart(3, "0");
    return new Response('<feed xmlns:yt="urn:yt" xmlns:media="urn:media"><entry><yt:videoId>' + video +
      "</yt:videoId><yt:channelId>" + channel + "</yt:channelId><title>视频 &amp; &lt;标签&gt;</title>" +
      "<author><name>频道 &#x4e00;</name></author><published>2026-01-0" + index + "T12:00:00Z</published>" +
      '<media:thumbnail url="https://i.ytimg.com/x.jpg?a=1&amp;b=2"/>' +
      "<media:statistics views='1234'/></entry></feed>");
  });
  await sandbox.action("importSubscriptions", { text: Array.from({ length: 9 }, (_, i) => channelId(i + 1)).join("\n") });
  const first = await sandbox.action("listFeed", { tab: "updates", pageSize: 3 });
  assert.deepEqual(first.items.map(item => item.videoId), ["RssVideo008", "RssVideo007", "RssVideo006"]);
  assert.equal(first.items[0].title, "视频 & <标签>");
  assert.equal(first.items[0].channel.name, "频道 一");
  assert.equal(first.items[0].channel.subscribed, true);
  assert.equal(first.items[0].views, 1234);
  assert.equal(first.items[0].cover, "https://i.ytimg.com/x.jpg?a=1&b=2");
  assert.equal(first.items[0].publishedAt, "2026-01-08T12:00:00.000Z");
  assert.equal(first.subsCount, 9);
  assert.equal(first.hasMore, true);
  assert.match(first.notice, /1 个频道/);
  assert.deepEqual(sandbox.batches, [{ size: 8, maxInFlight: 8 }, { size: 1, maxInFlight: 1 }]);
  const second = await sandbox.action("listFeed", { tab: "channels", subFilter: "all", page: 2, pageSize: 3 });
  assert.equal(second.activeSubFilter, "all");
  assert.deepEqual(second.items.map(item => item.videoId), ["RssVideo005", "RssVideo004", "RssVideo003"]);
  assert.equal(sandbox.requests.length, 10);
  assert.equal(sandbox.kv.get("rss:v1:" + channelId(1)).ttl, 300);
  assert.equal((await sandbox.action("homeVideos", { limit: 1 })).items[0].videoId, "RssVideo008");
  await sandbox.action("listFeed", { forceRefresh: true });
  assert.deepEqual(sandbox.batches.slice(-2).map(batch => batch.size), [8, 1]);
  sandbox.advance(301000);
  await sandbox.action("listFeed");
  assert.deepEqual(sandbox.batches.slice(-2).map(batch => batch.size), [8, 1]);
});

function mockVideo(videoId, title = videoId) {
  return { videoId, title: { runs: [{ text: title }] }, lengthText: { simpleText: "12:34" },
    shortBylineText: { runs: [{ text: "MKBHD", navigationEndpoint: { browseEndpoint: { browseId: CHANNEL } } }] } };
}

function lockup(videoId) {
  return { lockupViewModel: {
    contentType: "LOCKUP_CONTENT_TYPE_VIDEO", contentId: videoId,
    metadata: { lockupMetadataViewModel: { title: { content: "Lockup" }, metadata: { contentMetadataViewModel: {
      metadataRows: [{ metadataParts: [{ text: { content: "12K views" } }, { text: { content: "2 days ago" } }] }],
    } } } },
    contentImage: { thumbnailViewModel: { image: { sources: [{ url: "https://i.ytimg.com/a.jpg" }] }, overlays: [
      { thumbnailBottomOverlayViewModel: { badges: [{ thumbnailBadgeViewModel: { text: "4:33" } }] } },
    ] } },
  } };
}

function next(token) {
  return { continuationItemRenderer: { continuationEndpoint: { continuationCommand: { token } } } };
}

test("browse, links and search accept lockups and legacy renderers with scoped continuation", async () => {
  const sandbox = createSandbox((url, options) => {
    const path = new URL(url).pathname.split("v1/")[1];
    const body = requestBody(options);
    assert.equal(body.context.client.clientName, "WEB");
    assert.equal(body.context.client.clientVersion, "2.20250312.04.00");
    if (path === "navigation/resolve_url") {
      assert.equal(body.url, "https://www.youtube.com/@mkbhd");
      return json({ endpoint: { browseEndpoint: { browseId: CHANNEL } } });
    }
    if (body.continuation) {
      assert.equal(body.continuation, path === "search" ? "search-token" : "browse-token");
      return json({ onResponseReceivedActions: [{ appendContinuationItemsAction: { continuationItems: [
        { compactVideoRenderer: mockVideo(SECOND) }, { gridVideoRenderer: mockVideo(THIRD) },
      ] } }] });
    }
    if (path === "search") {
      assert.equal(body.query, "technology");
      return json({ contents: [{ channelRenderer: { channelId: CHANNEL, title: "MKBHD" } },
        { videoRenderer: mockVideo(VIDEO) }, next("search-token")] });
    }
    assert.equal(path, "browse");
    if (body.browseId === "VL" + PLAYLIST) {
      return json({ metadata: { playlistMetadataRenderer: { title: "Playlist title" } },
        contents: [{ playlistVideoRenderer: mockVideo(SECOND) }] });
    }
    assert.equal(body.browseId, CHANNEL);
    assert.equal(body.params, "EgZ2aWRlb3PyBgQKAjoA");
    return json({ metadata: { channelMetadataRenderer: { title: "MKBHD", externalId: CHANNEL } },
      contents: [lockup(VIDEO), { videoRenderer: mockVideo(VIDEO) }, { gridVideoRenderer: mockVideo(SECOND) }, next("browse-token")] });
  });

  const initial = await sandbox.action("listFeed", { keyword: "@mkbhd", pageSize: 1 });
  assert.equal(initial.items[0].title, "Lockup");
  assert.equal(initial.items[0].duration, 273);
  assert.equal(initial.items[0].viewsText, "12K views");
  assert.equal(initial.items[0].channel.channelId, CHANNEL);
  assert.equal(initial.matchedChannels[0].name, "MKBHD");
  const buffered = await sandbox.action("listFeed", { keyword: "@mkbhd", cursor: initial.nextCursor, page: 2, pageSize: 1 });
  assert.equal(sandbox.requests.length, 2);
  assert.deepEqual(buffered.items.map(item => item.videoId), [SECOND]);
  const more = await sandbox.action("listFeed", { keyword: "@mkbhd", cursor: buffered.nextCursor, page: 3, pageSize: 1 });
  assert.deepEqual(more.items.map(item => item.videoId), [THIRD]);
  assert.equal(more.hasMore, false);
  const search = await sandbox.action("listFeed", { keyword: "technology", pageSize: 1 });
  assert.deepEqual(search.matchedChannels.map(channel => channel.channelId), [CHANNEL]);
  const searched = await sandbox.action("searchVideos", { keyword: "technology", cursor: search.nextCursor, pageSize: 2 });
  assert.deepEqual(searched.items.map(item => item.videoId), [SECOND, THIRD]);
  const playlist = await sandbox.action("searchVideos", { keyword: "https://www.youtube.com/playlist?list=" + PLAYLIST });
  assert.equal(playlist.items[0].playlistId, PLAYLIST);
  assert.equal(playlist.items[0].videoId, SECOND);
});

test("explore hides topic channel banner and extracts collab video authors; serve.img proxies YouTube images only", async () => {
  const thumbBytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
  const sandbox = createSandbox((url) => {
    if (url === "https://i.ytimg.com/vi/TestVideo01/hqdefault.jpg") {
      return new Response(thumbBytes, { status: 200, headers: { "Content-Type": "image/jpeg" } });
    }
    if (url === "https://i.ytimg.com/vi/LargeImg001/maxresdefault.jpg") {
      return new Response(new Uint8Array(1024 * 1024 + 8), { status: 200, headers: { "Content-Type": "image/webp" } });
    }
    return json({
      metadata: { channelMetadataRenderer: { title: "音乐", externalId: "UC-9-kyTW8ZkZNDHQJ6FgpwQ" } },
      contents: [{
        lockupViewModel: {
          contentType: "LOCKUP_CONTENT_TYPE_VIDEO", contentId: VIDEO,
          metadata: { lockupMetadataViewModel: {
            title: { content: "Emi Blue - LOBA" },
            metadata: { contentMetadataViewModel: { metadataRows: [
              { metadataParts: [{ text: { content: "Emi Blue和Psycodelia Music 1" } }] },
              { metadataParts: [{ text: { content: "2368万次观看" } }, { text: { content: "2个月前" } }] },
            ] } },
          } },
          contentImage: { thumbnailViewModel: { image: { sources: [{ url: "https://i.ytimg.com/vi/TestVideo01/hqdefault.jpg" }] } } },
        },
      }],
    });
  });

  const explored = await sandbox.action("listFeed", { tab: "explore", subFilter: "music" });
  assert.deepEqual(explored.matchedChannels, []);
  assert.equal(explored.items[0].channel.name, "Emi Blue和Psycodelia Music 1");

  assert.equal((await sandbox.route("https://movie.invalid/api/plugins/lzc-movie-youtube/serve/img?url=https://evil.example/a.jpg")).status, 400);
  assert.equal((await sandbox.route("https://movie.invalid/api/plugins/lzc-movie-youtube/serve/img?url=http://i.ytimg.com/vi/a/hqdefault.jpg")).status, 400);

  const small = await sandbox.route("https://movie.invalid/api/plugins/lzc-movie-youtube/serve/img?url=" + encodeURIComponent("https://i.ytimg.com/vi/TestVideo01/hqdefault.jpg"));
  assert.equal(small.kind, "body");
  assert.equal(small.status, 200);
  assert.equal(small.contentType, "image/jpeg");
  assert.equal(small.cacheTtlSec, 86400);
  assert.equal(small.bodyBase64, asBase64(thumbBytes));

  const large = await sandbox.route("https://movie.invalid/api/plugins/lzc-movie-youtube/serve/img?url=" + encodeURIComponent("https://i.ytimg.com/vi/LargeImg001/maxresdefault.jpg"));
  assert.equal(large.kind, "cacheFile");
  assert.equal(large.contentType, "image/webp");
  assert.equal(large.cacheTtlSec, 86400);
});

test("mixed RFC4180 CSV, OPML and plain channel imports deduplicate across VM instances", async () => {
  const handles = Array.from({ length: 9 }, (_, i) => "@user" + i);
  const sandbox = createSandbox((url, options) => {
    assert.match(url, /navigation\/resolve_url/);
    const handle = new URL(requestBody(options).url).pathname.slice(1);
    if (handle === "@failed") return json({}, 404);
    return json({ endpoint: { browseEndpoint: { browseId: handle === "@mkbhd" ? CHANNEL :
      channelId(100 + handles.indexOf(handle)) } } });
  });
  const input = '\uFEFF"Channel Id","Channel Url","Channel Title"\r\n' +
    '"' + CHANNEL + '","https://www.youtube.com/@mkbhd","Brownlee, \"\"Marques\"\"\r\nMedia"\r\n' +
    '<opml version="1.0"><head><title>Subscriptions</title></head><body><outline text="Tech &gt; Media" xmlUrl="' +
    'https://www.youtube.com/feeds/videos.xml?channel_id=' + channelId(2) + '&amp;flag=1" /></body></opml>\n' +
    "youtube.com/channel/" + channelId(3) + "\n@mkbhd\n@failed\ninvalid\n" + handles.join("\n");
  const result = await sandbox.action("importSubscriptions", { text: input });
  assert.equal(result.ok, true);
  assert.equal(result.added, 12);
  assert.equal(result.existing, 1);
  assert.equal(result.failed, 2);
  assert.equal(result.total, 12);
  assert.equal(result.items.find(channel => channel.channelId === CHANNEL).name, 'Brownlee, "Marques"\r\nMedia');
  assert.equal(result.items.find(channel => channel.channelId === channelId(2)).name, "Tech > Media");
  assert.deepEqual(sandbox.batches.map(entry => entry.maxInFlight), [8, 3]);
  assert.deepEqual((await sandbox.action("listSubscriptions")).items, result.items);
  assert.equal((await sandbox.action("importSubscriptions", { text: "@mkbhd" })).existing, 1);
  assert.equal((await sandbox.action("toggleSubscription", { channelId: CHANNEL })).subscribed, false);
  assert.equal((await sandbox.action("listSubscriptions")).items.length, 11);
});

function makeSidx(version, { prefix = 0, tail = 0, firstOffset = 0 } = {}) {
  const size = (version === 0 ? 32 : 40) + 24;
  const bytes = new Uint8Array(prefix + size + tail);
  const view = new DataView(bytes.buffer);
  if (prefix) {
    view.setUint32(0, prefix);
    view.setUint32(4, 0x66726565);
  }
  view.setUint32(prefix, size);
  view.setUint32(prefix + 4, 0x73696478);
  view.setUint8(prefix + 8, version);
  view.setUint32(prefix + 16, 1000);
  view.setUint32(prefix + (version === 0 ? 24 : 32), firstOffset);
  const entries = prefix + (version === 0 ? 32 : 40);
  view.setUint16(entries - 2, 2);
  view.setUint32(entries, 1200);
  view.setUint32(entries + 4, 1500);
  view.setUint32(entries + 12, 2400);
  view.setUint32(entries + 16, 2000);
  if (tail) {
    view.setUint32(prefix + size, tail);
    view.setUint32(prefix + size + 4, 0x66726565);
  }
  return bytes;
}

const INDEX_V0 = makeSidx(0);
const INDEX_V1 = makeSidx(1, { prefix: 8, tail: 8, firstOffset: 16 });

function mockPlayer(generation = 1, options = {}) {
  function track(itag, codecs, extra, index = INDEX_V0) {
    const height = extra.height;
    return {
      itag, url: CDN + "/g" + generation + "/" + itag + "-" + (extra.audioTrack?.id || "video"),
      mimeType: (height ? "video/mp4" : "audio/mp4") + '; codecs="' + codecs + '"',
      initRange: { start: "0", end: "599" }, indexRange: { start: "600", end: String(599 + index.byteLength) },
      contentLength: "15000", bitrate: height ? height * 1000 : 128000, ...extra,
    };
  }
  const dimensions = height => ({ height, width: Math.round(height * 16 / 9), qualityLabel: height + "p", fps: 30 });
  const adaptiveFormats = [
    track(401, "av01.0.12M.08", dimensions(2160), INDEX_V1),
    track(400, "av01.0.08M.08", dimensions(1440)),
    track(399, "av01.0.08M.08", dimensions(1080)),
    track(137, "avc1.640028", dimensions(1080)),
    track(136, "avc1.4d401f", dimensions(720)),
    track(140, "mp4a.40.2", { audioTrack: { id: "en.4", displayName: "English", audioIsDefault: true } }),
    track(140, "mp4a.40.2", { audioTrack: { id: "es.4", displayName: "Español" } }),
  ];
  const captionTracks = [
    { vssId: ".en", baseUrl: "https://www.youtube.com/api/timedtext?lang=en", languageCode: "en", name: "English" },
    { vssId: "a.zh", baseUrl: "https://www.youtube.com/api/timedtext?lang=zh", languageCode: "zh-CN", name: "中文", kind: "asr" },
  ];
  return {
    playabilityStatus: { status: "OK" },
    videoDetails: { videoId: VIDEO, title: "A video", lengthSeconds: "2000", author: "MKBHD", channelId: CHANNEL,
      thumbnail: { thumbnails: [{ url: "https://i.ytimg.com/mock.jpg" }] }, viewCount: "5000", shortDescription: "Demo" },
    microformat: { playerMicroformatRenderer: { publishDate: "2026-01-01" } },
    captions: { playerCaptionsTracklistRenderer: { captionTracks } },
    streamingData: { adaptiveFormats: options.native || options.progressive ? [] : adaptiveFormats,
      hlsManifestUrl: options.native ? CDN + "/g" + generation + "/master.m3u8" : undefined,
      formats: [{ url: CDN + "/g" + generation + "/file.mp4", mimeType: 'video/mp4; codecs="avc1.640028, mp4a.40.2"', height: 360 }] },
  };
}

function checkIos(options) {
  const request = requestBody(options);
  assert.deepEqual(request.context.client, { clientName: "IOS", clientVersion: "20.10.4", deviceMake: "Apple",
    deviceModel: "iPhone16,2", osName: "iPhone", osVersion: "18.3.2.22D82", hl: "zh-CN", gl: "US" });
  assert.equal(options.headers["User-Agent"], IOS_UA);
}

test("DASH master sorts codec and quality, exposes AAC and subtitles, and parses sidx v0 and v1", async () => {
  const sandbox = createSandbox((url, options) => {
    const location = new URL(url);
    if (location.pathname.endsWith("/player")) {
      checkIos(options);
      return json(mockPlayer());
    }
    if (location.pathname.endsWith("/api/timedtext")) {
      assert.equal(location.searchParams.has("tlang"), false);
      return json({ events: [{ tStartMs: 500, dDurationMs: 1200, segs: [{ utf8: "Caption <sample> & text" }] }] });
    }
    assert.match(options.headers.Range, /^bytes=600-/);
    const bytes = location.pathname.includes("/401-") ? INDEX_V1 : INDEX_V0;
    return new Response(bytes, { status: 206 });
  }, { enableAiSubtitle: true, aiApiBase: "http://127.0.0.1:11434/v1", aiModel: "test" });
  const inspected = await sandbox.action("inspectVideo", { videoId: VIDEO });
  assert.ok(inspected.ok);
  assert.deepEqual(inspected.qualities.map(quality => quality.height), [2160, 1440, 1080, 720]);
  assert.deepEqual(new Set(inspected.qualities[2].codecs), new Set(["av1", "avc"]));
  assert.deepEqual(inspected.audioTracks.map(track => track.lang), ["en", "es"]);
  assert.equal(inspected.aiSubtitleConfigured, true);
  await sandbox.action("reportProgress", { itemId: "yt:" + VIDEO, positionSec: 123.5, durationSec: 2000 });
  const prepared = await sandbox.action("preparePlay", { videoId: VIDEO, quality: 1080, audioLang: "es",
    playlist: [{ videoId: SECOND, title: "Other" }, { videoId: VIDEO }, { videoId: SECOND }] });
  assert.equal(prepared.ok, true);
  assert.equal(prepared.startIndex, 1);
  assert.equal(prepared.items.length, 2);
  assert.equal(prepared.items[1].startTime, 123.5);
  assert.equal(prepared.subtitleCount, 3);
  assert.equal(prepared.aiSubtitleActive, true);
  assert.ok(prepared.items.every(item => !Object.hasOwn(item, "headers")));
  const master = await sandbox.route(prepared.items[1].url);
  assert.match(master.body, /#EXT-X-VERSION:7/);
  assert.match(master.body, /NAME="Español",LANGUAGE="es",DEFAULT=YES,AUTOSELECT=YES/);
  assert.match(master.body, /NAME="English",LANGUAGE="en",DEFAULT=NO/);
  assert.match(master.body, /NAME="AI 双语 \(中\/原\)",LANGUAGE="zh-CN",DEFAULT=YES/);
  assert.match(master.body, /NAME="中文"/);
  const video = manifestUris(master);
  assert.deepEqual(video.map(url => new URL(url).searchParams.get("track")), ["v137", "v136", "v400", "v401"]);
  assert.match(master.body, /RESOLUTION=1920x1080,CODECS="avc1\.640028,mp4a\.40\.2",AUDIO="audio".*,SUBTITLES="subs"/);
  for (const [link, offset] of [[video[0], 656], [video[3], 688]]) {
    const media = await sandbox.route(link);
    assert.match(media.body, /#EXT-X-MAP:URI="[^"]+",BYTERANGE="600@0"/);
    assert.match(media.body, new RegExp("#EXT-X-BYTERANGE:1200@" + offset + "\\b"));
    assert.match(media.body, new RegExp("#EXT-X-BYTERANGE:2400@" + (offset + 1200) + "\\b"));
    const proxy = await sandbox.route(manifestUris(media)[0]);
    assert.deepEqual(proxy, { kind: "proxyStream", url: CDN + "/g1/" + (offset === 656 ? "137" : "401") + "-video",
      headers: { "User-Agent": IOS_UA }, cacheTtlSec: 300 });
  }
  assert.equal(sandbox.ranges.length, 2);
  await sandbox.route(video[0]);
  assert.equal(sandbox.ranges.length, 2);
  const native = manifestUris(master, "#EXT-X-MEDIA:TYPE=SUBTITLES").find(url => new URL(url).searchParams.get("caption") === ".en");
  const sub = await sandbox.route(native);
  assert.match(sub.body, /#EXT-X-TARGETDURATION:2001\b/);
  const vttUrl = manifestUris(sub)[0];
  const result = await sandbox.route(vttUrl);
  assert.equal(result.kind, "cacheFile");
  assert.equal(result.key, "yt:vtt:v1:" + VIDEO + ":en:manual");
  assert.match(sandbox.cache.get(result.key).body, /00:00:00\.500 --> 00:00:01\.700\nCaption &lt;sample&gt; &amp; text/);
  assert.equal(sandbox.cache.get(result.key).ttl, 86400);
  const played = await sandbox.action("reportProgress", { videoId: VIDEO, positionSec: 1980, durationSec: 2000, trigger: "close" });
  assert.deepEqual(played, { ok: true, progressSec: 0, completed: true });
  assert.equal((await sandbox.action("inspectVideo", { videoId: VIDEO })).completed, true);
  const off = await sandbox.action("preparePlay", { videoId: VIDEO, codec: "av1", quality: 1080, subtitleId: "off" });
  assert.equal(off.items[0].startTime, 0);
  const noSubtitle = await sandbox.route(off.items[0].url);
  assert.equal(new URL(manifestUris(noSubtitle)[0]).searchParams.get("track"), "v399");
  assert.doesNotMatch(noSubtitle.body, /SUBTITLES/);
});

test("AI subtitles send concurrent 40-cue blocks, retain failed blocks and return cached VTT", async () => {
  const events = Array.from({ length: 362 }, (_, i) => ({
    tStartMs: i * 3100, dDurationMs: 2500, segs: [{ utf8: "Original " + i }],
  }));
  const seen = [];
  const sandbox = createSandbox((url, options) => {
    const path = new URL(url).pathname;
    if (path.endsWith("/player")) return json(mockPlayer());
    if (path === "/api/timedtext") return json({ events });
    assert.equal(url, "http://localhost:11434/v1/chat/completions");
    assert.equal(options.headers.Authorization, "Bearer mock-token");
    const block = JSON.parse(requestBody(options).messages[1].content);
    seen.push(block.length);
    if (block[0] === "Original 80") throw new Error("one translator unavailable");
    const translated = block.map(line => line.replace("Original", "译文"));
    return json({ choices: [{ message: { content: JSON.stringify(translated) } }] });
  }, { enableAiSubtitle: true, aiApiBase: "http://localhost:11434/v1/", aiApiKey: "Bearer mock-token", aiModel: "local-model" });
  const playback = await sandbox.action("preparePlay", { videoId: VIDEO });
  const master = await sandbox.route(playback.items[0].url);
  const ai = manifestUris(master, "#EXT-X-MEDIA:TYPE=SUBTITLES")[0];
  const vttUrl = manifestUris(await sandbox.route(ai))[0];
  const response = await sandbox.route(vttUrl);
  assert.equal(response.kind, "cacheFile");
  assert.match(response.key, /^yt:vtt:v1:TestVideo01:en:manual:ai:[a-z\d_-]{43}$/i);
  assert.doesNotMatch(response.key, /mock-token/);
  const cached = sandbox.cache.get(response.key);
  assert.equal(cached.ttl, 604800);
  assert.match(cached.body, /译文 79\nOriginal 79\n/);
  assert.match(cached.body, /\nOriginal 80\n\n/);
  assert.doesNotMatch(cached.body, /译文 80\n/);
  assert.match(cached.body, /译文 361\nOriginal 361\n/);
  assert.deepEqual(seen, [...Array(9).fill(40), 2]);
  assert.deepEqual(sandbox.batches, [{ size: 8, maxInFlight: 8 }, { size: 2, maxInFlight: 2 }]);
  assert.ok(sandbox.requests.filter(request => request.url.includes("chat/completions")).every(request => request.timeoutMs === 20000));
  const count = sandbox.requests.length;
  assert.deepEqual(await sandbox.route(vttUrl), response);
  assert.equal(sandbox.requests.length, count);
});

test("captions consolidate ASR roll-up and fall back to upstream VTT on invalid JSON3", async () => {
  const sandbox = createSandbox((url) => {
    const location = new URL(url);
    if (location.pathname.endsWith("/player")) return json(mockPlayer());
    const lang = location.searchParams.get("lang");
    const format = location.searchParams.get("fmt");
    if (lang === "en") {
      return format === "json3" ? json({ events: [] }) :
        new Response("WEBVTT\n\n00:00.100 --> 00:01.100 align:start\n<c>VTT &amp; sample</c>\n");
    }
    return json({ events: [
      { tStartMs: 0, dDurationMs: 1000, segs: [{ utf8: "自动" }] },
      { tStartMs: 800, dDurationMs: 800, aAppend: 1, segs: [{ utf8: "字幕" }] },
      { tStartMs: 1300, dDurationMs: 700, segs: [{ utf8: "自动字幕" }] },
    ] });
  });
  const result = await sandbox.action("preparePlay", { videoId: VIDEO });
  const urls = manifestUris(await sandbox.route(result.items[0].url), "#EXT-X-MEDIA:TYPE=SUBTITLES");
  for (const url of urls) {
    const vtt = await sandbox.route(manifestUris(await sandbox.route(url))[0]);
    const body = sandbox.cache.get(vtt.key).body;
    if (vtt.key.includes("zh-CN")) {
      assert.equal(body.match(/自动字幕/g)?.length, 1);
      assert.match(body, /00:00:00\.000 --> 00:00:02\.000/);
    } else {
      assert.match(body, /00:00:00\.100 --> 00:00:01\.100\nVTT &amp; sample/);
    }
  }
});

test("proxyStream renews stale DASH URLs on 403 and handles the host's unmarked retry window", async () => {
  let calls = 0;
  const sandbox = createSandbox((url, options) => {
    assert.match(url, /\/player/);
    checkIos(options);
    return json(mockPlayer(++calls));
  });
  const prepared = await sandbox.action("preparePlay", { videoId: VIDEO });
  const master = await sandbox.route(prepared.items[0].url);
  const mediaTrack = new URL(manifestUris(master)[0]);
  const seg = mediaTrack.href.replace("/media/media.m3u8", "/seg/segment.m4s");
  assert.match((await sandbox.route(seg)).url, /\/g1\//);
  sandbox.advance(100);
  assert.match((await sandbox.route(seg, { upstreamStatus: 403 })).url, /\/g2\//);
  sandbox.advance(2000);
  assert.match((await sandbox.route(seg)).url, /\/g3\//);
  assert.equal(calls, 3);
});

test("ANDROID and ANDROID_VR are fallbacks and progressive MP4 goes directly through the Go proxy", async () => {
  const clients = [];
  const sandbox = createSandbox((url, options) => {
    assert.match(url, /\/player/);
    const client = requestBody(options).context.client;
    clients.push(client.clientName);
    if (client.clientName === "IOS" || client.clientName === "ANDROID") {
      return json({ playabilityStatus: { status: "ERROR" } });
    }
    assert.deepEqual(client, { clientName: "ANDROID_VR", clientVersion: "1.61.48", deviceMake: "Oculus",
      deviceModel: "Quest 3", osName: "Android", osVersion: "12L", androidSdkVersion: 32, hl: "zh-CN", gl: "US" });
    return json(mockPlayer(clients.length, { progressive: true }));
  });
  const result = await sandbox.action("preparePlay", { videoId: VIDEO });
  assert.equal(result.mode, "mp4");
  assert.equal(result.subtitleCount, 0);
  assert.equal((await sandbox.route(result.items[0].url)).url, CDN + "/g3/file.mp4");
  sandbox.advance(1700);
  assert.equal((await sandbox.route(result.items[0].url, { retry: { status: 401 } })).url, CDN + "/g6/file.mp4");
  assert.deepEqual(clients, ["IOS", "ANDROID", "ANDROID_VR", "IOS", "ANDROID", "ANDROID_VR"]);
});

test("invalid sidx uses an exact full fragment range without loading the video in JS", async () => {
  const sandbox = createSandbox((url, options) => {
    if (url.includes("/player")) return json(mockPlayer());
    assert.ok(options.headers.Range);
    return new Response(new Uint8Array(INDEX_V1.byteLength), { status: 206 });
  });
  const result = await sandbox.action("preparePlay", { videoId: VIDEO });
  const master = await sandbox.route(result.items[0].url);
  const media = await sandbox.route(manifestUris(master)[0]);
  assert.match(media.body, /#EXTINF:2000\.000000,/);
  assert.match(media.body, /#EXT-X-BYTERANGE:14320@680/);
  assert.equal(sandbox.ranges.length, 1);
  assert.equal((await sandbox.route(manifestUris(media)[0])).kind, "proxyStream");
  assert.equal(sandbox.requests.length, 2);
});

test("a missing index and unknown file size fall back to progressive MP4", async () => {
  const sandbox = createSandbox((url, options) => {
    if (url.includes("/player")) {
      const player = mockPlayer();
      for (const track of player.streamingData.adaptiveFormats) delete track.contentLength;
      return json(player);
    }
    if (options.method === "HEAD") return new Response(null, { status: 405 });
    assert.ok(options.headers.Range);
    return new Response(new Uint8Array(INDEX_V1.byteLength), { status: 206 });
  });
  const result = await sandbox.action("preparePlay", { videoId: VIDEO });
  assert.equal(result.mode, "mp4");
  assert.equal((await sandbox.route(result.items[0].url)).url, CDN + "/g1/file.mp4");
  assert.equal(sandbox.requests.length, 3);
});

test("native HLS rewrites nested variants, audio, captions, keys and segments and renews a segment", async () => {
  let generation = 0;
  const sandbox = createSandbox((url, options) => {
    if (url.includes("/player")) return json(mockPlayer(++generation, { native: true }));
    assert.equal(options.headers["User-Agent"], IOS_UA);
    const parsed = new URL(url);
    if (parsed.pathname.endsWith("master.m3u8")) return new Response([
      "#EXTM3U", "#EXT-X-VERSION:7",
      '#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="a",NAME="English",URI="audio.m3u8"',
      '#EXT-X-MEDIA:TYPE=SUBTITLES,GROUP-ID="s",NAME="upstream",DEFAULT=YES,URI="subs/captions.m3u8"',
      '#EXT-X-STREAM-INF:BANDWIDTH=1800000,AUDIO="a",SUBTITLES="s"', "video.m3u8",
    ].join("\n"));
    if (parsed.pathname.endsWith("video.m3u8")) return new Response([
      "#EXTM3U", "#EXT-X-TARGETDURATION:4", "#EXT-X-MEDIA-SEQUENCE:7",
      '#EXT-X-KEY:METHOD=AES-128,URI="key.bin"', '#EXT-X-MAP:URI="init.m4s"',
      "#EXTINF:4,", "video.m4s",
    ].join("\n"));
    if (parsed.pathname.endsWith("captions.m3u8")) return new Response("#EXTM3U\n#EXTINF:4,\ncaption.webvtt\n");
    throw new Error("The backend must proxy large media via Go");
  });
  const result = await sandbox.action("preparePlay", { videoId: VIDEO });
  const master = await sandbox.route(result.items[0].url);
  assert.doesNotMatch(master.body, /googlevideo\.com|URI="(?:audio|subs)/);
  assert.match(master.body, /NAME="upstream",DEFAULT=NO/);
  const audio = manifestUris(master, "#EXT-X-MEDIA:TYPE=AUDIO")[0];
  const captions = manifestUris(master, "#EXT-X-MEDIA:TYPE=SUBTITLES");
  assert.match(audio, /\/media\/media\.m3u8/);
  assert.equal(captions.length, 3);
  assert.ok(captions.every(url => url.includes("/sub/sub.m3u8")));
  const media = await sandbox.route(manifestUris(master)[0]);
  const [segment] = manifestUris(media);
  const [key] = manifestUris(media, "#EXT-X-KEY");
  const [init] = manifestUris(media, "#EXT-X-MAP");
  assert.equal((await sandbox.route(key)).url, CDN + "/g1/key.bin");
  assert.equal((await sandbox.route(init)).url, CDN + "/g1/init.m4s");
  assert.equal((await sandbox.route(segment)).url, CDN + "/g1/video.m4s");
  sandbox.advance(1900);
  assert.equal((await sandbox.route(segment, { upstreamStatus: 403 })).url, CDN + "/g2/video.m4s");
  const native = captions.find(link => new URL(link).searchParams.get("path"));
  const subs = await sandbox.route(native);
  assert.equal((await sandbox.route(manifestUris(subs)[0])).url, CDN + "/g2/subs/caption.webvtt");
});

test("watch, short, Shorts and live links retain playlist context, including queue selection", async () => {
  const sandbox = createSandbox((url, options) => {
    if (url.includes("/player")) {
      assert.equal(requestBody(options).videoId, VIDEO);
      return json(mockPlayer());
    }
    assert.equal(requestBody(options).browseId, "VL" + PLAYLIST);
    return json({ metadata: { playlistMetadataRenderer: { title: "Example playlist" } }, contents: [
      { playlistVideoRenderer: mockVideo(SECOND) }, { playlistVideoRenderer: mockVideo(VIDEO, "Current") },
    ] });
  });
  for (const url of [
    "https://youtube.com/watch?v=" + VIDEO + "&list=" + PLAYLIST,
    "https://youtu.be/" + VIDEO + "?list=" + PLAYLIST,
    "https://www.youtube.com/shorts/" + VIDEO + "?list=" + PLAYLIST,
    "https://www.youtube.com/live/" + VIDEO + "?list=" + PLAYLIST,
  ]) {
    const { items } = await sandbox.action("searchVideos", { keyword: url });
    assert.equal(items[0].videoId, VIDEO);
    assert.equal(items[0].playlistId, PLAYLIST);
  }
  const inspected = await sandbox.action("inspectVideo", { videoId: VIDEO, playlistId: PLAYLIST });
  assert.equal(inspected.playlist.title, "Example playlist");
  assert.deepEqual(inspected.playlist.items.map(item => item.videoId), [SECOND, VIDEO]);
  const played = await sandbox.action("preparePlay", { videoId: VIDEO, playlistId: PLAYLIST });
  assert.equal(played.startIndex, 1);
  assert.deepEqual(played.items.map(item => item.videoId), [SECOND, VIDEO]);
});

const liveOptions = { skip: process.env.YOUTUBE_SKIP_LIVE === "1" && "YOUTUBE_SKIP_LIVE=1", timeout: 60000 };

test("live YouTube explores categories, proxies real thumbnails and searches videos", liveOptions, async () => {
  const sandbox = createSandbox(fetch);
  const explore = await sandbox.action("listFeed", { tab: "explore", subFilter: "music", pageSize: 8 });
  assert.equal(explore.activeSubFilter, "music");
  assert.deepEqual(explore.matchedChannels, []);
  assert.deepEqual(explore.subFilters.map(filter => filter.value), ["music", "gaming", "news", "live"]);
  assert.ok(explore.items.length > 0, explore.notice || "YouTube's Music category had no video metadata");
  assert.ok(explore.items.every(item => item.channel.name && item.channel.name !== "音乐"),
    "Music explore videos should use real creator names, not the topic channel name");
  const img = await sandbox.route("https://movie.invalid/api/plugins/lzc-movie-youtube/serve/img?url=" + encodeURIComponent(explore.items[0].cover));
  assert.equal(img.status, 200);
  assert.match(img.contentType, /^image\//);
  assert.ok(img.bodyBase64 && img.bodyBase64.length > 100);
  const results = await sandbox.action("searchVideos", { keyword: "Marques Brownlee smartphone review", pageSize: 8 });
  assert.ok(results.items.length > 0, results.notice || "YouTube search returned no videos");
  assert.ok(results.items.every(item => item.videoId.length === 11 && item.title));
});

test("live YouTube resolves @mkbhd, follows a channel continuation and reads MKBHD RSS", liveOptions, async () => {
  const sandbox = createSandbox(fetch);
  const first = await sandbox.action("listFeed", { keyword: "@mkbhd", pageSize: 24 });
  assert.ok(first.items.length > 0 && first.nextCursor, first.notice || "MKBHD uploads had no continuation");
  assert.ok(first.matchedChannels.some(channel => channel.channelId === CHANNEL));
  const seen = new Set(first.items.map(item => item.videoId));
  let current = first;
  for (let page = 2; page <= 5 && current.nextCursor; page++) {
    current = await sandbox.action("listFeed", { keyword: "@mkbhd", page, pageSize: 24, cursor: current.nextCursor });
    assert.ok(current.items.length, current.notice || "MKBHD continuation returned no uploads");
    for (const item of current.items) {
      assert.ok(!seen.has(item.videoId));
      seen.add(item.videoId);
    }
    if (sandbox.requests.some(request => request.body && JSON.parse(request.body).continuation)) break;
  }
  assert.ok(sandbox.requests.some(request => request.body && JSON.parse(request.body).continuation),
    "No actual continuation request was issued");
  await sandbox.action("toggleSubscription", { channelId: CHANNEL, name: "Marques Brownlee" });
  const rss = await sandbox.action("listFeed", { tab: "updates", pageSize: 4, forceRefresh: true });
  assert.ok(rss.items.length > 0, rss.notice || "MKBHD RSS returned no entries");
  assert.ok(rss.items.every(item => item.channel.channelId === CHANNEL && item.publishedAt && item.cover));
  assert.ok(rss.items.every((item, index) => !index || rss.items[index - 1].publishedAt >= item.publishedAt));
  assert.ok(sandbox.requests.some(request => request.url.endsWith("/feeds/videos.xml?channel_id=" + CHANNEL)));
});

test("live YouTube inspects and prepares real CDN sidx HLS and WebVTT captions", liveOptions, async () => {
  const sandbox = createSandbox(fetch);
  const videoId = "jNQXAC9IVRw";
  const inspected = await sandbox.action("inspectVideo", { videoId });
  assert.ok(inspected.ok, inspected.notice);
  assert.equal(inspected.videoId, videoId);
  const caption = inspected.subtitles.find(track => track.lang === "en");
  assert.ok(caption, "The live fixture no longer has an English caption track");
  assert.ok(inspected.qualities.length > 0 && inspected.audioTracks.length > 0);
  const result = await sandbox.action("preparePlay", { videoId, subtitleId: caption.id });
  assert.ok(result.ok, result.notice);
  assert.equal(result.streamType, "hls");
  const master = await sandbox.route(result.items[0].url);
  assert.match(master.body, /#EXT-X-VERSION:7/);
  const media = await sandbox.route(manifestUris(master)[0]);
  assert.match(media.body, /#EXT-X-MAP:URI=/);
  assert.ok((media.body.match(/#EXT-X-BYTERANGE:/g) || []).length >= 2, "sidx must yield multiple actual fragments");
  assert.ok(sandbox.ranges.some(({ url, status, bytes }) => {
    const binary = new TextDecoder().decode(bytes);
    return new URL(url).hostname.endsWith(".googlevideo.com") && status === 206 && binary.includes("sidx");
  }), "The test must parse an actual Google CDN sidx");
  const link = manifestUris(master, "#EXT-X-MEDIA:TYPE=SUBTITLES")[0];
  const sub = await sandbox.route(link);
  assert.match(sub.body, /#EXT-X-PLAYLIST-TYPE:VOD/);
  const vttUrl = manifestUris(sub)[0];
  const vtt = await sandbox.route(vttUrl);
  assert.equal(vtt.kind, "cacheFile");
  assert.equal(vtt.contentType, VTT);
  assert.match(sandbox.cache.get(vtt.key).body, /^WEBVTT\n\n\d{2}:\d{2}:\d{2}\.\d{3} --> /);
  assert.ok(sandbox.requests.some(request => /\/api\/timedtext\?.*fmt=json3/.test(request.url)));
  assert.deepEqual(await sandbox.route(vttUrl), vtt);
});

test("live YouTube plays live broadcasts via ANDROID HLS with highest preferred quality first", liveOptions, async () => {
  const sandbox = createSandbox(fetch);
  const liveFeed = await sandbox.action("listFeed", { tab: "explore", subFilter: "live", pageSize: 8 });
  const liveItem = liveFeed.items.find(item => item.isLive) || liveFeed.items[0];
  assert.ok(liveItem?.videoId, "Live explore feed returned no live streams");
  const play = await sandbox.action("preparePlay", { videoId: liveItem.videoId });
  assert.ok(play.ok, play.notice || play.error);
  assert.equal(play.streamType, "hls");
  assert.equal(play.items[0].isLive, true);
  const master = await sandbox.route(play.items[0].url);
  const variants = manifestUris(master);
  assert.ok(variants.length > 0, "Live master playlist had no variants");
  const firstRes = master.body.split("\n").find(line => line.startsWith("#EXT-X-STREAM-INF:"));
  assert.ok(firstRes && !firstRes.includes("RESOLUTION=256x144"), "Highest preferred live variant should come before 144p");
  const media = await sandbox.route(variants[0]);
  const segments = manifestUris(media);
  assert.ok(segments.length > 0, "Live media playlist had no segments");
  const segProxy = await sandbox.route(segments[0]);
  assert.equal(segProxy.kind, "proxyStream");
  const segRes = await fetch(segProxy.url, { headers: segProxy.headers });
  assert.equal(segRes.status, 200);
  const bytes = await segRes.arrayBuffer();
  assert.ok(bytes.byteLength > 1024, "Live segment should contain real media bytes");
});
