"""Лист с 8 нови пози (4 + 3 + легнал, бял или маджента фон) -> public/sprites/<id>-2.webp. Пуска се от корена: python scripts/slice-extra.py <картинка> <id>"""
import sys, numpy as np
from PIL import Image, ImageFilter, ImageOps
from scipy import ndimage

src, hero = sys.argv[1], sys.argv[2]
rgb = np.array(ImageOps.exif_transpose(Image.open(src)).convert("RGB")).astype(int)
H, W, _ = rgb.shape
# Фонът е бял или (за бойци с бели дрехи и коса) плътна маджента: цветът се чете от краищата.
back = np.median(np.r_[rgb[0], rgb[-1], rgb[:, 0], rgb[:, -1]], axis=0)
plain = back.min() > 240
dist = np.abs(rgb - back).sum(2)
white = dist <= (36 if plain else 90)
lab, n = ndimage.label(white)
sizes = ndimage.sum(np.ones_like(lab), lab, range(1, n + 1))
border = set(np.unique(np.r_[lab[0], lab[-1], lab[:, 0], lab[:, -1]])) - {0}
# фонът от краищата плюс чисто белите дупки между ръка и тяло
holes = {i + 1 for i in np.nonzero(sizes > 250)[0] if dist[lab == i + 1].mean() < (18 if plain else 45)}
bg = np.isin(lab, list(border | holes))
if not plain:
    # Маджента няма по героите: маха и дребните дупки, и розовите отблясъци по ръбовете.
    bg |= white
    spill = np.clip(np.minimum(rgb[..., 0], rgb[..., 2]) - rgb[..., 1] - 25, 0, None)
    rgb[..., 0] -= spill
    rgb[..., 2] -= spill
alpha = Image.fromarray(np.where(bg, 0, 255).astype(np.uint8))
alpha = alpha.filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(0.8))
rgba = np.dstack([rgb.astype(np.uint8), np.array(alpha)])

lab, n = ndimage.label(ndimage.binary_dilation(rgba[..., 3] > 24, iterations=3))
sizes = ndimage.sum(np.ones_like(lab), lab, range(1, n + 1))
big = [i + 1 for i in np.argsort(sizes)[::-1][:8]]
assert len(big) == 8 and sizes[big[-1] - 1] > sizes.max() * 0.35, "не намирам 8 отделни пози"
boxes = {i: ndimage.find_objects((lab == i).astype(int))[0] for i in big}
cy = {i: (b[0].start + b[0].stop) / 2 for i, b in boxes.items()}
by_y = sorted(big, key=cy.get)
cx = lambda i: boxes[i][1].start + boxes[i][1].stop
order = sorted(by_y[:4], key=cx) + sorted(by_y[4:7], key=cx) + by_y[7:]

poses = []
for i in order:
    keep = rgba.copy()
    keep[..., 3] = np.where((lab == i) & (rgba[..., 3] > 8), rgba[..., 3], 0)
    ys, xs = np.nonzero(keep[..., 3] > 24)
    box = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)
    poses.append((Image.fromarray(keep).crop(box), box, xs, ys))

# Мащабът идва от първия лист: крачката там и крачката тук са една и съща височина.
old = Image.open(f"public/sprites/{hero}.webp").split()[-1].crop((384, 0, 768, 576)).getbbox()
scale = (old[3] - old[1]) / poses[6][0].height

NAMES = ["crouch", "uppercut", "sweep", "airkick", "highkick", "hook", "step2", "down"]
FW, FH, AX, AY = 640, 576, 320, 540
sheet = Image.new("RGBA", (FW * 3, FH * 3))
for k, (name, (pose, box, xs, ys)) in enumerate(zip(NAMES, poses)):
    h = ys.max() - ys.min()
    feet = xs[ys >= ys.max() - 0.16 * h]
    if name in ("sweep", "airkick"):
        mid = xs.mean()
    elif name == "down":
        mid = (box[0] + box[2]) / 2
    else:
        mid = (feet.min() + feet.max()) / 2
    # Легналата поза е нарисувана по-едра от стоящите.
    s = min(scale * (0.9 if name == "down" else 1), (FW - 4) / pose.width, (AY - 4) / pose.height)
    img = pose.resize((round(pose.width * s), round(pose.height * s)), Image.LANCZOS)
    x = min(max(round(AX - (mid - box[0]) * s), 2), FW - 2 - img.width)
    sheet.paste(img, (k % 3 * FW + x, k // 3 * FH + AY - img.height))
    print(name, "scale %.3f" % s, "x", x - AX, x + img.width - AX, "h", img.height)
sheet.save(f"public/sprites/{hero}-2.webp", quality=88, method=6)
