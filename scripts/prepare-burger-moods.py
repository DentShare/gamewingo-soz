"""Нарезка листов портретов бургерной (Kling, сетка на светлом фоне) в портреты 384×384.

Правила как у scripts/prepare-burger-characters.mjs: один масштаб на персонажа,
макушка на 16 px, центр по горизонтали. Фон снимается заливкой от краёв ячейки.
Запуск: python3 -I scripts/prepare-burger-moods.py
"""
import json, os
from PIL import Image, ImageDraw, ImageFilter

RUNTIME = 'packages/food-truck/assets/burger'
MAGIC = (255, 0, 255)
SHEETS = [
    ('output/food-truck-2026-12-10/burger_emotions_moods-original.png', 'output/food-truck-2026-12-10/characters-moods',
     [['chef_oops', 'anna_impatient', 'max_impatient'], ['chef_sad', 'anna_angry', 'max_angry']]),
    ('output/food-truck-2026-12-10/burger_new_customers_calm-fixed.png', 'output/food-truck-2026-12-10/characters-new',
     [['kid_wait', 'granny_wait', 'courier_wait'], ['kid_attentive', 'granny_attentive', 'courier_attentive'], ['kid_happy', 'granny_happy', 'courier_happy']]),
    # None — портрет не берём: у бабушки в ряду 2 пропали очки, у курьера капля похожа на слезу (исправлено ниже).
    ('output/food-truck-2026-12-10/burger_new_customers_moods-original.png', 'output/food-truck-2026-12-10/characters-new-moods',
     [['kid_impatient', 'granny_impatient', 'courier_impatient'], ['kid_angry', None, None]]),
    # Правка листа 3: из неё берём только исправленные недовольные лица бабушки и курьера.
    ('output/food-truck-2026-12-10/burger_new_customers_moods-fixed.png', 'output/food-truck-2026-12-10/characters-new-moods-fixed',
     [[None, None, None], [None, 'granny_angry', 'courier_angry']]),
]


def largest(alpha):
    """Только самый большой связный силуэт: край соседнего портрета и отлетевшие капли — прочь."""
    w, h = alpha.size
    px = alpha.load()
    seen = bytearray(w * h)
    best = []
    for start in range(w * h):
        if seen[start] or px[start % w, start // w] == 0:
            continue
        seen[start] = 1
        q = [start]
        for n in q:
            x, y = n % w, n // w
            for m, ok in ((n - 1, x > 0), (n + 1, x < w - 1), (n - w, y > 0), (n + w, y < h - 1)):
                if ok and not seen[m] and px[m % w, m // w]:
                    seen[m] = 1
                    q.append(m)
        if len(q) > len(best):
            best = q
    out = Image.new('L', (w, h), 0)
    op = out.load()
    for n in best:
        op[n % w, n // w] = 255
    return out


def prepare(SRC, OUT, IDS):
  os.makedirs(OUT, exist_ok=True)
  sheet = Image.open(SRC).convert('RGB')
  W, H = sheet.size
  cells = []
  for row in range(len(IDS)):
      for col in range(3):
          box = (round(col * W / 3), round(row * H / len(IDS)), round((col + 1) * W / 3), round((row + 1) * H / len(IDS)))
          rgb = sheet.crop(box)
          filled = rgb.copy()
          # Светлый обвод вокруг силуэта (у листов 2–3) считаем фоном: почти белое и бесцветное.
          bg = filled.getpixel((2, 2))
          fp0 = filled.load()
          for y in range(filled.height):
              for x in range(filled.width):
                  r, g, b = fp0[x, y]
                  if min(r, g, b) > 228 and max(r, g, b) - min(r, g, b) < 16:
                      fp0[x, y] = bg
          w, h = filled.size
          for seed in [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1), (w // 2, 0)]:
              if filled.getpixel(seed) != MAGIC:
                  ImageDraw.floodfill(filled, seed, MAGIC, thresh=22)
          alpha = Image.new('L', (w, h), 255)
          fp, ap = filled.load(), alpha.load()
          for y in range(h):
              for x in range(w):
                  if fp[x, y] == MAGIC:
                      ap[x, y] = 0
          alpha = largest(alpha)
          # Мягкий край без светлого ореола: сжать маску на 2 px и размыть на полпикселя.
          alpha = alpha.filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(0.6))
          rgba = rgb.convert('RGBA')
          rgba.putalpha(alpha)
          bbox = alpha.point(lambda v: 255 if v > 40 else 0).getbbox()
          cells.append({'id': IDS[row][col], 'col': col, 'img': rgba.crop(bbox)})

  manifest = []
  for c in cells:
      if c['id'] is None:
          continue
      family = [f for f in cells if f['col'] == c['col']]
      scale = min(336 / max(f['img'].width for f in family), 348 / max(f['img'].height for f in family))
      im = c['img'].resize((round(c['img'].width * scale), round(c['img'].height * scale)), Image.LANCZOS)
      canvas = Image.new('RGBA', (384, 384), (0, 0, 0, 0))
      canvas.alpha_composite(im, ((384 - im.width) // 2, 16))
      canvas.save(os.path.join(OUT, c['id'] + '.png'))
      path = os.path.join(RUNTIME, c['id'] + '.webp')
      canvas.save(path, 'WEBP', quality=88, method=6)
      manifest.append({'id': c['id'], 'width': 384, 'height': 384, 'scale': scale, 'headTop': 16, 'webpBytes': os.path.getsize(path)})
  json.dump({'status': 'prepared_for_layout_review', 'source': SRC, 'characters': manifest}, open(os.path.join(OUT, 'manifest.json'), 'w'), indent=2)
  print(json.dumps(manifest))


for sheet in SHEETS:
    prepare(*sheet)
