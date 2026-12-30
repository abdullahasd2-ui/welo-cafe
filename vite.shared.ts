import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";
import { defineConfig } from "vite";

/**
 * بناءان منفصلان تماماً:
 * - customer: موقع الزبائن (index.html) -> dist-customer
 * - admin: موقع الإدارة (admin.html) -> dist-admin
 * حزمة الزبائن لا تحتوي أي كود من الإدارة، وكل موقع يُنشر على
 * استضافة Firebase ودومين مستقلين.
 */
export function makeConfig(entry: "customer" | "admin") {
  return defineConfig({
    plugins: [react(), tailwindcss()],
    build: {
      outDir: entry === "customer" ? "dist-customer" : "dist-admin",
      emptyOutDir: true,
      sourcemap: false,
      rollupOptions: {
        input: resolve(
          __dirname,
          entry === "customer" ? "index.html" : "admin.html",
        ),
      },
    },
    server: {
      port: entry === "customer" ? 5173 : 5174,
    },
  });
}
