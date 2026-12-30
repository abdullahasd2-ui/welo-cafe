import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { isFirebaseConfigured } from "../shared/firebase";
import { App } from "./App";
import "../shared/theme.css";

const queryClient = new QueryClient();

function SetupNotice() {
  return (
    <main
      dir="rtl"
      className="flex min-h-screen items-center justify-center bg-[var(--bg)] px-5 text-center text-[var(--text)]"
    >
      <div className="max-w-md">
        <p dir="ltr" className="font-brand text-6xl">Welo</p>
        <p className="mt-4 leading-8 text-[var(--dim)]">
          الموقع قيد التجهيز حالياً. كلّمنا واتساب أو اتصل بنا وسنخدمك فوراً.
        </p>
        <a
          href="tel:+966537416886"
          className="mt-6 inline-block rounded-full bg-[var(--accent)] px-7 py-3 font-bold text-[var(--on-accent)]"
        >
          اتصال بنا
        </a>
      </div>
    </main>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      {isFirebaseConfigured ? <App /> : <SetupNotice />}
    </QueryClientProvider>
  </StrictMode>,
);
