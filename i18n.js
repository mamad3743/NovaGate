// زبان کاربر: عبارت‌های اصلی ربات (منو و پیام‌های پرتکرار). بقیه‌ی متن‌ها فارسی می‌مونن.
export const LANGS = { fa: "🇮🇷 فارسی", en: "🇬🇧 English", ar: "🇸🇦 العربية", tr: "🇹🇷 Türkçe", ru: "🇷🇺 Русский", zh: "🇨🇳 中文", es: "🇪🇸 Español", de: "🇩🇪 Deutsch", fr: "🇫🇷 Français" };
const ORDER = ["en", "ar", "tr", "ru", "zh", "es", "de", "fr"];
// [فارسی, en, ar, tr, ru, zh, es, de, fr]
const T = [
  ["🛍 خرید اشتراک", "🛍 Buy plan", "🛍 شراء اشتراك", "🛍 Paket al", "🛍 Купить", "🛍 购买套餐", "🛍 Comprar plan", "🛍 Abo kaufen", "🛍 Acheter"],
  ["♻️ تمدید سرویس", "♻️ Renew", "♻️ تجديد الخدمة", "♻️ Yenile", "♻️ Продлить", "♻️ 续费", "♻️ Renovar", "♻️ Verlängern", "♻️ Renouveler"],
  ["🔑 تست رایگان", "🔑 Free trial", "🔑 تجربة مجانية", "🔑 Ücretsiz deneme", "🔑 Пробный период", "🔑 免费试用", "🔑 Prueba gratis", "🔑 Gratis testen", "🔑 Essai gratuit"],
  ["🎰 گردونه شانس", "🎰 Lucky wheel", "🎰 عجلة الحظ", "🎰 Şans çarkı", "🎰 Колесо удачи", "🎰 幸运转盘", "🎰 Ruleta", "🎰 Glücksrad", "🎰 Roue de la chance"],
  ["📦 سرویس‌های من", "📦 My services", "📦 خدماتي", "📦 Hizmetlerim", "📦 Мои услуги", "📦 我的服务", "📦 Mis servicios", "📦 Meine Dienste", "📦 Mes services"],
  ["💰 کیف پول + شارژ", "💰 Wallet", "💰 المحفظة", "💰 Cüzdan", "💰 Кошелёк", "💰 钱包", "💰 Monedero", "💰 Guthaben", "💰 Portefeuille"],
  ["🤝 زیرمجموعه‌گیری", "🤝 Invite friends", "🤝 دعوة الأصدقاء", "🤝 Davet et", "🤝 Пригласить друзей", "🤝 邀请好友", "🤝 Invitar amigos", "🤝 Freunde einladen", "🤝 Parrainage"],
  ["💳 تعرفه اشتراک‌ها", "💳 Pricing", "💳 الأسعار", "💳 Fiyatlar", "💳 Тарифы", "💳 价格", "💳 Precios", "💳 Preise", "💳 Tarifs"],
  ["☎️ پشتیبانی", "☎️ Support", "☎️ الدعم", "☎️ Destek", "☎️ Поддержка", "☎️ 客服", "☎️ Soporte", "☎️ Hilfe", "☎️ Assistance"],
  ["📚 آموزش اتصال", "📚 How to connect", "📚 طريقة الاتصال", "📚 Bağlantı rehberi", "📚 Как подключиться", "📚 连接教程", "📚 Cómo conectar", "📚 Anleitung", "📚 Guide de connexion"],
  ["📱 مینی‌اپ", "📱 Mini app", "📱 التطبيق المصغر", "📱 Mini uygulama", "📱 Мини-приложение", "📱 小程序", "📱 Mini app", "📱 Mini-App", "📱 Mini-app"],
  ["🔎 استعلام/تمدید اشتراک قبلی", "🔎 Check old subscription", "🔎 فحص اشتراك سابق", "🔎 Eski aboneliği sorgula", "🔎 Проверить старую подписку", "🔎 查询旧订阅", "🔎 Consultar suscripción", "🔎 Altes Abo prüfen", "🔎 Vérifier un ancien abonnement"],
  ["🌐 زبان", "🌐 Language", "🌐 اللغة", "🌐 Dil", "🌐 Язык", "🌐 语言", "🌐 Idioma", "🌐 Sprache", "🌐 Langue"],
  ["از منوی زیر استفاده کن:", "Use the menu below:", "استخدم القائمة أدناه:", "Aşağıdaki menüyü kullan:", "Используйте меню ниже:", "请使用下面的菜单：", "Usa el menú de abajo:", "Nutze das Menü unten:", "Utilisez le menu ci-dessous :"],
  ["📋 دریافت لینک‌ها به‌صورت کانفیگ (تکی)", "📋 Get single configs", "📋 الحصول على الإعدادات", "📋 Tekli yapılandırmalar", "📋 Отдельные конфиги", "📋 获取单个配置", "📋 Configs individuales", "📋 Einzelne Configs", "📋 Configs séparées"],
  ["♻️ تمدید این اشتراک", "♻️ Renew this subscription", "♻️ جدد هذا الاشتراك", "♻️ Bu aboneliği yenile", "♻️ Продлить подписку", "♻️ 续费此订阅", "♻️ Renovar suscripción", "♻️ Abo verlängern", "♻️ Renouveler l'abonnement"],
  ["📚 نحوه اتصال به سرویس", "📚 How to connect", "📚 كيفية الاتصال", "📚 Nasıl bağlanılır", "📚 Как подключиться", "📚 如何连接", "📚 Cómo conectar", "📚 So verbindest du dich", "📚 Comment se connecter"],
  ["🔁 انتقال سرویس به کاربر دیگه", "🔁 Transfer service", "🔁 نقل الخدمة", "🔁 Hizmeti devret", "🔁 Передать услугу", "🔁 转让服务", "🔁 Transferir servicio", "🔁 Dienst übertragen", "🔁 Transférer le service"],
  ["✏️ تغییر نام نمایشی", "✏️ Rename", "✏️ تغيير الاسم", "✏️ Adı değiştir", "✏️ Переименовать", "✏️ 重命名", "✏️ Renombrar", "✏️ Umbenennen", "✏️ Renommer"],
  ["🔙 برگشت به لیست", "🔙 Back to list", "🔙 العودة للقائمة", "🔙 Listeye dön", "🔙 К списку", "🔙 返回列表", "🔙 Volver a la lista", "🔙 Zurück zur Liste", "🔙 Retour à la liste"],
  ["💰 پرداخت از کیف پول", "💰 Pay from wallet", "💰 الدفع من المحفظة", "💰 Cüzdandan öde", "💰 Оплатить из кошелька", "💰 钱包支付", "💰 Pagar con monedero", "💰 Mit Guthaben zahlen", "💰 Payer avec le portefeuille"],
  ["✉️ ارسال تیکت به پشتیبانی", "✉️ Send a ticket", "✉️ أرسل تذكرة", "✉️ Destek talebi gönder", "✉️ Написать в поддержку", "✉️ 提交工单", "✉️ Enviar ticket", "✉️ Ticket senden", "✉️ Envoyer un ticket"],
  ["✅ قوانین رو می‌پذیرم", "✅ I accept the rules", "✅ أوافق على القوانين", "✅ Kuralları kabul ediyorum", "✅ Принимаю правила", "✅ 我同意规则", "✅ Acepto las reglas", "✅ Regeln akzeptieren", "✅ J'accepte les règles"],
  ["♻️ تمدید سرویس", "♻️ Renew", "♻️ تجديد الخدمة", "♻️ Yenile", "♻️ Продлить", "♻️ 续费", "♻️ Renovar", "♻️ Verlängern", "♻️ Renouveler"],
  ["روزهای باقی‌مانده", "Days left", "الأيام المتبقية", "Kalan gün", "Осталось дней", "剩余天数", "Días restantes", "Resttage", "Jours restants"],
  ["حجم باقی‌مانده", "Data left", "البيانات المتبقية", "Kalan veri", "Остаток трафика", "剩余流量", "Datos restantes", "Restvolumen", "Données restantes"],
  ["حجم کل سرویس", "Total data", "إجمالي البيانات", "Toplam veri", "Всего трафика", "总流量", "Datos totales", "Gesamtvolumen", "Données totales"],
  ["مصرف‌شده", "Used", "المستهلك", "Kullanılan", "Использовано", "已用", "Usado", "Verbraucht", "Consommé"],
];

export const pairsFor = (lang) => {
  const i = ORDER.indexOf(lang);
  if (i < 0) return [];
  return [...new Map(T.map((r) => [r[0], r[i + 1]]))].sort((a, b) => b[0].length - a[0].length);
};
// دکمه‌ای که کاربر زده رو به فارسی برمی‌گردونه (فقط تطبیق کامل)
export const toPersian = (text, lang) => pairsFor(lang).find(([, t]) => t === String(text || "").trim())?.[0] || text;

export function parseLinks(src) {
  return String(src || "").split("\n").map((l) => {
    const i = l.indexOf("=");
    const text = l.slice(0, i).trim(), url = l.slice(i + 1).trim();
    return i > 0 && text && /^https:\/\/\S+$/.test(url) ? { text, url } : null;
  }).filter(Boolean).slice(0, 8);
}
