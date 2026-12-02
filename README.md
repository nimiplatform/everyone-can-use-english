<div align="center">
  <img src="./enjoy/assets/icon.png" alt="Clash" width="128" />
</div>

<h3 align="center">
AI 是当今世界上最好的外语老师，Enjoy 做 AI 最好的助教。
</h3>

[![Deploy 1000h website](https://github.com/ZuodaoTech/everyone-can-use-english/actions/workflows/deploy-1000h.yml/badge.svg)](https://github.com/ZuodaoTech/everyone-can-use-english/actions/workflows/deploy-1000h.yml)
[![Test Enjoy App](https://github.com/ZuodaoTech/everyone-can-use-english/actions/workflows/test-enjoy-app.yml/badge.svg)](https://github.com/ZuodaoTech/everyone-can-use-english/actions/workflows/test-enjoy-app.yml)
[![Release Enjoy App](https://github.com/ZuodaoTech/everyone-can-use-english/actions/workflows/release-enjoy-app.yml/badge.svg)](https://github.com/ZuodaoTech/everyone-can-use-english/actions/workflows/release-enjoy-app.yml)
![Latest Version](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fenjoy.bot%2Fapi%2Fconfig%2Fapp_version&query=%24.version&label=Latest&link=https%3A%2F%2F1000h.org%2Fenjoy-app%2Finstall.html)
![Recording Duration](https://img.shields.io/endpoint?url=https%3A%2F%2Fenjoy.bot%2Fapi%2Fbadges%2Frecordings)

---

## 网页版

Enjoy 全新版本已经上线，可访问 [https://enjoy.bot](https://enjoy.bot) 直接使用。

![](./enjoy/snapshots/screenshot-video.png)
![](./enjoy/snapshots/screenshot-ebook.png)
![](./enjoy/snapshots/screenshot-flashcard.png)
![](./enjoy/snapshots/screenshot-course.png)

## 浏览器插件

Enjoy 浏览器插件已经上线，支持 YouTube 和 Netflix。可访问 [Chrome Web Store](https://chromewebstore.google.com/detail/enjoy-echo/hiijpdndbjfnffibdhajdanjekbnalob) 安装使用。

![](./enjoy/snapshots/screenshot-youtube.png)
![](./enjoy/snapshots/screenshot-netflix.png)

---

## 桌面版

新版桌面版将会是对网页版的套壳和增强，即将发布。


## 相关阅读

### 一千小时（2024）

- [简要说明](https://1000h.org/intro.html)
- [训练任务](https://1000h.org/training-tasks/kick-off.html)
- [语音塑造](https://1000h.org/sounds-of-american-english/0-intro.html)
- [大脑内部](https://1000h.org/in-the-brain/01-inifinite.html)
- [自我训练](https://1000h.org/self-training/00-intro.html)

### 人人都能用英语（2010）

- [简介](./book/README.md)
- [第一章：起点](./book/chapter1.md)
- [第二章：口语](./book/chapter2.md)
- [第三章：语音](./book/chapter3.md)
- [第四章：朗读](./book/chapter4.md)
- [第五章：词典](./book/chapter5.md)
- [第六章：语法](./book/chapter6.md)
- [第七章：精读](./book/chapter7.md)
- [第八章：叮嘱](./book/chapter8.md)
- [后记](./book/end.md)

## 常见问题

请查询 [文档 FAQ](https://1000h.org/enjoy-app/faq.html)。

## Enjoy 的 Nimi 适配

本分支从 ZuodaoTech/everyone-can-use-english 的 `3d799132046993eade5a364ddd1e557906854eda` 开始，适配其中的 Enjoy 0.7.9 桌面源码。根许可证按上游字节保存。书籍、课程网站和上游独立网站保留各自的入口。

在仓库根目录使用本项目指定的 Node 与 pnpm。安装完整依赖后执行 `pnpm exec nimi-app dev --shell electron`，已有注册使用 `--list-registrations` 和 `--resume`。Nimi 模型设置可在 Enjoy 登录前使用。学习资料库继续使用 Enjoy 账号、SQLite 和媒体文件。Web 伴生端通过 Nimi integration 读取已授权的桌面学习笔记，并通过 Nimi 文本模型翻译段落。

`pnpm exec nimi-app test` 验证 SQLite、中文与二进制数据的保存和回滚。Web 生产构建使用 `NIMI_WEB_VERSION=0.7.10 NIMI_WEB_ARCHIVE=nimi-web-0.7.10.zip pnpm run build:web:release`。Web 开发须在本机配置对应域名受信任的 TLS 证书，以及 Registry 对该来源的准入。

本次开发基线取自 Nimi 提交 `f7f6cd375a97bf3182c314d105cc456e2a45fa21`。当前公开 npm 尚未提供本项目声明的 App Tools、SDK 和 Kit RC。公开依赖解析成功后，生成并提交 `pnpm-lock.yaml`，再执行冻结安装与生产预检。需要在本机复验已测试的开发组合时，完整 tarball 在 `.nimi/local/packages/`；配套 `pnpm-workspace.yaml` 和冻结锁在 `.nimi/local/development-resolution/`。将这两个文件复制到独立的本地测试工作副本根目录，并在相同相对路径放置这些 tarball，即可执行 `pnpm install --frozen-lockfile`。本地解析文件只用于开发复验。

### 本地验收记录

Enjoy 0.7.10 采用上游 0.7.9 源码。macOS arm64 的监管窗口已打开至上游账号登录页，实际保存过本机文本模型。原生 SQLite 已验证完整上游迁移、中文及二进制记录、事务回滚和重新打开。Web 已从本机 HTTPS 页面跳转至 Nimi 官方登录。当前没有 Enjoy 账号和获准的 Web 来源，账号内学习、真实推理与重连留存尚未验收。

首次本地导入的 0.7.9 可安装，但其 ASAR 缺少部分可解析的间接依赖。0.7.10 采用 hoisted 生产依赖，打包后用 Electron 检查归档内 SDK、Sequelize、Umzug 和音频依赖的解析，并验证了包内 FFmpeg/FFprobe 的中文媒体往返。0.7.10 已通过本地生产构建、封包和 Home 更新预览。
