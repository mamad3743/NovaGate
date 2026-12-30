// رنگ اصلی ربات (کارت سرویس و صفحه‌ی پرداخت)
export const THEMES = { "#8c3ef0": "بنفش", "#2563eb": "آبی", "#0d9488": "فیروزه‌ای", "#16a34a": "سبز", "#e11d48": "قرمز", "#db2777": "صورتی", "#ea580c": "نارنجی", "#ca8a04": "طلایی" };
export const validColor = (c) => (/^#[0-9a-f]{6}$/i.test(c || "") ? c.toLowerCase() : "");
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

function toHsl(r, g, b) {
  const max = Math.max(r, g, b) / 255, min = Math.min(r, g, b) / 255, d = max - min, l = (max + min) / 2;
  if (!d) return [0, 0, l];
  const R = r / 255, G = g / 255, B = b / 255;
  const h = max === R ? (G - B) / d + (G < B ? 6 : 0) : max === G ? (B - R) / d + 2 : (R - G) / d + 4;
  return [h * 60, d / (1 - Math.abs(2 * l - 1)), l];
}
function toRgb(h, s, l) {
  const a = s * Math.min(l, 1 - l);
  return [0, 8, 4].map((n) => {
    const k = (n + h / 30) % 12;
    return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
  });
}

// فقط رنگ‌های بنفش تصویر به رنگ انتخابی می‌چرخن؛ سفید، مشکی، سبز و قرمز دست نمی‌خورن
export function recolor(px, color) {
  const target = validColor(color);
  if (!target || target === "#8c3ef0") return;
  const [th, ts] = toHsl(...rgb(target));
  for (let i = 0; i < px.length; i += 3) {
    if (px[i + 2] <= px[i + 1]) continue;
    const [h, s, l] = toHsl(px[i], px[i + 1], px[i + 2]);
    if (h < 225 || h > 310 || s < 0.12) continue;
    px.set(toRgb((h - 265 + th + 360) % 360, s * Math.min(1, ts / 0.8), l), i);
  }
}

export function themePage(html, color) {
  const c = validColor(color);
  if (!c) return html;
  const [r, g, b] = rgb(c);
  const light = "#" + [r, g, b].map((v) => Math.round(v + (255 - v) * 0.35).toString(16).padStart(2, "0")).join("");
  return html.replace(/#a855f7/gi, c).replace(/#c084fc/gi, light).replace(/168, ?85, ?247/g, `${r}, ${g}, ${b}`);
}
