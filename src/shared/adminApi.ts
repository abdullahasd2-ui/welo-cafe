import { deleteApp, initializeApp } from "firebase/app";
import {
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  where,
  writeBatch,
  type DocumentData,
  type Query,
  type QuerySnapshot,
  type WriteBatch,
} from "firebase/firestore";
import seedData from "../../scripts/seed-data.json";
import { friendlyError, holdId, riyadhDate, timeSlots, tsToIso } from "./core";
import { firebaseConfig, getDb, getFirebaseApp } from "./firebase";
import type {
  AuditEntry,
  CafeLocation,
  Dashboard,
  EntityNote,
  MenuItem,
  Order,
  OrderStatus,
  Reservation,
  ReservationStatus,
  Role,
  Spot,
  StaffMember,
} from "./types";

/**
 * واجهة موقع الإدارة المنفصل فقط. الدخول بـ Firebase Auth (اسم مستخدم
 * يتحول داخلياً لبريد على نطاق خاص)، والصلاحيات من وثيقة staff/{uid}
 * في Firestore، وقواعد firestore.rules تفرضها على الخادم — إخفاء
 * الأزرار في الواجهة ليس هو الحماية.
 */

const ROLE_RANK: Record<Role, number> = { employee: 1, supervisor: 2, manager: 3 };
const ORDER_TRANSITIONS: Record<string, string[]> = {
  new: ["accepted", "rejected", "cancelled"],
  accepted: ["preparing", "ready", "rejected", "cancelled"],
  preparing: ["ready", "cancelled"],
  ready: ["completed", "cancelled"],
  completed: [],
  rejected: [],
  cancelled: [],
};
const RESERVATION_TRANSITIONS: Record<string, string[]> = {
  pending: ["confirmed", "rejected", "cancelled"],
  confirmed: ["seated", "cancelled", "rejected"],
  seated: ["completed", "cancelled"],
  completed: [],
  rejected: [],
  cancelled: [],
};
const ORDER_STATUS_AR: Record<string, string> = {
  new: "جديد", accepted: "مقبول", preparing: "قيد التحضير", ready: "جاهز للاستلام",
  completed: "مكتمل", rejected: "مرفوض", cancelled: "ملغي",
};
const RESERVATION_STATUS_AR: Record<string, string> = {
  pending: "بانتظار التأكيد", confirmed: "مؤكد", seated: "حضر", completed: "انتهى",
  rejected: "مرفوض", cancelled: "ملغي",
};

type Actor = Dashboard["actor"];

async function currentActor(minRole: Role = "employee"): Promise<Actor> {
  const user = getFirebaseAuth().currentUser;
  if (!user) throw new Error("سجّل دخولك للإدارة أولاً");
  const snap = await getDoc(doc(getDb(), "staff", user.uid));
  if (!snap.exists() || snap.data().active !== true) {
    throw new Error("هذا الحساب غير مفعّل في فريق الإدارة، راجع المدير");
  }
  const data = snap.data();
  const actor: Actor = {
    id: user.uid,
    name: String(data.name ?? ""),
    username: typeof data.username === "string" ? data.username : null,
    role: (data.role as Role) ?? "employee",
  };
  if (ROLE_RANK[actor.role] < ROLE_RANK[minRole]) {
    throw new Error("صلاحيتك لا تسمح بهذا الإجراء");
  }
  return actor;
}

function auditInBatch(
  batch: WriteBatch,
  actor: Actor,
  entity: string,
  entityCode: string,
  action: string,
  detail = "",
) {
  batch.set(doc(collection(getDb(), "auditLog")), {
    actorUid: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    entity,
    entityCode,
    action,
    detail,
    createdAt: serverTimestamp(),
  });
}

/**
 * طلب المحلي وحجزه المرتبط كيان واحد عند الزبون: رفض/إلغاء أحدهما
 * يلغي الآخر ويحرر المكان، في نفس الدفعة حتى لا يبقى مكان محجوز
 * لطلب ملغي ولا طلب حي بلا مكان.
 */
async function findReservationByCode(code: string): Promise<Reservation | null> {
  if (!code) return null;
  const snap = await getDocs(
    query(collection(getDb(), "reservations"), where("code", "==", code), limit(1)),
  );
  const found = snap.docs[0];
  return found ? toReservation(found.id, found.data()) : null;
}

async function findOrderByReservationCode(code: string): Promise<Order | null> {
  if (!code) return null;
  const snap = await getDocs(
    query(collection(getDb(), "orders"), where("reservationCode", "==", code), limit(1)),
  );
  const found = snap.docs[0];
  return found ? toOrder(found.id, found.data()) : null;
}

/** يلغي الحجز المرتبط داخل نفس الدفعة ويحرر مكانه. يعيد true إن أُلغي فعلاً. */
async function cancelLinkedReservationInBatch(
  batch: WriteBatch,
  actor: Actor,
  order: Order,
  reason: string,
): Promise<boolean> {
  const reservation = await findReservationByCode(order.reservationCode ?? "");
  if (!reservation) return false;
  if (!["pending", "confirmed", "seated"].includes(reservation.status)) return false;
  const db = getDb();
  const rejectReason = reason || `أُلغي مع الطلب ${order.code}`;
  batch.update(doc(db, "reservations", reservation.id), {
    status: "cancelled",
    rejectReason,
    handledBy: actor.name,
    updatedAt: serverTimestamp(),
  });
  batch.set(
    doc(db, "reservationStatus", reservation.code),
    {
      code: reservation.code,
      reservationId: reservation.id,
      status: "cancelled",
      rejectReason,
      tableNo: reservation.tableNo,
      spotLabel: reservation.spotLabel,
      date: reservation.date,
      time: reservation.time,
      spotReleased: true,
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );
  // تحرير المكان فقط إن كان الحجز الحالي ما زال مالكه (نفس معرف
  // المكان/الوقت قد يعود لحجز جديد بعد تحريره سابقاً)
  const holdRef = doc(
    db,
    "spotHolds",
    holdId(reservation.date, reservation.time, reservation.spotId, reservation.tableNo),
  );
  const holdSnap = await getDoc(holdRef);
  if (holdSnap.exists() && holdSnap.data().reservationId === reservation.id) {
    batch.delete(holdRef);
  }
  auditInBatch(
    batch,
    actor,
    "reservation",
    reservation.code,
    "حجز ملغي",
    `أُلغي تلقائياً مع الطلب ${order.code}${reason ? ` · ${reason}` : ""}`,
  );
  return true;
}

/** يلغي طلب المحلي المرتبط داخل نفس الدفعة إن كان ما زال قابلاً للإلغاء. */
async function cancelLinkedOrderInBatch(
  batch: WriteBatch,
  actor: Actor,
  reservation: Reservation,
  reason: string,
): Promise<boolean> {
  const order = await findOrderByReservationCode(reservation.code);
  if (!order) return false;
  if (!["new", "accepted", "preparing"].includes(order.status)) return false;
  const db = getDb();
  const rejectReason = reason || `أُلغي مع الحجز ${reservation.code}`;
  batch.update(doc(db, "orders", order.id), {
    status: "cancelled",
    rejectReason,
    handledBy: actor.name,
    updatedAt: serverTimestamp(),
  });
  batch.set(
    doc(db, "orderStatus", order.code),
    {
      code: order.code,
      orderId: order.id,
      status: "cancelled",
      prepMinutes: order.prepMinutes,
      rejectReason,
      totalHalalas: order.totalHalalas,
      spotReleased: true,
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );
  auditInBatch(
    batch,
    actor,
    "order",
    order.code,
    "طلب ملغي",
    `أُلغي تلقائياً مع الحجز ${reservation.code}${reason ? ` · ${reason}` : ""}`,
  );
  return true;
}


/** إكمال طلب محلي ينهي حجزه المرتبط ويحرر مكانه بنفس الدفعة. */
async function completeLinkedReservationInBatch(
  batch: WriteBatch,
  actor: Actor,
  order: Order,
): Promise<boolean> {
  const reservation = await findReservationByCode(order.reservationCode ?? "");
  if (!reservation) return false;
  if (!["pending", "confirmed", "seated"].includes(reservation.status)) return false;
  const db = getDb();
  batch.update(doc(db, "reservations", reservation.id), {
    status: "completed",
    handledBy: actor.name,
    updatedAt: serverTimestamp(),
  });
  batch.set(
    doc(db, "reservationStatus", reservation.code),
    {
      code: reservation.code,
      reservationId: reservation.id,
      status: "completed",
      rejectReason: reservation.rejectReason,
      tableNo: reservation.tableNo,
      spotLabel: reservation.spotLabel,
      date: reservation.date,
      time: reservation.time,
      spotReleased: true,
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );
  const holdRef = doc(
    db,
    "spotHolds",
    holdId(reservation.date, reservation.time, reservation.spotId, reservation.tableNo),
  );
  const holdSnap = await getDoc(holdRef);
  if (holdSnap.exists() && holdSnap.data().reservationId === reservation.id) {
    batch.delete(holdRef);
  }
  auditInBatch(
    batch, actor, "reservation", reservation.code, "حجز منتهٍ",
    `انتهى مع إكمال الطلب ${order.code} وحُرّر المكان`,
  );
  return true;
}

/**
 * تحرير المكان: الحجز ينتهي (مكتمل إن كان مؤكداً/حاضراً، ملغي إن كان
 * بانتظار التأكيد)، وثيقة حجز المكان تُحذف فيصير متاحاً للحجز فوراً،
 * والطلب المرتبط يُكمل إن كان جاهزاً أو يُلغى إن لم يُستلم بعد.
 * يُستخدم بزر الموظف «حرّر المكان» وبالتحرير التلقائي عند خروج العميل.
 */
function releaseSpotInBatch(
  batch: WriteBatch,
  actor: Actor,
  reservation: Reservation,
  order: Order | null,
  source: "staff" | "auto",
  deleteHold: boolean,
): { released: boolean; detail: string } {
  if (!["pending", "confirmed", "seated"].includes(reservation.status)) {
    return { released: false, detail: "" };
  }
  const db = getDb();
  const reason =
    source === "auto"
      ? "حُرّر المكان تلقائياً — العميل خارج الكافيه أكثر من ١٠ دقائق"
      : "حرّر الموظف المكان — غادر العميل";
  const nextResStatus: ReservationStatus =
    reservation.status === "pending" ? "cancelled" : "completed";
  batch.update(doc(db, "reservations", reservation.id), {
    status: nextResStatus,
    rejectReason: nextResStatus === "cancelled" ? reason : reservation.rejectReason,
    handledBy: actor.name,
    updatedAt: serverTimestamp(),
  });
  batch.set(
    doc(db, "reservationStatus", reservation.code),
    {
      code: reservation.code,
      reservationId: reservation.id,
      status: nextResStatus,
      rejectReason: nextResStatus === "cancelled" ? reason : reservation.rejectReason,
      tableNo: reservation.tableNo,
      spotLabel: reservation.spotLabel,
      date: reservation.date,
      time: reservation.time,
      spotReleased: true,
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );
  // حذف حجز المكان فقط إن كان هذا الحجز ما زال مالكه
  // (التحقق الفعلي يتم قبل بناء الدفعة في releaseSpot)
  if (deleteHold) {
    batch.delete(
      doc(
        db,
        "spotHolds",
        holdId(reservation.date, reservation.time, reservation.spotId, reservation.tableNo),
      ),
    );
  }
  let orderDetail = "";
  if (order && ["new", "accepted", "preparing", "ready"].includes(order.status)) {
    const nextOrderStatus: OrderStatus = order.status === "ready" ? "completed" : "cancelled";
    const orderReason =
      nextOrderStatus === "cancelled"
        ? "غادر العميل الكافيه قبل استلام الطلب — حُرّر مكانه"
        : order.rejectReason;
    batch.update(doc(db, "orders", order.id), {
      status: nextOrderStatus,
      spotReleased: true,
      rejectReason: orderReason,
      handledBy: actor.name,
      updatedAt: serverTimestamp(),
    });
    batch.set(
      doc(db, "orderStatus", order.code),
      {
        code: order.code,
        orderId: order.id,
        status: nextOrderStatus,
        prepMinutes: order.prepMinutes,
        rejectReason: orderReason,
        totalHalalas: order.totalHalalas,
        spotReleased: true,
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
    orderDetail = ` · الطلب ${order.code} ${ORDER_STATUS_AR[nextOrderStatus]}`;
    auditInBatch(batch, actor, "order", order.code, `طلب ${ORDER_STATUS_AR[nextOrderStatus]}`, reason);
  } else if (order) {
    // الطلب منتهٍ أصلاً — نعلّم حالة الزبون أن المكان حُرّر فقط
    batch.set(
      doc(db, "orderStatus", order.code),
      { spotReleased: true, updatedAt: serverTimestamp() },
      { merge: true },
    );
  }
  auditInBatch(
    batch,
    actor,
    "reservation",
    reservation.code,
    source === "auto" ? "تحرير مكان تلقائي" : "تحرير مكان",
    `${reservation.spotLabel || "المكان"} · ${reason}${orderDetail}`,
  );
  return { released: true, detail: reason };
}

/** ينفّذ تحرير المكان بعد التحقق أن وثيقة الحجز ما زالت لهذا الحجز. */
async function releaseSpot(
  actor: Actor,
  reservation: Reservation,
  order: Order | null,
  source: "staff" | "auto",
): Promise<boolean> {
  const db = getDb();
  const holdRef = doc(
    db,
    "spotHolds",
    holdId(reservation.date, reservation.time, reservation.spotId, reservation.tableNo),
  );
  const holdSnap = await getDoc(holdRef);
  const ownHold =
    holdSnap.exists() && holdSnap.data().reservationId === reservation.id;
  const batch = writeBatch(db);
  const { released } = releaseSpotInBatch(batch, actor, reservation, order, source, ownHold);
  if (!released) return false;
  await batch.commit();
  return true;
}

/**
 * طلب تحرير تلقائي من جهاز الزبون (وثيقة presence): أول إدارة مفتوحة
 * تستلمه بمعاملة ذرية حتى لا يتكرر التنفيذ، ثم تحرر المكان بصلاحيات
 * الفريق وتسجّله في السجل. لا إحداثيات للزبون في الوثيقة إطلاقاً.
 */
async function executePresenceRelease(
  actor: Actor,
  orderCode: string,
  reservationCode: string,
): Promise<void> {
  const db = getDb();
  const presenceRef = doc(db, "presence", orderCode);
  const claimed = await runTransaction(db, async (tx) => {
    const snap = await tx.get(presenceRef);
    if (!snap.exists() || snap.data().releaseRequested !== true) return false;
    tx.update(presenceRef, {
      releaseRequested: false,
      processedAt: serverTimestamp(),
      processedBy: actor.name,
    });
    return true;
  }).catch(() => false);
  if (!claimed) return;
  const reservation = reservationCode
    ? await findReservationByCode(reservationCode)
    : null;
  if (!reservation) return;
  const order = await findOrderByReservationCode(reservation.code);
  await releaseSpot(actor, reservation, order, "auto").catch(() => undefined);
}

function toMenuItem(id: string, data: DocumentData): MenuItem {
  return {
    id,
    name: String(data.name ?? ""),
    description: String(data.description ?? ""),
    category: String(data.category ?? ""),
    priceHalalas: typeof data.priceHalalas === "number" ? data.priceHalalas : null,
    available: data.available === true,
    sortOrder: typeof data.sortOrder === "number" ? data.sortOrder : 0,
  };
}

function toSpot(id: string, data: DocumentData): Spot {
  return {
    id,
    key: String(data.key ?? id),
    label: String(data.label ?? ""),
    kind: (data.kind as Spot["kind"]) ?? "table",
    capacity: typeof data.capacity === "number" ? data.capacity : 2,
    x: typeof data.x === "number" ? data.x : 500,
    y: typeof data.y === "number" ? data.y : 500,
    w: typeof data.w === "number" ? data.w : 120,
    h: typeof data.h === "number" ? data.h : 90,
    rotation: typeof data.rotation === "number" ? data.rotation : 0,
    active: data.active === true,
    booked: false,
    sortOrder: typeof data.sortOrder === "number" ? data.sortOrder : 0,
  };
}

function toOrder(id: string, data: DocumentData): Order {
  const items = Array.isArray(data.items)
    ? data.items.map((line: DocumentData) => ({
        menuItemId: typeof line.menuItemId === "string" ? line.menuItemId : undefined,
        itemName: String(line.itemName ?? ""),
        unitPriceHalalas: typeof line.unitPriceHalalas === "number" ? line.unitPriceHalalas : 0,
        quantity: typeof line.quantity === "number" ? line.quantity : 1,
      }))
    : [];
  // الإجمالي المعروض يُحسب من بنود الطلب نفسها حتى لا يُعتمد على رقم
  // أرسله متصفح الزبون
  const computed = items.reduce((sum, line) => sum + line.unitPriceHalalas * line.quantity, 0);
  return {
    id,
    code: String(data.code ?? ""),
    customerName: String(data.customerName ?? ""),
    phone: String(data.phone ?? ""),
    fulfillment: data.fulfillment === "dine_in" ? "dine_in" : "pickup",
    spotId: typeof data.spotId === "string" ? data.spotId : null,
    spotLabel: String(data.spotLabel ?? ""),
    dineInDate: String(data.dineInDate ?? ""),
    dineInTime: String(data.dineInTime ?? ""),
    guests: typeof data.guests === "number" ? data.guests : null,
    reservationCode: String(data.reservationCode ?? ""),
    notes: String(data.notes ?? ""),
    totalHalalas: items.length > 0 ? computed : (typeof data.totalHalalas === "number" ? data.totalHalalas : 0),
    status: (data.status as OrderStatus) ?? "new",
    prepMinutes: typeof data.prepMinutes === "number" ? data.prepMinutes : null,
    rejectReason: String(data.rejectReason ?? ""),
    handledBy: String(data.handledBy ?? ""),
    createdAt: tsToIso(data.createdAt),
    updatedAt: tsToIso(data.updatedAt),
    items,
  };
}

function toReservation(id: string, data: DocumentData): Reservation {
  return {
    id,
    code: String(data.code ?? ""),
    customerName: String(data.customerName ?? ""),
    phone: String(data.phone ?? ""),
    date: String(data.date ?? ""),
    time: String(data.time ?? ""),
    guests: typeof data.guests === "number" ? data.guests : 1,
    tableNo: typeof data.tableNo === "number" ? data.tableNo : null,
    spotId: typeof data.spotId === "string" ? data.spotId : null,
    spotLabel: String(data.spotLabel ?? ""),
    section: (data.section as Reservation["section"]) ?? "any",
    notes: String(data.notes ?? ""),
    status: (data.status as ReservationStatus) ?? "pending",
    rejectReason: String(data.rejectReason ?? ""),
    handledBy: String(data.handledBy ?? ""),
    createdAt: tsToIso(data.createdAt),
    updatedAt: tsToIso(data.updatedAt),
  };
}

function buildDashboard(parts: {
  actor: Actor;
  cafeLocation: CafeLocation | null;
  orders: Order[];
  reservations: Reservation[];
  menu: MenuItem[];
  spots: Spot[];
  notes: EntityNote[];
  staff: StaffMember[];
  audit: AuditEntry[];
}): Dashboard {
  const today = riyadhDate(new Date());
  const todayOrders = parts.orders.filter((o) => riyadhDate(new Date(o.createdAt)) === today);
  const realized = (o: Order) => o.status === "completed" || o.status === "ready";
  const todaySales = todayOrders.filter(realized).reduce((s, o) => s + o.totalHalalas, 0);
  const todayRealized = todayOrders.filter(realized).length;
  const topMap = new Map<string, number>();
  for (const order of todayOrders) {
    for (const line of order.items) {
      topMap.set(line.itemName, (topMap.get(line.itemName) ?? 0) + line.quantity);
    }
  }
  const last7Days = [];
  for (let back = 6; back >= 0; back--) {
    const day = riyadhDate(new Date(Date.now() - back * 24 * 3600 * 1000));
    const dayOrders = parts.orders.filter((o) => riyadhDate(new Date(o.createdAt)) === day);
    last7Days.push({
      date: day,
      orders: dayOrders.length,
      salesHalalas: dayOrders.filter(realized).reduce((s, o) => s + o.totalHalalas, 0),
    });
  }
  return {
    actor: parts.actor,
    cafeLocation: parts.cafeLocation,
    orders: parts.orders.slice(0, 200),
    reservations: parts.reservations.slice(0, 200),
    menu: parts.menu,
    spots: parts.spots,
    notes: parts.notes,
    staff: parts.staff,
    audit: parts.audit,
    stats: {
      todayOrders: todayOrders.length,
      todaySalesHalalas: todaySales,
      todayAvgHalalas: todayRealized > 0 ? Math.round(todaySales / todayRealized) : 0,
      newOrders: parts.orders.filter((o) => o.status === "new").length,
      pendingReservations: parts.reservations.filter((r) => r.status === "pending").length,
      topItems: [...topMap.entries()]
        .map(([name, quantity]) => ({ name, quantity }))
        .sort((a, b) => b.quantity - a.quantity)
        .slice(0, 6),
      last7Days,
    },
  };
}

const USERNAME_RE = /^[a-z0-9._-]{3,32}$/;

/**
 * حسابات الفريق باسم مستخدم: يتحول داخلياً إلى بريد على نطاق خاص
 * (username@النطاق) لأن Firebase Auth يعمل بالبريد. لا تُرسل رسائل
 * لهذا النطاق. غيّره في .env قبل إنشاء الحسابات فقط.
 */
const staffEmailDomain =
  import.meta.env.VITE_STAFF_EMAIL_DOMAIN?.trim() || "staff.welo.internal";
function usernameToEmail(username: string): string {
  return `${username.trim().toLowerCase()}@${staffEmailDomain}`;
}
function getFirebaseAuth() {
  return getAuth(getFirebaseApp());
}

/** رسائل عربية لأخطاء تسجيل الدخول، فوق رسائل core العامة. */
function adminFriendlyError(err: unknown, fallback: string): Error {
  const code =
    err && typeof err === "object" && "code" in err
      ? String((err as { code: unknown }).code)
      : "";
  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return new Error("اسم المستخدم أو كلمة المرور غير صحيحة");
    case "auth/email-already-in-use":
      return new Error("اسم المستخدم مستخدم لحساب آخر، اختر اسماً مختلفاً");
    case "auth/weak-password":
      return new Error("كلمة المرور ٨ أحرف على الأقل");
    case "auth/too-many-requests":
      return new Error("محاولات كثيرة خاطئة، انتظر قليلاً ثم حاول مجدداً");
    case "auth/network-request-failed":
      return new Error("تعذّر الاتصال، تأكد من الإنترنت وحاول مجدداً");
    default:
      return friendlyError(err, fallback);
  }
}

export const api = {
  onAuthChange(callback: (signedIn: boolean) => void): () => void {
    return onAuthStateChanged(getFirebaseAuth(), (user) => callback(Boolean(user)));
  },

  async adminAuthInfo(): Promise<{ initialized: boolean }> {
    const snap = await getDoc(doc(getDb(), "config", "setup"));
    return { initialized: snap.exists() && snap.data().initialized === true };
  },

  /** إنشاء أول حساب مدير — مرة واحدة فقط، ثم يُقفل بقواعد Firestore. */
  async adminBootstrap(args: {
    name: string;
    username: string;
    password: string;
  }): Promise<{ name: string; role: Role }> {
    const username = args.username.trim().toLowerCase();
    if (!USERNAME_RE.test(username)) {
      throw new Error("اسم المستخدم ٣ إلى ٣٢ حرفاً إنجليزياً أو رقماً");
    }
    try {
      const cred = await createUserWithEmailAndPassword(
        getFirebaseAuth(),
        usernameToEmail(username),
        args.password,
      );
      const db = getDb();
      const batch = writeBatch(db);
      batch.set(doc(db, "staff", cred.user.uid), {
        name: args.name,
        username,
        role: "manager",
        active: true,
        createdAt: serverTimestamp(),
      });
      batch.set(doc(db, "config", "setup"), {
        initialized: true,
        initializedBy: cred.user.uid,
        initializedAt: serverTimestamp(),
      });
      try {
        await batch.commit();
      } catch (err) {
        await cred.user.delete().catch(() => undefined);
        throw new Error("الإدارة مهيأة من قبل — سجّل دخولك بحساب المدير الموجود");
      }
      return { name: args.name, role: "manager" };
    } catch (err) {
      throw adminFriendlyError(err, "تعذّر إنشاء حساب المدير");
    }
  },

  async adminLogin(args: {
    username: string;
    password: string;
  }): Promise<{ name: string; role: Role }> {
    try {
      await signInWithEmailAndPassword(
        getFirebaseAuth(),
        usernameToEmail(args.username),
        args.password,
      );
      const actor = await currentActor();
      return { name: actor.name, role: actor.role };
    } catch (err) {
      await signOut(getFirebaseAuth()).catch(() => undefined);
      throw adminFriendlyError(err, "تعذّر تسجيل الدخول");
    }
  },

  async adminLogout(): Promise<{ ok: boolean }> {
    await signOut(getFirebaseAuth());
    return { ok: true };
  },

  /**
   * بث لحظي للوحة الإدارة: الطلبات والحجوزات والمنيو والأماكن
   * والملاحظات (والموظفون للمدير، والسجل للمشرف فأعلى) تتحدث فوراً.
   */
  subscribeDashboard(
    onData: (data: Dashboard) => void,
    onError: (err: Error) => void,
  ): () => void {
    const db = getDb();
    let actor: Actor | null = null;
    const parts: {
      cafeLocation: CafeLocation | null;
      orders: Order[] | null;
      reservations: Reservation[] | null;
      menu: MenuItem[] | null;
      spots: Spot[] | null;
      notes: EntityNote[] | null;
      staff: StaffMember[];
      audit: AuditEntry[];
    } = { cafeLocation: null, orders: null, reservations: null, menu: null, spots: null, notes: null, staff: [], audit: [] };
    let staffLoaded = false;
    let auditLoaded = false;
    const unsubs: (() => void)[] = [];
    let disposed = false;

    const emit = () => {
      if (disposed || !actor) return;
      if (!parts.orders || !parts.reservations || !parts.menu || !parts.spots || !parts.notes) return;
      if (actor.role === "manager" && !staffLoaded) return;
      if (actor.role !== "employee" && !auditLoaded) return;
      onData(
        buildDashboard({
          actor,
          cafeLocation: parts.cafeLocation,
          orders: parts.orders,
          reservations: parts.reservations,
          menu: parts.menu,
          spots: parts.spots,
          notes: parts.notes,
          staff: parts.staff,
          audit: parts.audit,
        }),
      );
    };
    const fail = (err: unknown) => {
      if (!disposed) onError(adminFriendlyError(err, "تعذّر تحميل لوحة الإدارة"));
    };
    const listen = <T,>(
      q: Query<DocumentData>,
      map: (snap: QuerySnapshot) => T,
      apply: (value: T) => void,
    ) => {
      unsubs.push(
        onSnapshot(
          q,
          (snap) => {
            apply(map(snap));
            emit();
          },
          fail,
        ),
      );
    };

    currentActor()
      .then((resolved) => {
        if (disposed) return;
        actor = resolved;
        listen(
          query(collection(db, "orders"), orderBy("createdAt", "desc"), limit(1000)),
          (snap) => snap.docs.map((d) => toOrder(d.id, d.data({ serverTimestamps: "estimate" }))),
          (v) => (parts.orders = v),
        );
        listen(
          query(collection(db, "reservations"), orderBy("createdAt", "desc"), limit(500)),
          (snap) => snap.docs.map((d) => toReservation(d.id, d.data({ serverTimestamps: "estimate" }))),
          (v) => (parts.reservations = v),
        );
        listen(
          query(collection(db, "menuItems"), orderBy("sortOrder", "asc")),
          (snap) => snap.docs.map((d) => toMenuItem(d.id, d.data())),
          (v) => (parts.menu = v),
        );
        listen(
          query(collection(db, "spots"), orderBy("sortOrder", "asc")),
          (snap) => snap.docs.map((d) => toSpot(d.id, d.data())),
          (v) => (parts.spots = v),
        );
        listen(
          query(collection(db, "entityNotes"), orderBy("createdAt", "desc"), limit(300)),
          (snap) =>
            snap.docs.map((d) => {
              const data = d.data({ serverTimestamps: "estimate" });
              return {
                id: d.id,
                entity: data.entity as EntityNote["entity"],
                entityId: String(data.entityId ?? ""),
                actorName: String(data.actorName ?? ""),
                text: String(data.text ?? ""),
                createdAt: tsToIso(data.createdAt),
              };
            }),
          (v) => (parts.notes = v),
        );
        if (resolved.role === "manager") {
          listen(
            query(collection(db, "staff"), orderBy("createdAt", "asc")),
            (snap) =>
              snap.docs.map((d) => {
                const data = d.data({ serverTimestamps: "estimate" });
                return {
                  id: d.id,
                  name: String(data.name ?? ""),
                  username: typeof data.username === "string" ? data.username : null,
                  role: (data.role as Role) ?? "employee",
                  active: data.active === true,
                  createdAt: tsToIso(data.createdAt),
                };
              }),
            (v) => {
              parts.staff = v;
              staffLoaded = true;
            },
          );
        }
        if (resolved.role !== "employee") {
          listen(
            query(collection(db, "auditLog"), orderBy("createdAt", "desc"), limit(150)),
            (snap) =>
              snap.docs.map((d) => {
                const data = d.data({ serverTimestamps: "estimate" });
                return {
                  id: d.id,
                  actorName: String(data.actorName ?? ""),
                  actorRole: String(data.actorRole ?? ""),
                  entity: String(data.entity ?? ""),
                  entityCode: String(data.entityCode ?? ""),
                  action: String(data.action ?? ""),
                  detail: String(data.detail ?? ""),
                  createdAt: tsToIso(data.createdAt),
                };
              }),
            (v) => {
              parts.audit = v;
              auditLoaded = true;
            },
          );
        }
        // موقع الكافيه المضبوط من المدير (لتحرير المكان تلقائياً)
        unsubs.push(
          onSnapshot(
            doc(db, "config", "cafeLocation"),
            (snap) => {
              const data = snap.data();
              parts.cafeLocation =
                snap.exists() && typeof data?.lat === "number" && typeof data?.lng === "number"
                  ? {
                      lat: data.lat,
                      lng: data.lng,
                      radiusMeters: typeof data.radiusMeters === "number" ? data.radiusMeters : 120,
                      updatedAt: tsToIso(data.updatedAt),
                    }
                  : null;
              emit();
            },
            () => undefined,
          ),
        );
        // طلبات التحرير التلقائي من أجهزة الزبائن: أول إدارة مفتوحة
        // تنفّذها بصلاحيات الفريق (انظر executePresenceRelease)
        const releasing = new Set<string>();
        unsubs.push(
          onSnapshot(
            query(collection(db, "presence"), where("releaseRequested", "==", true)),
            (snap) => {
              for (const d of snap.docs) {
                if (releasing.has(d.id)) continue;
                releasing.add(d.id);
                void executePresenceRelease(
                  resolved,
                  d.id,
                  String(d.data().reservationCode ?? ""),
                ).finally(() => releasing.delete(d.id));
              }
            },
            () => undefined,
          ),
        );
        emit();
      })
      .catch(fail);

    return () => {
      disposed = true;
      unsubs.forEach((unsub) => unsub());
    };
  },

  async adminUpdateOrder(args: {
    id: string;
    status: OrderStatus;
    prepMinutes?: number;
    reason?: string;
  }): Promise<{ ok: boolean }> {
    const actor = await currentActor();
    const db = getDb();
    const ref = doc(db, "orders", args.id);
    const snap = await getDoc(ref);
    if (!snap.exists()) throw new Error("الطلب غير موجود");
    const order = toOrder(snap.id, snap.data());
    const allowed = ORDER_TRANSITIONS[order.status] ?? [];
    if (order.status !== args.status && !allowed.includes(args.status) && actor.role !== "manager") {
      throw new Error(
        `لا يمكن نقل الطلب من «${ORDER_STATUS_AR[order.status]}» إلى «${ORDER_STATUS_AR[args.status]}»`,
      );
    }
    if (args.status === "rejected" && !args.reason) throw new Error("اكتب سبب الرفض");
    const prepMinutes =
      args.status === "accepted" ? (args.prepMinutes ?? order.prepMinutes ?? 10) : order.prepMinutes;
    const rejectReason =
      args.status === "rejected" || args.status === "cancelled"
        ? (args.reason ?? order.rejectReason)
        : order.rejectReason;
    const batch = writeBatch(db);
    batch.update(ref, {
      status: args.status,
      prepMinutes,
      rejectReason,
      handledBy: actor.name,
      updatedAt: serverTimestamp(),
    });
    // وثيقة الحالة العامة التي يتابعها الزبون برقم طلبه
    batch.set(
      doc(db, "orderStatus", order.code),
      {
        code: order.code,
        orderId: order.id,
        status: args.status,
        prepMinutes,
        rejectReason,
        totalHalalas: order.totalHalalas,
        ...(order.reservationCode &&
        ["rejected", "cancelled", "completed"].includes(args.status)
          ? { spotReleased: true }
          : {}),
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
    let detail =
      args.status === "accepted" && args.prepMinutes
        ? `وقت تحضير متوقع ${args.prepMinutes} دقيقة`
        : (args.reason ?? "");
    // رفض/إلغاء طلب محلي يلغي حجزه المرتبط ويحرر المكان بنفس الدفعة
    if (
      (args.status === "rejected" || args.status === "cancelled") &&
      order.reservationCode
    ) {
      const cancelled = await cancelLinkedReservationInBatch(
        batch,
        actor,
        order,
        args.reason ?? "",
      );
      if (cancelled) {
        detail = [detail, `أُلغي الحجز المرتبط ${order.reservationCode} وحُرّر المكان`]
          .filter(Boolean)
          .join(" · ");
      }
    }
    // إكمال طلب محلي ينهي حجزه ويحرر مكانه بنفس الدفعة
    if (args.status === "completed" && order.reservationCode) {
      const completed = await completeLinkedReservationInBatch(batch, actor, order);
      if (completed) {
        detail = [detail, `انتهى الحجز المرتبط ${order.reservationCode} وحُرّر المكان`]
          .filter(Boolean)
          .join(" · ");
      }
    }
    auditInBatch(batch, actor, "order", order.code, `طلب ${ORDER_STATUS_AR[args.status]}`, detail);
    await batch.commit().catch((err) => {
      throw adminFriendlyError(err, "تعذّر تحديث الطلب");
    });
    return { ok: true };
  },

  async adminUpdateReservation(args: {
    id: string;
    status?: ReservationStatus;
    spotId?: string;
    tableNo?: number;
    time?: string;
    date?: string;
    guests?: number;
    reason?: string;
  }): Promise<{ ok: boolean }> {
    const actor = await currentActor();
    const db = getDb();
    const ref = doc(db, "reservations", args.id);
    const snap = await getDoc(ref);
    if (!snap.exists()) throw new Error("الحجز غير موجود");
    const reservation = toReservation(snap.id, snap.data());
    if (args.status && args.status !== reservation.status) {
      const allowed = RESERVATION_TRANSITIONS[reservation.status] ?? [];
      if (!allowed.includes(args.status) && actor.role !== "manager") {
        throw new Error(
          `لا يمكن نقل الحجز من «${RESERVATION_STATUS_AR[reservation.status]}» إلى «${RESERVATION_STATUS_AR[args.status]}»`,
        );
      }
      if (args.status === "rejected" && !args.reason) throw new Error("اكتب سبب الرفض");
    }
    const nextDate = args.date ?? reservation.date;
    const nextTime = args.time ?? reservation.time;
    const nextTable = args.tableNo ?? reservation.tableNo;
    let nextSpotId = reservation.spotId;
    let nextSpotLabel = reservation.spotLabel;
    if (args.spotId) {
      const spotSnap = await getDoc(doc(db, "spots", args.spotId));
      if (!spotSnap.exists() || spotSnap.data().active !== true) {
        throw new Error("هذا المكان موقوف عن الحجز، اختر مكاناً آخر");
      }
      nextSpotId = spotSnap.id;
      nextSpotLabel = String(spotSnap.data().label ?? "");
    }
    if (!timeSlots().includes(nextTime)) throw new Error("الوقت خارج ساعات الدوام");

    const nextStatus = args.status ?? reservation.status;
    const releasesHold = ["rejected", "cancelled", "completed"].includes(nextStatus);
    const oldHoldId = holdId(reservation.date, reservation.time, reservation.spotId, reservation.tableNo);
    const newHoldId = holdId(nextDate, nextTime, nextSpotId, nextSpotId ? null : nextTable);
    const batch = writeBatch(db);
    if (releasesHold) {
      batch.delete(doc(db, "spotHolds", oldHoldId));
    } else if (newHoldId !== oldHoldId) {
      const conflict = await getDoc(doc(db, "spotHolds", newHoldId));
      if (conflict.exists() && conflict.data().reservationId !== reservation.id) {
        throw new Error("هذا المكان محجوز في هذا الوقت، اختر مكاناً أو وقتاً آخر");
      }
      batch.delete(doc(db, "spotHolds", oldHoldId));
      batch.set(doc(db, "spotHolds", newHoldId), {
        date: nextDate,
        time: nextTime,
        spotId: nextSpotId,
        tableNo: nextSpotId ? null : nextTable,
        reservationId: reservation.id,
        createdAt: serverTimestamp(),
      });
    }
    const rejectReason =
      args.status === "rejected" || args.status === "cancelled"
        ? (args.reason ?? reservation.rejectReason)
        : reservation.rejectReason;
    batch.update(ref, {
      status: nextStatus,
      spotId: nextSpotId,
      spotLabel: nextSpotLabel,
      tableNo: nextSpotId ? null : nextTable,
      time: nextTime,
      date: nextDate,
      guests: args.guests ?? reservation.guests,
      rejectReason,
      handledBy: actor.name,
      updatedAt: serverTimestamp(),
    });
    batch.set(
      doc(db, "reservationStatus", reservation.code),
      {
        code: reservation.code,
        reservationId: reservation.id,
        status: nextStatus,
        rejectReason,
        tableNo: nextSpotId ? null : nextTable,
        spotLabel: nextSpotLabel,
        date: nextDate,
        time: nextTime,
        ...(releasesHold ? { spotReleased: true } : {}),
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
    const changes: string[] = [];
    if (args.status) changes.push(`الحالة: ${RESERVATION_STATUS_AR[args.status]}`);
    if (args.spotId) changes.push(`المكان: ${nextSpotLabel}`);
    if (args.tableNo) changes.push(`طاولة ${args.tableNo}`);
    if (args.time) changes.push(`الوقت ${args.time}`);
    if (args.date) changes.push(`التاريخ ${args.date}`);
    if (args.reason) changes.push(args.reason);
    // رفض/إلغاء حجز جاء من طلب محلي يلغي الطلب المرتبط بنفس الدفعة
    // إن كان ما زال قابلاً للإلغاء (جديد/مقبول/قيد التحضير)
    if (args.status === "rejected" || args.status === "cancelled") {
      const cancelled = await cancelLinkedOrderInBatch(
        batch,
        actor,
        reservation,
        args.reason ?? "",
      );
      if (cancelled) changes.push("أُلغي طلب المحلي المرتبط");
    }
    auditInBatch(batch, actor, "reservation", reservation.code, "تحديث حجز", changes.join(" · "));
    await batch.commit().catch((err) => {
      throw adminFriendlyError(err, "تعذّر تحديث الحجز");
    });
    return { ok: true };
  },

  /**
   * زر الموظف «حرّر المكان»: يحرر مكان حجز/طلب محلي فوراً فيصير
   * متاحاً للحجز، ويحدّث تتبع الزبون ويسجّل في السجل.
   */
  async adminReleaseSpot(args: {
    orderId?: string;
    reservationId?: string;
  }): Promise<{ ok: boolean }> {
    const actor = await currentActor();
    const db = getDb();
    let reservation: Reservation | null = null;
    let order: Order | null = null;
    if (args.reservationId) {
      const snap = await getDoc(doc(db, "reservations", args.reservationId));
      if (!snap.exists()) throw new Error("الحجز غير موجود");
      reservation = toReservation(snap.id, snap.data());
      order = await findOrderByReservationCode(reservation.code);
    } else if (args.orderId) {
      const snap = await getDoc(doc(db, "orders", args.orderId));
      if (!snap.exists()) throw new Error("الطلب غير موجود");
      order = toOrder(snap.id, snap.data());
      if (!order.reservationCode) throw new Error("هذا الطلب سفري — لا مكان محجوز له");
      reservation = await findReservationByCode(order.reservationCode);
    }
    if (!reservation) throw new Error("لا حجز مكان مرتبط لتحريره");
    if (!["pending", "confirmed", "seated"].includes(reservation.status)) {
      throw new Error("هذا المكان محرَّر أصلاً");
    }
    const done = await releaseSpot(actor, reservation, order, "staff").catch((err) => {
      throw adminFriendlyError(err, "تعذّر تحرير المكان");
    });
    if (!done) throw new Error("هذا المكان محرَّر أصلاً");
    return { ok: true };
  },

  /**
   * ضبط موقع الكافيه من المدير وهو داخل الكافيه — يُستخدم لحساب
   * خروج الزبون وتحرير مكانه تلقائياً بعد ١٠ دقائق خارج النطاق.
   */
  async adminSaveCafeLocation(args: {
    lat: number;
    lng: number;
    radiusMeters: number;
  } | { clear: true }): Promise<{ ok: boolean }> {
    const actor = await currentActor("manager");
    const db = getDb();
    const batch = writeBatch(db);
    if ("clear" in args) {
      batch.delete(doc(db, "config", "cafeLocation"));
      auditInBatch(batch, actor, "config", "cafeLocation", "إزالة موقع الكافيه", "توقف التحرير التلقائي بالموقع");
    } else {
      if (!Number.isFinite(args.lat) || args.lat < -90 || args.lat > 90 ||
          !Number.isFinite(args.lng) || args.lng < -180 || args.lng > 180) {
        throw new Error("إحداثيات الموقع غير صحيحة");
      }
      const radiusMeters = Math.max(30, Math.min(1000, Math.round(args.radiusMeters) || 120));
      batch.set(doc(db, "config", "cafeLocation"), {
        lat: args.lat,
        lng: args.lng,
        radiusMeters,
        updatedBy: actor.name,
        updatedAt: serverTimestamp(),
      });
      auditInBatch(
        batch, actor, "config", "cafeLocation",
        "ضبط موقع الكافيه", `نطاق التحرير التلقائي ${radiusMeters} متر`,
      );
    }
    await batch.commit().catch((err) => {
      throw adminFriendlyError(err, "تعذّر حفظ موقع الكافيه");
    });
    return { ok: true };
  },

  async adminAddNote(args: {
    entity: "order" | "reservation";
    entityId: string;
    text: string;
  }): Promise<{ ok: boolean }> {
    const actor = await currentActor();
    const db = getDb();
    const batch = writeBatch(db);
    batch.set(doc(collection(db, "entityNotes")), {
      entity: args.entity,
      entityId: args.entityId,
      actorUid: actor.id,
      actorName: actor.name,
      text: args.text,
      createdAt: serverTimestamp(),
    });
    await batch.commit().catch((err) => {
      throw adminFriendlyError(err, "تعذّرت إضافة الملاحظة");
    });
    return { ok: true };
  },

  async adminToggleMenuItem(args: { id: string; available: boolean }): Promise<{ ok: boolean }> {
    const actor = await currentActor();
    const db = getDb();
    const ref = doc(db, "menuItems", args.id);
    const snap = await getDoc(ref);
    if (!snap.exists()) throw new Error("الصنف غير موجود");
    const batch = writeBatch(db);
    batch.update(ref, { available: args.available, updatedAt: serverTimestamp() });
    auditInBatch(
      batch, actor, "menu", String(snap.data().name ?? ""),
      args.available ? "تفعيل صنف" : "إيقاف صنف (نفد)",
    );
    await batch.commit().catch((err) => {
      throw adminFriendlyError(err, "تعذّر تحديث الصنف");
    });
    return { ok: true };
  },

  async adminSaveMenuItem(args: {
    id: string | null;
    name: string;
    description: string;
    category: string;
    priceSar: number | null;
    available: boolean;
  }): Promise<{ id: string }> {
    const actor = await currentActor("supervisor");
    const db = getDb();
    const values = {
      name: args.name,
      description: args.description,
      category: args.category,
      priceHalalas: args.priceSar === null ? null : Math.round(args.priceSar * 100),
      available: args.available,
      updatedAt: serverTimestamp(),
    };
    const batch = writeBatch(db);
    let id = args.id;
    if (id) {
      batch.update(doc(db, "menuItems", id), values);
      auditInBatch(batch, actor, "menu", args.name, "تعديل صنف",
        args.priceSar !== null ? `السعر ${args.priceSar} ر.س` : "");
    } else {
      const existing = await getDocs(collection(db, "menuItems"));
      const nextSort =
        existing.docs.reduce((max, d) => Math.max(max, Number(d.data().sortOrder ?? 0)), 0) + 1;
      const ref = doc(collection(db, "menuItems"));
      id = ref.id;
      batch.set(ref, { ...values, sortOrder: nextSort, createdAt: serverTimestamp() });
      auditInBatch(batch, actor, "menu", args.name, "إضافة صنف");
    }
    await batch.commit().catch((err) => {
      throw adminFriendlyError(err, "تعذّر حفظ الصنف");
    });
    return { id };
  },

  async adminDeleteMenuItem(args: { id: string }): Promise<{ ok: boolean }> {
    const actor = await currentActor("manager");
    const db = getDb();
    const ref = doc(db, "menuItems", args.id);
    const snap = await getDoc(ref);
    const batch = writeBatch(db);
    batch.delete(ref);
    auditInBatch(batch, actor, "menu", snap.exists() ? String(snap.data().name ?? "") : "", "حذف صنف");
    await batch.commit().catch((err) => {
      throw adminFriendlyError(err, "تعذّر حذف الصنف");
    });
    return { ok: true };
  },

  async adminSaveStaff(args: {
    id: string | null;
    name: string;
    username: string;
    password?: string;
    role: Role;
    active: boolean;
  }): Promise<{ id: string }> {
    const actor = await currentActor("manager");
    const db = getDb();
    const username = args.username.trim().toLowerCase();
    if (!USERNAME_RE.test(username)) {
      throw new Error("اسم المستخدم ٣ إلى ٣٢ حرفاً إنجليزياً أو رقماً");
    }

    if (args.id) {
      const ref = doc(db, "staff", args.id);
      const snap = await getDoc(ref);
      if (!snap.exists()) throw new Error("الحساب غير موجود");
      if (String(snap.data().username ?? "") !== username) {
        throw new Error("اسم المستخدم ثابت بعد إنشاء الحساب — أنشئ حساباً جديداً باسم مختلف");
      }
      if (args.id === actor.id && (!args.active || args.role !== "manager")) {
        throw new Error("لا يمكنك إيقاف حسابك أو خفض صلاحيتك وأنت داخل به");
      }
      const batch = writeBatch(db);
      batch.update(ref, { name: args.name, role: args.role, active: args.active });
      auditInBatch(batch, actor, "staff", username, "تعديل حساب موظف", args.role);
      await batch.commit().catch((err) => {
        throw adminFriendlyError(err, "تعذّر حفظ الحساب");
      });
      return { id: args.id };
    }

    if (!args.password || args.password.length < 8) {
      throw new Error("كلمة مرور الموظف الجديد ٨ أحرف على الأقل");
    }
    // إنشاء حساب Auth لموظف جديد عبر تطبيق ثانوي حتى لا تنتهي جلسة المدير
    const secondary = initializeApp(firebaseConfig, `staff-create-${Date.now()}`);
    try {
      const cred = await createUserWithEmailAndPassword(
        getAuth(secondary),
        usernameToEmail(username),
        args.password,
      );
      const batch = writeBatch(db);
      batch.set(doc(db, "staff", cred.user.uid), {
        name: args.name,
        username,
        role: args.role,
        active: args.active,
        createdAt: serverTimestamp(),
      });
      auditInBatch(batch, actor, "staff", username, "إنشاء حساب موظف", args.role);
      await batch.commit();
      await signOut(getAuth(secondary)).catch(() => undefined);
      return { id: cred.user.uid };
    } catch (err) {
      throw adminFriendlyError(err, "تعذّر إنشاء الحساب");
    } finally {
      await deleteApp(secondary).catch(() => undefined);
    }
  },

  async adminDeleteStaff(args: { id: string }): Promise<{ ok: boolean }> {
    const actor = await currentActor("manager");
    if (actor.id === args.id) throw new Error("لا يمكنك حذف حسابك وأنت داخل به");
    const db = getDb();
    const ref = doc(db, "staff", args.id);
    const snap = await getDoc(ref);
    const batch = writeBatch(db);
    batch.delete(ref);
    auditInBatch(
      batch, actor, "staff",
      snap.exists() ? String(snap.data().username ?? snap.data().name ?? "") : "",
      "حذف حساب موظف",
    );
    await batch.commit().catch((err) => {
      throw adminFriendlyError(err, "تعذّر حذف الحساب");
    });
    // ملاحظة: حذف وثيقة الصلاحية يمنع الدخول فوراً؛ حذف مستخدم Auth
    // نفسه يتم من Firebase Console إن رغبت (انظر README).
    return { ok: true };
  },

  async adminSaveSpot(args: {
    id: string;
    label: string;
    capacity: number;
    active: boolean;
  }): Promise<{ ok: boolean }> {
    const actor = await currentActor("manager");
    const db = getDb();
    const batch = writeBatch(db);
    batch.update(doc(db, "spots", args.id), {
      label: args.label,
      capacity: Math.max(1, Math.min(30, Math.floor(args.capacity))),
      active: args.active,
      updatedAt: serverTimestamp(),
    });
    auditInBatch(batch, actor, "spot", args.label, args.active ? "تعديل مكان حجز" : "إيقاف مكان حجز");
    await batch.commit().catch((err) => {
      throw adminFriendlyError(err, "تعذّر حفظ المكان");
    });
    return { ok: true };
  },

  /**
   * زرع المنيو الرسمي (٢١) وأماكن الحجز (١٧) — الناقص يُضاف، مع مزامنة
   * التوزيع والتسمية (2026-12-30): الأماكن مرقّمة W1…W17 فقط دون وصف،
   * مع سعتها، جلسات الكنب الداكن الأربع سعتها ٥، والطاولة الجماعية غير
   * الموجودة تُلغى تفعيلها. لا يمس المنيو ولا تفعيل الأماكن.
   */
  async seedInitialData(): Promise<{
    menuAdded: number; spotsAdded: number; spotsUpdated: number; spotsDeactivated: number;
  }> {
    const actor = await currentActor("manager");
    const db = getDb();
    const [menuSnap, spotsSnap] = await Promise.all([
      getDocs(collection(db, "menuItems")),
      getDocs(collection(db, "spots")),
    ]);
    const haveMenu = new Set(menuSnap.docs.map((d) => d.id));
    const existingSpots = new Map(spotsSnap.docs.map((d) => [d.id, d.data()]));
    const batch = writeBatch(db);
    let menuAdded = 0;
    let spotsAdded = 0;
    let spotsUpdated = 0;
    let spotsDeactivated = 0;
    for (const item of seedData.menu) {
      if (haveMenu.has(item.id)) continue;
      const { id, ...rest } = item;
      batch.set(doc(db, "menuItems", id), {
        ...rest,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      menuAdded++;
    }
    for (const spot of seedData.spots) {
      const existing = existingSpots.get(spot.id);
      if (!existing) {
        const { id, ...rest } = spot;
        batch.set(doc(db, "spots", id), {
          ...rest,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        spotsAdded++;
      } else if (existing.label !== spot.label || existing.capacity !== spot.capacity) {
        // مزامنة التسمية W + الرقم والسعة فقط، دون مس التفعيل
        batch.update(doc(db, "spots", spot.id), {
          label: spot.label,
          capacity: spot.capacity,
          updatedAt: serverTimestamp(),
        });
        spotsUpdated++;
      }
    }
    const communal = existingSpots.get("communal");
    if (communal && communal.active !== false) {
      batch.update(doc(db, "spots", "communal"), {
        active: false,
        updatedAt: serverTimestamp(),
      });
      spotsDeactivated++;
    }
    if (menuAdded + spotsAdded + spotsUpdated + spotsDeactivated > 0) {
      auditInBatch(
        batch, actor, "seed", "",
        "زرع/مزامنة البيانات الأولية",
        `منيو +${menuAdded} · أماكن +${spotsAdded} · تسمية/سعة محدثة ${spotsUpdated} · موقوف ${spotsDeactivated}`,
      );
      await batch.commit().catch((err) => {
        throw adminFriendlyError(err, "تعذّر زرع/مزامنة البيانات الأولية");
      });
    }
    return { menuAdded, spotsAdded, spotsUpdated, spotsDeactivated };
  },
};
