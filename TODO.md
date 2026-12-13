# TODO

> 当前基线：`main` @ `0e0b730`（PR #8，2-10 图版与对开预览工具）基础上新增主编序与书末彩蛋，74 页。
> `dist/` 中 screen / print-rgb 为 12-12 的本轮产物（74 页）；**demo 与 cmyk 仍是 12-06 的 76 页旧版**，落后于撤稿后的正文层，交付前需 `npm run release` 重出。
> 排印主体已完成，项目处于「数字清样完成 → 印前签核」阶段。下面按优先级列剩余事项。

## 1. 印前签核（P0）

- [ ] 把 `icc/gs_default_cmyk.icc` 占位 profile 换成印厂指定 profile（如 FOGRA39）
- [ ] 检查 CMYK 总墨量与单色墨量上限
- [ ] 核对 3 mm 出血与裁切线（可用 `npm run spread -- --all --sample --cover` 出对开预览复核）
- [x] 评估 Chrome 子集 Type3 字体在老 RIP 上的兼容性 —— 已切 Noto TTF，Type 3 归零（2026-11-29）
- [ ] 确认 1-6 照片约 120 dpi 是否可接受
- [ ] 与印厂确认双色设计走专色还是四色输出；必要时改 `scripts/build-cmyk.mjs` 并重出 PDF
- [ ] 用最终版重出 demo / cmyk（当前两份派生件落后于正文层）
- [ ] 加 preflight：字体嵌入、总墨量、最小字号、图片 ppi 目前无自动校验（`DESIGN-TOKENS.md` 已知问题）

## 2. 授权与署名（P1）

- [ ] 核对封面 Unsplash 摄影（Kseniia Ilinykh）的许可条款，确认版权页著录是否足够
- [ ] 确认 BY-SA 改编图置于 BY-NC-SA 刊物是否兼容；不兼容则换图或调整授权说明
- [x] 逐条核对 Wikimedia / CC 图片著录 —— 2-10 八图已按图逐条配 CC 图标（`scripts/config/patches.mjs` 的 `NATURE_CREDITS`）
- [ ] 复核 2-10 后续替换图（油滴微距、树木、群山 Unsplash 实拍、雪花微距）的署名是否都进了版面

## 3. 全书终校（P1）

- [ ] 用 screen + demo 版逐页看 74 页清样
- [ ] 重点复查 2-5 页底留白与断口、末页自然留白是否合理（图 3 已换成关系图，第 45 页需重看）
- [ ] 复查 2-10 八图改 3:2 全宽图版后的图注与行距
- [ ] 检查图表跨页、标点孤行、书眉页码、目录与章扉页序号对齐
- [ ] 汇总问题后批量修，避免改一处构建一次

## 4. 文档同步（P2）

- [x] 页数 65 → 70：`AGENTS.md`、`agent/style.md`、`agent/setup.md`、`agent/git.md`、`DESIGN-TOKENS.md` 已改
- [x] `AGENTS.md` 的 2-10 缺图条目已按实际状态改写（媒体已全部解出，八图已换成高清实拍并归位）
- [x] 新增 `.gitattributes`（text=auto + eol=crlf），工作区统一 CRLF
- [x] 字体文档同步：24 个静态 TTF、约 410 MB、GSF v5 自动下载、无 `GRAD` 轴（2026-11-30）
- [x] `envcheck.ps1` 修正：清单从 20 个 .otf 改为 24 个 .ttf，补进 4 个 `GSF-W-*`（此前永远报 20/20 通过）

## 5. 源文件与依赖归档（P2）

- [x] PSD 归位：`cover.psd` / `back.psd` 已移到 `temp/origin/`（现名 `cover-root.psd` / `back.psd`），`.gitignore` 改为 `*.psd`
- [ ] 确认 `temp/origin`（原始程序、照片、PSD）是否需要随仓库单独备份
- [x] 字体备料已可复现：`scripts/setup/fonts.py` 自动下载 Noto 与 GSF v5 可变字体并实例化，脚本已验证从零重建
- [ ] 整理 `assets/`、`icc/`、`fonts/` 的获取方式（尤其 `assets/articles/2-10-*` 新图的原始来源链接）

## 6. 清样与付印（P3）

- [ ] 出 screen / demo 清样给导师与印厂
- [ ] 收集反馈并闭环
- [ ] 签字确认后再开印
