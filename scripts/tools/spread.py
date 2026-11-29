# -*- coding: utf-8 -*-
"""对开预览：把两页按 6 mm 出血重叠拼成一张展开面 PNG。

- 成品 210 mm、出血 3 mm，单页画布 216 mm；右页画布从展开面 210 mm 起，
  与左页在 210–216 mm 重叠 6 mm（两页的订口出血）。
- 拼版按裁切线 213 mm 对齐，所以黄线这类跨页元素在这里是连的。

usage:
  python scripts/tools/spread.py                 # 全书对开，输出到 build/spreads
  python scripts/tools/spread.py 8 9             # 只拼第 8、9 页
  python scripts/tools/spread.py --dpi=200 8 9
  python scripts/tools/spread.py --pdf=dist/resonance-print-cmyk.pdf --all
"""
import sys, os, argparse
import pypdfium2 as pdfium
from PIL import Image, ImageDraw, ImageFont

MM = 25.4
PAGE_W, PAGE_H = 216.0, 303.0
OVERLAP = 6.0          # 左页订口出血 3 + 右页订口出血 3
TRIM = 3.0             # 单页四周出血


def render(pdf, i, dpi):
    p = pdf[i]
    return p.render(scale=dpi / 72.0).to_pil().convert("RGB")


def spread(pdf, left, right, dpi, guides=False):
    w = round(PAGE_W / MM * dpi)
    h = round(PAGE_H / MM * dpi)
    ov = round(OVERLAP / MM * dpi)
    L = render(pdf, left - 1, dpi)
    R = render(pdf, right - 1, dpi)
    out = Image.new("RGB", (2 * w - ov, h), "white")
    out.paste(L, (0, 0))
    out.paste(R, (w - ov, 0))
    if guides:
        d = ImageDraw.Draw(out)
        x = round(213.0 / MM * dpi)   # 裁切线：左页成品右缘 = 右页成品左缘
        d.line([(x, 0), (x, h)], fill=(255, 0, 0), width=1)
        for gx in (TRIM, 213.0):
            d.line([(round(gx / MM * dpi), 0), (round(gx / MM * dpi), h)], fill=(255, 0, 0), width=1)
    return out


FONT = os.path.join(os.path.dirname(__file__), "..", "..", "fonts", "GSF-Text-Bold.ttf")


def stamp(im, text="SAMPLE"):
    """整幅打一个 45° 灰色水印（较大），用于对外预览。"""
    rgba = im.convert("RGBA")
    W, H = rgba.size
    size = int(W * 0.16)
    try:
        f = ImageFont.truetype(FONT, size)
    except OSError:
        f = ImageFont.load_default()
    layer = Image.new("RGBA", rgba.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    d.text((W / 2, H / 2), text, font=f, fill=(128, 128, 128, 105), anchor="mm")
    layer = layer.rotate(45, resample=Image.BICUBIC)
    return Image.alpha_composite(rgba, layer).convert("RGB")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("pages", nargs="*", type=int)
    ap.add_argument("--pdf", default="dist/resonance-print-rgb.pdf")
    ap.add_argument("--dpi", type=int, default=150)
    ap.add_argument("--out", default="build/spreads")
    ap.add_argument("--all", action="store_true")
    ap.add_argument("--guides", action="store_true")
    ap.add_argument("--sample", action="store_true", help="打 45° SAMPLE 水印")
    ap.add_argument("--cover", action="store_true", help="另外单独导出封面（第 1 页）")
    a = ap.parse_args()

    pdf = pdfium.PdfDocument(a.pdf)
    n = len(pdf)
    os.makedirs(a.out, exist_ok=True)

    pairs = []
    if a.pages:
        if len(a.pages) != 2:
            sys.exit("要么给两个页码，要么用 --all")
        pairs = [(a.pages[0], a.pages[1])]
    elif a.cover and not a.all:
        # 只要封面时不要顺带跑整本
        pairs = []
    else:
        # 对开：2-3、4-5 …；第 1 页是封面，最后一页若是偶数则单独是封底
        pairs = [(i, i + 1) for i in range(2, n + 1, 2) if i + 1 <= n]

    for l, r in pairs:
        im = spread(pdf, l, r, a.dpi, a.guides)
        if a.sample:
            im = stamp(im)
        path = os.path.join(a.out, f"spread-{l:03d}-{r:03d}.png")
        im.save(path)
        print(path, im.size)

    if a.cover:
        im = render(pdf, 0, a.dpi)
        if a.sample:
            im = stamp(im)
        path = os.path.join(a.out, "cover-001.png")
        im.save(path)
        print(path, im.size)


if __name__ == "__main__":
    main()