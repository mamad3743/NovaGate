// کارت تصویری سرویس (PNG) بدون هیچ کتابخانه‌ای: طرح آماده + اطلاعات کاربر روی اون
import { qrMatrix, pngFromRgb } from "./qr.js";
import { INDEX, DATA, TEMPLATE, W, H } from "./card-assets.js";
import { recolor } from "./theme.js";

const S = W / 1619; // مختصات پایین بر اساس تصویر اصلی طرح (۱۶۱۹ پیکسل عرض)
const s = (v) => Math.round(v * S);
let assets;
const pipe = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
const unpack = (b64) => pipe(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)), new DecompressionStream("deflate"));

function canvas(alpha, template) {
  const px = template.slice();
  const blend = (x, y, c, a) => {
    if (a <= 0 || x < 0 || y < 0 || x >= W || y >= H) return;
    const o = (y * W + x) * 3;
    for (let i = 0; i < 3; i++) px[o + i] += Math.round((c[i] - px[o + i]) * a);
  };
  const rect = (x, y, w, h, r, c) => {
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const dx = Math.max(r - i - 0.5, i + 0.5 - (w - r), 0);
        const dy = Math.max(r - j - 0.5, j + 0.5 - (h - r), 0);
        blend(x + i, y + j, c, r ? Math.min(1, r - Math.hypot(dx, dy) + 0.5) : 1);
      }
  };
  const glyph = (ch, size) => (INDEX[`${size}:${ch}`] ? `${size}:${ch}` : `${size}:?`);
  const width = (str, size) => [...str].reduce((n, ch) => n + INDEX[glyph(ch, size)][1], 0);
  // cy = وسط عمودی متن
  const blit = (key, x, cy, c) => {
    const [off, w, h] = INDEX[key];
    const y = Math.round(cy - h / 2);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) blend(x + i, y + j, c, alpha[off + j * w + i] / 255);
    return w;
  };
  const text = (str, x, cy, size, c) => { for (const ch of str) x += blit(glyph(ch, size), x, cy, c); return x; };
  return { px, rect, blit, text, width };
}

/** used/total به بایت (total صفر = نامحدود)، expire ثانیه‌ی یونیکس (صفر = نامحدود) */
export async function serviceCard({ name, link, used = 0, total = 0, expire = 0, handle = "", color: theme = "" }) {
  assets ||= await Promise.all([unpack(DATA), unpack(TEMPLATE)]);
  const WHITE = [255, 255, 255], LILAC = [160, 122, 224], PURPLE = [140, 62, 240];
  const g = canvas(...assets);

  // QR
  let m;
  try { m = qrMatrix(link, "M"); } catch { m = qrMatrix(link, "L"); }
  const cell = Math.floor(s(416) / m.size);
  if (cell < 3) throw new Error("link too long for card"); // کانفیگ خیلی بلند: QR بزرگ جدا خواناتره
  const qx = s(329) - Math.round((cell * m.size) / 2), qy = s(450) - Math.round((cell * m.size) / 2);
  for (let y = 0; y < m.size; y++)
    for (let x = 0; x < m.size; x++) if (m.get(x, y)) g.rect(qx + x * cell, qy + y * cell, cell, cell, 0, [8, 6, 14]);

  // نام کاربری
  const room = s(1140 - 750);
  let title = String(name || "-");
  const size = [30, 26, 22, 18].find((n) => g.width(title, n) <= room) || 18;
  while (title.length > 3 && g.width(title, size) > room) title = title.slice(0, -1);
  g.text(title, s(1140) - g.width(title, size), s(346), size, WHITE);

  // وضعیت
  const left = expire ? expire - Date.now() / 1000 : Infinity;
  const ended = left <= 0 || (total > 0 && used >= total);
  const stateColor = ended ? [255, 100, 100] : [62, 240, 90];
  g.rect(s(1278), s(306), s(228), s(84), s(42), ended ? [150, 45, 55] : [32, 130, 55]);
  g.rect(s(1278) + 2, s(306) + 2, s(228) - 4, s(84) - 4, s(42) - 2, ended ? [58, 20, 32] : [16, 50, 32]);
  const word = ended ? "ended" : "active";
  const wx = s(1470) - INDEX[word][1];
  g.blit(word, wx, s(348), stateColor);
  g.rect(wx - 34, s(348) - 11, 22, 22, 11, stateColor);
  g.rect(wx - 27, s(348) - 4, 8, 8, 4, [16, 50, 32]);

  // حجم: درصد، مقدار و نوار
  const ratio = total > 0 ? Math.min(1, used / total) : 0;
  const pct = total > 0 ? `${Math.round(ratio * 100)}%` : "-";
  g.text(pct, s(717) - Math.round(g.width(pct, 30) / 2), s(510), 30, WHITE);

  const split = (bytes) => (bytes >= 1024 ** 3 ? [(bytes / 1024 ** 3).toFixed(2), "GB"] : [(bytes / 1024 ** 2).toFixed(0), "MB"]);
  const [uv, uu] = split(used);
  const parts = [[uv, 36, WHITE], [` ${uu}`, 22, LILAC], ["  /  ", 26, LILAC]];
  if (total > 0) {
    const [tv, tu] = split(total);
    parts.push([tv, 30, WHITE], [` ${tu}`, 22, LILAC]);
  }
  let sum = parts.reduce((n, [t, z]) => n + g.width(t, z), 0);
  if (total <= 0) sum += INDEX.unlimited[1];
  let x = s(1170) - Math.round(sum / 2);
  for (const [t, z, c] of parts) x = g.text(t, x, s(531), z, c);
  if (total <= 0) g.blit("unlimited", x, s(531), WHITE);

  const bx = s(626), bw = s(1537) - bx;
  g.rect(bx, s(578), bw, s(30), s(15), [50, 40, 72]);
  if (ratio > 0) g.rect(bx, s(578), Math.max(s(30), Math.round(bw * ratio)), s(30), s(15), ratio > 0.85 ? [240, 80, 100] : PURPLE);

  // زمان باقی‌مانده
  const center = s(1070);
  if (!expire) g.blit("unlimited", center - (INDEX.unlimited[1] >> 1), s(696), WHITE);
  else {
    const hours = left < 86400;
    const n = String(Math.max(0, Math.ceil(left / (hours ? 3600 : 86400))));
    const unit = hours ? "hours" : "days";
    const from = center - ((INDEX[unit][1] + 14 + g.width(n, 36)) >> 1);
    g.blit(unit, from, s(696), WHITE);
    g.text(n, from + INDEX[unit][1] + 14, s(696), 36, WHITE);
  }

  if (handle) g.text(handle, s(325), s(833), g.width(handle, 30) <= s(700) ? 30 : 22, WHITE);

  recolor(g.px, theme);

  const raw = new Uint8Array((W * 3 + 1) * H);
  for (let y = 0; y < H; y++) raw.set(g.px.subarray(y * W * 3, (y + 1) * W * 3), y * (W * 3 + 1) + 1);
  return pngFromRgb(await pipe(raw, new CompressionStream("deflate")), W, H);
}
