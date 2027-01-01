// چیدمان داشبوردی پنل نماینده (پوسته‌ی نئون): منوی کناری، نمودار مصرف، تراکنش‌ها، سرورها
const CSS = String.raw`
.neon main{max-width:1250px}.shell{display:grid;grid-template-columns:210px minmax(0,1fr);gap:18px;align-items:start}
.side{position:sticky;top:12px;display:flex;flex-direction:column;gap:6px;background:var(--s);border:1px solid var(--l);border-radius:24px;padding:16px}
.side .logo{margin:0 auto 4px;width:72px;height:72px;font-size:34px;border-radius:24px}.side b{text-align:center;margin-bottom:10px}
.side button{background:none;text-align:right}.side button.on{background:linear-gradient(90deg,var(--a),#4c1d95);box-shadow:0 0 18px var(--l)}
.two{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:12px}.line{display:flex;justify-content:space-between;gap:8px;padding:10px 0;border-bottom:1px solid var(--l)}
.badge{background:#e11d48;color:#fff;border-radius:20px;padding:0 6px;font-size:11px;margin-inline-start:4px}
@media(max-width:860px){.shell{display:block}.side{display:none}.two{grid-template-columns:1fr}.neon .nav{display:flex}.neon main{padding-bottom:90px}}`;

const JS = String.raw`
let view="home",range="day",dash=null;
const chart=(pts)=>{const max=Math.max(.001,...pts.map(p=>p.v)),x=i=>20+i*760/Math.max(1,pts.length-1),y=v=>180-v/max*150;
const line=pts.map((p,i)=>i?"C"+(x(i-1)+x(i))/2+" "+y(pts[i-1].v)+" "+(x(i-1)+x(i))/2+" "+y(p.v)+" "+x(i)+" "+y(p.v):"M"+x(0)+" "+y(p.v)).join(""),step=Math.ceil(pts.length/7);
return svg('<svg viewBox="0 0 800 205" style="width:100%;direction:ltr">'+[30,80,130,180].map(g=>'<line x1="20" x2="780" y1="'+g+'" y2="'+g+'" stroke="#ffffff14"/>').join("")+'<path d="'+line+'L780 180L20 180Z" fill="#7c3aed44"/><path d="'+line+'" fill="none" stroke="#a78bfa" stroke-width="3"/>'+pts.map((p,i)=>'<circle cx="'+x(i)+'" cy="'+y(p.v)+'" r="4" fill="#c4b5fd"><title>'+p.l+" — "+p.v.toFixed(2)+' GB</title></circle>'+(i%step?"":'<text x="'+x(i)+'" y="201" font-size="11" fill="#a9a1c9" text-anchor="middle">'+p.l+"</text>")).join("")+"</svg>")};
const go=(v)=>{view=v;draw();scrollTo(0,0)};
const chargeInfo=()=>modal("🛒 خرید ترافیک",el("p",{textContent:"موجودی پنل رو از ربات، بخش «🗂 پنل من» و از کیف پولت شارژ کن. هر گیگ مصرف "+fa(data.me.price)+" تومان کم میشه."}));
const supportInfo=()=>modal("🎧 پشتیبانی",el("p",{textContent:brand.support||"از ربات، بخش پشتیبانی پیام بده.",style:"white-space:pre-wrap"}));
const txName={use:"مصرف ترافیک",charge:"افزایش موجودی",renew:"تمدید پنل"};
const panelBox=(title,...kids)=>el("div",{className:"card"},el("b",{textContent:title}),...kids);
function homeBlocks(){
const ranges=el("div",{className:"row"},...[["day","امروز"],["week","هفتگی"],["month","ماهانه"],["quarter","سه ماهه"]].map(([k,t])=>button(t,()=>{range=k;loadDash()},"pill"+(range===k?" on":""))));
if(!dash)return [el("div",{className:"card",textContent:"در حال بارگذاری…"})];
return [el("div",{className:"card"},el("div",{className:"row sp"},el("b",{textContent:"📊 نمودار مصرف ترافیک (گیگ)"}),ranges),chart(dash.series)),
el("div",{className:"two"},panelBox("🕘 آخرین تراکنش‌ها",...(dash.recent.length?dash.recent.map(t=>el("div",{className:"line"},el("span",{textContent:(t.kind==="use"?"📉 ":"✅ ")+txName[t.kind]}),el("span",{textContent:fa(Math.abs(t.amount))+" تومان"}),el("small",{textContent:new Date(t.at).toLocaleString("fa-IR",{month:"numeric",day:"numeric",hour:"2-digit"})}))):[el("p",{textContent:"هنوز تراکنشی نیست."})])),
panelBox("🖥 وضعیت سرورها",...dash.servers.map(s=>el("div",{className:"line"},el("span",{textContent:(s.ok?"🟢 ":"🔴 ")+s.name}),el("span",{dir:"ltr",textContent:s.ok?s.ms+" ms":"قطع"})))))]}
async function loadDash(){try{dash=await api("dash?range="+range);if(view==="home"&&theme()==="neon"&&!$("dlg").open)draw()}catch(e){toast("⚠️ "+e.message)}}
const plainDraw=draw;
draw=()=>{plainDraw();if(theme()!=="neon")return;
const app=$("app"),kids=[...app.children].filter(c=>!c.classList.contains("nav")),stats=app.querySelector(".stats"),head=kids[0];
const low=data.users.filter(u=>u.total&&u.used/u.total>=.8||daysLeft(u)!==null&&daysLeft(u)<=3).length;
const bell=button("🔔",()=>{filter="low";go("users")});if(low)bell.append(el("span",{className:"badge",textContent:fa(low)}));
head.lastChild.prepend(bell,button("🌙",toggleTheme));
const at=kids.indexOf(stats);
if(view==="home")kids.slice(at+1).forEach(c=>{if(!c.classList.contains("red"))c.style.display="none"});else stats.style.display="none";
const item=(t,f,on)=>button(t,f,on?"on":"");
const side=el("aside",{className:"side"},logo(),el("b",{textContent:brand.name}),item("🏠 داشبورد",()=>go("home"),view==="home"),item("👥 مدیریت کاربران",()=>go("users"),view==="users"),item("➕ افزودن کاربر",createDialog),item("🛒 خرید ترافیک",chargeInfo),item("📊 آمار کاربرها",statsDialog),item("🎧 پشتیبانی",supportInfo),item("⚙️ تنظیمات",settingsDialog));
const content=el("div",{},...kids,...(view==="home"?homeBlocks():[]));
const nav=el("nav",{className:"nav"},button("🏠",()=>go("home")),button("👥",()=>go("users")),button("➕",createDialog),button("🛒",chargeInfo),button("⚙️",settingsDialog));
app.replaceChildren(el("div",{className:"shell"},side,content),nav);
if(!dash)loadDash()};
setInterval(()=>{if(dash&&view==="home"&&!document.hidden&&!$("dlg").open&&document.querySelector(".shell"))loadDash()},60000);
`;

export const withDash = (page) => page.replace("</style>", () => CSS + "</style>").replace("\n(async()=>{", () => JS + "\n(async()=>{");
