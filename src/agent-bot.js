// درخواست پنل نمایندگی از داخل ربات، تأیید ادمین و شارژ پنل از کیف پول
import { adminAgents, ensureAgents, syncAgent } from "./agent.js";
const money = (n) => Math.round(n || 0).toLocaleString("fa-IR") + " تومان";
const esc = (s) => String(s ?? "").replace(/[<>&]/g, "");
const kb = (rows) => ({ reply_markup: { inline_keyboard: rows } });
const agentOf = async (env, userId) => {
  await ensureAgents(env);
  await env.DB.prepare("ALTER TABLE agents ADD COLUMN tg_id INTEGER").run().catch(() => {});
  return env.DB.prepare("SELECT * FROM agents WHERE tg_id=?").bind(userId).first();
};

export async function showAgentMenu(env, chatId, userId, h) {
  const a = await agentOf(env, userId);
  if (a) {
    const rows = [[50000, 100000, 500000].map((v) => ({ text: `+${v / 1000} هزار`, callback_data: `ag:pay:${v}` }))];
    if (h.base) rows.push([{ text: "🚪 ورود به پنل", url: `${h.base}/agent` }]);
    return h.send(env, chatId, `🧑‍💼 <b>پنل نمایندگی تو</b>\n\n👤 نام کاربری: <code>${a.username}</code>\n💰 موجودی پنل: ${money(a.balance)}\n📦 هر گیگ: ${money(a.price)}\n\nشارژ پنل از کیف پول ربات:`, kb(rows));
  }
  const price = Number(await h.getSetting(env, "agent_default_price", "0"));
  if (!(price > 0)) return h.send(env, chatId, "فعلاً درخواست نمایندگی پذیرفته نمیشه.");
  return h.send(env, chatId, `🧑‍💼 <b>پنل نمایندگی</b>\n\nخودت کاربر بساز و بفروش. هزینه فقط بر اساس مصرف واقعی کم میشه.\n📦 هر گیگ: <b>${money(price)}</b>`, kb([[{ text: "✅ درخواست نمایندگی", callback_data: "ag:req", style: "success" }]]));
}

export async function handleAgentCallback(env, cq, h) {
  const [, act, raw] = cq.data.split(":");
  const userId = cq.from.id, chatId = cq.message.chat.id, value = Number(raw);
  await h.answer(env, cq.id, "");
  if (act === "req") {
    if (await agentOf(env, userId)) return showAgentMenu(env, chatId, userId, h);
    const last = Number((await h.stateGet(env, `agentreq:${userId}`)) || 0);
    if (Date.now() - last < 86400000) return h.send(env, chatId, "درخواستت ثبت شده؛ منتظر جواب باش.");
    await h.stateSet(env, `agentreq:${userId}`, String(Date.now()));
    for (const admin of h.admins(env))
      await h.send(env, admin, `🧑‍💼 <b>درخواست نمایندگی</b>\n\n${esc(cq.from.first_name)} ${cq.from.username ? "@" + esc(cq.from.username) : ""}\n<code>${userId}</code>`, kb([[{ text: "✅ تأیید", callback_data: `ag:ok:${userId}`, style: "success" }, { text: "❌ رد", callback_data: `ag:no:${userId}`, style: "danger" }]]));
    return h.send(env, chatId, "✅ درخواستت برای مدیر رفت.");
  }
  if (act === "pay") {
    const a = await agentOf(env, userId);
    if (!a?.enabled || ![50000, 100000, 500000].includes(value)) return h.send(env, chatId, "پنل نمایندگی فعالی نداری.");
    const debit = await env.DB.prepare("UPDATE users SET wallet_balance=wallet_balance-? WHERE id=? AND wallet_balance>=?").bind(value, userId, value).run();
    if (!(debit.meta?.changes > 0)) return h.send(env, chatId, "موجودی کیف پولت کافی نیست. اول کیف پول ربات رو شارژ کن.");
    await env.DB.prepare("UPDATE agents SET balance=balance+? WHERE id=?").bind(value, a.id).run();
    await syncAgent(env, a.id, h.getPanel).catch((e) => console.error("agent sync", e.message));
    return showAgentMenu(env, chatId, userId, h);
  }
  if (!h.isAdmin(env, userId)) return;
  // فقط یک بار: درخواستی که جواب گرفته دوباره پردازش نمیشه
  if (!Number((await h.stateGet(env, `agentreq:${value}`)) || 0)) return h.send(env, chatId, "این درخواست قبلاً بررسی شده.");
  if (act === "no") {
    await h.stateSet(env, `agentreq:${value}`, "0");
    await h.send(env, value, "درخواست نمایندگی‌ات رد شد.");
    return h.send(env, chatId, "رد شد.");
  }
  if (await agentOf(env, value)) return h.send(env, chatId, "این کاربر قبلاً پنل داره.");
  const { panels } = await adminAgents(env, null, h.getPanel);
  const username = `n${value}`.slice(0, 12);
  const pass = Array.from(crypto.getRandomValues(new Uint8Array(10)), (b) => "abcdefghijkmnpqrstuvwxyz23456789"[b % 32]).join("");
  const price = Number(await h.getSetting(env, "agent_default_price", "0"));
  const r = await adminAgents(env, { username, pass, price, panel_id: panels[0]?.id, panels: panels.map((p) => p.id) }, h.getPanel);
  if (r.error) return h.send(env, chatId, `⚠️ ساخته نشد: ${r.error}`);
  await env.DB.prepare("UPDATE agents SET tg_id=? WHERE username=?").bind(value, username).run();
  await h.stateSet(env, `agentreq:${value}`, "0");
  await h.send(env, value, `🎉 پنل نمایندگی‌ات آماده شد!\n\n👤 نام کاربری: <code>${username}</code>\n🔑 رمز: <code>${pass}</code>\n${h.base ? `🌐 ${h.base}/agent\n` : ""}\nبعد از ورود رمزت رو عوض کن. برای شارژ، دکمه‌ی «🧑‍💼 پنل نمایندگی» رو بزن.`);
  return h.send(env, chatId, `✅ پنل <code>${username}</code> ساخته شد (هر گیگ ${money(price)}).`);
}
