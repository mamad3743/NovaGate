// قابلیت‌های دلخواه: کدی که صاحب ربات توی پنل میذاره و یک دکمه به ربات اضافه می‌کنه.
// ⚠️ این کد دسترسی کامل به سرور داره. خاموش کردن اضطراری: متغیر PLUGINS_OFF=1
const compiled = new Map();

export function compile(code) {
  if (compiled.has(code)) return compiled.get(code);
  const p = new Function(`"use strict";\n${code}`)();
  if (!p || typeof p.button !== "string" || !p.button.trim() || typeof p.run !== "function") throw new Error("کد باید { button, run } برگردونه");
  compiled.set(code, p);
  return p;
}

export const parsePlugins = (json) => {
  try { const list = JSON.parse(json || "[]"); return Array.isArray(list) ? list : []; } catch { return []; }
};

export async function activePlugins(env, getSetting) {
  if (env.PLUGINS_OFF === "1") return [];
  return parsePlugins(await getSetting(env, "plugins", "[]")).filter((x) => x.enabled).flatMap((x) => {
    try { return [{ id: x.id, ...compile(x.code) }]; } catch (e) { console.error("plugin", x.name, e?.message); return []; }
  });
}

// امکاناتی که کد پلاگین می‌بینه
function context(env, from, chatId, id, h) {
  const markup = (rows) => (rows ? { reply_markup: { inline_keyboard: rows.map((r) => r.map((b) => (b.url ? { text: b.text, url: b.url } : { text: b.text, callback_data: `pl:${id}:${b.data ?? ""}`.slice(0, 64) }))) } } : {});
  return {
    userId: from.id, chatId, name: String(from.first_name || "").replace(/[<>&]/g, ""), isAdmin: h.isAdmin(env, from.id),
    reply: (text, buttons) => h.send(env, chatId, text, markup(buttons)),
    send: (to, text, buttons) => h.send(env, to, text, markup(buttons)),
    db: env.DB,
    get: (key) => h.stateGet(env, `plugin:${id}:${key}`),
    set: (key, value) => h.stateSet(env, `plugin:${id}:${key}`, String(value)),
  };
}

export async function runPlugin(env, p, from, chatId, h, data = null) {
  const fn = data === null || data === "" ? p.run : p.click;
  if (!fn || (p.adminOnly && !h.isAdmin(env, from.id))) return;
  try {
    let timer;
    await Promise.race([
      fn.call(p, context(env, from, chatId, p.id, h), data),
      new Promise((_, no) => (timer = setTimeout(() => no(new Error("زمان اجرا تموم شد")), 10000))),
    ]).finally(() => clearTimeout(timer));
  } catch (e) {
    console.error("plugin", p.button, e?.message || e);
    await h.send(env, chatId, h.isAdmin(env, from.id) ? `⚠️ خطای قابلیت «${p.button}»: ${String(e?.message || e).replace(/[<>&]/g, "").slice(0, 300)}` : "این بخش فعلاً در دسترس نیست.");
  }
}

export const PLUGIN_PAGE = `<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>قابلیت‌های دلخواه</title>
<style>body{font-family:system-ui,sans-serif;background:#12101c;color:#eee;max-width:720px;margin:auto;padding:16px}input,textarea,select,button{font:inherit;width:100%;box-sizing:border-box;margin:6px 0;padding:10px;border-radius:10px;border:1px solid #443a66;background:#1c1930;color:#eee}textarea{height:300px;direction:ltr;font-family:monospace}button{background:#7c3aed;cursor:pointer}a{color:#c4a8ff}small{color:#aaa}#msg{white-space:pre-wrap}</style></head><body>
<a href="/panel">بازگشت به پنل</a><h2>قابلیت‌های دلخواه</h2>
<p><small>⚠️ کدِ اینجا دسترسی کامل به سرور، دیتابیس و توکن ربات داره. فقط کدی رو بذار که خودت فهمیدیش یا به نویسنده‌اش اعتماد داری. حلقه‌ی بی‌پایان ربات رو قفل می‌کنه (راه نجات: متغیر PLUGINS_OFF=1).</small></p>
<select id="list"></select>
<input id="name" placeholder="اسم قابلیت">
<textarea id="code" spellcheck="false"></textarea>
<label><input type="checkbox" id="on" checked style="width:auto"> روشن</label>
<input id="pw" type="password" placeholder="رمز پنل (برای ذخیره یا حذف)">
<button id="save">ذخیره</button><button id="del">حذف</button><p id="msg"></p>
<script>
const EXAMPLE = [
  "return {",
  "  button: '🎁 هدیه',",
  "  // وقتی دکمه‌ی منو زده میشه",
  "  async run(ctx) {",
  "    await ctx.reply('سلام ' + ctx.name, [[{ text: 'بزن', data: 'go' }]]);",
  "  },",
  "  // وقتی دکمه‌ی داخل پیام زده میشه",
  "  async click(ctx, data) {",
  "    await ctx.reply('زدی: ' + data);",
  "  },",
  "};",
].join("\\n");
const $ = (i) => document.getElementById(i);
let items = [];
const api = async (body) => {
  const r = await fetch("/api/plugins", body ? { method: "POST", headers: { "x-panel": "1", "content-type": "application/json" }, body: JSON.stringify(body) } : {});
  const j = await r.json();
  if (!j.ok) throw new Error(r.status === 401 && !body ? "اول وارد پنل شو." : j.error);
  return j;
};
const show = () => { const p = items.find((x) => x.id === $("list").value); $("name").value = p ? p.name : ""; $("code").value = p ? p.code : EXAMPLE; $("on").checked = p ? p.enabled : true; };
async function load(selected) {
  items = (await api()).plugins;
  $("list").replaceChildren(new Option("➕ قابلیت جدید", ""), ...items.map((p) => new Option((p.enabled ? "🟢 " : "⚪️ ") + p.name, p.id)));
  $("list").value = selected || ""; show();
}
const act = async (extra) => {
  try {
    const j = await api({ id: $("list").value, password: $("pw").value, ...extra });
    await load(j.id); $("msg").textContent = "انجام شد ✅ (از /start بعدی دیده میشه)";
  } catch (e) { $("msg").textContent = "⚠️ " + e.message; }
};
$("list").onchange = show;
$("save").onclick = () => act({ name: $("name").value, code: $("code").value, enabled: $("on").checked });
$("del").onclick = () => act({ remove: true });
load().catch((e) => ($("msg").textContent = "⚠️ " + e.message));
</script></body></html>`;
