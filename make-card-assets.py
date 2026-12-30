# ساخت src/card-assets.js از scripts/card-template.png و حروف. بعد از تغییر طرح: python3 scripts/make-card-assets.py
import base64, json, zlib
from PIL import Image, ImageDraw, ImageFont
F = "scripts/Vazir-Bold.ttf"
data, index = bytearray(), {}
def add(key, text, size):
    font = ImageFont.truetype(F, round(size * 1.14))  # وزیر ریزتر دیده میشه
    rtl = any(ord(c) > 0x600 for c in text)
    kw = dict(direction="rtl" if rtl else "ltr", language="fa" if rtl else "en")
    asc, desc = font.getmetrics()
    img = Image.new("L", (max(int(font.getlength(text, **kw) + 0.99), 1), asc + desc), 0)
    ImageDraw.Draw(img).text((0, 0), text, font=font, fill=255, **kw)
    index[key] = [len(data), img.width, img.height]
    data.extend(img.tobytes())
for k, t, s in [("active","فعال",28),("ended","تمام‌شده",24),("unlimited","نامحدود",36),("days","روز",36),("hours","ساعت",36)]:
    add(k, t, s)
for size in (36, 30, 26, 22, 18):
    for c in range(32, 127):
        add(f"{size}:{chr(c)}", chr(c), size)
tpl = Image.open("scripts/card-template.png").convert("RGB")
pack = lambda b: base64.b64encode(zlib.compress(bytes(b), 9)).decode()
open("src/card-assets.js", "w").write("// فایل خودکار — از scripts/make-card-assets.py (فونت Vazir)\n"
    f"export const INDEX = {json.dumps(index, separators=(',', ':'))};\nexport const DATA = \"{pack(data)}\";\n"
    f"export const W = {tpl.width}, H = {tpl.height};\nexport const TEMPLATE = \"{pack(tpl.tobytes())}\";\n")
