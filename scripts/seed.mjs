/**
 * زرع البيانات الأولية (منيو ٢١ منتجاً + ١٦ مكان حجز) عبر Firebase Admin.
 *
 * الطريقة الأسهل: زر «زرع المنيو والأماكن الأولية» داخل موقع الإدارة
 * بعد إنشاء حساب المدير — لا يحتاج أي مفاتيح.
 *
 * هذا السكربت بديل اختياري لمن يفضّل سطر الأوامر:
 *   1. Firebase Console > إعدادات المشروع > حسابات الخدمة >
 *      إنشاء مفتاح خاص جديد، واحفظه باسم service-account.json
 *      في جذر المشروع (مستثنى من Git، لا ترفعه أبداً).
 *   2. npm run seed
 * يزرع الناقص فقط ولا يكتب فوق بيانات موجودة.
 */
import { readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { cert, initializeApp } from "firebase-admin/app";
import { FieldValue, getFirestore } from "firebase-admin/firestore";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const keyPath =
  process.env.GOOGLE_APPLICATION_CREDENTIALS ?? join(root, "service-account.json");

if (!existsSync(keyPath)) {
  console.error(
    "لم أجد مفتاح حساب الخدمة. احفظه باسم service-account.json في جذر المشروع،\n" +
      "أو استخدم زر الزرع داخل موقع الإدارة (الطريقة الأسهل).",
  );
  process.exit(1);
}

const seed = JSON.parse(readFileSync(join(root, "scripts/seed-data.json"), "utf8"));
initializeApp({ credential: cert(JSON.parse(readFileSync(keyPath, "utf8"))) });
const db = getFirestore();

async function seedCollection(name, rows) {
  const existing = new Set((await db.collection(name).get()).docs.map((d) => d.id));
  const batch = db.batch();
  let added = 0;
  for (const row of rows) {
    if (existing.has(row.id)) continue;
    const { id, ...rest } = row;
    batch.set(db.collection(name).doc(id), {
      ...rest,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
    added++;
  }
  if (added > 0) await batch.commit();
  console.log(`${name}: أُضيف ${added} من ${rows.length}`);
  return added;
}

await seedCollection("menuItems", seed.menu);
await seedCollection("spots", seed.spots);
console.log("تم زرع البيانات الأولية.");
