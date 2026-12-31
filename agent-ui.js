// ظاهر پنل نماینده
export const AGENT_PAGE = `<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>پنل نماینده</title>
<style>
@font-face{font-family:V;src:url(/agent/font/regular)}@font-face{font-family:V;font-weight:600 900;src:url(/agent/font/bold)}
:root{--a:#5eead4;--bg:#0d1015;--s:#151920;--s2:#1c212a;--l:#ffffff12;--m:#8b93a5;--on:#06231e}*{box-sizing:border-box}
body{margin:0;font-family:V,system-ui,sans-serif;font-size:14px;color:#eef1f6;background:var(--bg);min-height:100vh;-webkit-font-smoothing:antialiased}
main{max-width:1080px;margin:auto;padding:30px 18px}small{color:var(--m)}h1,h3{margin:8px 0}
.card{background:linear-gradient(145deg,var(--s),color-mix(in srgb,var(--s2) 45%,var(--s)));border:1px solid var(--l);border-radius:20px;padding:20px;box-shadow:0 12px 36px #0003}
.row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.sp{justify-content:space-between}
input,button{font:inherit;color:inherit;border:1px solid transparent;border-radius:10px;background:var(--s2);padding:9px 14px}
input{width:100%;margin:5px 0;padding:13px 15px;background:var(--s2);border:1px solid var(--l)}input:focus{outline:0;border-color:var(--a)}button{cursor:pointer;transition:.18s;border:1px solid var(--l)}button:active{transform:scale(.97)}button:hover{border-color:var(--l);background:#252b36}
.main,.main:hover{background:var(--a);color:var(--on);font-weight:700}.red{color:#fb7185}
.head{padding:0;background:none;margin-bottom:22px}.head button{background:none;color:var(--m)}
.av{width:38px;height:38px;border-radius:12px;background:color-mix(in srgb,var(--a) 14%,transparent);color:var(--a);display:grid;place-items:center;font-weight:700;text-transform:uppercase;flex:none}
.logo{width:36px;height:36px;object-fit:contain;border-radius:11px;display:grid;place-items:center;font-weight:800;font-size:18px;background:var(--a);color:var(--on)}
.brand{font-size:18px;font-weight:700}
.stats{display:grid;grid-template-columns:1.5fr 1fr 1fr 1fr;background:var(--s);border-radius:18px;margin-bottom:22px}
.stats .card{background:none;border-inline-start:1px solid var(--l);border-radius:0}.stats .card:first-child{border:0}.stats b{display:block;font-size:22px;margin-top:4px}.stats .money b{color:var(--a)}
.pill{background:none;color:var(--m);border-radius:30px;padding:6px 14px}.pill.on{background:var(--s2);color:#fff}
.bar{height:4px;background:var(--l);border-radius:4px;overflow:hidden;margin:6px 0}.bar i{display:block;height:100%;background:var(--m)}.bar i.ok{background:var(--a)}
.user{display:grid;grid-template-columns:190px 1fr auto;gap:22px;align-items:center;margin:10px 0;padding:18px 20px;transition:.2s}.user:hover{transform:translateY(-2px);border-color:var(--a)}
.dot{font-size:12px;color:var(--m)}.dot.active{color:var(--a)}
.sw{width:44px;height:26px;border-radius:30px;padding:3px;display:flex;direction:ltr}.sw::after{content:"";width:18px;height:18px;border-radius:50%;background:var(--m)}.sw.on,.sw.on:hover{background:var(--a);justify-content:flex-end}.sw.on::after{background:var(--on)}
dialog{border:1px solid var(--l);border-radius:20px;background:var(--s);color:inherit;width:min(420px,94vw);padding:22px}dialog::backdrop{background:#000a;backdrop-filter:blur(4px)}dialog>button{margin-top:8px;width:100%}
.chips button{flex:1}
#toast{position:fixed;bottom:16px;right:16px;left:16px;margin:auto;width:fit-content;background:#eef1f6;color:#0d1015;border-radius:12px;padding:10px 16px}#toast:empty{display:none}
dialog img{display:block;margin:10px auto;width:240px;border-radius:14px;background:#fff}
.login{max-width:360px;margin:12vh auto}.login>.card:first-child{background:none;text-align:center}.login .logo{width:64px;height:64px;font-size:30px;border-radius:20px;margin:0 auto 10px}
@media(max-width:700px){.stats{grid-template-columns:1fr 1fr}.stats .card{border:0}.stats b{font-size:19px}.user{grid-template-columns:1fr auto;gap:8px}.user>:nth-child(2){grid-column:1/-1;order:3}.wide{display:none!important}.who{display:none}}
</style></head><body><main id="app"></main><dialog id="dlg"></dialog><div id="toast"></div>
<script>
const $=(i)=>document.getElementById(i);
const el=(tag,props,...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids.filter(Boolean));return e};
const fa=(v)=>Math.round(v||0).toLocaleString("fa-IR");
const gig=(v)=>v.toLocaleString("fa-IR",{maximumFractionDigits:2});
const toast=(t)=>{$("toast").textContent=t;clearTimeout(toast.t);toast.t=setTimeout(()=>$("toast").textContent="",4000)};
const api=async(u,body)=>{const r=await fetch("/agent/api/"+u,body?{method:"POST",headers:{"x-panel":"1","content-type":"application/json"},body:JSON.stringify(body)}:{});const j=await r.json();if(!r.ok||j.error){const e=new Error(j.error||"خطا");e.status=r.status;throw e}return j};
let data,query="",filter="all";
const act=async(body,msg)=>{try{toast("در حال انجام…");await api("do",body);$("dlg").close();await load();toast(msg||"انجام شد ✅")}catch(e){toast("⚠️ "+e.message)}};
const button=(text,fn,cls)=>el("button",{textContent:text,onclick:fn,className:cls||""});
const field=(ph,type,value)=>el("input",{placeholder:ph,type:type||"text",value:value??""});
const modal=(title,...kids)=>{const d=$("dlg");d.replaceChildren(el("h3",{textContent:title}),...kids,button("بستن",()=>d.close()));d.showModal()};
const daysLeft=(u)=>u.expire?Math.ceil((u.expire*1000-Date.now())/864e5):null;
const copy=(t)=>navigator.clipboard.writeText(t).then(()=>toast("کپی شد"),()=>toast("کپی نشد"));

function randomName(){const a=["nova","shadow","pixel","rapid","silent","orbit","cloud","viper","neon","frost","storm","ghost","alpha","cyber","delta","echo"];const b=["fox","wolf","hawk","byte","wave","star","link","core","zone","dash","moon","flux","ray","net","pro"];return a[Math.floor(Math.random()*a.length)]+b[Math.floor(Math.random()*b.length)]+Math.floor(10+Math.random()*90)}
function createDialog(){const n=field("اسم کاربر (انگلیسی ۳ تا ۱۶)"),g=field("حجم (GB)","number"),d=field("مدت (روز) — خالی = نامحدود","number");
const random=button("🎲 ساخت اسم رندوم",()=>{n.value=randomName();n.focus()});
const preset=el("div",{className:"row chips"},...[10,30,50,100].map(v=>button(v+" GB",()=>{g.value=v;d.value=30})));
modal("کاربر جدید",n,el("div",{className:"row"},random),preset,g,d,button("ساخت",()=>act({action:"create",name:n.value,gb:g.value,days:d.value}),"main"))}
function editDialog(u){const g=field("حجم کل (GB)","number",+u.total.toFixed(2)),d=field("تمدید: چند روز از امروز (خالی = بدون تغییر)","number");
modal(""+u.username,g,el("div",{className:"row"},...[5,10,20].map(v=>button("+"+v+" GB",()=>g.value=+(+g.value+v).toFixed(2)))),d,button("ذخیره",()=>act({action:"edit",username:u.username,gb:g.value,days:d.value}),"main"))}
function linkDialog(u){modal(""+u.username,el("img",{src:"/agent/api/qr?u="+encodeURIComponent(u.username),alt:"QR"}),el("input",{value:u.link,readOnly:true,dir:"ltr"}),button("کپی لینک",()=>copy(u.link),"main"))}
function passDialog(){const o=field("رمز فعلی","password"),n=field("رمز جدید (حداقل ۸)","password");modal("🔑 تغییر رمز",o,n,button("ذخیره",async()=>{try{await api("do",{action:"password",old:o.value,pass:n.value});$("dlg").close();load()}catch(e){toast("⚠️ "+e.message)}},"main"))}
const confirmDialog=(text,body)=>modal(text,el("p",{textContent:"مطمئنی؟"}),button("بله، انجام بده",()=>act(body),"main"));

let brand={name:"پنل نمایندگی",tagline:"",logo:""};
const logo=()=>brand.logo?el("img",{src:brand.logo,className:"logo",alt:""}):el("div",{className:"logo",textContent:[...brand.name][0]||""});
const STATUS={active:"فعال",disabled:"غیرفعال",limited:"حجم تموم",expired:"منقضی",on_hold:"در انتظار"};
function menuDialog(u){const d=(t,f,c)=>button(t,()=>{$("dlg").close();f()},c);
modal(u.username,d("لینک و QR",()=>linkDialog(u)),d("ویرایش",()=>editDialog(u)),d("خاموش / روشن",()=>act({action:"toggle",username:u.username})),d("لینک جدید",()=>confirmDialog("لینک قبلی از کار میفته",{action:"revoke",username:u.username})),d("ریست مصرف",()=>confirmDialog("ریست مصرف "+u.username,{action:"reset",username:u.username})),d("حذف کاربر",()=>confirmDialog("حذف "+u.username,{action:"delete",username:u.username}),"red"))}
function userCard(u){const left=daysLeft(u),pct=u.total?Math.min(100,u.used/u.total*100):0;
const wide=(t,f,c)=>button(t,f,"wide "+(c||""));
return el("div",{className:"card user"},
el("div",{className:"row"},el("div",{className:"av",textContent:u.username.split("_").pop().slice(0,1)}),el("div",{},el("b",{textContent:u.username,dir:"ltr"}),el("div",{className:"dot "+u.status,textContent:"● "+(STATUS[u.status]||"—")}))),
el("div",{},el("b",{textContent:gig(u.used)+" از "+gig(u.total)+" گیگ"}),el("div",{className:"bar"},el("i",{className:u.status==="active"?"ok":"",style:"width:"+pct+"%"})),el("small",{textContent:""+(left===null?"بدون انقضا":left>0?fa(left)+" روز باقی‌مانده":"تموم شده")})),
el("div",{className:"row"},wide("لینک و QR",()=>linkDialog(u)),wide("ویرایش",()=>editDialog(u)),el("button",{className:"wide sw"+(u.status==="active"?" on":""),title:"خاموش / روشن",onclick:()=>act({action:"toggle",username:u.username})}),wide("ریست",()=>confirmDialog("ریست مصرف "+u.username,{action:"reset",username:u.username})),wide("حذف",()=>confirmDialog("حذف "+u.username,{action:"delete",username:u.username}),"red"),button("⋮",()=>menuDialog(u))))}
function drawList(){const list=data.users.filter(u=>u.username.toLowerCase().includes(query.toLowerCase())&&(filter==="all"||(filter==="on"?u.status==="active":filter==="off"?u.status!=="active":daysLeft(u)!==null&&daysLeft(u)<=3||u.total&&u.used/u.total>=.8)));
$("users").replaceChildren(...(list.length?list.map(userCard):[el("div",{className:"card",textContent:"کاربری نیست."})]))}
function draw(){const m=data.me,us=data.users;
const stat=(icon,t,v,c)=>el("div",{className:"card "+(c||"")},el("small",{textContent:t}),el("b",{textContent:v}));
const search=field("جستجو نام کاربر...","search",query);search.oninput=()=>{query=search.value;drawList()};search.style.maxWidth="320px";
const pills=[["all","همه"],["on","فعال"],["off","غیرفعال"],["low","رو به اتمام"]].map(([v,t])=>button(t,()=>{filter=v;draw()},"pill"+(filter===v?" on":"")));
$("app").replaceChildren(
el("div",{className:"head row sp"},el("div",{className:"row"},logo(),el("span",{className:"brand",textContent:brand.name})),el("div",{className:"row"},el("small",{className:"who",textContent:m.username}),button("بروزرسانی",()=>load().then(()=>toast("به‌روز شد"))),button("تغییر رمز",passDialog),button("خروج",()=>api("logout",{}).then(login),"red"))),
el("div",{className:"stats"},stat("👛","موجودی",fa(m.balance)+" تومان","money"),stat("⚡","گیگ قابل مصرف",fa(Math.max(0,m.balance)/m.price)+" GB"),stat("👥","کاربر فعال از کل",fa(us.filter(u=>u.status==="active").length)+" / "+fa(us.length)),stat("🗄","مصرف کل",gig(m.usedGb||0)+" GB")),
m.balance<=0?el("div",{className:"card red",textContent:"موجودی تموم شده و سرویس‌ها خاموش‌اند. برای شارژ به مدیر پیام بده."}):"",
el("div",{className:"row sp"},el("div",{className:"row"},...pills),search,button("+ کاربر جدید",createDialog,"main")),el("div",{id:"users"}));drawList()}
function login(){const u=field("نام کاربری"),p=field("رمز عبور","password");const go=async()=>{try{await api("login",{username:u.value,pass:p.value});await load()}catch(e){toast("⚠️ "+e.message)}};p.onkeydown=(e)=>{if(e.key==="Enter")go()};
const b=button("ورود",go,"main");b.style.width="100%";
$("app").replaceChildren(el("div",{className:"login"},el("div",{className:"card"},logo(),el("h1",{textContent:brand.name}),el("small",{textContent:brand.tagline})),el("div",{className:"card"},el("h3",{textContent:"ورود به پنل نمایندگی"}),u,p,b)))}
async function load(){try{data=await api("me");draw()}catch(e){if(e.status===401)return login();toast("⚠️ "+e.message)}}
(async()=>{try{brand=await api("brand")}catch{}document.title=brand.name;if(brand.color){const st=document.documentElement.style,[r,g,b]=[1,3,5].map(i=>parseInt(brand.color.slice(i,i+2),16));st.setProperty("--a",brand.color);st.setProperty("--on",r*.3+g*.6+b*.1>140?"#06231e":"#fff")}await load()})();
</script></body></html>`;
