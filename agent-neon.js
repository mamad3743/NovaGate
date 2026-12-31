// پوسته‌ی نئون + امکانات بیشتر پنل نماینده (روی agent-ui.js سوار میشه)
const CSS = String.raw`
html.neon{--a:#7c3aed;--on:#fff;--bg:#07041a;--s:color-mix(in srgb,var(--a) 13%,#0c0822);--s2:color-mix(in srgb,var(--a) 22%,#0e0a26);--l:color-mix(in srgb,var(--a) 45%,transparent)}
.neon body::before{content:"";position:fixed;inset:-30%;z-index:-1;background:radial-gradient(35% 30% at 20% 30%,color-mix(in srgb,var(--a) 55%,transparent),transparent),radial-gradient(30% 35% at 80% 75%,#2563eb55,transparent),radial-gradient(25% 25% at 70% 15%,#d946ef33,transparent);animation:aurora 14s ease-in-out infinite alternate}
.neon body{background:transparent}html.neon{background:#07041a}
@keyframes aurora{to{transform:translate(6%,-5%) rotate(8deg) scale(1.1)}}@keyframes up{from{opacity:0;transform:translateY(14px)}}@keyframes grow{from{width:0}}@keyframes float{50%{transform:translateY(-10px) rotate(4deg)}}@keyframes dash{to{stroke-dashoffset:0}}@keyframes shine{to{background-position:-200% 0}}
.user,.stats .card,.login .card{animation:up .5s both}.user:nth-child(2){animation-delay:.07s}.user:nth-child(3){animation-delay:.14s}.user:nth-child(n+4){animation-delay:.2s}.bar i{animation:grow 1s ease}
.neon .card:not(.head){border:1px solid var(--l);backdrop-filter:blur(14px)}.neon .user:hover{box-shadow:0 0 28px var(--l);transform:translateY(-2px);transition:.2s}
.neon .stats{background:none;gap:10px}.neon .stats .card{background:var(--s);border-radius:18px;position:relative;overflow:hidden;padding-bottom:34px}.neon .stats .money{background:#06221c;border-color:#10b98166}
.neon .main{background:linear-gradient(100deg,var(--a) 40%,#a78bfa 50%,var(--a) 60%);background-size:200% 100%;animation:shine 3.5s linear infinite;box-shadow:0 0 24px var(--l);color:#fff}
.neon .logo,.neon .av{box-shadow:0 0 18px var(--a)}.neon .login .logo{animation:float 4s ease-in-out infinite;width:auto;height:auto;background:none;box-shadow:none;filter:drop-shadow(0 0 22px var(--a))}
.wave{position:absolute;bottom:0;left:0;width:100%;height:30px;fill:none;stroke:var(--a);stroke-width:2;stroke-dasharray:500;stroke-dashoffset:500;animation:dash 2s ease forwards}.money .wave{stroke:#10b981}
.tools{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0}select{font:inherit;color:inherit;background:var(--s2);border:0;border-radius:10px;padding:8px}
.nav{display:none;position:fixed;bottom:0;left:0;right:0;background:var(--s);border-top:1px solid var(--l);padding:8px;justify-content:space-around;backdrop-filter:blur(14px)}
@media(max-width:700px){.nav{display:flex}main{padding-bottom:90px}#toast{bottom:74px}}
.neon .stats .money b,.neon .dot.active{color:#34d399}.neon .bar i.ok{background:linear-gradient(90deg,#10b981,#5eead4)}
@media(prefers-reduced-motion:reduce){*,*::before{animation:none!important}.wave{stroke-dashoffset:0}}`;

const JS = String.raw`
let sort="new",picked=null;
const svg=(markup)=>{const d=document.createElement("div");d.innerHTML=markup;return d.firstChild};
const theme=()=>{let t;try{t=localStorage.theme}catch{}return t||brand.theme||"neon"};
const paint=()=>document.documentElement.classList.toggle("neon",theme()==="neon");
const toggleTheme=()=>{const t=theme()==="neon"?"minimal":"neon";try{localStorage.theme=t}catch{}brand.theme=t;paint();$("dlg").close()};
const SHIELD='<svg class="logo" width="150" height="170" viewBox="0 0 100 115"><path d="M50 4 94 20v36c0 28-20 46-44 55C26 102 6 84 6 56V20Z" fill="#1b0f45" stroke="#a78bfa" stroke-width="4"/><path d="M50 24c14 10 17 28 9 44H41c-8-16-5-34 9-44Z" fill="#c4b5fd"/><circle cx="50" cy="46" r="7" fill="#4c1d95"/><path d="M41 58 30 76l13-6M59 58l11 18-13-6M45 74l5 18 5-18Z" fill="#8b5cf6"/></svg>';
function exportCsv(){const rows=[["user","used_gb","total_gb","status","days_left","link"],...data.users.map(u=>[u.username,u.used.toFixed(2),u.total.toFixed(2),u.status,daysLeft(u)??"",u.link||""])];
const url=URL.createObjectURL(new Blob(["\ufeff"+rows.map(r=>r.map(c=>'"'+String(c).replace(/"/g,'""')+'"').join(",")).join("\n")],{type:"text/csv"}));el("a",{href:url,download:"users.csv"}).click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
async function bulk(action){const names=[...picked];if(!names.length)return toast("اول کاربر انتخاب کن");if(!confirm(names.length+" کاربر؛ مطمئنی؟"))return;let bad=0;for(const username of names){toast("در حال انجام… "+username);try{await api("do",{action,username})}catch{bad++}}picked=null;await load();toast(bad?bad+" مورد انجام نشد":"انجام شد ✅")}
function statsDialog(){const top=[...data.users].sort((a,b)=>b.used-a.used).slice(0,10),max=Math.max(.01,...top.map(u=>u.used));
modal("📊 پرمصرف‌ترین کاربرها",...top.map(u=>el("div",{},el("small",{textContent:u.username+" — "+gig(u.used)+" گیگ"}),el("div",{className:"bar"},el("i",{className:"ok",style:"width:"+u.used/max*100+"%"})))),el("p",{textContent:"رو به اتمام: "+fa(data.users.filter(u=>u.total&&u.used/u.total>=.8||daysLeft(u)!==null&&daysLeft(u)<=3).length)+" کاربر"}))}
function settingsDialog(){modal("⚙️ تنظیمات",button("🎨 تغییر پوسته (نئون / مینیمال)",toggleTheme),button("🔑 تغییر رمز",passDialog),button("⬇️ خروجی اکسل (CSV)",exportCsv),button("خروج",()=>api("logout",{}).then(()=>{$("dlg").close();login()}),"red"))}
const baseMenu=menuDialog;
menuDialog=(u)=>{baseMenu(u);const note=field("یادداشت برای این کاربر","text",u.note||""),close=$("dlg").lastChild;
close.before(button("📋 کپی لینک",()=>copy(u.link)),note,button("📝 ذخیره‌ی یادداشت",()=>act({action:"note",username:u.username,note:note.value})))};
const baseCard=userCard;
userCard=(u)=>{const c=baseCard(u);if(u.note)c.children[0].append(el("small",{textContent:"📝 "+u.note}));
if(picked){const box=el("input",{type:"checkbox",checked:picked.has(u.username),style:"width:22px;height:22px",onchange:()=>box.checked?picked.add(u.username):picked.delete(u.username)});c.children[0].prepend(box)}return c};
const baseDraw=draw;
draw=()=>{const key={used:u=>-u.used,expire:u=>daysLeft(u)??1e9,name:u=>u.username}[sort];if(key)data.users.sort((a,b)=>key(a)>key(b)?1:-1);paint();baseDraw();
document.querySelectorAll(".stats .card").forEach((c,i)=>c.append(svg('<svg class="wave" viewBox="0 0 200 30" preserveAspectRatio="none"><path d="M0 24C30 24 40 '+(6+i*3)+' 70 14S120 30 150 16s40 2 50-6"/></svg>')));
const sel=el("select",{onchange:(e)=>{sort=e.target.value;load()}},...[["new","ترتیب: پیش‌فرض"],["used","بیشترین مصرف"],["expire","نزدیک‌ترین انقضا"],["name","اسم"]].map(([value,textContent])=>el("option",{value,textContent})));sel.value=sort;
const tools=el("div",{className:"tools"},sel,button(picked?"لغو انتخاب":"☑️ انتخاب گروهی",()=>{picked=picked?null:new Set();draw()}),...(picked?[button("همه",()=>{data.users.forEach(u=>picked.add(u.username));drawList()}),button("⏯ خاموش/روشن",()=>bulk("toggle")),button("♻️ ریست",()=>bulk("reset")),button("🗑 حذف",()=>bulk("delete"),"red")]:[button("📊 آمار",statsDialog),button("⚙️",settingsDialog)]));
$("users").before(tools);
$("app").append(el("nav",{className:"nav"},button("🏠 خانه",()=>scrollTo({top:0,behavior:"smooth"})),button("📊 آمار",statsDialog),button("⚙️ تنظیمات",settingsDialog)))};
const baseLogin=login;
login=()=>{paint();baseLogin();if(theme()==="neon"&&!brand.logo){const old=document.querySelector(".login .logo");old.replaceWith(svg(SHIELD))}};
setInterval(()=>{if(data&&!picked&&!$("dlg").open&&!document.hidden&&document.activeElement.tagName!=="INPUT"&&document.querySelector(".stats"))load()},60000);
`;

// قبل از اجرای اولیه‌ی صفحه تزریق میشه
export const withExtras = (page) => page.replace("</style>", () => CSS + "</style>").replace("\n(async()=>{", () => JS + "\n(async()=>{");
