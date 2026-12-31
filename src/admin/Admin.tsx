import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bell, BellOff, CalendarCheck, Check, ChefHat, ClipboardList, Coffee,
  LogOut, MapPin, PackageCheck, Phone, Plus, Search, ShieldCheck, Trash2,
  Users, Volume2, X,
} from "lucide-react";
import { api } from "../shared/adminApi";
import { seatsText, spotCode, type Dashboard } from "../shared/types";
import { Price } from "../shared/Riyal";
import bgEntrance from "../shared/assets/bg-entrance.jpg";

type Order = Dashboard["orders"][number];
type Reservation = Dashboard["reservations"][number];
type MenuItem = Dashboard["menu"][number];
type Role = "manager" | "supervisor" | "employee";

const ROLE_AR: Record<Role, string> = {
  manager: "مدير",
  supervisor: "مشرف",
  employee: "موظف",
};
const ORDER_STATUS_AR: Record<Order["status"], string> = {
  new: "جديد", accepted: "مقبول", preparing: "قيد التحضير", ready: "جاهز للاستلام",
  completed: "مكتمل", rejected: "مرفوض", cancelled: "ملغي",
};
// نظام ألوان حالة واحد في كل الإدارة (داكنة دائماً)، نفس المعنى في كل مكان:
// وردي غامق = يحتاج إجراء الآن · سماوي = قيد العمل · كهرماني = تحضير/محجوز
// أخضر = جاهز/مؤكد/متاح · أحمر = مرفوض/نفذت/موقوف · رمادي = منتهٍ/ملغي
const BADGE_NEEDS = "bg-[#c21440] text-white";
const BADGE_PROGRESS = "bg-sky-600 text-white";
const BADGE_WARN = "bg-amber-400 text-[#241a05]";
const BADGE_GOOD = "bg-emerald-600 text-white";
const BADGE_DONE = "bg-[var(--surface-2)] text-[var(--dim)]";
const BADGE_BAD = "bg-red-700 text-white";
const BADGE_CANCELLED = "bg-[var(--surface-2)] text-[var(--dim)] line-through";
const ORDER_STATUS_STYLE: Record<Order["status"], string> = {
  new: BADGE_NEEDS,
  accepted: BADGE_PROGRESS,
  preparing: BADGE_WARN,
  ready: BADGE_GOOD,
  completed: BADGE_DONE,
  rejected: BADGE_BAD,
  cancelled: BADGE_CANCELLED,
};
const RES_STATUS_AR: Record<Reservation["status"], string> = {
  pending: "بانتظار التأكيد", confirmed: "مؤكد", seated: "حضر", completed: "انتهى",
  rejected: "مرفوض", cancelled: "ملغي",
};
const RES_STATUS_STYLE: Record<Reservation["status"], string> = {
  pending: BADGE_NEEDS,
  confirmed: BADGE_GOOD,
  seated: BADGE_PROGRESS,
  completed: BADGE_DONE,
  rejected: BADGE_BAD,
  cancelled: BADGE_CANCELLED,
};

function waLink(phone: string, text: string): string {
  const digits = phone.replace(/\D/g, "").replace(/^0/, "966");
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}
function orderWaText(order: Order): string {
  const hello = `مرحباً ${order.customerName}، معك Welo كافيه.`;
  switch (order.status) {
    case "ready":
      return order.fulfillment === "dine_in"
        ? `${hello}\nطلبك ${order.code} جاهز وسيُقدَّم لك في مكانك: ${order.spotLabel || "مكانك المحجوز"}${order.dineInDate ? ` يوم ${order.dineInDate}` : ""}${order.dineInTime ? ` الساعة ${timeLabel(order.dineInTime)}` : ""}. المجموع ${sar(order.totalHalalas)} والدفع عند الاستلام. بالعافية!`
        : `${hello}\nطلبك ${order.code} جاهز للاستلام الآن. المجموع ${sar(order.totalHalalas)} والدفع عند الاستلام. ننتظرك!`;
    case "accepted":
      return `${hello}\nتم قبول طلبك ${order.code}${order.fulfillment === "dine_in" && order.spotLabel ? `، ومكانك محجوز: ${order.spotLabel}${order.dineInDate ? ` يوم ${order.dineInDate}` : ""}${order.dineInTime ? ` الساعة ${timeLabel(order.dineInTime)}` : ""}` : ""}${order.prepMinutes ? ` وسيكون جاهزاً خلال ${order.prepMinutes} دقيقة تقريباً` : ""}.`;
    case "preparing":
      return `${hello}\nطلبك ${order.code} قيد التحضير الآن، وسنعلمك فور جاهزيته.`;
    case "rejected":
    case "cancelled":
      return `${hello}\nنعتذر، تعذر تنفيذ طلبك ${order.code}${order.rejectReason ? `: ${order.rejectReason}` : ""}.`;
    default:
      return `${hello}\nبخصوص طلبك ${order.code}.`;
  }
}
function reservationWaText(r: Reservation): string {
  const hello = `مرحباً ${r.customerName}، معك Welo كافيه.`;
  const details = `${r.spotLabel || "طاولتك"} يوم ${r.date} الساعة ${timeLabel(r.time)} لعدد ${r.guests} ضيوف`;
  switch (r.status) {
    case "confirmed":
      return `${hello}\nتم تأكيد حجزك ${r.code}: ${details}. ننتظرك!`;
    case "rejected":
    case "cancelled":
      return `${hello}\nنعتذر، تعذر تأكيد حجزك ${r.code}${r.rejectReason ? `: ${r.rejectReason}` : ""}.`;
    default:
      return `${hello}\nبخصوص حجزك ${r.code}: ${details}.`;
  }
}
function sar(halalas: number): string {
  const v = halalas / 100;
  return `${Number.isInteger(v) ? v : v.toFixed(2)} ر.س`;
}
function timeLabel(slot: string): string {
  const [hRaw = "0", m = "00"] = slot.split(":");
  const h = Number(hRaw);
  return `${h % 12 === 0 ? 12 : h % 12}:${m} ${h < 12 ? "صباحاً" : "مساءً"}`;
}
function elapsed(iso: string, now: number): string {
  const mins = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60000));
  if (mins < 1) return "الآن";
  if (mins < 60) return `قبل ${mins} د`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `قبل ${hours} س ${mins % 60} د`;
  return new Date(iso).toLocaleDateString("ar-SA", { day: "numeric", month: "short" });
}
function clockTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("ar-SA", { hour: "numeric", minute: "2-digit" });
}
const TIME_SLOTS: string[] = (() => {
  const slots: string[] = [];
  for (let h = 6; h <= 23; h++) {
    slots.push(`${String(h).padStart(2, "0")}:00`, `${String(h).padStart(2, "0")}:30`);
  }
  slots.push("00:00", "00:30", "01:00", "01:30");
  return slots;
})();

// كل هدف لمس في الإدارة ٤٤px على الأقل، والحقول 16px حتى لا يُكبّر آيفون الصفحة
const inputCls =
  "min-h-11 w-full min-w-0 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-base text-[var(--text)] outline-none placeholder:text-[var(--dim)]/80 focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/40";
const btnPrimary =
  "btn-sheen flex min-h-12 items-center justify-center gap-1.5 rounded-full bg-[var(--accent)] px-6 py-3 text-base font-bold text-[var(--on-accent)] shadow transition-all duration-300 hover:-translate-y-0.5 active:scale-95 disabled:opacity-50";
// الإجراء التالي الأساسي في البطاقة: أكبر زر وأوضحها، يأخذ باقي العرض
const btnNext = `${btnPrimary} min-h-[52px] flex-1 basis-44 text-lg`;
const btnGhost =
  "flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-[var(--border)] px-5 py-2.5 text-base font-semibold transition-all duration-300 hover:border-[var(--accent)] active:scale-95 disabled:opacity-50";
const btnDanger =
  "flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-red-500/60 px-5 py-2.5 text-base font-semibold text-red-300 transition-all duration-300 hover:bg-red-700 hover:text-white active:scale-95 disabled:opacity-50";
const btnDangerSolid =
  "flex min-h-12 items-center justify-center gap-1.5 rounded-full bg-red-700 px-6 py-3 text-base font-bold text-white shadow transition-all duration-300 active:scale-95 disabled:opacity-50";
const chipFilter = (selected: boolean) =>
  `min-h-11 rounded-full px-4 py-2 text-base font-bold transition active:scale-95 ${
    selected
      ? "bg-[var(--accent)] text-[var(--on-accent)] shadow"
      : "border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--accent)]"
  }`;
const contactCls =
  "flex min-h-11 items-center gap-1.5 rounded-full bg-[var(--surface-2)] px-4 py-2 font-bold transition active:scale-95";
const waCls =
  "flex min-h-11 items-center rounded-full bg-emerald-700 px-4 py-2 font-bold text-white transition active:scale-95";
const errorCls = "mt-2 text-sm font-semibold text-red-300";

function FieldError({ children }: { children?: string }) {
  if (!children) return null;
  return (
    <p role="alert" className="mt-1.5 text-sm font-semibold text-red-300">
      {children}
    </p>
  );
}

function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="mt-5 rounded-3xl border border-dashed border-[var(--border)] bg-[var(--surface)]/60 px-5 py-12 text-center">
      <p className="text-lg font-bold">{title}</p>
      {hint ? <p className="mx-auto mt-1.5 max-w-md leading-7 text-[var(--dim)]">{hint}</p> : null}
    </div>
  );
}

type ConfirmReq = { title: string; body: string; confirmLabel: string; onConfirm: () => void };

// تأكيد عربي واضح قبل أي إجراء مدمّر (رفض/إلغاء/حذف/إيقاف) — لا يُنفَّذ شيء قبل «نعم»
function useConfirm() {
  const [req, setReq] = useState<ConfirmReq | null>(null);
  useEffect(() => {
    if (!req) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setReq(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [req]);
  const dialog = req ? (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-4 sm:items-center"
      onClick={() => setReq(null)}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-label={req.title}
        className="w-full max-w-md rounded-[1.8rem] border border-[var(--border)] bg-[var(--surface)] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="text-xl font-bold">{req.title}</p>
        <p className="mt-2 leading-7 text-[var(--dim)]">{req.body}</p>
        <div className="mt-6 flex gap-2">
          <button type="button" onClick={() => setReq(null)} className={`${btnGhost} min-h-12 flex-1`}>
            تراجع
          </button>
          <button
            type="button"
            autoFocus
            onClick={() => {
              const run = req.onConfirm;
              setReq(null);
              run();
            }}
            className={`${btnDangerSolid} flex-1`}
          >
            {req.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  ) : null;
  return { ask: setReq, dialog };
}

function beep() {
  try {
    const Ctx = window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const notes = [880, 1174.66, 880];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.22);
      gain.gain.exponentialRampToValueAtTime(0.22, ctx.currentTime + i * 0.22 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.22 + 0.2);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.22);
      osc.stop(ctx.currentTime + i * 0.22 + 0.22);
    });
  } catch {
    /* الصوت اختياري */
  }
}

export function AdminView() {
  const queryClient = useQueryClient();
  // الجلسة يديرها Firebase Auth؛ token هنا مجرد علامة «مسجّل دخوله»
  const [token, setToken] = useState<string | undefined>(undefined);
  const [authReady, setAuthReady] = useState(false);
  const [data, setData] = useState<Dashboard | null>(null);
  const [dashError, setDashError] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [bootName, setBootName] = useState("");
  const [loginError, setLoginError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{ name?: string; username?: string; password?: string }>({});
  const [tab, setTab] = useState<"orders" | "menu" | "reports" | "staff" | "audit">("orders");
  const [sound, setSound] = useState(true);
  const [alert, setAlert] = useState("");
  const [now, setNow] = useState(Date.now());
  const seenRef = useRef<{ orders: Set<string>; reservations: Set<string>; ready: boolean }>({
    orders: new Set(), reservations: new Set(), ready: false,
  });

  useEffect(() => api.onAuthChange((signedIn) => {
    setToken(signedIn ? "firebase" : undefined);
    setAuthReady(true);
    if (!signedIn) setData(null);
  }), []);

  const authInfo = useQuery({
    queryKey: ["admin-auth-info"],
    queryFn: () => api.adminAuthInfo(),
    enabled: authReady && !token,
    retry: false,
  });

  // بث لحظي من Firestore: أي طلب أو حجز جديد يظهر فوراً دون تحديث
  useEffect(() => {
    if (!token) return;
    setDashError("");
    return api.subscribeDashboard(
      (next) => setData(next),
      (err) => setDashError(err.message),
    );
  }, [token]);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!data) return;
    const seen = seenRef.current;
    if (!seen.ready) {
      data.orders.forEach((o) => seen.orders.add(o.code));
      data.reservations.forEach((r) => seen.reservations.add(r.code));
      seen.ready = true;
      return;
    }
    const freshOrders = data.orders.filter((o) => !seen.orders.has(o.code) && o.status === "new");
    const freshReservations = data.reservations.filter(
      (r) => !seen.reservations.has(r.code) && r.status === "pending",
    );
    if (freshOrders.length > 0 || freshReservations.length > 0) {
      const parts: string[] = [];
      if (freshOrders.length > 0) parts.push(`طلب جديد ${freshOrders[0]?.code ?? ""}`);
      if (freshReservations.length > 0) parts.push(`حجز جديد ${freshReservations[0]?.code ?? ""}`);
      setAlert(parts.join(" · "));
      if (sound) beep();
      window.setTimeout(() => setAlert(""), 12000);
    }
    data.orders.forEach((o) => seen.orders.add(o.code));
    data.reservations.forEach((r) => seen.reservations.add(r.code));
  }, [data, sound]);

  const onLoggedIn = () => {
    setToken("firebase");
    setPassword("");
    setLoginError("");
    beep();
  };
  const login = useMutation({
    mutationFn: () => api.adminLogin({ username: username.trim().toLowerCase(), password }),
    onSuccess: onLoggedIn,
    onError: (err) => setLoginError(err instanceof Error ? err.message : "تعذّر تسجيل الدخول"),
  });
  const bootstrap = useMutation({
    mutationFn: () =>
      api.adminBootstrap({ name: bootName.trim(), username: username.trim().toLowerCase(), password }),
    onSuccess: onLoggedIn,
    onError: (err) => setLoginError(err instanceof Error ? err.message : "تعذّر إنشاء حساب المدير"),
  });

  const logout = async () => {
    try {
      await api.adminLogout();
    } catch { /* ignore */ }
    setToken(undefined);
    setData(null);
    seenRef.current.ready = false;
    queryClient.removeQueries({ queryKey: ["admin"] });
  };

  if (!authReady) {
    return <p className="py-20 text-center text-[var(--dim)]">نجهّز موقع الإدارة…</p>;
  }

  if (!token) {
    const needsBootstrap = authInfo.data && !authInfo.data.initialized;
    const canBootstrap = Boolean(needsBootstrap);
    return (
      <section dir="rtl" className="relative overflow-hidden">
        <img src={bgEntrance} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div aria-hidden className="absolute inset-0 bg-[#14100d]/80" />
        <div className="relative mx-auto flex min-h-[100svh] max-w-md flex-col items-center justify-center px-5 py-16 text-center text-[#f7f1e3]">
          <span dir="ltr" className="font-brand text-6xl text-white drop-shadow-lg">Welo</span>
          <p className="mt-3 flex items-center gap-2 font-semibold text-[#f0c75e]">
            <ShieldCheck size={19} /> موقع الإدارة — للفريق فقط
          </p>
          <p className="mt-2 leading-7 text-[#f3e9d2]">
            {canBootstrap
              ? "أول مرة هنا: أنشئ حساب المدير باسم مستخدم وكلمة مرور، ثم أنشئ حسابات الموظفين والمشرفين من الداخل."
              : "سجّل دخولك باسم المستخدم وكلمة المرور الخاصة بك — كل موظف ومشرف ومدير له حسابه، وكل إجراء يُسجَّل باسمه."}
          </p>
          <form
            className="mt-8 w-full rounded-[2rem] border border-[var(--border)] bg-[var(--surface)] p-6 text-start text-[var(--text)] shadow-2xl"
            onSubmit={(e: FormEvent) => {
              e.preventDefault();
              const errs: typeof fieldErrors = {};
              if (canBootstrap && bootName.trim().length < 1) errs.name = "اكتب اسم المدير";
              if (username.trim().length < 3) errs.username = "اسم المستخدم ٣ أحرف على الأقل، بدون مسافات";
              if (canBootstrap && password.length < 8) errs.password = "كلمة المرور ٨ أحرف على الأقل";
              if (!canBootstrap && password.length < 1) errs.password = "اكتب كلمة المرور";
              setFieldErrors(errs);
              setLoginError("");
              if (Object.keys(errs).length > 0) return;
              if (canBootstrap) bootstrap.mutate(); else login.mutate();
            }}
          >
            {canBootstrap ? (
              <>
                <label className="mb-2 block text-sm font-bold" htmlFor="admin-boot-name">اسم المدير</label>
                <input
                  maxLength={60} required
                  id="admin-boot-name"
                  aria-label="اسم المدير"
                  className={inputCls}
                  value={bootName}
                  onChange={(e) => { setBootName(e.target.value); setFieldErrors((f) => ({ ...f, name: undefined })); }}
                  autoComplete="name"
                  placeholder="مثال: عبدالله"
                  aria-invalid={Boolean(fieldErrors.name)}
                />
                <FieldError>{fieldErrors.name}</FieldError>
              </>
            ) : null}
            <label className="mb-2 mt-4 block text-sm font-bold" htmlFor="admin-username">اسم المستخدم</label>
            <input
              id="admin-username"
              aria-label="اسم المستخدم"
              className={`${inputCls} text-left`}
              value={username}
              onChange={(e) => { setUsername(e.target.value.replace(/\s/g, "").slice(0, 32)); setFieldErrors((f) => ({ ...f, username: undefined })); }}
              autoComplete="username"
              placeholder="username"
              dir="ltr"
              aria-invalid={Boolean(fieldErrors.username)}
            />
            <FieldError>{fieldErrors.username}</FieldError>
            <label className="mb-2 mt-4 block text-sm font-bold" htmlFor="admin-password">كلمة المرور</label>
            <input
              maxLength={72}
              id="admin-password"
              aria-label="كلمة المرور"
              type="password"
              className={`${inputCls} text-left`}
              value={password}
              onChange={(e) => { setPassword(e.target.value.slice(0, 72)); setFieldErrors((f) => ({ ...f, password: undefined })); }}
              autoComplete={canBootstrap ? "new-password" : "current-password"}
              placeholder="••••••••"
              dir="ltr"
              aria-invalid={Boolean(fieldErrors.password)}
            />
            <FieldError>{fieldErrors.password}</FieldError>
            {loginError ? (
              <p role="alert" className="mt-3 rounded-2xl border border-red-800/70 bg-red-950/70 px-3.5 py-2.5 text-sm font-semibold text-red-200">{loginError}</p>
            ) : null}
            <button type="submit" disabled={login.isPending || bootstrap.isPending} className={`${btnPrimary} mt-5 w-full py-3.5 text-lg`}>
              {login.isPending || bootstrap.isPending ? "نتحقق…" : canBootstrap ? "إنشاء حساب المدير والدخول" : "دخول الإدارة"}
            </button>
            {canBootstrap ? (
              <p className="mt-4 text-sm leading-6 text-[var(--dim)]">
                تنبيه: أنشئ حساب المدير الآن فوراً قبل مشاركة رابط الإدارة مع أي أحد،
                فأول حساب يُنشأ هنا يصبح المدير ويُقفل الإنشاء بعدها.
              </p>
            ) : null}
          </form>
        </div>
      </section>
    );
  }

  if (!data && !dashError) {
    return <p className="py-20 text-center text-[var(--dim)]">نجهّز لوحة الإدارة…</p>;
  }
  if (!data) {
    return (
      <section className="mx-auto max-w-md py-20 text-center">
        <p className="text-lg font-bold">انتهت الجلسة أو تعذّر التحميل</p>
        <p className="mt-2 text-[var(--dim)]">{dashError || "سجّل دخولك باسم المستخدم وكلمة المرور من جديد."}</p>
        <button type="button" onClick={() => void logout()} className={`${btnPrimary} mt-6 mx-auto`}>
          تسجيل الدخول
        </button>
      </section>
    );
  }

  const actor = data.actor;
  const tabs: { key: typeof tab; label: string; badge?: number }[] = [
    { key: "orders", label: "إدارة الطلبات", badge: data.stats.newOrders },
    { key: "menu", label: "المنيو" },
    { key: "reports", label: "التقارير" },
    ...(actor.role === "manager" ? [{ key: "staff" as const, label: "الموظفون" }] : []),
    ...(actor.role !== "employee" ? [{ key: "audit" as const, label: "السجل" }] : []),
  ];

  return (
    <section dir="rtl" className="mx-auto w-full max-w-6xl overflow-x-clip px-4 pb-10 pt-6 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-3xl font-bold sm:text-4xl">
            إدارة <span dir="ltr" className="font-brand">Welo</span>
          </h2>
          <p className="mt-1 text-sm text-[var(--dim)]">
            {actor.name} · {ROLE_AR[actor.role]}
            · تتحدث لحظياً من قاعدة البيانات
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label={sound ? "كتم صوت التنبيه" : "تشغيل صوت التنبيه"}
            aria-pressed={sound}
            onClick={() => {
              setSound(!sound);
              if (!sound) beep();
            }}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] transition active:scale-90"
          >
            {sound ? <Volume2 size={19} /> : <BellOff size={19} />}
          </button>
          <button type="button" onClick={() => void logout()} className={btnGhost}>
            <LogOut size={17} /> خروج
          </button>
        </div>
      </div>

      {alert ? (
        <button
          type="button"
          role="alert"
          onClick={() => { setTab("orders"); setAlert(""); }}
          className="animate-alert-pulse mt-5 flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-[#c21440] px-5 py-4 text-lg font-bold text-white shadow-xl transition active:scale-[0.98]"
        >
          <Bell size={22} className="animate-bounce" /> {alert} — اضغط لعرض الطلبات
        </button>
      ) : null}

      {/* تبويبات الإدارة أول ما يظهر بعد الدخول: «إدارة الطلبات» أولاً
          وبارزاً بعدّاد الطلبات الجديدة، وتُفتح الإدارة عليه افتراضياً.
          شبكة ثابتة حتى تظهر كل التبويبات على الجوال والآيباد دون قص. */}
      <nav aria-label="أقسام الإدارة" className="mt-6">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-5">
          {tabs.map((item) => (
            <button
              key={item.key}
              type="button"
              aria-current={tab === item.key ? "page" : undefined}
              aria-label={item.key === "orders" ? `إدارة الطلبات، ${item.badge ?? 0} طلب جديد` : item.label}
              onClick={() => setTab(item.key)}
              className={`relative flex min-h-12 items-center justify-center gap-2 rounded-2xl px-3 py-3 font-bold transition-all duration-300 active:scale-95 ${
                item.key === "orders" ? "col-span-2 text-base sm:col-span-1 xl:text-base" : "text-sm sm:text-base"
              } ${
                tab === item.key
                  ? "bg-[var(--accent)] text-[var(--on-accent)] shadow-md ring-2 ring-[var(--accent)]/40"
                  : "border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--accent)]"
              }`}
            >
              {item.key === "orders" ? <ClipboardList size={20} aria-hidden /> : null}
              <span>{item.label}</span>
              {item.key === "orders" ? (
                <span
                  aria-hidden
                  className={`flex h-7 min-w-7 items-center justify-center rounded-full px-2 text-[13px] font-bold ${
                    (item.badge ?? 0) > 0
                      ? "animate-alert-pulse bg-[#c21440] text-white"
                      : tab === item.key
                        ? "bg-black/20 text-[var(--on-accent)]"
                        : "bg-[var(--surface-2)] text-[var(--dim)]"
                  }`}
                >
                  {item.badge ?? 0} جديد
                </span>
              ) : item.badge ? (
                <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-[#c21440] px-1.5 text-xs font-bold text-white">
                  {item.badge}
                </span>
              ) : null}
            </button>
          ))}
        </div>
      </nav>

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: "طلبات اليوم", value: String(data.stats.todayOrders), icon: <ClipboardList size={20} /> },
          { label: "مبيعات اليوم (جاهز + مكتمل)", value: <Price halalas={data.stats.todaySalesHalalas} />, icon: <Coffee size={20} /> },
          { label: "متوسط الطلب", value: <Price halalas={data.stats.todayAvgHalalas} />, icon: <PackageCheck size={20} /> },
          { label: "بانتظار الإجراء", value: `${data.stats.newOrders} طلب · ${data.stats.pendingReservations} حجز`, icon: <Bell size={20} /> },
        ].map((card) => (
          <div key={card.label} className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--surface-2)] text-[var(--accent)]">
              {card.icon}
            </span>
            <p className="mt-3 break-words text-xl font-bold">{card.value}</p>
            <p className="text-sm text-[var(--dim)]">{card.label}</p>
          </div>
        ))}
      </div>

      {actor.role === "manager" && (data.menu.length === 0 || data.spots.length === 0) ? (
        <SeedBanner menuCount={data.menu.length} spotsCount={data.spots.length} />
      ) : null}

      {tab === "orders" ? <OrdersTab data={data} token={token} now={now} role={actor.role} /> : null}
      {tab === "menu" ? <MenuTab data={data} token={token} /> : null}
      {tab === "reports" ? <ReportsTab data={data} /> : null}
      {tab === "staff" && actor.role === "manager" ? <StaffTab data={data} token={token} /> : null}
      {tab === "audit" && actor.role !== "employee" ? <AuditTab data={data} /> : null}
    </section>
  );
}

function useAdminMutation<TArgs>(fn: (args: TArgs) => Promise<unknown>) {
  const queryClient = useQueryClient();
  const [error, setError] = useState("");
  const mutation = useMutation({
    mutationFn: fn,
    onSuccess: () => {
      setError("");
      void queryClient.invalidateQueries({ queryKey: ["admin"] });
      void queryClient.invalidateQueries({ queryKey: ["home"] });
    },
    onError: (err) => setError(err instanceof Error ? err.message : "تعذّر تنفيذ الإجراء"),
  });
  return { mutation, error, setError };
}

function SeedBanner({ menuCount, spotsCount }: { menuCount: number; spotsCount: number }) {
  const { mutation, error } = useAdminMutation(() => api.seedInitialData());
  return (
    <section className="mt-6 rounded-3xl border border-[var(--accent)]/60 bg-[var(--surface)] p-5 shadow-sm">
      <h3 className="text-xl font-bold">البيانات الأولية لم تُزرع بعد</h3>
      <p className="mt-1 leading-7 text-[var(--dim)]">
        المنيو الحالي {menuCount} صنفاً وأماكن الحجز {spotsCount} مكاناً. ازرع منيو Welo الرسمي
        (٢١ منتجاً) وأماكن الحجز السبعة عشر بضغطة واحدة، ولن يُكتب فوق أي بيانات موجودة.
      </p>
      <button
        type="button"
        disabled={mutation.isPending}
        onClick={() => mutation.mutate(undefined)}
        className={`${btnPrimary} mt-4`}
      >
        {mutation.isPending ? "نزرع البيانات…" : "زرع المنيو والأماكن الأولية"}
      </button>
      {error ? <p role="alert" className="mt-2 text-sm font-semibold text-red-300">{error}</p> : null}
    </section>
  );
}

function NotesBlock({
  data, token, entity, entityId,
}: {
  data: Dashboard; token?: string; entity: "order" | "reservation"; entityId: string;
}) {
  const [text, setText] = useState("");
  const [blankError, setBlankError] = useState("");
  const { mutation, error } = useAdminMutation((args: { text: string }) =>
    api.adminAddNote({ entity, entityId, text: args.text }),
  );
  const notes = data.notes.filter((n) => n.entity === entity && n.entityId === entityId);
  return (
    <div className="mt-4 rounded-2xl bg-[var(--surface-2)]/70 p-3.5">
      <p className="text-sm font-bold">ملاحظات الفريق الداخلية</p>
      {notes.length > 0 ? (
        <ul className="mt-2 space-y-1.5 text-sm">
          {[...notes].reverse().map((note) => (
            <li key={note.id} className="leading-6">
              <span className="font-bold text-[var(--accent)]">{note.actorName}</span>
              <span className="text-[var(--dim)]"> · {clockTime(note.createdAt)} — </span>
              {note.text}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-1 text-sm text-[var(--dim)]">لا ملاحظات بعد.</p>
      )}
      <form
        className="mt-3 flex gap-2"
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          if (!text.trim()) {
            setBlankError("اكتب الملاحظة أولاً");
            return;
          }
          setBlankError("");
          mutation.mutate({ text: text.trim() }, { onSuccess: () => setText("") });
        }}
      >
        <input
          maxLength={300}
          aria-label="ملاحظة داخلية جديدة"
          className={`${inputCls} min-w-0 flex-1`}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="اكتب ملاحظة للفريق…"
        />
        <button type="submit" disabled={mutation.isPending} className={btnPrimary}>
          <Plus size={17} /> إضافة
        </button>
      </form>
      {error || blankError ? <p role="alert" className="mt-2 text-sm font-semibold text-red-300">{error || blankError}</p> : null}
    </div>
  );
}

function OrdersTab({ data, token, now, role }: { data: Dashboard; token?: string; now: number; role: Role }) {
  const [filter, setFilter] = useState<"active" | Order["status"] | "all">("active");
  const [search, setSearch] = useState("");
  const [todayOnly, setTodayOnly] = useState(false);
  const filters: { key: typeof filter; label: string }[] = [
    { key: "active", label: "قيد العمل" },
    { key: "new", label: "جديد" },
    { key: "accepted", label: "مقبول" },
    { key: "preparing", label: "قيد التحضير" },
    { key: "ready", label: "جاهز" },
    { key: "completed", label: "مكتمل" },
    { key: "rejected", label: "مرفوض" },
    { key: "all", label: "الكل" },
  ];
  const todayStr = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Riyadh" }).format(new Date(now));
  const orders = data.orders.filter((order) => {
    if (filter === "active" && !["new", "accepted", "preparing", "ready"].includes(order.status)) return false;
    if (filter !== "active" && filter !== "all" && order.status !== filter) return false;
    if (todayOnly) {
      const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Riyadh" }).format(new Date(order.createdAt));
      if (day !== todayStr) return false;
    }
    const q = search.trim();
    if (q && !`${order.code} ${order.customerName} ${order.phone}`.includes(q)) return false;
    return true;
  });
  return (
    <div className="mt-6">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h3 className="flex items-center gap-2 text-2xl font-bold">
          <ClipboardList size={24} aria-hidden className="text-[var(--accent)]" />
          إدارة الطلبات
        </h3>
        <span
          className={`rounded-full px-3 py-1.5 text-sm font-bold ${
            data.stats.newOrders > 0
              ? "animate-alert-pulse bg-[#c21440] text-white"
              : "bg-[var(--surface-2)] text-[var(--dim)]"
          }`}
        >
          {data.stats.newOrders} طلب جديد بانتظار الإجراء
        </span>
        {data.stats.pendingReservations > 0 ? (
          <a
            href="#today-reservations"
            className="animate-alert-pulse flex min-h-11 items-center rounded-full bg-[#c21440] px-4 py-2 text-sm font-bold text-white transition active:scale-95"
          >
            {data.stats.pendingReservations} حجز محلي بانتظار التأكيد ↓
          </a>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {filters.map((item) => (
          <button
            key={item.key}
            type="button"
            aria-pressed={filter === item.key}
            onClick={() => setFilter(item.key)}
            className={chipFilter(filter === item.key)}
          >
            {item.label}
          </button>
        ))}
        <label className="flex min-h-11 cursor-pointer items-center gap-2 text-base font-semibold">
          <input
            type="checkbox"
            aria-label="طلبات اليوم فقط"
            checked={todayOnly}
            onChange={(e) => setTodayOnly(e.target.checked)}
            className="h-5 w-5 accent-[#b45309]"
          />
          اليوم فقط
        </label>
        <span className="relative flex-1 min-w-44">
          <Search size={17} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-[var(--dim)]" />
          <input
            aria-label="بحث في الطلبات"
            className={`${inputCls} ps-10`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث برقم الطلب أو الاسم أو الجوال"
          />
        </span>
      </div>
      {orders.length === 0 ? (
        <EmptyState title="لا طلبات في هذا العرض الآن" hint="الطلبات الجديدة تظهر هنا لحظياً مع تنبيه صوتي. جرّب فلتر «الكل» أو امسح البحث إن كنت تبحث عن طلب قديم." />
      ) : (
        <div className="mt-5 grid gap-4 lg:grid-cols-2">
          {orders.map((order) => (
            <OrderCard key={order.id} order={order} data={data} token={token} now={now} />
          ))}
        </div>
      )}

      {/* الحجوزات والأماكن مدمجة هنا: طلب المحلي يحجز مكانه مع الطلب،
          فلا حاجة لصفحة منفصلة — كل شيء في مكان واحد. */}
      <ReservationsSection data={data} token={token} now={now} />
      <SpotsSection data={data} token={token} role={role} now={now} />
    </div>
  );
}

function OrderCard({ order, data, token, now }: { order: Order; data: Dashboard; token?: string; now: number }) {
  const [prep, setPrep] = useState(10);
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState("");
  const [rejecting, setRejecting] = useState(false);
  const { ask, dialog } = useConfirm();
  const { mutation, error } = useAdminMutation(
    (args: { status: Order["status"]; prepMinutes?: number; reason?: string }) =>
      api.adminUpdateOrder({ id: order.id, ...args }),
  );
  const ageMins = Math.floor((now - new Date(order.createdAt).getTime()) / 60000);
  const late = ["new", "accepted", "preparing"].includes(order.status) && ageMins >= 15;
  const act = (status: Order["status"], extra?: { prepMinutes?: number; reason?: string }) =>
    mutation.mutate({ status, ...extra });
  const release = useAdminMutation(() => api.adminReleaseSpot({ orderId: order.id }));
  return (
    <article
      className={`rounded-[1.8rem] border bg-[var(--surface)] p-5 shadow-sm ${
        order.status === "new"
          ? "animate-alert-pulse border-[#c21440]"
          : late
            ? "border-amber-500"
            : "border-[var(--border)]"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-lg font-bold">
          <span dir="ltr">{order.code}</span>
          <span className={`ms-2 rounded-full px-3 py-1.5 text-sm font-bold ${ORDER_STATUS_STYLE[order.status]}`}>
            {ORDER_STATUS_AR[order.status]}
          </span>
        </p>
        <p className={`text-sm font-semibold ${late ? "text-amber-600" : "text-[var(--dim)]"}`}>
          {elapsed(order.createdAt, now)} · {clockTime(order.createdAt)}
          {order.prepMinutes ? ` · تحضير متوقع ${order.prepMinutes} د` : ""}
        </p>
      </div>
      <p className="mt-2 font-semibold">
        {order.customerName}
        <span className="text-[var(--dim)]">
          {" "}· {order.fulfillment === "pickup" ? "سفري" : "محلي"} · الدفع عند الاستلام
        </span>
      </p>
      {order.fulfillment === "dine_in" ? (
        <p className="mt-2 rounded-2xl border border-emerald-800/70 bg-emerald-950/70 px-3.5 py-2.5 font-bold text-emerald-200">
          محلي — {order.spotLabel ? <span dir="ltr" className="text-lg font-black">{spotCode(order.spotLabel)}</span> : "مكان غير محدد"}
          {order.dineInDate ? ` · يوم ${order.dineInDate}` : ""}
          {order.dineInTime ? ` · الساعة ${timeLabel(order.dineInTime)}` : ""}
          {order.guests ? ` · ${order.guests} ${order.guests === 1 ? "ضيف" : "ضيوف"}` : ""}
          {order.reservationCode ? (
            <span className="font-semibold"> · حجز <span dir="ltr">{order.reservationCode}</span></span>
          ) : null}
        </p>
      ) : (
        <p className="mt-2 inline-block rounded-full bg-[var(--surface-2)] px-3.5 py-1.5 text-sm font-bold text-[var(--dim)]">
          سفري — استلام من الكافيه
        </p>
      )}
      <p className="mt-1 flex flex-wrap gap-2 text-sm">
        <a href={`tel:${order.phone}`} className={contactCls} aria-label={`اتصال بـ ${order.customerName}`}>
          <Phone size={14} /> <span dir="ltr">{order.phone}</span>
        </a>
        <a
          href={waLink(order.phone, orderWaText(order))}
          target="_blank" rel="noreferrer"
          className={waCls}
          aria-label={`واتساب ${order.customerName}`}
        >
          {order.status === "ready" ? "واتساب — إرسال رسالة الجاهزية" : "واتساب"}
        </a>
        {order.handledBy ? <span className="flex min-h-11 items-center rounded-full bg-[var(--surface-2)] px-4 py-2 text-[var(--dim)]">آخر إجراء: {order.handledBy}</span> : null}
      </p>
      <ul className="mt-3 space-y-1 border-y border-dashed border-[var(--border)] py-3 text-[15px]">
        {order.items.map((item, i) => (
          <li key={i} className="flex justify-between gap-3">
            <span className="min-w-0 break-words"><b>{item.quantity}×</b> {item.itemName}</span>
            <span className="shrink-0 text-[var(--dim)]"><Price halalas={item.unitPriceHalalas * item.quantity} /></span>
          </li>
        ))}
        <li className="flex justify-between pt-1 text-lg font-bold">
          <span>المجموع</span><span><Price halalas={order.totalHalalas} /></span>
        </li>
      </ul>
      {order.notes ? (
        <p className="mt-3 rounded-2xl border border-amber-800/70 bg-amber-950/70 px-3.5 py-2.5 font-semibold text-amber-200">
          ملاحظة الزبون: {order.notes}
        </p>
      ) : null}
      {order.rejectReason && (order.status === "rejected" || order.status === "cancelled") ? (
        <p className="mt-3 rounded-2xl border border-red-800/70 bg-red-950/70 px-3.5 py-2.5 font-semibold text-red-200">
          السبب: {order.rejectReason}
        </p>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {order.status === "new" ? (
          <>
            <span className="flex items-center gap-1.5 text-sm font-bold">
              وقت التحضير
              <select
                aria-label="وقت التحضير المتوقع بالدقائق"
                className="min-h-11 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-base font-bold"
                value={prep}
                onChange={(e) => setPrep(Number(e.target.value))}
              >
                {[5, 10, 15, 20, 30, 45].map((m) => (
                  <option key={m} value={m}>{m} دقيقة</option>
                ))}
              </select>
            </span>
            <button type="button" disabled={mutation.isPending} onClick={() => act("accepted", { prepMinutes: prep })} className={btnNext}>
              <Check size={18} /> قبول الطلب
            </button>
            <button type="button" aria-expanded={rejecting} onClick={() => setRejecting(!rejecting)} className={btnDanger}>
              <X size={17} /> رفض
            </button>
          </>
        ) : null}
        {order.status === "accepted" ? (
          <>
            <button type="button" disabled={mutation.isPending} onClick={() => act("preparing")} className={btnNext}>
              <ChefHat size={18} /> بدء التحضير
            </button>
            <button type="button" aria-expanded={rejecting} onClick={() => setRejecting(!rejecting)} className={btnDanger}>
              <X size={17} /> رفض
            </button>
          </>
        ) : null}
        {order.status === "preparing" ? (
          <button type="button" disabled={mutation.isPending} onClick={() => act("ready")} className={btnNext}>
            <PackageCheck size={18} /> جاهز للاستلام
          </button>
        ) : null}
        {order.status === "ready" ? (
          <button type="button" disabled={mutation.isPending} onClick={() => act("completed")} className={btnNext}>
            <Check size={18} /> تم التسليم — إكمال
          </button>
        ) : null}
        {["preparing", "ready"].includes(order.status) ? (
          <button type="button" aria-expanded={rejecting} onClick={() => setRejecting(!rejecting)} className={btnDanger}>
            <X size={17} /> إلغاء الطلب
          </button>
        ) : null}
        {order.fulfillment === "dine_in" &&
        ["new", "accepted", "preparing", "ready"].includes(order.status) ? (
          <button
            type="button"
            disabled={release.mutation.isPending}
            onClick={() =>
              ask({
                title: `تحرير المكان ${order.spotLabel ? spotCode(order.spotLabel) : ""}؟`,
                body: `غادر ${order.customerName} الكافيه؟ سيتحرر مكانه فوراً ويصير متاحاً للحجز، ويُحدَّث تتبعه.`,
                confirmLabel: "نعم، حرّر المكان",
                onConfirm: () => release.mutation.mutate(undefined),
              })
            }
            className="flex min-h-[52px] flex-1 basis-44 items-center justify-center gap-1.5 rounded-full border-2 border-emerald-500 px-6 py-3 text-lg font-bold text-emerald-300 transition active:scale-95 disabled:opacity-50"
          >
            <MapPin size={18} /> حرّر المكان
          </button>
        ) : null}
      </div>
      {release.error ? <p role="alert" className="mt-2 text-sm font-semibold text-red-300">{release.error}</p> : null}
      {rejecting ? (
        <form
          className="mt-3"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            if (!reason.trim()) {
              setReasonError("اكتب سبب الرفض أو الإلغاء — يظهر للزبون");
              return;
            }
            setReasonError("");
            const isReject = order.status === "new" || order.status === "accepted";
            ask({
              title: isReject ? `رفض الطلب ${order.code}؟` : `إلغاء الطلب ${order.code}؟`,
              body: `السبب الذي سيصل للزبون: «${reason.trim()}». لا يمكن التراجع بعد التنفيذ.`,
              confirmLabel: isReject ? "نعم، ارفض الطلب" : "نعم، ألغِ الطلب",
              onConfirm: () => {
                act(isReject ? "rejected" : "cancelled", { reason: reason.trim() });
                setRejecting(false);
              },
            });
          }}
        >
          <div className="flex flex-wrap gap-2">
            <input
              aria-label="سبب الرفض أو الإلغاء"
              aria-invalid={Boolean(reasonError)}
              className={`${inputCls} min-w-0 flex-1 basis-52`}
              value={reason}
              onChange={(e) => { setReason(e.target.value); setReasonError(""); }}
              placeholder="سبب الرفض (يظهر للزبون) — مثال: نفد الصنف اليوم"
            />
            <button type="submit" disabled={mutation.isPending} className={btnDangerSolid}>
              {order.status === "new" || order.status === "accepted" ? "رفض الطلب" : "إلغاء الطلب"}
            </button>
            <button type="button" onClick={() => setRejecting(false)} className={btnGhost}>
              تراجع
            </button>
          </div>
          <FieldError>{reasonError}</FieldError>
        </form>
      ) : null}
      {error ? <p role="alert" className="mt-2 text-sm font-semibold text-red-300">{error}</p> : null}
      {dialog}
      <NotesBlock data={data} token={token} entity="order" entityId={order.id} />
    </article>
  );
}

function ReservationsSection({ data, token, now }: { data: Dashboard; token?: string; now: number }) {
  const [filter, setFilter] = useState<"today" | "active" | Reservation["status"] | "all">("today");
  const [search, setSearch] = useState("");
  const dayFmt = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Riyadh" });
  const todayStr = dayFmt.format(new Date(now));
  const tomorrowStr = dayFmt.format(new Date(now + 86400000));
  const filters: { key: typeof filter; label: string }[] = [
    { key: "today", label: "اليوم وبكرا" },
    { key: "active", label: "قيد العمل" },
    { key: "pending", label: "بانتظار التأكيد" },
    { key: "confirmed", label: "مؤكد" },
    { key: "seated", label: "حضر" },
    { key: "completed", label: "انتهى" },
    { key: "rejected", label: "مرفوض" },
    { key: "all", label: "الكل" },
  ];
  const reservations = data.reservations
    .filter((r) => {
      if (filter === "today") {
        if (r.date !== todayStr && r.date !== tomorrowStr) return false;
        if (!["pending", "confirmed", "seated"].includes(r.status)) return false;
      }
      if (filter === "active" && !["pending", "confirmed", "seated"].includes(r.status)) return false;
      if (filter !== "today" && filter !== "active" && filter !== "all" && r.status !== filter) return false;
      const q = search.trim();
      if (q && !`${r.code} ${r.customerName} ${r.phone} ${r.date}`.includes(q)) return false;
      return true;
    })
    .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
  return (
    <section id="today-reservations" aria-label="حجوزات المحلي" className="mt-12 scroll-mt-6">
      <h3 className="flex flex-wrap items-center gap-2 text-2xl font-bold">
        <CalendarCheck size={24} aria-hidden className="text-[var(--accent)]" />
        حجوزات المحلي — اليوم وبكرا
        {data.stats.pendingReservations > 0 ? (
          <span className="animate-alert-pulse rounded-full bg-[#c21440] px-3 py-1 text-sm font-bold text-white">
            {data.stats.pendingReservations} بانتظار التأكيد
          </span>
        ) : null}
      </h3>
      <p className="mt-1 text-sm text-[var(--dim)]">
        حجز المكان يأتي مع طلب المحلي نفسه. أكّد الحجز أو ارفضه بسبب، أو غيّر مكانه ووقته من زر «تعديل المكان والوقت» داخل بطاقته.
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {filters.map((item) => (
          <button
            key={item.key}
            type="button"
            aria-pressed={filter === item.key}
            onClick={() => setFilter(item.key)}
            className={chipFilter(filter === item.key)}
          >
            {item.label}
          </button>
        ))}
        <span className="relative flex-1 min-w-44">
          <Search size={17} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-[var(--dim)]" />
          <input
            aria-label="بحث في الحجوزات"
            className={`${inputCls} ps-10`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث برقم الحجز أو الاسم أو التاريخ"
          />
        </span>
      </div>
      {reservations.length === 0 ? (
        <EmptyState title="لا حجوزات في هذا العرض الآن" hint="حجوزات المحلي لليوم وبكرا تظهر هنا فور وصولها مع طلب المحلي." />
      ) : (
        <div className="mt-5 grid gap-4 lg:grid-cols-2">
          {reservations.map((r) => (
            <ReservationCard key={r.id} reservation={r} data={data} token={token} now={now} />
          ))}
        </div>
      )}
    </section>
  );
}

function ReservationCard({
  reservation: r, data, token, now,
}: {
  reservation: Reservation; data: Dashboard; token?: string; now: number;
}) {
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState("");
  const [editError, setEditError] = useState("");
  const [rejecting, setRejecting] = useState(false);
  const [editing, setEditing] = useState(false);
  const { ask, dialog } = useConfirm();
  const [spotId, setSpotId] = useState(r.spotId ?? data.spots.find((spot) => spot.active)?.id ?? "");
  const [time, setTime] = useState(r.time);
  const [date, setDate] = useState(r.date);
  const [guests, setGuests] = useState(r.guests);
  const { mutation, error } = useAdminMutation(
    (args: {
      status?: Reservation["status"]; spotId?: string; time?: string;
      date?: string; guests?: number; reason?: string;
    }) => api.adminUpdateReservation({ id: r.id, ...args }),
  );
  const release = useAdminMutation(() => api.adminReleaseSpot({ reservationId: r.id }));
  return (
    <article
      className={`rounded-[1.8rem] border bg-[var(--surface)] p-5 shadow-sm ${
        r.status === "pending" ? "animate-alert-pulse border-[#c21440]" : "border-[var(--border)]"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-lg font-bold">
          <span dir="ltr">{r.code}</span>
          <span className={`ms-2 rounded-full px-3 py-1.5 text-sm font-bold ${RES_STATUS_STYLE[r.status]}`}>
            {RES_STATUS_AR[r.status]}
          </span>
        </p>
        <p className="text-sm font-semibold text-[var(--dim)]">{elapsed(r.createdAt, now)}</p>
      </div>
      <p className="mt-2 font-semibold">
        {r.customerName}
        <span className="text-[var(--dim)]"> · {r.spotLabel ? <span dir="ltr" className="font-black text-[var(--text)]">{spotCode(r.spotLabel)}</span> : `طاولة ${r.tableNo ?? "—"}`} · {r.guests} ضيوف</span>
      </p>
      <p className="mt-1 font-semibold text-[var(--accent)]">
        {r.date} · {timeLabel(r.time)}
      </p>
      <p className="mt-2 flex flex-wrap gap-2 text-sm">
        <a href={`tel:${r.phone}`} className={contactCls} aria-label={`اتصال بـ ${r.customerName}`}>
          <Phone size={14} /> <span dir="ltr">{r.phone}</span>
        </a>
        <a
          href={waLink(r.phone, reservationWaText(r))}
          target="_blank" rel="noreferrer"
          className={waCls}
          aria-label={`واتساب ${r.customerName}`}
        >
          {r.status === "confirmed" ? "واتساب — إرسال تأكيد الحجز" : "واتساب"}
        </a>
        {r.handledBy ? <span className="flex min-h-11 items-center rounded-full bg-[var(--surface-2)] px-4 py-2 text-[var(--dim)]">آخر إجراء: {r.handledBy}</span> : null}
      </p>
      {r.notes ? (
        <p className="mt-3 rounded-2xl border border-amber-800/70 bg-amber-950/70 px-3.5 py-2.5 font-semibold text-amber-200">
          ملاحظة الزبون: {r.notes}
        </p>
      ) : null}
      {r.rejectReason && (r.status === "rejected" || r.status === "cancelled") ? (
        <p className="mt-3 rounded-2xl border border-red-800/70 bg-red-950/70 px-3.5 py-2.5 font-semibold text-red-200">
          السبب: {r.rejectReason}
        </p>
      ) : null}
      <div className="mt-4 flex flex-wrap gap-2">
        {r.status === "pending" ? (
          <button type="button" disabled={mutation.isPending} onClick={() => mutation.mutate({ status: "confirmed" })} className={btnNext}>
            <CalendarCheck size={18} /> تأكيد الحجز
          </button>
        ) : null}
        {r.status === "confirmed" ? (
          <button type="button" disabled={mutation.isPending} onClick={() => mutation.mutate({ status: "seated" })} className={btnNext}>
            <Users size={18} /> حضر الزبون
          </button>
        ) : null}
        {r.status === "seated" ? (
          <button type="button" disabled={mutation.isPending} onClick={() => mutation.mutate({ status: "completed" })} className={btnNext}>
            <Check size={18} /> انتهت الزيارة
          </button>
        ) : null}
        {["pending", "confirmed", "seated"].includes(r.status) ? (
          <>
            <button type="button" aria-expanded={editing} onClick={() => setEditing(!editing)} className={btnGhost}>
              تعديل المكان والوقت
            </button>
            <button type="button" aria-expanded={rejecting} onClick={() => setRejecting(!rejecting)} className={btnDanger}>
              <X size={17} /> {r.status === "pending" ? "رفض" : "إلغاء"}
            </button>
            <button
              type="button"
              disabled={release.mutation.isPending}
              onClick={() =>
                ask({
                  title: `تحرير المكان ${r.spotLabel ? spotCode(r.spotLabel) : ""}؟`,
                  body: `غادر ${r.customerName} الكافيه؟ سيتحرر مكانه فوراً ويصير متاحاً للحجز، ويُحدَّث تتبعه.`,
                  confirmLabel: "نعم، حرّر المكان",
                  onConfirm: () => release.mutation.mutate(undefined),
                })
              }
              className="flex min-h-[52px] flex-1 basis-44 items-center justify-center gap-1.5 rounded-full border-2 border-emerald-500 px-6 py-3 text-lg font-bold text-emerald-300 transition active:scale-95 disabled:opacity-50"
            >
              <MapPin size={18} /> حرّر المكان
            </button>
          </>
        ) : null}
      </div>
      {release.error ? <p role="alert" className="mt-2 text-sm font-semibold text-red-300">{release.error}</p> : null}
      {editing ? (
        <form
          className="mt-3 grid grid-cols-1 gap-2 min-[420px]:grid-cols-2 sm:grid-cols-4"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            if (!spotId) { setEditError("اختر مكان الحجز"); return; }
            if (!date) { setEditError("اختر تاريخ الحجز"); return; }
            if (!Number.isFinite(guests) || guests < 1 || guests > 20) {
              setEditError("عدد الضيوف بين ١ و٢٠");
              return;
            }
            setEditError("");
            mutation.mutate(
              { spotId, time, date, guests },
              { onSuccess: () => setEditing(false) },
            );
          }}
        >
          <label className="min-w-0 text-sm font-bold">
            المكان
            <select aria-label="مكان الحجز" className={inputCls} value={spotId} onChange={(e) => setSpotId(e.target.value)}>
              {data.spots.filter((spot) => spot.active || spot.id === r.spotId).map((spot) => (
                <option key={spot.id} value={spot.id}>{spotCode(spot.label)} · {seatsText(spot.capacity, "ar")}</option>
              ))}
            </select>
          </label>
          <label className="min-w-0 text-sm font-bold">
            الوقت
            <select aria-label="وقت الحجز" className={inputCls} value={time} onChange={(e) => setTime(e.target.value)}>
              {TIME_SLOTS.map((slot) => (
                <option key={slot} value={slot}>{timeLabel(slot)}</option>
              ))}
            </select>
          </label>
          <label className="min-w-0 text-sm font-bold">
            التاريخ
            <input aria-label="تاريخ الحجز" type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
          <label className="min-w-0 text-sm font-bold">
            الضيوف
            <input aria-label="عدد الضيوف" type="number" min={1} max={20} className={inputCls} value={guests} onChange={(e) => setGuests(Number(e.target.value))} />
          </label>
          <div className="min-[420px]:col-span-2 sm:col-span-4">
            <FieldError>{editError}</FieldError>
            <button type="submit" disabled={mutation.isPending} className={`${btnPrimary} mt-1 w-full`}>
              حفظ التعديل
            </button>
          </div>
        </form>
      ) : null}
      {rejecting ? (
        <form
          className="mt-3"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            if (!reason.trim()) {
              setReasonError("اكتب سبب الرفض أو الإلغاء — يظهر للزبون");
              return;
            }
            setReasonError("");
            const isReject = r.status === "pending";
            ask({
              title: isReject ? `رفض الحجز ${r.code}؟` : `إلغاء الحجز ${r.code}؟`,
              body: `حجز ${r.customerName} يوم ${r.date} الساعة ${timeLabel(r.time)}. السبب الذي سيصل للزبون: «${reason.trim()}». لا يمكن التراجع بعد التنفيذ.`,
              confirmLabel: isReject ? "نعم، ارفض الحجز" : "نعم، ألغِ الحجز",
              onConfirm: () =>
                mutation.mutate(
                  { status: isReject ? "rejected" : "cancelled", reason: reason.trim() },
                  { onSuccess: () => setRejecting(false) },
                ),
            });
          }}
        >
          <div className="flex flex-wrap gap-2">
            <input
              aria-label="سبب الرفض أو الإلغاء"
              aria-invalid={Boolean(reasonError)}
              className={`${inputCls} min-w-0 flex-1 basis-52`}
              value={reason}
              onChange={(e) => { setReason(e.target.value); setReasonError(""); }}
              placeholder="سبب الرفض (يظهر للزبون)"
            />
            <button type="submit" disabled={mutation.isPending} className={btnDangerSolid}>
              {r.status === "pending" ? "رفض الحجز" : "إلغاء الحجز"}
            </button>
            <button type="button" onClick={() => setRejecting(false)} className={btnGhost}>
              تراجع
            </button>
          </div>
          <FieldError>{reasonError}</FieldError>
        </form>
      ) : null}
      {error ? <p role="alert" className="mt-2 text-sm font-semibold text-red-300">{error}</p> : null}
      {dialog}
      <NotesBlock data={data} token={token} entity="reservation" entityId={r.id} />
    </article>
  );
}

function MenuTab({ data, token }: { data: Dashboard; token?: string }) {
  const canEdit = data.actor.role !== "employee";
  const [editing, setEditing] = useState<MenuItem | null>(null);
  const [adding, setAdding] = useState(false);
  const toggle = useAdminMutation((args: { id: string; available: boolean }) =>
    api.adminToggleMenuItem({ ...args }),
  );
  const { ask, dialog } = useConfirm();
  const categories = useMemo(() => [...new Set(data.menu.map((i) => i.category))], [data.menu]);
  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="leading-7 text-[var(--dim)]">
          إيقاف صنف نفدت كميته يبقيه ظاهراً في منيو الزبائن بعلامة «نفذت الكمية» ولا يقدرون يطلبونه.
          {canEdit ? " وتعديل الأسعار وإضافة الأصناف من هنا." : " تعديل الأسعار للمشرف والمدير."}
        </p>
        {canEdit ? (
          <button type="button" onClick={() => { setAdding(true); setEditing(null); }} className={btnPrimary}>
            <Plus size={18} /> صنف جديد
          </button>
        ) : null}
      </div>
      {toggle.error ? <p role="alert" className="mt-2 text-sm font-semibold text-red-300">{toggle.error}</p> : null}
      {adding ? (
        <MenuItemForm token={token} item={null} onDone={() => setAdding(false)} />
      ) : null}
      {data.menu.length === 0 ? (
        <EmptyState title="المنيو فارغ الآن" hint="ازرع المنيو الرسمي من الشريط أعلى الصفحة، أو أضف صنفاً جديداً من زر «صنف جديد»." />
      ) : null}
      {dialog}
      {categories.map((category) => (
        <div key={category} className="mt-7">
          <h3 className="font-display text-2xl font-bold text-[var(--accent)]">{category}</h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data.menu
              .filter((item) => item.category === category)
              .map((item) => (
                <article
                  key={item.id}
                  className={`rounded-3xl border bg-[var(--surface)] p-4 shadow-sm ${
                    item.available ? "border-[var(--border)]" : "border-red-300 opacity-75 dark:border-red-800"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-bold">{item.name}</p>
                      <p className="text-sm text-[var(--dim)]">{item.description}</p>
                      <p className="mt-1 font-bold text-[var(--accent)]">
                        {item.priceHalalas !== null ? <Price halalas={item.priceHalalas} /> : "بلا سعر"}
                      </p>
                    </div>
                    <span className={`rounded-full px-3 py-1.5 text-sm font-bold ${item.available ? BADGE_GOOD : BADGE_BAD}`}>
                      {item.available ? "متاح" : "نفذت الكمية"}
                    </span>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={toggle.mutation.isPending}
                      onClick={() => {
                        if (!item.available) {
                          toggle.mutation.mutate({ id: item.id, available: true });
                          return;
                        }
                        ask({
                          title: `إيقاف «${item.name}»؟`,
                          body: "سيبقى الصنف ظاهراً في منيو الزبائن بعلامة «نفذت الكمية» ولن يقدروا يطلبونه، حتى تعيد تفعيله من هنا.",
                          confirmLabel: "نعم، نفذت الكمية",
                          onConfirm: () => toggle.mutation.mutate({ id: item.id, available: false }),
                        });
                      }}
                      className={`${item.available ? btnDanger : btnPrimary} flex-1 basis-40`}
                    >
                      {item.available ? "نفذت الكمية" : "إعادة تفعيل — متاح"}
                    </button>
                    {canEdit ? (
                      <button type="button" onClick={() => { setEditing(item); setAdding(false); }} className={btnGhost}>
                        تعديل السعر
                      </button>
                    ) : null}
                  </div>
                  {editing?.id === item.id ? (
                    <MenuItemForm token={token} item={item} onDone={() => setEditing(null)} />
                  ) : null}
                </article>
              ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function MenuItemForm({
  token, item, onDone,
}: {
  token?: string; item: MenuItem | null; onDone: () => void;
}) {
  const [name, setName] = useState(item?.name ?? "");
  const [description, setDescription] = useState(item?.description ?? "");
  const [category, setCategory] = useState(item?.category ?? "مشروبات حارة");
  const [priceSar, setPriceSar] = useState(
    item?.priceHalalas !== null && item?.priceHalalas !== undefined
      ? String(item.priceHalalas / 100)
      : "",
  );
  const [available, setAvailable] = useState(item?.available ?? true);
  const [errors, setErrors] = useState<{ name?: string; price?: string }>({});
  const { ask, dialog } = useConfirm();
  const { mutation, error } = useAdminMutation(() =>
    api.adminSaveMenuItem({
      id: item?.id ?? null,
      name: name.trim(),
      description: description.trim(),
      category: category.trim(),
      priceSar: priceSar.trim() === "" ? null : Number(priceSar),
      available,
    }),
  );
  const del = useAdminMutation(() => api.adminDeleteMenuItem({ id: item?.id ?? "" }));
  return (
    <form
      className="mt-4 grid gap-3 rounded-3xl border border-[var(--accent)]/50 bg-[var(--surface)] p-4 sm:grid-cols-2"
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        const errs: typeof errors = {};
        if (!name.trim()) errs.name = "اكتب اسم الصنف";
        if (priceSar.trim() !== "" && (!Number.isFinite(Number(priceSar)) || Number(priceSar) < 0 || Number(priceSar) > 10000)) {
          errs.price = "السعر رقم بالريال بين صفر و١٠٠٠٠، أو اتركه فارغاً لصنف بلا سعر";
        }
        setErrors(errs);
        if (Object.keys(errs).length > 0) return;
        mutation.mutate(undefined, { onSuccess: onDone });
      }}
    >
      <label className="min-w-0 text-sm font-bold">
        اسم الصنف
        <input maxLength={80} aria-label="اسم الصنف" aria-invalid={Boolean(errors.name)} className={inputCls} value={name} onChange={(e) => { setName(e.target.value); setErrors((f) => ({ ...f, name: undefined })); }} />
        <FieldError>{errors.name}</FieldError>
      </label>
      <label className="min-w-0 text-sm font-bold">
        القسم
        <select aria-label="قسم الصنف" className={inputCls} value={category} onChange={(e) => setCategory(e.target.value)}>
          <option>مشروبات حارة</option>
          <option>مشروبات باردة</option>
          <option>حلويات</option>
        </select>
      </label>
      <label className="min-w-0 text-sm font-bold">
        الوصف / الاسم بالإنجليزية
        <input maxLength={200} aria-label="وصف الصنف" className={inputCls} value={description} onChange={(e) => setDescription(e.target.value)} />
      </label>
      <label className="min-w-0 text-sm font-bold">
        السعر بالريال
        <input type="number" min={0} max={10000} step="0.01" aria-label="السعر بالريال" aria-invalid={Boolean(errors.price)} className={inputCls} value={priceSar} onChange={(e) => { setPriceSar(e.target.value); setErrors((f) => ({ ...f, price: undefined })); }} inputMode="decimal" placeholder="مثال: 17" dir="ltr" />
        <FieldError>{errors.price}</FieldError>
      </label>
      <label className="flex min-h-11 cursor-pointer items-center gap-2 text-base font-bold">
        <input type="checkbox" aria-label="الصنف متاح للطلب" checked={available} onChange={(e) => setAvailable(e.target.checked)} className="h-5 w-5 accent-[#b45309]" />
        متاح للطلب (بدونها يظهر «نفذت الكمية»)
      </label>
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={mutation.isPending} className={btnPrimary}>
          {item ? "حفظ التعديل" : "إضافة الصنف"}
        </button>
        <button type="button" onClick={onDone} className={btnGhost}>إلغاء</button>
        {item ? (
          <button
            type="button"
            disabled={del.mutation.isPending}
            onClick={() =>
              ask({
                title: `حذف «${item.name}» نهائياً؟`,
                body: "سيختفي الصنف من منيو الزبائن ومن الإدارة. إن نفدت كميته فقط، استخدم «نفذت الكمية» بدل الحذف.",
                confirmLabel: "نعم، احذف الصنف",
                onConfirm: () => del.mutation.mutate(undefined, { onSuccess: onDone }),
              })
            }
            className={btnDanger}
          >
            <Trash2 size={16} /> حذف
          </button>
        ) : null}
      </div>
      {error || del.error ? (
        <p role="alert" className="text-sm font-semibold text-red-300 sm:col-span-2">
          {error || del.error}
        </p>
      ) : null}
      {dialog}
    </form>
  );
}

function ReportsTab({ data }: { data: Dashboard }) {
  const maxSales = Math.max(1, ...data.stats.last7Days.map((d) => d.salesHalalas));
  const statusCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const order of data.orders) counts.set(order.status, (counts.get(order.status) ?? 0) + 1);
    return counts;
  }, [data.orders]);
  return (
    <div className="mt-6 grid gap-4 lg:grid-cols-2">
      <section className="rounded-[1.8rem] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm">
        <h3 className="font-display text-2xl font-bold">مبيعات آخر ٧ أيام</h3>
        <div className="mt-5 flex h-44 items-end gap-2" dir="ltr">
          {data.stats.last7Days.map((day) => (
            <div key={day.date} className="flex min-w-0 flex-1 flex-col items-center gap-2">
              <span className="text-xs font-bold">{day.salesHalalas > 0 ? <Price halalas={day.salesHalalas} /> : ""}</span>
              <div
                className="w-full rounded-t-xl bg-gradient-to-t from-[#b45309] to-[#f0c75e] transition-all duration-700"
                style={{ height: `${Math.max(4, (day.salesHalalas / maxSales) * 120)}px` }}
                role="img"
                aria-label={`${day.date}: ${day.orders} طلب، مبيعات ${sar(day.salesHalalas)}`}
              />
              <span className="text-xs text-[var(--dim)]" dir="ltr">{day.date.slice(5)}</span>
              <span className="text-xs font-semibold">{day.orders} طلب</span>
            </div>
          ))}
        </div>
        <p className="mt-3 text-sm text-[var(--dim)]">المبيعات = الطلبات الجاهزة والمكتملة (الدفع عند الاستلام).</p>
      </section>
      <section className="rounded-[1.8rem] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm">
        <h3 className="font-display text-2xl font-bold">أكثر الأصناف طلباً اليوم</h3>
        {data.stats.topItems.length === 0 ? (
          <p className="mt-4 leading-7 text-[var(--dim)]">لا طلبات اليوم بعد — ستظهر هنا أكثر الأصناف طلباً فور وصول أول طلب.</p>
        ) : (
          <ol className="mt-4 space-y-2.5">
            {data.stats.topItems.map((item, i) => (
              <li key={item.name} className="flex items-center justify-between gap-3 rounded-2xl bg-[var(--surface-2)]/70 px-4 py-3">
                <span className="font-semibold"><b className="text-[var(--accent)]">{i + 1}.</b> {item.name}</span>
                <span className="font-bold">{item.quantity}×</span>
              </li>
            ))}
          </ol>
        )}
        <h3 className="font-display mt-7 text-2xl font-bold">الطلبات حسب الحالة</h3>
        <div className="mt-3 flex flex-wrap gap-2">
          {(Object.keys(ORDER_STATUS_AR) as Order["status"][]).map((status) => (
            <span key={status} className={`inline-flex min-h-9 items-center rounded-full px-3.5 py-1.5 text-sm font-bold ${ORDER_STATUS_STYLE[status]}`}>
              {ORDER_STATUS_AR[status]}: {statusCounts.get(status) ?? 0}
            </span>
          ))}
        </div>
      </section>
    </div>
  );
}

function StaffTab({ data, token }: { data: Dashboard; token?: string }) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const del = useAdminMutation((args: { id: string }) => api.adminDeleteStaff({ ...args }));
  const { ask, dialog } = useConfirm();
  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-xl leading-7 text-[var(--dim)]">
          كل موظف ومشرف ومدير له اسم مستخدم وكلمة مرور خاصة يدخل بها من موقع الإدارة المنفصل، وكل قبول أو رفض أو تعديل يُسجَّل باسمه في السجل.
          الموظف يدير الطلبات والحجوزات ويوقف الأصناف النافدة، والمشرف يضيف تعديل الأسعار والتقارير والسجل، والمدير يدير الحسابات.
        </p>
        <button type="button" onClick={() => { setAdding(true); setEditingId(null); }} className={btnPrimary}>
          <Plus size={18} /> حساب جديد
        </button>
      </div>
      {del.error ? <p role="alert" className="mt-2 text-sm font-semibold text-red-300">{del.error}</p> : null}
      {adding ? <StaffForm token={token} member={null} onDone={() => setAdding(false)} /> : null}
      {dialog}
      {data.staff.length === 0 ? (
        <p className="mt-6 rounded-3xl border border-dashed border-[var(--border)] p-8 text-center leading-8 text-[var(--dim)]">
          لا حسابات فريق بعد. أنشئ أول حساب لموظفك باسم مستخدم وكلمة مرور يعرفها هو فقط،
          وسيقدر يدخل لموقع الإدارة من أي جهاز.
        </p>
      ) : (
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.staff.map((member) => (
            <article key={member.id} className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-lg font-bold">{member.name}</p>
                  <p className="text-sm text-[var(--dim)]">
                    {ROLE_AR[member.role]}
                    {member.username ? <> · <span dir="ltr" className="font-semibold">{member.username}</span></> : " · بلا اسم مستخدم بعد"}
                  </p>
                </div>
                <span className={`rounded-full px-3 py-1.5 text-sm font-bold ${member.active ? BADGE_GOOD : BADGE_BAD}`}>
                  {member.active ? "فعّال" : "موقوف"}
                </span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" onClick={() => { setEditingId(member.id); setAdding(false); }} className={btnGhost}>
                  تعديل الحساب
                </button>
                <button
                  type="button"
                  disabled={del.mutation.isPending}
                  onClick={() =>
                    ask({
                      title: `حذف حساب ${member.name}؟`,
                      body: `لن يقدر ${member.name} (${ROLE_AR[member.role]}) على الدخول للإدارة بعد الحذف. إن أردت إيقافه مؤقتاً فقط، عدّل الحساب وألغِ «الحساب فعّال».`,
                      confirmLabel: "نعم، احذف الحساب",
                      onConfirm: () => del.mutation.mutate({ id: member.id }),
                    })
                  }
                  className={btnDanger}
                >
                  <Trash2 size={16} /> حذف
                </button>
              </div>
              {editingId === member.id ? (
                <StaffForm token={token} member={member} onDone={() => setEditingId(null)} />
              ) : null}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

function StaffForm({
  token, member, onDone,
}: {
  token?: string;
  member: Dashboard["staff"][number] | null;
  onDone: () => void;
}) {
  const [name, setName] = useState(member?.name ?? "");
  const [username, setUsername] = useState(member?.username ?? "");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>(member?.role ?? "employee");
  const [active, setActive] = useState(member?.active ?? true);
  const [errors, setErrors] = useState<{ name?: string; username?: string; password?: string }>({});
  const { ask, dialog } = useConfirm();
  const { mutation, error } = useAdminMutation(() =>
    api.adminSaveStaff({
      id: member?.id ?? null,
      name: name.trim(),
      username: username.trim().toLowerCase(),
      password: password === "" ? undefined : password,
      role,
      active,
    }),
  );
  return (
    <form
      className="mt-4 grid gap-3 rounded-3xl border border-[var(--accent)]/50 bg-[var(--surface)] p-4 sm:grid-cols-2"
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        const errs: typeof errors = {};
        if (!name.trim()) errs.name = "اكتب اسم الموظف";
        if (username.trim().length < 3) errs.username = "اسم المستخدم ٣ أحرف على الأقل، بدون مسافات";
        if (!member && password.length < 8) errs.password = "كلمة المرور ٨ أحرف على الأقل";
        setErrors(errs);
        if (Object.keys(errs).length > 0) return;
        if (member?.active && !active) {
          ask({
            title: `إيقاف حساب ${member.name}؟`,
            body: "لن يقدر على الدخول للإدارة حتى تعيد تفعيل حسابه من هنا.",
            confirmLabel: "نعم، أوقف الحساب",
            onConfirm: () => mutation.mutate(undefined, { onSuccess: onDone }),
          });
          return;
        }
        mutation.mutate(undefined, { onSuccess: onDone });
      }}
    >
      <label className="min-w-0 text-sm font-bold">
        الاسم
        <input maxLength={60} aria-label="اسم الموظف" aria-invalid={Boolean(errors.name)} className={inputCls} value={name} onChange={(e) => { setName(e.target.value); setErrors((f) => ({ ...f, name: undefined })); }} />
        <FieldError>{errors.name}</FieldError>
      </label>
      <label className="min-w-0 text-sm font-bold">
        اسم المستخدم
        <input
          aria-label="اسم المستخدم"
          className={`${inputCls} text-left`}
          value={username}
          onChange={(e) => setUsername(e.target.value.replace(/\s/g, "").slice(0, 32))}
          autoComplete="off"
          placeholder="username"
          dir="ltr"
          aria-invalid={Boolean(errors.username)}
          disabled={Boolean(member)}
        />
        <FieldError>{errors.username}</FieldError>
        {member ? <span className="mt-1 block text-xs text-[var(--dim)]">اسم المستخدم ثابت بعد إنشاء الحساب.</span> : null}
      </label>
      {!member ? (
        <label className="min-w-0 text-sm font-bold">
          كلمة المرور
          <input
            maxLength={72} minLength={8}
            aria-label="كلمة المرور"
            type="password"
            className={`${inputCls} text-left`}
            value={password}
            onChange={(e) => setPassword(e.target.value.slice(0, 72))}
            autoComplete="new-password"
            placeholder="٨ أحرف على الأقل"
            dir="ltr"
            aria-invalid={Boolean(errors.password)}
          />
          <FieldError>{errors.password}</FieldError>
        </label>
      ) : (
        <p className="rounded-2xl bg-[var(--surface-2)]/70 p-3.5 text-sm leading-6 text-[var(--dim)]">
          نسي الموظف كلمة مروره؟ أوقف هذا الحساب وأنشئ له حساباً جديداً باسم مستخدم مختلف وكلمة مرور جديدة.
        </p>
      )}
      <label className="min-w-0 text-sm font-bold">
        الصلاحية
        <select aria-label="صلاحية الحساب" className={inputCls} value={role} onChange={(e) => setRole(e.target.value as Role)}>
          <option value="employee">موظف — طلبات وحجوزات وإيقاف أصناف</option>
          <option value="supervisor">مشرف — + أسعار وتقارير وسجل</option>
          <option value="manager">مدير — + إدارة الحسابات</option>
        </select>
      </label>
      <label className="flex min-h-11 cursor-pointer items-center gap-2 text-base font-bold">
        <input type="checkbox" aria-label="الحساب فعّال" checked={active} onChange={(e) => setActive(e.target.checked)} className="h-5 w-5 accent-[#b45309]" />
        الحساب فعّال
      </label>
      <div className="flex gap-2 sm:col-span-2">
        <button type="submit" disabled={mutation.isPending} className={btnPrimary}>
          {member ? "حفظ الحساب" : "إنشاء الحساب"}
        </button>
        <button type="button" onClick={onDone} className={btnGhost}>إلغاء</button>
      </div>
      {error ? <p role="alert" className="text-sm font-semibold text-red-300 sm:col-span-2">{error}</p> : null}
      {dialog}
    </form>
  );
}

/**
 * موقع الكافيه لتحرير المكان تلقائياً: المدير يضبطه وهو داخل الكافيه
 * بزر «استخدم موقعي الحالي»، مع نطاق بالمتر. بدونه لا يعمل التحرير
 * التلقائي بموقع الزبون ويبقى زر الموظف «حرّر المكان».
 */
function CafeLocationCard({ data, role }: { data: Dashboard; role: Role }) {
  const loc = data.cafeLocation;
  const [radius, setRadius] = useState(loc?.radiusMeters ?? 120);
  const [geoError, setGeoError] = useState("");
  const [locating, setLocating] = useState(false);
  const { ask, dialog } = useConfirm();
  const save = useAdminMutation(
    (args: { lat: number; lng: number; radiusMeters: number } | { clear: true }) =>
      api.adminSaveCafeLocation(args),
  );
  useEffect(() => {
    if (loc) setRadius(loc.radiusMeters);
  }, [loc?.radiusMeters]); // eslint-disable-line react-hooks/exhaustive-deps

  const useMyLocation = () => {
    setGeoError("");
    if (!("geolocation" in navigator)) {
      setGeoError("هذا المتصفح لا يدعم تحديد الموقع — جرّب من جوالك وأنت داخل الكافيه.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        save.mutation.mutate({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          radiusMeters: radius,
        });
      },
      () => {
        setLocating(false);
        setGeoError("تعذّر تحديد موقعك — اسمح بالموقع من المتصفح وأنت داخل الكافيه ثم حاول مجدداً.");
      },
      { enableHighAccuracy: true, timeout: 20_000 },
    );
  };

  return (
    <div className="mt-5 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm">
      <p className="flex flex-wrap items-center gap-2 text-lg font-bold">
        <MapPin size={20} aria-hidden className="text-[var(--accent)]" />
        موقع الكافيه — تحرير المكان تلقائياً عند خروج العميل
        <span className={`rounded-full px-3 py-1 text-sm font-bold ${loc ? BADGE_GOOD : BADGE_WARN}`}>
          {loc ? "مضبوط ومفعّل" : "غير مضبوط بعد"}
        </span>
      </p>
      <p className="mt-1.5 max-w-2xl leading-7 text-[var(--dim)]">
        {loc
          ? `إذا فعّل العميل التحرير التلقائي من صفحة تتبع طلبه وابتعد عن الكافيه أكثر من ١٠ دقائق، يتحرر مكانه تلقائياً. النطاق الحالي ${loc.radiusMeters} متر حول الكافيه.`
          : "اضبطه مرة واحدة وأنت داخل الكافيه: بعدها يقدر العميل يفعّل من صفحة تتبع طلبه تحرير مكانه تلقائياً إذا ابتعد أكثر من ١٠ دقائق. بدون ضبطه يبقى التحرير بزر الموظف «حرّر المكان»."}
      </p>
      {role === "manager" ? (
        <div className="mt-4 flex flex-wrap items-end gap-2">
          <label className="text-sm font-bold">
            النطاق بالمتر
            <input
              aria-label="نطاق الكافيه بالمتر"
              type="number"
              min={30}
              max={1000}
              step={10}
              className={`${inputCls} mt-1 w-32 text-center`}
              value={radius}
              onChange={(e) => setRadius(Math.max(30, Math.min(1000, Number(e.target.value) || 120)))}
            />
          </label>
          <button
            type="button"
            disabled={locating || save.mutation.isPending}
            onClick={useMyLocation}
            className={`${btnPrimary} min-h-[52px] flex-1 basis-56 text-lg`}
          >
            <MapPin size={18} />
            {locating ? "نحدد موقعك…" : "استخدم موقعي الحالي كموقع الكافيه"}
          </button>
          {loc && radius !== loc.radiusMeters ? (
            <button
              type="button"
              disabled={save.mutation.isPending}
              onClick={() => save.mutation.mutate({ lat: loc.lat, lng: loc.lng, radiusMeters: radius })}
              className={btnGhost}
            >
              حفظ النطاق
            </button>
          ) : null}
          {loc ? (
            <button
              type="button"
              disabled={save.mutation.isPending}
              onClick={() =>
                ask({
                  title: "إزالة موقع الكافيه؟",
                  body: "سيتوقف التحرير التلقائي بموقع العميل، ويبقى زر الموظف «حرّر المكان» شغالاً.",
                  confirmLabel: "نعم، أزل الموقع",
                  onConfirm: () => save.mutation.mutate({ clear: true }),
                })
              }
              className={btnDanger}
            >
              إزالة الموقع
            </button>
          ) : null}
        </div>
      ) : (
        <p className="mt-2 text-sm font-semibold text-[var(--dim)]">ضبط موقع الكافيه بيد المدير.</p>
      )}
      {geoError ? <p role="alert" className="mt-2 text-sm font-semibold text-red-300">{geoError}</p> : null}
      {save.error ? <p role="alert" className="mt-2 text-sm font-semibold text-red-300">{save.error}</p> : null}
      {dialog}
    </div>
  );
}

function SpotsSection({ data, token, role, now }: { data: Dashboard; token?: string; role: Role; now: number }) {
  const [open, setOpen] = useState(false);
  const sync = useAdminMutation(() => api.seedInitialData());
  const { ask, dialog } = useConfirm();
  const syncResult = sync.mutation.data as
    | { menuAdded: number; spotsAdded: number; spotsUpdated: number; spotsDeactivated: number }
    | undefined;
  const active = data.spots.filter((spot) => spot.active);
  const totalSeats = active.reduce((sum, spot) => sum + spot.capacity, 0);
  const todayStr = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Riyadh" }).format(new Date(now));
  const todayBookings = data.reservations.filter(
    (r) => r.date === todayStr && ["pending", "confirmed", "seated"].includes(r.status),
  );
  const bookedSpotIds = new Set(todayBookings.map((r) => r.spotId).filter(Boolean));
  return (
    <section aria-label="الأماكن والطاولات" className="mt-12">
      <div className="flex flex-wrap items-center gap-3">
        <h3 className="text-2xl font-bold">الأماكن والطاولات</h3>
        <span className="rounded-full bg-[var(--surface-2)] px-3 py-1 text-sm font-bold text-[var(--dim)]">
          {active.length} مكان مفعّل · {totalSeats} مقعد · {bookedSpotIds.size} محجوز اليوم
        </span>
        {role === "manager" ? (
          <button
            type="button"
            disabled={sync.mutation.isPending}
            onClick={() =>
              ask({
                title: "مزامنة أماكن الحجز مع النموذج؟",
                body: "ستُحدَّث أسماء الأماكن W1–W17 وسعاتها، وأي مكان خارج النموذج سيُوقَف عن الحجز. الحجوزات الحالية لا تُحذف.",
                confirmLabel: "نعم، زامِن الأماكن",
                onConfirm: () => sync.mutation.mutate(undefined),
              })
            }
            className={`${btnGhost} ms-auto`}
          >
            {sync.mutation.isPending ? "نزامن الأماكن…" : "مزامنة أماكن الحجز مع النموذج"}
          </button>
        ) : null}
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className={`${btnGhost} ${role === "manager" ? "" : "ms-auto"}`}
        >
          {open ? "إخفاء الأماكن" : "عرض الأماكن وحالتها اليوم"}
        </button>
      </div>
      {syncResult ? (
        <p role="status" className="mt-2 text-sm font-semibold text-emerald-300">
          تمت المزامنة: أماكن جديدة +{syncResult.spotsAdded} · تسمية W وسعة محدثة {syncResult.spotsUpdated} ·
          أماكن موقوفة {syncResult.spotsDeactivated}
          {syncResult.spotsAdded + syncResult.spotsUpdated + syncResult.spotsDeactivated === 0
            ? " — كل شيء مطابق للنموذج أصلاً"
            : ""}
        </p>
      ) : null}
      {sync.error ? (
        <p role="alert" className="mt-2 text-sm font-semibold text-red-300">{sync.error}</p>
      ) : null}
      <CafeLocationCard data={data} role={role} />
      {dialog}
      {open ? (
        <>
          <p className="mt-2 max-w-2xl leading-7 text-[var(--dim)]">
            الأماكن التي يختار منها زبون المحلي مع طلبه.
            {role === "manager"
              ? " أوقف أي مكان مؤقتاً فيختفي من النموذج، أو عدّل اسمه وسعته."
              : " التفعيل والإيقاف وتعديل السعة بيد المدير."}
            {" "}الجلسات الخارجية مفتوحة للجميع دون حجز ولا تظهر هنا.
          </p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data.spots.map((spot) => (
              <SpotCard
                key={spot.id}
                spot={spot}
                token={token}
                readOnly={role !== "manager"}
                bookings={todayBookings
                  .filter((r) => r.spotId === spot.id)
                  .sort((a, b) => a.time.localeCompare(b.time))}
              />
            ))}
          </div>
        </>
      ) : null}
    </section>
  );
}

function SpotCard({ spot, token, readOnly, bookings }: { spot: Dashboard["spots"][number]; token?: string; readOnly?: boolean; bookings: Reservation[] }) {
  const [label, setLabel] = useState(spot.label);
  const [capacity, setCapacity] = useState(spot.capacity);
  const [active, setActive] = useState(spot.active);
  const { mutation, error } = useAdminMutation(
    (args?: { active: boolean }) =>
      api.adminSaveSpot(
        args
          ? { id: spot.id, label: spot.label, capacity: spot.capacity, active: args.active }
          : { id: spot.id, label: label.trim(), capacity, active },
      ),
  );
  const dirty = label !== spot.label || capacity !== spot.capacity || active !== spot.active;
  const [labelError, setLabelError] = useState("");
  const { ask, dialog } = useConfirm();
  const confirmDisable = (onConfirm: () => void) =>
    ask({
      title: `إيقاف المكان ${spotCode(spot.label)}؟`,
      body: "سيظهر للزبائن بعلامة «موقوف» ولن يقدروا يحجزونه حتى تعيد تفعيله. الحجوزات الحالية عليه تبقى كما هي.",
      confirmLabel: "نعم، أوقف المكان",
      onConfirm,
    });
  return (
    <article className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <p className="font-bold">
          <span dir="ltr" className="text-2xl font-black tracking-wide">{spotCode(spot.label)}</span>
          <span className="block text-sm font-semibold text-[var(--dim)]">
            {seatsText(spot.capacity, "ar")}
          </span>
        </p>
        <span className={`rounded-full px-3 py-1.5 text-sm font-bold ${spot.active ? BADGE_GOOD : BADGE_BAD}`}>
          {spot.active ? "قابل للحجز" : "موقوف"}
        </span>
      </div>
      {!spot.active ? (
        <p className="mt-2 text-sm font-semibold text-red-300">موقوف — يظهر للزبائن بعلامة «موقوف» ولا يمكن حجزه</p>
      ) : bookings.length === 0 ? (
        <p className="mt-2 text-sm font-semibold text-emerald-300">متاح اليوم — لا حجوزات</p>
      ) : (
        <ul className="mt-2 space-y-1.5 text-sm font-semibold">
          {bookings.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center gap-2 rounded-xl bg-[var(--surface-2)] px-2.5 py-2">
              <span className={`rounded-full px-2.5 py-1 text-[13px] font-bold ${BADGE_WARN}`}>محجوز</span>
              <span>{timeLabel(r.time)} · {r.customerName}</span>
              <span className={`rounded-full px-2.5 py-1 text-[13px] font-bold ${RES_STATUS_STYLE[r.status]}`}>
                {RES_STATUS_AR[r.status]}
              </span>
            </li>
          ))}
        </ul>
      )}
      {!readOnly ? (
        <button
          type="button"
          disabled={mutation.isPending}
          onClick={() => {
            if (spot.active) {
              confirmDisable(() => {
                setActive(false);
                mutation.mutate({ active: false });
              });
              return;
            }
            setActive(true);
            mutation.mutate({ active: true });
          }}
          className={`${spot.active ? btnDanger : btnPrimary} mt-3 w-full justify-center`}
        >
          {spot.active ? "إيقاف المكان مؤقتاً" : "تفعيل المكان"}
        </button>
      ) : null}
      <label className="mt-3 block text-sm font-bold">
        الاسم
        <input maxLength={60} disabled={readOnly} aria-label={`اسم ${spot.label}`} aria-invalid={Boolean(labelError)} className={inputCls} value={label} onChange={(e) => { setLabel(e.target.value); setLabelError(""); }} />
        <FieldError>{labelError}</FieldError>
      </label>
      <div className="mt-2 flex items-center gap-3">
        <label className="min-w-0 text-sm font-bold">
          السعة
          <input
            min={1} max={30}
            aria-label={`سعة ${spot.label}`}
            type="number"
            disabled={readOnly}
            className={`${inputCls} w-20 text-center`}
            value={capacity}
            onChange={(e) => setCapacity(Math.max(1, Math.min(30, Number(e.target.value) || 1)))}
          />
        </label>
        <label className="mt-5 flex min-h-11 cursor-pointer items-center gap-2 text-base font-bold">
          <input type="checkbox" disabled={readOnly} aria-label={`تفعيل ${spot.label}`} checked={active} onChange={(e) => setActive(e.target.checked)} className="h-5 w-5 accent-[#b45309]" />
          مفعّل
        </label>
      </div>
      {dirty && !readOnly ? (
        <button
          type="button"
          disabled={mutation.isPending}
          onClick={() => {
            if (!label.trim()) {
              setLabelError("اكتب اسم المكان");
              return;
            }
            if (spot.active && !active) {
              confirmDisable(() => mutation.mutate(undefined));
              return;
            }
            mutation.mutate(undefined);
          }}
          className={`${btnPrimary} mt-3 w-full`}
        >
          حفظ المكان
        </button>
      ) : null}
      {dialog}
      {error ? <p role="alert" className="mt-2 text-sm font-semibold text-red-300">{error}</p> : null}
    </article>
  );
}

function AuditTab({ data }: { data: Dashboard }) {
  const [search, setSearch] = useState("");
  const rows = data.audit.filter((row) => {
    const q = search.trim();
    return !q || `${row.actorName} ${row.entityCode} ${row.action} ${row.detail}`.includes(q);
  });
  return (
    <div className="mt-6">
      <p className="leading-7 text-[var(--dim)]">
        سجل كامل: من قبل أو رفض أو عدّل كل طلب وحجز وصنف وحساب، ومتى.
      </p>
      <span className="relative mt-4 block max-w-md">
        <Search size={17} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-[var(--dim)]" />
        <input
          aria-label="بحث في السجل"
          className={`${inputCls} ps-10`}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="ابحث باسم الموظف أو رقم الطلب"
        />
      </span>
      {rows.length === 0 ? (
        <EmptyState title="لا إجراءات مسجلة بعد" hint="كل قبول أو رفض أو تعديل من الفريق يُسجَّل هنا باسم من نفّذه." />
      ) : (
        <ol className="mt-5 space-y-2.5">
          {rows.map((row) => (
            <li key={row.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 shadow-sm">
              <span className="font-bold text-[var(--accent)]">{row.actorName}</span>
              <span className="rounded-full bg-[var(--surface-2)] px-2.5 py-1 text-[13px] font-bold">
                {ROLE_AR[row.actorRole as Role] ?? row.actorRole}
              </span>
              <span className="font-semibold">{row.action}</span>
              {row.entityCode ? <span dir="auto" className="font-semibold">{row.entityCode}</span> : null}
              {row.detail ? <span className="text-[var(--dim)]">— {row.detail}</span> : null}
              <span className="ms-auto text-sm text-[var(--dim)]">
                {new Date(row.createdAt).toLocaleDateString("ar-SA", { day: "numeric", month: "short" })}
                {" · "}{clockTime(row.createdAt)}
              </span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
