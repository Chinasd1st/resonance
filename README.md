# 《共鸣 RESONANCE》2026 秋季刊 · 排版工程

浙江省桐乡市高级中学 音乐社 × 化学社 × 哲学社 × 新闻社 × 数学社 联袂出品的社团联刊。
本仓库只包含**排版与印前链路**：23 篇稿件（含书末彩蛋 2 篇）的 DOCX 原稿、版面样式、插图重绘脚本，以及生成四种 PDF 的构建脚本。

封面 / 封底的成品文件不在本仓库构建。

> 让模型接手这个仓库时，先读 [`AGENTS.md`](AGENTS.md)：目录职责、构建链路、踩过的坑与验收口径都在那里。
> 要改版式、拆模块或提交，先读 [`agent/`](agent/README.md)：提交规范、样式规范、依赖与初始化、调用链路。

## 渲染链

```
DOCX ──pandoc──▶ HTML 片段 ──node scripts/build.mjs──▶ book.html
      ──Playwright + Headless Chrome──▶ PDF（RGB）
      ──Ghostscript + ICC──▶ DeviceCMYK（付印）
```

- 版式由 `src/css/*`（令牌 + 七个版式分区 + 篇目跨页）决定，排版细节（绕排、图注、公式卡、分页）在浏览器里由 `src/js/*` 完成；
- 公式统一走 KaTeX，原稿里的 OMML 由 pandoc 转成 TeX；
- 插图有的是重绘的内联 SVG（`scripts/figures/`，一张图一个模块），有的保留原稿位图。

## 目录结构

| 路径 | 内容 |
| --- | --- |
| `docs/` | 稿件原稿（DOCX，一个文件一篇） |
| `content/manifest.json` | 篇目元数据：标题、作者、体裁、需要从正文剥掉的标题行 |
| `src/css/` | 版式：`tokens`（令牌）→ `base` → `frontmatter` / `article` / `math` / `figures` / `tables` / `notes` → `chapter`、`overlay`、`art/`（篇目跨页） |
| `src/js/` | 浏览器端排版：结构、列表、图与图注、图号引用、公式、超宽公式收边 |
| `src/assets.mjs` | CSS 与 JS 的清单和加载顺序 |
| `scripts/build.mjs` | 入口：装配全书 → 两遍打印 → 回填页码 → 合层 |
| `scripts/lib/` `config/` `content/` `overlay/` `figures/` | 复用层、刊物常量与补丁表、页面装配、overlay 层、插图重绘 |
| `scripts/art/` `pdf/` `setup/` `tools/` | 底图生成、PDF 后处理、一次性初始化、目检与回归工具 |
| `scripts/build-demo.mjs` | 派生带水印的试读版 |
| `scripts/build-cmyk.mjs` | Ghostscript 转 DeviceCMYK + 挂 ICC |
| `agent/` | 规范：`git.md` 提交、`style.md` 样式、`setup.md` 依赖与初始化、`architecture.md` 调用链路 |
| `DESIGN-TOKENS.md` | 版式规范：本仓库的取值都必须能在这里找到出处 |
| `assets/` | 成品用的压缩插图；`articles/` 是随文图 |
| `legacy/` | 旧版封面、版式源文件（AI / INDD），仅备查；PSD 体积大，不入库 |
| `temp/` | 作者原始素材（原始程序、照片、PSD）与试排中间物，不入库 |
| `ref/` | 上一期成品（`2025-autumn-issue-cn.pdf`）与字体反查记录 `font-audit.py`、`README.md` |

## 构建

需要 Node 18+、Python 3.10+、pandoc、Google Chrome、Ghostscript 10。Python 解释器由 `scripts/lib/run.mjs` 自动解析（PATH 上的 `python` 优先，缺包时退到 `py` 或 `%LOCALAPPDATA%` 下的 3.11–3.13，也可用 `PYTHON` 指定）。各版本与本机路径见 [`AGENTS.md`](AGENTS.md) §2。

```bash
npm install                                      # katex / playwright-core（不下载 Chromium）
python -m pip install -r requirements.txt
python scripts/setup/fonts.py                    # 下载并实例化 fonts/（自动）
powershell -File scripts/setup/envcheck.ps1      # 核对工具链 / 字体 / ICC
powershell -File scripts/setup/convert.ps1       # DOCX → build/html（Windows；其他平台按脚本里的 pandoc 参数重写）
npm run all                                      # 出四份 PDF 到 dist/
```

`npm run all` 等价于 `build` → `demo` → `cmyk`，产物：

- `dist/resonance-screen.pdf`：屏幕阅读版，裁到成品尺寸；
- `dist/resonance-print-rgb.pdf`：付印版，留 3 mm 出血；
- `dist/resonance-print-cmyk.pdf`：DeviceCMYK + OutputIntent；
- `dist/resonance-demo.pdf`：带「样品」水印的试读版。

改文字 / 图 / 公式之后只需重跑 `npm run build`（约 45 秒），不必重新转 DOCX；
除非改的是 `docs/*.docx` 本身，那时要再跑一次 `scripts/setup/convert.ps1`。

改完结构想确认版式没动：`npm run diff -- 旧.pdf 新.pdf`（逐页像素比对，见 `scripts/tools/pdfdiff.py`）。

其他命令：`npm run figs:assets`（位图资产缓存）、`npm run spread -- 8 9`（按裁切线拼对开预览，支持 `--sample` 水印与 `--cover` 单独导封面）。

## 字体

`fonts/` 不进仓库，克隆后是空目录。`scripts/setup/fonts.py` 负责备料：从 Google Fonts 下载 **Noto Sans SC / Noto Serif SC 可变 TTF**（只有 `wght` 轴），实例化成思源黑 5 个、思源宋 6 个静态 TTF；再把 **Google Sans Flex v5 可变字体**按 `(wght, wdth, opsz)` 实例化成 13 个静态 `GSF-*` 与 `GSF-W-*`（官方 raw 地址已写进 `fonts.py`，自动下载；v5 移除了 `GRAD` 轴，勿在 CSS 里依赖它）。`scripts/setup/fonts.ps1` 在此基础上顺手抓 ICC。

用 TTF 而非 OTF 是为了避开 Chrome/Skia 的降级路径：CFF(OTF) 字体会被打印成 Type 3 字符过程，老 RIP 有兼容风险；TrueType(glyf) 轮廓则正常嵌入为 CID TrueType。Noto 与 Source Han 同源，字宽实测一致。

字体缺失**不会**让构建失败——Chrome 静默回退到系统字体，页数照旧、字形全错。备好后跑 `powershell -File scripts/setup/envcheck.ps1`，工具链、24 个字体文件、ICC、构建缓存一次看全。

## 许可

稿件文字版权归各作者所有；版式与构建脚本以 [MIT](LICENSE) 许可发布，源码见 <https://github.com/Chinasd1st/resonance>。