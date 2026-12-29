# YouTube 订阅

懒猫影视 v2 插件，版本 **1.0.0**，需要懒猫影视 **1.0.8** 或更新版本。微服需能访问 YouTube 和 Google 视频 CDN。插件通过访客接口读取公开内容，播放可用性取决于片源、地区和微服网络。

## 安装

将项目中的四个运行文件放在 ZIP 根目录，然后在懒猫影视的「插件管理 → 安装插件」中上传。

```sh
zip /tmp/lzc-movie-youtube-v1.0.0.zip plugin.json backend.js frontend.mjs style.css
```

## 订阅、搜索与播放

- **订阅更新**按发布时间展示本地订阅频道的 RSS 视频。**订阅频道**支持从「全部订阅」切换到单频道投稿并继续翻页。点击刷新会重新获取 RSS，每个频道的成功结果默认缓存 5 分钟。
- **探索发现**提供音乐、游戏、新闻和直播分类。搜索框可用关键词、`@handle`、`UC…`、频道主页，以及 `watch`、`youtu.be`、`shorts`、`live` 或 `playlist` 链接。视频链接里的 `list=PL…` 用于加载播放列表和选集。
- 在订阅管理中粘贴 Google Takeout 的 `subscriptions.csv`、YouTube OPML 或逐行排列的频道 ID、链接、`@handle`。三种输入可以混用。导入按频道 ID 去重，订阅和断点续播数据按懒猫影视用户保存。
- 支持在详情选择清晰度、编码、音轨和字幕。4K 需要片源提供 AV1 以及播放器支持该编码。原生 HLS 用于仅提供 HLS 的片源，渐进 MP4 用于单文件回退。播放完成度达到 95% 时清除续播位置。

## AI 双语字幕

在插件设置中开启「AI 双语字幕翻译」，填写 OpenAI 兼容接口地址和模型。插件向该地址下的 `/chat/completions` 发送选中源字幕的文本。

| 设置 | 示例 |
| --- | --- |
| AI 接口地址 | `https://api.openai.com/v1` 或 `http://192.168.1.20:11434/v1` |
| 模型 | `gpt-4o-mini` 或本地 Ollama、vLLM、懒猫算力舱已部署的模型名 |
| API Key | 云端接口填写密钥，支持带或不带 `Bearer` 前缀。受支持的本机或局域网地址可留空 |
| 目标语言 | 简体中文、繁體中文或 English |
| 双语输出 | 开启后译文在上、原文在下，关闭后只显示译文 |

有可用源字幕时，默认把 AI 字幕置顶，播放时仍可切换到原始字幕。选择「不加载字幕」会跳过外挂字幕。翻译按每块 40 条字幕、每批最多 8 路并发请求。失败的块及超出路由时限的部分显示原文。为控制长视频首次加载时间，每次最多提交 640 条字幕。原生字幕缓存 24 小时，AI 字幕缓存 7 天。

## 后端与测试

后端使用宿主 QuickJS-WASM 和 ES2022。点播将 MP4 DASH 索引转换为 HLS v7 fMP4，索引读取仅请求 `sidx` 字节范围。原生 HLS 的变体、音轨、字幕和媒体地址重写到签名路由。媒体字节由 Go 宿主代理，直链过期或代理遇到 401/403 重入时会尝试续签。

在仓库根目录运行：

```sh
node --check backend.js && node tests/backend.test.mjs
```

测试用独立 Node VM 模拟每次 QuickJS 调用及宿主缓存。默认还会访问 YouTube，覆盖探索、搜索、MKBHD 频道翻页和 RSS，以及 Google CDN 的真实 `sidx` 到 WebVTT 字幕链路。线上播放样本 `jNQXAC9IVRw` 仅请求流信息、索引和字幕。离线运行可用：

```sh
YOUTUBE_SKIP_LIVE=1 node tests/backend.test.mjs
```
