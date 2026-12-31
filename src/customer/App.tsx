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
import { useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowUp,
  Check,
  CheckCircle2, ClipboardList, Coffee,
  Crown,
  Download,
  Home,
  Instagram,
  Loader2,
  MapPin,
  MessageCircle,
  Minus,
  Moon,
  Music2,
  Phone,
  Play,
  Plus,
  ShoppingBag,
  Sparkles,
  Star,
  Sun,
  Trash2,
  User,
  Users,
  Volume2,
  VolumeX,
  X
} from "lucide-react";
import { api } from "../shared/customerApi";
import { seatsText, spotCode, type CustomerProfile, type MenuItem } from "../shared/types";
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
import { Price, RiyalSymbol } from "../shared/Riyal";
import { QrCodeSvg, SITE_URL, downloadQrSvg } from "../shared/QrCode";


type View = "home" | "menu" | "orders" | "account" | "contact";
type Cart = Record<string, number>;

const PHONE_DISPLAY = "+966 53 741 6886";
const PHONE_TEL = "tel:+966537416886";
const WHATSAPP = "https://wa.me/message/S2BSNGE7QD24D1";
const INSTAGRAM = "https://www.instagram.com/welocafe";
const TIKTOK = "https://www.tiktok.com/@welocafe";
const MAPS = "https://maps.app.goo.gl/DxWmz3ShYdynwHrq5?g_st=ic";
const LOYALTY = "https://loyalty.is/pmmoma";
const ENTRY_CHOICE_KEY = "welo-entry-choice-v1";
/* ------------------------- عربي / English ------------------------- */

type Lang = "ar" | "en";

const STR = {
  ar: {
    home: "الرئيسية", order: "اطلب", call: "اتصال", contact: "تواصل",
    scrollHint: "مرّر واكتشف Welo", featuredKicker: "مختارات Welo", featuredTitle: "منتجاتنا المميزة",
    filmTitle: "فيلم Welo", filmSub: "نرحّب فيك من ٦ الصباح — شوف أجواء الكافيه بنفسك.",
    heroTitle: "Welo", heroSlogan1: "مكان يبدأ بالترحيب،", heroSlogan2: "ويستمر بالمحبة",
    heroText: "قهوة مختصة وحلا يُحضّر في مطبخنا، في حي قرطبة ببريدة. كنا نودّعكم الساعة ٢ الليل، والحين نرحّب فيك من ٦ الصباح — صباحك يبدأ بترحيبة، وكوبك الأبيض بشعار Welo يجهز على صينية حمراء وعبّاد شمس.",
    orderNow: "اطلب الآن", dineInCta: "اطلب محلي واختر مكانك",
    chipHours: "يومياً ٦ صباحاً – ٢ فجراً", chipPlace: "حي قرطبة، بريدة",
    chipRating: "3.9 من 161 تقييم", chipTables: "اختر مكانك من نموذج المكان",
    from6am: "من ٦ الصباح", qurtuba: "حي قرطبة",
    marquee: ["نرحّب فيك من ٦ الصباح", "حي قرطبة — بريدة", "قهوة اليوم ١١ ر.س", "نوي ٢٧ ر.س", "بيكان كيك ٢٦ ر.س", "كركديه ١٨ ر.س", "اختر مكانك من نموذج المكان", "حتى ٢ الفجر"],
    kitchenKicker: "من مطبخ Welo", dessertsTitle: "حلوياتنا كما تصلك",
    dessertsText: "خمسة حلويات تُحضّر في مطبخ Welo وتُقدَّم على صحنها الكريمي، بصورها الواقعية كما تصل طاولتك. كل حلا بصورته الواضحة وبسعره الرسمي تحته.",
    loadingDesserts: "نجهّز الحلويات…", add: "أضف", askUs: "اسألنا عنه", soldOut: "نفذت الكمية", soldOutCart: "نفذت كميته — احذفه من السلّة عشان تكمل طلبك",
    drinksKicker: "منيو المشروبات كاملاً", drinksTitle: "كوب Welo، وكل الأسعار",
    drinksText: "كل مشروباتنا تُقدَّم في كوب Welo الأبيض الطبيعي بشعاره الأسود على الصينية الحمراء، كما في صورته الرسمية الواضحة. الأسعار رسمية، أضف ما يعجبك مباشرة.",
    cupTitle: "كوب Welo الأبيض", cupSub: "قهوتك تُقدَّم فيه على الصينية الحمراء",
    seeMenu: "شوف المنيو كاملاً واطلب", completeOrder: (n: number) => `أكمل طلبك — في سلّتك ${n}`,
    howOrder: "كيف تطلب من Welo؟", startOrder: "ابدأ طلبك",
    visitTitle: "زورنا في قرطبة",
    visitText: "Welo في حي قرطبة ببريدة، قرب الطريق الدائري. اطلب محلي واختر مكانك مع طلبك، أو اطلب سفري للاستلام، أو كلّمنا واتساب ونجهّز لك طلبك.",
    maps: "الموقع على الخريطة", whatsapp: "واتساب",
    contactTitle: "روابط تواصلنا", contactSub: "تابع Welo وكلّمنا من المكان اللي يناسبك",
    qrTitle: "امسح للدخول إلى موقع ويلو", qrSub: "وجّه كاميرا جوالك للرمز وادخل الموقع على طول — اطلب محلي أو سفري من مكانك.",
    qrDownload: "نزّل الرمز للطباعة", qrOpen: "افتح موقع ويلو",
    instagram: "إنستغرام", tiktok: "تيك توك", location: "الموقع", loyalty: "برنامج الولاء",
    whatsappHandle: "كلّمنا مباشرة", locationHandle: "حي قرطبة، بريدة", loyaltyHandle: "نقاطك عندنا",
    footerLine: "Welo — حي قرطبة، بريدة · يومياً من ٦ الصباح إلى ٢ الفجر",
    logoAlt: "شعار Welo الرسمي",
    orderSteps: [
      { title: "اختر من المنيو", text: "تصفّح المشروبات والحلويات بأسعارها، وشوف صورة كل منتج واضحة قبل ما تختار." },
      { title: "عبّي بياناتك", text: "اسمك ورقم جوالك، واختر: سفري أو محلي — والمحلي تختار مكانك من نموذج المكان مع طلبك." },
      { title: "أرسل واستلم", text: "يوصلك رقم طلبك على طول، والدفع عند الاستلام فقط." },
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
    dineInSub: "اختر اليوم أو بكرا والوقت، ثم مكانك.",
    errSpot: "اختر مكانك من نموذج المكان أولاً عشان نجهّز طلبك محلي",
    spotTaken: "محجوز في هذا الوقت", spotStopped: "موقوف من الإدارة", spotFree: "متاح", spotYours: "اختيارك",
    loadingSpots: "نجهّز نموذج المكان…", noSpots: "أماكن الجلوس غير متاحة للحجز حالياً، اختر سفري أو كلّمنا واتساب.",
    notes: "ملاحظات (اختياري)", orderNotesPh: "سكر أقل، حليب شوفان…",
    sending: "نرسل طلبك…", sendOrder: "أرسل الطلب",
    cartBar: (n: number) => `سلّتك فيها ${n} ${n === 1 ? "صنف" : "أصناف"}`,
    checkoutBtn: "إتمام الطلب",
    errPickItem: "اختر صنفاً واحداً على الأقل من المنيو",
    errName: "اكتب اسمك عشان نناديك إذا جهز الطلب",
    errPhone: "اكتب رقم جوال سعودي صحيح يبدأ بـ 05 ويتكوّن من 10 أرقام، مثال: 05xxxxxxxx",
    errOrder: "تعذّر إرسال الطلب",
    orderDoneTitle: "وصل طلبك يا هلا",
    orderDone: (code: string, total: ReactNode) => (<>رقم طلبك {code} وإجماليه {total}، والدفع عند الاستلام فقط. طلبك وصل للإدارة وحالته تحت تتحدث لحظياً — القبول ووقت التحضير والجاهزية تظهر لك هنا.</>),
    confirmWhatsappOrder: "أكّد طلبك واتساب", newOrder: "طلب جديد",
    date: "التاريخ", time: "الوقت", guests: "عدد الضيوف",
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
    navLabel: "التنقّل الرئيسي", requiredWord: "مطلوب",
    browseMenu: "تصفّح المنيو واختر منتجاتك",
    phoneHint: "مثال: 05xxxxxxxx — وتقبل أيضاً صيغة ‎+9665xxxxxxxx",
    errTimePast: "هذا الوقت مضى — اختر وقتاً لاحقاً اليوم، أو اختر «بكرا»",
    errSpotGone: "المكان اللي اخترته صار محجوزاً أو موقوفاً — اختر مكاناً آخر متاحاً",
    orderCode: "رقم طلبك", keepCode: "احتفظ بالرقم واذكره عند الاستلام",
    trackStep: "تابع حالة طلبك تحت — القبول والتحضير والجاهزية تتحدث لحظياً هنا",
    progressItems: "منتجاتك", progressBasket: "سلّتك · محلي/سفري", progressSpot: "مكانك",
    progressDetails: "بياناتك", progressSend: "إرسال",
    stepCurrent: "الخطوة الحالية", stepDone: "تمت",
    sheetNote: "صورة واضحة للمنتج كما يصلك قبل ما تطلب.",
    releaseTitle: "تحرير مكانك تلقائياً",
    releaseBtn: "فعّل تحرير مكاني تلقائياً عند خروجي",
    releaseExplain: "إذا فعّلتها وشاركت موقعك، وابتعدت عن الكافيه أكثر من 10 دقائق، يتحرر مكانك تلقائياً ويصير متاحاً لغيرك. موقعك يُحسب على جهازك فقط ولا يُحفظ عندنا، ولازم تبقى هذه الصفحة مفتوحة.",
    releaseUnavailable: "التحرير التلقائي بالموقع غير مفعّل من الكافيه بعد — إذا غادرت، أخبر الموظف وسيحرر مكانك.",
    releaseInside: "أنت داخل الكافيه — مكانك محفوظ لك.",
    releaseOutside: (mins: number, left: number) => `أنت خارج الكافيه منذ ${mins} ${mins === 1 ? "دقيقة" : "دقائق"} — سيتحرر مكانك بعد ${left} ${left === 1 ? "دقيقة" : "دقائق"} إن لم ترجع.`,
    releaseWaiting: "نحدد موقعك… اسمح بالموقع إذا طلب منك المتصفح.",
    releaseRequested: "جارٍ تحرير مكانك…",
    releaseDone: "تم تحرير مكانك — صار متاحاً لغيرك. شكراً لزيارتك!",
    releaseStop: "إيقاف التفعيل",
    releaseDenied: "لم تسمح بالموقع، فلا نقدر نعرف خروجك. فعّل إذن الموقع من المتصفح، أو أخبر الموظف عند مغادرتك ليحرر مكانك.",
    simOutside: "محاكاة: خرجت من الكافيه",
    simInside: "محاكاة: رجعت للكافيه",
    simFast: "محاكاة: تقديم 10 دقائق",
    myOrders: "طلباتي", myOrdersTitle: "طلباتي",
    myOrdersSub: "طلباتك محفوظة على هذا الجهاز، وبحسابك تظهر على أي جهاز. اضغط أي طلب لتتبعه.",
    noOrders: "لا طلبات محفوظة بعد — اطلب من المنيو وسيظهر طلبك هنا تلقائياً.",
    activeOrder: "عندك طلب جارٍ", trackOrder: "تتبع الطلب",
    orderStatusAr: { new: "وصل للإدارة", accepted: "تم القبول", preparing: "قيد التحضير", ready: "جاهز", completed: "مكتمل", rejected: "مرفوض", cancelled: "ملغي" } as Record<string, string>,
    recoverTitle: "استعادة طلب من جهاز آخر",
    recoverSub: "أدخل رقم الطلب ورقم الجوال الذي طلبت به، وسنضيفه لطلباتك هنا.",
    recoverBtn: "استعد طلبي", recovering: "نتحقق…",
    recoverOk: "تمت استعادة طلبك وإضافته لطلباتك",
    recoverTooMany: "محاولات كثيرة — انتظر دقيقة ثم حاول مجدداً",
    orderCodePh: "مثال: W-ABC12",
    account: "حسابي", login: "تسجيل الدخول", register: "إنشاء حساب", logout: "تسجيل الخروج",
    password: "كلمة المرور", passwordPh: "٨ أحرف على الأقل",
    loginSub: "تابع بجوجل لتشوف طلباتك على أي جهاز، أو ادخل كضيف وطلباتك محفوظة في هذا الجهاز.",
    registerSub: "حساب برقم جوالك وكلمة مرور — طلباتك تنحفظ وتظهر على أي جهاز بعد الدخول.",
    noAccount: "ما عندك حساب؟ أنشئ حساباً", haveAccount: "عندك حساب؟ سجّل دخولك",
    welcomeBack: (name: string) => name ? `هلا ${name}` : "هلا فيك",
    accountOrdersNote: "طلبات حسابك تظهر هنا على أي جهاز بعد تسجيل الدخول.",
    removeOrder: "إزالة من هذا الجهاز",
    guestNote: "أو ادخل كضيف — أنت تتصفح كضيف الآن، وطلبات هذا الجهاز محفوظة هنا فقط.",
    googleLogin: "المتابعة باستخدام جوجل",
    orWithPhone: "أو برقم الجوال وكلمة المرور",
    guest: "ضيف",
    accountTitle: "حسابي",
    accountSub: "بياناتك وتفضيلاتك وطلباتك في مكان واحد.",
    guestTitle: "أهلاً فيك في Welo",
    guestBenefit1: "طلباتك تظهر على أي جهاز تدخل منه بحساب جوجل.",
    guestBenefit2: "اسمك وجوالك ونوع طلبك المفضّل ينحفظون ويعبّون طلبك تلقائياً.",
    guestBenefit3: "الوضع الصباحي/الليلي واللغة ينحفظون مع حسابك.",
    displayName: "الاسم المعروض",
    googleNameLabel: "اسم جوجل",
    emailLabel: "البريد الإلكتروني",
    fromGoogle: "من جوجل — للعرض فقط",
    preferredOrder: "نوع الطلب المفضّل",
    themeLabel: "المظهر",
    lightTheme: "صباحي",
    darkTheme: "ليلي",
    langLabel: "اللغة",
    preferences: "التفضيلات",
    saveProfile: "حفظ التغييرات",
    savingProfile: "نحفظ…",
    profileSaved: "انحفظت بياناتك وتفضيلاتك",
    profileSaveErr: "تعذّر الحفظ — حاول مرة ثانية",
    ordersSummary: "ملخص طلباتك",
    deviceOrdersSummary: "طلباتك على هذا الجهاز",
    totalOrders: "كل الطلبات",
    activeOrders: "طلبات جارية",
    viewMyOrders: "شوف طلباتي",
    noActiveOrders: "ما عندك طلب جارٍ الآن",
    savedCart: "سلّتك المحفوظة",
    cartEmptyAccount: "سلّتك فاضية — تصفّح المنيو واختر ما يعجبك.",
    cartSummary: (n: number) => `في سلّتك ${n} ${n === 1 ? "صنف" : "أصناف"}`,
    goCheckout: "أكمل طلبك من المنيو",
    deleteAccount: "حذف بيانات حسابي",
    deleteTitle: "حذف بيانات الحساب؟",
    deleteExplain: "بينحذف ملفك وتفضيلاتك المحفوظة عندنا وبنسجّل خروجك. سجل طلباتك عند الكافيه يبقى لأغراض التشغيل والمحاسبة، وتقدر تدخل بجوجل مرة ثانية متى ما حبيت.",
    deleteConfirm: "نعم، احذف بياناتي",
    deletingAccount: "نحذف…",
    deleteErr: "تعذّر الحذف — حاول مرة ثانية",
    cancel: "إلغاء",
    signingOut: "نسجّل خروجك…",
    welcomeGateTitle: "أهلاً فيك في Welo",
    welcomeGateSub: "قهوة مختصة وحلويات من مطبخنا في حي قرطبة، بريدة. ادخل بحسابك عشان طلباتك وتفضيلاتك تبقى معك على أي جهاز، أو تابع كضيف.",
    guestEnter: "الدخول كضيف",
    guestEnterSub: "طلباتك تنحفظ على هذا الجهاز فقط",
    googleEnterSub: "طلباتك وتفضيلاتك على أي جهاز",
    welcomeLoading: "نجهّز لك Welo…",
    welcomeGoogleErr: "ما تم الدخول بجوجل — تقدر تتابع كضيف الحين وتسجّل لاحقاً من حسابي.",
    switchAccount: "تبديل الحساب",
    continueAs: (name: string) => `المتابعة كـ ${name}`,
    currentAccount: "أنت داخل بحسابك",
  },
  en: {
    home: "Home", order: "Order", call: "Call", contact: "Contact",
    scrollHint: "Scroll and discover Welo", featuredKicker: "Welo picks", featuredTitle: "Our signature products",
    filmTitle: "The Welo film", filmSub: "We welcome you from 6 AM — see the café atmosphere yourself.",
    heroTitle: "Welo", heroSlogan1: "A place that begins with welcome,", heroSlogan2: "and continues with love",
    heroText: "Specialty coffee and desserts made in our own kitchen, in Qurtuba district, Buraidah. We used to say goodbye at 2 AM — now we welcome you from 6 AM. Your morning starts with a welcome, and your white Welo cup arrives on a red tray with sunflowers.",
    orderNow: "Order now", dineInCta: "Order dine-in & pick your seat",
    chipHours: "Daily 6 AM – 2 AM", chipPlace: "Qurtuba, Buraidah",
    chipRating: "3.9 from 161 reviews", chipTables: "Pick your spot on the model",
    from6am: "From 6 AM", qurtuba: "Qurtuba",
    marquee: ["We welcome you from 6 AM", "Qurtuba — Buraidah", "Coffee Day 11 SAR", "Noe 27 SAR", "Pecan Cake 26 SAR", "Hibiscus 18 SAR", "Pick your spot on the model", "Open until 2 AM"],
    kitchenKicker: "From Welo's kitchen", dessertsTitle: "Our desserts, as served",
    dessertsText: "Five desserts made in Welo's kitchen and served on their cream plate, in realistic photos just as they reach your table. Each one in a clear photo with its official price below.",
    loadingDesserts: "Preparing the desserts…", add: "Add", askUs: "Ask us", soldOut: "Sold out", soldOutCart: "Sold out — remove it from your basket to continue",
    drinksKicker: "The full drinks menu", drinksTitle: "The Welo cup, and every price",
    drinksText: "Every drink is served in the natural white Welo cup with its black logo on the red tray, just as in its clear official photo. Official prices; add what you like.",
    cupTitle: "The white Welo cup", cupSub: "Your coffee, served in it on the red tray",
    seeMenu: "See the full menu & order", completeOrder: (n: number) => `Complete your order — ${n} in your basket`,
    howOrder: "How to order from Welo", startOrder: "Start your order",
    visitTitle: "Visit us in Qurtuba",
    visitText: "Welo is in Qurtuba district, Buraidah, near the ring road. Order dine-in and pick your seat with your order, order takeaway for pickup, or message us on WhatsApp and we'll prepare your order.",
    maps: "Location on the map", whatsapp: "WhatsApp",
    contactTitle: "Our links", contactSub: "Follow Welo and reach us wherever suits you",
    qrTitle: "Scan to enter the Welo site", qrSub: "Point your phone camera at the code and step straight into the site — order dine-in or takeaway from where you are.",
    qrDownload: "Download for printing", qrOpen: "Open the Welo site",
    instagram: "Instagram", tiktok: "TikTok", location: "Location", loyalty: "Loyalty program",
    whatsappHandle: "Message us directly", locationHandle: "Qurtuba, Buraidah", loyaltyHandle: "Your points with us",
    footerLine: "Welo — Qurtuba, Buraidah · Daily 6 AM to 2 AM",
    logoAlt: "Welo official logo",
    orderSteps: [
      { title: "Pick from the menu", text: "Browse drinks and desserts with prices, and see a clear photo of each product before you choose." },
      { title: "Add your details", text: "Your name and mobile number, and choose takeaway or dine-in — dine-in lets you pick your seat on the model with your order." },
      { title: "Send & collect", text: "You get your order number right away. Payment on pickup only." },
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
    dineInSub: "Pick today or tomorrow, a time, then your spot.",
    errSpot: "Choose your seat on the model first so we can prepare your dine-in order",
    spotTaken: "Booked at this time", spotStopped: "Unavailable — stopped by staff", spotFree: "Available", spotYours: "Your choice",
    loadingSpots: "Preparing the place model…", noSpots: "Seating is not bookable right now — choose takeaway or message us on WhatsApp.",
    notes: "Notes (optional)", orderNotesPh: "Less sugar, oat milk…",
    sending: "Sending your order…", sendOrder: "Send order",
    cartBar: (n: number) => `${n} ${n === 1 ? "item" : "items"} in your basket`,
    checkoutBtn: "Checkout",
    errPickItem: "Choose at least one item from the menu",
    errName: "Write your name so we can call you when it's ready",
    errPhone: "Write a valid Saudi mobile starting with 05 (10 digits), e.g. 05xxxxxxxx",
    errOrder: "Could not send the order",
    orderDoneTitle: "Your order is in — welcome",
    orderDone: (code: string, total: ReactNode) => (<>Your order number is {code}, total {total}, payment on pickup only. Your order reached our team and its status updates live below — acceptance, prep time and readiness appear here.</>),
    confirmWhatsappOrder: "Confirm on WhatsApp", newOrder: "New order",
    date: "Date", time: "Time", guests: "Guests",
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
    navLabel: "Main navigation", requiredWord: "required",
    browseMenu: "Browse the menu and pick your items",
    phoneHint: "Example: 05xxxxxxxx — +9665xxxxxxxx also works",
    errTimePast: "That time has passed — pick a later time today, or choose Tomorrow",
    errSpotGone: "The spot you picked is now booked or unavailable — choose another available spot",
    orderCode: "Your order number", keepCode: "Keep this number and mention it on pickup",
    trackStep: "Track your order below — acceptance, prep and readiness update live here",
    progressItems: "Items", progressBasket: "Basket · dine-in/takeaway", progressSpot: "Your seat",
    progressDetails: "Your details", progressSend: "Send",
    stepCurrent: "current step", stepDone: "done",
    sheetNote: "A clear photo of the product as it reaches you.",
    releaseTitle: "Automatic seat release",
    releaseBtn: "Release my seat automatically when I leave",
    releaseExplain: "If you enable this and share your location, your seat is released automatically after you have been away from the café for more than 10 minutes. Your location is calculated on your device only and is never stored by us. Keep this page open.",
    releaseUnavailable: "Automatic location release is not set up by the café yet — when you leave, tell our staff and they will release your seat.",
    releaseInside: "You are at the café — your seat is kept for you.",
    releaseOutside: (mins: number, left: number) => `You have been away for ${mins} ${mins === 1 ? "minute" : "minutes"} — your seat will be released in ${left} ${left === 1 ? "minute" : "minutes"} if you do not return.`,
    releaseWaiting: "Locating you… allow location if your browser asks.",
    releaseRequested: "Releasing your seat…",
    releaseDone: "Your seat has been released — it is now available for others. Thank you for visiting!",
    releaseStop: "Turn off",
    releaseDenied: "Location was not allowed, so we cannot tell when you leave. Allow location in your browser, or tell our staff when you leave so they can release your seat.",
    simOutside: "Simulate: I left the café",
    simInside: "Simulate: I came back",
    simFast: "Simulate: skip 10 minutes",
    myOrders: "My orders", myOrdersTitle: "My orders",
    myOrdersSub: "Your orders are saved on this device, and with your account they appear on any device. Tap an order to track it.",
    noOrders: "No saved orders yet — order from the menu and it will appear here automatically.",
    activeOrder: "You have an active order", trackOrder: "Track order",
    orderStatusAr: { new: "Received", accepted: "Accepted", preparing: "Preparing", ready: "Ready", completed: "Completed", rejected: "Rejected", cancelled: "Cancelled" } as Record<string, string>,
    recoverTitle: "Recover an order from another device",
    recoverSub: "Enter your order number and the mobile you ordered with, and we will add it here.",
    recoverBtn: "Recover my order", recovering: "Checking…",
    recoverOk: "Your order was recovered and added to your orders",
    recoverTooMany: "Too many attempts — wait a minute and try again",
    orderCodePh: "Example: W-ABC12",
    account: "Account", login: "Log in", register: "Create account", logout: "Log out",
    password: "Password", passwordPh: "At least 8 characters",
    loginSub: "Continue with Google to see your orders on any device, or enter as a guest with orders saved on this device.",
    registerSub: "An account with your mobile and a password — your orders are saved and appear on any device after login.",
    noAccount: "No account? Create one", haveAccount: "Have an account? Log in",
    welcomeBack: (name: string) => name ? `Welcome ${name}` : "Welcome",
    accountOrdersNote: "Your account orders appear here on any device after login.",
    removeOrder: "Remove from this device",
    guestNote: "Or enter as a guest — you are browsing as a guest; this device's orders are saved here only.",
    googleLogin: "Continue with Google",
    orWithPhone: "or with mobile number and password",
    guest: "Guest",
    accountTitle: "My account",
    accountSub: "Your details, preferences and orders in one place.",
    guestTitle: "Welcome to Welo",
    guestBenefit1: "Your orders appear on any device you sign in to with Google.",
    guestBenefit2: "Your name, mobile and preferred order type are saved and prefill your checkout.",
    guestBenefit3: "Light/dark mode and language are saved with your account.",
    displayName: "Display name",
    googleNameLabel: "Google name",
    emailLabel: "Email",
    fromGoogle: "From Google — read only",
    preferredOrder: "Preferred order type",
    themeLabel: "Appearance",
    lightTheme: "Light",
    darkTheme: "Dark",
    langLabel: "Language",
    preferences: "Preferences",
    saveProfile: "Save changes",
    savingProfile: "Saving…",
    profileSaved: "Your details and preferences are saved",
    profileSaveErr: "Could not save — please try again",
    ordersSummary: "Your orders summary",
    deviceOrdersSummary: "Your orders on this device",
    totalOrders: "All orders",
    activeOrders: "Active orders",
    viewMyOrders: "View my orders",
    noActiveOrders: "No active order right now",
    savedCart: "Your saved basket",
    cartEmptyAccount: "Your basket is empty — browse the menu and pick what you like.",
    cartSummary: (n: number) => `${n} ${n === 1 ? "item" : "items"} in your basket`,
    goCheckout: "Complete your order from the menu",
    deleteAccount: "Delete my account data",
    deleteTitle: "Delete your account data?",
    deleteExplain: "Your profile and saved preferences will be deleted and you will be signed out. The café keeps your order history for operations and accounting, and you can sign in with Google again anytime.",
    deleteConfirm: "Yes, delete my data",
    deletingAccount: "Deleting…",
    deleteErr: "Could not delete — please try again",
    cancel: "Cancel",
    signingOut: "Signing you out…",
    welcomeGateTitle: "Welcome to Welo",
    welcomeGateSub: "Specialty coffee and desserts from our kitchen in Qurtuba, Buraidah. Sign in so your orders and preferences follow you on any device, or continue as a guest.",
    guestEnter: "Enter as guest",
    guestEnterSub: "Your orders are saved on this device only",
    googleEnterSub: "Your orders and preferences on any device",
    welcomeLoading: "Preparing Welo for you…",
    welcomeGoogleErr: "Google sign-in did not go through — continue as a guest now and sign in later from your account.",
    switchAccount: "Switch account",
    continueAs: (name: string) => `Continue as ${name}`,
    currentAccount: "You are signed in",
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


/** الأسعار تُعرض بمكوّن Price (رقم + رمز الريال الرسمي SVG) من shared/Riyal. */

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

function riyadhToday(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Riyadh" }).format(new Date());
}

function riyadhDatePlus(days: number): string {
  const [y, mo, d] = riyadhToday().split("-").map(Number);
  return new Date(Date.UTC(y!, mo! - 1, d! + days)).toISOString().slice(0, 10);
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
  "w-full rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-base text-[var(--text)] shadow-[inset_0_2px_6px_rgba(24,14,4,0.06)] outline-none transition-all duration-300 placeholder:text-[var(--dim)] focus:border-[var(--accent)] focus:ring-4 focus:ring-[var(--accent)]/15";
const inputErrCls = " border-red-500 focus:border-red-500 focus:ring-red-500/15";

/**
 * تطبيع رقم جوال سعودي: يقبل 05xxxxxxxx و5xxxxxxxx و+9665xxxxxxxx
 * و009665xxxxxxxx، مع مسافات أو شرطات أو أرقام عربية مشرقية،
 * ويعيد الصيغة المحلية 05xxxxxxxx أو null إن لم يكن جوالاً سعودياً.
 */
function normalizeSaudiPhone(raw: string): string | null {
  const western = raw.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
  let digits = western.replace(/[^0-9]/g, "");
  if (digits.startsWith("00966")) digits = digits.slice(5);
  else if (digits.startsWith("966")) digits = digits.slice(3);
  if (/^5\d{8}$/.test(digits)) digits = `0${digits}`;
  return /^05\d{8}$/.test(digits) ? digits : null;
}

/** هل مضى وقت المحلي المختار بتوقيت الرياض؟ (اليوم/بكرا فقط) */
function isPastDineSlot(date: string, time: string): boolean {
  const now = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Riyadh",
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(new Date());
  const get = (type: string) => now.find((part) => part.type === type)?.value ?? "00";
  const today = `${get("year")}-${get("month")}-${get("day")}`;
  const nowTime = `${String(Number(get("hour")) % 24).padStart(2, "0")}:${get("minute")}`;
  return date < today || (date === today && time <= nowTime);
}
const labelCls = "mb-1.5 block text-sm font-bold text-[var(--text)]";

function Field({
  label, htmlFor, required = false, requiredWord, hint, hintId, error, errorId, children,
}: {
  label: string; htmlFor?: string; required?: boolean; requiredWord?: string;
  hint?: string; hintId?: string; error?: string; errorId?: string; children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className={labelCls}>
        {label}
        {required ? (
          <>
            <span aria-hidden className="text-red-600 dark:text-red-400"> *</span>
            <span className="sr-only"> ({requiredWord})</span>
          </>
        ) : null}
      </label>
      {children}
      {hint && !error ? (
        <p id={hintId} className="mt-1.5 text-sm leading-6 text-[var(--dim)]">{hint}</p>
      ) : null}
      {error ? (
        <p id={errorId} role="alert" className="mt-1.5 text-sm font-bold leading-6 text-red-700 dark:text-red-300">
          {error}
        </p>
      ) : null}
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
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{
            width: width * 0.94,
            height: width * 0.94,
            background:
              "radial-gradient(circle, rgba(246,212,124,0.30) 0%, rgba(217,119,6,0.12) 46%, transparent 68%)",
          }}
        />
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
      <div className="relative overflow-hidden rounded-[2rem] bg-black shadow-[0_34px_70px_rgba(0,0,0,0.5)] ring-1 ring-[#f0c75e]/40">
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
          className="absolute bottom-3 left-3 flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-black/55 text-white backdrop-blur transition hover:bg-black/75"
        >
          {muted ? <VolumeX size={19} /> : <Volume2 size={19} />}
        </button>
      </div>
      <span className="btn-gold animate-float absolute -right-2 top-6 flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-bold">
        <Sparkles size={16} /> {t.from6am}
      </span>
      <span className="absolute -left-2 bottom-10 flex items-center gap-1.5 rounded-full border border-[#f0c75e]/35 bg-[#14100d]/85 px-3.5 py-2 text-sm font-bold text-[#f7f1e3] shadow-lg backdrop-blur">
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
          className="premium-card group relative overflow-hidden rounded-[1.8rem] p-5 pt-6 transition-all duration-500 hover:-translate-y-1 hover:shadow-[0_24px_48px_rgba(60,35,10,0.20)]"
          style={{ transitionDelay: `${i * 40}ms` }}
        >
          <span
            aria-hidden
            className="font-display pointer-events-none absolute -left-1 -top-4 text-7xl font-bold text-[var(--accent)]/15"
          >
            {i + 1}
          </span>
          <span className="btn-gold font-price relative flex h-11 w-11 items-center justify-center rounded-full text-lg font-bold">
            {i + 1}
          </span>
          <p className="font-display relative mt-3 text-xl font-bold">{step.title}</p>
          <p className="relative mt-1 leading-7 text-[var(--dim)]">{step.text}</p>
        </li>
      ))}
    </ol>
  );
}


/**
 * مؤشر تقدم الطلب داخل إتمام الطلب: منتجاتك ← سلّتك/محلي-سفري ←
 * مكانك (إن محلي) ← بياناتك ← إرسال. بسيط: نقاط مرقمة وخط وصل،
 * والخطوة الحالية هي أول خطوة لم تكتمل.
 */
function OrderProgress({
  lang, fulfillment, hasItems, spotChosen, detailsDone,
}: {
  lang: Lang; fulfillment: "pickup" | "dine_in";
  hasItems: boolean; spotChosen: boolean; detailsDone: boolean;
}) {
  const t = STR[lang];
  const steps = [
    { label: t.progressItems, done: hasItems },
    { label: t.progressBasket, done: hasItems },
    ...(fulfillment === "dine_in" ? [{ label: t.progressSpot, done: spotChosen }] : []),
    { label: t.progressDetails, done: detailsDone },
    { label: t.progressSend, done: false },
  ];
  const current = steps.findIndex((step) => !step.done);
  return (
    <ol aria-label={t.checkout} className="mt-5 flex items-start">
      {steps.map((step, i) => {
        const state = step.done ? "done" : i === current ? "current" : "todo";
        return (
          <li
            key={step.label}
            aria-current={state === "current" ? "step" : undefined}
            className="relative flex min-w-0 flex-1 flex-col items-center gap-1.5 text-center"
          >
            {i > 0 ? (
              <span
                aria-hidden
                className={`absolute top-[17px] h-[3px] w-full rounded-full ${
                  steps[i - 1]!.done ? "bg-gradient-to-l from-[#f0c75e] to-[#d97706]" : "bg-[var(--surface-2)]"
                }`}
                style={{ insetInlineStart: "-50%" }}
              />
            ) : null}
            <span
              aria-hidden
              className={`font-price relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold ring-4 ring-[var(--surface)] transition-all duration-500 ${
                state === "done"
                  ? "btn-gold"
                  : state === "current"
                    ? "border-2 border-[var(--accent)] bg-[var(--surface)] text-[var(--accent)] shadow-[0_0_0_4px_rgba(217,119,6,0.18)]"
                    : "bg-[var(--surface-2)] text-[var(--dim)]"
              }`}
            >
              {state === "done" ? <Check size={16} /> : i + 1}
            </span>
            <span
              className={`w-full px-0.5 text-[11px] font-bold leading-4 sm:text-xs ${
                state === "todo" ? "text-[var(--dim)]" : "text-[var(--text)]"
              }`}
            >
              {step.label}
              <span className="sr-only">
                {state === "done" ? ` — ${t.stepDone}` : state === "current" ? ` — ${t.stepCurrent}` : ""}
              </span>
            </span>
          </li>
        );
      })}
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
    <footer className="mt-16 pt-4">
      <div aria-hidden className="ornament mb-10"><span /></div>
      <div className="flex items-center gap-3">
        <img
          src={logoImg}
          alt={t.logoAlt}
          className="h-12 w-12 rounded-full object-cover ring-2 ring-[var(--accent)]/40"
        />
        <div>
          <h2 className="font-display text-3xl font-bold">{t.contactTitle}</h2>
          <p className="text-sm text-[var(--dim)]">{t.contactSub}</p>
        </div>
      </div>
      <div className="premium-card mt-8 flex flex-col items-center gap-6 rounded-[2rem] p-6 sm:flex-row sm:gap-8 sm:p-8">
        <a
          href={SITE_URL}
          aria-label={t.qrOpen}
          className="shrink-0 rounded-3xl bg-white p-3 shadow-[0_18px_40px_rgba(24,14,4,0.25)] ring-1 ring-[#f0c75e]/50 transition-all duration-300 hover:-translate-y-0.5 active:scale-95"
        >
          <QrCodeSvg className="h-44 w-44 sm:h-52 sm:w-52" />
        </a>
        <div className="text-center sm:text-start">
          <h3 className="font-display text-2xl font-bold sm:text-3xl">{t.qrTitle}</h3>
          <p className="mt-2 max-w-md leading-7 text-[var(--dim)]">{t.qrSub}</p>
          <p dir="ltr" className="mt-3 text-sm font-bold tracking-wide text-[var(--accent)]">
            welo-cafe.web.app
          </p>
          <button
            type="button"
            onClick={downloadQrSvg}
            className="btn-gold mt-5 inline-flex min-h-11 items-center gap-2 rounded-full px-6 py-3 font-bold transition-all duration-300 hover:-translate-y-0.5 active:scale-95"
          >
            <Download size={18} /> {t.qrDownload}
          </button>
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
            className="premium-card group rounded-3xl p-4 transition-all duration-400 hover:-translate-y-1 hover:shadow-[0_22px_44px_rgba(60,35,10,0.20)] active:scale-95"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--accent)]/30 bg-[var(--surface-2)] text-[var(--accent)] transition-all duration-400 group-hover:scale-110 group-hover:bg-[var(--accent)] group-hover:text-[var(--on-accent)]">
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
          className="premium-card group rounded-3xl p-4 transition-all duration-400 hover:-translate-y-1 hover:shadow-[0_22px_44px_rgba(60,35,10,0.20)] active:scale-95"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--accent)]/30 bg-[var(--surface-2)] text-[var(--accent)] transition-all duration-400 group-hover:scale-110 group-hover:bg-[var(--accent)] group-hover:text-[var(--on-accent)]">
            <Phone size={22} />
          </span>
          <span className="mt-3 block font-bold">{t.call}</span>
          <span dir="ltr" className="mt-0.5 block text-left text-sm text-[var(--dim)]">
            {PHONE_DISPLAY}
          </span>
        </a>
      </div>
      <p dir="ltr" aria-hidden className="font-brand mt-12 text-center text-4xl leading-none opacity-25">
        Welo
      </p>
      <p className="mt-3 pb-2 text-center text-sm text-[var(--dim)]">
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
          className="h-full w-full origin-right bg-gradient-to-l from-[#9a6206] via-[#f0c75e] to-[#d97706] shadow-[0_0_12px_rgba(240,199,94,0.7)] [transform:scaleX(0)]"
        />
      </div>
      {showTop ? (
        <button
          type="button"
          aria-label={STR[lang].backToTop}
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className="animate-pop fixed bottom-[calc(env(safe-area-inset-bottom)+9.25rem)] end-4 z-40 flex h-11 w-11 items-center justify-center rounded-full border border-[#f0c75e]/40 bg-[var(--deep)]/92 text-[#f0c75e] shadow-xl backdrop-blur transition-all duration-300 hover:-translate-y-0.5 active:scale-90 sm:bottom-6"
        >
          <ArrowUp size={20} />
        </button>
      ) : null}
    </>
  );
}

export function App() {
  const [lang, setLang] = useState<Lang>(() => {
    try {
      return localStorage.getItem("welo-lang") === "en" ? "en" : "ar";
    } catch {
      return "ar";
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem("welo-lang", lang);
    } catch {
      /* تجاهل: اللغة تعمل بدون حفظ */
    }
  }, [lang]);
  // الأساس ليلي، والتبديل للصباحي يُحفظ بجهاز الزبون
  const [theme, setTheme] = useState<"dark" | "light">(() =>
    document.documentElement.dataset.theme === "light" ? "light" : "dark",
  );
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem("welo-theme", theme);
    } catch {
      /* تجاهل: الثيم يعمل بدون حفظ */
    }
  }, [theme]);
  const t = STR[lang];
  const [view, setView] = useState<View>("home");
  const [cart, setCart] = useState<Cart>(() => loadCart());
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [authResolved, setAuthResolved] = useState(false);
  const [entryChoice, setEntryChoice] = useState<string | null>(() => {
    try { return localStorage.getItem(ENTRY_CHOICE_KEY); } catch { return null; }
  });
  const [welcomeOpen, setWelcomeOpen] = useState(false);
  // زائر عائد (طلبات/بيانات/سلة محفوظة) لا تُعرض له شاشة الدخول
  const returningRef = useRef<boolean | null>(null);
  if (returningRef.current === null) {
    const saved = loadCustomer();
    returningRef.current =
      loadSavedOrders().length > 0 || Boolean(saved.name || saved.phone) ||
      Object.keys(loadCart()).length > 0;
  }
  const rememberEntry = (choice: "guest" | "google") => {
    setEntryChoice(choice);
    try { localStorage.setItem(ENTRY_CHOICE_KEY, choice); } catch { /* تجاهل */ }
  };
  const queryClient = useQueryClient();
  // تُطبَّق تفضيلات الحساب مرة واحدة عند الدخول حتى لا تطغى على تعديلات لاحقة
  const appliedProfileUidRef = useRef<string | null>(null);
  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      /* تجاهل */
    }
  }, [cart]);
  // حساب الزبون: عند الدخول تُطبَّق تفضيلاته وتُدمج طلبات هذا الجهاز في حسابه
  const handleLoggedIn = (next: CustomerProfile) => {
    rememberEntry("google");
    setWelcomeOpen(false);
    setProfile(next);
    if (appliedProfileUidRef.current !== next.uid) {
      appliedProfileUidRef.current = next.uid;
      setTheme(next.theme);
      setLang(next.lang);
    }
    const saved = loadCustomer();
    saveCustomer(next.name || saved.name, next.phone || saved.phone);
    const orders = loadSavedOrders().map((o) => ({ code: o.code, phone: o.phone }));
    if (orders.length > 0) {
      void api.linkDeviceOrders({ orders }).catch(() => undefined);
    }
  };
  useEffect(() => {
    return api.onCustomerAuthChange((next) => {
      setAuthResolved(true);
      if (next) {
        handleLoggedIn(next);
      } else {
        appliedProfileUidRef.current = null;
        setProfile(null);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // بعد حفظ «حسابي»: نحدّث الملف والبيانات المحفوظة والمظهر واللغة فوراً
  const handleProfileUpdated = (next: CustomerProfile) => {
    appliedProfileUidRef.current = next.uid;
    setProfile(next);
    saveCustomer(next.name, next.phone);
    setTheme(next.theme);
    setLang(next.lang);
  };

  // بعد حذف بيانات الحساب: نمسح بيانات الزبون المحلية ونرجع للرئيسية كضيف
  const handleAccountDeleted = () => {
    rememberEntry("guest");
    appliedProfileUidRef.current = null;
    setProfile(null);
    saveCustomer("", "");
    void queryClient.invalidateQueries({ queryKey: ["myAccountOrders"] });
    setView("home");
  };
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

  const addToCart = (item: MenuItem) => {
    if (!item.available) return;
    setCart((prev) => ({ ...prev, [item.id]: Math.min(20, (prev[item.id] ?? 0) + 1) }));
  };

  const tabs: { key: View; label: string; icon: ReactNode }[] = [
    { key: "home", label: t.home, icon: <Home size={20} /> },
    { key: "menu", label: t.order, icon: <Coffee size={20} /> },
    { key: "orders", label: t.myOrders, icon: <ClipboardList size={20} /> },
    { key: "account", label: t.account, icon: <User size={20} /> },
    { key: "contact", label: t.contact, icon: <MessageCircle size={20} /> },
  ];

  const showWelcome =
    welcomeOpen ||
    (!profile && entryChoice !== "guest" && !returningRef.current);
  return (
    <div dir={lang === "ar" ? "rtl" : "ltr"} className="welo-customer min-h-screen text-[var(--text)]">
      {showWelcome ? (
        <WelcomeGate
          lang={lang}
          profile={profile}
          loading={!authResolved && !welcomeOpen}
          onLangChange={setLang}
          onLoggedIn={handleLoggedIn}
          onGuest={() => {
            rememberEntry("guest");
            setWelcomeOpen(false);
            if (profile) void api.logoutCustomer().catch(() => undefined);
          }}
          onContinue={() => setWelcomeOpen(false)}
        />
      ) : null}
      <ScrollChrome lang={lang} />
      <header className="sticky top-0 z-40 border-b border-[var(--accent)]/20 bg-[var(--bg)]/82 pt-safe shadow-[0_10px_34px_rgba(24,14,4,0.10)] backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-3 sm:px-6">
          <button
            type="button"
            onClick={() => setView("home")}
            aria-label={`Welo — ${t.home}`}
            className="flex items-center gap-2.5"
          >
            <img
              src={logoImg}
              alt={t.logoAlt}
              className="h-10 w-10 shrink-0 rounded-full object-cover shadow ring-2 ring-[var(--accent)]/45 sm:h-11 sm:w-11"
            />
            <span dir="ltr" className="font-brand gold-text text-2xl leading-none min-[420px]:text-[1.85rem]">
              Welo
            </span>
          </button>
          <nav aria-label={t.navLabel} className="glass hidden items-center gap-1 rounded-full p-1 sm:flex">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setView(tab.key)}
                aria-current={view === tab.key ? "page" : undefined}
                className={`whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-bold transition-all duration-300 active:scale-95 lg:px-5 ${
                  view === tab.key
                    ? "btn-gold"
                    : "text-[var(--dim)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setView("account")}
              aria-label={`${t.account} — ${profile ? profile.name || profile.googleName : t.guest}`}
              aria-current={view === "account" ? "page" : undefined}
              className={`glass flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full px-1.5 py-1.5 text-sm font-bold transition-all duration-300 hover:border-[var(--accent)]/60 active:scale-95 sm:px-2.5 ${view === "account" ? "border-[var(--accent)]/70 ring-2 ring-[var(--accent)]/30" : ""}`}
            >
              <CustomerAvatar profile={profile} size="sm" />
              <span className="hidden max-w-28 truncate md:inline">
                {profile ? profile.name || profile.googleName : t.guest}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              aria-label={
                theme === "dark"
                  ? lang === "ar" ? "التبديل للوضع الصباحي" : "Switch to light mode"
                  : lang === "ar" ? "التبديل للوضع الليلي" : "Switch to dark mode"
              }
              aria-pressed={theme === "light"}
              className="glass flex min-w-11 items-center justify-center gap-1.5 rounded-full px-2.5 py-2 text-sm font-bold transition-all duration-300 hover:border-[var(--accent)]/60 active:scale-95 sm:px-3.5"
            >
              <span key={theme} className="animate-theme-spin inline-flex">{theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}</span>
              <span className="hidden sm:inline">
                {theme === "dark"
                  ? lang === "ar" ? "صباحي" : "Light"
                  : lang === "ar" ? "ليلي" : "Dark"}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setLang(lang === "ar" ? "en" : "ar")}
              aria-label={lang === "ar" ? "Switch to English" : "التبديل إلى العربية"}
              className="glass min-w-11 rounded-full px-2.5 py-2 text-sm font-bold transition-all duration-300 hover:border-[var(--accent)]/60 active:scale-95 sm:px-4"
            >
              {t.langToggle}
            </button>
          <a
            href={PHONE_TEL}
            aria-label={`${t.call} Welo ${PHONE_DISPLAY}`}
            className="glass flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full px-2.5 py-2 text-sm font-bold transition-all duration-300 hover:border-[var(--accent)]/60 active:scale-95 sm:px-3.5"
          >
            <Phone size={16} />
            <span dir="ltr" className="hidden md:inline">
              {PHONE_DISPLAY}
            </span>
            <span className="hidden min-[420px]:inline md:hidden">{t.call}</span>
          </a>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-[calc(11.5rem+env(safe-area-inset-bottom))] sm:px-6 sm:pb-28">
        {view !== "orders" && view !== "account" ? (
          <ActiveOrderBanner lang={lang} profile={profile} onOpen={() => setView("orders")} />
        ) : null}
        <div key={view} className="animate-page-in">
        {view === "home" && (
          <HomeView
            lang={lang}
            menu={menu}
            loading={home.isPending}
            cart={cart}
            onAdd={addToCart}
            onOrder={() => setView("menu")}
          />
        )}
        {view === "menu" && (
          <MenuView lang={lang} menu={menu} loading={home.isPending} cart={cart} setCart={setCart} profile={profile} />
        )}
        {view === "orders" && (
          <MyOrdersView lang={lang} profile={profile} onLoggedIn={handleLoggedIn} />
        )}
        {view === "account" && (
          <AccountView
            key={profile?.uid ?? "guest"}
            lang={lang}
            theme={theme}
            profile={profile}
            menu={menu}
            cart={cart}
            onThemeChange={setTheme}
            onLangChange={setLang}
            onLoggedIn={handleLoggedIn}
            onProfileUpdated={handleProfileUpdated}
            onAccountDeleted={handleAccountDeleted}
            onOpenOrders={() => setView("orders")}
            onOpenMenu={() => setView("menu")}
            onSwitchAccount={() => setWelcomeOpen(true)}
          />
        )}
        {view === "contact" && <ContactView lang={lang} />}
        </div>
      </main>

      <nav
        aria-label={t.navLabel}
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--accent)]/25 bg-[var(--surface)]/88 pb-safe shadow-[0_-12px_34px_rgba(24,14,4,0.16)] backdrop-blur-xl sm:hidden"
      >
        <div className="flex">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setView(tab.key)}
              aria-current={view === tab.key ? "page" : undefined}
              className={`flex min-h-[3.5rem] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 px-0.5 py-2 text-[11px] font-bold leading-tight transition-colors duration-300 active:scale-95 ${
                view === tab.key ? "text-[var(--accent)]" : "text-[var(--dim)]"
              }`}
            >
              <span className={`flex items-center justify-center rounded-full px-3 py-1 transition-all duration-300 ${view === tab.key ? "animate-pop bg-[var(--accent)]/16 ring-1 ring-[var(--accent)]/35" : ""}`}>{tab.icon}</span>
              <span className="w-full truncate text-center">{tab.label}</span>
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}

/** طيران صورة المنتج من البطاقة إلى شريط السلة بقوس خفيف، ثم نبض الشريط. */
function flyToCart(source: HTMLElement | null) {
  if (!source || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const card = source.closest("article, section") ?? source;
  const img = card.querySelector("img");
  const from = (img ?? source).getBoundingClientRect();
  const bar = document.getElementById("cart-bar");
  const to = bar
    ? bar.getBoundingClientRect()
    : { left: window.innerWidth / 2 - 30, top: window.innerHeight - 70, width: 60, height: 44 };
  const clone = document.createElement(img ? "img" : "div");
  if (img) (clone as HTMLImageElement).src = img.currentSrc || img.src;
  clone.className = "fly-to-cart-clone";
  const size = Math.min(110, Math.max(56, from.width * 0.45));
  Object.assign(clone.style, {
    left: `${from.left + from.width / 2 - size / 2}px`,
    top: `${from.top + from.height / 2 - size / 2}px`,
    width: `${size}px`, height: `${size}px`,
    background: "var(--accent)",
  });
  document.body.appendChild(clone);
  const dx = to.left + to.width / 2 - (from.left + from.width / 2);
  const dy = to.top + to.height / 2 - (from.top + from.height / 2);
  const anim = clone.animate(
    [
      { transform: "translate(0,0) scale(1) rotate(0deg)", opacity: 1 },
      { transform: `translate(${dx * 0.55}px, ${dy * 0.55 - 90}px) scale(0.72) rotate(-6deg)`, opacity: 1, offset: 0.55 },
      { transform: `translate(${dx}px, ${dy}px) scale(0.16) rotate(4deg)`, opacity: 0.25 },
    ],
    { duration: 680, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
  );
  anim.onfinish = () => {
    clone.remove();
    if (bar) {
      bar.classList.remove("animate-cart-land");
      void bar.offsetWidth;
      bar.classList.add("animate-cart-land");
    }
  };
  anim.oncancel = () => clone.remove();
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
  if (!item.available) {
    return (
      <span className="flex shrink-0 items-center rounded-full bg-red-100 px-4 py-2.5 font-bold text-red-800 dark:bg-red-950 dark:text-red-300">
        {STR[lang].soldOut}
      </span>
    );
  }
  return (
    <button
      type="button"
      aria-label={`${STR[lang].add} ${itemName(item, lang)} (${categoryName(item.category, lang)})`}
      onClick={(e) => {
        flyToCart(e.currentTarget);
        onAdd(item);
        setAdded(true);
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setAdded(false), 950);
      }}
      className={
        (dark
          ? "flex shrink-0 items-center gap-1 rounded-full bg-[#f0c75e] px-4 py-2.5 font-bold text-[#241a05] shadow transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#ffd97a] hover:shadow-lg active:scale-90"
          : "btn-sheen btn-gold flex shrink-0 items-center gap-1 rounded-full px-5 py-2.5 font-bold transition-all duration-300 hover:-translate-y-0.5 active:scale-90") +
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
/*  كل شيء له صفحته: الرئيسية للتجربة، والطلب والتواصل صفحات  */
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
  const hintRef = useRef<HTMLDivElement | null>(null);
  const chipRef = useRef<HTMLDivElement | null>(null);
  const barRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const st = useRef({
    progress: 0, tiltX: 0, tiltY: 0, targetTiltX: 0, targetTiltY: 0,
    raf: 0, lastT: 0, startedAt: 0, done: false,
  });
  const DURATION = 2900;
  const openNow = useOpenNow();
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
      className="relative -mx-4 overflow-hidden bg-[#14100d] sm:-mx-6"
    >
      {/* فيديو Welo الرسمي وحده خلفية حية للمقدمة؛ الـ poster بديل مؤقت
          فقط قبل بدء التشغيل أو عند تعذّره، ويختفي تلقائياً أثناء اللعب */}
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
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div
        aria-hidden
        className="absolute inset-0 bg-gradient-to-b from-[#14100d]/62 via-[#14100d]/30 to-[#14100d]/82"
      />
      <div
        aria-hidden
        className="absolute inset-0"
        style={{ background: "radial-gradient(ellipse 90% 70% at 50% 42%, transparent 40%, rgba(10,6,3,0.55) 100%)" }}
      />
      <div aria-hidden className="pointer-events-none absolute inset-3 z-10 rounded-[1.8rem] border border-[#f0c75e]/22 sm:inset-4" />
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
        <div ref={chipRef} className="flex flex-wrap items-center justify-center gap-2">
          <span className="flex items-center gap-2 rounded-full border border-[#f0c75e]/35 bg-[#14100d]/55 px-4 py-2 text-sm font-bold text-[#f7f1e3] backdrop-blur-md">
            <span className="relative flex h-2.5 w-2.5">
              <span className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-60 ${openNow ? "bg-emerald-400" : "bg-red-400"}`} />
              <span className={`relative inline-flex h-2.5 w-2.5 rounded-full ${openNow ? "bg-emerald-400" : "bg-red-400"}`} />
            </span>
            {openNow ? t.openNow : t.opensAt6}
          </span>
          <span className="flex items-center gap-1.5 rounded-full border border-white/18 bg-[#14100d]/45 px-4 py-2 text-sm font-semibold text-[#f3e9d2] backdrop-blur-md">
            <MapPin size={15} className="text-[#f0c75e]" />
            {t.chipPlace} · {t.chipHours}
          </span>
        </div>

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
              textShadow: "0 14px 54px rgba(0,0,0,0.6), 0 2px 12px rgba(0,0,0,0.65), 0 0 90px rgba(240,199,94,0.28)",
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
          <div ref={hintRef} className="mt-2 flex flex-col items-center gap-1.5 opacity-0">
            <p className="flex items-center gap-2 text-sm font-semibold text-[#f3e9d2]">
              <Sparkles size={15} className="animate-pulse text-[#f0c75e]" />
              {t.scrollHint}
            </p>
            <span aria-hidden className="animate-scroll-cue block h-8 w-px bg-gradient-to-b from-[#f0c75e] to-transparent" />
          </div>
        </div>

        {/* خط تحميل رفيع أسفل المقدمة */}
        <div aria-hidden className="absolute inset-x-10 bottom-24 h-[3px] overflow-hidden rounded-full bg-white/18 sm:bottom-8">
          <div
            ref={barRef}
            className="h-full w-full origin-left bg-gradient-to-r from-[#9a6206] via-[#f0c75e] to-[#d97706] shadow-[0_0_12px_rgba(240,199,94,0.7)] transition-opacity duration-500 [transform:scaleX(0)]"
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
    <section ref={ref} className="relative -mx-4 overflow-hidden sm:-mx-6 px-4 py-16 sm:py-24">
      <img
        src={FEATURED_BG[bgIndex % FEATURED_BG.length]}
        alt=""
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-[var(--bg)]/90 via-[var(--bg)]/84 to-[var(--bg)]/92" />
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
            <p className="kicker">{categoryName(item.category, lang)}</p>
            <h3 className="font-display mt-3 text-5xl font-bold leading-[1.15] sm:text-6xl">
              {itemName(item, lang)}
            </h3>
            <div aria-hidden className="ornament mt-5 md:justify-start"><span /></div>
            <p className="mx-auto mt-4 max-w-md text-[1.05rem] leading-8 text-[var(--dim)] md:mx-0">
              {itemDesc(item, lang)}
            </p>
            <div className="mt-7 flex items-center justify-center gap-4 md:justify-start">
              <span className="font-price gold-text text-4xl font-bold">
                {item.priceHalalas !== null ? <Price halalas={item.priceHalalas} lang={lang} /> : t.askUs}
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
}: {
  lang: Lang;
  menu: MenuItem[];
  loading: boolean;
  cart: Cart;
  onAdd: (item: MenuItem) => void;
  onOrder: () => void;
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
      <section className="relative -mx-4 overflow-hidden sm:-mx-6 py-16 text-center sm:py-24">
        <img src={bgCounter} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div aria-hidden className="absolute inset-0 bg-[var(--bg)]/86 backdrop-blur-[1px]" />
        <Reveal className="relative mx-auto max-w-2xl px-5">
          <img
            src={logoImg}
            alt={t.logoAlt}
            className="animate-float mx-auto h-[4.5rem] w-[4.5rem] rounded-[1.4rem] object-cover shadow-[0_20px_44px_rgba(24,14,4,0.28)] ring-2 ring-[var(--accent)]/45"
          />
          <h1 dir="ltr" className="font-brand gold-text mt-6 text-7xl leading-none sm:text-8xl">Welo</h1>
          <div aria-hidden className="ornament mt-6"><span /></div>
          <p className="mx-auto mt-5 max-w-xl text-[1.05rem] leading-8 text-[var(--dim)]">{t.heroText}</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={onOrder}
              className="btn-sheen btn-gold rounded-full px-9 py-4 text-lg font-bold transition-all duration-300 hover:-translate-y-0.5 active:scale-95"
            >
              {t.orderNow}
            </button>
            <button
              type="button"
              onClick={onOrder}
              className="glass rounded-full px-9 py-4 text-lg font-bold text-[var(--accent)] transition-all duration-300 hover:-translate-y-0.5 hover:border-[var(--accent)]/70 active:scale-95"
            >
              {t.dineInCta}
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
                className="glass flex items-center gap-1.5 rounded-full px-4 py-2 shadow-sm"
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
        className="group -mx-4 overflow-hidden border-y border-[#f0c75e]/25 bg-[#171008] py-3.5 shadow-[inset_0_1px_0_rgba(240,199,94,0.15)] sm:-mx-6"
      >
        <div className="animate-marquee flex w-max items-center gap-8 pe-8 group-hover:[animation-play-state:paused]">
          {[...t.marquee, ...t.marquee].map((line, i) => (
            <span
              key={i}
              dir={lang === "ar" ? "rtl" : "ltr"}
              className="font-display flex items-center gap-8 whitespace-nowrap text-[1.05rem] font-bold text-[#e9d9b8]"
            >
              {line.split(/ر\.س|SAR/).length > 1 ? (
                <span>
                  {line.split(/ر\.س|SAR/)[0]}
                  <RiyalSymbol />
                  {line.split(/ر\.س|SAR/)[1]}
                </span>
              ) : (
                line
              )}
              <span aria-hidden className="h-[7px] w-[7px] rotate-45 bg-gradient-to-br from-[#f6d47c] to-[#d97706] shadow-[0_0_8px_rgba(240,199,94,0.6)]" />
            </span>
          ))}
        </div>
      </div>

      {/* منتج مميز واحد في كل قسم */}
      <section className="border-t border-[var(--border)] pt-14">
        <Reveal>
          <p className="text-center"><span className="kicker">{t.featuredKicker}</span></p>
          <h2 className="font-display mt-3 text-center text-4xl font-bold leading-tight sm:text-[3.4rem]">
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

      <section className="relative -mx-4 overflow-hidden sm:-mx-6 border-t border-[var(--border)] px-4 py-20 text-center">
        <img src={bgShelves} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-[#14100d]/82 via-[#14100d]/70 to-[#14100d]/88" />
        <Reveal className="relative text-[#f7f1e3]">
          <div aria-hidden className="ornament mb-5"><span /></div>
          <h2 className="font-display text-4xl font-bold sm:text-5xl">{t.drinksTitle}</h2>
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

/** المسافة بالمتر بين نقطتين — تُحسب على جهاز الزبون فقط. */
function distanceMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLng = rad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

const RELEASE_AFTER_MS = 10 * 60 * 1000;

/**
 * تحرير المكان تلقائياً عند خروج العميل: بموافقته يراقب المتصفح موقعه
 * وهو فاتح صفحة التتبع، والحساب كله على جهازه — لا يُرسل إلا
 * داخل/خارج والطوابع الزمنية. بعد ١٠ دقائق خارجاً يطلب التحرير
 * فتنفّذه الإدارة المفتوحة ويتحرر المكان للحجز.
 */
function SpotAutoRelease({
  code,
  reservationCode,
  lang,
}: {
  code: string;
  reservationCode: string;
  lang: Lang;
}) {
  const t = STR[lang];
  const cafe = useQuery({
    queryKey: ["cafeLocation"],
    queryFn: () => api.getCafeLocation(),
    staleTime: 60_000,
  });
  const location = cafe.data?.location ?? null;
  const [enabled, setEnabled] = useState(false);
  const [inside, setInside] = useState<boolean | null>(null);
  const [outsideSince, setOutsideSince] = useState<number | null>(null);
  const [denied, setDenied] = useState(false);
  const [requested, setRequested] = useState(false);
  const [now, setNow] = useState(Date.now());
  // محاكاة نسخة العرض فقط: خروج وهمي وتقديم الوقت للعرض
  const [simOutside, setSimOutside] = useState(false);
  const stateRef = useRef({ inside, outsideSince, requested });
  stateRef.current = { inside, outsideSince, requested };

  const report = (nextInside: boolean, since: number | null, release: boolean) => {
    if (!reservationCode) return;
    void api
      .reportPresence({
        orderCode: code,
        reservationCode,
        inside: nextInside,
        outsideSinceMs: since,
        releaseRequested: release,
      })
      .catch(() => undefined);
  };

  const applyInside = (nextInside: boolean) => {
    const prev = stateRef.current;
    if (prev.inside === nextInside && (nextInside || prev.outsideSince)) return;
    const since = nextInside ? null : Date.now();
    setInside(nextInside);
    setOutsideSince(since);
    report(nextInside, since, false);
  };

  useEffect(() => {
    if (!enabled || !location) return;
    setDenied(false);
    if (api.demoPresenceSimulation) {
      applyInside(!simOutside);
      return;
    }
    if (!("geolocation" in navigator)) {
      setDenied(true);
      return;
    }
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const dist = distanceMeters(
          pos.coords.latitude,
          pos.coords.longitude,
          location.lat,
          location.lng,
        );
        // هامش دقة GPS حتى لا يُحسب الجالس داخلاً خارجاً بالخطأ
        const effective = Math.max(0, dist - Math.min(pos.coords.accuracy || 0, 50));
        applyInside(effective <= location.radiusMeters);
      },
      () => setDenied(true),
      { enableHighAccuracy: true, maximumAge: 15_000, timeout: 30_000 },
    );
    return () => navigator.geolocation.clearWatch(watchId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, location, simOutside]);

  // عدّاد الخروج: تحديث كل ثانية، ونبضة حضور كل دقيقة،
  // وطلب التحرير عند اكتمال ١٠ دقائق خارجاً
  useEffect(() => {
    if (!enabled) return;
    const timer = window.setInterval(() => {
      setNow(Date.now());
      const s = stateRef.current;
      if (s.inside === false && s.outsideSince && !s.requested) {
        if (Date.now() - s.outsideSince >= RELEASE_AFTER_MS) {
          setRequested(true);
          report(false, s.outsideSince, true);
        }
      }
    }, 1000);
    const heartbeat = window.setInterval(() => {
      const s = stateRef.current;
      if (s.inside !== null) report(s.inside, s.outsideSince, s.requested);
    }, 60_000);
    return () => {
      window.clearInterval(timer);
      window.clearInterval(heartbeat);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled]);

  if (cafe.isLoading) return null;
  if (!location) {
    return (
      <div className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)]/60 px-4 py-3 text-start">
        <p className="font-bold">{t.releaseTitle}</p>
        <p className="mt-1 text-sm leading-6 text-[var(--dim)]">{t.releaseUnavailable}</p>
      </div>
    );
  }
  const outsideMs = outsideSince ? Math.max(0, now - outsideSince) : 0;
  const outsideMins = Math.floor(outsideMs / 60000);
  const leftMins = Math.max(0, Math.ceil((RELEASE_AFTER_MS - outsideMs) / 60000));
  return (
    <div className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)]/60 px-4 py-3 text-start">
      <p className="flex items-center gap-2 font-bold">
        <MapPin size={18} aria-hidden className="text-[var(--accent)]" />
        {t.releaseTitle}
      </p>
      {!enabled ? (
        <>
          <p className="mt-1 text-sm leading-6 text-[var(--dim)]">{t.releaseExplain}</p>
          <button
            type="button"
            onClick={() => setEnabled(true)}
            className="btn-gold mt-3 flex min-h-12 w-full items-center justify-center rounded-full px-5 py-3 font-bold transition active:scale-95"
          >
            {t.releaseBtn}
          </button>
        </>
      ) : (
        <>
          <p aria-live="polite" className="mt-1 font-semibold leading-7">
            {requested
              ? t.releaseRequested
              : denied
                ? t.releaseDenied
                : inside === null
                  ? t.releaseWaiting
                  : inside
                    ? t.releaseInside
                    : t.releaseOutside(outsideMins, leftMins)}
          </p>
          {api.demoPresenceSimulation && !requested ? (
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSimOutside(!simOutside)}
                className="min-h-11 rounded-full border border-[var(--border)] px-4 py-2 font-bold transition active:scale-95"
              >
                {simOutside ? t.simInside : t.simOutside}
              </button>
              {simOutside ? (
                <button
                  type="button"
                  onClick={() => {
                    const since = Date.now() - RELEASE_AFTER_MS;
                    setOutsideSince(since);
                    stateRef.current = { inside: false, outsideSince: since, requested: false };
                  }}
                  className="min-h-11 rounded-full border border-[var(--border)] px-4 py-2 font-bold transition active:scale-95"
                >
                  {t.simFast}
                </button>
              ) : null}
            </div>
          ) : null}
          {!requested ? (
            <button
              type="button"
              onClick={() => {
                setEnabled(false);
                setInside(null);
                setOutsideSince(null);
                setSimOutside(false);
                report(true, null, false);
              }}
              className="mt-3 min-h-11 rounded-full border border-[var(--border)] px-4 py-2 font-bold transition active:scale-95"
            >
              {t.releaseStop}
            </button>
          ) : null}
        </>
      )}
    </div>
  );
}

/* ---------------- طلباتي: حفظ على الجهاز + حساب + استعادة ---------------- */

export interface SavedOrder {
  code: string;
  phone: string;
  fulfillment: "pickup" | "dine_in";
  spotLabel: string;
  date: string;
  time: string;
  totalHalalas: number;
  reservationCode: string;
  createdAt: string;
}

const MY_ORDERS_KEY = "welo-my-orders-v1";
const CART_KEY = "welo-cart-v1";
const CUSTOMER_KEY = "welo-customer-v1";

function loadSavedOrders(): SavedOrder[] {
  try {
    const raw = localStorage.getItem(MY_ORDERS_KEY);
    const parsed = raw ? (JSON.parse(raw) as SavedOrder[]) : [];
    return Array.isArray(parsed) ? parsed.filter((o) => o && o.code) : [];
  } catch {
    return [];
  }
}
function persistSavedOrders(orders: SavedOrder[]) {
  try {
    localStorage.setItem(MY_ORDERS_KEY, JSON.stringify(orders.slice(0, 20)));
  } catch {
    /* التخزين غير متاح — الطلب يبقى برقمه */
  }
}
function saveOrderToDevice(order: SavedOrder) {
  const rest = loadSavedOrders().filter((o) => o.code !== order.code);
  persistSavedOrders([order, ...rest]);
}
function loadCart(): Cart {
  try {
    const raw = localStorage.getItem(CART_KEY);
    const parsed = raw ? (JSON.parse(raw) as Cart) : {};
    if (!parsed || typeof parsed !== "object") return {};
    return Object.fromEntries(
      Object.entries(parsed).filter(
        ([, qty]) => typeof qty === "number" && qty > 0 && qty <= 20,
      ),
    );
  } catch {
    return {};
  }
}
function loadCustomer(): { name: string; phone: string } {
  try {
    const raw = localStorage.getItem(CUSTOMER_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return {
      name: typeof parsed?.name === "string" ? parsed.name : "",
      phone: typeof parsed?.phone === "string" ? parsed.phone : "",
    };
  } catch {
    return { name: "", phone: "" };
  }
}
function saveCustomer(name: string, phone: string) {
  try {
    localStorage.setItem(CUSTOMER_KEY, JSON.stringify({ name, phone }));
  } catch {
    /* تجاهل */
  }
}


function SavedOrderCard({
  order,
  lang,
  onTrack,
  onRemove,
}: {
  order: SavedOrder;
  lang: Lang;
  onTrack: (order: SavedOrder) => void;
  onRemove?: (code: string) => void;
}) {
  const t = STR[lang];
  const status = useQuery({
    queryKey: ["orderStatus", order.code],
    queryFn: () => api.orderStatus({ code: order.code }),
    refetchInterval: 10000,
  });
  const st = status.data?.status ?? null;
  const active = st !== null && ["new", "accepted", "preparing", "ready"].includes(st);
  return (
    <article
      className={`premium-card rounded-[1.6rem] p-5 ${active ? "ring-2 ring-[var(--accent)]/50" : ""}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p dir="ltr" className="font-price text-2xl font-bold tracking-wide">{order.code}</p>
        <span
          className={`rounded-full px-3 py-1.5 text-sm font-bold ${
            active
              ? "bg-[var(--accent)] text-[var(--on-accent)]"
              : "bg-[var(--surface-2)] text-[var(--dim)]"
          }`}
        >
          {st ? (t.orderStatusAr[st] ?? st) : "…"}
        </span>
      </div>
      <p className="mt-2 font-semibold text-[var(--dim)]">
        {order.fulfillment === "dine_in"
          ? `${t.dineIn}${order.spotLabel ? ` · ${order.spotLabel}` : ""}${order.date ? ` · ${order.date}` : ""}${order.time ? ` · ${timeLabel(order.time, lang)}` : ""}`
          : t.pickup}
        {" · "}
        <Price halalas={order.totalHalalas} lang={lang} />
      </p>
      {status.data?.spotReleased ? (
        <p className="mt-1 text-sm font-bold text-emerald-600 dark:text-emerald-300">
          {t.releaseDone}
        </p>
      ) : null}
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => onTrack(order)}
          className="btn-gold flex min-h-12 flex-1 basis-40 items-center justify-center rounded-full px-5 py-3 font-bold transition active:scale-95"
        >
          {t.trackOrder}
        </button>
        {onRemove ? (
          <button
            type="button"
            onClick={() => onRemove(order.code)}
            className="min-h-12 rounded-full border border-[var(--border)] px-4 py-3 font-bold transition active:scale-95"
          >
            {t.removeOrder}
          </button>
        ) : null}
      </div>
    </article>
  );
}

function AccountBox({
  lang,
  profile,
  onLoggedIn,
}: {
  lang: Lang;
  profile: CustomerProfile | null;
  onLoggedIn: (profile: CustomerProfile) => void;
}) {
  const t = STR[lang];
  const [error, setError] = useState("");
  const logout = useMutation({ mutationFn: () => api.logoutCustomer() });
  const google = useMutation({
    mutationFn: () => api.loginWithGoogle(),
    onSuccess: (result) => {
      if (result.uid) {
        setError("");
        onLoggedIn(result);
      }
    },
    onError: (err) => setError(err instanceof Error ? err.message : t.errOrder),
  });

  if (profile) {
    return (
      <div className="premium-card rounded-[1.6rem] p-5">
        <p className="text-lg font-bold">{t.welcomeBack(profile.name)}</p>
        <p className="mt-1 font-semibold text-[var(--dim)]">{t.accountOrdersNote}</p>
        <button
          type="button"
          disabled={logout.isPending}
          onClick={() => logout.mutate()}
          className="mt-4 min-h-12 rounded-full border border-[var(--border)] px-6 py-3 font-bold transition active:scale-95 disabled:opacity-50"
        >
          {t.logout}
        </button>
      </div>
    );
  }
  return (
    <div className="premium-card rounded-[1.6rem] p-5">
      <p className="text-lg font-bold">{t.account}</p>
      <p className="mt-1 text-sm leading-6 text-[var(--dim)]">{t.loginSub}</p>
      <button
        type="button"
        disabled={google.isPending}
        onClick={() => google.mutate()}
        className="mt-4 flex min-h-12 w-full items-center justify-center gap-2.5 rounded-full border border-[var(--border)] bg-white px-6 py-3 text-lg font-bold text-[#1f1f1f] shadow transition active:scale-95 disabled:opacity-50"
      >
        <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden>
          <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z"/>
          <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/>
          <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/>
          <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/>
        </svg>
        {google.isPending ? "…" : t.googleLogin}
      </button>
      {error ? (
        <p role="alert" className="mt-3 font-semibold text-red-500">{error}</p>
      ) : null}
      <p className="mt-3 text-center text-sm text-[var(--dim)]">{t.guestNote}</p>
    </div>
  );
}


/* ---------------- شاشة الدخول الأولى ---------------- */

function GoogleG() {
  return (
    <svg width="22" height="22" viewBox="0 0 48 48" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z"/>
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/>
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/>
      <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/>
    </svg>
  );
}

function WelcomeGate({
  lang, profile, loading, onLangChange, onLoggedIn, onGuest, onContinue,
}: {
  lang: Lang;
  profile: CustomerProfile | null;
  loading: boolean;
  onLangChange: (lang: Lang) => void;
  onLoggedIn: (profile: CustomerProfile) => void;
  onGuest: () => void;
  onContinue: () => void;
}) {
  const t = STR[lang];
  const [error, setError] = useState("");
  const google = useMutation({
    mutationFn: () => api.loginWithGoogle(),
    onSuccess: (result) => { if (result.uid) { setError(""); onLoggedIn(result); } },
    onError: () => setError(t.welcomeGoogleErr),
  });
  return (
    <div className="fixed inset-0 z-[80] overflow-y-auto bg-[#0f0c09] text-[#f3e9d6]" role="dialog" aria-modal="true" aria-label={t.welcomeGateTitle}>
      <video src={filmBgMp4} poster={filmPoster} autoPlay muted loop playsInline className="fixed inset-0 h-full w-full object-cover" />
      <div className="fixed inset-0 bg-gradient-to-b from-black/55 via-black/35 to-[#0f0c09]/92" />
      <div className="relative mx-auto flex min-h-dvh w-full max-w-lg flex-col px-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-[calc(1.25rem+env(safe-area-inset-top))]">
        <div className="flex items-center justify-between">
          <img src={logoImg} alt="Welo" className="h-12 w-12 rounded-full object-cover ring-2 ring-[#eec25f]/60" />
          <button type="button" onClick={() => onLangChange(lang === "ar" ? "en" : "ar")} className="min-h-11 rounded-full bg-black/35 px-4 py-2 font-bold backdrop-blur transition active:scale-95">
            {t.langToggle}
          </button>
        </div>
        <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
          <p dir="ltr" className="font-brand text-7xl leading-none drop-shadow-[0_6px_30px_rgba(0,0,0,0.65)] sm:text-8xl">Welo</p>
          <h1 className="font-display mt-5 text-4xl font-bold">{t.welcomeGateTitle}</h1>
          <p className="mt-3 max-w-md text-base leading-8 text-[#f3e9d6]/88">{t.welcomeGateSub}</p>
        </div>
        <div className="rounded-[1.8rem] border border-white/14 bg-black/45 p-4 shadow-2xl backdrop-blur-xl sm:p-5">
          {loading ? (
            <p className="flex min-h-14 items-center justify-center gap-2 text-lg font-bold">
              <Loader2 size={22} className="animate-spin" /> {t.welcomeLoading}
            </p>
          ) : (
            <div className="grid gap-3">
              {profile ? (
                <>
                  <p className="text-center font-bold text-[#eec25f]">{t.currentAccount}: {profile.name || profile.googleName}</p>
                  <button type="button" onClick={onContinue} className="btn-gold flex min-h-14 w-full items-center justify-center rounded-full px-6 py-3.5 text-lg font-black transition active:scale-95">
                    {t.continueAs(profile.name || profile.googleName)}
                  </button>
                </>
              ) : null}
              <button type="button" disabled={google.isPending} onClick={() => google.mutate()} className="flex min-h-14 w-full items-center justify-center gap-3 rounded-full bg-white px-6 py-3.5 text-lg font-black text-[#1f1f1f] shadow-xl transition active:scale-95 disabled:opacity-60">
                {google.isPending ? <Loader2 size={22} className="animate-spin" /> : <GoogleG />}
                <span>{t.googleLogin}<span className="block text-[13px] font-semibold text-black/55">{t.googleEnterSub}</span></span>
              </button>
              <button type="button" onClick={onGuest} className={`flex min-h-14 w-full items-center justify-center rounded-full px-6 py-3.5 text-lg font-black transition active:scale-95 ${error ? "btn-gold" : "border border-white/35 bg-white/8 text-[#f3e9d6] backdrop-blur"}`}>
                <span>{t.guestEnter}<span className="block text-[13px] font-semibold opacity-70">{t.guestEnterSub}</span></span>
              </button>
              {error ? <p role="alert" className="text-center font-bold leading-7 text-[#ffb4a2]">{error}</p> : null}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* --------------------------- «حسابي» --------------------------- */

/** صورة حساب جوجل أو الحرف الأول من الاسم، وللضيف أيقونة مستخدم. */
function CustomerAvatar({
  profile,
  size = "sm",
}: {
  profile: CustomerProfile | null;
  size?: "sm" | "lg";
}) {
  const [imgError, setImgError] = useState(false);
  const box = size === "lg" ? "h-20 w-20 text-3xl" : "h-8 w-8 text-sm";
  const initial = (profile?.name || profile?.googleName || "").trim().charAt(0);
  if (profile?.photoURL && !imgError) {
    return (
      <img
        src={profile.photoURL}
        alt=""
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`${box} shrink-0 rounded-full object-cover ring-2 ring-[var(--accent)]/50`}
      />
    );
  }
  return (
    <span
      aria-hidden
      className={`${box} flex shrink-0 items-center justify-center rounded-full bg-[var(--accent)]/18 font-black text-[var(--accent)] ring-2 ring-[var(--accent)]/40`}
    >
      {initial || <User size={size === "lg" ? 36 : 17} />}
    </span>
  );
}

/** مفتاح اختيار مقسّم (محلي/سفري، صباحي/ليلي، عربي/English) بلمس مريح. */
function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  disabled = false,
}: {
  label: string;
  value: T;
  options: { key: T; label: string; icon?: ReactNode }[];
  onChange: (next: T) => void;
  disabled?: boolean;
}) {
  return (
    <fieldset>
      <legend className={labelCls}>{label}</legend>
      <div
        role="group"
        aria-label={label}
        className="flex gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-2)]/60 p-1.5"
      >
        {options.map((option) => (
          <button
            key={option.key}
            type="button"
            aria-pressed={value === option.key}
            disabled={disabled}
            onClick={() => onChange(option.key)}
            className={`flex min-h-12 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full px-2 py-3 text-base font-bold transition-all duration-300 active:scale-95 disabled:opacity-60 ${
              value === option.key ? "btn-gold" : "text-[var(--dim)] hover:text-[var(--text)]"
            }`}
          >
            {option.icon}
            <span className="truncate">{option.label}</span>
          </button>
        ))}
      </div>
    </fieldset>
  );
}

const ACTIVE_STATUSES = ["new", "accepted", "preparing", "ready"];

/**
 * ملخص الطلبات في «حسابي»: يدمج طلبات الجهاز وطلبات الحساب بنفس منطق
 * «طلباتي»، ويعدّ الكل والجاري، ويبرز أحدث طلب جارٍ.
 */
function OrdersSummaryCard({
  lang,
  profile,
  onOpenOrders,
}: {
  lang: Lang;
  profile: CustomerProfile | null;
  onOpenOrders: () => void;
}) {
  const t = STR[lang];
  const [deviceOrders] = useState<SavedOrder[]>(() => loadSavedOrders());
  const accountOrders = useQuery({
    queryKey: ["myAccountOrders", profile?.uid ?? ""],
    queryFn: () => api.getMyAccountOrders(),
    enabled: Boolean(profile),
    refetchInterval: profile ? 15000 : false,
  });
  const merged = useMemo(() => {
    const byCode = new Map<string, SavedOrder & { status?: string }>();
    for (const o of deviceOrders) byCode.set(o.code, { ...o });
    for (const o of accountOrders.data?.orders ?? []) {
      const existing = byCode.get(o.code);
      if (existing) {
        existing.status = o.status;
      } else {
        byCode.set(o.code, {
          code: o.code,
          phone: profile?.phone ?? "",
          fulfillment: o.fulfillment,
          spotLabel: o.spotLabel,
          date: o.date,
          time: o.time,
          totalHalalas: o.totalHalalas,
          reservationCode: o.reservationCode,
          createdAt: o.createdAt,
          status: o.status,
        });
      }
    }
    return [...byCode.values()].sort((a, b) =>
      (b.createdAt || "").localeCompare(a.createdAt || ""),
    );
  }, [deviceOrders, accountOrders.data, profile?.phone]);
  // حالة طلبات الجهاز فقط التي لا نعرفها من الحساب
  const unknownCodes = merged.filter((o) => !o.status).slice(0, 20).map((o) => o.code);
  const statuses = useQueries({
    queries: unknownCodes.map((code) => ({
      queryKey: ["orderStatus", code],
      queryFn: () => api.orderStatus({ code }),
      refetchInterval: 10000,
    })),
  });
  const statusByCode = new Map<string, string>();
  merged.forEach((o) => {
    if (o.status) statusByCode.set(o.code, o.status);
  });
  unknownCodes.forEach((code, i) => {
    const st = statuses[i]?.data?.status;
    if (st) statusByCode.set(code, st);
  });
  const active = merged.filter((o) => ACTIVE_STATUSES.includes(statusByCode.get(o.code) ?? ""));
  const firstActive = active[0];

  return (
    <section className="premium-card rounded-[1.6rem] p-5">
      <h3 className="text-lg font-bold">{profile ? t.ordersSummary : t.deviceOrdersSummary}</h3>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface-2)]/55 px-4 py-4 text-center">
          <p className="font-price text-4xl font-bold leading-none">{merged.length}</p>
          <p className="mt-1.5 text-sm font-bold text-[var(--dim)]">{t.totalOrders}</p>
        </div>
        <div className="rounded-3xl border border-[var(--accent)]/35 bg-[var(--accent)]/10 px-4 py-4 text-center">
          <p className="font-price gold-text text-4xl font-bold leading-none">{active.length}</p>
          <p className="mt-1.5 text-sm font-bold text-[var(--dim)]">{t.activeOrders}</p>
        </div>
      </div>
      {firstActive ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-3xl border-2 border-[var(--accent)]/55 bg-[var(--surface)] px-4 py-3.5">
          <div className="min-w-0">
            <p className="text-sm font-bold text-[var(--accent)]">{t.activeOrder}</p>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-2 font-bold">
              <span dir="ltr" className="font-price text-lg">{firstActive.code}</span>
              <span className="text-[var(--dim)]">
                {t.orderStatusAr[statusByCode.get(firstActive.code) ?? ""] ?? ""}
              </span>
              <Price halalas={firstActive.totalHalalas} lang={lang} />
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenOrders}
            className="btn-gold min-h-11 shrink-0 rounded-full px-5 py-2.5 font-bold transition active:scale-95"
          >
            {t.trackOrder}
          </button>
        </div>
      ) : (
        <p className="mt-4 font-semibold text-[var(--dim)]">
          {merged.length === 0 ? t.noOrders : t.noActiveOrders}
        </p>
      )}
      <button
        type="button"
        onClick={onOpenOrders}
        className="mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-full border border-[var(--border)] px-6 py-3 font-bold transition active:scale-95"
      >
        <ClipboardList size={19} />
        {t.viewMyOrders}
      </button>
    </section>
  );
}

/** سلّة محفوظة: عدد الأصناف وإجماليها إن توفر المنيو، وزر إكمال الطلب. */
function SavedCartCard({
  lang,
  menu,
  cart,
  onOpenMenu,
}: {
  lang: Lang;
  menu: MenuItem[];
  cart: Cart;
  onOpenMenu: () => void;
}) {
  const t = STR[lang];
  const lines = menu.filter((item) => (cart[item.id] ?? 0) > 0);
  const count =
    menu.length > 0
      ? lines.reduce((sum, item) => sum + (cart[item.id] ?? 0), 0)
      : Object.values(cart).reduce((sum, qty) => sum + qty, 0);
  const total = lines
    .filter((item) => item.available && item.priceHalalas !== null)
    .reduce((sum, item) => sum + (item.priceHalalas ?? 0) * (cart[item.id] ?? 0), 0);
  return (
    <section className="premium-card rounded-[1.6rem] p-5">
      <h3 className="flex items-center gap-2 text-lg font-bold">
        <ShoppingBag size={20} className="text-[var(--accent)]" />
        {t.savedCart}
      </h3>
      {count === 0 ? (
        <p className="mt-2 font-semibold leading-7 text-[var(--dim)]">{t.cartEmptyAccount}</p>
      ) : (
        <p className="mt-2 text-lg font-bold">
          {t.cartSummary(count)}
          {menu.length > 0 ? (
            <>
              {" · "}
              <Price halalas={total} lang={lang} />
            </>
          ) : null}
        </p>
      )}
      <button
        type="button"
        onClick={onOpenMenu}
        className="btn-gold mt-4 flex min-h-12 w-full items-center justify-center rounded-full px-6 py-3 text-lg font-bold transition active:scale-95"
      >
        {count === 0 ? t.seeMenu : t.goCheckout}
      </button>
    </section>
  );
}

function AccountView({
  lang,
  theme,
  profile,
  menu,
  cart,
  onThemeChange,
  onLangChange,
  onLoggedIn,
  onProfileUpdated,
  onAccountDeleted,
  onOpenOrders,
  onOpenMenu,
  onSwitchAccount,
}: {
  lang: Lang;
  theme: "dark" | "light";
  profile: CustomerProfile | null;
  menu: MenuItem[];
  cart: Cart;
  onThemeChange: (theme: "dark" | "light") => void;
  onLangChange: (lang: Lang) => void;
  onLoggedIn: (profile: CustomerProfile) => void;
  onProfileUpdated: (profile: CustomerProfile) => void;
  onAccountDeleted: () => void;
  onOpenOrders: () => void;
  onOpenMenu: () => void;
  onSwitchAccount: () => void;
}) {
  const t = STR[lang];
  const [name, setName] = useState(profile?.name ?? "");
  const [phone, setPhone] = useState(profile?.phone ?? "");
  const [preferred, setPreferred] = useState<"pickup" | "dine_in">(
    profile?.preferredFulfillment ?? "pickup",
  );
  const [nameError, setNameError] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [feedback, setFeedback] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const save = useMutation({
    mutationFn: (args: {
      name: string;
      phone: string;
      preferredFulfillment: "pickup" | "dine_in";
      theme: "dark" | "light";
      lang: Lang;
    }) => api.updateCustomerProfile(args),
    onSuccess: (next) => {
      onProfileUpdated(next);
      setFeedback({ kind: "ok", text: STR[next.lang].profileSaved });
    },
    onError: (err) =>
      setFeedback({
        kind: "err",
        text: lang === "ar" && err instanceof Error ? err.message : t.profileSaveErr,
      }),
  });

  // المظهر واللغة يطبَّقان فوراً على الجهاز، ويُحفظان في الحساب مباشرة إن سجّل دخوله
  const applyTheme = (next: "dark" | "light") => {
    onThemeChange(next);
    if (profile && next !== theme) {
      setFeedback(null);
      save.mutate({
        name: name.trim() || profile.name,
        phone: phone.trim() ? (normalizeSaudiPhone(phone) ?? profile.phone) : "",
        preferredFulfillment: preferred,
        theme: next,
        lang,
      });
    }
  };
  const applyLang = (next: Lang) => {
    onLangChange(next);
    if (profile && next !== lang) {
      setFeedback(null);
      save.mutate({
        name: name.trim() || profile.name,
        phone: phone.trim() ? (normalizeSaudiPhone(phone) ?? profile.phone) : "",
        preferredFulfillment: preferred,
        theme,
        lang: next,
      });
    }
  };

  const logout = useMutation({ mutationFn: () => api.logoutCustomer() });
  const deleteAccount = useMutation({
    mutationFn: () => api.deleteCustomerProfile(),
    onSuccess: () => {
      setConfirmDelete(false);
      onAccountDeleted();
    },
    onError: (err) =>
      setDeleteError(lang === "ar" && err instanceof Error ? err.message : t.deleteErr),
  });

  useEffect(() => {
    if (!confirmDelete) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setConfirmDelete(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [confirmDelete]);

  const themeLangControls = (
    <div className="grid gap-5">
      <Segmented
        label={t.themeLabel}
        value={theme}
        disabled={save.isPending}
        onChange={applyTheme}
        options={[
          { key: "light", label: t.lightTheme, icon: <Sun size={18} /> },
          { key: "dark", label: t.darkTheme, icon: <Moon size={18} /> },
        ]}
      />
      <Segmented
        label={t.langLabel}
        value={lang}
        disabled={save.isPending}
        onChange={applyLang}
        options={[
          { key: "ar", label: "عربي" },
          { key: "en", label: "English" },
        ]}
      />
    </div>
  );

  if (!profile) {
    return (
      <section className="mx-auto max-w-2xl py-10">
        <h2 className="font-display text-4xl font-bold">{t.accountTitle}</h2>
        <p className="mt-2 leading-7 text-[var(--dim)]">{t.accountSub}</p>
        <div className="premium-card mt-6 rounded-[1.8rem] p-6">
          <div className="flex items-center gap-4">
            <CustomerAvatar profile={null} size="lg" />
            <div className="min-w-0">
              <p className="text-2xl font-black">{t.guest}</p>
              <p className="mt-0.5 font-semibold text-[var(--dim)]">{t.guestTitle}</p>
            </div>
          </div>
          <ul className="mt-5 grid gap-2.5">
            {[t.guestBenefit1, t.guestBenefit2, t.guestBenefit3].map((benefit) => (
              <li key={benefit} className="flex items-start gap-2.5 font-semibold leading-7">
                <span className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--accent)]/16 text-[var(--accent)]">
                  <Check size={15} />
                </span>
                {benefit}
              </li>
            ))}
          </ul>
        </div>
        <div className="mt-5">
          <AccountBox lang={lang} profile={null} onLoggedIn={onLoggedIn} />
          <button type="button" onClick={onSwitchAccount} className="mt-3 flex min-h-12 w-full items-center justify-center rounded-full border border-[var(--border)] px-6 py-3 font-bold transition active:scale-95">
            {t.switchAccount}
          </button>
        </div>
        <section className="premium-card mt-5 rounded-[1.6rem] p-5">
          <h3 className="mb-4 text-lg font-bold">{t.preferences}</h3>
          {themeLangControls}
        </section>
        <div className="mt-5 grid gap-5">
          <OrdersSummaryCard lang={lang} profile={null} onOpenOrders={onOpenOrders} />
          <SavedCartCard lang={lang} menu={menu} cart={cart} onOpenMenu={onOpenMenu} />
        </div>
      </section>
    );
  }

  const submitSave = (event: FormEvent) => {
    event.preventDefault();
    const trimmedName = name.trim();
    const normalizedPhone = phone.trim() ? normalizeSaudiPhone(phone) : "";
    setNameError(trimmedName ? "" : t.errName);
    setPhoneError(normalizedPhone === null ? t.errPhone : "");
    if (!trimmedName || normalizedPhone === null) return;
    setFeedback(null);
    save.mutate({
      name: trimmedName,
      phone: normalizedPhone,
      preferredFulfillment: preferred,
      theme,
      lang,
    });
  };

  return (
    <section className="mx-auto max-w-2xl py-10">
      <h2 className="font-display text-4xl font-bold">{t.accountTitle}</h2>
      <p className="mt-2 leading-7 text-[var(--dim)]">{t.accountSub}</p>

      <div className="premium-card mt-6 rounded-[1.8rem] p-6">
        <div className="flex flex-wrap items-center gap-4">
          <CustomerAvatar profile={profile} size="lg" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-2xl font-black">{profile.name || profile.googleName}</p>
            {profile.email ? (
              <p dir="ltr" className="mt-0.5 truncate text-start font-semibold text-[var(--dim)]">
                {profile.email}
              </p>
            ) : null}
          </div>
        </div>
        <dl className="mt-5 grid gap-3 sm:grid-cols-2">
          <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface-2)]/55 px-4 py-3.5">
            <dt className="text-sm font-bold text-[var(--dim)]">
              {t.googleNameLabel} · {t.fromGoogle}
            </dt>
            <dd className="mt-1 truncate text-base font-bold">{profile.googleName || "—"}</dd>
          </div>
          <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface-2)]/55 px-4 py-3.5">
            <dt className="text-sm font-bold text-[var(--dim)]">
              {t.emailLabel} · {t.fromGoogle}
            </dt>
            <dd dir="ltr" className="mt-1 truncate text-start text-base font-bold">
              {profile.email || "—"}
            </dd>
          </div>
        </dl>
      </div>

      <form className="premium-card mt-5 rounded-[1.6rem] p-5" onSubmit={submitSave} noValidate>
        <div className="grid gap-5">
          <Field
            label={t.displayName}
            htmlFor="account-name"
            required
            requiredWord={t.requiredWord}
            error={nameError || undefined}
            errorId="account-name-error"
          >
            <input
              id="account-name"
              name="name"
              type="text"
              maxLength={60}
              autoComplete="name"
              aria-invalid={nameError ? true : undefined}
              aria-describedby={nameError ? "account-name-error" : undefined}
              className={inputCls + (nameError ? inputErrCls : "")}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setNameError("");
              }}
              placeholder={t.namePh}
            />
          </Field>
          <Field
            label={t.phone}
            htmlFor="account-phone"
            hint={t.phoneHint}
            hintId="account-phone-hint"
            error={phoneError || undefined}
            errorId="account-phone-error"
          >
            <input
              id="account-phone"
              name="phone"
              type="tel"
              maxLength={20}
              autoComplete="tel"
              inputMode="tel"
              aria-invalid={phoneError ? true : undefined}
              aria-describedby={phoneError ? "account-phone-error" : "account-phone-hint"}
              className={inputCls + (phoneError ? inputErrCls : "")}
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                setPhoneError("");
              }}
              onBlur={() => {
                const normalized = normalizeSaudiPhone(phone);
                if (normalized) setPhone(normalized);
              }}
              placeholder="05xxxxxxxx"
              dir="ltr"
            />
          </Field>
          <Segmented
            label={t.preferredOrder}
            value={preferred}
            onChange={setPreferred}
            options={[
              { key: "dine_in", label: t.dineIn },
              { key: "pickup", label: t.pickup },
            ]}
          />
          {themeLangControls}
        </div>
        {feedback ? (
          <p
            role={feedback.kind === "err" ? "alert" : "status"}
            className={`mt-4 flex items-center gap-2 rounded-2xl px-4 py-3 font-bold leading-7 ${
              feedback.kind === "ok"
                ? "bg-emerald-50 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200"
                : "bg-red-50 text-red-900 dark:bg-red-950/50 dark:text-red-200"
            }`}
          >
            {feedback.kind === "ok" ? <CheckCircle2 size={20} className="shrink-0" /> : null}
            {feedback.text}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={save.isPending}
          className="btn-gold mt-5 flex min-h-13 w-full items-center justify-center gap-2 rounded-full px-6 py-3.5 text-lg font-bold transition active:scale-95 disabled:opacity-50"
        >
          {save.isPending ? <Loader2 size={20} className="animate-spin" /> : null}
          {save.isPending ? t.savingProfile : t.saveProfile}
        </button>
      </form>

      <div className="mt-5 grid gap-5">
        <OrdersSummaryCard lang={lang} profile={profile} onOpenOrders={onOpenOrders} />
        <SavedCartCard lang={lang} menu={menu} cart={cart} onOpenMenu={onOpenMenu} />
      </div>

      <section className="premium-card mt-5 rounded-[1.6rem] p-5">
        <button
          type="button"
          onClick={onSwitchAccount}
          className="mb-3 flex min-h-12 w-full items-center justify-center rounded-full border border-[var(--border)] px-6 py-3 text-lg font-bold transition active:scale-95"
        >
          {t.switchAccount}
        </button>
        <button
          type="button"
          disabled={logout.isPending}
          onClick={() => logout.mutate()}
          className="flex min-h-12 w-full items-center justify-center rounded-full border border-[var(--border)] px-6 py-3 text-lg font-bold transition active:scale-95 disabled:opacity-50"
        >
          {logout.isPending ? t.signingOut : t.logout}
        </button>
        <button
          type="button"
          onClick={() => {
            setDeleteError("");
            setConfirmDelete(true);
          }}
          className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-full border border-red-300 px-6 py-3 font-bold text-red-700 transition active:scale-95 dark:border-red-800 dark:text-red-300"
        >
          <Trash2 size={19} />
          {t.deleteAccount}
        </button>
      </section>

      {confirmDelete ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-4 backdrop-blur-sm sm:items-center"
          onClick={() => !deleteAccount.isPending && setConfirmDelete(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-account-title"
            className="premium-card w-full max-w-md rounded-[1.8rem] p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 id="delete-account-title" className="text-2xl font-black">
              {t.deleteTitle}
            </h3>
            <p className="mt-3 leading-8 text-[var(--dim)]">{t.deleteExplain}</p>
            {deleteError ? (
              <p role="alert" className="mt-3 font-bold text-red-600 dark:text-red-300">
                {deleteError}
              </p>
            ) : null}
            <div className="mt-6 grid gap-3">
              <button
                type="button"
                disabled={deleteAccount.isPending}
                onClick={() => deleteAccount.mutate()}
                className="flex min-h-13 w-full items-center justify-center gap-2 rounded-full bg-red-600 px-6 py-3.5 text-lg font-bold text-white shadow-lg transition active:scale-95 disabled:opacity-50"
              >
                {deleteAccount.isPending ? <Loader2 size={20} className="animate-spin" /> : <Trash2 size={19} />}
                {deleteAccount.isPending ? t.deletingAccount : t.deleteConfirm}
              </button>
              <button
                type="button"
                disabled={deleteAccount.isPending}
                onClick={() => setConfirmDelete(false)}
                className="min-h-12 w-full rounded-full border border-[var(--border)] px-6 py-3 font-bold transition active:scale-95 disabled:opacity-50"
              >
                {t.cancel}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function MyOrdersView({
  lang,
  profile,
  onLoggedIn,
}: {
  lang: Lang;
  profile: CustomerProfile | null;
  onLoggedIn: (profile: CustomerProfile) => void;
}) {
  const t = STR[lang];
  const [deviceOrders, setDeviceOrders] = useState<SavedOrder[]>(() => loadSavedOrders());
  const [tracking, setTracking] = useState<SavedOrder | null>(null);
  const [recoverCode, setRecoverCode] = useState("");
  const [recoverPhone, setRecoverPhone] = useState(() => loadCustomer().phone);
  const [recoverError, setRecoverError] = useState("");
  const [recoverOk, setRecoverOk] = useState("");
  const attemptsRef = useRef<{ count: number; until: number }>({ count: 0, until: 0 });

  const accountOrders = useQuery({
    queryKey: ["myAccountOrders", profile?.uid ?? ""],
    queryFn: () => api.getMyAccountOrders(),
    enabled: Boolean(profile),
    refetchInterval: profile ? 15000 : false,
  });

  const merged = useMemo(() => {
    const byCode = new Map<string, SavedOrder>();
    for (const o of deviceOrders) byCode.set(o.code, o);
    for (const o of accountOrders.data?.orders ?? []) {
      if (!byCode.has(o.code)) {
        byCode.set(o.code, {
          code: o.code,
          phone: profile?.phone ?? "",
          fulfillment: o.fulfillment,
          spotLabel: o.spotLabel,
          date: o.date,
          time: o.time,
          totalHalalas: o.totalHalalas,
          reservationCode: o.reservationCode,
          createdAt: o.createdAt,
        });
      }
    }
    return [...byCode.values()].sort((a, b) =>
      (b.createdAt || "").localeCompare(a.createdAt || ""),
    );
  }, [deviceOrders, accountOrders.data, profile?.phone]);

  const recover = useMutation({
    mutationFn: () => api.recoverOrder({ code: recoverCode, phone: recoverPhone }),
    onSuccess: (result) => {
      attemptsRef.current = { count: 0, until: 0 };
      const saved: SavedOrder = {
        code: result.code,
        phone: normalizeSaudiPhone(recoverPhone) ?? recoverPhone,
        fulfillment: result.fulfillment,
        spotLabel: result.spotLabel,
        date: result.date,
        time: result.time,
        totalHalalas: result.totalHalalas,
        reservationCode: result.reservationCode,
        createdAt: new Date().toISOString(),
      };
      saveOrderToDevice(saved);
      setDeviceOrders(loadSavedOrders());
      setRecoverError("");
      setRecoverOk(t.recoverOk);
      setTracking(saved);
      // إن كان مسجلاً وبنفس الرقم، يُدمج في حسابه أيضاً
      if (profile) void api.linkDeviceOrders({ orders: [{ code: result.code, phone: saved.phone }] }).catch(() => undefined);
    },
    onError: (err) => {
      attemptsRef.current.count += 1;
      if (attemptsRef.current.count >= 5) {
        attemptsRef.current.until = Date.now() + 60_000;
        attemptsRef.current.count = 0;
      }
      setRecoverOk("");
      setRecoverError(err instanceof Error ? err.message : t.errOrder);
    },
  });

  if (tracking) {
    return (
      <section className="mx-auto max-w-lg py-10">
        <button
          type="button"
          onClick={() => setTracking(null)}
          className="min-h-11 rounded-full border border-[var(--border)] px-5 py-2 font-bold transition active:scale-95"
        >
          ← {t.myOrders}
        </button>
        <div className="premium-card mx-auto mt-5 max-w-md rounded-[1.8rem] border-dashed p-6 text-center">
          <p className="text-sm font-bold text-[var(--dim)]">{t.orderCode}</p>
          <p dir="ltr" className="font-price gold-text mt-1 text-5xl font-bold leading-tight tracking-[0.08em]">
            {tracking.code}
          </p>
          <p className="mt-2 font-bold text-[var(--accent)]">
            <Price halalas={tracking.totalHalalas} lang={lang} /> · {t.payOnPickup}
          </p>
        </div>
        <OrderTracking
          code={tracking.code}
          lang={lang}
          reservationCode={tracking.reservationCode}
        />
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-2xl py-10">
      <h2 className="font-display text-4xl font-bold">{t.myOrdersTitle}</h2>
      <p className="mt-2 leading-7 text-[var(--dim)]">{t.myOrdersSub}</p>
      <div className="mt-6">
        <AccountBox lang={lang} profile={profile} onLoggedIn={onLoggedIn} />
      </div>
      <div className="mt-6 grid gap-4">
        {merged.length === 0 ? (
          <p className="premium-card rounded-[1.6rem] p-6 text-center font-semibold text-[var(--dim)]">
            {t.noOrders}
          </p>
        ) : (
          merged.map((order) => (
            <SavedOrderCard
              key={order.code}
              order={order}
              lang={lang}
              onTrack={setTracking}
              onRemove={
                deviceOrders.some((o) => o.code === order.code)
                  ? (code) => {
                      const next = loadSavedOrders().filter((o) => o.code !== code);
                      persistSavedOrders(next);
                      setDeviceOrders(next);
                    }
                  : undefined
              }
            />
          ))
        )}
      </div>
      <form
        className="premium-card mt-6 rounded-[1.6rem] p-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (Date.now() < attemptsRef.current.until) {
            setRecoverError(t.recoverTooMany);
            return;
          }
          setRecoverError("");
          setRecoverOk("");
          recover.mutate();
        }}
      >
        <p className="text-lg font-bold">{t.recoverTitle}</p>
        <p className="mt-1 text-sm leading-6 text-[var(--dim)]">{t.recoverSub}</p>
        <label className="mt-4 block">
          <span className={labelCls}>{t.orderCode}</span>
          <input
            className={inputCls}
            value={recoverCode}
            onChange={(e) => setRecoverCode(e.target.value.toUpperCase())}
            placeholder={t.orderCodePh}
            dir="ltr"
            autoComplete="off"
          />
        </label>
        <label className="mt-3 block">
          <span className={labelCls}>{t.phone}</span>
          <input
            className={inputCls}
            value={recoverPhone}
            onChange={(e) => setRecoverPhone(e.target.value)}
            placeholder="05xxxxxxxx"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            dir="ltr"
          />
        </label>
        {recoverError ? (
          <p role="alert" className="mt-3 font-semibold text-red-500">{recoverError}</p>
        ) : null}
        {recoverOk ? (
          <p role="status" className="mt-3 font-semibold text-emerald-600 dark:text-emerald-300">
            {recoverOk}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={recover.isPending}
          className="btn-gold mt-4 flex min-h-12 w-full items-center justify-center rounded-full px-6 py-3 text-lg font-bold transition active:scale-95 disabled:opacity-50"
        >
          {recover.isPending ? t.recovering : t.recoverBtn}
        </button>
      </form>
    </section>
  );
}

/** شريط طلب جارٍ يظهر عند إعادة فتح الموقع إن كان للزبون طلب نشط. */
function ActiveOrderBanner({
  lang,
  profile,
  onOpen,
}: {
  lang: Lang;
  profile: CustomerProfile | null;
  onOpen: () => void;
}) {
  const t = STR[lang];
  const [deviceOrders] = useState<SavedOrder[]>(() => loadSavedOrders());
  const accountOrders = useQuery({
    queryKey: ["myAccountOrders", profile?.uid ?? ""],
    queryFn: () => api.getMyAccountOrders(),
    enabled: Boolean(profile),
    refetchInterval: profile ? 15000 : false,
  });
  const codes = useMemo(() => {
    const set = new Set<string>();
    for (const o of deviceOrders.slice(0, 5)) set.add(o.code);
    for (const o of accountOrders.data?.orders.slice(0, 5) ?? []) set.add(o.code);
    return [...set].slice(0, 6);
  }, [deviceOrders, accountOrders.data]);
  const statuses = useQueries({
    queries: codes.map((code) => ({
      queryKey: ["orderStatus", code],
      queryFn: () => api.orderStatus({ code }),
      refetchInterval: 10000,
    })),
  });
  const activeIndex = statuses.findIndex((q) =>
    ["new", "accepted", "preparing", "ready"].includes(q.data?.status ?? ""),
  );
  if (activeIndex < 0) return null;
  const code = codes[activeIndex]!;
  const st = statuses[activeIndex]?.data?.status ?? "";
  return (
    <button
      type="button"
      onClick={onOpen}
      className="animate-alert-pulse mt-4 flex min-h-14 w-full flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-full border-2 border-[var(--accent)] bg-[var(--surface)] px-5 py-3 font-bold shadow-lg transition active:scale-95"
    >
      <span>{t.activeOrder}</span>
      <span dir="ltr" className="font-price text-lg">{code}</span>
      <span className="text-[var(--accent)]">{t.orderStatusAr[st] ?? st}</span>
      <span className="underline underline-offset-4">{t.trackOrder}</span>
    </button>
  );
}

/** تتبع حي لحالة الطلب بعد إرساله: قبول الإدارة ووقت التحضير والجاهزية. */
function OrderTracking({ code, lang, reservationCode: reservationCodeProp }: { code: string; lang: Lang; reservationCode?: string }) {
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
      <div role="alert" className="mx-auto mt-6 max-w-md rounded-3xl border border-red-300 bg-red-50 p-5 text-red-900 dark:border-red-800 dark:bg-red-950/50 dark:text-red-200">
        <p className="font-bold">
          {lang === "ar"
            ? data.status === "rejected" ? "نعتذر، تعذّر قبول الطلب" : "تم إلغاء الطلب"
            : data.status === "rejected" ? "Sorry, we could not accept this order" : "Order cancelled"}
        </p>
        {data.rejectReason ? <p className="mt-1 leading-7">{data.rejectReason}</p> : null}
        {data.spotReleased ? <p className="mt-1 font-bold">{STR[lang].releaseDone}</p> : null}
      </div>
    );
  }
  return (
    <div className="premium-card mx-auto mt-6 max-w-md rounded-[1.8rem] p-6">
      <div className="relative flex items-start justify-between" dir={lang === "ar" ? "rtl" : "ltr"}>
        <div aria-hidden className="absolute left-[12%] right-[12%] top-[18px] h-[3px] rounded-full bg-[var(--surface-2)]">
          <div
            className="absolute top-0 h-full rounded-full bg-gradient-to-l from-[#f0c75e] to-[#d97706] shadow-[0_0_10px_rgba(240,199,94,0.55)] transition-all duration-700"
            style={{ width: `${(stepIndex / 3) * 100}%`, insetInlineStart: 0 }}
          />
        </div>
        {steps.map((label, i) => (
          <div key={label} aria-current={i === stepIndex ? "step" : undefined} className="flex min-w-0 flex-1 flex-col items-center gap-2 text-center">
            <span
              className={`relative z-10 flex h-9 w-9 items-center justify-center rounded-full font-bold ring-4 ring-[var(--surface)] transition-all duration-500 ${
                i <= stepIndex
                  ? "btn-gold"
                  : "bg-[var(--surface-2)] text-[var(--dim)]"
              } ${i === stepIndex && stepIndex < 3 ? "animate-pulse" : ""}`}
            >
              {i < stepIndex ? <Check size={17} /> : i + 1}
            </span>
            <span className={`text-[13px] font-semibold leading-5 ${i <= stepIndex ? "" : "text-[var(--dim)]"}`}>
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
      {dineIn && data?.spotReleased ? (
        <p role="status" className="mt-4 rounded-2xl bg-emerald-50 px-4 py-3 font-bold text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200">
          {STR[lang].releaseDone}
        </p>
      ) : dineIn &&
        data &&
        ["new", "accepted", "preparing", "ready"].includes(data.status ?? "") ? (
        <SpotAutoRelease
          code={code}
          reservationCode={data.reservationCode || reservationCodeProp || ""}
          lang={lang}
        />
      ) : null}
      <p aria-live="polite" className="mt-4 font-semibold leading-7 text-[var(--accent)]">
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

function MenuView({
  lang,
  menu,
  loading,
  cart,
  setCart,
  profile,
}: {
  lang: Lang;
  menu: MenuItem[];
  loading: boolean;
  cart: Cart;
  setCart: (cart: Cart) => void;
  profile: CustomerProfile | null;
}) {
  const t = STR[lang];
  const queryClient = useQueryClient();
  // تعبئة مسبقة من الحساب ثم من بيانات هذا الجهاز المحفوظة
  const [name, setName] = useState(() => profile?.name || loadCustomer().name);
  const [phone, setPhone] = useState(() => profile?.phone || loadCustomer().phone);
  const [fulfillment, setFulfillment] = useState<"pickup" | "dine_in">(
    () => profile?.preferredFulfillment ?? "pickup",
  );
  // إن وصل الحساب بعد فتح المنيو نعبّي الحقول التي لم يلمسها الزبون فقط،
  // ولا نطغى أبداً على تعديلاته
  const checkoutTouchedRef = useRef({ name: false, phone: false, fulfillment: false });
  const prefilledUidRef = useRef<string | null>(profile?.uid ?? null);
  useEffect(() => {
    if (!profile || prefilledUidRef.current === profile.uid) return;
    prefilledUidRef.current = profile.uid;
    if (!checkoutTouchedRef.current.name && profile.name) setName(profile.name);
    if (!checkoutTouchedRef.current.phone && profile.phone) setPhone(profile.phone);
    if (!checkoutTouchedRef.current.fulfillment) setFulfillment(profile.preferredFulfillment);
  }, [profile]);
  const [initialSlot] = useState(nextDineInSlot);
  const [dineDate, setDineDate] = useState(initialSlot.date);
  const [dineTime, setDineTime] = useState(initialSlot.time);
  const [dineGuests, setDineGuests] = useState(2);
  const [selectedSpot, setSelectedSpot] = useState<PlanSpot | null>(null);
  const [notes, setNotes] = useState("");
  // أخطاء بجانب كل حقل بلغة بسيطة، وخطأ عام لتعذّر الإرسال فقط
  const [fieldErrors, setFieldErrors] = useState<{
    cart?: string; name?: string; phone?: string; spot?: string; time?: string;
  }>({});
  const [formError, setFormError] = useState("");
  const submittingRef = useRef(false);
  const clearFieldError = (key: keyof typeof fieldErrors) =>
    setFieldErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));
  const [done, setDone] = useState<{
    code: string; totalHalalas: number; spotLabel: string;
    date: string; time: string; guests: number | null; reservationCode: string;
  } | null>(null);
  const [activeCategory, setActiveCategory] = useState("");
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [tabInd, setTabInd] = useState({ left: 0, width: 0, ready: false });
  const [sheetItem, setSheetItem] = useState<MenuItem | null>(null);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  // شريط السلة يختفي إذا قسم إتمام الطلب ظاهر بالشاشة حتى لا يحجب المحتوى
  const [checkoutVisible, setCheckoutVisible] = useState(false);
  useEffect(() => {
    const el = document.getElementById("checkout");
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => setCheckoutVisible(entries.some((e) => e.isIntersecting)),
      { rootMargin: "0px 0px -15% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const available = menu.filter((item) => item.available);
  const categories = useMemo(
    () => [...new Set(menu.map((item) => item.category))],
    [menu],
  );
  const cartLines = menu
    .filter((item) => (cart[item.id] ?? 0) > 0 && item.priceHalalas !== null)
    .map((item) => ({ item, quantity: cart[item.id] ?? 0 }));
  const soldOutLines = cartLines.filter((line) => !line.item.available);
  const total = cartLines
    .filter((line) => line.item.available)
    .reduce((sum, line) => sum + (line.item.priceHalalas ?? 0) * line.quantity, 0);
  const count = cartLines
    .filter((line) => line.item.available)
    .reduce((sum, line) => sum + line.quantity, 0);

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

  // مؤشر ذهبي ينزلق تحت تصنيف المنيو النشط
  useEffect(() => {
    const update = () => {
      const el = tabRefs.current[activeCategory || categories[0] || ""];
      if (el) setTabInd({ left: el.offsetLeft, width: el.offsetWidth, ready: true });
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [activeCategory, categories, lang]);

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
  // كل الأماكن ظاهرة: المحجوز بعلامة «محجوز» والموقوف من الإدارة بعلامة «موقوف»
  const dineSpots = dineSpotsQuery.data?.spots ?? [];
  // إن صار المكان المختار محجوزاً أو أُوقف، نمسح الاختيار ليختار غيره
  useEffect(() => {
    if (!selectedSpot || !dineSpotsQuery.data) return;
    const current = dineSpots.find((spot) => spot.id === selectedSpot.id);
    if (!current || current.booked || !current.active) {
      setSelectedSpot(null);
      if (current) setFieldErrors((prev) => ({ ...prev, spot: t.errSpotGone }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dineSpotsQuery.data]);

  const order = useMutation({
    mutationFn: () =>
      api.placeOrder({
        customerName: name.trim(),
        phone: normalizeSaudiPhone(phone) ?? phone.trim(),
        fulfillment,
        notes: notes.trim(),
        spotId: fulfillment === "dine_in" ? selectedSpot?.id : undefined,
        date: fulfillment === "dine_in" ? dineDate : undefined,
        time: fulfillment === "dine_in" ? dineTime : undefined,
        guests: fulfillment === "dine_in" ? dineGuests : undefined,
        items: cartLines.filter((line) => line.item.available).map((line) => ({
          menuItemId: line.item.id,
          quantity: line.quantity,
        })),
      }),
    onSuccess: (result) => {
      submittingRef.current = false;
      // يُحفظ الطلب على الجهاز فوراً: إغلاق الموقع وإعادة فتحه
      // يعيدانه في «طلباتي» مع شريط الطلب الجاري
      saveOrderToDevice({
        code: result.code,
        phone: normalizeSaudiPhone(phone) ?? phone.trim(),
        fulfillment,
        spotLabel: result.spotLabel,
        date: result.date,
        time: result.time,
        totalHalalas: result.totalHalalas,
        reservationCode: result.reservationCode,
        createdAt: new Date().toISOString(),
      });
      saveCustomer(name.trim(), normalizeSaudiPhone(phone) ?? phone.trim());
      setDone(result);
      setCart({});
      setFieldErrors({});
      setFormError("");
      void queryClient.invalidateQueries({ queryKey: ["home"] });
    },
    onError: (err) => {
      submittingRef.current = false;
      setFormError(lang === "ar" && err instanceof Error ? err.message : t.errOrder);
    },
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    if (submittingRef.current || order.isPending) return;
    const errors: typeof fieldErrors = {};
    if (soldOutLines.length > 0) errors.cart = t.soldOutCart;
    else if (cartLines.length === 0) errors.cart = t.errPickItem;
    if (fulfillment === "dine_in") {
      if (isPastDineSlot(dineDate, dineTime)) errors.time = t.errTimePast;
      if (!selectedSpot || selectedSpot.booked || !selectedSpot.active) errors.spot = t.errSpot;
    }
    if (!name.trim()) errors.name = t.errName;
    if (!normalizeSaudiPhone(phone)) errors.phone = t.errPhone;
    setFieldErrors(errors);
    setFormError("");
    const firstInvalid = errors.cart
      ? "checkout-cart"
      : errors.time
        ? "dine-time"
        : errors.spot
          ? "dine-in-spots"
          : errors.name
            ? "checkout-name"
            : errors.phone
              ? "checkout-phone"
              : null;
    if (firstInvalid) {
      const el = document.getElementById(firstInvalid);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      window.setTimeout(() => el?.focus({ preventScroll: true }), 350);
      return;
    }
    submittingRef.current = true;
    order.mutate();
  }

  // نجاح الطلب: نرجع لأعلى الصفحة حتى يرى الزبون رقمه وخطوته التالية
  useEffect(() => {
    if (done) window.scrollTo({ top: 0, behavior: "auto" });
  }, [done]);

  if (done) {
    return (
      <section className="mx-auto max-w-lg py-14 text-center">
        <span className="animate-pop mx-auto flex h-20 w-20 items-center justify-center rounded-full border border-[var(--accent)]/40 bg-[var(--surface-2)]/70 shadow-[0_18px_40px_rgba(217,119,6,0.25)]">
          <CheckCircle2 size={44} className="text-[var(--accent)]" />
        </span>
        <div aria-hidden className="ornament mt-7"><span /></div>
        <h2 className="font-display mt-4 text-4xl font-bold sm:text-5xl">{t.orderDoneTitle}</h2>
        <div className="premium-card mx-auto mt-6 max-w-md rounded-[1.8rem] border-dashed p-6">
          <p className="text-sm font-bold text-[var(--dim)]">{t.orderCode}</p>
          <p dir="ltr" className="font-price gold-text mt-1 text-6xl font-bold leading-tight tracking-[0.08em]">
            {done.code}
          </p>
          <p className="mt-1 text-sm font-semibold text-[var(--dim)]">{t.keepCode}</p>
          <p className="mt-4 flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-[var(--accent)]/30 bg-[var(--surface-2)]/70 px-4 py-3 font-bold text-[var(--accent)]">
            <ShoppingBag size={18} aria-hidden /> {t.payOnPickup} —{" "}
            <span className="font-price text-xl"><Price halalas={done.totalHalalas} lang={lang} /></span>
          </p>
          <p className="mt-3 leading-7 text-[var(--dim)]">{t.trackStep}</p>
        </div>
        {done.spotLabel ? (
          <p className="mx-auto mt-4 max-w-md rounded-3xl border border-emerald-300 bg-emerald-50 p-5 font-bold text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200">
            {lang === "ar"
              ? `طلبك محلي ومكانك محجوز معه: ${done.spotLabel}، يوم ${done.date} الساعة ${timeLabel(done.time, lang)}${done.guests ? `، ${done.guests} ${done.guests === 1 ? "ضيف" : "ضيوف"}` : ""}. اذكر رقم طلبك عند وصولك واجلس في مكانك.`
              : `Dine-in — your seat is reserved with your order: ${done.spotLabel}, on ${done.date} at ${timeLabel(done.time, lang)}${done.guests ? `, ${done.guests} guests` : ""}. Mention your order number on arrival and take your seat.`}
          </p>
        ) : null}
        <OrderTracking code={done.code} lang={lang} reservationCode={done.reservationCode} />
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <a
            href={WHATSAPP}
            target="_blank"
            rel="noreferrer"
            className="btn-sheen btn-gold flex min-h-11 items-center gap-2 rounded-full px-7 py-3 font-bold transition-all duration-300 hover:-translate-y-0.5 active:scale-95"
          >
            <MessageCircle size={18} /> {t.confirmWhatsappOrder}
          </a>
          <button
            type="button"
            onClick={() => setDone(null)}
            className="glass rounded-full px-7 py-3 font-bold transition-all duration-300 hover:border-[var(--accent)]/70 active:scale-95"
          >
            {t.newOrder}
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="py-8">
      <div className="relative -mx-4 overflow-hidden px-4 py-14 text-[#f7f1e3] shadow-[0_30px_60px_rgba(24,14,4,0.25)] sm:-mx-6 sm:rounded-b-[2.4rem] sm:px-10 sm:py-16">
        <img src={bgShelves} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-[#14100d]/74 via-[#14100d]/56 to-[#14100d]/88" />
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-l from-transparent via-[#f0c75e]/70 to-transparent" />
        <div className="relative">
          <p className="kicker kicker-on-dark">{t.featuredKicker}</p>
          <h2 className="font-display mt-2 text-5xl font-bold leading-tight sm:text-6xl">{t.menuTitle}</h2>
          <p className="mt-3 max-w-xl text-[1.05rem] leading-8 text-[#f3e9d2]">{t.menuSub}</p>
        </div>
      </div>
      <div id="menu-start" className="mt-4 scroll-mt-28">
        <Steps items={t.orderSteps} />
      </div>

      {categories.length > 0 ? (
        <nav aria-label={t.menuTitle} className="sticky-under-header sticky z-30 -mx-4 mt-6 border-b border-[var(--accent)]/20 bg-[var(--bg)]/86 px-4 py-3 shadow-[0_14px_34px_rgba(24,14,4,0.10)] backdrop-blur-xl sm:-mx-6 sm:px-6">
          <div className="no-scrollbar -mx-1 flex items-center gap-2 overflow-x-auto px-1 py-0.5">
            <span className="shrink-0 whitespace-nowrap text-sm font-bold text-[var(--dim)]">{t.moodQ}</span>
            {moods.map((mood) => (
              <button
                key={mood.label}
                type="button"
                onClick={() => jumpToItem(mood.match)}
                className="shrink-0 whitespace-nowrap rounded-full border border-[#c21440]/40 bg-[#c21440]/8 px-4 py-2 text-sm font-bold text-[#b01238] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#c21440] hover:text-white hover:shadow-[0_10px_22px_rgba(194,20,64,0.35)] active:scale-95 dark:text-[#ff8fab]"
              >
                {mood.label}
              </button>
            ))}
          </div>
          <div className="no-scrollbar relative mt-3 flex gap-2 overflow-x-auto py-0.5">
            <span
              aria-hidden
              className="btn-gold pointer-events-none absolute inset-y-0 rounded-full transition-all duration-500 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)]"
              style={{ left: tabInd.left, width: tabInd.width, opacity: tabInd.ready ? 1 : 0 }}
            />
            {categories.map((category) => (
              <button
                key={category}
                ref={(el) => { tabRefs.current[category] = el; }}
                type="button"
                aria-current={activeCategory === category ? "true" : undefined}
                onClick={() =>
                  document
                    .getElementById(`menu-${category}`)
                    ?.scrollIntoView({ behavior: "smooth", block: "start" })
                }
                className={`relative z-10 shrink-0 whitespace-nowrap rounded-full px-5 py-2.5 text-sm font-bold transition-colors duration-300 active:scale-95 ${
                  (activeCategory || categories[0]) === category
                    ? "text-[#241a05]"
                    : "border border-[var(--border)] bg-[var(--surface)]/80 hover:border-[var(--accent)]/70"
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
      ) : menu.length === 0 ? (
        <p className="py-10 text-[var(--dim)]">{t.menuUpdating}</p>
      ) : (
        categories.map((category) => (
          <div key={category} id={`menu-${category}`} className="mt-8 scroll-mt-44">
            <div className="flex items-center gap-4">
              <h3 className="font-display text-4xl font-bold">{categoryName(category, lang)}</h3>
              <span aria-hidden className="h-px flex-1 bg-gradient-to-l from-transparent via-[var(--accent)]/45 to-transparent" />
              <span className="font-price rounded-full border border-[var(--accent)]/30 bg-[var(--surface-2)]/70 px-3 py-1 text-sm font-bold text-[var(--accent)]">
                {menu.filter((item) => item.category === category).length}
              </span>
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {menu
                .filter((item) => item.category === category)
                .map((item, itemIndex) => {
                  const qty = cart[item.id] ?? 0;
                  const orderable = item.available && item.priceHalalas !== null;
                  return (
                    <Reveal key={item.id} delay={(itemIndex % 3) * 80} className="h-full">
                    <article
                      id={`item-${item.id}`}
                      className={`premium-card group h-full scroll-mt-48 overflow-hidden rounded-[2rem] transition-all duration-500 ${item.available ? "hover:-translate-y-1.5 hover:shadow-[0_30px_60px_rgba(60,35,10,0.24)]" : "opacity-75"} ${
                        highlightId === item.id
                          ? "shadow-[0_0_0_3px_rgba(194,20,64,0.45)]"
                          : ""
                      }`}
                    >
                      <div className="relative bg-[radial-gradient(120%_110%_at_50%_0%,var(--surface-2)_0%,var(--surface)_72%)] px-4 pt-5">
                        <div className={`transition-transform duration-500 ${item.available ? "group-hover:scale-[1.04]" : "opacity-50 saturate-50"}`}>
                          <ProductVisual item={item} lang={lang} />
                        </div>
                        {!item.available ? (
                          <span className="absolute start-3 top-3 rounded-full bg-red-600 px-3.5 py-1.5 text-sm font-bold text-white shadow">
                            {t.soldOut}
                          </span>
                        ) : null}
                        <button
                          type="button"
                          aria-label={`${itemName(item, lang)} — ${categoryName(item.category, lang)}`}
                          onClick={() => setSheetItem(item)}
                          className="glass absolute end-3 top-3 flex h-11 w-11 items-center justify-center rounded-full text-lg font-bold text-[var(--accent)] shadow transition-all duration-300 hover:scale-110 hover:border-[var(--accent)]/70 active:scale-90"
                        >
                          +
                        </button>
                      </div>
                      <div className="flex items-start justify-between gap-3 p-5 pt-2">
                        <div>
                          <p className="font-display text-[1.35rem] font-bold leading-snug">{itemName(item, lang)}</p>
                          {item.description ? (
                            <p
                              dir="auto"
                              className="mt-0.5 text-sm leading-6 text-[var(--dim)]"
                            >
                              {itemDesc(item, lang)}
                            </p>
                          ) : null}
                          <p className="mt-1.5">
                            <span className="font-price gold-text inline-block text-[1.45rem] font-bold leading-none">
                              {orderable ? <Price halalas={item.priceHalalas ?? 0} lang={lang} /> : t.askUs}
                            </span>
                          </p>
                        </div>
                        {orderable ? (
                          qty === 0 ? (
                            <button
                              type="button"
                              aria-label={`${t.add} ${itemName(item, lang)} (${categoryName(item.category, lang)})`}
                              onClick={(e) => { flyToCart(e.currentTarget); setCart({ ...cart, [item.id]: 1 }); }}
                              className="btn-sheen btn-gold mt-1 flex shrink-0 items-center gap-1 rounded-full px-5 py-2.5 font-bold transition-all duration-300 hover:-translate-y-0.5 active:scale-90"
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
                                className="glass flex h-11 w-11 items-center justify-center rounded-full transition active:scale-90"
                              >
                                <Minus size={18} />
                              </button>
                              <span
                                key={qty}
                                aria-label={`${itemName(item, lang)} × ${qty}`}
                                className="font-price animate-pop min-w-6 text-center text-lg font-bold"
                              >
                                {qty}
                              </span>
                              <button
                                type="button"
                                aria-label={`+ ${itemName(item, lang)} (${categoryName(item.category, lang)})`}
                                onClick={(e) => {
                                  flyToCart(e.currentTarget);
                                  setCart({ ...cart, [item.id]: Math.min(20, qty + 1) });
                                }}
                                className="btn-gold flex h-11 w-11 items-center justify-center rounded-full transition active:scale-90"
                              >
                                <Plus size={18} />
                              </button>
                            </div>
                          )
                        ) : !item.available ? (
                          <span className="mt-1 flex shrink-0 items-center rounded-full bg-red-100 px-4 py-2.5 font-bold text-red-800 dark:bg-red-950 dark:text-red-300">
                            {t.soldOut}
                          </span>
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
        noValidate
        onSubmit={submit}
        className="premium-card mt-12 scroll-mt-36 rounded-[2rem] p-5 sm:p-8"
      >
        <p className="kicker">{t.payOnPickup}</p>
        <h3 className="font-display mt-1.5 text-3xl font-bold sm:text-4xl">{t.checkout}</h3>
        <p className="mt-4 flex flex-wrap items-center gap-2 rounded-2xl border border-[var(--accent)]/30 bg-[var(--surface-2)]/70 px-4 py-3.5 font-bold text-[var(--accent)]">
          <ShoppingBag size={19} /> {t.payOnPickup}
          <span className="text-sm font-medium text-[var(--dim)]">{t.payNote}</span>
        </p>
        <OrderProgress
          lang={lang}
          fulfillment={fulfillment}
          hasItems={count > 0}
          spotChosen={Boolean(selectedSpot)}
          detailsDone={Boolean(name.trim()) && normalizeSaudiPhone(phone) !== null}
        />
        <div id="checkout-cart" tabIndex={-1} className="scroll-mt-40 outline-none">
        {cartLines.length > 0 ? (
          <ul className="mt-4 space-y-2.5">
            {cartLines.map((line) => (
              <li key={line.item.id} className={`flex items-center justify-between gap-2 ${line.item.available ? "" : "font-bold text-red-700 dark:text-red-400"}`}>
                <span>
                  {itemName(line.item, lang)} ({categoryName(line.item.category, lang)}) × {line.quantity}
                  {!line.item.available ? (
                    <>
                      {" "}<span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-bold text-red-800 dark:bg-red-950 dark:text-red-300">{t.soldOut}</span>{" "}
                      <button type="button" onClick={() => { setCart({ ...cart, [line.item.id]: 0 }); clearFieldError("cart"); }} className="min-w-11 px-2 font-bold underline underline-offset-4">
                        {lang === "ar" ? "احذفه" : "Remove"}
                      </button>
                    </>
                  ) : null}
                </span>
                <span aria-hidden className="mb-1 min-w-6 flex-1 border-b border-dotted border-[var(--dim)]/50" />
                <span className="font-price font-bold">{line.item.available ? <Price halalas={(line.item.priceHalalas ?? 0) * line.quantity} lang={lang} /> : "—"}</span>
              </li>
            ))}
            <li className="flex items-center justify-between gap-3 border-t border-[var(--accent)]/30 pt-3.5 text-lg font-bold">
              <span>{t.totalPay}</span>
              <span className="font-price gold-text text-3xl font-bold"><Price halalas={total} lang={lang} /></span>
            </li>
          </ul>
        ) : (
          <div className="mt-4 rounded-3xl border border-dashed border-[var(--accent)]/45 bg-[var(--surface-2)]/50 px-5 py-6 text-center">
            <ShoppingBag size={30} aria-hidden className="mx-auto text-[var(--accent)]" />
            <p className="mt-2 font-semibold leading-7">{t.emptyCart}</p>
            <button
              type="button"
              onClick={() =>
                document.getElementById("menu-start")?.scrollIntoView({ behavior: "smooth", block: "start" })
              }
              className="btn-sheen btn-gold mt-4 rounded-full px-7 py-3 font-bold transition-all duration-300 hover:-translate-y-0.5 active:scale-95"
            >
              {t.browseMenu}
            </button>
          </div>
        )}
        {fieldErrors.cart && (cartLines.length === 0 || soldOutLines.length > 0) ? (
          <p role="alert" className="mt-3 text-sm font-bold leading-6 text-red-700 dark:text-red-300">
            {fieldErrors.cart}
          </p>
        ) : null}
        </div>

        <fieldset className="mt-6">
          <legend className={labelCls}>{t.fulfillment}</legend>
          <div className="flex gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-2)]/60 p-1.5">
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
                onClick={() => { checkoutTouchedRef.current.fulfillment = true; setFulfillment(option.key); clearFieldError("spot"); clearFieldError("time"); }}
                className={`flex-1 rounded-full px-4 py-3 text-base font-bold transition-all duration-300 active:scale-95 ${
                  fulfillment === option.key
                    ? "btn-gold"
                    : "text-[var(--dim)] hover:text-[var(--text)]"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </fieldset>

        {fulfillment === "dine_in" ? (
          <div id="dine-in-spots" tabIndex={-1} className="mt-5 scroll-mt-40 rounded-[1.8rem] border border-[var(--accent)]/25 bg-[var(--surface-2)]/45 p-4 outline-none sm:p-6">
            <h4 className="font-display text-2xl font-bold">{t.dineInTitle}</h4>
            <p className="mt-1 text-sm leading-6 text-[var(--dim)]">{t.dineInSub}</p>
            {fieldErrors.spot && !selectedSpot ? (
              <p role="alert" className="mt-3 rounded-2xl border border-red-300 bg-red-50 px-4 py-3 text-sm font-bold leading-6 text-red-800 dark:border-red-800 dark:bg-red-950/50 dark:text-red-200">
                {fieldErrors.spot}
              </p>
            ) : null}
            <div className="mt-4 flex gap-2" role="group" aria-label={t.date}>
              {[
                { label: lang === "ar" ? "اليوم" : "Today", date: riyadhDatePlus(0) },
                { label: lang === "ar" ? "بكرا" : "Tomorrow", date: riyadhDatePlus(1) },
              ].map((chip) => (
                <button
                  key={chip.date}
                  type="button"
                  aria-pressed={dineDate === chip.date}
                  onClick={() => {
                    clearFieldError("time");
                    setDineDate(chip.date);
                    if (chip.date === riyadhDatePlus(0)) {
                      const next = nextDineInSlot();
                      if (next.date === chip.date) setDineTime(next.time);
                    }
                  }}
                  className={`rounded-full px-6 py-2.5 font-bold transition-all duration-300 active:scale-95 ${
                    dineDate === chip.date
                      ? "btn-gold"
                      : "glass text-[var(--dim)] hover:border-[var(--accent)]/60"
                  }`}
                >
                  {chip.label}
                </button>
              ))}
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field
                label={t.time} htmlFor="dine-time" required requiredWord={t.requiredWord}
                error={fieldErrors.time} errorId="dine-time-error"
              >
                <select
                  id="dine-time" name="dine-time"
                  aria-invalid={fieldErrors.time ? true : undefined}
                  aria-describedby={fieldErrors.time ? "dine-time-error" : undefined}
                  className={inputCls + (fieldErrors.time ? inputErrCls : "")}
                  value={dineTime}
                  onChange={(e) => { setDineTime(e.target.value); clearFieldError("time"); }}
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
                    aria-label={lang === "ar" ? "ضيف أقل" : "One fewer guest"}
                    onClick={() => setDineGuests(Math.max(1, dineGuests - 1))}
                    className="glass flex h-11 w-11 items-center justify-center rounded-full transition active:scale-90"
                  >
                    <Minus size={18} />
                  </button>
                  <span aria-label={t.guests} className="min-w-8 text-center text-lg font-bold">
                    {dineGuests}
                  </span>
                  <button
                    type="button"
                    aria-label={lang === "ar" ? "ضيف أكثر" : "One more guest"}
                    onClick={() => setDineGuests(Math.min(20, dineGuests + 1))}
                    className="btn-gold flex h-11 w-11 items-center justify-center rounded-full transition active:scale-90"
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
                      clearFieldError("spot");
                    }}
                  />
                </div>
                {/* بديل بسيط عن النموذج: قائمة أماكن ببطاقات كبيرة */}
                <div className="mt-6">
                  <h5 className="font-display text-xl font-bold">
                    {lang === "ar" ? "أو اختر من القائمة" : "Or pick from the list"}
                  </h5>
                  <p className="mt-1 text-sm leading-6 text-[var(--dim)]">
                    {lang === "ar"
                      ? "اضغط مكاناً متاحاً. الخارجية دون حجز."
                      : "Tap an available spot. Outdoor: no booking."}
                  </p>
                  <div className="mt-3 grid grid-cols-1 gap-2.5 min-[420px]:grid-cols-2 lg:grid-cols-3" role="radiogroup" aria-label={lang === "ar" ? "أماكن الجلوس" : "Seating spots"}>
                    {dineSpots.map((spot) => {
                      const selected = selectedSpot?.id === spot.id;
                      const stopped = !spot.active;
                      const unavailable = stopped || spot.booked;
                      return (
                        <button
                          key={spot.id}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          aria-label={`${spotCode(spot.label)} — ${seatsText(spot.capacity, lang)}${stopped ? ` — ${t.spotStopped}` : spot.booked ? ` — ${t.spotTaken}` : ""}`}
                          disabled={unavailable}
                          onClick={() => {
                            setSelectedSpot(spot);
                            setDineGuests((g) => Math.min(Math.max(g, 1), Math.max(spot.capacity, 1)));
                            clearFieldError("spot");
                          }}
                          className={`flex min-h-14 items-center justify-between gap-3 rounded-2xl border-2 px-4 py-3 text-start transition-all duration-300 active:scale-[0.97] ${
                            selected
                              ? "btn-gold animate-pop border-transparent shadow-lg"
                              : stopped
                                ? "cursor-not-allowed border-dashed border-[var(--border)] bg-[var(--surface-2)] opacity-50 grayscale"
                                : spot.booked
                                  ? "cursor-not-allowed border-[var(--border)] bg-[var(--surface-2)] opacity-55"
                                  : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--accent)]"
                          }`}
                        >
                          <span className={`leading-6 ${unavailable && !selected ? "text-[var(--dim)]" : ""}`}>
                            <span dir="ltr" className="block text-2xl font-black tracking-wide">{spotCode(spot.label)}</span>
                            <span className="block text-sm font-bold">{seatsText(spot.capacity, lang)}</span>
                          </span>
                          {selected ? (
                            <span className="flex shrink-0 items-center gap-1 rounded-full bg-black/20 px-3 py-1 text-sm font-bold">
                              <Check size={16} aria-hidden />
                              {lang === "ar" ? "مختار" : "Chosen"}
                            </span>
                          ) : stopped ? (
                            <span className="shrink-0 rounded-full bg-[#6b7280] px-3 py-1 text-sm font-bold text-white">
                              {lang === "ar" ? "موقوف" : "Unavailable"}
                            </span>
                          ) : spot.booked ? (
                            <span className="shrink-0 rounded-full bg-[#b91c1c] px-3 py-1 text-sm font-bold text-white">
                              {lang === "ar" ? "محجوز" : "Booked"}
                            </span>
                          ) : (
                            <span className="flex shrink-0 items-center gap-1 rounded-full bg-[#4d7c0f]/15 px-3 py-1 text-sm font-bold text-[#3f6212] dark:text-lime-300">
                              <Users size={15} aria-hidden />
                              {lang === "ar" ? "متاح" : "Available"}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>
        ) : null}

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <Field
            label={t.name} htmlFor="checkout-name" required requiredWord={t.requiredWord}
            error={fieldErrors.name} errorId="checkout-name-error"
          >
            <input
              id="checkout-name" name="name" type="text"
              maxLength={60} autoComplete="name" enterKeyHint="next"
              aria-invalid={fieldErrors.name ? true : undefined}
              aria-describedby={fieldErrors.name ? "checkout-name-error" : undefined}
              className={inputCls + (fieldErrors.name ? inputErrCls : "")}
              value={name}
              onChange={(e) => { checkoutTouchedRef.current.name = true; setName(e.target.value); clearFieldError("name"); }}
              placeholder={t.namePh}
            />
          </Field>
          <Field
            label={t.phone} htmlFor="checkout-phone" required requiredWord={t.requiredWord}
            hint={t.phoneHint} hintId="checkout-phone-hint"
            error={fieldErrors.phone} errorId="checkout-phone-error"
          >
            <input
              id="checkout-phone" name="phone" type="tel"
              maxLength={20} autoComplete="tel" inputMode="tel" enterKeyHint="done"
              aria-invalid={fieldErrors.phone ? true : undefined}
              aria-describedby={fieldErrors.phone ? "checkout-phone-error" : "checkout-phone-hint"}
              className={inputCls + (fieldErrors.phone ? inputErrCls : "")}
              value={phone}
              onChange={(e) => { checkoutTouchedRef.current.phone = true; setPhone(e.target.value); clearFieldError("phone"); }}
              onBlur={() => {
                const normalized = normalizeSaudiPhone(phone);
                if (normalized) setPhone(normalized);
              }}
              placeholder="05xxxxxxxx"
              dir="ltr"
            />
          </Field>
        </div>

        <div className="mt-4">
          <Field label={t.notes} htmlFor="checkout-notes">
            <input
              id="checkout-notes" name="notes" type="text"
              maxLength={300} autoComplete="off" enterKeyHint="done"
              className={inputCls}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t.orderNotesPh}
            />
          </Field>
        </div>

        {formError ? (
          <p role="alert" className="mt-4 rounded-2xl border border-red-300 bg-red-50 px-4 py-3 font-semibold leading-7 text-red-800 dark:border-red-800 dark:bg-red-950/50 dark:text-red-200">
            {formError}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={order.isPending}
          aria-busy={order.isPending}
          className="btn-sheen btn-gold mt-6 flex min-h-14 w-full items-center justify-center gap-2 rounded-full px-6 py-4 text-lg font-bold transition-all duration-300 hover:-translate-y-0.5 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
        >
          {order.isPending ? (
            <>
              <Loader2 size={20} aria-hidden className="animate-spin" /> {t.sending}
            </>
          ) : (
            <>{t.sendOrder} — <Price halalas={total} lang={lang} /></>
          )}
        </button>
        <p className="mt-3 text-center text-sm font-semibold text-[var(--dim)]">{t.payOnPickup}</p>
      </form>

      {count > 0 ? (
        <div
          aria-hidden={checkoutVisible}
          id="cart-bar" className={`cart-bar-bottom fixed inset-x-3 z-40 mx-auto max-w-md transition-all duration-300 ${
            checkoutVisible
              ? "pointer-events-none translate-y-4 opacity-0"
              : "translate-y-0 opacity-100"
          }`}
        >
          <button
            type="button"
            aria-label={`${t.cartBar(count)} — ${t.checkoutBtn}`}
            tabIndex={checkoutVisible ? -1 : 0}
            onClick={() =>
              document.getElementById("checkout")?.scrollIntoView({ behavior: "smooth" })
            }
            className="flex w-full items-center justify-between rounded-full border border-[#f0c75e]/40 bg-[#171008]/94 px-5 py-3 text-sm font-bold text-[#f7f1e3] shadow-[0_20px_44px_rgba(0,0,0,0.45),0_0_24px_rgba(217,119,6,0.22)] backdrop-blur-xl active:scale-[0.98]"
          >
            <span className="flex items-center gap-1.5">
              <ShoppingBag size={16} /> {t.cartBar(count)}
            </span>
            <span><span className="font-price text-base text-[#f0c75e]"><Price halalas={total} lang={lang} /></span> — {t.checkoutBtn}</span>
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
        className="animate-sheet-up relative max-h-[92svh] w-full max-w-lg overflow-y-auto rounded-t-[2.4rem] border-t border-[var(--accent)]/35 bg-gradient-to-b from-[var(--surface)] to-[var(--surface-2)]/60 px-6 pt-1 shadow-[0_-24px_60px_rgba(0,0,0,0.4)] [padding-bottom:max(1.5rem,env(safe-area-inset-bottom))]"
      >
        <div
          aria-hidden
          className="mx-auto flex min-h-11 w-full cursor-grab touch-none items-center justify-center py-2 active:cursor-grabbing"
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
          <span aria-hidden className="h-1.5 w-14 rounded-full bg-[var(--accent)]/45" />
        </div>
        <button
          type="button"
          autoFocus
          aria-label={t.close}
          onClick={onClose}
          className="glass absolute end-4 top-4 flex h-11 w-11 items-center justify-center rounded-full shadow transition-all duration-300 hover:rotate-90 hover:border-[var(--accent)]/70 active:scale-90"
        >
          <X size={19} />
        </button>
        <div className="flex justify-center bg-gradient-to-b from-[var(--surface-2)] to-transparent px-4 pb-2 pt-2">
          <div className={`animate-drift ${item.available ? "" : "opacity-50 saturate-50"}`}>
            <ProductVisual item={item} large lang={lang} />
          </div>
        </div>
        <p className="text-center"><span className="kicker">{categoryName(item.category, lang)}</span></p>
        <h3 className="font-display mt-2 text-center text-[2.6rem] font-bold leading-tight">
          {itemName(item, lang)}
        </h3>
        <p dir="auto" className="mx-auto mt-2 max-w-sm text-center leading-7 text-[var(--dim)]">
          {itemDesc(item, lang)}
        </p>
        <p className="mt-2 text-center text-sm text-[var(--dim)]">{t.sheetNote}</p>
        {!item.available ? (
          <p className="mt-3 text-center">
            <span className="rounded-full bg-red-600 px-4 py-1.5 font-bold text-white">{t.soldOut}</span>
          </p>
        ) : null}
        <div className="mt-6 flex items-center justify-between gap-4 pb-6">
          <span className="font-price gold-text text-4xl font-bold">
            {item.priceHalalas !== null ? <Price halalas={item.priceHalalas} lang={lang} /> : t.askUs}
          </span>
          {item.available && item.priceHalalas !== null ? (
            qty === 0 ? (
              <button
                type="button"
                aria-label={`${t.add} ${itemName(item, lang)}`}
                onClick={(e) => { flyToCart(e.currentTarget); onSetQty(1); }}
                className="btn-sheen btn-gold flex items-center gap-1 rounded-full px-7 py-3 font-bold transition-all duration-300 hover:-translate-y-0.5 active:scale-90"
              >
                <Plus size={18} /> {t.add}
              </button>
            ) : (
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  aria-label={`− ${itemName(item, lang)}`}
                  onClick={() => onSetQty(Math.max(0, qty - 1))}
                  className="glass flex h-11 w-11 items-center justify-center rounded-full transition active:scale-90"
                >
                  <Minus size={18} />
                </button>
                <span key={qty} className="animate-pop min-w-8 text-center text-lg font-bold">
                  {qty}
                </span>
                <button
                  type="button"
                  aria-label={`+ ${itemName(item, lang)}`}
                  onClick={(e) => { flyToCart(e.currentTarget); onSetQty(Math.min(20, qty + 1)); }}
                  className="btn-gold flex h-11 w-11 items-center justify-center rounded-full transition active:scale-90"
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

/** صفحة التواصل المستقلة: زيارتنا، فيلم ويلو، وروابط تواصلنا. */
function ContactView({ lang }: { lang: Lang }) {
  const t = STR[lang];
  return (
    <div className="py-10">
      <section className="relative overflow-hidden rounded-[2.4rem] text-[#f7f1e3] shadow-[0_30px_60px_rgba(24,14,4,0.28)] ring-1 ring-[#f0c75e]/25">
        <img
          src={visitImg}
          alt=""
          className="absolute inset-0 h-full w-full object-cover object-[50%_35%]"
        />
        <div aria-hidden className="absolute inset-0 bg-[#14100d]/72" />
        <div className="relative p-6 sm:p-12">
          <p className="kicker kicker-on-dark">{t.qurtuba}</p>
          <h2 className="font-display mt-2 text-4xl font-bold sm:text-5xl">{t.visitTitle}</h2>
          <p className="mt-3 max-w-xl leading-8 text-[#f3e9d2]">{t.visitText}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <a
              href={MAPS}
              target="_blank"
              rel="noreferrer"
              className="btn-sheen btn-gold flex min-h-11 items-center gap-2 rounded-full px-7 py-3.5 font-bold transition-all duration-300 hover:-translate-y-0.5 active:scale-95"
            >
              <MapPin size={18} /> {t.maps}
            </a>
            <a
              href={WHATSAPP}
              target="_blank"
              rel="noreferrer"
              className="flex min-h-11 items-center gap-2 rounded-full border border-[#f0c75e]/60 bg-[#14100d]/55 px-7 py-3.5 font-bold backdrop-blur transition-all duration-300 hover:-translate-y-0.5 hover:border-[#f0c75e] active:scale-95"
            >
              <MessageCircle size={18} /> {t.whatsapp}
            </a>
            <a
              href={PHONE_TEL}
              className="flex min-h-11 items-center gap-2 rounded-full border border-[#f0c75e]/60 bg-[#14100d]/55 px-7 py-3.5 font-bold backdrop-blur transition-all duration-300 hover:-translate-y-0.5 hover:border-[#f0c75e] active:scale-95"
            >
              <Phone size={18} /> <span dir="ltr">{PHONE_DISPLAY}</span>
            </a>
          </div>
        </div>
      </section>

      <section className="relative -mx-4 mt-10 overflow-hidden sm:-mx-6 px-4 py-16 text-center text-[#f7f1e3]">
        <img src={bgNight} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-[#14100d]/84 via-[#14100d]/72 to-[#14100d]/90" />
        <Reveal className="relative">
          <div aria-hidden className="ornament mb-5"><span /></div>
          <h2 className="font-display text-4xl font-bold sm:text-5xl">{t.filmTitle}</h2>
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
