import {
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  where,
  writeBatch,
} from "firebase/firestore";
import { friendlyError, holdId, makeCode, timeSlots, todayRiyadh, tsToIso } from "./core";
import { getDb } from "./firebase";
import type { MenuItem, OrderStatus, ReservationStatus, Spot } from "./types";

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

export const api = {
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
      for (let attempt = 0; attempt < 5; attempt++) {
        const code = makeCode("W");
        const reservationCode = dineIn ? makeCode("R") : "";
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
  }> {
    const snap = await getDoc(doc(getDb(), "orderStatus", args.code.trim().toUpperCase()));
    if (!snap.exists()) {
      return {
        found: false, status: null, prepMinutes: null, rejectReason: "",
        totalHalalas: 0, updatedAt: "", fulfillment: "pickup",
        spotLabel: "", date: "", time: "",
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
  }> {
    const snap = await getDoc(
      doc(getDb(), "reservationStatus", args.code.trim().toUpperCase()),
    );
    if (!snap.exists()) {
      return { found: false, status: null, rejectReason: "", tableNo: null, spotLabel: "", date: "", time: "" };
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
    };
  },
};
