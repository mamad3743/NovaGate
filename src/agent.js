// پنل نماینده‌ها روی اکانت PasarGuard خودت: کسر کیف پول بر اساس مصرف واقعی
import { mzReq, panelCreateUser } from "./panels.js";
import { qrPng } from "./qr.js";
import { AGENT_PAGE } from "./agent-ui.js";
import { REGULAR, BOLD } from "./font-assets.js";
import { withExtras } from "./agent-neon.js";
const GB = 1024 ** 3;
const json = (o, status = 200, headers = {}) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json", ...headers } });
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const sha = async (s) => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
const hashPass = async (pass, salt = hex(crypto.getRandomValues(new Uint8Array(8)))) => {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(pass), "PBKDF2", false, ["deriveBits"]);
  return `${salt}:${hex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: new TextEncoder().encode(salt), iterations: 100000 }, key, 256))}`;
};

export async function ensureAgents(env) {
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS agents (id INTEGER PRIMARY KEY, username TEXT UNIQUE, pass TEXT, panel_id INTEGER, price REAL, balance REAL DEFAULT 0, spent REAL DEFAULT 0, used REAL DEFAULT 0, enabled INTEGER DEFAULT 1)").run();
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS agent_users (username TEXT PRIMARY KEY, agent_id INTEGER, billed REAL DEFAULT 0, off INTEGER DEFAULT 0)").run();
  // ستون‌های چند پنلی (برای نصب‌های قبلی)
  for (const sql of ["ALTER TABLE agents ADD COLUMN panels TEXT", "ALTER TABLE agent_users ADD COLUMN panel_id INTEGER", "ALTER TABLE agent_users ADD COLUMN cat TEXT", "ALTER TABLE agent_users ADD COLUMN factor REAL"]) await env.DB.prepare(sql).run().catch(() => {});
}
const allowed = (a) => String(a.panels || a.panel_id).split(",").map(Number).filter(Boolean);
const panelOf = (env, a, row, getPanel) => getPanel(env, row.panel_id || a.panel_id);
const userPath = (u) => `/api/user/${encodeURIComponent(u)}`;
const usersOf = async (env, id) => (await env.DB.prepare("SELECT * FROM agent_users WHERE agent_id=?").bind(id).all()).results || [];
const agentById = (env, id) => env.DB.prepare("SELECT * FROM agents WHERE id=?").bind(id).first();

// مصرف تازه‌ی یک کاربر رو از موجودی نماینده کم می‌کنه
async function bill(env, a, panel, row) {
  const r = await mzReq(panel, "GET", userPath(row.username));
  if (r.status === 404) return null;
  if (!r.ok || !r.json) throw new Error("پنل جواب نداد");
  const used = r.json.used_traffic || 0;
  const delta = used >= row.billed ? used - row.billed : used; // مصرف ریست شده
  if (delta > 0) {
    // شرط billed جلوی دوبار کم شدن توی اجرای هم‌زمان رو می‌گیره
    const c = await env.DB.prepare("UPDATE agent_users SET billed=? WHERE username=? AND billed=?").bind(used, row.username, row.billed).run();
    if (c.meta?.changes > 0) {
      const cost = (delta / GB) * a.price * (row.factor || 1); // ضریب دسته‌بندی
      await env.DB.prepare("UPDATE agents SET balance=balance-?, spent=spent+?, used=used+? WHERE id=?").bind(cost, cost, delta, a.id).run();
    }
    row.billed = used;
  }
  return r.json;
}

// حساب کردن مصرف و خاموش/روشن کردن سرویس‌ها بر اساس موجودی
export async function syncAgent(env, id, getPanel) {
  let a = await agentById(env, id);
  if (!a) return;
  const rows = await usersOf(env, id);
  for (const row of rows) await panelOf(env, a, row, getPanel).then((panel) => panel && bill(env, a, panel, row)).catch((e) => console.error("agent bill", e.message));
  a = await agentById(env, id);
  const active = a.enabled && a.balance > 0;
  for (const row of rows) {
    // off=1 یعنی سیستم خاموشش کرده؛ خاموش‌شده‌ی دستی (off=2) دوباره روشن نمیشه
    if (active ? row.off !== 1 : row.off !== 0) continue;
    const r = await panelOf(env, a, row, getPanel).then((panel) => panel && mzReq(panel, "PUT", userPath(row.username), { status: active ? "active" : "disabled" })).catch(() => null);
    if (r?.ok) await env.DB.prepare("UPDATE agent_users SET off=? WHERE username=?").bind(active ? 0 : 1, row.username).run();
  }
}

let timer, running = false;
export function startBilling(env, getPanel) {
  if (timer) return;
  timer = setInterval(async () => {
    if (running) return;
    running = true;
    try {
      await ensureAgents(env);
      for (const a of (await env.DB.prepare("SELECT id FROM agents").all()).results || []) await syncAgent(env, a.id, getPanel).catch((e) => console.error("agent", e.message));
    } finally {
      running = false;
    }
  }, 5 * 60 * 1000);
  timer.unref?.();
}

const setting = async (env, key) => (await env.DB.prepare("SELECT value FROM settings WHERE key=?").bind(key).first())?.value || "";
// اسم و ظاهر پنل نماینده؛ هر کسی برای ربات خودش تغییر میده
async function brandOf(env) {
  return {
    name: (await setting(env, "agent_brand")) || (await setting(env, "bot_display_name")) || "پنل نمایندگی",
    tagline: (await setting(env, "agent_tagline")) || "سریع • امن • پایدار",
    logo: await setting(env, "agent_logo"),
    color: await setting(env, "agent_color"),
    theme: (await setting(env, "agent_theme")) || "neon",
  };
}
async function saveBrand(env, b) {
  const values = {
    agent_brand: String(b.name || "").trim().slice(0, 40),
    agent_tagline: String(b.tagline || "").trim().slice(0, 80),
    agent_logo: /^https:\/\/\S{1,300}$/.test(b.logo || "") ? b.logo : "",
    agent_theme: b.theme === "minimal" ? "minimal" : "neon",
    agent_color: /^#[0-9a-f]{6}$/i.test(b.color || "") ? b.color : "",
  };
  for (const [k, v] of Object.entries(values)) await env.DB.prepare("INSERT INTO settings (key, value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(k, v).run();
}

// دسته‌بندی‌ها: هر کدوم یک پنل، چند گروه PasarGuard و یک ضریب قیمت
const categories = async (env) => { try { return JSON.parse((await setting(env, "agent_categories")) || "[]"); } catch { return []; } };
async function saveCategory(env, c, getPanel) {
  const list = await categories(env);
  const rest = list.filter((x) => x.id !== c.id);
  if (!c.remove) {
    const name = String(c.name || "").trim().slice(0, 40), factor = Number(c.factor || 1);
    const panel = await getPanel(env, Number(c.panel_id));
    if (!name || !["pasarguard", "marzban"].includes(panel?.type)) return "اسم و پنل دسته رو انتخاب کن";
    if (!(factor >= 0.1 && factor <= 10)) return "ضریب باید بین 0.1 و 10 باشه";
    const item = { id: c.id || hex(crypto.getRandomValues(new Uint8Array(4))), name, panel_id: panel.id, groups: [].concat(c.groups || []).map(Number).filter(Boolean), factor };
    const i = list.findIndex((x) => x.id === item.id);
    if (i >= 0) rest.splice(i, 0, item);
    else rest.push(item);
  }
  await env.DB.prepare("INSERT INTO settings (key, value) VALUES ('agent_categories',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(JSON.stringify(rest)).run();
}

// ---------- API مدیر (احراز هویت توسط پنل اصلی) ----------
export async function adminAgents(env, b, getPanel) {
  await ensureAgents(env);
  if (b?.brand) await saveBrand(env, b.brand);
  else if (b?.category) {
    const error = await saveCategory(env, b.category, getPanel);
    if (error) return { error };
  }
  else if (b) {
    let id = Number(b.id) || 0;
    const price = Number(b.price), charge = Number(b.charge) || 0, pass = String(b.pass || "");
    if (pass && pass.length < 8) return { error: "رمز حداقل ۸ کاراکتر" };
    if (!(price > 0)) return { error: "قیمت هر گیگ رو بنویس" };
    if (!id) {
      const name = String(b.username || "").toLowerCase();
      if (!/^[a-z0-9]{3,12}$/.test(name) || !pass) return { error: "نام کاربری ۳ تا ۱۲ حرف/عدد انگلیسی و رمز لازمه" };
      const panel = await getPanel(env, Number([].concat(b.panels || b.panel_id)[0]));
      if (!["pasarguard", "marzban"].includes(panel?.type)) return { error: "حداقل یک پنل PasarGuard انتخاب کن" };
      if (await env.DB.prepare("SELECT id FROM agents WHERE username=?").bind(name).first()) return { error: "این نام کاربری هست" };
      id = (await env.DB.prepare("INSERT INTO agents (username, pass, panel_id, price) VALUES (?,?,?,?)").bind(name, await hashPass(pass), panel.id, price).run()).meta.last_row_id;
    } else if (pass) await env.DB.prepare("UPDATE agents SET pass=? WHERE id=?").bind(await hashPass(pass), id).run();
    if (b.panels) {
      const ids = [];
      for (const x of [].concat(b.panels)) if (["pasarguard", "marzban"].includes((await getPanel(env, Number(x)))?.type)) ids.push(Number(x));
      if (!ids.length) return { error: "حداقل یک پنل PasarGuard انتخاب کن" };
      await env.DB.prepare("UPDATE agents SET panels=?, panel_id=? WHERE id=?").bind(ids.join(","), ids[0], id).run();
    }
    await env.DB.prepare("UPDATE agents SET price=?, balance=balance+?, enabled=? WHERE id=?").bind(price, charge, b.enabled === false ? 0 : 1, id).run();
    await syncAgent(env, id, getPanel);
  }
  const agents = (await env.DB.prepare("SELECT a.id, a.panel_id, a.panels, a.username, a.price, a.balance, a.spent, a.used, a.enabled, (SELECT COUNT(*) FROM agent_users u WHERE u.agent_id=a.id) AS users FROM agents a").all()).results;
  const panels = (await env.DB.prepare("SELECT id, name FROM panels WHERE type IN ('pasarguard','marzban')").all()).results;
  for (const x of panels) {
    const panel = await getPanel(env, x.id);
    const r = panel?.type === "pasarguard" ? await mzReq(panel, "GET", "/api/groups").catch(() => null) : null;
    x.groups = (r?.json?.groups || []).map((g) => ({ id: g.id, name: g.name }));
  }
  return { agents, panels, brand: await brandOf(env), categories: await categories(env) };
}

// ---------- پنل نماینده ----------
const sign = async (env, a, exp) => sha(`${env.WEBHOOK_SECRET}|${a.pass}|${a.id}|${exp}`);
async function session(env, request) {
  const [id, exp, sig] = (request.headers.get("cookie")?.match(/agent=([^;]+)/)?.[1] || "").split(".");
  if (!sig || Number(exp) < Date.now()) return null;
  const a = await agentById(env, Number(id));
  return a && a.enabled && sig === (await sign(env, a, exp)) ? a : null;
}
const fails = new Map(); // محدودیت تلاش ورود

export async function handleAgent(request, env, getPanel) {
  const path = new URL(request.url).pathname;
  if (path === "/panel/agents") return new Response(null, { status: 302, headers: { location: "/panel#/agents" } });
  if (path === "/agent") return new Response(withExtras(AGENT_PAGE), { headers: { "content-type": "text/html; charset=utf-8", "x-frame-options": "DENY" } });
  if (path.startsWith("/agent/font/")) return new Response(Uint8Array.from(atob(path.endsWith("bold") ? BOLD : REGULAR), (c) => c.charCodeAt(0)), { headers: { "content-type": "font/ttf", "cache-control": "public, max-age=2592000" } });
  if (!path.startsWith("/agent/api")) return null;
  await ensureAgents(env);
  const post = request.method === "POST";
  if (post && request.headers.get("x-panel") !== "1") return json({ error: "درخواست نامعتبر" }, 403);
  const b = post ? await request.json().catch(() => ({})) : {};
  if (path === "/agent/api/brand") return json(await brandOf(env));
  if (path === "/agent/api/login") {
    const name = String(b.username || "").toLowerCase();
    const f = fails.get(name) || { n: 0, t: 0 };
    if (f.n >= 5 && Date.now() - f.t < 600000) return json({ error: "ده دقیقه بعد امتحان کن" }, 429);
    const a = await env.DB.prepare("SELECT * FROM agents WHERE username=?").bind(name).first();
    if (!a?.enabled || (await hashPass(String(b.pass || ""), a.pass.split(":")[0])) !== a.pass) {
      fails.set(name, { n: Date.now() - f.t < 600000 ? f.n + 1 : 1, t: Date.now() });
      return json({ error: "نام کاربری یا رمز اشتباهه" }, 401);
    }
    const exp = Date.now() + 86400000;
    return json({}, 200, { "set-cookie": `agent=${a.id}.${exp}.${await sign(env, a, exp)}; HttpOnly; SameSite=Strict; Path=/agent; Max-Age=86400${request.url.startsWith("https") ? "; Secure" : ""}` });
  }
  let a = await session(env, request);
  if (!a) return json({ error: "وارد شو" }, 401);
  const linkOf = (u, panel) => {
    const link = u.subscription_url || "";
    return link.startsWith("/") ? panel.base_url.replace(/\/+$/, "") + link : link;
  };
  if (path === "/agent/api/logout") return json({}, 200, { "set-cookie": "agent=; Path=/agent; Max-Age=0" });
  try {
    if (path === "/agent/api/qr") {
      const name = new URL(request.url).searchParams.get("u");
      const own = await env.DB.prepare("SELECT * FROM agent_users WHERE username=? AND agent_id=?").bind(name, a.id).first();
      const panel = own && (await panelOf(env, a, own, getPanel));
      const link = panel && linkOf((await mzReq(panel, "GET", userPath(own.username))).json || {}, panel);
      return link ? new Response(qrPng(link), { headers: { "content-type": "image/png" } }) : json({ error: "پیدا نشد" }, 404);
    }
    if (post) {
      const gb = Number(b.gb), days = Number(b.days) || 0;
      if (b.action === "password") {
        if (String(b.pass || "").length < 8) return json({ error: "رمز حداقل ۸ کاراکتر" }, 400);
        if ((await hashPass(String(b.old || ""), a.pass.split(":")[0])) !== a.pass) return json({ error: "رمز فعلی اشتباهه" }, 403);
        await env.DB.prepare("UPDATE agents SET pass=? WHERE id=?").bind(await hashPass(String(b.pass)), a.id).run();
        return json({});
      }
      if (b.action === "create") {
        if (!(a.balance > 0)) return json({ error: "موجودی نداری" }, 402);
        if (!/^[a-zA-Z0-9]{3,16}$/.test(b.name || "") || !(gb > 0)) return json({ error: "اسم (انگلیسی ۳ تا ۱۶) و حجم رو درست بنویس" }, 400);
        const username = `${a.username}_${b.name}`;
        const cats = (await categories(env)).filter((c) => allowed(a).includes(c.panel_id));
        const cat = cats.find((c) => c.id === b.category);
        if ((await categories(env)).length && !cat) return json({ error: "یک دسته‌بندی انتخاب کن" }, 400);
        const panelId = cat?.panel_id || Number(b.panel_id) || allowed(a)[0];
        let panel = allowed(a).includes(panelId) && (await getPanel(env, panelId));
        if (!panel) return json({ error: "این پنل برای تو فعال نیست" }, 403);
        if (cat?.groups.length) panel = { ...panel, extra: { ...panel.extra, group_ids: cat.groups } };
        await panelCreateUser(panel, { username, gb, days, note: `agent:${a.username}` });
        await env.DB.prepare("INSERT OR REPLACE INTO agent_users (username, agent_id, panel_id, cat, factor) VALUES (?,?,?,?,?)").bind(username, a.id, panelId, cat?.name || "", cat?.factor || 1).run();
      } else {
        // فقط کاربرهای خود همین نماینده
        const row = await env.DB.prepare("SELECT * FROM agent_users WHERE username=? AND agent_id=?").bind(String(b.username), a.id).first();
        if (!row) return json({ error: "پیدا نشد" }, 404);
        const panel = await panelOf(env, a, row, getPanel);
        if (!panel) return json({ error: "پنل در دسترس نیست" }, 500);
        const exists = await bill(env, a, panel, row); // اول مصرف حساب میشه
        let r;
        if (b.action === "delete") {
          r = exists ? await mzReq(panel, "DELETE", userPath(row.username)) : { ok: true };
          if (r.ok) await env.DB.prepare("DELETE FROM agent_users WHERE username=?").bind(row.username).run();
        } else if (b.action === "reset") {
          // مصرف بالا حساب شده؛ بعد از ریست شمارنده از صفر شروع میشه
          r = await mzReq(panel, "POST", `${userPath(row.username)}/reset`);
          if (r.ok) await env.DB.prepare("UPDATE agent_users SET billed=0 WHERE username=?").bind(row.username).run();
        } else if (b.action === "revoke") {
          r = await mzReq(panel, "POST", `${userPath(row.username)}/revoke_sub`);
        } else if (b.action === "note") {
          r = await mzReq(panel, "PUT", userPath(row.username), { note: String(b.note || "").slice(0, 100) });
        } else if (b.action === "toggle") {
          if (row.off && !(a.balance > 0)) return json({ error: "موجودی نداری" }, 402);
          r = await mzReq(panel, "PUT", userPath(row.username), { status: row.off ? "active" : "disabled" });
          if (r.ok) await env.DB.prepare("UPDATE agent_users SET off=? WHERE username=?").bind(row.off ? 0 : 2, row.username).run();
        } else if (b.action === "edit" && gb > 0) {
          r = await mzReq(panel, "PUT", userPath(row.username), { data_limit: Math.round(gb * GB), ...(days > 0 ? { expire: Math.floor(Date.now() / 1000) + days * 86400 } : {}) });
        }
        if (!r?.ok) return json({ error: "پنل قبول نکرد" }, 502);
      }
      await syncAgent(env, a.id, getPanel);
      return json({});
    }
    await syncAgent(env, a.id, getPanel);
    a = await agentById(env, a.id);
    const users = await Promise.all((await usersOf(env, a.id)).map(async (row) => {
      const panel = await panelOf(env, a, row, getPanel);
      const u = (panel && (await mzReq(panel, "GET", userPath(row.username))).json) || {};
      const expire = typeof u.expire === "number" ? u.expire : Date.parse(u.expire || "") / 1000 || 0;
      return { username: row.username, used: (u.used_traffic || 0) / GB, total: (u.data_limit || 0) / GB, status: u.status, expire, link: panel ? linkOf(u, panel) : "", panel: row.cat || panel?.name || "", factor: row.factor || 1, note: String(u.note || "").startsWith("agent:") ? "" : u.note || "" };
    }));
    const panels = [];
    for (const id of allowed(a)) {
      const p = await getPanel(env, id);
      if (p) panels.push({ id, name: p.name });
    }
    const cats = (await categories(env)).filter((c) => allowed(a).includes(c.panel_id)).map((c) => ({ id: c.id, name: c.name, factor: c.factor }));
    return json({ categories: cats, panels, me: { username: a.username, balance: a.balance, price: a.price, spent: a.spent, usedGb: a.used / GB }, users });
  } catch (e) {
    return json({ error: String(e?.message || e).slice(0, 200) }, 502);
  }
}
