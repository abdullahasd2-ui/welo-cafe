export type Role = "manager" | "supervisor" | "employee";
export type OrderStatus =
  | "new" | "accepted" | "preparing" | "ready" | "completed" | "rejected" | "cancelled";
export type ReservationStatus =
  | "pending" | "confirmed" | "seated" | "completed" | "rejected" | "cancelled";
export type SpotKind = "sofa" | "table" | "chair" | "counter";

/** رمز المكان فقط: W + رقم (W1…W17)، دون أي وصف. */
export function spotCode(label: string): string {
  const m = label.match(/^W\d+/);
  return m ? m[0] : label;
}
export function spotDesc(label: string): string {
  const m = label.match(/^W\d+\s*·\s*(.+)$/);
  return m ? m[1]!.trim() : "";
}
/** تطبيع جوال سعودي للصيغة المحلية 05xxxxxxxx أو null. */
export function normalizeSaudiPhone(raw: string): string | null {
  const western = raw.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
  let digits = western.replace(/[^0-9]/g, "");
  if (digits.startsWith("00966")) digits = digits.slice(5);
  else if (digits.startsWith("966")) digits = digits.slice(3);
  if (/^5\d{8}$/.test(digits)) digits = `0${digits}`;
  return /^05\d{8}$/.test(digits) ? digits : null;
}

/**
 * بصمة تحقق لاستعادة الطلب من جهاز آخر: PBKDF2-HMAC-SHA256
 * (١٢٠ ألف تكرار) للجوال المطبّع بملح رقم الطلب. تُخزَّن في وثيقة
 * حالة الطلب العامة بدل رقم الجوال نفسه، فلا يظهر الجوال علناً،
 * والتحقق يكون بإدخال الجوال + رقم الطلب معاً.
 */
export async function phoneVerifier(orderCode: string, phone: string): Promise<string> {
  const normalized = normalizeSaudiPhone(phone) ?? phone.replace(/\D/g, "");
  const material = `welo:${orderCode.trim().toUpperCase()}:${normalized}`;
  try {
    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(material),
      "PBKDF2",
      false,
      ["deriveBits"],
    );
    const bits = await crypto.subtle.deriveBits(
      {
        name: "PBKDF2",
        salt: new TextEncoder().encode(`welo-salt:${orderCode.trim().toUpperCase()}`),
        iterations: 120_000,
        hash: "SHA-256",
      },
      key,
      256,
    );
    return [...new Uint8Array(bits)]
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  } catch {
    // بيئة بلا WebCrypto (نادر): بصمة احتياطية ثابتة بنفس الشكل
    let out = "";
    let h1 = 0x811c9dc5;
    let h2 = 0x01000193;
    for (let round = 0; round < 8; round++) {
      for (const ch of material + round) {
        h1 = Math.imul(h1 ^ ch.charCodeAt(0), 0x01000193) >>> 0;
        h2 = Math.imul(h2 + ch.charCodeAt(0), 0x85ebca6b) >>> 0;
      }
      out += h1.toString(16).padStart(8, "0");
    }
    return out.slice(0, 64);
  }
}

export function seatsText(capacity: number, lang: "ar" | "en"): string {
  if (lang === "en") return capacity === 1 ? "seats 1 person" : `seats ${capacity} people`;
  return capacity === 1 ? "يسع شخصاً واحداً" : capacity === 2 ? "يسع شخصين" : `يسع ${capacity} أشخاص`;
}

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  category: string;
  priceHalalas: number | null;
  available: boolean;
  sortOrder: number;
}

export interface Spot {
  id: string;
  key: string;
  label: string;
  kind: SpotKind;
  capacity: number;
  x: number;
  y: number;
  w: number;
  h: number;
  rotation: number;
  active: boolean;
  booked: boolean;
  sortOrder: number;
}

export interface OrderItemLine {
  menuItemId?: string;
  itemName: string;
  unitPriceHalalas: number;
  quantity: number;
}

export interface Order {
  id: string;
  code: string;
  customerName: string;
  phone: string;
  fulfillment: "pickup" | "dine_in";
  /** محلي فقط: المكان المحجوز مع الطلب نفسه */
  spotId?: string | null;
  spotLabel?: string;
  dineInDate?: string;
  dineInTime?: string;
  guests?: number | null;
  reservationCode?: string;
  /** حُرّر المكان (خروج العميل أو زر الموظف) */
  spotReleased?: boolean;
  /** حساب الزبون المرتبط بالطلب، أو فارغ للضيف */
  customerUid?: string;
  notes: string;
  totalHalalas: number;
  status: OrderStatus;
  prepMinutes: number | null;
  rejectReason: string;
  handledBy: string;
  createdAt: string;
  updatedAt: string;
  items: OrderItemLine[];
}

export interface Reservation {
  id: string;
  code: string;
  customerName: string;
  phone: string;
  date: string;
  time: string;
  guests: number;
  tableNo: number | null;
  spotId: string | null;
  spotLabel: string;
  spotReleased?: boolean;
  section: "families" | "youth" | "any";
  notes: string;
  status: ReservationStatus;
  rejectReason: string;
  handledBy: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * موقع الكافيه كما يضبطه المدير من داخل الكافيه (زر «استخدم موقعي
 * الحالي») — يُستخدم فقط لحساب داخل/خارج نطاق الكافيه على جهاز
 * الزبون نفسه لتحرير مكانه تلقائياً بعد خروجه ١٠ دقائق.
 * لا يُخزَّن موقع الزبون أبداً.
 */
export interface CafeLocation {
  lat: number;
  lng: number;
  /** نطاق اعتبار الزبون داخل الكافيه بالمتر */
  radiusMeters: number;
  updatedAt: string;
}

/** ملف حساب الزبون (جوجل) وتفضيلاته القابلة للتعديل في «حسابي». */
export interface CustomerProfile {
  uid: string;
  /** الاسم المعروض القابل للتعديل */
  name: string;
  /** اسم جوجل الأصلي — للعرض فقط */
  googleName: string;
  /** بريد جوجل — للعرض فقط */
  email: string;
  photoURL: string;
  /** جوال الطلبات القابل للتعديل، أو فارغ */
  phone: string;
  preferredFulfillment: "pickup" | "dine_in";
  theme: "dark" | "light";
  lang: "ar" | "en";
}

export interface EntityNote {
  id: string;
  entity: "order" | "reservation";
  entityId: string;
  actorName: string;
  text: string;
  createdAt: string;
}

export interface StaffMember {
  id: string;
  name: string;
  username: string | null;
  role: Role;
  active: boolean;
  createdAt: string;
}

export interface AuditEntry {
  id: string;
  actorName: string;
  actorRole: string;
  entity: string;
  entityCode: string;
  action: string;
  detail: string;
  createdAt: string;
}

export interface Dashboard {
  actor: { id: string; name: string; username: string | null; role: Role };
  /** موقع الكافيه المضبوط من المدير، أو null إن لم يُضبط بعد */
  cafeLocation: CafeLocation | null;
  orders: Order[];
  reservations: Reservation[];
  menu: MenuItem[];
  spots: Spot[];
  notes: EntityNote[];
  staff: StaffMember[];
  audit: AuditEntry[];
  stats: {
    todayOrders: number;
    todaySalesHalalas: number;
    todayAvgHalalas: number;
    newOrders: number;
    pendingReservations: number;
    topItems: { name: string; quantity: number }[];
    last7Days: { date: string; orders: number; salesHalalas: number }[];
  };
}
