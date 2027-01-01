// چیدمان داشبوردی پنل نماینده (پوسته‌ی نئون): منوی کناری، نمودار مصرف، تراکنش‌ها، سرورها
const CSS = String.raw`
.neon main{max-width:1250px}.shell{display:grid;grid-template-columns:210px minmax(0,1fr);gap:18px;align-items:start}
.side{position:sticky;top:12px;display:flex;flex-direction:column;gap:6px;background:var(--s);border:1px solid var(--l);border-radius:24px;padding:16px}
.side .logo{margin:0 auto 4px;width:72px;height:72px;font-size:34px;border-radius:24px}.side b{text-align:center;margin-bottom:10px}
.side button{background:none;text-align:right}.side button.on{background:linear-gradient(90deg,var(--a),#4c1d95);box-shadow:0 0 18px var(--l)}
.two{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:12px}.line{display:flex;justify-content:space-between;gap:8px;padding:10px 0;border-bottom:1px solid var(--l)}
.badge{background:#e11d48;color:#fff;border-radius:20px;padding:0 6px;font-size:11px;margin-inline-start:4px}
@media(max-width:860px){.shell{display:block}.side{display:none}.two{grid-template-columns:1fr}.neon .nav{display:flex}.neon main{padding-bottom:90px}}
/* بازطراحی بصری داشبورد نمایندگی */
.neon main{max-width:1560px;padding:22px 24px 90px}
.neon .shell{grid-template-columns:252px minmax(0,1fr);gap:20px}
.neon .side{top:16px;min-height:calc(100vh - 32px);padding:20px 14px;background:linear-gradient(160deg,#10092aee,#080719f2 72%);border:1px solid #7136d866;border-radius:24px;box-shadow:0 18px 55px #0008,inset 0 1px #ffffff12}
.neon .side .logo{width:78px;height:78px;border-radius:23px;margin:4px auto 8px;font-size:35px;background:linear-gradient(145deg,#8b5cf6,#4c1d95);box-shadow:0 0 32px #8b5cf677}
.neon .side>b{font-size:17px;margin:0 0 22px;color:#f5edff}
.neon .side button{width:100%;min-height:45px;padding:10px 13px;border:1px solid transparent;border-radius:13px;color:#c9b9e8;text-align:right;display:flex;align-items:center;gap:10px;background:transparent}
.neon .side button:hover{background:#8b5cf61c;border-color:#8b5cf633;color:white}
.neon .side button.on{background:linear-gradient(105deg,#7c3aed,#4c1d95);border-color:#b78aff;box-shadow:0 5px 24px #7c3aed55;color:white}
.neon .head{min-height:70px;padding:10px 18px;margin:0 0 20px;border:1px solid #7136d855;border-radius:18px;background:linear-gradient(100deg,#0c0920ed,#171039e8);box-shadow:0 10px 30px #0004}
.neon .head .brand{font-size:18px;color:#fff}
.neon .head button{border:1px solid #8b5cf633;border-radius:11px;padding:9px 13px;color:#ddd0ff;background:#ffffff08}
.neon .head button:hover{background:#7c3aed33}
.neon .stats{grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;background:none;margin:0 0 18px}
.neon .stats .card{min-height:132px;border:1px solid #7136d866;border-radius:18px!important;padding:20px 18px 32px;background:linear-gradient(145deg,#171039ee,#0b0820f2);box-shadow:0 10px 28px #0004;overflow:hidden}
.neon .stats .card:first-child{border:1px solid #7136d866}
.neon .stats .card small{font-size:12px;color:#b9a9d7}
.neon .stats .card b{font-size:clamp(19px,2vw,27px);color:#f7f1ff;margin-top:9px}
.neon .stats .money{background:linear-gradient(145deg,#102b2c,#0b1722)!important;border-color:#14b8a666!important}
.neon .stats .money b{color:#5eead4}
.neon .card{background:linear-gradient(145deg,#130d30ed,#0b0820f5);border:1px solid #7136d866;border-radius:18px;box-shadow:0 12px 30px #0004}
.neon .two{grid-template-columns:1.1fr .9fr;gap:16px;margin-top:16px}
.neon .two>.card{min-height:245px;padding:19px}
.neon .two>.card>b{display:block;font-size:16px;color:#f3eaff;padding-bottom:14px;border-bottom:1px solid #ffffff12}
.neon .line{align-items:center;padding:12px 2px;border-bottom:1px solid #ffffff10;color:#e8ddfb}
.neon .line:last-child{border-bottom:0}
.neon .line small{color:#a99ac8}
.neon .shell>div{min-width:0}
.neon .shell>div>.card{padding:20px;border-radius:20px}
.neon .shell svg{max-width:100%;height:auto}
.neon .pill{border:1px solid #7543b955;background:#ffffff06;color:#cdbde8}
.neon .pill.on{background:linear-gradient(120deg,#7c3aed,#581c87);border-color:#b78aff;color:white;box-shadow:0 0 16px #7c3aed55}
.neon .tools{padding:12px 14px;margin:14px 0;background:#110b2a;border:1px solid #7136d844;border-radius:16px}
.neon .tools select{background:#1c123b;border:1px solid #7543b955;color:#eee}
.neon .user{background:linear-gradient(120deg,#151034,#0c0920);border:1px solid #7136d855;border-radius:16px;padding:16px 18px}
.neon .user:hover{border-color:#a855f7;box-shadow:0 8px 26px #7c3aed33}
.neon .av{background:linear-gradient(145deg,#6d28d9,#31205d);color:#fff}
.neon .bar{height:7px;background:#ffffff14;border-radius:20px}
.neon .bar i{background:linear-gradient(90deg,#7c3aed,#c084fc);border-radius:20px}
.neon .bar i.ok{background:linear-gradient(90deg,#059669,#5eead4)}
.neon .main,.neon .main:hover{background:linear-gradient(110deg,#7c3aed,#a855f7 55%,#6d28d9);background-size:100% 100%;color:#fff;border:1px solid #c084fc;box-shadow:0 6px 22px #7c3aed55}
.neon .red{color:#fda4af}
.neon .nav{background:#0d0824ed;border-top:1px solid #7136d8;box-shadow:0 -8px 28px #0008}
.neon .nav button{background:transparent;color:#d8c7ff}
.neon .nav button:hover{color:#fff;background:#7c3aed44}
.neon dialog{background:linear-gradient(145deg,#1a1040,#0b0820);border:1px solid #8b5cf6;color:#f6efff;box-shadow:0 20px 70px #000b}
.neon dialog input,.neon dialog select{background:#100b27;border:1px solid #7543b966;color:#fff}
@media(max-width:1050px){.neon .shell{grid-template-columns:210px minmax(0,1fr)}.neon .stats{grid-template-columns:repeat(2,minmax(0,1fr))}.neon .two{grid-template-columns:1fr}}
@media(max-width:700px){.neon main{padding:12px 12px 86px}.neon .shell{display:block}.neon .side{display:none}.neon .head{padding:9px 11px;gap:6px;flex-wrap:wrap}.neon .stats{grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}.neon .stats .card{min-height:112px;padding:14px 12px 28px}.neon .stats .card b{font-size:19px}.neon .two{grid-template-columns:1fr}.neon .shell>div>.card{padding:14px}.neon .nav{display:flex}.neon .user{grid-template-columns:1fr auto;gap:9px}.neon .user>:nth-child(2){grid-column:1/-1;order:3}}

`;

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
