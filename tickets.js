// تیکت داخل ربات: کاربر پیام میده، ادمین از همون ربات جواب میده (آیدی ادمین دیده نمیشه)
const TTL = 30 * 60 * 1000;
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const kb = (rows) => ({ reply_markup: { inline_keyboard: rows } });
export const adminTicketButtons = (id) => kb([[{ text: "✍️ پاسخ", callback_data: `tk:a:${id}` }, { text: "✅ بستن تیکت", callback_data: `tk:c:${id}` }]]);
export const userTicketButtons = (id) => kb([[{ text: "✍️ پاسخ", callback_data: `tk:r:${id}` }]]);
export const supportButtons = kb([[{ text: "✉️ ارسال تیکت به پشتیبانی", callback_data: "tk:new" }]]);
const cancel = kb([[{ text: "❌ انصراف", callback_data: "tk:x" }]]);

export async function handleTicketCallback(env, cq, h) {
  const [, act, raw] = cq.data.split(":");
  const id = Number(raw), userId = cq.from.id, chatId = cq.message.chat.id;
  await h.answer(env, cq.id, "");
  if (act === "x") {
    await h.clearUserState(env, userId);
    if (h.isAdmin(env, userId)) await h.clearAdminState(env, userId);
    return h.send(env, chatId, "لغو شد.");
  }
  if (act === "new" || act === "r") {
    await h.setUserState(env, userId, { action: "ticket", ts: Date.now() });
    return h.send(env, chatId, "✍️ پیامت رو بنویس و بفرست (متن یا عکس).", cancel);
  }
  if (!h.isAdmin(env, userId)) return;
  if (act === "list") {
    const { results } = await env.DB.prepare("SELECT t.id, t.status, u.first_name FROM tickets t LEFT JOIN users u ON u.id=t.user_id WHERE t.status!='closed' ORDER BY t.status='open' DESC, t.updated_at DESC LIMIT 20").all();
    const rows = (results || []).map((t) => [{ text: `${t.status === "open" ? "🔴" : "🟡"} #${t.id} ${t.first_name || "کاربر"}`, callback_data: `tk:v:${t.id}` }]);
    rows.push([{ text: "🔙 برگشت", callback_data: "adm:g:users", style: "none" }]);
    return h.send(env, chatId, rows.length > 1 ? "🎫 تیکت‌های باز (🔴 منتظر جواب):" : "تیکت بازی نیست.", kb(rows));
  }
  const t = await env.DB.prepare("SELECT * FROM tickets WHERE id=?").bind(id).first();
  if (!t) return h.send(env, chatId, "تیکت پیدا نشد.");
  if (act === "v") {
    const { results } = await env.DB.prepare("SELECT sender_type, message FROM ticket_messages WHERE ticket_id=? ORDER BY id DESC LIMIT 6").bind(id).all();
    const lines = (results || []).reverse().map((m) => `${m.sender_type === "admin" ? "🛠 شما" : "👤 کاربر"}: ${esc(m.message.slice(0, 500))}`);
    return h.send(env, chatId, `🎫 <b>تیکت #${id}</b> — <code>${t.user_id}</code>\n\n${lines.join("\n\n")}`, adminTicketButtons(id));
  }
  if (act === "a") {
    await h.setAdminState(env, userId, { action: "ticket_answer", id, ts: Date.now() });
    return h.send(env, chatId, `✍️ جواب تیکت #${id} رو بنویس (متن یا عکس).`, cancel);
  }
  if (act === "c") {
    await env.DB.prepare("UPDATE tickets SET status='closed', updated_at=?, closed_at=? WHERE id=?").bind(Date.now(), Date.now(), id).run();
    await h.send(env, t.user_id, `✅ تیکت #${id} بسته شد.`);
    return h.send(env, chatId, `تیکت #${id} بسته شد.`);
  }
}

// پیام بعدی کاربر یا ادمین وقتی منتظر متن تیکت هستیم
export async function handleTicketMessage(env, message, st, h) {
  const userId = message.from.id, chatId = message.chat.id;
  const admin = st.action === "ticket_answer";
  const clear = () => (admin ? h.clearAdminState(env, userId) : h.clearUserState(env, userId));
  if (Date.now() - (st.ts || 0) > TTL) {
    await clear();
    return h.send(env, chatId, "زمان ارسال تیکت تموم شد؛ دوباره از دکمه شروع کن.");
  }
  const photo = message.photo?.length ? message.photo[message.photo.length - 1].file_id : null;
  const body = String(message.text || message.caption || "").trim().slice(0, 3000);
  if (!body && !photo) return h.send(env, chatId, "فقط متن یا عکس بفرست.", cancel);
  const stored = photo ? `[عکس] ${body}`.trim() : body;
  const now = Date.now();
  const addMessage = (id, type) => env.DB.prepare("INSERT INTO ticket_messages (ticket_id, sender_id, sender_type, message, created_at) VALUES (?,?,?,?,?)").bind(id, userId, type, stored, now).run();
  const deliver = (to, title, buttons) => (photo ? h.photo(env, to, photo, `${title}\n\n${esc(body.slice(0, 900))}`, buttons) : h.send(env, to, `${title}\n\n${esc(body)}`, buttons));

  if (admin) {
    const t = await env.DB.prepare("SELECT user_id FROM tickets WHERE id=?").bind(st.id).first();
    await clear();
    if (!t) return h.send(env, chatId, "تیکت پیدا نشد.");
    await addMessage(st.id, "admin");
    await env.DB.prepare("UPDATE tickets SET status='pending', updated_at=?, closed_at=NULL WHERE id=?").bind(now, st.id).run();
    const r = await deliver(t.user_id, `🎫 پاسخ پشتیبانی (تیکت #${st.id}):`, userTicketButtons(st.id));
    return h.send(env, chatId, r?.ok === false ? "⚠️ ارسال نشد (شاید کاربر ربات رو بلاک کرده)." : "✅ جواب ارسال شد.");
  }
  // هر کاربر یک تیکت باز؛ پیام‌های بعدی به همون اضافه میشن
  let id = (await env.DB.prepare("SELECT id FROM tickets WHERE user_id=? AND status!='closed' ORDER BY id DESC LIMIT 1").bind(userId).first())?.id;
  if (id) await env.DB.prepare("UPDATE tickets SET status='open', updated_at=? WHERE id=?").bind(now, id).run();
  else
    id = (await env.DB.prepare("INSERT INTO tickets (user_id, subject, status, priority, created_at, updated_at) VALUES (?,?,'open','normal',?,?)")
      .bind(userId, stored.slice(0, 60), now, now).run()).meta.last_row_id;
  await addMessage(id, "user");
  await clear();
  const who = `${esc(message.from.first_name || "کاربر")} — <code>${userId}</code>`;
  for (const a of h.admins(env)) await deliver(a, `🎫 <b>تیکت #${id}</b>\n${who}`, adminTicketButtons(id));
  return h.send(env, chatId, `✅ پیامت برای پشتیبانی رفت (تیکت #${id}). جواب همین‌جا میاد.`);
}
