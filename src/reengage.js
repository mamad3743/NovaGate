// پیام خودکار به کاربرهایی که چند وقته سر نزدن (یادآوری + تبلیغ، به‌نوبت و بدون تکرار پشت سر هم)
export const DEFAULT_REMINDERS = [
  "👋 {name}، {days} روزه بهمون سر نزدی!\nیه /start بزن ببین چه خبره.",
  "😮‍💨 درگیر وصل شدن نباش! سرویس تانل بگیر و خودتو راحت کن.\n/start",
  "🚀 {name}، اینترنتت کنده؟ پلن‌های ما رو ببین و یکی که به کارت میاد انتخاب کن.\n/start",
  "🎮 بازی، استریم یا کار؟ سرویس مناسبش رو از منوی ربات بردار.\n/start",
  "⏳ {days} روز گذشت و ازت خبری نیست. اگه سرویست تموم شده، از همین‌جا تمدیدش کن.\n/start",
  "🤝 دوستات هم دنبال اتصال خوبن؟ لینک دعوتت رو از ربات بگیر و براشون بفرست.\n/start",
  "💬 جایی گیر کردی؟ پشتیبانی توی منوی ربات منتظرته.\n/start",
  "✨ جات خالی بود {name}! یه سر بزن و سرویس‌ها رو دوباره ببین.\n/start",
];
export const MAX_PER_ABSENCE = 4; // بعد از این تعداد، تا وقتی برنگرده پیام نمیره
const DAY = 86400000;

export const splitMessages = (src) => {
  const list = String(src || "").split(/^\s*---\s*$/m).map((x) => x.trim()).filter(Boolean);
  return list.length ? list : DEFAULT_REMINDERS;
};

export async function runReminders(env, { getSetting, send, offer, now = Date.now(), limit = 20 }) {
  if ((await getSetting(env, "remind_on", "0")) !== "1" || (await getSetting(env, "bot_enabled", "1")) === "0") return { idle: true };
  const hour = new Date(now + 3.5 * 3600000).getUTCHours(); // ساعت تهران: شب‌ها مزاحم نشو
  if (hour < 10 || hour >= 21) return { quiet: true };
  const days = Math.min(90, Math.max(1, Number(await getSetting(env, "remind_days", "3")) || 3));
  const cut = now - days * DAY;
  const messages = splitMessages(await getSetting(env, "remind_messages", ""));
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS reminders (user_id INTEGER PRIMARY KEY, sent_at INTEGER, count INTEGER, idx INTEGER)").run();
  const all = (await getSetting(env, "remind_audience", "all")) === "all"; // همه، یا فقط غیرفعال‌ها
  // برای کاربر فعال، متن‌های «چند روزه نیومدی» بی‌معنیه
  const general = messages.filter((m) => !/\{days\}|سر نزد|جات خالی/.test(m));
  const where = all
    ? "IFNULL(u.is_banned,0)=0 AND (r.user_id IS NULL OR r.sent_at < ?)"
    : "u.registered=1 AND IFNULL(u.is_banned,0)=0 AND u.last_seen < ? AND (r.user_id IS NULL OR (r.sent_at < ? AND (r.count < ? OR u.last_seen > r.sent_at)))";
  const { results } = await env.DB.prepare(
    `SELECT u.id, u.first_name, u.last_seen, r.sent_at, r.count, r.idx FROM users u LEFT JOIN reminders r ON r.user_id=u.id
     WHERE ${where} ORDER BY IFNULL(r.sent_at, 0) LIMIT ?`
  ).bind(...(all ? [cut, limit] : [cut, cut, MAX_PER_ABSENCE, limit])).all();
  for (const u of results || []) {
    const list = all && !(u.last_seen < cut) && general.length ? general : messages;
    const idx = u.idx === null || u.idx === undefined ? Number(u.id) % list.length : (u.idx + 1) % list.length;
    const count = u.sent_at && u.last_seen <= u.sent_at ? u.count + 1 : 1;
    // اول ثبت، بعد ارسال؛ تا پیام تکراری نره (حتی اگه کاربر ربات رو بلاک کرده باشه)
    await env.DB.prepare("INSERT INTO reminders (user_id, sent_at, count, idx) VALUES (?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET sent_at=excluded.sent_at, count=excluded.count, idx=excluded.idx")
      .bind(u.id, now, count, idx).run();
    const name = String(u.first_name || "دوست عزیز").replace(/[<>&]/g, "");
    const text = list[idx].replaceAll("{name}", () => name).replaceAll("{days}", String(Math.floor((now - (u.last_seen || now)) / DAY)));
    const gift = offer && u.last_seen && u.last_seen < cut ? await offer(u.id) : ""; // تخفیف فقط برای غیرفعال‌ها
    await send(u.id, text + gift).catch(() => {});
    await new Promise((r) => setTimeout(r, 60)); // زیر سقف سرعت تلگرام
  }
  return { sent: (results || []).length };
}
