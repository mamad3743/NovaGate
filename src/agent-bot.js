// درخواست پنل نمایندگی از داخل ربات، تأیید ادمین و شارژ پنل از کیف پول
import { adminAgents, ensureAgents, syncAgent, expired, hashPass, logAgent } from "./agent.js";
const money = (n) => Math.round(n || 0).toLocaleString("fa-IR") + " تومان";
const esc = (s) => String(s ?? "").replace(/[<>&]/g, "");
const kb = (rows) => ({ reply_markup: { inline_keyboard: rows } });
const agentOf = async (env, userId) => {
  await ensureAgents(env);
  return env.DB.prepare("SELECT * FROM agents WHERE tg_id=?").bind(userId).first();
};

export async function showMyPanel(env, chatId, a, h) {
  const { fee, days } = await signup(env, h);
  const users = (await env.DB.prepare("SELECT COUNT(*) AS n, IFNULL(SUM(off=0),0) AS on_ FROM agent_users WHERE agent_id=?").bind(a.id).first()) || {};
  const left = a.expires_at ? Math.ceil((a.expires_at - Date.now()) / 86400000) : null;
  const state = !a.enabled ? "⛔️ غیرفعال" : expired(a) ? "⌛️ مهلت تموم شده" : a.balance > 0 ? "🟢 فعال" : "🔴 موجودی تموم شده";
  const lines = [`🗂 <b>پنل من</b>`, "", `وضعیت: ${state}`, `👤 نام کاربری: <code>${a.username}</code>`, `💰 موجودی: <b>${money(a.balance)}</b>`, `📦 هر گیگ: ${money(a.price)}`,
    `📊 مصرف کل: ${((a.used || 0) / 1024 ** 3).toFixed(2)} گیگ (${money(a.spent)})`, `👥 کاربرها: ${users.n || 0} (روشن: ${users.on_ || 0})`, `📅 اعتبار: ${left === null ? "بدون انقضا" : left > 0 ? `${left} روز مونده` : "تموم شده"}`, "", "شارژ موجودی از کیف پول ربات:"];
  const rows = [[50000, 100000, 500000].map((v) => ({ text: `+${v / 1000} هزار`, callback_data: `ag:pay:${v}` }))];
  if (days > 0 && a.expires_at) rows.push([{ text: `♻️ تمدید ${days} روزه (${fee ? money(fee) : "رایگان"})`, callback_data: "ag:renew", style: "success" }]);
  rows.push([{ text: "🔑 رمز جدید", callback_data: "ag:pass" }, { text: "🔄 بروزرسانی", callback_data: "ag:info" }]);
  if (h.base) rows.push([{ text: "🚪 ورود به پنل", url: `${h.base}/agent` }]);
  return h.send(env, chatId, lines.join("\n"), kb(rows));
}
export async function showMine(env, chatId, userId, h) {
  const a = await agentOf(env, userId);
  return a ? showMyPanel(env, chatId, a, h) : h.send(env, chatId, "هنوز پنلی نداری. از دکمه‌ی «ساخت پنل نمایندگی» شروع کن.");
}

export async function showAgentMenu(env, chatId, userId, h) {
  const a = await agentOf(env, userId);
  if (a) return showMyPanel(env, chatId, a, h);
  const { price, fee, intro } = await signup(env, h);
  if (!(price > 0)) return h.send(env, chatId, h.isAdmin(env, userId) ? "هنوز قیمت هر گیگ رو ثبت نکردی: /admin ← کاربران ← پنل نماینده‌ها ← تنظیمات ساخت پنل." : "ساخت پنل فعلاً فعال نیست.");
  return h.send(env, chatId, `🧑‍💼 <b>ساخت پنل نمایندگی</b>\n\n${esc(intro)}\n\n💳 هزینه‌ی ساخت: <b>${fee ? money(fee) : "رایگان"}</b> (از کیف پول)\n📦 هر گیگ مصرف: <b>${money(price)}</b>`, kb([[{ text: "🛠 ساخت پنل", callback_data: "ag:make", style: "success" }]]));
}

const DEFAULT_INTRO = "با پنل نمایندگی خودت کاربر می‌سازی و می‌فروشی. هزینه فقط بر اساس مصرف واقعی از موجودی پنل کم میشه.";
const signup = async (env, h) => ({
  days: Number(await h.getSetting(env, "agent_days", "0")) || 0,
  price: Number(await h.getSetting(env, "agent_default_price", "0")) || 0,
  fee: Number(await h.getSetting(env, "agent_fee", "0")) || 0,
  intro: (await h.getSetting(env, "agent_intro", "")) || DEFAULT_INTRO,
});
const newPass = () => Array.from(crypto.getRandomValues(new Uint8Array(10)), (b) => "abcdefghijkmnpqrstuvwxyz23456789"[b % 32]).join("");
const building = new Set(); // دوبار زدن دکمه نباید دو بار پول کم کنه

async function makePanel(env, cq, h) {
  const userId = cq.from.id, chatId = cq.message.chat.id;
  if (await agentOf(env, userId)) return showAgentMenu(env, chatId, userId, h);
  const { price, fee, days } = await signup(env, h);
  const { panels } = await adminAgents(env, null, h.getPanel);
  if (!(price > 0) || !panels.length) return h.send(env, chatId, "ساخت پنل فعلاً فعال نیست.");
  if (building.has(userId)) return;
  building.add(userId);
  try {
    if (fee > 0) {
      const debit = await env.DB.prepare("UPDATE users SET wallet_balance=wallet_balance-? WHERE id=? AND wallet_balance>=?").bind(fee, userId, fee).run();
      if (!(debit.meta?.changes > 0)) return h.send(env, chatId, `موجودی کیف پولت کافی نیست. برای ساخت پنل ${money(fee)} لازمه؛ اول کیف پول رو شارژ کن.`);
    }
    const username = `n${userId}`.slice(0, 12);
    const pass = newPass();
    const r = await adminAgents(env, { username, pass, price, panel_id: panels[0].id, panels: panels.map((p) => p.id) }, h.getPanel).catch((e) => ({ error: e.message }));
    if (r.error) {
      // ساخته نشد: هزینه برمی‌گرده
      if (fee > 0) await env.DB.prepare("UPDATE users SET wallet_balance=wallet_balance+? WHERE id=?").bind(fee, userId).run();
      for (const admin of h.admins(env)) await h.send(env, admin, `⚠️ ساخت پنل نمایندگی برای <code>${userId}</code> نشد: ${esc(r.error)}`);
      return h.send(env, chatId, "پنل ساخته نشد و هزینه به کیف پولت برگشت.");
    }
    await env.DB.prepare("UPDATE agents SET tg_id=?, expires_at=? WHERE username=?").bind(userId, days > 0 ? Date.now() + days * 86400000 : 0, username).run();
    await h.send(env, chatId, `🎉 پنلت ساخته شد!\n\n👤 نام کاربری: <code>${username}</code>\n🔑 رمز: <code>${pass}</code>\n${h.base ? `🌐 ${h.base}/agent\n` : ""}\nبعد از ورود رمزت رو عوض کن. برای شارژ موجودی و دیدن اطلاعات، دکمه‌ی «🗂 پنل من» رو بزن.`);
    for (const admin of h.admins(env)) await h.send(env, admin, `🧑‍💼 پنل نمایندگی <code>${username}</code> ساخته شد.${fee ? ` هزینه: ${money(fee)}` : ""}`);
  } finally {
    building.delete(userId);
  }
}

export async function handleAgentCallback(env, cq, h) {
  const [, act, raw] = cq.data.split(":");
  const userId = cq.from.id, chatId = cq.message.chat.id, value = Number(raw);
  await h.answer(env, cq.id, "");
  if (act === "make") return makePanel(env, cq, h);
  if (act === "info") return showMine(env, chatId, userId, h);
  if (act === "pass" || act === "renew") {
    const a = await agentOf(env, userId);
    if (!a) return;
    if (act === "pass") {
      const pass = newPass();
      await env.DB.prepare("UPDATE agents SET pass=? WHERE id=?").bind(await hashPass(pass), a.id).run();
      return h.send(env, chatId, `🔑 رمز جدید پنل: <code>${pass}</code>\nرمز قبلی دیگه کار نمی‌کنه.`);
    }
    const { fee, days } = await signup(env, h);
    if (!(days > 0) || !a.expires_at) return showMyPanel(env, chatId, a, h);
    // تمدید و کسر پول؛ شرط expires_at جلوی دوبار کم شدن با دوبار زدن رو می‌گیره
    if (building.has(userId)) return;
    building.add(userId);
    try {
      const debit = await env.DB.prepare("UPDATE users SET wallet_balance=wallet_balance-? WHERE id=? AND wallet_balance>=?").bind(fee, userId, fee).run();
      if (!(debit.meta?.changes > 0)) return h.send(env, chatId, `موجودی کیف پولت کافی نیست؛ تمدید ${money(fee)} لازم داره.`);
      await env.DB.prepare("UPDATE agents SET expires_at=? WHERE id=?").bind(Math.max(Date.now(), a.expires_at) + days * 86400000, a.id).run();
      if (fee) await logAgent(env, a.id, "renew", fee);
      await syncAgent(env, a.id, h.getPanel).catch((e) => console.error("agent sync", e.message));
      return showMine(env, chatId, userId, h);
    } finally {
      building.delete(userId);
    }
  }
  if (act === "pay") {
    const a = await agentOf(env, userId);
    if (!a?.enabled || ![50000, 100000, 500000].includes(value)) return h.send(env, chatId, "پنل نمایندگی فعالی نداری.");
    const debit = await env.DB.prepare("UPDATE users SET wallet_balance=wallet_balance-? WHERE id=? AND wallet_balance>=?").bind(value, userId, value).run();
    if (!(debit.meta?.changes > 0)) return h.send(env, chatId, "موجودی کیف پولت کافی نیست. اول کیف پول ربات رو شارژ کن.");
    await env.DB.prepare("UPDATE agents SET balance=balance+? WHERE id=?").bind(value, a.id).run();
    await logAgent(env, a.id, "charge", value);
    await syncAgent(env, a.id, h.getPanel).catch((e) => console.error("agent sync", e.message));
    return showAgentMenu(env, chatId, userId, h);
  }
}
