"""生成 fonts/：从 Google Fonts 下载思源黑/宋可变 TTF 并实例化成静态 TTF，
再把 Google Sans Flex 可变字体按 (wght, wdth, opsz) 实例化。仓库根由脚本位置推出。

为什么用 TTF 而不是系统里的 OTF：Chrome/Skia 打印 CFF(OTF) 字体会降级成 Type 3
字符过程（老 RIP 有兼容风险）；TrueType(glyf) 轮廓则正常嵌入为 CID TrueType。
Noto Sans SC / Noto Serif SC 与 Source Han Sans/Serif SC 同源，字宽实测一致。
"""
import os, sys, urllib.request
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
UF = os.path.expandvars(r'%LOCALAPPDATA%\Microsoft\Windows\Fonts')
OUT = os.path.join(ROOT, 'fonts')
os.makedirs(OUT, exist_ok=True)

# ---------- 1. 思源黑/宋：Google Fonts 可变 TTF → 静态 TTF ----------
# Google Fonts 只提供 wght 单轴；字体文件不入库，每次从官方 raw 地址下载。
VF_URLS = {
    'NotoSansSC-VF.ttf': 'https://raw.githubusercontent.com/google/fonts/main/ofl/notosanssc/NotoSansSC%5Bwght%5D.ttf',
    'NotoSerifSC-VF.ttf': 'https://raw.githubusercontent.com/google/fonts/main/ofl/notoserifsc/NotoSerifSC%5Bwght%5D.ttf',
}
CJK = [
    ('NotoSansSC-VF.ttf', [
        ('SourceHanSansSC-Light', 300), ('SourceHanSansSC-Regular', 400),
        ('SourceHanSansSC-Medium', 500), ('SourceHanSansSC-Bold', 700),
        ('SourceHanSansSC-Heavy', 900),
    ]),
    ('NotoSerifSC-VF.ttf', [
        ('NotoSerifCJKsc-Light', 300), ('NotoSerifCJKsc-Regular', 400),
        ('NotoSerifCJKsc-Medium', 500), ('NotoSerifCJKsc-SemiBold', 600),
        ('NotoSerifCJKsc-Bold', 700), ('NotoSerifCJKsc-Black', 900),
    ]),
]
for vf_name, _ in CJK:
    path = os.path.join(OUT, vf_name)
    if not os.path.exists(path):
        print('downloading', vf_name)
        urllib.request.urlretrieve(VF_URLS[vf_name], path)
for vf_name, targets in CJK:
    vf = TTFont(os.path.join(OUT, vf_name))
    for name, w in targets:
        instancer.instantiateVariableFont(vf, {'wght': w}, updateFontNames=False).save(
            os.path.join(OUT, name + '.ttf'))
        print('instanced', name, w)

# ---------- 2. Google Sans Flex：官方 v5 可变 → 9 + 4 个静态 TTF ----------
# v5（2026-10）已开源并正式采用 SIL OFL 1.1，官方 repo 只提供可变字体，
# 这里和思源一样下载后实例化为静态 TTF。v5 移除了 GRAD 轴，
# instancer 对不存在的轴自然跳过；不要把旧 CSS 里的 font-variation-settings:'GRAD' 带过来。
GSF_URL = 'https://github.com/google/fonts/raw/main/ofl/googlesansflex/GoogleSansFlex%5BROND%2Copsz%2Cslnt%2Cwdth%2Cwght%5D.ttf'
vf_path = os.path.join(OUT, 'GoogleSansFlex-VF.ttf')
if not os.path.exists(vf_path):
    print('downloading Google Sans Flex v5')
    urllib.request.urlretrieve(GSF_URL, vf_path)
vf = TTFont(vf_path)
axes = {a.axisTag: (a.minValue, a.defaultValue, a.maxValue) for a in vf['fvar'].axes}
print('axes', axes)

def clamp(tag, v):
    lo, d, hi = axes[tag]
    return max(lo, min(hi, v))

# name, wght, wdth, opsz
targets = [
    ('GSF-Text-Regular', 400, 100, 12),
    ('GSF-Text-Medium', 500, 100, 12),
    ('GSF-Text-Bold', 700, 100, 12),
    ('GSF-Display-Light', 300, 100, 72),
    ('GSF-Display-Medium', 500, 100, 72),
    ('GSF-Display-Bold', 700, 100, 72),
    ('GSF-Cond-Medium', 500, 25, 72),
    ('GSF-Cond-Bold', 700, 25, 72),
    ('GSF-Cond-Black', 900, 25, 72),
    # 章扉页「GS W」：只动字重轴，wdth / opsz / ROND / slnt（及 GRAD）全部钉在字体默认值
    ('GSF-W-Regular', 400, None, None),
    ('GSF-W-Medium', 500, None, None),
    ('GSF-W-Bold', 700, None, None),
    ('GSF-W-Black', 900, None, None),
]
for name, w, wd, op in targets:
    loc = {}
    for tag in axes:
        if tag == 'wght': loc[tag] = clamp(tag, w)
        elif tag == 'wdth' and wd is not None: loc[tag] = clamp(tag, wd)
        elif tag == 'opsz' and op is not None: loc[tag] = clamp(tag, op)
        else: loc[tag] = axes[tag][1]
    f = instancer.instantiateVariableFont(TTFont(vf_path), loc, updateFontNames=False)
    f.save(os.path.join(OUT, name + '.ttf'))
    print('instanced', name, loc)
print('DONE')
