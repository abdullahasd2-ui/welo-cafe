import { initializeApp, type FirebaseApp } from "firebase/app";
import { getFirestore, type Firestore } from "firebase/firestore";

/**
 * إعدادات مشروع Firebase الخاص بصاحب الموقع تأتي من ملف .env
 * (انظر .env.example وREADME). هذه القيم ليست أسراراً — حماية البيانات
 * الحقيقية في firestore.rules وتسجيل دخول الفريق — لكن لا تضع أي
 * مفتاح خدمة (service account) هنا أو في GitHub أبداً.
 */
export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY ?? "",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ?? "",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID ?? "",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ?? "",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID ?? "",
  appId: import.meta.env.VITE_FIREBASE_APP_ID ?? "",
};

export const missingConfigKeys: string[] = (
  [
    ["VITE_FIREBASE_API_KEY", firebaseConfig.apiKey],
    ["VITE_FIREBASE_AUTH_DOMAIN", firebaseConfig.authDomain],
    ["VITE_FIREBASE_PROJECT_ID", firebaseConfig.projectId],
    ["VITE_FIREBASE_APP_ID", firebaseConfig.appId],
  ] as const
)
  .filter(([, value]) => !value)
  .map(([key]) => key);

export const isFirebaseConfigured = missingConfigKeys.length === 0;

let app: FirebaseApp | null = null;
let db: Firestore | null = null;

export function getFirebaseApp(): FirebaseApp {
  if (!isFirebaseConfigured) {
    throw new Error(
      "الموقع غير مرتبط بمشروع Firebase بعد — عبّئ ملف .env كما في README ثم أعد البناء.",
    );
  }
  app ??= initializeApp(firebaseConfig);
  return app;
}

export function getDb(): Firestore {
  db ??= getFirestore(getFirebaseApp());
  return db;
}
