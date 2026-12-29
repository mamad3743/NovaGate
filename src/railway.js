// وضعیت حساب Railway: پلن، کردیت مونده و تخمین روز باقی‌مانده
// توکن حساب از داخل ربات ثبت میشه (سیستم ← حساب Railway)
const URL_ = "https://backboard.railway.com/graphql/v2";
const FIELDS = "name plan customer { creditBalance remainingUsageCreditBalance currentUsage isTrialing trialDaysRemaining billingPeriod { start end } }";
const DAY = 86400000;
const usd = (n) => `$${Number(n || 0).toFixed(2)}`;

async function query(token, q, variables) {
  const r = await fetch(URL_, { method: "POST", signal: AbortSignal.timeout(8000), headers: { authorization: `Bearer ${token}`, "content-type": "application/json" }, body: JSON.stringify({ query: q, variables }) });
  const data = await r.json().catch(() => ({}));
  if (!r.ok || data.errors) throw new Error(data.errors?.[0]?.message || `HTTP ${r.status}`);
  return data.data;
}

export function formatWorkspace(w, now = Date.now()) {
  const c = w.customer || {};
  const credit = c.isTrialing ? c.remainingUsageCreditBalance : c.creditBalance;
  const lines = [`☁️ <b>${String(w.name || "Railway").replace(/[<>&]/g, "")}</b>`, `📋 پلن: <b>${w.plan || "-"}</b>${c.isTrialing ? " (آزمایشی)" : ""}`, `💵 کردیت مونده: <b>${usd(credit)}</b>`, `📊 مصرف این دوره: ${usd(c.currentUsage)}`];
  const start = Date.parse(c.billingPeriod?.start), end = Date.parse(c.billingPeriod?.end);
  const daily = start && c.currentUsage > 0 ? c.currentUsage / Math.max(1, (now - start) / DAY) : 0;
  if (daily) lines.push(`🔥 میانگین روزانه: ${usd(daily)}`);
  if (c.isTrialing) lines.push(`⏳ مهلت آزمایشی: <b>${c.trialDaysRemaining}</b> روز`);
  if (daily && credit > 0) lines.push(`🔮 با این مصرف، کردیت حدود <b>${Math.floor(credit / daily)}</b> روز دیگه دووم میاره (تخمین)`);
  if (!c.isTrialing && end) lines.push(`📅 پایان دوره‌ی صورتحساب: ${Math.max(0, Math.ceil((end - now) / DAY))} روز دیگه`);
  return lines.join("\n");
}

// چند روز تا تموم شدن حساب مونده (null = معلوم نیست)
export function daysLeft(w, now = Date.now()) {
  const c = w.customer || {};
  const credit = Number(c.isTrialing ? c.remainingUsageCreditBalance : c.creditBalance);
  const start = Date.parse(c.billingPeriod?.start);
  const daily = start && c.currentUsage > 0 ? c.currentUsage / Math.max(1, (now - start) / DAY) : 0;
  const found = [];
  if (c.isTrialing) {
    found.push(Number(c.trialDaysRemaining));
    if (credit <= 0.3) found.push(0);
  }
  // حساب پولی با کردیت صفر عادیه (آخر ماه فاکتور میشه)؛ فقط کردیتِ موجود رو تخمین بزن
  if (daily && credit > 0) found.push(credit / daily);
  return found.length ? Math.min(...found) : null;
}

// توکنی که توی ربات ثبت شده؛ اگه نبود متغیر محیطی. (توی بکاپ نمیره)
export async function railwayToken(env) {
  const row = env.DB ? await env.DB.prepare("SELECT value FROM settings WHERE key='railway_token'").first() : null;
  return String(row?.value || env.RAILWAY_API_TOKEN || "").trim();
}

async function workspaces(env) {
  const token = await railwayToken(env);
  const id = String(env.RAILWAY_WORKSPACE_ID || "").trim();
  return id
    ? [(await query(token, `query($id: String!) { workspace(workspaceId: $id) { ${FIELDS} } }`, { id })).workspace]
    : (await query(token, `query { me { workspaces { ${FIELDS} } } }`)).me.workspaces;
}

// بکاپ «آخرین فرصت»: دو روز آخر هر ۱۲ ساعت، روز آخر هر ۳ ساعت
export async function lastChanceBackup(env, h, now = Date.now()) {
  if (!(await railwayToken(env))) return false;
  const values = (await workspaces(env)).map((w) => daysLeft(w, now)).filter((v) => v !== null);
  if (!values.length) return false;
  const left = Math.min(...values);
  if (left > 2) return false;
  const gap = (left <= 1 ? 3 : 12) * 3600000;
  if (now - Number((await h.stateGet(env, "last_chance_backup")) || 0) < gap - 60000) return false;
  const r = await h.backup(env);
  if (!r?.ok) return false; // نرفت: ساعت بعد دوباره
  await h.stateSet(env, "last_chance_backup", String(now));
  for (const a of h.admins(env)) await h.send(env, a, `🚨 حساب Railway رو به اتمامه (حدود ${Math.max(0, Math.floor(left))} روز). یک بکاپ کامل فرستادم؛ فایلش رو نگه دار و برای انتقال آماده باش.`);
  return true;
}

export async function railwayStatus(env) {
  if (!(await railwayToken(env))) return "☁️ برای دیدن حساب Railway، دکمه‌ی «ثبت توکن» رو بزن.\nتوکن رو از railway.com/account/tokens بساز.";
  try {
    const list = await workspaces(env);
    if (!list.length) return "هیچ Workspaceای پیدا نشد.";
    return list.map((w) => formatWorkspace(w)).join("\n\n");
  } catch (e) {
    return `⚠️ Railway جواب نداد: ${String(e?.message || e).replace(/[<>&]/g, "").slice(0, 200)}`;
  }
}
