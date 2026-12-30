// تغییر نام‌ها و متن‌ها از پنل: هر خط «متن فعلی = متن جدید»
export function parseRenames(src) {
  return String(src || "")
    .split("\n")
    .map((line) => {
      const i = line.indexOf("=");
      return i < 0 ? null : [line.slice(0, i).trim(), line.slice(i + 1).replace(/[<>"'`\\]/g, "").trim()];
    })
    .filter((p) => p && p[0].length >= 2 && p[1])
    .sort((a, b) => b[0].length - a[0].length);
}

// یک‌باره جایگزین می‌کنه تا نتیجه‌ی یک خط دوباره با خط بعدی عوض نشه
export function renameText(text, pairs) {
  if (typeof text !== "string" || !pairs.length) return text;
  const map = new Map(pairs);
  const re = new RegExp(pairs.map(([a]) => a.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"), "g");
  return text.replace(re, (m) => map.get(m));
}

// متن، کپشن و دکمه‌های پیام خروجی (callback_data و لینک‌ها دست نمی‌خورن)
export function renamePayload(p, pairs) {
  if (!p || !pairs.length) return p;
  const out = { ...p };
  for (const k of ["text", "caption"]) if (out[k]) out[k] = renameText(out[k], pairs);
  const m = out.reply_markup;
  if (m) {
    const rows = (r) => r.map((row) => row.map((b) => (typeof b === "string" ? renameText(b, pairs) : { ...b, text: renameText(b.text, pairs) })));
    out.reply_markup = { ...m };
    for (const k of ["keyboard", "inline_keyboard"]) if (m[k]) out.reply_markup[k] = rows(m[k]);
  }
  return out;
}

// وقتی کاربر دکمه‌ی تغییرنام‌داده‌شده‌ی کیبورد رو می‌زنه، به اسم اصلی برمی‌گرده تا ربات بشناسدش
export function unrenameText(text, pairs) {
  const t = String(text || "").trim();
  if (!t || !pairs.length) return text;
  const exact = pairs.find(([, to]) => to === t);
  if (exact) return exact[0];
  // فقط دکمه‌ها (کوتاه و با ایموجی)؛ متن‌های تایپی کاربر دست نمی‌خورن
  if (t.length > 64 || !/^\p{Extended_Pictographic}/u.test(t)) return text;
  return renameText(t, pairs.map(([a, b]) => [b, a]).sort((a, b) => b[0].length - a[0].length));
}
