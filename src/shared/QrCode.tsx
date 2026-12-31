/**
 * رمز QR لموقع ويلو — مولّد محلياً ومضمّن كمسار SVG ثابت.
 * يرمّز https://welo-cafe.web.app (إصدار 2، تصحيح خطأ M، 25×25 وحدة)
 * دون أي خدمة أو صورة خارجية وقت التشغيل.
 */
export const SITE_URL = "https://welo-cafe.web.app";

const QR_PATH =
  "M0 0h7v1h-7zM10 0h3v1h-3zM14 0h1v1h-1zM16 0h1v1h-1zM18 0h7v1h-7zM0 1h1v1h-1zM6 1h1v1h-1zM8 1h1v1h-1zM10 1h1v1h-1zM12 1h3v1h-3zM16 1h1v1h-1zM18 1h1v1h-1zM24 1h1v1h-1zM0 2h1v1h-1zM2 2h3v1h-3zM6 2h1v1h-1zM8 2h2v1h-2zM11 2h2v1h-2zM15 2h2v1h-2zM18 2h1v1h-1zM20 2h3v1h-3zM24 2h1v1h-1zM0 3h1v1h-1zM2 3h3v1h-3zM6 3h1v1h-1zM8 3h1v1h-1zM11 3h3v1h-3zM16 3h1v1h-1zM18 3h1v1h-1zM20 3h3v1h-3zM24 3h1v1h-1zM0 4h1v1h-1zM2 4h3v1h-3zM6 4h1v1h-1zM9 4h1v1h-1zM11 4h1v1h-1zM14 4h1v1h-1zM16 4h1v1h-1zM18 4h1v1h-1zM20 4h3v1h-3zM24 4h1v1h-1zM0 5h1v1h-1zM6 5h1v1h-1zM12 5h3v1h-3zM18 5h1v1h-1zM24 5h1v1h-1zM0 6h7v1h-7zM8 6h1v1h-1zM10 6h1v1h-1zM12 6h1v1h-1zM14 6h1v1h-1zM16 6h1v1h-1zM18 6h7v1h-7zM8 7h1v1h-1zM14 7h3v1h-3zM0 8h1v1h-1zM6 8h1v1h-1zM8 8h1v1h-1zM10 8h1v1h-1zM13 8h3v1h-3zM17 8h2v1h-2zM21 8h3v1h-3zM0 9h3v1h-3zM4 9h1v1h-1zM7 9h1v1h-1zM9 9h4v1h-4zM14 9h2v1h-2zM19 9h5v1h-5zM2 10h5v1h-5zM8 10h2v1h-2zM14 10h8v1h-8zM23 10h2v1h-2zM1 11h3v1h-3zM11 11h2v1h-2zM14 11h1v1h-1zM17 11h3v1h-3zM21 11h1v1h-1zM24 11h1v1h-1zM1 12h4v1h-4zM6 12h4v1h-4zM11 12h2v1h-2zM15 12h2v1h-2zM18 12h1v1h-1zM24 12h1v1h-1zM0 13h1v1h-1zM8 13h3v1h-3zM12 13h1v1h-1zM15 13h2v1h-2zM19 13h1v1h-1zM23 13h1v1h-1zM0 14h1v1h-1zM2 14h2v1h-2zM6 14h1v1h-1zM8 14h2v1h-2zM12 14h2v1h-2zM15 14h3v1h-3zM19 14h3v1h-3zM23 14h2v1h-2zM0 15h1v1h-1zM3 15h2v1h-2zM7 15h4v1h-4zM12 15h1v1h-1zM14 15h3v1h-3zM18 15h2v1h-2zM21 15h2v1h-2zM24 15h1v1h-1zM0 16h1v1h-1zM2 16h1v1h-1zM6 16h2v1h-2zM9 16h2v1h-2zM12 16h2v1h-2zM15 16h6v1h-6zM22 16h1v1h-1zM8 17h2v1h-2zM12 17h2v1h-2zM16 17h1v1h-1zM20 17h1v1h-1zM0 18h7v1h-7zM9 18h4v1h-4zM16 18h1v1h-1zM18 18h1v1h-1zM20 18h1v1h-1zM24 18h1v1h-1zM0 19h1v1h-1zM6 19h1v1h-1zM9 19h2v1h-2zM12 19h1v1h-1zM15 19h2v1h-2zM20 19h1v1h-1zM23 19h2v1h-2zM0 20h1v1h-1zM2 20h3v1h-3zM6 20h1v1h-1zM13 20h8v1h-8zM22 20h1v1h-1zM0 21h1v1h-1zM2 21h3v1h-3zM6 21h1v1h-1zM9 21h3v1h-3zM14 21h5v1h-5zM23 21h2v1h-2zM0 22h1v1h-1zM2 22h3v1h-3zM6 22h1v1h-1zM10 22h1v1h-1zM12 22h1v1h-1zM16 22h1v1h-1zM21 22h2v1h-2zM24 22h1v1h-1zM0 23h1v1h-1zM6 23h1v1h-1zM9 23h2v1h-2zM12 23h1v1h-1zM14 23h1v1h-1zM16 23h2v1h-2zM19 23h2v1h-2zM24 23h1v1h-1zM0 24h7v1h-7zM8 24h1v1h-1zM11 24h1v1h-1zM15 24h2v1h-2zM21 24h1v1h-1zM24 24h1v1h-1z";

/** SVG حاد بمنطقة هادئة (quiet zone) 4 وحدات وخلفية بيضاء عالية التباين. */
export function QrCodeSvg({ className }: { className?: string }) {
  return (
    <svg
      viewBox="-4 -4 33 33"
      role="img"
      aria-label={`QR — ${SITE_URL}`}
      className={className}
      shapeRendering="crispEdges"
    >
      <rect x={-4} y={-4} width={33} height={33} fill="#ffffff" />
      <path d={QR_PATH} fill="#14100d" />
    </svg>
  );
}

/** تنزيل الرمز كملف SVG مستقل جاهز للطباعة على الطاولات أو عند الكاشير. */
export function downloadQrSvg() {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4 33 33" width="1024" height="1024">` +
    `<rect x="-4" y="-4" width="33" height="33" fill="#ffffff"/>` +
    `<path d="${QR_PATH}" fill="#14100d" shape-rendering="crispEdges"/></svg>`;
  const blob = new Blob([svg], { type: "image/svg+xml" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "welo-qr.svg";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
