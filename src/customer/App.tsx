import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowUp,
  CalendarCheck,
  Check,
  CheckCircle2, Coffee,
  Crown,
  Home,
  Instagram,
  MapPin,
  MessageCircle,
  Minus,
  Music2,
  Phone,
  Play,
  Plus,
  ShoppingBag,
  Sparkles,
  Star,
  Users,
  Volume2,
  VolumeX,
  X
} from "lucide-react";
import { api } from "../shared/customerApi";
import type { MenuItem } from "../shared/types";
import logoImg from "../shared/assets/logo.jpg";
import visitImg from "../shared/assets/visit-entrance.jpg";
import filmMp4 from "../shared/assets/welo-film.mp4";
import filmBgMp4 from "../shared/assets/welo-film-bg.mp4";
import filmPoster from "../shared/assets/welo-film-poster.jpg";
import dessertMuffin from "../shared/assets/dessert-muffin.jpg";
import dessertBanana from "../shared/assets/dessert-banana.webp";
import dessertPecan from "../shared/assets/dessert-pecan.webp";
import dessertCheese from "../shared/assets/dessert-cheese.webp";
import dessertNoe from "../shared/assets/dessert-noe.webp";
import cupFront from "../shared/assets/cup-front.webp";
import bgCounter from "../shared/assets/bg-counter.jpg";
import bgShelves from "../shared/assets/bg-shelves.jpg";
import bgReserve from "../shared/assets/bg-reserve.jpg";
import bgTable from "../shared/assets/bg-table.jpg";
import bgNight from "../shared/assets/bg-night.jpg";
import bgServe from "../shared/assets/bg-serve.jpg";
import { FloorPlan, type PlanSpot } from "../shared/FloorPlan";
import placeBench from "../shared/assets/place-bench.jpg";
import placeBack from "../shared/assets/place-back.jpg";
import placeWindow from "../shared/assets/place-window.jpg";


type View = "home" | "menu" | "reserve" | "contact";
type Cart = Record<string, number>;

const PHONE_DISPLAY = "+966 53 741 6886";
const PHONE_TEL = "tel:+966537416886";
const WHATSAPP = "https://wa.me/message/S2BSNGE7QD24D1";
const INSTAGRAM = "https://www.instagram.com/welocafe";
const TIKTOK = "https://www.tiktok.com/@welocafe";
const MAPS = "https://maps.app.goo.gl/DxWmz3ShYdynwHrq5?g_st=ic";
const LOYALTY = "https://loyalty.is/pmmoma";
/* ------------------------- عربي / English ------------------------- */

type Lang = "ar" | "en";

const STR = {
  ar: {
    home: "الرئيسية", order: "اطلب", reserve: "احجز طاولة", call: "اتصال", contact: "تواصل",
    scrollHint: "مرّر واكتشف Welo", featuredKicker: "مختارات Welo", featuredTitle: "منتجاتنا المميزة",
    filmTitle: "فيلم Welo", filmSub: "نرحّب فيك من ٦ الصباح — شوف أجواء الكافيه بنفسك.",
    heroTitle: "Welo", heroSlogan1: "مكان يبدأ بالترحيب،", heroSlogan2: "ويستمر بالمحبة",
    heroText: "قهوة مختصة وحلا يُحضّر في مطبخنا، في حي قرطبة ببريدة. كنا نودّعكم الساعة ٢ الليل، والحين نرحّب فيك من ٦ الصباح — صباحك يبدأ بترحيبة، وكوبك الأبيض بشعار Welo يجهز على صينية حمراء وعبّاد شمس.",
    orderNow: "اطلب الآن", reserveYours: "احجز طاولتك",
    chipHours: "يومياً ٦ صباحاً – ٢ فجراً", chipPlace: "حي قرطبة، بريدة",
    chipRating: "3.9 من 161 تقييم", chipTables: "اختر مكانك من نموذج المكان",
    from6am: "من ٦ الصباح", qurtuba: "حي قرطبة",
    marquee: ["نرحّب فيك من ٦ الصباح", "حي قرطبة — بريدة", "قهوة اليوم ١١ ر.س", "نوي ٢٧ ر.س", "بيكان كيك ٢٦ ر.س", "كركديه ١٨ ر.س", "اختر مكانك من نموذج المكان", "حتى ٢ الفجر"],
    kitchenKicker: "من مطبخ Welo", dessertsTitle: "حلوياتنا كما تصلك",
    dessertsText: "خمسة حلويات تُحضّر في مطبخ Welo وتُقدَّم على صحنها الكريمي، بصورها الواقعية كما تصل طاولتك. كل حلا بصورته الواضحة وبسعره الرسمي تحته.",
    loadingDesserts: "نجهّز الحلويات…", add: "أضف", askUs: "اسألنا عنه",
    drinksKicker: "منيو المشروبات كاملاً", drinksTitle: "كوب Welo، وكل الأسعار",
    drinksText: "كل مشروباتنا تُقدَّم في كوب Welo الأبيض الطبيعي بشعاره الأسود على الصينية الحمراء، كما في صورته الرسمية الواضحة. الأسعار رسمية، أضف ما يعجبك مباشرة.",
    cupTitle: "كوب Welo الأبيض", cupSub: "قهوتك تُقدَّم فيه على الصينية الحمراء",
    seeMenu: "شوف المنيو كاملاً واطلب", completeOrder: (n: number) => `أكمل طلبك — في سلّتك ${n}`,
    howOrder: "كيف تطلب من Welo؟", startOrder: "ابدأ طلبك",
    howReserve: "وكيف تحجز طاولة؟",
    visitTitle: "زورنا في قرطبة",
    visitText: "Welo في حي قرطبة ببريدة، قرب الطريق الدائري. احجز طاولتك من الموقع، أو اطلب قهوتك للاستلام، أو كلّمنا واتساب ونجهّز لك طلبك.",
    maps: "الموقع على الخريطة", whatsapp: "واتساب",
    contactTitle: "روابط تواصلنا", contactSub: "تابع Welo وكلّمنا من المكان اللي يناسبك",
    instagram: "إنستغرام", tiktok: "تيك توك", location: "الموقع", loyalty: "برنامج الولاء",
    whatsappHandle: "كلّمنا مباشرة", locationHandle: "حي قرطبة، بريدة", loyaltyHandle: "نقاطك عندنا",
    footerLine: "Welo — حي قرطبة، بريدة · يومياً من ٦ الصباح إلى ٢ الفجر",
    logoAlt: "شعار Welo الرسمي",
    orderSteps: [
      { title: "اختر من المنيو", text: "تصفّح المشروبات والحلويات بأسعارها، وشوف صورة كل منتج واضحة قبل ما تختار." },
      { title: "عبّي بياناتك", text: "اسمك ورقم جوالك، واختر: سفري أو محلي — والمحلي تختار مكانك من نموذج المكان مع طلبك." },
      { title: "أرسل واستلم", text: "يوصلك رقم طلبك على طول، والدفع عند الاستلام فقط." },
    ],
    reserveSteps: [
      { title: "اختر اليوم والوقت", text: "دوامنا يومياً من ٦ الصباح إلى ٢ الفجر، اختر الوقت اللي يناسبك." },
      { title: "اختر مكانك", text: "حرّك نموذج المكان واضغط على الكنب أو الكرسي أو الطاولة التي تعجبك، والمحجوز يظهر معطّلاً." },
      { title: "تأكيد الإدارة", text: "يوصلك رقم حجزك، والإدارة تأكده وتتابع حالته من نفس الصفحة." },
    ],
    menuTitle: "اطلب من Welo",
    menuSub: "المنيو كاملاً بأسعاره الرسمية وصور واضحة لكل منتج، أضف ما يعجبك لسلّتك. الدفع عند الاستلام فقط.",
    loadingMenu: "نجهّز المنيو…", menuUpdating: "المنيو يُحدَّث حالياً، كلّمنا واتساب ونخدمك.",
    checkout: "إتمام الطلب", payOnPickup: "الدفع عند الاستلام فقط",
    payNote: "لا دفع إلكتروني هنا — تدفع في الكافيه عند استلام طلبك.",
    emptyCart: "سلّتك فاضية لحد الآن — أضف من المنيو فوق.",
    totalPay: "الإجمالي — الدفع عند الاستلام فقط",
    name: "الاسم", namePh: "اسمك الكريم", phone: "رقم الجوال",
    fulfillment: "محلي أو سفري؟", pickup: "سفري", dineIn: "محلي",
    dineInTitle: "اختر مكانك مع طلبك",
    dineInSub: "طلبك محلي: اختر التاريخ والوقت ومكان جلوسك من نموذج المكان، وبيُحجز لك مع الطلب نفسه.",
    errSpot: "اختر مكانك من نموذج المكان أولاً عشان نجهّز طلبك محلي",
    spotTaken: "محجوز في هذا الوقت", spotFree: "متاح", spotYours: "اختيارك",
    loadingSpots: "نجهّز نموذج المكان…", noSpots: "أماكن الجلوس غير متاحة للحجز حالياً، اختر سفري أو كلّمنا واتساب.",
    notes: "ملاحظات (اختياري)", orderNotesPh: "سكر أقل، حليب شوفان…",
    sending: "نرسل طلبك…", sendOrder: "أرسل الطلب",
    cartBar: (n: number) => `سلّتك فيها ${n} ${n === 1 ? "صنف" : "أصناف"}`,
    checkoutBtn: "إتمام الطلب",
    errPickItem: "اختر صنفاً واحداً على الأقل من المنيو",
    errName: "اكتب اسمك عشان نناديك إذا جهز الطلب",
    errPhone: "اكتب رقم جوال صحيح",
    errOrder: "تعذّر إرسال الطلب",
    orderDoneTitle: "وصل طلبك يا هلا",
    orderDone: (code: string, total: string) => `رقم طلبك ${code} وإجماليه ${total}، والدفع عند الاستلام فقط. طلبك وصل للإدارة وحالته تحت تتحدث لحظياً — القبول ووقت التحضير والجاهزية تظهر لك هنا.`,
    confirmWhatsappOrder: "أكّد طلبك واتساب", newOrder: "طلب جديد",
    reserveTitle: "احجز طاولتك",
    reserveSub: "استكشف نموذج المكان الهندسي واختر جلستك بنفسك — كنب أو كرسي أو طاولة — ودوامنا يومياً من ٦ الصباح إلى ٢ الفجر.",
    date: "التاريخ", time: "الوقت", guests: "عدد الضيوف",
    chooseTable: "اختر طاولتك", table: "طاولة", booked: "محجوزة",
    reserveNotesPh: "طاولة جنب الشباك، مناسبة خاصة…",
    confirmReserve: "تأكيد حجز الطاولة", reserving: "نحجز طاولتك…",
    errReserveName: "اكتب اسمك لحجز الطاولة", errDate: "اختر تاريخ الحجز",
    errReserve: "تعذّر إتمام الحجز",
    reserveDoneTitle: "وصل طلب حجزك",
    reserveDone: (code: string, table: number, guests: number, date: string, time: string) =>
      `رقم الحجز ${code} — طاولة ${table}، ${guests} ${guests === 1 ? "ضيف" : "ضيوف"}، يوم ${date} الساعة ${time}. طلبك وصل للإدارة وحالتك تحت تتحدث لحظياً: إذا تأكد الحجز بيظهر لك هنا، واحفظ الرقم واذكره عند وصولك.`,
    confirmWhatsappReserve: "أكّد حجزك واتساب", anotherReserve: "حجز آخر",
    filmLabel: "فيلم Welo — نرحّب فيك من ٦ الصباح",
    playFilm: "تشغيل فيلم Welo", soundOn: "تشغيل صوت الفيلم", soundOff: "كتم صوت الفيلم",
    langToggle: "English",
    backToTop: "العودة للأعلى",
    openNow: "مفتوح الآن · يغلق ٢ فجراً", opensAt6: "يفتح ٦ صباحاً",
    added: "انضاف",
    moodQ: "وش مزاجك اليوم؟",
    moodSweet: "حلو وكريمي", moodFresh: "منعش وبارد",
    moodStrong: "قوي ومركّز", moodDessert: "حلا يذوب",
    close: "إغلاق", dragSheet: "اسحب للإغلاق",
    sheetNote: "صورة واضحة للمنتج كما يصلك قبل ما تطلب.",
  },
  en: {
    home: "Home", order: "Order", reserve: "Book a table", call: "Call", contact: "Contact",
    scrollHint: "Scroll and discover Welo", featuredKicker: "Welo picks", featuredTitle: "Our signature products",
    filmTitle: "The Welo film", filmSub: "We welcome you from 6 AM — see the café atmosphere yourself.",
    heroTitle: "Welo", heroSlogan1: "A place that begins with welcome,", heroSlogan2: "and continues with love",
    heroText: "Specialty coffee and desserts made in our own kitchen, in Qurtuba district, Buraidah. We used to say goodbye at 2 AM — now we welcome you from 6 AM. Your morning starts with a welcome, and your white Welo cup arrives on a red tray with sunflowers.",
    orderNow: "Order now", reserveYours: "Book your table",
    chipHours: "Daily 6 AM – 2 AM", chipPlace: "Qurtuba, Buraidah",
    chipRating: "3.9 from 161 reviews", chipTables: "Pick your spot on the model",
    from6am: "From 6 AM", qurtuba: "Qurtuba",
    marquee: ["We welcome you from 6 AM", "Qurtuba — Buraidah", "Coffee Day 11 SAR", "Noe 27 SAR", "Pecan Cake 26 SAR", "Hibiscus 18 SAR", "Pick your spot on the model", "Open until 2 AM"],
    kitchenKicker: "From Welo's kitchen", dessertsTitle: "Our desserts, as served",
    dessertsText: "Five desserts made in Welo's kitchen and served on their cream plate, in realistic photos just as they reach your table. Each one in a clear photo with its official price below.",
    loadingDesserts: "Preparing the desserts…", add: "Add", askUs: "Ask us",
    drinksKicker: "The full drinks menu", drinksTitle: "The Welo cup, and every price",
    drinksText: "Every drink is served in the natural white Welo cup with its black logo on the red tray, just as in its clear official photo. Official prices; add what you like.",
    cupTitle: "The white Welo cup", cupSub: "Your coffee, served in it on the red tray",
    seeMenu: "See the full menu & order", completeOrder: (n: number) => `Complete your order — ${n} in your basket`,
    howOrder: "How to order from Welo", startOrder: "Start your order",
    howReserve: "And how to book a table",
    visitTitle: "Visit us in Qurtuba",
    visitText: "Welo is in Qurtuba district, Buraidah, near the ring road. Book your table here, order for pickup, or message us on WhatsApp and we'll prepare your order.",
    maps: "Location on the map", whatsapp: "WhatsApp",
    contactTitle: "Our links", contactSub: "Follow Welo and reach us wherever suits you",
    instagram: "Instagram", tiktok: "TikTok", location: "Location", loyalty: "Loyalty program",
    whatsappHandle: "Message us directly", locationHandle: "Qurtuba, Buraidah", loyaltyHandle: "Your points with us",
    footerLine: "Welo — Qurtuba, Buraidah · Daily 6 AM to 2 AM",
    logoAlt: "Welo official logo",
    orderSteps: [
      { title: "Pick from the menu", text: "Browse drinks and desserts with prices, and see a clear photo of each product before you choose." },
      { title: "Add your details", text: "Your name and mobile number, and choose takeaway or dine-in — dine-in lets you pick your seat on the model with your order." },
      { title: "Send & collect", text: "You get your order number right away. Payment on pickup only." },
    ],
    reserveSteps: [
      { title: "Pick day & time", text: "We're open daily from 6 AM to 2 AM — choose the time that suits you." },
      { title: "Pick your table", text: "Explore the place model, tap the sofa, chair or table you like, and choose your guests; booked spots appear disabled." },
      { title: "Team confirmation", text: "You get your booking number, and our team confirms it — follow the status on this page." },
    ],
    menuTitle: "Order from Welo",
    menuSub: "The full menu at official prices — a clear photo for every product. Add what you like; payment on pickup only.",
    loadingMenu: "Preparing the menu…", menuUpdating: "The menu is being updated — message us on WhatsApp.",
    checkout: "Checkout", payOnPickup: "Payment on pickup only",
    payNote: "No online payment here — you pay at the café when you collect your order.",
    emptyCart: "Your basket is empty — add from the menu above.",
    totalPay: "Total — payment on pickup only",
    name: "Name", namePh: "Your name", phone: "Mobile number",
    fulfillment: "Dine-in or takeaway?", pickup: "Takeaway", dineIn: "Dine-in",
    dineInTitle: "Pick your seat with your order",
    dineInSub: "Dine-in: choose the date, time and your seat on the model — it is reserved for you with this very order.",
    errSpot: "Choose your seat on the model first so we can prepare your dine-in order",
    spotTaken: "Booked at this time", spotFree: "Available", spotYours: "Your choice",
    loadingSpots: "Preparing the place model…", noSpots: "Seating is not bookable right now — choose takeaway or message us on WhatsApp.",
    notes: "Notes (optional)", orderNotesPh: "Less sugar, oat milk…",
    sending: "Sending your order…", sendOrder: "Send order",
    cartBar: (n: number) => `${n} ${n === 1 ? "item" : "items"} in your basket`,
    checkoutBtn: "Checkout",
    errPickItem: "Choose at least one item from the menu",
    errName: "Write your name so we can call you when it's ready",
    errPhone: "Write a valid mobile number",
    errOrder: "Could not send the order",
    orderDoneTitle: "Your order is in — welcome",
    orderDone: (code: string, total: string) => `Your order number is ${code}, total ${total}, payment on pickup only. Your order reached our team and its status updates live below — acceptance, prep time and readiness appear here.`,
    confirmWhatsappOrder: "Confirm on WhatsApp", newOrder: "New order",
    reserveTitle: "Book your table",
    reserveSub: "Explore the architectural model and pick your seat — sofa, chair or table. Open daily 6 AM to 2 AM.",
    date: "Date", time: "Time", guests: "Guests",
    chooseTable: "Choose your table", table: "Table", booked: "Booked",
    reserveNotesPh: "Window table, special occasion…",
    confirmReserve: "Confirm table booking", reserving: "Booking your table…",
    errReserveName: "Write your name to book a table", errDate: "Choose the booking date",
    errReserve: "Could not complete the booking",
    reserveDoneTitle: "Your booking request is in",
    reserveDone: (code: string, table: number, guests: number, date: string, time: string) =>
      `Booking number ${code} — table ${table}, ${guests} ${guests === 1 ? "guest" : "guests"}, on ${date} at ${time}. Your request reached our team and its status updates live below — confirmation will appear here. Keep the number for your arrival.`,
    confirmWhatsappReserve: "Confirm on WhatsApp", anotherReserve: "Another booking",
    filmLabel: "Welo film — we welcome you from 6 AM",
    playFilm: "Play the Welo film", soundOn: "Turn film sound on", soundOff: "Mute the film",
    langToggle: "عربي",
    backToTop: "Back to top",
    openNow: "Open now · closes 2 AM", opensAt6: "Opens 6 AM",
    added: "Added",
    moodQ: "What's your mood today?",
    moodSweet: "Sweet & creamy", moodFresh: "Fresh & cold",
    moodStrong: "Strong & focused", moodDessert: "Melting dessert",
    close: "Close", dragSheet: "Drag to close",
    sheetNote: "A clear photo of the product as it reaches you.",
  },
};


const CATEGORY_EN: Record<string, string> = {
  "مشروبات حارة": "Hot drinks",
  "مشروبات باردة": "Cold drinks",
  "حلويات": "Desserts",
};

const DESSERT_EN: Record<string, { name: string; desc: string }> = {
  "مافن": { name: "Muffin", desc: "A small, warm treat that pairs perfectly with your cup of coffee." },
  "بنانا كيك": { name: "Banana Cake", desc: "We believe great desserts are made in the details, from the balance of flavors to the final touch." },
  "بيكان كيك": { name: "Pecan Cake", desc: "And when it reaches you, we hope it becomes more than just a dessert, a small moment worth remembering." },
  "تشيز مدريد": { name: "Cheese Madrid", desc: "From our kitchen, every dessert begins with carefully selected ingredients, thoughtfully prepared to bring out the best in every bite." },
  "نوي": { name: "Noe", desc: "All our desserts are prepared in Welo kitchen, with care that begins with selecting the finest ingredients and ends with serving them fresh and delicious." },
};

function itemName(item: MenuItem, lang: Lang): string {
  if (lang === "ar") return item.name;
  return DESSERT_EN[item.name]?.name ?? item.description ?? item.name;
}

function itemDesc(item: MenuItem, lang: Lang): string {
  if (item.category.includes("حلويات")) {
    return lang === "ar"
      ? item.description.replaceAll("ويلو", "Welo")
      : (DESSERT_EN[item.name]?.desc ?? item.description);
  }
  // المشروبات: الوصف هو الاسم بالإنجليزية، فيُعرض الاسم الآخر كترجمة
  return lang === "ar" ? item.description : item.name;
}

function categoryName(category: string, lang: Lang): string {
  return lang === "ar" ? category : (CATEGORY_EN[category] ?? category);
}


function price(halalas: number, lang: Lang = "ar"): string {
  const sar = halalas / 100;
  const amount = Number.isInteger(sar) ? sar : sar.toFixed(2);
  return lang === "ar" ? `${amount} ر.س` : `${amount} SAR`;
}

function timeLabel(slot: string, lang: Lang = "ar"): string {
  const [hRaw = "0", m = "00"] = slot.split(":");
  const h = Number(hRaw);
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  if (lang === "en") return `${hour12}:${m} ${h < 12 ? "AM" : "PM"}`;
  return `${hour12}:${m} ${h < 12 ? "صباحاً" : "مساءً"}`;
}

const TIME_SLOTS: string[] = (() => {
  const slots: string[] = [];
  for (let h = 6; h <= 23; h++) {
    slots.push(`${String(h).padStart(2, "0")}:00`, `${String(h).padStart(2, "0")}:30`);
  }
  slots.push("00:00", "00:30", "01:00", "01:30");
  return slots;
})();

function todayLocal(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function riyadhToday(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Riyadh" }).format(new Date());
}

/** أقرب وقت متاح للطلب المحلي بتوقيت الرياض (دوام ٦ صباحاً – ٢ فجراً). */
function nextDineInSlot(): { date: string; time: string } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Riyadh",
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(new Date());
  const get = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? 0);
  const [y, mo, d, h, mi] = [get("year"), get("month"), get("day"), get("hour") % 24, get("minute")];
  const datePlus = (days: number) => {
    const dt = new Date(Date.UTC(y, mo - 1, d + days));
    return dt.toISOString().slice(0, 10);
  };
  // دقائق «يوم العمل» الذي يبدأ ٦ صباحاً وينتهي ٢ فجراً
  const businessMin = (slot: string) => {
    const [sh, sm] = slot.split(":").map(Number);
    return (sh! < 6 ? sh! + 24 : sh!) * 60 + sm!;
  };
  if (h >= 2 && h < 6) return { date: datePlus(0), time: "06:00" }; // مغلق، يفتح ٦ صباحاً
  const nowMin = (h < 6 ? h + 24 : h) * 60 + mi;
  const next = TIME_SLOTS.find((slot) => businessMin(slot) > nowMin);
  if (!next) return { date: datePlus(0), time: "06:00" }; // بعد ١:٣٠ فجراً: يفتح ٦ صباحاً اليوم
  // وقت بعد منتصف الليل وأنت في المساء يعني اليوم التالي
  const wrapsToTomorrow = h >= 6 && Number(next.split(":")[0]) < 6;
  return { date: datePlus(wrapsToTomorrow ? 1 : 0), time: next };
}

const inputCls =
  "w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-base text-[var(--text)] outline-none focus:border-[var(--accent)]";
const labelCls = "mb-1 block text-sm font-medium text-[var(--text)]";

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <span className={labelCls}>{label}</span>
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  صور المنتجات ثابتة وواضحة بجودة عالية: كوب Welo الأبيض الرسمي     */
/*  بصورته الطبيعية الجيدة، والحلويات بصورها الواقعية على صحنها.      */
/*  أُلغي الدوران بقرار صريح: إطاراته كانت معتمة ومزدوجة، والصورة     */
/*  الثابتة الجميلة أفضل من دوران رديء — مع طفو هادئ يبقيها حية.     */
/* ------------------------------------------------------------------ */

function preloadSprites() {
  const img = new Image();
  img.src = cupFront;
}

const DESSERT_IMAGES: { match: string; src: string; framed?: boolean }[] = [
  { match: "مافن", src: dessertMuffin, framed: true },
  { match: "بنانا", src: dessertBanana },
  { match: "بيكان", src: dessertPecan },
  { match: "تشيز", src: dessertCheese },
  { match: "نوي", src: dessertNoe },
];

function ProductVisual({ item, large = false, lang }: { item: MenuItem; large?: boolean; lang: Lang }) {
  const isDessert = item.category.includes("حلويات");
  const dessert = DESSERT_IMAGES.find((entry) => item.name.includes(entry.match));
  const src = isDessert ? (dessert?.src ?? dessertNoe) : cupFront;
  const framed = isDessert && dessert?.framed === true;
  const width = large ? (isDessert ? 320 : 272) : isDessert ? 224 : 200;
  return (
    <div className="flex flex-col items-center">
      <div className="animate-drift relative select-none" style={{ width, maxWidth: "82vw" }}>
        <div
          aria-hidden
          className="absolute left-1/2 -translate-x-1/2 rounded-[50%]"
          style={{
            bottom: -4,
            width: width * 0.82,
            height: 18,
            background:
              "radial-gradient(ellipse at center, rgba(20,12,6,0.32) 0%, rgba(20,12,6,0) 68%)",
          }}
        />
        <img
          src={src}
          alt={itemName(item, lang)}
          draggable={false}
          loading={large ? "eager" : "lazy"}
          className={
            framed
              ? "relative w-full rounded-[1.6rem] object-cover shadow-[0_18px_36px_rgba(20,12,6,0.28)]"
              : "relative w-full drop-shadow-[0_16px_24px_rgba(20,12,6,0.25)]"
          }
        />
      </div>
    </div>
  );
}

/**
 * تشغيل تلقائي مضمون على iPad/iPhone Safari: سياسة WebKit أشد من اللابتوب،
 * وReact لا يضع سمة muted في الـDOM، فالفيديو ذو المسار الصوتي قد يُعامل
 * كوسائط مسموعة ويُحظر تشغيله التلقائي. نضبط muted/playsInline كسمات
 * وخصائص قبل play()، وإن منعها النظام (وضع الطاقة المنخفضة مثلاً) نعيد
 * المحاولة عند أول لمسة أو عند عودة الصفحة للواجهة، ونوقف فيديو الخلفية
 * خارج الشاشة توفيراً للبطارية. الصورة البديلة (poster) ظاهرة حتى يبدأ.
 */
function useInlineAutoplay(
  videoRef: RefObject<HTMLVideoElement | null>,
  opts: {
    alwaysMuted?: boolean;
    pauseOffscreen?: boolean;
    wantPlayRef?: RefObject<boolean>;
  } = {},
) {
  const optsRef = useRef(opts);
  optsRef.current = opts;
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.setAttribute("muted", "");
    video.setAttribute("playsinline", "");
    video.setAttribute("webkit-playsinline", "");

    let disposed = false;
    const tryPlay = () => {
      if (disposed || !video.paused) return;
      if (optsRef.current.wantPlayRef && !optsRef.current.wantPlayRef.current) return;
      if (optsRef.current.alwaysMuted) video.muted = true;
      const attempt = video.play();
      if (attempt) attempt.catch(() => undefined);
    };
    const onGesture = () => tryPlay();
    const onPlaying = () => {
      document.removeEventListener("pointerdown", onGesture);
      document.removeEventListener("touchend", onGesture);
      document.removeEventListener("keydown", onGesture);
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible") tryPlay();
    };
    document.addEventListener("pointerdown", onGesture, { passive: true });
    document.addEventListener("touchend", onGesture, { passive: true });
    document.addEventListener("keydown", onGesture);
    document.addEventListener("visibilitychange", onVisibility);
    video.addEventListener("playing", onPlaying);
    video.addEventListener("canplay", tryPlay);

    let observer: IntersectionObserver | null = null;
    if (optsRef.current.pauseOffscreen && "IntersectionObserver" in window) {
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) tryPlay();
            else if (!video.paused) video.pause();
          }
        },
        { threshold: 0.05 },
      );
      observer.observe(video);
    }

    tryPlay();
    return () => {
      disposed = true;
      onPlaying();
      document.removeEventListener("visibilitychange", onVisibility);
      video.removeEventListener("playing", onPlaying);
      video.removeEventListener("canplay", tryPlay);
      observer?.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

/* --------------------------- الفيديو الرئيسي --------------------------- */

/** فيلم ويلو نفسه، ملف مباشر بلا إطار إنستغرام ولا اسم حساب ولا روابط. */
function MainVideo({ lang }: { lang: Lang }) {
  const t = STR[lang];
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [muted, setMuted] = useState(true);
  const [playing, setPlaying] = useState(true);
  // إيقاف مقصود من الزائر فقط يمنع إعادة التشغيل عند اللمس
  const wantPlayRef = useRef(true);
  useInlineAutoplay(videoRef, { wantPlayRef });

  // إن حظر النظام التشغيل التلقائي (آيباد مثلاً) يظهر زر التشغيل فوق
  // الصورة البديلة، وأول لمسة في أي مكان تعيد المحاولة أيضاً.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (videoRef.current?.paused) setPlaying(false);
    }, 700);
    return () => window.clearTimeout(timer);
  }, []);

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      wantPlayRef.current = true;
      void video.play().catch(() => undefined);
      setPlaying(true);
    } else {
      wantPlayRef.current = false;
      video.pause();
      setPlaying(false);
    }
  };

  const toggleSound = () => {
    const video = videoRef.current;
    if (!video) return;
    const next = !muted;
    video.muted = next;
    setMuted(next);
    if (!next && video.paused) {
      wantPlayRef.current = true;
      void video.play().catch(() => undefined);
      setPlaying(true);
    }
  };

  return (
    <div className="relative mx-auto w-full max-w-[320px]">
      <div
        aria-hidden
        className="absolute -inset-3 rounded-[2.6rem] bg-gradient-to-b from-[#f0c75e]/60 via-[#d97706]/35 to-transparent blur-md"
      />
      <div className="relative overflow-hidden rounded-[2rem] bg-black shadow-2xl ring-1 ring-white/25">
        <video
          ref={videoRef}
          src={filmMp4}
          poster={filmPoster}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          aria-label={t.filmLabel}
          className="block aspect-[480/854] w-full object-cover"
          onClick={togglePlay}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
        />
        {!playing ? (
          <button
            type="button"
            onClick={togglePlay}
            aria-label={t.playFilm}
            className="absolute inset-0 flex items-center justify-center bg-black/35"
          >
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#f0c75e] text-[#241a05] shadow-xl">
              <Play size={30} fill="currentColor" />
            </span>
          </button>
        ) : null}
        <button
          type="button"
          onClick={toggleSound}
          aria-label={muted ? t.soundOn : t.soundOff}
          aria-pressed={!muted}
          className="absolute bottom-3 left-3 flex h-10 w-10 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur transition hover:bg-black/75"
        >
          {muted ? <VolumeX size={19} /> : <Volume2 size={19} />}
        </button>
      </div>
      <span className="animate-float absolute -right-2 top-6 flex items-center gap-1.5 rounded-full bg-[#f0c75e] px-3.5 py-2 text-sm font-bold text-[#241a05] shadow-lg">
        <Sparkles size={16} /> {t.from6am}
      </span>
      <span className="absolute -left-2 bottom-10 flex items-center gap-1.5 rounded-full bg-[#14100d]/90 px-3.5 py-2 text-sm font-bold text-[#f7f1e3] shadow-lg">
        <MapPin size={16} className="text-[#f0c75e]" /> {t.qurtuba}
      </span>
    </div>
  );
}

function Steps({ items }: { items: { title: string; text: string }[] }) {
  return (
    <ol className="grid gap-4 sm:grid-cols-3">
      {items.map((step, i) => (
        <li
          key={step.title}
          className="group relative overflow-hidden rounded-[1.8rem] border border-[var(--border)] bg-[var(--surface)] p-5 pt-6 transition-all duration-500 hover:-translate-y-1 hover:border-[var(--accent)]/60 hover:shadow-[0_14px_32px_rgba(60,35,10,0.12)]"
          style={{ transitionDelay: `${i * 40}ms` }}
        >
          <span
            aria-hidden
            className="font-display pointer-events-none absolute -left-1 -top-4 text-7xl font-bold text-[var(--accent)]/15"
          >
            {i + 1}
          </span>
          <span className="relative flex h-10 w-10 items-center justify-center rounded-full bg-[var(--accent)] text-lg font-bold text-[var(--on-accent)] shadow">
            {i + 1}
          </span>
          <p className="relative mt-3 text-lg font-bold">{step.title}</p>
          <p className="relative mt-1 leading-7 text-[var(--dim)]">{step.text}</p>
        </li>
      ))}
    </ol>
  );
}


/** روابط تواصلنا — قسم منفصل في آخر الصفحة تماماً. */
function ContactFooter({ lang }: { lang: Lang }) {
  const t = STR[lang];
  const links = [
    { label: t.instagram, handle: "@welocafe", href: INSTAGRAM, icon: <Instagram size={22} /> },
    { label: t.tiktok, handle: "@welocafe", href: TIKTOK, icon: <Music2 size={22} /> },
    { label: t.whatsapp, handle: t.whatsappHandle, href: WHATSAPP, icon: <MessageCircle size={22} /> },
    { label: t.location, handle: t.locationHandle, href: MAPS, icon: <MapPin size={22} /> },
    { label: t.loyalty, handle: t.loyaltyHandle, href: LOYALTY, icon: <Crown size={22} /> },
  ];
  return (
    <footer className="mt-14 border-t border-[var(--border)] pt-10">
      <div className="flex items-center gap-3">
        <img
          src={logoImg}
          alt={t.logoAlt}
          className="h-12 w-12 rounded-full border border-[var(--border)] object-cover"
        />
        <div>
          <h2 className="font-display text-3xl font-bold">{t.contactTitle}</h2>
          <p className="text-sm text-[var(--dim)]">{t.contactSub}</p>
        </div>
      </div>
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {links.map((link) => (
          <a
            key={link.label}
            href={link.href}
            target="_blank"
            rel="noreferrer"
            aria-label={`${link.label} Welo ${link.handle}`}
            className="group rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 transition-all duration-400 hover:-translate-y-1 hover:border-[var(--accent)] hover:shadow-[0_14px_32px_rgba(60,35,10,0.12)] active:scale-95"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--surface-2)] text-[var(--accent)] transition-all duration-400 group-hover:scale-110 group-hover:bg-[var(--accent)] group-hover:text-[var(--on-accent)]">
              {link.icon}
            </span>
            <span className="mt-3 block font-bold">{link.label}</span>
            <span dir="auto" className="mt-0.5 block text-sm text-[var(--dim)]">
              {link.handle}
            </span>
          </a>
        ))}
        <a
          href={PHONE_TEL}
          aria-label={`${t.call} Welo ${PHONE_DISPLAY}`}
          className="group rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 transition-all duration-400 hover:-translate-y-1 hover:border-[var(--accent)] hover:shadow-[0_14px_32px_rgba(60,35,10,0.12)] active:scale-95"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--surface-2)] text-[var(--accent)] transition-all duration-400 group-hover:scale-110 group-hover:bg-[var(--accent)] group-hover:text-[var(--on-accent)]">
            <Phone size={22} />
          </span>
          <span className="mt-3 block font-bold">{t.call}</span>
          <span dir="ltr" className="mt-0.5 block text-left text-sm text-[var(--dim)]">
            {PHONE_DISPLAY}
          </span>
        </a>
      </div>
      <p className="mt-8 text-center text-sm text-[var(--dim)]">
        {t.footerLine}
      </p>
    </footer>
  );
}

/** شريط رحلة رفيع أعلى الصفحة وزر عودة يظهران مع السكرول. */
function ScrollChrome({ lang }: { lang: Lang }) {
  const barRef = useRef<HTMLDivElement | null>(null);
  const [showTop, setShowTop] = useState(false);
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const doc = document.documentElement;
      const total = doc.scrollHeight - window.innerHeight;
      const p = total > 0 ? Math.min(1, Math.max(0, window.scrollY / total)) : 0;
      if (barRef.current) barRef.current.style.transform = `scaleX(${p})`;
      setShowTop(window.scrollY > 900);
    };
    const ensure = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", ensure, { passive: true });
    window.addEventListener("resize", ensure);
    return () => {
      window.removeEventListener("scroll", ensure);
      window.removeEventListener("resize", ensure);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);
  return (
    <>
      <div aria-hidden className="fixed inset-x-0 top-0 z-50 h-[3px] bg-transparent">
        <div
          ref={barRef}
          className="h-full w-full origin-right bg-gradient-to-l from-[#d97706] via-[#f0c75e] to-[#c21440] [transform:scaleX(0)]"
        />
      </div>
      {showTop ? (
        <button
          type="button"
          aria-label={STR[lang].backToTop}
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className="animate-pop fixed bottom-safe-offset-24 end-4 z-40 flex h-11 w-11 items-center justify-center rounded-full bg-[var(--deep)] text-[#f7f1e3] shadow-xl transition-all duration-300 hover:-translate-y-0.5 active:scale-90 sm:bottom-6"
        >
          <ArrowUp size={20} />
        </button>
      ) : null}
    </>
  );
}

export function App() {
  const [lang, setLang] = useState<Lang>("ar");
  const t = STR[lang];
  const [view, setView] = useState<View>("home");
  const [cart, setCart] = useState<Cart>({});
  const home = useQuery({ queryKey: ["home"], queryFn: () => api.getHome() });
  const menu = useMemo(() => home.data?.menu ?? [], [home.data]);

  useEffect(() => {
    const idle = window.requestIdleCallback
      ? window.requestIdleCallback(() => preloadSprites(), { timeout: 1800 })
      : window.setTimeout(preloadSprites, 350);
    return () => {
      if (window.cancelIdleCallback) window.cancelIdleCallback(idle as number);
    };
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [view]);

  const addToCart = (item: MenuItem) =>
    setCart((prev) => ({ ...prev, [item.id]: Math.min(20, (prev[item.id] ?? 0) + 1) }));

  const tabs: { key: View; label: string; icon: ReactNode }[] = [
    { key: "home", label: t.home, icon: <Home size={20} /> },
    { key: "menu", label: t.order, icon: <Coffee size={20} /> },
    { key: "reserve", label: t.reserve, icon: <CalendarCheck size={20} /> },
    { key: "contact", label: t.contact, icon: <MessageCircle size={20} /> },
  ];

  return (
    <div dir={lang === "ar" ? "rtl" : "ltr"} className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <ScrollChrome lang={lang} />
      <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--bg)]/90 pt-safe shadow-[0_6px_24px_rgba(60,35,10,0.06)] backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <button
            type="button"
            onClick={() => setView("home")}
            aria-label={`Welo — ${t.home}`}
            className="flex items-center gap-2.5"
          >
            <img
              src={logoImg}
              alt={t.logoAlt}
              className="h-10 w-10 rounded-full border border-[var(--border)] object-cover"
            />
            <span dir="ltr" className="font-brand text-[1.7rem] leading-none">
              Welo
            </span>
          </button>
          <nav aria-label={t.home} className="hidden items-center gap-1 sm:flex">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setView(tab.key)}
                aria-current={view === tab.key ? "page" : undefined}
                className={`rounded-full px-4 py-2 text-sm font-medium transition-all duration-300 active:scale-95 ${
                  view === tab.key
                    ? "bg-[var(--accent)] text-[var(--on-accent)]"
                    : "text-[var(--dim)] hover:text-[var(--text)]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLang(lang === "ar" ? "en" : "ar")}
              aria-label={lang === "ar" ? "Switch to English" : "التبديل إلى العربية"}
              className="rounded-full border border-[var(--border)] px-3.5 py-2 text-sm font-bold"
            >
              {t.langToggle}
            </button>
          <a
            href={PHONE_TEL}
            aria-label={`${t.call} Welo ${PHONE_DISPLAY}`}
            className="flex items-center gap-2 rounded-full border border-[var(--border)] px-3 py-2 text-sm font-medium"
          >
            <Phone size={16} />
            <span dir="ltr" className="hidden md:inline">
              {PHONE_DISPLAY}
            </span>
            <span className="md:hidden">{t.call}</span>
          </a>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 pb-32 sm:pb-16">
        <div key={view} className="animate-page-in">
        {view === "home" && (
          <HomeView
            lang={lang}
            menu={menu}
            loading={home.isPending}
            cart={cart}
            onAdd={addToCart}
            onOrder={() => setView("menu")}
            onReserve={() => setView("reserve")}
          />
        )}
        {view === "menu" && (
          <MenuView lang={lang} menu={menu} loading={home.isPending} cart={cart} setCart={setCart} />
        )}
        {view === "reserve" && <ReserveView lang={lang} />}
        {view === "contact" && <ContactView lang={lang} />}
        </div>
      </main>

      <nav
        aria-label={t.home}
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border)] bg-[var(--surface)] pb-safe sm:hidden"
      >
        <div className="flex">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setView(tab.key)}
              aria-current={view === tab.key ? "page" : undefined}
              className={`flex flex-1 flex-col items-center gap-0.5 py-2.5 text-xs font-medium transition-colors duration-300 active:scale-95 ${
                view === tab.key ? "text-[var(--accent)]" : "text-[var(--dim)]"
              }`}
            >
              <span className={view === tab.key ? "animate-pop" : ""}>{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}

function AddButton({
  item,
  qty,
  onAdd,
  dark = false,
  lang,
}: {
  item: MenuItem;
  qty: number;
  onAdd: (item: MenuItem) => void;
  dark?: boolean;
  lang: Lang;
}) {
  const [added, setAdded] = useState(false);
  const timer = useRef(0);
  return (
    <button
      type="button"
      aria-label={`${STR[lang].add} ${itemName(item, lang)} (${categoryName(item.category, lang)})`}
      onClick={() => {
        onAdd(item);
        setAdded(true);
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setAdded(false), 950);
      }}
      className={
        (dark
          ? "flex shrink-0 items-center gap-1 rounded-full bg-[#f0c75e] px-4 py-2.5 font-bold text-[#241a05] shadow transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#ffd97a] hover:shadow-lg active:scale-90"
          : "btn-sheen flex shrink-0 items-center gap-1 rounded-full bg-[var(--accent)] px-4 py-2.5 font-semibold text-[var(--on-accent)] shadow transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg active:scale-90") +
        (added ? " animate-pop" : "")
      }
    >
      {added ? <Check size={18} /> : <Plus size={18} />}
      {added ? STR[lang].added : STR[lang].add}
      {qty > 0 ? <span key={qty} className="animate-pop">({qty})</span> : null}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/*  تجربة السكرول: اسم Welo ضخم خلف الكوب، وقهوة تُسكب أثناء التمرير */
/*  بحركة ناعمة جداً (تنعيم بالقصور)، ثم منتج مميز واحد في كل قسم.   */
/*  كل شيء له صفحته: الرئيسية للتجربة، والطلب والحجز والتواصل صفحات  */
/*  مستقلة بلا عناصر متداخلة.                                        */
/* ------------------------------------------------------------------ */

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

function phase(progress: number, from: number, to: number): number {
  const t = clamp01((progress - from) / (to - from));
  return t * t * (3 - 2 * t);
}

/**
 * مقدمة الموقع كفيديو تحميل: فيديو Welo الرسمي خلفية حية، حروف Welo
 * تصعد واحداً واحداً بحروفها الأصلية واضحة كاملة، قهوة تُسكب تلقائياً
 * في الكوب مع قطرات وتموّج وبخار، ثم يُكشف الشعار — كلها في أقل من
 * ثلاث ثوانٍ، ولمسة واحدة تتخطاها. لا تنتظر تمرير الزائر.
 */
function HeroScene({ lang }: { lang: Lang }) {
  const t = STR[lang];
  const rootRef = useRef<HTMLDivElement | null>(null);
  const titleRef = useRef<HTMLSpanElement | null>(null);
  const pourRef = useRef<HTMLDivElement | null>(null);
  const dropsRef = useRef<HTMLDivElement | null>(null);
  const rippleRef = useRef<HTMLDivElement | null>(null);
  const glowRef = useRef<HTMLDivElement | null>(null);
  const cupRef = useRef<HTMLDivElement | null>(null);
  const steamRef = useRef<HTMLDivElement | null>(null);
  const sloganRef = useRef<HTMLParagraphElement | null>(null);
  const hintRef = useRef<HTMLParagraphElement | null>(null);
  const chipRef = useRef<HTMLParagraphElement | null>(null);
  const barRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const st = useRef({
    progress: 0, tiltX: 0, tiltY: 0, targetTiltX: 0, targetTiltY: 0,
    raf: 0, lastT: 0, startedAt: 0, done: false,
  });
  const DURATION = 2900;
  // نسخة صامتة خفيفة من الفيلم للخلفية: بلا مسار صوتي يسمح iPad Safari
  // بتشغيلها تلقائياً، وأول لمسة تعيد المحاولة إن منعها وضع الطاقة.
  useInlineAutoplay(videoRef, { alwaysMuted: true, pauseOffscreen: true });

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const s = st.current;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const apply = () => {
      const p = s.progress;
      const pour = phase(p, 0.16, 0.52);
      const settle = phase(p, 0.52, 0.8);
      const reveal = phase(p, 0.72, 0.97);
      if (titleRef.current) {
        titleRef.current.style.transform = `translate(calc(-50% + ${s.tiltX * -12}px), calc(-50% - ${settle * 10 + s.tiltY * -7}px))`;
      }
      if (pourRef.current) {
        pourRef.current.style.height = `${pour * 100}%`;
        pourRef.current.style.opacity = pour > 0.01 && pour < 0.99 ? "1" : "0";
      }
      if (dropsRef.current) {
        dropsRef.current.style.opacity = pour > 0.04 && pour < 0.96 ? "1" : "0";
      }
      if (rippleRef.current) {
        rippleRef.current.style.opacity = pour > 0.1 && pour < 0.97 ? "1" : "0";
      }
      if (glowRef.current) glowRef.current.style.opacity = String(pour * 0.32);
      if (cupRef.current) {
        cupRef.current.style.transform = `translate(${s.tiltX * 11}px, ${(1 - pour) * 16 + settle * 4 + s.tiltY * 6}px) scale(${0.93 + pour * 0.07 + settle * 0.02}) rotate(${s.tiltX * 1.1}deg)`;
        cupRef.current.style.opacity = String(0.25 + phase(p, 0, 0.22) * 0.75);
      }
      if (steamRef.current) steamRef.current.style.opacity = String(settle);
      if (sloganRef.current) {
        sloganRef.current.style.opacity = String(reveal);
        sloganRef.current.style.transform = `translateY(${(1 - reveal) * 16}px)`;
      }
      if (hintRef.current) hintRef.current.style.opacity = String(reveal);
      if (chipRef.current) chipRef.current.style.opacity = String(0.35 + reveal * 0.65);
      if (barRef.current) {
        barRef.current.style.transform = `scaleX(${p})`;
        barRef.current.style.opacity = p >= 1 ? "0" : "1";
      }
    };

    if (reduced) {
      s.progress = 1;
      s.done = true;
      apply();
      return;
    }

    const tick = (now: number) => {
      s.raf = 0;
      if (!s.startedAt) s.startedAt = now;
      const dt = Math.min(0.05, Math.max(0.001, (now - s.lastT) / 1000));
      s.lastT = now;
      if (!s.done) {
        s.progress = clamp01((now - s.startedAt) / DURATION);
        if (s.progress >= 1) s.done = true;
      }
      s.tiltX += (s.targetTiltX - s.tiltX) * (1 - Math.exp(-dt * 5));
      s.tiltY += (s.targetTiltY - s.tiltY) * (1 - Math.exp(-dt * 5));
      apply();
      const tiltSettled =
        Math.abs(s.targetTiltX - s.tiltX) < 0.002 &&
        Math.abs(s.targetTiltY - s.tiltY) < 0.002;
      if (!s.done || !tiltSettled) s.raf = requestAnimationFrame(tick);
    };
    const ensure = () => {
      if (!s.raf) {
        s.lastT = performance.now();
        s.raf = requestAnimationFrame(tick);
      }
    };
    (root as HTMLDivElement & { __ensure?: () => void }).__ensure = ensure;
    (root as HTMLDivElement & { __skip?: () => void }).__skip = () => {
      if (!s.done) {
        s.progress = 1;
        s.done = true;
        apply();
      }
    };
    apply();
    ensure();
    return () => {
      if (s.raf) cancelAnimationFrame(s.raf);
      s.raf = 0;
    };
  }, []);

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const s = st.current;
    s.targetTiltX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    s.targetTiltY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    const root = rootRef.current as (HTMLDivElement & { __ensure?: () => void }) | null;
    root?.__ensure?.();
  };
  const onPointerLeave = () => {
    const s = st.current;
    s.targetTiltX = 0;
    s.targetTiltY = 0;
    const root = rootRef.current as (HTMLDivElement & { __ensure?: () => void }) | null;
    root?.__ensure?.();
  };
  const skip = () => {
    const root = rootRef.current as (HTMLDivElement & { __skip?: () => void }) | null;
    root?.__skip?.();
  };

  return (
    <div
      ref={rootRef}
      className="relative -mx-4 overflow-hidden bg-[#14100d] bg-cover bg-center"
      style={{ backgroundImage: `url(${filmPoster})` }}
    >
      {/* فيديو Welo الرسمي خلفية حية للمقدمة، والصورة الرسمية خلفه فوراً
          حتى يبدأ الفيديو فلا تظهر خلفية فارغة على أي جهاز */}
      <video
        ref={videoRef}
        src={filmBgMp4}
        poster={filmPoster}
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        disableRemotePlayback
        aria-hidden
        className="absolute inset-0 h-full w-full object-cover opacity-55"
      />
      <div
        aria-hidden
        className="absolute inset-0 bg-gradient-to-b from-[#14100d]/78 via-[#14100d]/42 to-[#14100d]/88"
      />
      <button
        type="button"
        aria-label={lang === "ar" ? "تخطي المقدمة" : "Skip intro"}
        onClick={skip}
        className="absolute inset-0 z-30 cursor-pointer"
      />
      <div
        className="pointer-events-none relative z-20 flex min-h-[calc(100svh-65px)] flex-col items-center px-5 pb-32 pt-8 sm:pb-12"
        onPointerMove={onPointerMove}
        onPointerLeave={onPointerLeave}
      >
        <p
          ref={chipRef}
          className="flex items-center gap-2 text-sm font-semibold tracking-wide text-[#f3e9d2]"
        >
          <MapPin size={15} className="text-[#f0c75e]" />
          {t.chipPlace} · {t.chipHours}
        </p>

        <div className="relative flex w-full flex-1 items-center justify-center">
          {/* اسم العلامة كلمة واحدة بحروفها الأصلية، واضح كاملاً فوق الخلفية */}
          <span
            ref={titleRef}
            aria-hidden
            dir="ltr"
            className="font-brand pointer-events-none absolute left-1/2 top-[23%] z-0 select-none whitespace-nowrap leading-none text-white [will-change:transform]"
            style={{
              fontSize: "clamp(4rem, 16.5vw, 10.5rem)",
              transform: "translate(-50%, -50%)",
              textShadow: "0 10px 44px rgba(0,0,0,0.55), 0 2px 10px rgba(0,0,0,0.6)",
            }}
          >
            {"Welo".split("").map((letter, i) => (
              <span
                key={i}
                className="animate-letter-in inline-block"
                style={{ animationDelay: `${120 + i * 130}ms` }}
              >
                {letter}
              </span>
            ))}
          </span>

          {/* سكب القهوة تلقائياً من الأعلى إلى فوهة الكوب */}
          <div
            aria-hidden
            className="pointer-events-none absolute left-1/2 top-[-6%] z-20 -translate-x-1/2"
            style={{ height: "52%" }}
          >
            <div
              ref={pourRef}
              className="mx-auto w-[8px] rounded-full"
              style={{
                height: "0%",
                opacity: 0,
                background:
                  "linear-gradient(to bottom, rgba(160,102,52,0) 0%, #a06634 14%, #6b3a1a 55%, #2e1809 100%)",
                boxShadow: "0 0 14px rgba(160,102,52,0.65)",
                transition: "opacity 260ms ease",
              }}
            />
            <div ref={dropsRef} className="absolute inset-x-0 top-0 opacity-0 transition-opacity duration-300">
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className="animate-drop absolute left-1/2 block h-3.5 w-[6px] -translate-x-1/2 rounded-full bg-[#7a4522]"
                  style={{ animationDelay: `${i * 210}ms`, top: `${i * 26}px` }}
                />
              ))}
            </div>
          </div>

          {/* الكوب الطبيعي الواحد، وسطح القهوة واضح من الأعلى */}
          <div ref={cupRef} className="relative z-10 mt-24 [will-change:transform] sm:mt-28">
            <div
              ref={steamRef}
              aria-hidden
              className="pointer-events-none absolute left-1/2 top-[-36px] z-20 flex -translate-x-1/2 gap-3 opacity-0"
            >
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className="animate-steam block h-10 w-[7px] rounded-full bg-gradient-to-t from-transparent via-white/75 to-transparent blur-[2px]"
                  style={{ animationDelay: `${i * 0.85}s` }}
                />
              ))}
            </div>
            <img
              src={cupFront}
              alt={t.cupTitle}
              className="w-[252px] max-w-[72vw] drop-shadow-[0_24px_36px_rgba(0,0,0,0.5)] sm:w-[310px]"
              draggable={false}
            />
            <div
              ref={rippleRef}
              aria-hidden
              className="pointer-events-none absolute left-1/2 top-[11%] opacity-0 transition-opacity duration-300"
            >
              {[0, 1].map((i) => (
                <span
                  key={i}
                  className="animate-ripple absolute block h-[26px] w-[104px] rounded-[50%] border-2 border-[#d9a868]"
                  style={{ animationDelay: `${i * 560}ms` }}
                />
              ))}
            </div>
            <div
              ref={glowRef}
              aria-hidden
              className="pointer-events-none absolute left-1/2 top-[10%] -translate-x-1/2 rounded-[50%] bg-[#3a1f0e] opacity-0 blur-md"
              style={{ width: 118, height: 26 }}
            />
          </div>
        </div>

        <div className="relative z-10 flex h-20 flex-col items-center justify-start text-center">
          <p
            ref={sloganRef}
            className="font-display text-2xl font-bold leading-relaxed text-[#f7f1e3] opacity-0 [text-shadow:0_2px_14px_rgba(0,0,0,0.7)] sm:text-3xl"
          >
            {t.heroSlogan1} {t.heroSlogan2}
          </p>
          <p
            ref={hintRef}
            className="mt-1 flex items-center gap-2 text-sm font-medium text-[#f3e9d2] opacity-0"
          >
            <Sparkles size={15} className="animate-pulse text-[#f0c75e]" />
            {t.scrollHint}
          </p>
        </div>

        {/* خط تحميل رفيع أسفل المقدمة */}
        <div aria-hidden className="absolute inset-x-10 bottom-24 h-[3px] overflow-hidden rounded-full bg-white/18 sm:bottom-8">
          <div
            ref={barRef}
            className="h-full w-full origin-left bg-gradient-to-r from-[#d97706] via-[#f0c75e] to-[#c21440] transition-opacity duration-500 [transform:scaleX(0)]"
          />
        </div>
      </div>
    </div>
  );
}

/** ظهور حي متدرج عند دخول العنصر الشاشة أثناء السكرول. */
function Reveal({
  children,
  delay = 0,
  className = "",
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.1, rootMargin: "0px 0px -5% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: shown ? 1 : 0.3,
        transform: shown ? "none" : "translateY(30px) scale(0.985)",
        transition: `opacity 850ms ease ${delay}ms, transform 850ms cubic-bezier(0.22,1,0.36,1) ${delay}ms`,
        willChange: shown ? "auto" : "opacity, transform",
      }}
    >
      {children}
    </div>
  );
}

/** قسم منتج مميز واحد: مساحة واسعة، اسم ووصف وسعر وزر إضافة. */
const FEATURED_BG = [bgTable, bgServe, bgReserve];

function FeaturedSection({
  item,
  lang,
  qty,
  onAdd,
  flip = false,
  sauce = false,
  bgIndex = 0,
}: {
  item: MenuItem;
  lang: Lang;
  qty: number;
  onAdd: (item: MenuItem) => void;
  flip?: boolean;
  sauce?: boolean;
  bgIndex?: number;
}) {
  const t = STR[lang];
  const ref = useRef<HTMLElement | null>(null);
  const [poured, setPoured] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || !sauce) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setPoured(true);
          io.disconnect();
        }
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [sauce]);

  return (
    <section ref={ref} className="relative -mx-4 overflow-hidden px-4 py-16 sm:py-24">
      <img
        src={FEATURED_BG[bgIndex % FEATURED_BG.length]}
        alt=""
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div aria-hidden className="absolute inset-0 bg-[var(--bg)]/88" />
      <Reveal className="relative">
        <div
          className={`grid items-center gap-10 md:grid-cols-2 md:gap-16 ${
            flip ? "md:[direction:ltr]" : ""
          }`}
        >
          <div className="relative flex justify-center" dir={lang === "ar" ? "rtl" : "ltr"}>
            {sauce ? (
              <div
                aria-hidden
                className="pointer-events-none absolute left-1/2 top-[-72px] z-20 -translate-x-1/2"
              >
                <div
                  className="mx-auto w-[9px] rounded-full bg-gradient-to-b from-transparent via-[#5a2d16] to-[#331806]"
                  style={{
                    height: poured ? "104px" : "0px",
                    opacity: poured ? 1 : 0,
                    transition:
                      "height 1500ms cubic-bezier(0.22,1,0.36,1), opacity 600ms ease 1100ms",
                  }}
                />
              </div>
            ) : null}
            <div className="animate-drift transition-transform duration-500 hover:scale-[1.03]">
              <ProductVisual item={item} large lang={lang} />
            </div>
          </div>
          <div className="text-center md:text-start" dir={lang === "ar" ? "rtl" : "ltr"}>
            <p className="font-semibold text-[var(--accent)]">
              {categoryName(item.category, lang)}
            </p>
            <h3 className="font-display mt-2 text-5xl font-bold leading-tight">
              {itemName(item, lang)}
            </h3>
            <p className="mx-auto mt-4 max-w-md leading-8 text-[var(--dim)] md:mx-0">
              {itemDesc(item, lang)}
            </p>
            <div className="mt-7 flex items-center justify-center gap-4 md:justify-start">
              <span className="text-2xl font-bold text-[var(--accent)]">
                {item.priceHalalas !== null ? price(item.priceHalalas, lang) : t.askUs}
              </span>
              <AddButton item={item} qty={qty} onAdd={onAdd} lang={lang} />
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

/** حالة الدوام الحية بتوقيت الرياض: مفتوح من ٦ صباحاً إلى ٢ فجراً. */
function useOpenNow(): boolean {
  const compute = () => {
    const hour = Number(
      new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Riyadh",
        hour: "numeric",
        hourCycle: "h23",
      }).format(new Date()),
    );
    return hour >= 6 || hour < 2;
  };
  const [open, setOpen] = useState(compute);
  useEffect(() => {
    const id = window.setInterval(() => setOpen(compute()), 60000);
    return () => window.clearInterval(id);
  }, []);
  return open;
}

function HomeView({
  lang,
  menu,
  loading,
  cart,
  onAdd,
  onOrder,
  onReserve,
}: {
  lang: Lang;
  menu: MenuItem[];
  loading: boolean;
  cart: Cart;
  onAdd: (item: MenuItem) => void;
  onOrder: () => void;
  onReserve: () => void;
}) {
  const t = STR[lang];
  const available = menu.filter((item) => item.available);
  const spanish =
    available.find((item) => item.category.includes("باردة") && item.name.includes("سبانش")) ??
    available.find((item) => item.category.includes("باردة"));
  const noe = available.find((item) => item.name.includes("نوي"));
  const cheese = available.find((item) => item.name.includes("تشيز"));
  const featured = [spanish, noe, cheese].filter(
    (item): item is MenuItem => item !== undefined,
  );
  const cartCount = Object.values(cart).reduce((sum, n) => sum + n, 0);
  const openNow = useOpenNow();

  return (
    <div>
      <HeroScene lang={lang} />

      {/* مقدمة هادئة بعد مشهد السكب */}
      <section className="relative -mx-4 overflow-hidden py-16 text-center sm:py-24">
        <img src={bgCounter} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div aria-hidden className="absolute inset-0 bg-[var(--bg)]/86 backdrop-blur-[1px]" />
        <Reveal className="relative mx-auto max-w-2xl px-5">
          <img
            src={logoImg}
            alt={t.logoAlt}
            className="animate-float mx-auto h-16 w-16 rounded-2xl object-cover shadow ring-1 ring-[var(--border)]"
          />
          <h1 dir="ltr" className="font-brand mt-5 text-6xl sm:text-7xl">Welo</h1>
          <p className="mt-4 leading-8 text-[var(--dim)]">{t.heroText}</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={onOrder}
              className="btn-sheen rounded-full bg-[var(--accent)] px-8 py-4 text-lg font-bold text-[var(--on-accent)] shadow-lg transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl active:scale-95"
            >
              {t.orderNow}
            </button>
            <button
              type="button"
              onClick={onReserve}
              className="rounded-full border-2 border-[var(--accent)] px-8 py-4 text-lg font-bold text-[var(--accent)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[var(--surface-2)] active:scale-95"
            >
              {t.reserveYours}
            </button>
          </div>
          <div className="mt-8 flex flex-wrap justify-center gap-2.5 text-sm font-medium text-[var(--dim)]">
            {[
              {
                icon: (
                  <span className="relative flex h-2.5 w-2.5">
                    <span
                      className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-60 ${openNow ? "bg-emerald-500" : "bg-red-500"}`}
                    />
                    <span
                      className={`relative inline-flex h-2.5 w-2.5 rounded-full ${openNow ? "bg-emerald-600" : "bg-red-600"}`}
                    />
                  </span>
                ),
                text: openNow ? t.openNow : t.opensAt6,
              },
              { icon: <MapPin size={15} />, text: t.chipPlace },
              { icon: <Star size={15} />, text: t.chipRating },
              { icon: <Users size={15} />, text: t.chipTables },
            ].map((chip) => (
              <span
                key={chip.text}
                className="flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2"
              >
                <span className="text-[var(--accent)]">{chip.icon}</span>
                {chip.text}
              </span>
            ))}
          </div>
        </Reveal>
      </section>

      {/* شريط متحرك بهوية ويلو */}
      <div
        aria-hidden
        dir="ltr"
        className="group -mx-4 overflow-hidden border-y border-[var(--border)] bg-[var(--surface-2)]/70 py-3"
      >
        <div className="animate-marquee flex w-max items-center gap-8 pe-8 group-hover:[animation-play-state:paused]">
          {[...t.marquee, ...t.marquee].map((line, i) => (
            <span
              key={i}
              dir={lang === "ar" ? "rtl" : "ltr"}
              className="flex items-center gap-8 whitespace-nowrap font-semibold text-[var(--dim)]"
            >
              {line}
              <span className="h-2 w-2 rounded-full bg-[#c21440]" />
            </span>
          ))}
        </div>
      </div>

      {/* منتج مميز واحد في كل قسم */}
      <section className="border-t border-[var(--border)] pt-14">
        <Reveal>
          <p className="text-center font-semibold text-[var(--accent)]">{t.featuredKicker}</p>
          <h2 className="font-display mt-2 text-center text-4xl font-bold sm:text-5xl">
            {t.featuredTitle}
          </h2>
        </Reveal>
        {loading ? (
          <p className="py-16 text-center text-[var(--dim)]">{t.loadingMenu}</p>
        ) : (
          featured.map((item, index) => (
            <FeaturedSection
              key={item.id}
              item={item}
              lang={lang}
              qty={cart[item.id] ?? 0}
              onAdd={onAdd}
              flip={index % 2 === 1}
              sauce={item.name.includes("نوي")}
              bgIndex={index}
            />
          ))
        )}
      </section>

      <section className="relative -mx-4 overflow-hidden border-t border-[var(--border)] px-4 py-20 text-center">
        <img src={bgShelves} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div aria-hidden className="absolute inset-0 bg-[#14100d]/76" />
        <Reveal className="relative text-[#f7f1e3]">
          <h2 className="font-display text-4xl font-bold">{t.drinksTitle}</h2>
          <p className="mx-auto mt-3 max-w-xl leading-7 text-[#f3e9d2]">{t.drinksText}</p>
          <button
            type="button"
            onClick={onOrder}
            className="btn-sheen mt-7 rounded-full bg-[var(--accent)] px-8 py-4 text-lg font-bold text-[var(--on-accent)] shadow-lg transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl active:scale-95"
          >
            {cartCount > 0 ? t.completeOrder(cartCount) : t.seeMenu}
          </button>
        </Reveal>
      </section>
    </div>
  );
}

/** تتبع حي لحالة الطلب بعد إرساله: قبول الإدارة ووقت التحضير والجاهزية. */
function OrderTracking({ code, lang }: { code: string; lang: Lang }) {
  const status = useQuery({
    queryKey: ["orderStatus", code],
    queryFn: () => api.orderStatus({ code }),
    refetchInterval: 5000,
  });
  const data = status.data;
  const dineIn = data?.fulfillment === "dine_in";
  const steps =
    lang === "ar"
      ? ["وصل للإدارة", "تم القبول", "قيد التحضير", dineIn ? "جاهز" : "جاهز للاستلام"]
      : ["Received", "Accepted", "Preparing", "Ready"];
  const stepIndex =
    data?.status === "ready" || data?.status === "completed"
      ? 3
      : data?.status === "preparing"
        ? 2
        : data?.status === "accepted"
          ? 1
          : 0;
  if (data?.status === "rejected" || data?.status === "cancelled") {
    return (
      <div className="mx-auto mt-6 max-w-md rounded-3xl border border-red-300 bg-red-50 p-5 text-red-900 dark:border-red-800 dark:bg-red-950/50 dark:text-red-200">
        <p className="font-bold">
          {lang === "ar"
            ? data.status === "rejected" ? "نعتذر، تعذّر قبول الطلب" : "تم إلغاء الطلب"
            : data.status === "rejected" ? "Sorry, we could not accept this order" : "Order cancelled"}
        </p>
        {data.rejectReason ? <p className="mt-1 leading-7">{data.rejectReason}</p> : null}
      </div>
    );
  }
  return (
    <div className="mx-auto mt-6 max-w-md rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5">
      <div className="flex items-center justify-between" dir={lang === "ar" ? "rtl" : "ltr"}>
        {steps.map((label, i) => (
          <div key={label} className="flex flex-1 flex-col items-center gap-2 text-center">
            <span
              className={`flex h-9 w-9 items-center justify-center rounded-full font-bold transition-all duration-500 ${
                i <= stepIndex
                  ? "bg-[var(--accent)] text-[var(--on-accent)] shadow"
                  : "bg-[var(--surface-2)] text-[var(--dim)]"
              } ${i === stepIndex && stepIndex < 3 ? "animate-pulse" : ""}`}
            >
              {i < stepIndex ? <Check size={17} /> : i + 1}
            </span>
            <span className={`text-xs font-semibold ${i <= stepIndex ? "" : "text-[var(--dim)]"}`}>
              {label}
            </span>
          </div>
        ))}
      </div>
      {dineIn && data?.spotLabel ? (
        <p className="mt-4 rounded-2xl bg-emerald-50 px-4 py-3 font-bold text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200">
          {lang === "ar"
            ? `محلي — مكانك: ${data.spotLabel}، يوم ${data.date} الساعة ${timeLabel(data.time, lang)}`
            : `Dine-in — your seat: ${data.spotLabel}, on ${data.date} at ${timeLabel(data.time, lang)}`}
        </p>
      ) : null}
      <p className="mt-4 font-semibold text-[var(--accent)]">
        {data?.status === "ready"
          ? dineIn
            ? lang === "ar"
              ? `طلبك جاهز وسيُقدَّم لك في مكانك: ${data?.spotLabel ?? ""}`
              : `Your order is ready and will be served at your seat: ${data?.spotLabel ?? ""}`
            : lang === "ar" ? "طلبك جاهز، تفضّل للاستلام" : "Your order is ready for pickup"
          : data?.status === "completed"
            ? lang === "ar" ? "تم تسليم طلبك، بالعافية" : "Order collected — enjoy"
            : data?.prepMinutes
              ? lang === "ar"
                ? `وقت التحضير المتوقع ${data.prepMinutes} دقيقة`
                : `Estimated prep time ${data.prepMinutes} minutes`
              : lang === "ar"
                ? "بانتظار قبول الإدارة…"
                : "Waiting for our team to accept…"}
      </p>
    </div>
  );
}

/** تتبع حي لحالة الحجز: تأكيد الإدارة أو الرفض وسببه. */
function ReservationTracking({ code, lang }: { code: string; lang: Lang }) {
  const status = useQuery({
    queryKey: ["reservationStatus", code],
    queryFn: () => api.reservationStatus({ code }),
    refetchInterval: 5000,
  });
  const data = status.data;
  if (!data?.found) return null;
  if (data.status === "rejected" || data.status === "cancelled") {
    return (
      <div className="mx-auto mt-6 max-w-md rounded-3xl border border-red-300 bg-red-50 p-5 text-red-900 dark:border-red-800 dark:bg-red-950/50 dark:text-red-200">
        <p className="font-bold">
          {lang === "ar" ? "نعتذر، تعذّر تأكيد الحجز" : "Sorry, we could not confirm this booking"}
        </p>
        {data.rejectReason ? <p className="mt-1 leading-7">{data.rejectReason}</p> : null}
      </div>
    );
  }
  const confirmed = data.status === "confirmed" || data.status === "seated" || data.status === "completed";
  return (
    <div
      className={`mx-auto mt-6 max-w-md rounded-3xl border p-5 font-bold ${
        confirmed
          ? "border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200"
          : "border-[var(--border)] bg-[var(--surface)]"
      }`}
    >
      {confirmed
        ? lang === "ar"
          ? `تم تأكيد حجزك — ${data.spotLabel || `طاولة ${data.tableNo ?? ""}`} يوم ${data.date} الساعة ${timeLabel(data.time, lang)}`
          : `Booking confirmed — ${data.spotLabel || `table ${data.tableNo ?? ""}`} on ${data.date} at ${timeLabel(data.time, lang)}`
        : lang === "ar"
          ? "بانتظار تأكيد الإدارة…"
          : "Waiting for our team to confirm…"}
    </div>
  );
}

function MenuView({
  lang,
  menu,
  loading,
  cart,
  setCart,
}: {
  lang: Lang;
  menu: MenuItem[];
  loading: boolean;
  cart: Cart;
  setCart: (cart: Cart) => void;
}) {
  const t = STR[lang];
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [fulfillment, setFulfillment] = useState<"pickup" | "dine_in">("pickup");
  const [initialSlot] = useState(nextDineInSlot);
  const [dineDate, setDineDate] = useState(initialSlot.date);
  const [dineTime, setDineTime] = useState(initialSlot.time);
  const [dineGuests, setDineGuests] = useState(2);
  const [selectedSpot, setSelectedSpot] = useState<PlanSpot | null>(null);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState<{
    code: string; totalHalalas: number; spotLabel: string;
    date: string; time: string; guests: number | null; reservationCode: string;
  } | null>(null);
  const [activeCategory, setActiveCategory] = useState("");
  const [sheetItem, setSheetItem] = useState<MenuItem | null>(null);
  const [highlightId, setHighlightId] = useState<string | null>(null);

  const available = menu.filter((item) => item.available);
  const categories = useMemo(
    () => [...new Set(available.map((item) => item.category))],
    [available],
  );
  const cartLines = available
    .filter((item) => (cart[item.id] ?? 0) > 0 && item.priceHalalas !== null)
    .map((item) => ({ item, quantity: cart[item.id] ?? 0 }));
  const total = cartLines.reduce(
    (sum, line) => sum + (line.item.priceHalalas ?? 0) * line.quantity,
    0,
  );
  const count = cartLines.reduce((sum, line) => sum + line.quantity, 0);

  useEffect(() => {
    if (categories.length === 0) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveCategory(entry.target.id.replace("menu-", ""));
          }
        }
      },
      { rootMargin: "-30% 0px -55% 0px" },
    );
    for (const category of categories) {
      const el = document.getElementById(`menu-${category}`);
      if (el) io.observe(el);
    }
    return () => io.disconnect();
  }, [categories]);

  const jumpToItem = (match: (item: MenuItem) => boolean) => {
    const item = available.find(match);
    if (!item) return;
    document
      .getElementById(`item-${item.id}`)
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
    setHighlightId(item.id);
    window.setTimeout(() => setHighlightId(null), 2200);
  };
  const moods: { label: string; match: (item: MenuItem) => boolean }[] = [
    { label: t.moodSweet, match: (i) => i.name.includes("سبانش") && i.category.includes("باردة") },
    { label: t.moodFresh, match: (i) => i.name.includes("كركديه") },
    { label: t.moodStrong, match: (i) => i.name.includes("إسبريسو") },
    { label: t.moodDessert, match: (i) => i.name.includes("نوي") },
  ];

  const dineSpotsQuery = useQuery({
    queryKey: ["spots", dineDate, dineTime],
    queryFn: () => api.getSpots({ date: dineDate, time: dineTime }),
    enabled: fulfillment === "dine_in",
    refetchInterval: fulfillment === "dine_in" ? 15000 : false,
  });
  const dineSpots = (dineSpotsQuery.data?.spots ?? []).filter((spot) => spot.active);
  // إن صار المكان المختار محجوزاً أو أُوقف، نمسح الاختيار ليختار غيره
  useEffect(() => {
    if (!selectedSpot || !dineSpotsQuery.data) return;
    const current = dineSpots.find((spot) => spot.id === selectedSpot.id);
    if (!current || current.booked) setSelectedSpot(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dineSpotsQuery.data]);

  const order = useMutation({
    mutationFn: () =>
      api.placeOrder({
        customerName: name.trim(),
        phone: phone.trim(),
        fulfillment,
        notes: notes.trim(),
        spotId: fulfillment === "dine_in" ? selectedSpot?.id : undefined,
        date: fulfillment === "dine_in" ? dineDate : undefined,
        time: fulfillment === "dine_in" ? dineTime : undefined,
        guests: fulfillment === "dine_in" ? dineGuests : undefined,
        items: cartLines.map((line) => ({
          menuItemId: line.item.id,
          quantity: line.quantity,
        })),
      }),
    onSuccess: (result) => {
      setDone(result);
      setCart({});
      setError("");
      void queryClient.invalidateQueries({ queryKey: ["home"] });
    },
    onError: (err) => setError(lang === "ar" && err instanceof Error ? err.message : t.errOrder),
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    if (cartLines.length === 0) {
      setError(t.errPickItem);
      return;
    }
    if (!name.trim()) {
      setError(t.errName);
      return;
    }
    if (phone.trim().length < 9) {
      setError(t.errPhone);
      return;
    }
    if (fulfillment === "dine_in" && (!selectedSpot || selectedSpot.booked)) {
      setError(t.errSpot);
      document.getElementById("dine-in-spots")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setError("");
    order.mutate();
  }

  if (done) {
    return (
      <section className="mx-auto max-w-lg py-14 text-center">
        <CheckCircle2 size={48} className="mx-auto text-[var(--accent)]" />
        <h2 className="font-display mt-4 text-4xl font-bold">{t.orderDoneTitle}</h2>
        <p className="mt-3 leading-7 text-[var(--dim)]">
          {t.orderDone(done.code, price(done.totalHalalas, lang))}
        </p>
        {done.spotLabel ? (
          <p className="mx-auto mt-4 max-w-md rounded-3xl border border-emerald-300 bg-emerald-50 p-5 font-bold text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200">
            {lang === "ar"
              ? `طلبك محلي ومكانك محجوز معه: ${done.spotLabel}، يوم ${done.date} الساعة ${timeLabel(done.time, lang)}${done.guests ? `، ${done.guests} ${done.guests === 1 ? "ضيف" : "ضيوف"}` : ""}. اذكر رقم طلبك عند وصولك واجلس في مكانك.`
              : `Dine-in — your seat is reserved with your order: ${done.spotLabel}, on ${done.date} at ${timeLabel(done.time, lang)}${done.guests ? `, ${done.guests} guests` : ""}. Mention your order number on arrival and take your seat.`}
          </p>
        ) : null}
        <OrderTracking code={done.code} lang={lang} />
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <a
            href={WHATSAPP}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-2 rounded-full bg-[var(--accent)] px-6 py-3 font-semibold text-[var(--on-accent)]"
          >
            <MessageCircle size={18} /> {t.confirmWhatsappOrder}
          </a>
          <button
            type="button"
            onClick={() => setDone(null)}
            className="rounded-full border border-[var(--border)] px-6 py-3 font-semibold"
          >
            {t.newOrder}
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="py-8">
      <div className="relative -mx-4 overflow-hidden px-4 py-12 text-[#f7f1e3] sm:rounded-b-[2rem]">
        <img src={bgShelves} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-[#14100d]/72 via-[#14100d]/58 to-[#14100d]/84" />
        <div className="relative">
          <h2 className="font-display text-4xl font-bold sm:text-5xl">{t.menuTitle}</h2>
          <p className="mt-2 max-w-xl leading-7 text-[#f3e9d2]">{t.menuSub}</p>
        </div>
      </div>
      <div className="mt-4">
        <Steps items={t.orderSteps} />
      </div>

      {categories.length > 0 ? (
        <nav aria-label={t.menuTitle} className="sticky top-[65px] z-30 -mx-4 mt-6 border-b border-[var(--border)]/60 bg-[var(--bg)]/92 px-4 py-2.5 backdrop-blur">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-bold text-[var(--dim)]">{t.moodQ}</span>
            {moods.map((mood) => (
              <button
                key={mood.label}
                type="button"
                onClick={() => jumpToItem(mood.match)}
                className="rounded-full border border-[#c21440]/35 bg-[#c21440]/8 px-3.5 py-1.5 text-sm font-semibold text-[#c21440] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#c21440] hover:text-white active:scale-95 dark:text-[#ff8fab]"
              >
                {mood.label}
              </button>
            ))}
          </div>
          <div className="mt-2.5 flex gap-2">
            {categories.map((category) => (
              <button
                key={category}
                type="button"
                aria-current={activeCategory === category ? "true" : undefined}
                onClick={() =>
                  document
                    .getElementById(`menu-${category}`)
                    ?.scrollIntoView({ behavior: "smooth", block: "start" })
                }
                className={`rounded-full px-4 py-2 text-sm font-semibold transition-all duration-300 active:scale-95 ${
                  activeCategory === category
                    ? "bg-[var(--accent)] text-[var(--on-accent)] shadow"
                    : "border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--accent)]"
                }`}
              >
                {categoryName(category, lang)}
              </button>
            ))}
          </div>
        </nav>
      ) : null}

      {loading ? (
        <p className="py-10 text-[var(--dim)]">{t.loadingMenu}</p>
      ) : available.length === 0 ? (
        <p className="py-10 text-[var(--dim)]">{t.menuUpdating}</p>
      ) : (
        categories.map((category) => (
          <div key={category} id={`menu-${category}`} className="mt-8 scroll-mt-44">
            <h3 className="font-display text-3xl font-bold text-[var(--accent)]">{categoryName(category, lang)}</h3>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {available
                .filter((item) => item.category === category)
                .map((item, itemIndex) => {
                  const qty = cart[item.id] ?? 0;
                  const orderable = item.priceHalalas !== null;
                  return (
                    <Reveal key={item.id} delay={(itemIndex % 3) * 80} className="h-full">
                    <article
                      id={`item-${item.id}`}
                      className={`group h-full scroll-mt-48 overflow-hidden rounded-[2rem] border bg-[var(--surface)] transition-all duration-500 hover:-translate-y-1.5 hover:shadow-[0_18px_40px_rgba(60,35,10,0.14)] ${
                        highlightId === item.id
                          ? "border-[#c21440] shadow-[0_0_0_3px_rgba(194,20,64,0.35)]"
                          : "border-[var(--border)] hover:border-[var(--accent)]/60"
                      }`}
                    >
                      <div className="relative bg-gradient-to-b from-[var(--surface-2)] to-[var(--surface)] px-4 pt-4">
                        <div className="transition-transform duration-500 group-hover:scale-[1.04]">
                          <ProductVisual item={item} lang={lang} />
                        </div>
                        <button
                          type="button"
                          aria-label={`${itemName(item, lang)} — ${categoryName(item.category, lang)}`}
                          onClick={() => setSheetItem(item)}
                          className="absolute end-3 top-3 flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)]/90 text-lg font-bold text-[var(--accent)] shadow transition-all duration-300 hover:scale-110 active:scale-90"
                        >
                          +
                        </button>
                      </div>
                      <div className="flex items-start justify-between gap-3 p-4 pt-1">
                        <div>
                          <p className="text-lg font-bold">{itemName(item, lang)}</p>
                          {item.description ? (
                            <p
                              dir="auto"
                              className="mt-0.5 text-sm leading-6 text-[var(--dim)]"
                            >
                              {itemDesc(item, lang)}
                            </p>
                          ) : null}
                          <p className="mt-1.5">
                            <span className="inline-block rounded-full bg-[var(--surface-2)] px-3.5 py-1 font-bold text-[var(--accent)]">
                              {orderable ? price(item.priceHalalas ?? 0, lang) : t.askUs}
                            </span>
                          </p>
                        </div>
                        {orderable ? (
                          qty === 0 ? (
                            <button
                              type="button"
                              aria-label={`${t.add} ${itemName(item, lang)} (${categoryName(item.category, lang)})`}
                              onClick={() => setCart({ ...cart, [item.id]: 1 })}
                              className="btn-sheen mt-1 flex shrink-0 items-center gap-1 rounded-full bg-[var(--accent)] px-4 py-2.5 font-semibold text-[var(--on-accent)] shadow transition-all duration-300 hover:-translate-y-0.5 active:scale-90"
                            >
                              <Plus size={18} /> {t.add}
                            </button>
                          ) : (
                            <div className="mt-1 flex shrink-0 items-center gap-2">
                              <button
                                type="button"
                                aria-label={`− ${itemName(item, lang)} (${categoryName(item.category, lang)})`}
                                onClick={() =>
                                  setCart({ ...cart, [item.id]: Math.max(0, qty - 1) })
                                }
                                className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border)] transition active:scale-90"
                              >
                                <Minus size={18} />
                              </button>
                              <span
                                key={qty}
                                aria-label={`${itemName(item, lang)} × ${qty}`}
                                className="animate-pop min-w-6 text-center font-bold"
                              >
                                {qty}
                              </span>
                              <button
                                type="button"
                                aria-label={`+ ${itemName(item, lang)} (${categoryName(item.category, lang)})`}
                                onClick={() =>
                                  setCart({ ...cart, [item.id]: Math.min(20, qty + 1) })
                                }
                                className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--on-accent)] shadow transition active:scale-90"
                              >
                                <Plus size={18} />
                              </button>
                            </div>
                          )
                        ) : null}
                      </div>
                    </article>
                    </Reveal>
                  );
                })}
            </div>
          </div>
        ))
      )}

      <form
        id="checkout"
        onSubmit={submit}
        className="mt-10 scroll-mt-24 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5"
      >
        <h3 className="font-display text-2xl font-bold">{t.checkout}</h3>
        <p className="mt-3 flex items-center gap-2 rounded-2xl bg-[var(--surface-2)] px-4 py-3 font-bold text-[var(--accent)]">
          <ShoppingBag size={19} /> {t.payOnPickup}
          <span className="text-sm font-medium text-[var(--dim)]">{t.payNote}</span>
        </p>
        {cartLines.length > 0 ? (
          <ul className="mt-3 space-y-1 text-sm">
            {cartLines.map((line) => (
              <li key={line.item.id} className="flex justify-between">
                <span>
                  {itemName(line.item, lang)} ({categoryName(line.item.category, lang)}) × {line.quantity}
                </span>
                <span>{price((line.item.priceHalalas ?? 0) * line.quantity, lang)}</span>
              </li>
            ))}
            <li className="flex justify-between border-t border-[var(--border)] pt-2 font-bold">
              <span>{t.totalPay}</span>
              <span>{price(total, lang)}</span>
            </li>
          </ul>
        ) : (
          <p className="mt-2 text-sm text-[var(--dim)]">{t.emptyCart}</p>
        )}

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Field label={t.name}>
            <input
              maxLength={60} required
              aria-label={t.name}
              className={inputCls}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t.namePh}
            />
          </Field>
          <Field label={t.phone}>
            <input
              maxLength={15} required
              aria-label={t.phone}
              className={inputCls}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="05xxxxxxxx"
              inputMode="tel"
              dir="ltr"
            />
          </Field>
        </div>

        <fieldset className="mt-4">
          <legend className={labelCls}>{t.fulfillment}</legend>
          <div className="flex gap-2">
            {(
              [
                { key: "pickup", label: t.pickup },
                { key: "dine_in", label: t.dineIn },
              ] as const
            ).map((option) => (
              <button
                key={option.key}
                type="button"
                aria-pressed={fulfillment === option.key}
                onClick={() => setFulfillment(option.key)}
                className={`flex-1 rounded-full px-4 py-2.5 font-medium transition-all duration-300 active:scale-95 ${
                  fulfillment === option.key
                    ? "bg-[var(--accent)] text-[var(--on-accent)]"
                    : "border border-[var(--border)] text-[var(--dim)]"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </fieldset>

        {fulfillment === "dine_in" ? (
          <div id="dine-in-spots" className="mt-5 rounded-3xl border border-[var(--border)] bg-[var(--surface-2)]/50 p-4">
            <h4 className="font-display text-xl font-bold">{t.dineInTitle}</h4>
            <p className="mt-1 text-sm leading-6 text-[var(--dim)]">{t.dineInSub}</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <Field label={t.date}>
                <input
                  aria-label={t.date}
                  type="date"
                  className={inputCls}
                  value={dineDate}
                  min={riyadhToday()}
                  onChange={(e) => setDineDate(e.target.value)}
                />
              </Field>
              <Field label={t.time}>
                <select
                  aria-label={t.time}
                  className={inputCls}
                  value={dineTime}
                  onChange={(e) => setDineTime(e.target.value)}
                >
                  {TIME_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {timeLabel(slot, lang)}
                    </option>
                  ))}
                </select>
              </Field>
              <div>
                <span className={labelCls}>{t.guests}</span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    aria-label="−"
                    onClick={() => setDineGuests(Math.max(1, dineGuests - 1))}
                    className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)]"
                  >
                    <Minus size={18} />
                  </button>
                  <span aria-label={t.guests} className="min-w-8 text-center text-lg font-bold">
                    {dineGuests}
                  </span>
                  <button
                    type="button"
                    aria-label="+"
                    onClick={() => setDineGuests(Math.min(20, dineGuests + 1))}
                    className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--on-accent)]"
                  >
                    <Plus size={18} />
                  </button>
                </div>
              </div>
            </div>
            {dineSpotsQuery.isLoading ? (
              <p className="mt-4 text-[var(--dim)]">{t.loadingSpots}</p>
            ) : dineSpots.length === 0 ? (
              <p className="mt-4 font-semibold text-red-700 dark:text-red-400">{t.noSpots}</p>
            ) : (
              <>
                <div className="mt-4">
                  <FloorPlan
                    spots={dineSpots}
                    selectedId={selectedSpot?.id ?? null}
                    lang={lang}
                    onSelect={(spot) => {
                      setSelectedSpot(spot);
                      setDineGuests((g) => Math.min(Math.max(g, 1), Math.max(spot.capacity, 1)));
                      setError("");
                    }}
                  />
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] font-semibold text-[var(--dim)]">
                  <span className="flex items-center gap-1.5">
                    <span aria-hidden className="h-3 w-3 rounded-full bg-[#4d7c0f] ring-2 ring-white" />
                    {t.spotFree}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span aria-hidden className="h-3 w-3 rounded-full bg-[#b91c1c] ring-2 ring-white" />
                    {t.spotTaken}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span aria-hidden className="h-3 w-3 rounded-full bg-[#d97706] ring-2 ring-white" />
                    {t.spotYours}
                  </span>
                  <span>{lang === "ar" ? "الجلسات الخارجية مفتوحة للجميع دون حجز" : "Outdoor seating is open to everyone, no booking"}</span>
                  {selectedSpot ? (
                    <span className="ms-auto rounded-full bg-[var(--accent)] px-3.5 py-1.5 font-bold text-[var(--on-accent)]">
                      {selectedSpot.label} · {lang === "ar" ? `يسع ${selectedSpot.capacity}` : `seats ${selectedSpot.capacity}`}
                    </span>
                  ) : null}
                </div>
                <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label={lang === "ar" ? "أماكن الجلوس" : "Seating spots"}>
                  {dineSpots.map((spot) => {
                    const selected = selectedSpot?.id === spot.id;
                    return (
                      <button
                        key={spot.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        aria-label={`${spot.label}${spot.booked ? ` — ${t.spotTaken}` : ""}`}
                        disabled={spot.booked}
                        onClick={() => {
                          setSelectedSpot(spot);
                          setError("");
                        }}
                        className={`rounded-full border-2 px-3.5 py-2 text-sm font-bold transition-all duration-300 active:scale-95 ${
                          selected
                            ? "animate-pop border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)] shadow"
                            : spot.booked
                              ? "cursor-not-allowed border-[var(--border)] bg-[var(--surface-2)] text-[var(--dim)] line-through opacity-60"
                              : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--accent)]"
                        }`}
                      >
                        {spot.label} · {lang === "ar" ? `يسع ${spot.capacity}` : `seats ${spot.capacity}`}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        ) : null}

        <div className="mt-4">
          <Field label={t.notes}>
            <input
              maxLength={300}
              aria-label={t.notes}
              className={inputCls}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t.orderNotesPh}
            />
          </Field>
        </div>

        {error ? (
          <p role="alert" className="mt-3 text-sm text-red-700 dark:text-red-400">
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={order.isPending}
          className="btn-sheen mt-5 w-full rounded-full bg-[var(--accent)] px-6 py-3.5 font-bold text-[var(--on-accent)] shadow transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg active:scale-[0.98] disabled:opacity-60"
        >
          {order.isPending
            ? t.sending
            : count > 0
              ? `${t.sendOrder} — ${price(total, lang)}`
              : t.sendOrder}
        </button>
      </form>

      {count > 0 ? (
        <div key={count} className="animate-pop fixed inset-x-4 bottom-safe-offset-24 z-40 mx-auto max-w-xl sm:bottom-6">
          <button
            type="button"
            onClick={() =>
              document.getElementById("checkout")?.scrollIntoView({ behavior: "smooth" })
            }
            className="flex w-full items-center justify-between rounded-full bg-[var(--deep)] px-6 py-4 font-bold text-[#f7f1e3] shadow-lg"
          >
            <span className="flex items-center gap-2">
              <ShoppingBag size={20} /> {t.cartBar(count)}
            </span>
            <span>{price(total, lang)} — {t.checkoutBtn}</span>
          </button>
        </div>
      ) : null}

      {sheetItem ? (
        <ProductSheet
          item={sheetItem}
          lang={lang}
          qty={cart[sheetItem.id] ?? 0}
          onClose={() => setSheetItem(null)}
          onSetQty={(qty) => setCart({ ...cart, [sheetItem.id]: qty })}
        />
      ) : null}
    </section>
  );
}

/** ورقة منتج تنزلق من تحت: دوران كبير، وصف، سعر، وكمية. */
function ProductSheet({
  item,
  lang,
  qty,
  onClose,
  onSetQty,
}: {
  item: MenuItem;
  lang: Lang;
  qty: number;
  onClose: () => void;
  onSetQty: (qty: number) => void;
}) {
  const t = STR[lang];
  const panelRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{ y: number; dy: number } | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" role="dialog" aria-modal="true" aria-label={itemName(item, lang)}>
      <button
        type="button"
        aria-label={`${t.close} ${itemName(item, lang)}`}
        onClick={onClose}
        className="animate-veil-in absolute inset-0 bg-black/55 backdrop-blur-[2px]"
      />
      <div
        ref={panelRef}
        className="animate-sheet-up relative max-h-[92svh] w-full max-w-lg overflow-y-auto rounded-t-[2.2rem] bg-[var(--surface)] px-6 pb-safe pt-3 shadow-2xl"
      >
        <div
          aria-label={t.dragSheet}
          className="mx-auto flex w-full cursor-grab touch-none justify-center py-2 active:cursor-grabbing"
          onPointerDown={(e) => {
            dragRef.current = { y: e.clientY, dy: 0 };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            const drag = dragRef.current;
            const panel = panelRef.current;
            if (!drag || !panel) return;
            drag.dy = Math.max(0, e.clientY - drag.y);
            panel.style.transform = `translateY(${drag.dy}px)`;
          }}
          onPointerUp={() => {
            const drag = dragRef.current;
            const panel = panelRef.current;
            dragRef.current = null;
            if (drag && drag.dy > 110) {
              onClose();
            } else if (panel) {
              panel.style.transition = "transform 350ms cubic-bezier(0.22,1,0.36,1)";
              panel.style.transform = "translateY(0)";
              window.setTimeout(() => {
                panel.style.transition = "";
              }, 360);
            }
          }}
        >
          <span aria-hidden className="h-1.5 w-12 rounded-full bg-[var(--border)]" />
        </div>
        <button
          type="button"
          aria-label={t.close}
          onClick={onClose}
          className="absolute end-4 top-4 flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] shadow transition-all duration-300 hover:rotate-90 hover:border-[var(--accent)] active:scale-90"
        >
          <X size={19} />
        </button>
        <div className="flex justify-center bg-gradient-to-b from-[var(--surface-2)] to-transparent px-4 pb-2 pt-2">
          <div className="animate-drift">
            <ProductVisual item={item} large lang={lang} />
          </div>
        </div>
        <p className="text-center font-semibold text-[var(--accent)]">
          {categoryName(item.category, lang)}
        </p>
        <h3 className="font-display mt-1 text-center text-4xl font-bold">
          {itemName(item, lang)}
        </h3>
        <p dir="auto" className="mx-auto mt-2 max-w-sm text-center leading-7 text-[var(--dim)]">
          {itemDesc(item, lang)}
        </p>
        <p className="mt-2 text-center text-sm text-[var(--dim)]">{t.sheetNote}</p>
        <div className="mt-6 flex items-center justify-between gap-4 pb-6">
          <span className="text-2xl font-bold text-[var(--accent)]">
            {item.priceHalalas !== null ? price(item.priceHalalas, lang) : t.askUs}
          </span>
          {item.priceHalalas !== null ? (
            qty === 0 ? (
              <button
                type="button"
                aria-label={`${t.add} ${itemName(item, lang)}`}
                onClick={() => onSetQty(1)}
                className="btn-sheen flex items-center gap-1 rounded-full bg-[var(--accent)] px-6 py-3 font-bold text-[var(--on-accent)] shadow transition-all duration-300 hover:-translate-y-0.5 active:scale-90"
              >
                <Plus size={18} /> {t.add}
              </button>
            ) : (
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  aria-label={`− ${itemName(item, lang)}`}
                  onClick={() => onSetQty(Math.max(0, qty - 1))}
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border)] transition active:scale-90"
                >
                  <Minus size={18} />
                </button>
                <span key={qty} className="animate-pop min-w-8 text-center text-lg font-bold">
                  {qty}
                </span>
                <button
                  type="button"
                  aria-label={`+ ${itemName(item, lang)}`}
                  onClick={() => onSetQty(Math.min(20, qty + 1))}
                  className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--on-accent)] shadow transition active:scale-90"
                >
                  <Plus size={18} />
                </button>
              </div>
            )
          ) : null}
        </div>
      </div>
    </div>
  );
}

function ReserveView({ lang }: { lang: Lang }) {
  const t = STR[lang];
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [date, setDate] = useState(todayLocal());
  const [time, setTime] = useState("20:00");
  const [guests, setGuests] = useState(2);
  const [tableNo, setTableNo] = useState(1);
  const [selectedSpot, setSelectedSpot] = useState<PlanSpot | null>(null);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [doneCode, setDoneCode] = useState<string | null>(null);

  const bookedQuery = useQuery({
    queryKey: ["bookedTables", date, time],
    queryFn: () => api.getBookedTables({ date, time }),
  });
  const booked = bookedQuery.data?.booked ?? [];
  const spotsQuery = useQuery({
    queryKey: ["spots", date, time],
    queryFn: () => api.getSpots({ date, time }),
    refetchInterval: 15000,
  });
  const spots = spotsQuery.data?.spots ?? [];
  const activeSpots = spots.filter((spot) => spot.active);
  useEffect(() => {
    if (activeSpots.length === 0) return;
    const current = selectedSpot ? activeSpots.find((spot) => spot.id === selectedSpot.id) : undefined;
    if (!current || current.booked) {
      const free = activeSpots.find((spot) => !spot.booked);
      if (free) setSelectedSpot(free);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spotsQuery.data]);
  useEffect(() => {
    if (booked.includes(tableNo)) {
      const free = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].find((n) => !booked.includes(n));
      if (free) setTableNo(free);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bookedQuery.data]);

  const reserve = useMutation({
    mutationFn: () =>
      api.createReservation({
        customerName: name.trim(),
        phone: phone.trim(),
        date,
        time,
        guests,
        tableNo: activeSpots.length > 0 ? undefined : tableNo,
        spotId: activeSpots.length > 0 ? selectedSpot?.id : undefined,
        notes: notes.trim(),
      }),
    onSuccess: (result) => {
      setDoneCode(result.code);
      setError("");
      void queryClient.invalidateQueries({ queryKey: ["home"] });
    },
    onError: (err) => setError(lang === "ar" && err instanceof Error ? err.message : t.errReserve),
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) return setError(t.errReserveName);
    if (phone.trim().length < 9) return setError(t.errPhone);
    if (!date) return setError(t.errDate);
    if (activeSpots.length > 0 && !selectedSpot) {
      return setError(lang === "ar" ? "اختر مكانك من نموذج المكان أولاً" : "Choose your spot on the model first");
    }
    setError("");
    reserve.mutate();
  }

  if (doneCode) {
    return (
      <section className="mx-auto max-w-lg py-14 text-center">
        <CalendarCheck size={48} className="mx-auto text-[var(--accent)]" />
        <h2 className="font-display mt-4 text-4xl font-bold">{t.reserveDoneTitle}</h2>
        <p className="mt-3 leading-7 text-[var(--dim)]">
          {selectedSpot
            ? lang === "ar"
              ? `رقم الحجز ${doneCode} — ${selectedSpot.label}، ${guests} ${guests === 1 ? "ضيف" : "ضيوف"}، يوم ${date} الساعة ${timeLabel(time, lang)}. طلبك وصل للإدارة وحالتك تحت تتحدث لحظياً، واحفظ الرقم واذكره عند وصولك.`
              : `Booking ${doneCode} — ${selectedSpot.label}, ${guests} guests, on ${date} at ${timeLabel(time, lang)}. Your request reached the team; live status is below.`
            : t.reserveDone(doneCode, tableNo, guests, date, timeLabel(time, lang))}
        </p>
        <ReservationTracking code={doneCode} lang={lang} />
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <a
            href={WHATSAPP}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-2 rounded-full bg-[var(--accent)] px-6 py-3 font-semibold text-[var(--on-accent)]"
          >
            <MessageCircle size={18} /> {t.confirmWhatsappReserve}
          </a>
          <button
            type="button"
            onClick={() => setDoneCode(null)}
            className="rounded-full border border-[var(--border)] px-6 py-3 font-semibold"
          >
            {t.anotherReserve}
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-4xl py-8">
      <div className="relative -mx-4 overflow-hidden px-4 py-12 text-[#f7f1e3] sm:mx-0 sm:rounded-[2rem]">
        <img src={bgReserve} alt="" className="absolute inset-0 h-full w-full object-cover object-[center_58%]" />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-[#14100d]/70 via-[#14100d]/55 to-[#14100d]/84" />
        <div className="relative">
          <h2 className="font-display text-4xl font-bold sm:text-5xl">{t.reserveTitle}</h2>
          <p className="mt-2 max-w-xl leading-7 text-[#f3e9d2]">{t.reserveSub}</p>
        </div>
      </div>
      <div className="mt-4">
        <Steps items={t.reserveSteps} />
      </div>

      <form
        onSubmit={submit}
        className="mt-6 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t.name}>
            <input
              maxLength={60} required
              aria-label={t.name}
              className={inputCls}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t.namePh}
            />
          </Field>
          <Field label={t.phone}>
            <input
              maxLength={15} required
              aria-label={t.phone}
              className={inputCls}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="05xxxxxxxx"
              inputMode="tel"
              dir="ltr"
            />
          </Field>
          <Field label={t.date}>
            <input
              aria-label={t.date}
              type="date"
              className={inputCls}
              value={date}
              min={todayLocal()}
              onChange={(e) => setDate(e.target.value)}
            />
          </Field>
          <Field label={t.time}>
            <select
              aria-label={t.time}
              className={inputCls}
              value={time}
              onChange={(e) => setTime(e.target.value)}
            >
              {TIME_SLOTS.map((slot) => (
                <option key={slot} value={slot}>
                  {timeLabel(slot, lang)}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <span className={labelCls}>{t.guests}</span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label="−"
                onClick={() => setGuests(Math.max(1, guests - 1))}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border)]"
              >
                <Minus size={18} />
              </button>
              <span aria-label={t.guests} className="min-w-8 text-center text-lg font-bold">
                {guests}
              </span>
              <button
                type="button"
                aria-label="+"
                onClick={() => setGuests(Math.min(20, guests + 1))}
                className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--on-accent)]"
              >
                <Plus size={18} />
              </button>
            </div>
          </div>
        </div>

        <fieldset className="mt-6">
          <legend className={labelCls}>
            {lang === "ar" ? "اختر مكانك من نموذج المكان" : "Choose your spot on the model"}
          </legend>
          {activeSpots.length > 0 ? (
            <>
              <FloorPlan
                spots={activeSpots}
                selectedId={selectedSpot?.id ?? null}
                lang={lang}
                onSelect={(spot) => {
                  setSelectedSpot(spot);
                  setGuests((g) => Math.min(Math.max(g, 1), Math.max(spot.capacity, 1)));
                  setError("");
                }}
              />
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] font-semibold text-[var(--dim)]">
                <span className="flex items-center gap-1.5">
                  <span aria-hidden className="h-3 w-3 rounded-full bg-[#4d7c0f] ring-2 ring-white" />
                  {lang === "ar" ? "متاح" : "Available"}
                </span>
                <span className="flex items-center gap-1.5">
                  <span aria-hidden className="h-3 w-3 rounded-full bg-[#b91c1c] ring-2 ring-white" />
                  {lang === "ar" ? "محجوز في هذا الوقت" : "Booked at this time"}
                </span>
                <span className="flex items-center gap-1.5">
                  <span aria-hidden className="h-3 w-3 rounded-full bg-[#d97706] ring-2 ring-white" />
                  {lang === "ar" ? "اختيارك" : "Your choice"}
                </span>
                <span>{lang === "ar" ? "الجلسات الخارجية مفتوحة للجميع دون حجز" : "Outdoor seating is open to everyone, no booking"}</span>
                {selectedSpot ? (
                  <span className="ms-auto rounded-full bg-[var(--accent)] px-3.5 py-1.5 font-bold text-[var(--on-accent)]">
                    {selectedSpot.label} · {lang === "ar" ? `يسع ${selectedSpot.capacity}` : `seats ${selectedSpot.capacity}`}
                  </span>
                ) : null}
              </div>
              <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label={lang === "ar" ? "أماكن الحجز" : "Reservable spots"}>
                {activeSpots.map((spot) => {
                  const selected = selectedSpot?.id === spot.id;
                  return (
                    <button
                      key={spot.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      aria-label={`${spot.label}${spot.booked ? (lang === "ar" ? " — محجوز" : " — booked") : ""}`}
                      disabled={spot.booked}
                      onClick={() => setSelectedSpot(spot)}
                      className={`rounded-full border-2 px-3.5 py-2 text-sm font-bold transition-all duration-300 active:scale-95 ${
                        selected
                          ? "animate-pop border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)] shadow"
                          : spot.booked
                            ? "cursor-not-allowed border-[var(--border)] bg-[var(--surface-2)] text-[var(--dim)] line-through opacity-60"
                            : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--accent)]"
                      }`}
                    >
                      {spot.label} · {lang === "ar" ? `يسع ${spot.capacity}` : `seats ${spot.capacity}`}
                    </button>
                  );
                })}
              </div>
              <div className="mt-5 grid grid-cols-3 gap-2.5">
                {[
                  { src: placeBench, alt: lang === "ar" ? "البنش الأسود الطويل والمقاعد الدائرية في Welo" : "The long black bench and round stools at Welo" },
                  { src: placeBack, alt: lang === "ar" ? "الكنب الكريمي والكراسي الزيتونية في Welo" : "Cream sofa and olive chairs at Welo" },
                  { src: placeWindow, alt: lang === "ar" ? "كراسي بار النافذة والواجهة الزجاجية في Welo" : "Window bar chairs and glass facade at Welo" },
                ].map((photo) => (
                  <img
                    key={photo.alt}
                    src={photo.src}
                    alt={photo.alt}
                    loading="lazy"
                    className="aspect-[3/4] w-full rounded-2xl object-cover shadow"
                  />
                ))}
              </div>
              <p className="mt-2 text-center text-[13px] text-[var(--dim)]">
                {lang === "ar" ? "صور حقيقية من المكان — النموذج مستنتج منها" : "Real photos of the place — the model is drawn from them"}
              </p>
            </>
          ) : (
            <div className="grid grid-cols-5 gap-2.5" role="radiogroup" aria-label={t.chooseTable}>
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => {
                const isBooked = booked.includes(n);
                const selected = tableNo === n;
                return (
                  <button
                    key={n}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    aria-label={`${t.table} ${n}${isBooked ? ` — ${t.booked}` : ""}`}
                    disabled={isBooked}
                    onClick={() => setTableNo(n)}
                    className={`flex flex-col items-center gap-1 rounded-2xl border-2 px-2 py-3 font-bold transition-all duration-300 active:scale-90 ${
                      selected
                        ? "animate-pop scale-[1.05] border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)] shadow-lg"
                        : isBooked
                          ? "cursor-not-allowed border-[var(--border)] bg-[var(--surface-2)] text-[var(--dim)] line-through opacity-60"
                          : "border-[var(--border)] bg-[var(--surface)] hover:-translate-y-0.5 hover:border-[var(--accent)] hover:shadow"
                    }`}
                  >
                    <span className="text-sm">{t.table} {n}</span>
                    {isBooked ? <span className="text-[11px] font-medium no-underline">{t.booked}</span> : null}
                  </button>
                );
              })}
            </div>
          )}
        </fieldset>
        <div className="mt-4">
          <Field label={t.notes}>
            <input
              maxLength={300}
              aria-label={t.notes}
              className={inputCls}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t.reserveNotesPh}
            />
          </Field>
        </div>

        {error ? (
          <p role="alert" className="mt-3 text-sm text-red-700 dark:text-red-400">
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={reserve.isPending}
          className="btn-sheen mt-5 w-full rounded-full bg-[var(--accent)] px-6 py-3.5 font-bold text-[var(--on-accent)] shadow transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg active:scale-[0.98] disabled:opacity-60"
        >
          {reserve.isPending ? t.reserving : t.confirmReserve}
        </button>
      </form>
    </section>
  );
}


/** صفحة التواصل المستقلة: زيارتنا، فيلم ويلو، وروابط تواصلنا. */
function ContactView({ lang }: { lang: Lang }) {
  const t = STR[lang];
  return (
    <div className="py-10">
      <section className="relative overflow-hidden rounded-[2rem] text-[#f7f1e3]">
        <img
          src={visitImg}
          alt=""
          className="absolute inset-0 h-full w-full object-cover object-[50%_35%]"
        />
        <div aria-hidden className="absolute inset-0 bg-[#14100d]/72" />
        <div className="relative p-6 sm:p-10">
          <h2 className="font-display text-4xl font-bold">{t.visitTitle}</h2>
          <p className="mt-3 max-w-xl leading-8 text-[#f3e9d2]">{t.visitText}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <a
              href={MAPS}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-2 rounded-full bg-[#f0c75e] px-6 py-3.5 font-bold text-[#241a05] shadow transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl active:scale-95"
            >
              <MapPin size={18} /> {t.maps}
            </a>
            <a
              href={WHATSAPP}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-2 rounded-full border border-[#f0c75e]/70 bg-[#14100d]/50 px-6 py-3.5 font-bold backdrop-blur"
            >
              <MessageCircle size={18} /> {t.whatsapp}
            </a>
            <a
              href={PHONE_TEL}
              className="flex items-center gap-2 rounded-full border border-[#f0c75e]/70 bg-[#14100d]/50 px-6 py-3.5 font-bold backdrop-blur"
            >
              <Phone size={18} /> <span dir="ltr">{PHONE_DISPLAY}</span>
            </a>
          </div>
        </div>
      </section>

      <section className="relative -mx-4 mt-10 overflow-hidden px-4 py-16 text-center text-[#f7f1e3]">
        <img src={bgNight} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div aria-hidden className="absolute inset-0 bg-[#14100d]/78" />
        <Reveal className="relative">
          <h2 className="font-display text-4xl font-bold">{t.filmTitle}</h2>
          <p className="mx-auto mb-10 mt-3 max-w-md leading-7 text-[#f3e9d2]">
            {t.filmSub}
          </p>
          <MainVideo lang={lang} />
        </Reveal>
      </section>

      <ContactFooter lang={lang} />
    </div>
  );
}
