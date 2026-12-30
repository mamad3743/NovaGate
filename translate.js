// ترجمه‌ی خودکار متن‌های فارسی به زبان کاربر، با کش توی دیتابیس.
// با متغیر GOOGLE_TRANSLATE_KEY از سرویس رسمی گوگل استفاده میشه؛ وگرنه سرویس رایگانِ غیررسمی.
import { pairsFor } from "./i18n.js";

const FA = /[\u0621-\u064a\u067e\u0686\u0698\u06a9\u06af\u06cc]/;
// این‌ها دست‌نخورده می‌مونن و برای ترجمه هم فرستاده نمیشن: کد و لینک، تگ، یوزرنیم، دستور، شماره‌ی کارت
const KEEP = /(<code>[\s\S]*?<\/code>|<pre>[\s\S]*?<\/pre>|<[^>]+>|[a-z][a-z0-9+.-]*:\/\/\S+|@\w+|\/[a-z_]{2,}|[0-9۰-۹][0-9۰-۹ -]{8,}[0-9۰-۹]|\n)/gi;
const CODES = { zh: "zh-CN" };
let ready = false;
const ensure = async (env) => {
  if (ready === env.DB) return;
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS tr_cache (lang TEXT, src TEXT, out TEXT, PRIMARY KEY (lang, src))").run();
  ready = env.DB;
};

async function google(env, text, lang) {
  const signal = AbortSignal.timeout(4000), tl = CODES[lang] || lang;
  if (env.GOOGLE_TRANSLATE_KEY) {
    const r = await fetch(`https://translation.googleapis.com/language/translate/v2?key=${env.GOOGLE_TRANSLATE_KEY}`, { method: "POST", signal, headers: { "content-type": "application/json" }, body: JSON.stringify({ q: text, source: "fa", target: tl, format: "text" }) });
    return (await r.json()).data.translations[0].translatedText;
  }
  const r = await fetch(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=fa&tl=${tl}&dt=t&q=${encodeURIComponent(text)}`, { signal });
  if (!r.ok) throw new Error(`translate ${r.status}`);
  return (await r.json())[0].map((x) => x[0]).join("");
}

async function one(env, core, lang, dict) {
  if (dict.has(core)) return dict.get(core);
  await ensure(env);
  const hit = await env.DB.prepare("SELECT out FROM tr_cache WHERE lang=? AND src=?").bind(lang, core).first();
  if (hit) return hit.out;
  try {
    const out = String(await google(env, core, lang)).replace(/</g, "‹").replace(/>/g, "›").trim();
    if (!out) return core;
    await env.DB.prepare("INSERT OR REPLACE INTO tr_cache (lang, src, out) VALUES (?,?,?)").bind(lang, core, out).run();
    return out;
  } catch (e) {
    console.error("translate", e?.message || e);
    return core; // ترجمه نشد: همون فارسی
  }
}

export async function translateText(env, text, lang) {
  if (typeof text !== "string" || lang === "fa" || !FA.test(text)) return text;
  const dict = new Map(pairsFor(lang));
  if (dict.has(text.trim())) return dict.get(text.trim());
  const parts = text.split(KEEP);
  const out = await Promise.all(parts.map(async (p, i) => {
    if (i % 2 || !p || !FA.test(p)) return p || "";
    const [, lead, core, tail] = p.match(/^(\s*)([\s\S]*?)(\s*)$/);
    return lead + (await one(env, core, lang, dict)) + tail;
  }));
  return out.join("");
}

// متن، کپشن، دکمه‌ها و بلوک‌های Rich Message
export async function translatePayload(env, p, lang) {
  if (!p || lang === "fa") return p;
  const tr = (s) => translateText(env, s, lang);
  const button = async (b) => (typeof b === "string" ? tr(b) : { ...b, text: await tr(b.text) });
  const rows = (r) => Promise.all(r.map((row) => Promise.all(row.map(button))));
  const out = { ...p };
  for (const k of ["text", "caption"]) if (out[k]) out[k] = await tr(out[k]);
  const m = out.reply_markup;
  if (m) {
    out.reply_markup = { ...m };
    for (const k of ["keyboard", "inline_keyboard"]) if (m[k]) out.reply_markup[k] = await rows(m[k]);
  }
  if (out.rich_message?.blocks) {
    out.rich_message = { ...out.rich_message, blocks: await Promise.all(out.rich_message.blocks.map(async (b) =>
      b.type === "buttons" ? { ...b, buttons: await Promise.all(b.buttons.map(button)) } : { ...b, text: await tr(b.text) })) };
  }
  return out;
}

// دکمه‌ی ترجمه‌شده‌ای که کاربر زده → متن فارسی اصلی
export async function sourceOf(env, text, lang) {
  if (!text || lang === "fa" || String(text).length > 64) return text;
  await ensure(env);
  const hit = await env.DB.prepare("SELECT src FROM tr_cache WHERE lang=? AND out=?").bind(lang, String(text).trim()).first().catch(() => null);
  return hit?.src || text;
}
