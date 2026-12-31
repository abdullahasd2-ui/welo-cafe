import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import {
  GoogleAuthProvider,
  getAuth,
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from "firebase/auth";
import { friendlyError, holdId, makeCode, timeSlots, todayRiyadh, tsToIso } from "./core";
import { getDb, getFirebaseApp } from "./firebase";
import {
  normalizeSaudiPhone,
  phoneVerifier,
  type CafeLocation,
  type CustomerProfile,
  type MenuItem,
  type OrderStatus,
  type ReservationStatus,
  type Spot,
} from "./types";

/**
 * واجهة موقع الزبائن فقط — لا تستورد أي كود إدارة، فيبقى حزمة
 * الزبائن خالية تماماً من شاشات ومسارات الإدارة.
 *
 * الخصوصية: الزبون لا يقرأ وثائق الطلبات/الحجوزات (فيها أرقام جوال)،
 * بل وثيقة حالة عامة صغيرة برقم الطلب/الحجز فقط (orderStatus /
 * reservationStatus)، وأماكن الحجز المحجوزة من وثائق spotHolds
 * التي لا تحمل أي بيانات شخصية.
 */

function toMenuItem(id: string, data: Record<string, unknown>): MenuItem {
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

function toSpot(id: string, data: Record<string, unknown>, booked: boolean): Spot {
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
    booked,
    sortOrder: typeof data.sortOrder === "number" ? data.sortOrder : 0,
  };
}

function customerAuthError(err: unknown, fallback: string): Error {
  const code =
    err && typeof err === "object" && "code" in err
      ? String((err as { code: unknown }).code)
      : "";
  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return new Error("رقم الجوال أو كلمة المرور غير صحيحة");
    case "auth/email-already-in-use":
      return new Error("هذا الرقم مسجّل من قبل — سجّل دخولك بدل إنشاء حساب");
    case "auth/account-exists-with-different-credential":
      return new Error("هذا البريد مسجّل بطريقة دخول أخرى — ادخل بنفس الطريقة الأولى");
    case "auth/operation-not-allowed":
      return new Error("تسجيل الدخول بجوجل غير مفعّل بعد من إدارة الكافيه — تابع كضيف");
    case "auth/unauthorized-domain":
      return new Error("هذا النطاق غير مصرّح لتسجيل الدخول بجوجل بعد — تابع كضيف");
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

function toCustomerProfile(user: User, data: Record<string, unknown>): CustomerProfile {
  return {
    uid: user.uid,
    name: String(data.name ?? user.displayName ?? ""),
    googleName: user.displayName ?? "",
    email: user.email ?? "",
    photoURL: user.photoURL ?? "",
    phone: String(data.phone ?? ""),
    preferredFulfillment: data.preferredFulfillment === "dine_in" ? "dine_in" : "pickup",
    theme: data.theme === "light" ? "light" : "dark",
    lang: data.lang === "en" ? "en" : "ar",
  };
}

/** ينشئ ملف الزبون عند أول دخول بجوجل ويعيد بياناته وتفضيلاته. */
async function ensureCustomerProfile(user: User): Promise<CustomerProfile> {
  const ref = doc(getDb(), "customers", user.uid);
  const snap = await getDoc(ref);
  if (snap.exists()) return toCustomerProfile(user, snap.data());
  const initial = {
    name: user.displayName ?? "",
    phone: "",
    preferredFulfillment: "pickup",
    theme: "dark",
    lang: "ar",
  };
  await setDoc(ref, {
    ...initial,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return toCustomerProfile(user, initial);
}

export const api = {
  /** نسخة العرض دون إنترنت تفعّل أزرار محاكاة الخروج؛ الحي لا. */
  demoPresenceSimulation: false,

  async getHome(): Promise<{ menu: MenuItem[] }> {
    try {
      const snap = await getDocs(
        query(collection(getDb(), "menuItems"), orderBy("sortOrder", "asc")),
      );
      return {
        // كل الأصناف تظهر للزبون؛ النافد يظهر بعلامة «نفذت الكمية» ولا يُطلب
        menu: snap.docs.map((d) => toMenuItem(d.id, d.data())),
      };
    } catch (err) {
      throw friendlyError(err, "تعذّر تحميل المنيو، حدّث الصفحة وحاول مجدداً");
    }
  },

  async placeOrder(args: {
    customerName: string;
    phone: string;
    fulfillment: "pickup" | "dine_in";
    notes: string;
    items: { menuItemId: string; quantity: number }[];
    /** محلي فقط: المكان والتاريخ والوقت وعدد الضيوف مع الطلب نفسه */
    spotId?: string;
    date?: string;
    time?: string;
    guests?: number;
  }): Promise<{
    code: string;
    totalHalalas: number;
    spotLabel: string;
    date: string;
    time: string;
    guests: number | null;
    reservationCode: string;
  }> {
    const db = getDb();
    try {
      const dineIn = args.fulfillment === "dine_in";
      let spotLabel = "";
      let holdRef: ReturnType<typeof doc> | null = null;
      const dineDate = dineIn ? (args.date ?? "") : "";
      const dineTime = dineIn ? (args.time ?? "") : "";
      const guests = dineIn
        ? Math.max(1, Math.min(20, Math.floor(args.guests ?? 1)))
        : null;
      if (dineIn) {
        if (!args.spotId) {
          throw new Error("اختر مكانك من نموذج المكان أولاً عشان نجهّز طلبك محلي");
        }
        if (!dineDate || dineDate < todayRiyadh()) {
          throw new Error("التاريخ المختار مضى، اختر تاريخاً قادماً");
        }
        if (!timeSlots().includes(dineTime)) {
          throw new Error("الوقت خارج ساعات الدوام (٦ صباحاً – ٢ فجراً)");
        }
        const spotSnap = await getDoc(doc(db, "spots", args.spotId));
        if (!spotSnap.exists() || spotSnap.data().active !== true) {
          throw new Error("هذا المكان غير متاح للحجز، اختر مكاناً آخر");
        }
        spotLabel = String(spotSnap.data().label ?? "");
        holdRef = doc(db, "spotHolds", holdId(dineDate, dineTime, args.spotId, null));
        if ((await getDoc(holdRef)).exists()) {
          throw new Error("هذا المكان محجوز في هذا الوقت، اختر مكاناً أو وقتاً آخر");
        }
      }
      // الأسعار تُقرأ لحظة الطلب من المنيو الحالي، لا من السلة
      const lines: {
        menuItemId: string;
        itemName: string;
        unitPriceHalalas: number;
        quantity: number;
      }[] = [];
      let total = 0;
      for (const line of args.items) {
        const snap = await getDoc(doc(db, "menuItems", line.menuItemId));
        const item = snap.exists() ? toMenuItem(snap.id, snap.data()) : null;
        if (!item || !item.available || item.priceHalalas === null) {
          throw new Error(item ? `«${item.name}» نفذت كميته ولم يعد متاحاً للطلب، احذفه من سلّتك وحاول مجدداً` : "أحد الأصناف لم يعد متاحاً للطلب، حدّث الصفحة وحاول مجدداً");
        }
        const quantity = Math.max(1, Math.min(20, Math.floor(line.quantity)));
        total += item.priceHalalas * quantity;
        lines.push({
          menuItemId: item.id,
          itemName: `${item.name} (${item.category})`,
          unitPriceHalalas: item.priceHalalas,
          quantity,
        });
      }
      if (lines.length === 0) throw new Error("اختر صنفاً واحداً على الأقل من المنيو");

      // إعادة المحاولة عند تصادم رقم الطلب/الحجز (نادر جداً).
      // الطلب المحلي وحجزه وحجز مكانه في دفعة واحدة: إما كلها أو لا شيء.
      const customerUid = getAuth(getFirebaseApp()).currentUser?.uid ?? "";
      for (let attempt = 0; attempt < 5; attempt++) {
        const code = makeCode("W");
        const reservationCode = dineIn ? makeCode("R") : "";
        // بصمة تحقق لاستعادة الطلب برقمه + الجوال من جهاز آخر
        const phoneHash = await phoneVerifier(code, args.phone);
        const orderRef = doc(collection(db, "orders"));
        const reservationRef = dineIn ? doc(collection(db, "reservations")) : null;
        const batch = writeBatch(db);
        batch.set(orderRef, {
          code,
          customerName: args.customerName,
          phone: args.phone,
          fulfillment: args.fulfillment,
          spotId: dineIn ? args.spotId : null,
          spotLabel,
          dineInDate: dineDate,
          dineInTime: dineTime,
          guests,
          reservationCode,
          customerUid,
          notes: args.notes,
          totalHalalas: total,
          status: "new",
          prepMinutes: null,
          rejectReason: "",
          handledBy: "",
          items: lines,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        batch.set(doc(db, "orderStatus", code), {
          code,
          orderId: orderRef.id,
          status: "new",
          prepMinutes: null,
          rejectReason: "",
          totalHalalas: total,
          fulfillment: args.fulfillment,
          spotLabel,
          date: dineDate,
          time: dineTime,
          reservationCode,
          spotReleased: false,
          phoneHash,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        if (dineIn && reservationRef && holdRef) {
          batch.set(reservationRef, {
            code: reservationCode,
            customerName: args.customerName,
            phone: args.phone,
            date: dineDate,
            time: dineTime,
            guests,
            tableNo: null,
            spotId: args.spotId,
            spotLabel,
            section: "any",
            notes: `طلب محلي مرتبط بالطلب ${code}${args.notes ? ` — ملاحظة الزبون: ${args.notes}` : ""}`.slice(0, 300),
            status: "pending",
            rejectReason: "",
            handledBy: "",
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          batch.set(doc(db, "reservationStatus", reservationCode), {
            code: reservationCode,
            reservationId: reservationRef.id,
            status: "pending",
            rejectReason: "",
            tableNo: null,
            spotLabel,
            date: dineDate,
            time: dineTime,
            spotReleased: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          // وجود وثيقة الحجز يمنع أي حجز ثانٍ لنفس المكان والوقت
          batch.set(holdRef, {
            date: dineDate,
            time: dineTime,
            spotId: args.spotId,
            tableNo: null,
            reservationId: reservationRef.id,
            createdAt: serverTimestamp(),
          });
        }
        const result = {
          code,
          totalHalalas: total,
          spotLabel,
          date: dineDate,
          time: dineTime,
          guests,
          reservationCode,
        };
        try {
          await batch.commit();
          return result;
        } catch (err) {
          // إن حُجز المكان للتو من زبون آخر نقولها صراحة ولا نعيد
          // المحاولة، حتى لا يتكرر الطلب أو يُحجز مكان لم يختره الزبون.
          if (dineIn && holdRef && reservationRef) {
            const holdSnap = await getDoc(holdRef).catch(() => null);
            if (holdSnap?.exists()) {
              // دفعتنا نفسها نجحت رغم خطأ الشبكة
              if (holdSnap.data().reservationId === reservationRef.id) return result;
              throw new Error("هذا المكان محجوز في هذا الوقت، اختر مكاناً أو وقتاً آخر");
            }
          }
          const codeErr =
            err && typeof err === "object" && "code" in err
              ? String((err as { code: unknown }).code)
              : "";
          if (codeErr !== "permission-denied" || attempt === 4) throw err;
        }
      }
      throw new Error("تعذّر تسجيل الطلب، حاول مجدداً");
    } catch (err) {
      throw friendlyError(err, "تعذّر إرسال الطلب، حاول مجدداً");
    }
  },

  async orderStatus(args: { code: string }): Promise<{
    found: boolean;
    status: OrderStatus | null;
    prepMinutes: number | null;
    rejectReason: string;
    totalHalalas: number;
    updatedAt: string;
    fulfillment: "pickup" | "dine_in";
    spotLabel: string;
    date: string;
    time: string;
    reservationCode: string;
    /** حُرّر المكان (غادر العميل أو حرّره الموظف) */
    spotReleased: boolean;
  }> {
    const snap = await getDoc(doc(getDb(), "orderStatus", args.code.trim().toUpperCase()));
    if (!snap.exists()) {
      return {
        found: false, status: null, prepMinutes: null, rejectReason: "",
        totalHalalas: 0, updatedAt: "", fulfillment: "pickup",
        spotLabel: "", date: "", time: "", reservationCode: "", spotReleased: false,
      };
    }
    const data = snap.data();
    return {
      found: true,
      status: (data.status as OrderStatus) ?? "new",
      prepMinutes: typeof data.prepMinutes === "number" ? data.prepMinutes : null,
      rejectReason: String(data.rejectReason ?? ""),
      totalHalalas: typeof data.totalHalalas === "number" ? data.totalHalalas : 0,
      updatedAt: tsToIso(data.updatedAt),
      fulfillment: data.fulfillment === "dine_in" ? "dine_in" : "pickup",
      spotLabel: String(data.spotLabel ?? ""),
      date: String(data.date ?? ""),
      time: String(data.time ?? ""),
      reservationCode: String(data.reservationCode ?? ""),
      spotReleased: data.spotReleased === true,
    };
  },

  /**
   * موقع الكافيه كما ضبطه المدير — يحتاجه جهاز الزبون لحساب
   * داخل/خارج النطاق محلياً. null إن لم يُضبط بعد.
   */
  async getCafeLocation(): Promise<{ location: CafeLocation | null }> {
    const snap = await getDoc(doc(getDb(), "config", "cafeLocation"));
    if (!snap.exists()) return { location: null };
    const data = snap.data();
    if (typeof data.lat !== "number" || typeof data.lng !== "number") {
      return { location: null };
    }
    return {
      location: {
        lat: data.lat,
        lng: data.lng,
        radiusMeters: typeof data.radiusMeters === "number" ? data.radiusMeters : 120,
        updatedAt: tsToIso(data.updatedAt),
      },
    };
  },

  /**
   * إشارة حضور الزبون لتحرير مكانه تلقائياً: داخل/خارج فقط مع
   * الطوابع الزمنية — لا إحداثيات للزبون تُرسل أو تُخزَّن أبداً.
   * عند اكتمال ١٠ دقائق خارجاً يطلب الزبون التحرير، وتنفّذه
   * الإدارة المفتوحة (صلاحيات الفريق) فتحرر المكان وتسجّله.
   */
  async reportPresence(args: {
    orderCode: string;
    reservationCode: string;
    inside: boolean;
    outsideSinceMs: number | null;
    releaseRequested: boolean;
  }): Promise<{ ok: boolean }> {
    const orderCode = args.orderCode.trim().toUpperCase();
    await setDoc(
      doc(getDb(), "presence", orderCode),
      {
        orderCode,
        reservationCode: args.reservationCode.trim().toUpperCase(),
        inside: args.inside,
        outsideSince: args.outsideSinceMs
          ? Timestamp.fromMillis(args.outsideSinceMs)
          : null,
        releaseRequested: args.releaseRequested,
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
    return { ok: true };
  },

  /**
   * حساب الزبون برقم الجوال + كلمة مرور (Firebase Auth على نطاق
   * داخلي خاص بالزبائن). تنبيه: لا تحقق SMS — الرقم غير موثّق
   * ملكيته حتى يُفعَّل Firebase Phone Auth لاحقاً.
   */
  onCustomerAuthChange(
    callback: (profile: CustomerProfile | null) => void,
  ): () => void {
    const auth = getAuth(getFirebaseApp());
    // إكمال تسجيل دخول Google بعد إعادة التوجيه (سفاري/آيفون)
    void getRedirectResult(auth).catch(() => undefined);
    return onAuthStateChanged(auth, (user) => {
      if (!user) {
        callback(null);
        return;
      }
      void ensureCustomerProfile(user)
        .then(callback)
        .catch(() => callback(null));
    });
  },

  /**
   * تسجيل الدخول بجوجل: نافذة منبثقة أولاً، وإن حُجبت (سفاري غالباً)
   * إعادة توجيه كاملة ثم عودة للموقع. الحساب مرتبط بـ uid جوجل،
   * فطلباته تظهر على أي جهاز يدخل منه بنفس حسابه.
   */
  async loginWithGoogle(): Promise<CustomerProfile> {
    const auth = getAuth(getFirebaseApp());
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    try {
      const cred = await signInWithPopup(auth, provider);
      return ensureCustomerProfile(cred.user);
    } catch (err) {
      const code =
        err && typeof err === "object" && "code" in err
          ? String((err as { code: unknown }).code)
          : "";
      if (
        code === "auth/popup-blocked" ||
        code === "auth/popup-closed-by-user" ||
        code === "auth/cancelled-popup-request" ||
        code === "auth/operation-not-supported-in-this-environment"
      ) {
        // سفاري يحجب النوافذ المنبثقة أحياناً — إعادة توجيه ثم عودة
        await signInWithRedirect(auth, provider);
        // الصفحة ستغادر الآن؛ القيمة لن تُستخدم عملياً
        return { uid: "", name: "", googleName: "", email: "", photoURL: "", phone: "", preferredFulfillment: "pickup", theme: "dark", lang: "ar" };
      }
      throw customerAuthError(err, "تعذّر تسجيل الدخول بجوجل");
    }
  },

  async logoutCustomer(): Promise<{ ok: boolean }> {
    await signOut(getAuth(getFirebaseApp()));
    return { ok: true };
  },

  /** تعديل بيانات «حسابي»: الاسم والجوال والتفضيلات — صاحب الحساب فقط. */
  async updateCustomerProfile(args: {
    name: string;
    phone: string;
    preferredFulfillment: "pickup" | "dine_in";
    theme: "dark" | "light";
    lang: "ar" | "en";
  }): Promise<CustomerProfile> {
    const user = getAuth(getFirebaseApp()).currentUser;
    if (!user) throw new Error("سجّل دخولك بجوجل أولاً");
    const name = args.name.trim().slice(0, 60);
    if (!name) throw new Error("اكتب اسمك");
    const phone = args.phone.trim() ? normalizeSaudiPhone(args.phone) : "";
    if (phone === null) throw new Error("رقم الجوال غير صحيح — مثال: 05xxxxxxxx");
    const data = {
      name,
      phone,
      preferredFulfillment: args.preferredFulfillment,
      theme: args.theme,
      lang: args.lang,
    };
    await setDoc(
      doc(getDb(), "customers", user.uid),
      { ...data, updatedAt: serverTimestamp() },
      { merge: true },
    );
    return toCustomerProfile(user, data);
  },

  /**
   * حذف بيانات الحساب: تُحذف وثيقة الملف والتفضيلات ويُسجَّل الخروج.
   * سجل الطلبات عند الكافيه يبقى لأغراض التشغيل والمحاسبة.
   */
  async deleteCustomerProfile(): Promise<{ ok: boolean }> {
    const auth = getAuth(getFirebaseApp());
    const user = auth.currentUser;
    if (!user) throw new Error("سجّل دخولك بجوجل أولاً");
    await deleteDoc(doc(getDb(), "customers", user.uid));
    await signOut(auth);
    return { ok: true };
  },

  /** طلبات الحساب المسجّل — تظهر على أي جهاز بعد الدخول. */
  async getMyAccountOrders(): Promise<{
    orders: {
      code: string;
      status: OrderStatus;
      totalHalalas: number;
      fulfillment: "pickup" | "dine_in";
      spotLabel: string;
      date: string;
      time: string;
      reservationCode: string;
      spotReleased: boolean;
      createdAt: string;
    }[];
  }> {
    const user = getAuth(getFirebaseApp()).currentUser;
    if (!user) return { orders: [] };
    const snap = await getDocs(
      query(
        collection(getDb(), "orders"),
        where("customerUid", "==", user.uid),
        orderBy("createdAt", "desc"),
      ),
    );
    return {
      orders: snap.docs.map((d) => {
        const data = d.data();
        return {
          code: String(data.code ?? ""),
          status: (data.status as OrderStatus) ?? "new",
          totalHalalas: typeof data.totalHalalas === "number" ? data.totalHalalas : 0,
          fulfillment: data.fulfillment === "dine_in" ? "dine_in" : "pickup",
          spotLabel: String(data.spotLabel ?? ""),
          date: String(data.dineInDate ?? ""),
          time: String(data.dineInTime ?? ""),
          reservationCode: String(data.reservationCode ?? ""),
          spotReleased: data.spotReleased === true,
          createdAt: tsToIso(data.createdAt),
        };
      }),
    };
  },

  /**
   * دمج طلبات هذا الجهاز في الحساب عند الدخول: يُربط الطلب فقط إن
   * كان جواله نفس جوال الحساب ولم يُربط بحساب قبل (تفرضه القواعد).
   */
  async linkDeviceOrders(args: {
    orders: { code: string; phone: string }[];
  }): Promise<{ linked: number }> {
    const user = getAuth(getFirebaseApp()).currentUser;
    if (!user) return { linked: 0 };
    let linked = 0;
    for (const saved of args.orders.slice(0, 20)) {
      const code = saved.code.trim().toUpperCase();
      const phone = normalizeSaudiPhone(saved.phone) ?? "";
      try {
        // وثيقة الحالة العامة تعطينا معرف الطلب وبصمة الجوال للتحقق
        const statusSnap = await getDoc(doc(getDb(), "orderStatus", code));
        if (!statusSnap.exists()) continue;
        const data = statusSnap.data();
        const orderId = String(data.orderId ?? "");
        const stored = String(data.phoneHash ?? "");
        if (!orderId || !stored) continue;
        if ((await phoneVerifier(code, phone)) !== stored) continue;
        await setDoc(
          doc(getDb(), "orders", orderId),
          { customerUid: user.uid, updatedAt: serverTimestamp() },
          { merge: true },
        );
        linked++;
      } catch {
        /* طلب مربوط أصلاً أو لا يخص هذا الرقم — نتجاوزه بصمت */
      }
    }
    return { linked };
  },

  /**
   * استعادة طلب من جهاز آخر برقم الطلب + الجوال: التحقق ببصمة
   * PBKDF2 المخزنة في وثيقة الحالة، دون كشف الجوال علناً.
   */
  async recoverOrder(args: { code: string; phone: string }): Promise<{
    code: string;
    status: OrderStatus;
    totalHalalas: number;
    fulfillment: "pickup" | "dine_in";
    spotLabel: string;
    date: string;
    time: string;
    reservationCode: string;
    spotReleased: boolean;
  }> {
    const code = args.code.trim().toUpperCase();
    const phone = normalizeSaudiPhone(args.phone);
    const fail = new Error("رقم الطلب أو الجوال غير صحيح — تأكد منهما وحاول مجدداً");
    if (!/^W-[A-Z0-9]{5}$/.test(code) || !phone) throw fail;
    const snap = await getDoc(doc(getDb(), "orderStatus", code));
    if (!snap.exists()) throw fail;
    const data = snap.data();
    const stored = String(data.phoneHash ?? "");
    if (!stored) {
      throw new Error("هذا الطلب أقدم من ميزة الاستعادة — كلّمنا واتساب برقم طلبك ونخدمك");
    }
    const computed = await phoneVerifier(code, phone);
    if (computed !== stored) throw fail;
    return {
      code,
      status: (data.status as OrderStatus) ?? "new",
      totalHalalas: typeof data.totalHalalas === "number" ? data.totalHalalas : 0,
      fulfillment: data.fulfillment === "dine_in" ? "dine_in" : "pickup",
      spotLabel: String(data.spotLabel ?? ""),
      date: String(data.date ?? ""),
      time: String(data.time ?? ""),
      reservationCode: String(data.reservationCode ?? ""),
      spotReleased: data.spotReleased === true,
    };
  },

  async getSpots(args: { date: string; time: string }): Promise<{ spots: Spot[] }> {
    const db = getDb();
    const [spotsSnap, holdsSnap] = await Promise.all([
      getDocs(query(collection(db, "spots"), orderBy("sortOrder", "asc"))),
      getDocs(
        query(
          collection(db, "spotHolds"),
          where("date", "==", args.date),
          where("time", "==", args.time),
        ),
      ),
    ]);
    const bookedIds = new Set(
      holdsSnap.docs.map((d) => String(d.data().spotId ?? "")).filter(Boolean),
    );
    return {
      spots: spotsSnap.docs.map((d) => toSpot(d.id, d.data(), bookedIds.has(d.id))),
    };
  },

  async getBookedTables(args: { date: string; time: string }): Promise<{ booked: number[] }> {
    const snap = await getDocs(
      query(
        collection(getDb(), "spotHolds"),
        where("date", "==", args.date),
        where("time", "==", args.time),
      ),
    );
    return {
      booked: snap.docs
        .map((d) => d.data().tableNo)
        .filter((n): n is number => typeof n === "number"),
    };
  },

  async createReservation(args: {
    customerName: string;
    phone: string;
    date: string;
    time: string;
    guests: number;
    tableNo?: number;
    spotId?: string;
    section?: "families" | "youth" | "any";
    notes: string;
  }): Promise<{ code: string }> {
    const db = getDb();
    try {
      if (args.date < todayRiyadh()) {
        throw new Error("التاريخ المختار مضى، اختر تاريخاً قادماً");
      }
      if (!timeSlots().includes(args.time)) {
        throw new Error("الوقت خارج ساعات الدوام (٦ صباحاً – ٢ فجراً)");
      }
      let spotLabel = "";
      const spotId = args.spotId ?? null;
      const tableNo = spotId ? null : (args.tableNo ?? null);
      if (spotId) {
        const snap = await getDoc(doc(db, "spots", spotId));
        if (!snap.exists() || snap.data().active !== true) {
          throw new Error("هذا المكان غير متاح للحجز، اختر مكاناً آخر");
        }
        spotLabel = String(snap.data().label ?? "");
      } else if (!tableNo) {
        throw new Error("اختر مكانك من نموذج المكان أولاً");
      }

      const holdRef = doc(db, "spotHolds", holdId(args.date, args.time, spotId, tableNo));
      if ((await getDoc(holdRef)).exists()) {
        throw new Error("هذا المكان محجوز في هذا الوقت، اختر مكاناً آخر");
      }

      for (let attempt = 0; attempt < 5; attempt++) {
        const code = makeCode("R");
        const reservationRef = doc(collection(db, "reservations"));
        const batch = writeBatch(db);
        batch.set(reservationRef, {
          code,
          customerName: args.customerName,
          phone: args.phone,
          date: args.date,
          time: args.time,
          guests: Math.max(1, Math.min(20, Math.floor(args.guests))),
          tableNo,
          spotId,
          spotLabel,
          section: args.section ?? "any",
          notes: args.notes,
          status: "pending",
          rejectReason: "",
          handledBy: "",
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        batch.set(doc(db, "reservationStatus", code), {
          code,
          reservationId: reservationRef.id,
          status: "pending",
          rejectReason: "",
          tableNo,
          spotLabel,
          date: args.date,
          time: args.time,
          spotReleased: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        // وثيقة الحجز للمكان/الوقت: وجودها يمنع أي حجز ثانٍ لنفس المكان
        batch.set(holdRef, {
          date: args.date,
          time: args.time,
          spotId,
          tableNo,
          reservationId: reservationRef.id,
          createdAt: serverTimestamp(),
        });
        try {
          await batch.commit();
          return { code };
        } catch (err) {
          // إن كان السبب أن المكان حُجز للتو من زبون آخر، نقولها صراحة
          if ((await getDoc(holdRef)).exists()) {
            throw new Error("هذا المكان محجوز في هذا الوقت، اختر مكاناً آخر");
          }
          if (attempt === 4) throw err;
        }
      }
      throw new Error("تعذّر إتمام الحجز، حاول مجدداً");
    } catch (err) {
      throw friendlyError(err, "تعذّر إتمام الحجز، حاول مجدداً");
    }
  },

  async reservationStatus(args: { code: string }): Promise<{
    found: boolean;
    status: ReservationStatus | null;
    rejectReason: string;
    tableNo: number | null;
    spotLabel: string;
    date: string;
    time: string;
    spotReleased: boolean;
  }> {
    const snap = await getDoc(
      doc(getDb(), "reservationStatus", args.code.trim().toUpperCase()),
    );
    if (!snap.exists()) {
      return { found: false, status: null, rejectReason: "", tableNo: null, spotLabel: "", date: "", time: "", spotReleased: false };
    }
    const data = snap.data();
    return {
      found: true,
      status: (data.status as ReservationStatus) ?? "pending",
      rejectReason: String(data.rejectReason ?? ""),
      tableNo: typeof data.tableNo === "number" ? data.tableNo : null,
      spotLabel: String(data.spotLabel ?? ""),
      date: String(data.date ?? ""),
      time: String(data.time ?? ""),
      spotReleased: data.spotReleased === true,
    };
  },
};
