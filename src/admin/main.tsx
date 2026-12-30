import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { isFirebaseConfigured, missingConfigKeys } from "../shared/firebase";
import { AdminView } from "./Admin";
import "../shared/theme.css";

const queryClient = new QueryClient();

function SetupNotice() {
  return (
    <main
      dir="rtl"
      className="flex min-h-screen items-center justify-center bg-[var(--bg)] px-5 text-[var(--text)]"
    >
      <div className="w-full max-w-lg rounded-[2rem] border border-[var(--border)] bg-[var(--surface)] p-7 shadow-xl">
        <p dir="ltr" className="font-brand text-center text-5xl">Welo</p>
        <h1 className="mt-4 text-center text-2xl font-bold">الإدارة غير مرتبطة بـ Firebase بعد</h1>
        <p className="mt-3 leading-8 text-[var(--dim)]">
          عبّئ ملف <code dir="ltr">.env</code> بقيم مشروع Firebase الخاص بك
          (انسخ <code dir="ltr">.env.example</code>) ثم أعد البناء والنشر.
          الخطوات كاملة في <code dir="ltr">README.md</code>.
        </p>
        <p className="mt-3 text-sm font-semibold">القيم الناقصة:</p>
        <ul dir="ltr" className="mt-1 list-disc ps-5 text-left text-sm text-[var(--dim)]">
          {missingConfigKeys.map((key) => (
            <li key={key}>{key}</li>
          ))}
        </ul>
      </div>
    </main>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      {isFirebaseConfigured ? (
        <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
          <AdminView />
        </div>
      ) : (
        <SetupNotice />
      )}
    </QueryClientProvider>
  </StrictMode>,
);
