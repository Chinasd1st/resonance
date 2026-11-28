"""封面 / 封底 / 环衬底图：公有领域蓝晒植物标本 → 专色半调网点拼贴 + 声波同心环 + 纸纹。

由 scripts/build.mjs 调用：python scripts/art/cover-art.py <spec.json> <out.jpg>
复用同目录 chapter-art.py 的 AM 余弦圆点网 screen_at()、套印错位 shift() 与纸纹 paper_texture()。

spec（单位 mm，原点 = 出血页左上角，整页 216 × 303 mm）：
  paper: [r, g, b] 纸色；dpi；quality；seed；tex_strength（纸纹强度，默认 0.6）
  fills: [{rect: [x, y, w, h], rgb}]        实色平涂（分区底色）
  grid:  {rect, pitch, width, rgb}          制图细网格（正片叠底画进位图）
  marks: {rgb, width, len, inset}           四角套准十字（环衬用）
  sources: {name: {...}}                    覆盖率场（0–1），两种：
    {kind: 'photo', photo, crop: [l, t, r, b]（0–1）, cx, cy, h（源图在页面上的高度 mm）, angle（度）,
     lo, hi（亮度百分位 → 0 / 1）, gamma, blur（mm）}
       蓝晒是「蓝底白叶」：叶片亮，取亮度做覆盖率，叶 = 1、底 = 0
    {kind: 'rings', cx, cy, r0, r1, wave（环距 mm）, sharp（环的锐度）, fade（外缘羽化 mm）}
  plates: [{rgb, blend: 'over' | 'multiply', lpi, angle, shift: [dx, dy], density, absorb,
            terms: [{src, gain, gamma}], zone: [x, y, w, h], clear: [{rect, fade}], floor}]
       一块版 = 一种油墨；覆盖率取各 term 的最大值，只在 zone 内出网，clear 区（文字）挖空
输出不透明 RGB 位图；版面 CSS 仍只用实色。
"""
import importlib.util
import json
import math
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter


def _load_chapter_art():
    path = Path(__file__).with_name('chapter-art.py')
    spec = importlib.util.spec_from_file_location('chapter_art', path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


_CA = _load_chapter_art()
ROOT = Path(__file__).resolve().parents[2]


def _smooth(t):
    t = np.clip(t, 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def _box(xx, yy, rect, fade=0.0):
    x, y, w, h = rect
    if fade <= 0:
        return ((xx >= x) & (xx < x + w) & (yy >= y) & (yy < y + h)).astype(np.float32)
    return (_smooth((xx - x) / fade) * _smooth((x + w - xx) / fade)
            * _smooth((yy - y) / fade) * _smooth((y + h - yy) / fade)).astype(np.float32)


def _shift0(a, dx, dy):
    """套印错位：平移但不回卷（np.roll 会把贴着切口的叶片卷到对边，出一条竖向噪点）。"""
    out = np.zeros_like(a)
    h, w = a.shape
    ys, yd = (slice(0, h - dy), slice(dy, h)) if dy >= 0 else (slice(-dy, h), slice(0, h + dy))
    xs, xd = (slice(0, w - dx), slice(dx, w)) if dx >= 0 else (slice(-dx, w), slice(0, w + dx))
    out[yd, xd] = a[ys, xs]
    return out


def _photo_field(s, W, H, mm):
    """蓝晒标本 → 叶片覆盖率，按 cx/cy/h/angle 仿射到整页像素网格。"""
    src = s['photo']
    im = Image.open(src if Path(src).is_absolute() else ROOT / src).convert('RGB')
    sw, sh = im.size
    l, t, r, b = s.get('crop', [0.04, 0.03, 0.96, 0.97])
    im = im.crop((round(l * sw), round(t * sh), round(r * sw), round(b * sh)))
    a = np.asarray(im, np.float32) / 255.0
    lum = a[..., 0] * 0.3 + a[..., 1] * 0.55 + a[..., 2] * 0.15
    lo, hi = np.percentile(lum, s.get('lo', 35)), np.percentile(lum, s.get('hi', 99.2))
    cov = np.clip((lum - lo) / max(hi - lo, 1e-4), 0, 1) ** s.get('gamma', 1.0)
    cim = Image.fromarray((cov * 255).astype(np.uint8))
    cw, ch = cim.size
    k = s['h'] * mm / ch                       # 页面像素 / 源像素
    th = math.radians(s.get('angle', 0))
    CX, CY = s['cx'] * mm, s['cy'] * mm
    ca, sa = math.cos(th) / k, math.sin(th) / k
    # 输出 (X, Y) → 源 (u, v)：先平移到中心，再逆旋转、缩放
    A, B_, D, E = ca, sa, -sa, ca
    C = cw / 2 - (A * CX + B_ * CY)
    F = ch / 2 - (D * CX + E * CY)
    if s.get('flip'):
        cim = cim.transpose(Image.FLIP_LEFT_RIGHT)
    out = cim.transform((W, H), Image.AFFINE, (A, B_, C, D, E, F), resample=Image.BICUBIC, fillcolor=0)
    if s.get('blur'):
        out = out.filter(ImageFilter.GaussianBlur(s['blur'] * mm))
    return np.asarray(out, np.float32) / 255.0


def _rings_field(s, xx, yy):
    r = np.hypot(xx - s['cx'], yy - s['cy'])
    wave = s.get('wave', 9.0)
    ring = (0.5 + 0.5 * np.cos(2 * math.pi * (r - s.get('r0', 0)) / wave)) ** s.get('sharp', 3.0)
    win = _smooth((r - s.get('r0', 0)) / max(s.get('fade_in', 2.0), 1e-3)) * _smooth((s['r1'] - r) / max(s.get('fade', 20.0), 1e-3))
    return (ring * win).astype(np.float32)


def main(spec_path, out_path):
    spec = json.load(open(spec_path, encoding='utf8'))
    dpi = spec.get('dpi', 300)
    mm = dpi / 25.4
    W, H = round(_CA.PAGE_W * mm), round(_CA.PAGE_H * mm)
    rng = np.random.default_rng(spec.get('seed', 1))
    tex = _CA.paper_texture(H, W, rng)
    paper = np.array(spec.get('paper', [255, 255, 255]), np.float32) / 255.0
    img = np.broadcast_to(paper, (H, W, 3)).copy()
    xx = ((np.arange(W, dtype=np.float32)) / mm)[None, :]
    yy = ((np.arange(H, dtype=np.float32)) / mm)[:, None]

    for f in spec.get('fills', []):
        m = _box(xx, yy, f['rect'])[..., None]
        img = img * (1 - m) + np.array(f['rgb'], np.float32) / 255.0 * m

    if spec.get('grid'):
        g = spec['grid']
        mask = Image.new('L', (W, H), 0)
        d = ImageDraw.Draw(mask)
        x, y, w, h = g['rect']
        lw = max(1, round(g.get('width', 0.15) * mm))
        p = g.get('pitch', 8.0)
        gx = x
        while gx <= x + w + 1e-6:
            d.line([(gx * mm, y * mm), (gx * mm, (y + h) * mm)], fill=255, width=lw); gx += p
        gy = y
        while gy <= y + h + 1e-6:
            d.line([(x * mm, gy * mm), ((x + w) * mm, gy * mm)], fill=255, width=lw); gy += p
        m = (np.asarray(mask, np.float32) / 255.0)[..., None]
        ink = np.array(g['rgb'], np.float32) / 255.0
        img *= 1 - m * (1 - ink)

    if spec.get('marks'):
        mk = spec['marks']
        mask = Image.new('L', (W, H), 0)
        d = ImageDraw.Draw(mask)
        lw = max(1, round(mk.get('width', 0.15) * mm))
        L, ins = mk.get('len', 6.0), mk.get('inset', 13.0)
        for cx, cy in [(ins, ins), (216 - ins, ins), (ins, 303 - ins), (216 - ins, 303 - ins)]:
            d.line([((cx - L / 2) * mm, cy * mm), ((cx + L / 2) * mm, cy * mm)], fill=255, width=lw)
            d.line([(cx * mm, (cy - L / 2) * mm), (cx * mm, (cy + L / 2) * mm)], fill=255, width=lw)
            r = L * 0.22 * mm
            d.ellipse([cx * mm - r, cy * mm - r, cx * mm + r, cy * mm + r], outline=255, width=lw)
        m = (np.asarray(mask, np.float32) / 255.0)[..., None]
        ink = np.array(mk['rgb'], np.float32) / 255.0
        img *= 1 - m * (1 - ink)

    fields = {}
    for name, s in spec.get('sources', {}).items():
        if s['kind'] == 'photo':
            fields[name] = _photo_field(s, W, H, mm)
        elif s['kind'] == 'rings':
            fields[name] = np.broadcast_to(_rings_field(s, xx, yy), (H, W)).astype(np.float32)

    for pl in spec.get('plates', []):
        cov = np.zeros((H, W), np.float32)
        for t in pl['terms']:
            cov = np.maximum(cov, np.clip(fields[t['src']] * t.get('gain', 1.0), 0, 1) ** t.get('gamma', 1.0))
        if pl.get('zone'):
            cov *= _box(xx, yy, pl['zone'], pl.get('zone_fade', 0.0))
        for c in pl.get('clear', []):
            cov *= 1 - _box(xx, yy, c['rect'], c.get('fade', 0.0))
        floor = pl.get('floor', 0.03)
        cov = np.where(cov < floor, 0, cov).astype(np.float32)
        cell = dpi / float(pl.get('lpi', 34))
        dots = _CA.screen_at(cov, float(pl.get('angle', 45)), cell, 0, 0)
        dx, dy = pl.get('shift', (0, 0))
        if dx or dy:
            dots = _shift0(dots, int(dx), int(dy))
        k, base = float(pl.get('absorb', 0.6)), float(pl.get('density', 0.95))
        dots = dots * np.clip(base + (tex - 1.0) * 2.5 * k, base - 0.15 * k, min(base + 0.15 * k, 1.0))
        ink = np.array(pl['rgb'], np.float32) / 255.0
        if pl.get('blend', 'over') == 'over':
            img = img * (1 - dots[..., None]) + ink * dots[..., None]
        else:
            img *= 1 - dots[..., None] * (1 - ink)

    ts = float(spec.get('tex_strength', 0.6))
    img *= 1.0 + (tex[..., None] - 1.0) * ts
    Image.fromarray((np.clip(img, 0, 1) * 255 + 0.5).astype(np.uint8)).save(
        out_path, quality=spec.get('quality', 90), dpi=(dpi, dpi), subsampling=0)


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
