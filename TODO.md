# TODO

> 当前基线：`main` @ `fe18409`，70 页；`dist/` 里 screen 与 print-rgb 是本轮构建产物，
> demo / cmyk 还是上一版，交付前需要 `npm run release` 重出。
> 排印主体已完成，项目处于「数字清样完成 → 印前签核」阶段。下面按优先级列剩余事项。

## 1. 印前签核（P0）

- [ ] 把 `icc/gs_default_cmyk.icc` 占位 profile 换成印厂指定 profile（如 FOGRA39）
- [ ] 检查 CMYK 总墨量与单色墨量上限
- [ ] 核对 3 mm 出血与裁切线
- [x] 评估 Chrome 子集 Type3 字体在老 RIP 上的兼容性 —— 已切 Noto TTF，Type 3 归零（2026-11-29）
- [ ] 确认 1-6 照片约 120 dpi 是否可接受
- [ ] 与印厂确认双色设计走专色还是四色输出；必要时改 `scripts/build-cmyk.mjs` 并重出 PDF
- [ ] 用最终版重出 demo / cmyk（当前两份派生件落后于正文层）

## 2. 授权与署名（P1）

- [ ] 核对封面 Unsplash 摄影（Kseniia Ilinykh）的许可条款，确认版权页著录是否足够
- [ ] 确认 BY-SA 改编图置于 BY-NC-SA 刊物是否兼容；不兼容则换图或调整授权说明
- [ ] 逐条核对 Wikimedia / CC 图片著录是否齐全

## 3. 全书终校（P1）

- [ ] 用 screen + demo 版逐页看 70 页清样
- [ ] 重点复查 2-5 页底留白与断口、末页自然留白是否合理（图 3 已换成关系图，第 45 页需重看）
- [ ] 检查图表跨页、标点孤行、书眉页码、目录与章扉页序号对齐
- [ ] 汇总问题后批量修，避免改一处构建一次

## 4. 文档同步（P2）

- [x] 页数 65 → 70：`AGENTS.md`、`agent/style.md`、`agent/setup.md`、`agent/git.md`、`DESIGN-TOKENS.md` 已改
- [x] `AGENTS.md` 的 2-10 缺图条目已按实际状态改写（媒体已全部解出，缺的是排位）
- [x] 新增 `.gitattributes`（text=auto + eol=crlf），工作区统一 CRLF

## 5. 源文件与依赖归档（P2）

- [x] PSD 归位：`cover.psd` / `back.psd` 移到 `temp/origin/`，`.gitignore` 改为 `*.psd`
- [ ] 确认 `temp/origin`（原始程序、照片、PSD）是否需要随仓库单独备份
- [ ] 按 README 确认字体齐备，确保换机器可重建
- [ ] 整理 `assets/`、`icc/`、`fonts/` 的获取方式

## 6. 清样与付印（P3）

- [ ] 出 screen / demo 清样给导师与印厂
- [ ] 收集反馈并闭环
- [ ] 签字确认后再开印
