#!/usr/bin/env python3
"""アプリアイコン（1024×1024）：夕焼けの丘のまちを走るキャンピングカー"""
import sys, math
from PIL import Image, ImageDraw, ImageFilter
N = 2048
img = Image.new('RGB', (N, N))
d = ImageDraw.Draw(img)
def lerp(a, b, t): return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))
def hexc(h): h = h.lstrip('#'); return tuple(int(h[i:i+2], 16) for i in (0, 2, 4))
# 空：夕方のグラデーション
stops = [(0, hexc('#28346e')), (.32, hexc('#7a5a9a')), (.5, hexc('#ef8a63')), (.62, hexc('#ffc97a')), (1, hexc('#ffe2a6'))]
for y in range(N):
    t = y / N
    for i in range(len(stops) - 1):
        if stops[i][0] <= t <= stops[i+1][0]:
            u = (t - stops[i][0]) / (stops[i+1][0] - stops[i][0]); d.line([(0, y), (N, y)], fill=lerp(stops[i][1], stops[i+1][1], u)); break
# 太陽と光
glow = Image.new('L', (N, N), 0); gd = ImageDraw.Draw(glow)
sx, sy = 1340, 1120
for r in range(560, 0, -8): gd.ellipse([sx-r, sy-r, sx+r, sy+r], fill=int(150 * (1 - r/560) ** 1.6))
img.paste(Image.new('RGB', (N, N), hexc('#fff3c8')), (0, 0), glow)
d.ellipse([sx-190, sy-190, sx+190, sy+190], fill=hexc('#fff4cf'))
# 雲（細長い夕焼け雲）
for (cx, cy, w, h, c) in [(520, 560, 520, 46, '#f3a07c'), (760, 640, 360, 34, '#f7b487'), (1560, 470, 440, 40, '#d98aa0'), (1700, 760, 300, 28, '#ffc996')]:
    d.rounded_rectangle([cx-w//2, cy-h//2, cx+w//2, cy+h//2], radius=h//2, fill=hexc(c))
def hill(base, amp, freq, ph, color, mask_only=False):
    pts = [(0, N)]
    for x in range(0, N + 16, 16): pts.append((x, base - amp * math.sin(x / N * math.pi * freq + ph) - amp * .35 * math.sin(x / N * math.pi * freq * 2.3 + ph * 1.7)))
    pts.append((N, N))
    m = Image.new('L', (N, N), 0); ImageDraw.Draw(m).polygon(pts, fill=255)
    if not mask_only: img.paste(Image.new('RGB', (N, N), hexc(color)), (0, 0), m)
    return m
# 遠くの山・丘
hill(1240, 90, 1.6, .4, '#8a6f9e')
hill(1330, 80, 2.2, 2.1, '#a07c8a')
# パッチワークの丘（畑のしま模様）
for base, amp, fq, ph, cols in [(1420, 110, 1.3, 1.0, ['#e3b45a', '#c9a24a', '#9fae4e', '#d6c06a']), (1560, 120, 1.1, 3.0, ['#7fa047', '#94b352', '#c8a84e', '#6e9440'])]:
    m = hill(base, amp, fq, ph, cols[0], mask_only=True)
    stripes = Image.new('RGB', (N, N)); sd = ImageDraw.Draw(stripes)
    w = 150
    for i, x in enumerate(range(-N, 2 * N, w)):
        sd.polygon([(x, 0), (x + w, 0), (x + w + 520, N), (x + 520, N)], fill=hexc(cols[i % len(cols)]))
    # 夕日の当たり：左を少し暗く
    shade = Image.new('L', (N, N)); ImageDraw.Draw(shade).rectangle([0, 0, N, N], fill=0)
    for x in range(N): ImageDraw.Draw(shade).line([(x, 0), (x, N)], fill=int(70 * (1 - x / N)))
    stripes.paste(Image.new('RGB', (N, N), hexc('#3c2a3a')), (0, 0), shade)
    img.paste(stripes, (0, 0), m)
# 防風林（ポプラの並木）
for i, x in enumerate(range(140, 1900, 120)):
    y = 1420 - 110 * math.sin(x / N * math.pi * 1.3 + 1.0) - 38 * math.sin(x / N * math.pi * 1.3 * 2.3 + 1.7)
    if i % 3 == 1: continue
    h = 150 + (i * 37) % 60
    d.ellipse([x - 26, y - h, x + 26, y + 10], fill=hexc('#3f5a3a'))
# 手前の草地と道
hill(1720, 40, .9, .2, '#5f8a3e')
road_y = 1700
d.polygon([(0, road_y + 40), (N, road_y - 30), (N, road_y + 170), (0, road_y + 260)], fill=hexc('#4a4650'))
for x in range(-40, N, 260):
    y0 = road_y + 150 - (x / N) * 70
    d.polygon([(x, y0), (x + 140, y0 - 5), (x + 140, y0 + 12), (x, y0 + 17)], fill=hexc('#f4e3b0'))
d.polygon([(0, road_y + 260), (N, road_y + 170), (N, N), (0, N)], fill=hexc('#4f7a35'))
# キャンピングカー（横から）
van = Image.new('RGBA', (N, N), (0, 0, 0, 0)); vd = ImageDraw.Draw(van)
X, Y = 430, 1180   # 左上
W, H = 1180, 520
# 影
vd.ellipse([X + 40, Y + H + 20, X + W - 20, Y + H + 110], fill=(20, 16, 24, 110))
# 車体
vd.rounded_rectangle([X, Y, X + W, Y + H], radius=120, fill=hexc('#f6efe2'))
vd.rounded_rectangle([X + W - 300, Y + 70, X + W + 40, Y + H], radius=110, fill=hexc('#f6efe2'))  # 鼻先
vd.rectangle([X + 20, Y + H - 120, X + W + 30, Y + H - 40], fill=hexc('#2f8f8a'))               # ライン
vd.rectangle([X + 20, Y + H - 150, X + W + 30, Y + H - 128], fill=hexc('#f0a64a'))
vd.rounded_rectangle([X - 10, Y + H - 60, X + W + 50, Y + H + 10], radius=30, fill=hexc('#5b5662'))  # バンパー下
# ルーフボックス
vd.rounded_rectangle([X + 160, Y - 70, X + 720, Y + 20], radius=36, fill=hexc('#e2d7c4'))
# 窓（あたたかい明かり）
for wx in (X + 90, X + 380):
    vd.rounded_rectangle([wx, Y + 90, wx + 230, Y + 270], radius=36, fill=hexc('#ffd98a'))
    vd.rounded_rectangle([wx + 16, Y + 106, wx + 214, Y + 160], radius=20, fill=hexc('#ffe9b8'))
vd.rounded_rectangle([X + 700, Y + 90, X + 900, Y + 270], radius=36, fill=hexc('#3b4a63'))           # 運転席の窓
vd.polygon([(X + 930, Y + 90), (X + W - 40, Y + 90), (X + W + 10, Y + 270), (X + 930, Y + 270)], fill=hexc('#3b4a63'))
vd.polygon([(X + 960, Y + 110), (X + 1030, Y + 110), (X + 980, Y + 240), (X + 960, Y + 240)], fill=hexc('#6e86a8'))  # 窓の光
vd.rounded_rectangle([X + 690, Y + 80, X + 720, Y + H - 150], radius=10, fill=hexc('#e4dccd'))       # ドアの線
vd.rounded_rectangle([X + W + 10, Y + H - 200, X + W + 50, Y + H - 160], radius=12, fill=hexc('#ffe7a0'))  # ライト
# タイヤ
for cx in (X + 270, X + W - 230):
    cy = Y + H + 10
    vd.ellipse([cx - 125, cy - 125, cx + 125, cy + 125], fill=hexc('#2b2a30'))
    vd.ellipse([cx - 62, cy - 62, cx + 62, cy + 62], fill=hexc('#c9c6cf'))
    vd.ellipse([cx - 22, cy - 22, cx + 22, cy + 22], fill=hexc('#8e8a96'))
# 夕日のふちどり（右上から当たる光）
rim = van.split()[3].filter(ImageFilter.MaxFilter(1))
img.paste(van, (0, 0), van)
# 全体：やわらかい周辺減光
vig = Image.new('L', (N, N), 0); vgd = ImageDraw.Draw(vig)
for r in range(0, 900, 6): vgd.ellipse([N/2 - 1500 + r, N/2 - 1500 + r, N/2 + 1500 - r, N/2 + 1500 - r], fill=int(70 * (1 - r / 900)))
img.paste(Image.new('RGB', (N, N), hexc('#1c1426')), (0, 0), vig.filter(ImageFilter.GaussianBlur(60)))
out = img.resize((1024, 1024), Image.LANCZOS)
out.save(sys.argv[1] if len(sys.argv) > 1 else 'icon-1024.png')
