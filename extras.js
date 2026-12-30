// خودکارها: هشدار انقضا/حجم، تمدید خودکار از کیف پول، گزارش روزانه، تخفیف بازگشت
const DAY = 86400000;
const num = (v, d, min, max) => Math.min(max, Math.max(min, v === "" || isNaN(Number(v)) ? d : Number(v)));
const money = (n) => Number(n || 0).toLocaleString("fa-IR") + " تومان";
const tehran = (now) => new Date(now + 3.5 * 3600000);

export const ensureExtras = (env) =>
  env.DB.prepare("CREATE TABLE IF NOT EXISTS svc_watch (order_id INTEGER PRIMARY KEY, auto INTEGER DEFAULT 0, checked_at INTEGER DEFAULT 0, warned TEXT, renewed_at INTEGER DEFAULT 0)").run();

// ---------- تخفیف بازگشت: درصد محدود + سقف مبلغ + مهلت ۷۲ ساعته + هر کاربر هر ۶۰ روز یک بار ----------
export async function makeOffer(env, userId, h, now = Date.now()) {
  const pct = num(await h.getSetting(env, "offer_pct", "10"), 10, 0, 30);
  const cap = num(await h.getSetting(env, "offer_max", "20000"), 20000, 0, 1e7);
  if (!pct || !cap) return "";
  const old = JSON.parse((await h.stateGet(env, `offer:${userId}`)) || "{}");
  if (old.at && now - old.at < 60 * DAY) return "";
  await h.stateSet(env, `offer:${userId}`, JSON.stringify({ pct, cap, at: now, until: now + 3 * DAY }));
  return `\n\n🎁 ${pct}٪ تخفیف برگشت (تا سقف ${money(cap)})، فقط ۷۲ ساعت. موقع خرید یا تمدید محصول‌های آماده داخل ربات خودکار کم میشه.`;
}
export async function offerPrice(env, userId, price, h, now = Date.now()) {
  const o = JSON.parse((await h.stateGet(env, `offer:${userId}`)) || "{}");
  if (!o.until || o.used || now > o.until) return price;
  return price - Math.min(o.cap, Math.floor((price * o.pct) / 100));
}
export async function useOffer(env, userId, h) {
  const o = JSON.parse((await h.stateGet(env, `offer:${userId}`)) || "{}");
  if (o.until && !o.used) await h.stateSet(env, `offer:${userId}`, JSON.stringify({ ...o, used: true }));
}

// ---------- هشدار و تمدید خودکار ----------
export async function checkServices(env, h, now = Date.now(), limit = 150) {
  const warnOn = (await h.getSetting(env, "warn_on", "1")) === "1";
  const warnDays = num(await h.getSetting(env, "warn_days", "3"), 3, 1, 15);
  const warnPct = num(await h.getSetting(env, "warn_pct", "80"), 80, 50, 99);
  await ensureExtras(env);
  const { results } = await env.DB.prepare(
    `SELECT o.id, o.user_id, o.panel_id, o.panel_username, o.panel_extra, w.auto, w.warned, w.renewed_at FROM orders o LEFT JOIN svc_watch w ON w.order_id=o.id
     WHERE o.type='purchase' AND o.status='approved' AND o.amount>0 AND o.panel_id IS NOT NULL AND o.panel_username IS NOT NULL
       AND IFNULL(w.checked_at,0) < ? ORDER BY IFNULL(w.auto,0) DESC, IFNULL(w.checked_at,0) LIMIT ?`
  ).bind(now - 3 * 3600000, limit).all();
  for (const o of results || []) {
    await env.DB.prepare("INSERT INTO svc_watch (order_id, checked_at) VALUES (?,?) ON CONFLICT(order_id) DO UPDATE SET checked_at=excluded.checked_at").bind(o.id, now).run();
    let u;
    try { u = await h.usage(env, o); } catch { continue; } // پنل جواب نداد: دفعه‌ی بعد
    const left = u.expire ? (u.expire * 1000 - now) / DAY : Infinity;
    const pct = u.total ? (u.used / u.total) * 100 : 0;
    const name = String(o.panel_username).replace(/[<>&]/g, "");
    const renewButton = { reply_markup: { inline_keyboard: [[{ text: "♻️ تمدید سرویس", callback_data: `renew:${o.id}` }]] } };
    // تمدید خودکار: نزدیک تموم شدن، حداکثر یک بار در ۲۴ ساعت
    if (o.auto && (left <= 1 || pct >= 95) && now - (o.renewed_at || 0) > DAY) {
      const r = await h.autoRenew(env, o);
      if (r.ok) {
        await env.DB.prepare("UPDATE svc_watch SET renewed_at=?, warned=NULL WHERE order_id=?").bind(now, o.id).run();
        await h.send(env, o.user_id, `🔁 سرویس <b>${name}</b> خودکار تمدید شد. ${money(r.price)} از کیف پول کم شد.`);
        continue;
      }
      if (r.reason === "balance" && o.warned !== `${u.expire}:balance`) {
        await env.DB.prepare("UPDATE svc_watch SET warned=? WHERE order_id=?").bind(`${u.expire}:balance`, o.id).run();
        await h.send(env, o.user_id, `⚠️ تمدید خودکار <b>${name}</b> انجام نشد: موجودی کیف پول کافی نیست (${money(r.price)}).`, renewButton);
      }
      continue;
    }
    if (!warnOn || left <= 0 || pct >= 100 || (left > warnDays && pct < warnPct)) continue;
    const mark = `${u.expire}:${left <= warnDays ? "time" : "volume"}`; // بعد از تمدید عوض میشه و دوباره فعاله
    if (o.warned === mark || o.warned === `${u.expire}:balance`) continue;
    await env.DB.prepare("UPDATE svc_watch SET warned=? WHERE order_id=?").bind(mark, o.id).run();
    const why = left <= warnDays ? `فقط ${Math.ceil(left)} روز از زمانش مونده` : `${Math.floor(pct)}٪ حجمش مصرف شده`;
    await h.send(env, o.user_id, `⏳ سرویس <b>${name}</b>: ${why}.\nبرای اینکه قطع نشی تمدیدش کن.`, renewButton);
  }
}

// ---------- گزارش روزانه (بعد از ساعت ۲۲ تهران) ----------
export async function dailyReport(env, h, now = Date.now()) {
  if ((await h.getSetting(env, "report_on", "1")) !== "1" || tehran(now).getUTCHours() < 22) return false;
  const date = tehran(now).toISOString().slice(0, 10);
  if ((await h.stateGet(env, "report_last")) === date) return false;
  await h.stateSet(env, "report_last", date);
  const since = Date.parse(`${date}T00:00:00+03:30`);
  const one = (sql, ...a) => env.DB.prepare(sql).bind(...a).first();
  const sales = await one("SELECT COUNT(*) n, IFNULL(SUM(amount),0) s FROM orders WHERE status='approved' AND type IN ('purchase','renew') AND amount>0 AND IFNULL(decided_at,created_at)>=?", since);
  const topups = await one("SELECT IFNULL(SUM(amount),0) s FROM orders WHERE status='approved' AND type='topup' AND IFNULL(decided_at,created_at)>=?", since);
  const users = await one("SELECT COUNT(*) n FROM users WHERE joined_at>=?", since);
  const tickets = await one("SELECT COUNT(*) n FROM tickets WHERE status='open'");
  const pending = await one("SELECT COUNT(*) n FROM orders WHERE status='pending'");
  const down = await h.downPanels(env);
  const text = `📈 <b>گزارش امروز</b>\n\n🛍 فروش: ${sales.n} مورد — ${money(sales.s)}\n💰 شارژ کیف پول: ${money(topups.s)}\n👥 کاربر جدید: ${users.n}\n🧾 رسید در انتظار: ${pending.n}\n🎫 تیکت بی‌جواب: ${tickets.n}\n🔌 ${down.length ? `پنل قطع: ${down.join("، ").replace(/[<>&]/g, "")}` : "همه‌ی پنل‌ها وصل‌اند"}`;
  const host = h.railway ? await h.railway(env) : "";
  for (const a of h.admins(env)) await h.send(env, a, host ? `${text}\n\n${host}` : text);
  return true;
}
