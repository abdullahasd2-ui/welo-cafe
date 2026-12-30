/**
 * رمز الريال السعودي الرسمي (أُطلق ٢٠ فبراير ٢٠٢٥، البنك المركزي السعودي)
 * مرسوم SVG مضمّن بمسارات الشكل الرسمي، لأن خطوط الأجهزة (خصوصاً آيفون)
 * قد لا تحتوي حرف U+20C1 بعد فتظهر مربعاً. الحجم نسبي لخط النص حوله
 * واللون يتبع لون النص (currentColor) فيعمل بالثيمين وRTL/LTR.
 */
export function RiyalSymbol({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 1124.14 1256.39"
      aria-hidden="true"
      focusable="false"
      className={className}
      style={{
        display: "inline-block",
        height: "0.92em",
        width: "auto",
        verticalAlign: "-0.1em",
        flexShrink: 0,
      }}
    >
      <path
        fill="currentColor"
        d="M699.62,1113.02h0c-20.06,44.48-33.32,92.75-38.4,143.37l424.51-90.24c20.06-44.47,33.31-92.75,38.4-143.37l-424.51,90.24Z"
      />
      <path
        fill="currentColor"
        d="M1085.73,895.8c20.06-44.47,33.32-92.75,38.4-143.37l-330.68,70.33v-135.2l292.27-62.11c20.06-44.47,33.32-92.75,38.4-143.37l-330.68,70.27V66.13c-50.67,28.45-95.67,66.32-132.25,110.99v403.35l-132.25,28.11V0c-50.67,28.44-95.67,66.32-132.25,110.99v525.69l-295.91,62.88c-20.06,44.47-33.33,92.75-38.42,143.37l334.33-71.05v170.26l-358.3,76.14c-20.06,44.47-33.32,92.75-38.4,143.37l375.04-79.7c30.53-6.35,56.77-24.4,73.83-49.24l68.78-101.97v-.02c7.14-10.55,11.3-23.27,11.3-36.97v-149.98l132.25-28.11v270.4l424.53-90.28Z"
      />
    </svg>
  );
}

/** الرقم فقط كنص (بلا عملة) من الهللات. */
export function amountText(halalas: number): string {
  const v = halalas / 100;
  return Number.isInteger(v) ? String(v) : v.toFixed(2);
}

/** سعر كامل: الرقم وبعده رمز الريال الرسمي، وقارئ الشاشة يسمع «ريال». */
export function Price({
  halalas,
  lang = "ar",
  className = "",
}: {
  halalas: number;
  lang?: "ar" | "en";
  className?: string;
}) {
  const amount = amountText(halalas);
  return (
    <span
      className={className}
      role="img"
      aria-label={lang === "ar" ? `${amount} ريال سعودي` : `${amount} Saudi riyals`}
      style={{ whiteSpace: "nowrap" }}
    >
      <span aria-hidden="true">
        {amount}
        {" "}
        <RiyalSymbol />
      </span>
    </span>
  );
}
