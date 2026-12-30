import { Timestamp } from "firebase/firestore";

export function makeCode(prefix: string): string {
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  let tail = "";
  const buf = new Uint8Array(5);
  crypto.getRandomValues(buf);
  for (const byte of buf) tail += chars[byte % chars.length];
  return `${prefix}-${tail}`;
}

export function timeSlots(): string[] {
  const slots: string[] = [];
  for (let h = 6; h <= 23; h++) {
    slots.push(`${String(h).padStart(2, "0")}:00`, `${String(h).padStart(2, "0")}:30`);
  }
  slots.push("00:00", "00:30", "01:00", "01:30");
  return slots;
}

export function riyadhDate(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Riyadh" }).format(date);
}

export function todayRiyadh(): string {
  return riyadhDate(new Date());
}

/** معرّف حجز المكان: وثيقة واحدة لكل مكان/وقت تمنع الحجز المزدوج. */
export function holdId(date: string, time: string, spotId: string | null, tableNo: number | null): string {
  const place = spotId ?? `table-${tableNo ?? 0}`;
  return `${date}_${time.replace(":", "")}_${place}`;
}

export function tsToIso(value: unknown): string {
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "string") return value;
  return new Date().toISOString();
}

/** رسائل عربية واضحة لأخطاء Firebase الشائعة. */
export function friendlyError(err: unknown, fallback: string): Error {
  const code =
    err && typeof err === "object" && "code" in err
      ? String((err as { code: unknown }).code)
      : "";
  const message = err instanceof Error ? err.message : "";
  if (message && /[\u0600-\u06FF]/.test(message)) return err as Error;
  switch (code) {
    case "unavailable":
      return new Error("تعذّر الاتصال، تأكد من الإنترنت وحاول مجدداً");
    case "permission-denied":
      return new Error("لا صلاحية لتنفيذ هذا الإجراء");
    default:
      return new Error(fallback);
  }
}
