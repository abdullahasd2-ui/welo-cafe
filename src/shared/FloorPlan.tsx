import { useEffect, useRef, useState } from "react";
import { seatsText, spotCode } from "./types";

/**
 * نموذج هندسي تفاعلي لمكان Welo، مرسوم من صور وفيديوهات صاحب الموقع
 * (2026-12-30) وكل شيء في مكانه الأصلي:
 * - طرف البار: كاونتر مبلط على شكل L، مكان صنع القهوة بماكينة الإسبريسو
 *   والمطاحن، رفوف أكياس القهوة المضيئة على الجدار الأسود، ثلاجات ستانلس،
 *   كاشير بشاشة، واجهة عرض حلويات وصينية حمراء.
 * - الواجهة الزجاجية الطويلة والمدخل، وبار النافذة بخمسة كراسٍ معدنية.
 * - البنش الأسود الطويل بست وسائد وخمسة مقاعد دائرية وأربع طاولات معدنية.
 * - أربع جلسات كنب داكن بمخدات كريمية (تصحيح صاحب الموقع 2026-12-30:
 *   لا توجد طاولة جماعية)، كل جلسة خمسة مقاعد: كنب ثلاثي + كرسيا بيج
 *   + طاولة معدنية. جلستان على جدار الستانلس وجلستان في الوسط.
 * - ثلاث كراسٍ زيتونية منحنية، كنب كريمي طويل وخلفي، شيزلونج رمادي،
 *   ركن رفوف مضيء بطاولة وأربعة كراسٍ بيضاء، أعمدة ونباتات وصبار.
 * الأرضية بلاط داكن بملمسه الحقيقي. الزبون يدوّر ويقرّب ويضغط على
 * الكنب أو الكرسي أو الطاولة نفسه فيختاره، وكل مكان مرقّم W1…W17 مع سعته.
 */

export type PlanSpot = {
  id: string;
  key: string;
  label: string;
  kind: "sofa" | "table" | "chair" | "counter";
  capacity: number;
  active: boolean;
  booked: boolean;
};

type Box = {
  x: number; y: number; z: number;
  w: number; d: number; h: number;
  color: string;
  spotKey?: string;
  round?: boolean;
  alpha?: number;
  /** واجهة مبلطة: خطوط شبكية على الجوانب (الكاونتر) */
  tileFront?: boolean;
  /** مضيء: رفوف/مصابيح لا تُظلَّل */
  glow?: boolean;
  noStroke?: boolean;
  /** جدار محيطي/خلفية: يُخفَّض ويُشفَّف حين يكون بين الكاميرا والداخل */
  side?: "S" | "N" | "W" | "E";
};

const C = {
  wall: "#ece9e2", wallSide: "#ddd9d0", blackWall: "#1d1d20", glass: "#a8c4cf",
  column: "#f4f1ea", darkSofa: "#33352f", darkSofaTop: "#41433c",
  pillow: "#efe6d4", beige: "#a79c8d", beigeTop: "#bab0a0",
  olive: "#4c4f33", oliveTop: "#5a5d3d", black: "#26262a", blackTop: "#37373c",
  cream: "#e3dac8", creamTop: "#f0e8d8", gray: "#747476", grayTop: "#868688",
  metal: "#a7abad", metalDark: "#4c4e51", steel: "#9fa3a6", steelDark: "#6d7174",
  plant: "#45663a", plantLight: "#5d8149", cactus: "#4a7345", pot: "#35312c",
  yellow: "#e3b93a", red: "#b3232a", brass: "#b08d4f", white: "#f4f1ea",
  bag: "#e9e4d8", curtain: "#e5ddcb",
};

const FLOOR_TILES = ["#37302a", "#3a332c", "#352e28", "#3d362f", "#38312b"];

function sofa(
  boxes: Box[], x: number, y: number, w: number, rot: 0 | 90 | 180 | 270,
  color: string, top: string, spotKey?: string,
  opts: { pillows?: number; pillowColor?: string; seats?: number } = {},
) {
  const horiz = rot === 0 || rot === 180;
  const bw = horiz ? w : 1.05;
  const bd = horiz ? 1.05 : w;
  boxes.push({ x, y, z: 0.1, w: bw, d: bd, h: 0.4, color, spotKey });
  const backOff = 0.4;
  if (rot === 0) boxes.push({ x, y: y - backOff, z: 0.1, w: bw, d: 0.26, h: 0.82, color, spotKey });
  if (rot === 180) boxes.push({ x, y: y + backOff, z: 0.1, w: bw, d: 0.26, h: 0.82, color, spotKey });
  if (rot === 90) boxes.push({ x: x - backOff, y, z: 0.1, w: 0.26, d: bd, h: 0.82, color, spotKey });
  if (rot === 270) boxes.push({ x: x + backOff, y, z: 0.1, w: 0.26, d: bd, h: 0.82, color, spotKey });
  if (horiz) {
    boxes.push({ x: x - w / 2 + 0.14, y, z: 0.1, w: 0.28, d: 1.0, h: 0.66, color, spotKey, round: true });
    boxes.push({ x: x + w / 2 - 0.14, y, z: 0.1, w: 0.28, d: 1.0, h: 0.66, color, spotKey, round: true });
  } else {
    boxes.push({ x, y: y - w / 2 + 0.14, z: 0.1, w: 1.0, d: 0.28, h: 0.66, color, spotKey, round: true });
    boxes.push({ x, y: y + w / 2 - 0.14, z: 0.1, w: 1.0, d: 0.28, h: 0.66, color, spotKey, round: true });
  }
  const seats = opts.seats ?? Math.max(2, Math.round(w / 0.95));
  for (let i = 0; i < seats; i++) {
    const t = seats === 1 ? 0 : i / (seats - 1) - 0.5;
    const cx = horiz ? x + t * (w - 0.75) : x + (rot === 90 ? 0.09 : -0.09);
    const cy = horiz ? y + (rot === 0 ? 0.09 : -0.09) : y + t * (w - 0.75);
    boxes.push({ x: cx, y: cy, z: 0.5, w: horiz ? 0.8 : 0.7, d: horiz ? 0.7 : 0.8, h: 0.14, color: top, spotKey });
    // وسائد ظهر منتفخة
    const bx = horiz ? cx : x + (rot === 90 ? -0.3 : 0.3);
    const by = horiz ? y + (rot === 0 ? -0.3 : 0.3) : cy;
    boxes.push({ x: bx, y: by, z: 0.6, w: horiz ? 0.78 : 0.24, d: horiz ? 0.24 : 0.78, h: 0.44, color: top, spotKey, round: true });
  }
  const pillows = opts.pillows ?? 0;
  for (let i = 0; i < pillows; i++) {
    const t = pillows === 1 ? 0 : i / (pillows - 1) - 0.5;
    const px = horiz ? x + t * (w - 1.1) : x + (rot === 90 ? -0.22 : 0.22);
    const py = horiz ? y + (rot === 0 ? -0.24 : 0.24) : y + t * (w - 1.1);
    boxes.push({ x: px, y: py, z: 0.62, w: 0.46, d: 0.46, h: 0.46, color: opts.pillowColor ?? C.pillow, spotKey, round: true });
  }
}

/** كرسي بيج قماشي بظهر برميلي منحني كما في الصور */
function beigeArmchair(boxes: Box[], x: number, y: number, rot: 0 | 90 | 180 | 270, spotKey?: string) {
  boxes.push({ x, y, z: 0.08, w: 0.95, d: 0.95, h: 0.42, color: C.beige, spotKey, round: true });
  boxes.push({ x, y, z: 0.5, w: 0.72, d: 0.72, h: 0.13, color: C.beigeTop, spotKey, round: true });
  // ظهر منحني من قطع متدرجة حول الجهة الخلفية
  const backAngle = rot === 0 ? -Math.PI / 2 : rot === 180 ? Math.PI / 2 : rot === 90 ? Math.PI : 0;
  for (let i = -2; i <= 2; i++) {
    const a = backAngle + i * 0.42;
    boxes.push({
      x: x + Math.cos(a) * 0.42, y: y + Math.sin(a) * 0.42, z: 0.08,
      w: 0.34, d: 0.34, h: 0.8 - Math.abs(i) * 0.05, color: C.beige, spotKey, round: true,
    });
  }
}

/** كرسي زيتوني منحني بظهر مقوّس */
function oliveChair(boxes: Box[], x: number, y: number, spotKey?: string) {
  boxes.push({ x, y, z: 0.06, w: 0.85, d: 0.85, h: 0.44, color: C.olive, spotKey, round: true });
  boxes.push({ x, y, z: 0.5, w: 0.66, d: 0.64, h: 0.1, color: C.oliveTop, spotKey, round: true });
  for (let i = -1; i <= 1; i++) {
    const a = -Math.PI / 2 + i * 0.55;
    boxes.push({
      x: x + Math.cos(a) * 0.4, y: y + Math.sin(a) * 0.4, z: 0.06,
      w: 0.36, d: 0.36, h: 0.92 - Math.abs(i) * 0.12, color: C.olive, spotKey, round: true,
    });
  }
}

/** كرسي معدني شبكي لبار النافذة */
function windowChair(boxes: Box[], x: number, y: number, spotKey: string) {
  boxes.push({ x, y, z: 0.66, w: 0.54, d: 0.5, h: 0.07, color: C.black, spotKey });
  // ظهر شبكي: إطار وقضبان
  boxes.push({ x: x - 0.27, y, z: 0.66, w: 0.05, d: 0.54, h: 0.58, color: C.metalDark, spotKey });
  for (let i = 0; i < 4; i++) {
    boxes.push({ x: x - 0.27, y: y - 0.2 + i * 0.13, z: 0.72, w: 0.03, d: 0.035, h: 0.48, color: C.metal, spotKey, noStroke: true });
  }
  boxes.push({ x: x - 0.2, y: y - 0.22, z: 0, w: 0.05, d: 0.05, h: 0.66, color: C.metal, spotKey });
  boxes.push({ x: x - 0.2, y: y + 0.22, z: 0, w: 0.05, d: 0.05, h: 0.66, color: C.metal, spotKey });
  boxes.push({ x: x + 0.22, y: y - 0.22, z: 0, w: 0.05, d: 0.05, h: 0.66, color: C.metal, spotKey });
  boxes.push({ x: x + 0.22, y: y + 0.22, z: 0, w: 0.05, d: 0.05, h: 0.66, color: C.metal, spotKey });
  boxes.push({ x, y: y - 0.22, z: 0.02, w: 0.5, d: 0.04, h: 0.04, color: C.metal, spotKey, noStroke: true });
  boxes.push({ x, y: y + 0.22, z: 0.02, w: 0.5, d: 0.04, h: 0.04, color: C.metal, spotKey, noStroke: true });
}

function metalTable(boxes: Box[], x: number, y: number, w: number, d: number, spotKey?: string) {
  boxes.push({ x, y, z: 0, w: w * 0.86, d: d * 0.86, h: 0.46, color: C.metalDark, spotKey });
  boxes.push({ x, y, z: 0.46, w, d, h: 0.06, color: C.metal, spotKey });
}

function cubeTable(boxes: Box[], x: number, y: number, spotKey?: string) {
  boxes.push({ x, y, z: 0, w: 0.85, d: 0.85, h: 0.62, color: C.black, spotKey });
  boxes.push({ x, y, z: 0.62, w: 0.88, d: 0.88, h: 0.05, color: C.metalDark, spotKey });
}

function stool(boxes: Box[], x: number, y: number, spotKey?: string) {
  boxes.push({ x, y, z: 0, w: 0.54, d: 0.54, h: 0.46, color: "#3f3a34", spotKey, round: true });
  boxes.push({ x, y, z: 0.46, w: 0.58, d: 0.58, h: 0.11, color: C.creamTop, spotKey, round: true });
}

function lamp(boxes: Box[], x: number, y: number, z: number) {
  boxes.push({ x, y, z, w: 0.2, d: 0.2, h: 0.03, color: C.brass, round: true });
  boxes.push({ x, y, z: z + 0.03, w: 0.035, d: 0.035, h: 0.3, color: C.brass, noStroke: true });
  boxes.push({ x, y, z: z + 0.33, w: 0.3, d: 0.3, h: 0.1, color: C.brass, round: true, glow: true });
}

function flowerVase(boxes: Box[], x: number, y: number, z: number, vase = C.yellow) {
  boxes.push({ x, y, z, w: 0.22, d: 0.22, h: 0.3, color: vase, round: true });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    boxes.push({
      x: x + Math.cos(a) * 0.11, y: y + Math.sin(a) * 0.11, z: z + 0.34,
      w: 0.13, d: 0.13, h: 0.13, color: C.yellow, round: true, glow: true, noStroke: true,
    });
  }
}

function plant(boxes: Box[], x: number, y: number, kind: "cactus" | "leafy" | "snake" | "barrel" = "leafy") {
  boxes.push({ x, y, z: 0, w: 0.58, d: 0.58, h: 0.62, color: kind === "snake" ? C.steelDark : C.pot, round: true });
  if (kind === "cactus") {
    boxes.push({ x, y, z: 0.62, w: 0.3, d: 0.3, h: 1.35, color: C.cactus, round: true });
    boxes.push({ x: x + 0.28, y, z: 1.15, w: 0.17, d: 0.17, h: 0.6, color: C.cactus, round: true });
    boxes.push({ x: x - 0.26, y: y + 0.1, z: 1.35, w: 0.15, d: 0.15, h: 0.45, color: C.cactus, round: true });
  } else if (kind === "barrel") {
    boxes.push({ x, y, z: 0.62, w: 0.62, d: 0.62, h: 0.55, color: "#5d7248", round: true });
  } else if (kind === "snake") {
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      boxes.push({
        x: x + Math.cos(a) * 0.14, y: y + Math.sin(a) * 0.14, z: 0.62,
        w: 0.09, d: 0.09, h: 0.7 + (i % 3) * 0.22, color: i % 2 ? C.plant : C.plantLight, round: true, noStroke: true,
      });
    }
  } else {
    boxes.push({ x, y, z: 0.62, w: 0.12, d: 0.12, h: 0.7, color: "#4a3b2c", round: true });
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      boxes.push({
        x: x + Math.cos(a) * 0.26, y: y + Math.sin(a) * 0.26, z: 1.15 + (i % 3) * 0.18,
        w: 0.34, d: 0.34, h: 0.5, color: i % 2 ? C.plant : C.plantLight, round: true, noStroke: true,
      });
    }
  }
}

/** رف أكياس قهوة مضيء على الجدار الأسود */
function litBagShelf(boxes: Box[], x: number, y: number, w: number) {
  boxes.push({ x, y, z: 1.55, w, d: 0.34, h: 1.25, color: "#2c2c30", side: "S" });
  boxes.push({ x, y: y + 0.1, z: 1.62, w: w - 0.16, d: 0.2, h: 1.1, color: "#f7ead0", glow: true, noStroke: true, side: "S" });
  for (let row = 0; row < 2; row++) {
    const z = 1.78 + row * 0.52;
    boxes.push({ x, y: y + 0.14, z: z - 0.05, w: w - 0.2, d: 0.24, h: 0.04, color: C.steel, side: "S" });
    const bags = Math.floor(w / 0.42);
    for (let i = 0; i < bags; i++) {
      const bx = x - w / 2 + 0.32 + i * 0.42;
      boxes.push({ x: bx, y: y + 0.14, z, w: 0.3, d: 0.18, h: 0.4, color: C.bag, side: "S" });
      boxes.push({ x: bx, y: y + 0.24, z: z + 0.16, w: 0.14, d: 0.02, h: 0.12, color: C.black, noStroke: true, side: "S" });
    }
  }
}

function buildScene(): Box[] {
  const b: Box[] = [];

  /* ===== الجدران ===== */
  // جدار البار الأسود (طرف y=0)
  b.push({ x: 12.5, y: -0.18, z: 0, w: 11.4, d: 0.36, h: 3.3, color: C.blackWall, side: "S" });
  b.push({ x: 3.4, y: -0.18, z: 0, w: 6.8, d: 0.36, h: 3.3, color: C.wall, side: "S" });
  // الجدار الغربي: ستانلس المطبخ ثم أبيض
  b.push({ x: -0.18, y: 5.6, z: 0, w: 0.36, d: 11.2, h: 2.7, color: C.steel, side: "W" });
  for (let i = 0; i < 6; i++) {
    b.push({ x: 0.02, y: 1.1 + i * 1.8, z: 0, w: 0.04, d: 0.05, h: 2.7, color: C.steelDark, noStroke: true, side: "W" });
  }
  // باب المطبخ الستانلس
  b.push({ x: 0.04, y: 1.7, z: 0, w: 0.08, d: 1.15, h: 2.25, color: "#b4b8ba", side: "W" });
  b.push({ x: 0.1, y: 2.18, z: 1.0, w: 0.05, d: 0.06, h: 0.5, color: C.metalDark, noStroke: true, side: "W" });
  // إضاءة جدارية فوق الستانلس
  for (const y of [3.6, 7.4]) {
    b.push({ x: 0.12, y, z: 2.42, w: 0.14, d: 1.5, h: 0.16, color: "#fff3d6", glow: true, noStroke: true, side: "W" });
  }
  b.push({ x: -0.18, y: 18.6, z: 0, w: 0.36, d: 14.8, h: 3.1, color: C.wall, side: "W" });
  // جدار الطرف الخلفي: أسود خلف الكنب الكريمي + ركن الرفوف
  b.push({ x: 4.6, y: 26.18, z: 0, w: 9.2, d: 0.36, h: 1.45, color: C.blackWall, side: "N" });
  b.push({ x: 4.6, y: 26.18, z: 1.45, w: 9.2, d: 0.36, h: 1.75, color: C.wall, side: "N" });
  b.push({ x: 13.9, y: 26.18, z: 0, w: 8.6, d: 0.36, h: 3.2, color: C.blackWall, side: "N" });
  // شبكة صور على الجدار الخلفي
  b.push({ x: 10.2, y: 25.96, z: 1.5, w: 1.9, d: 0.06, h: 1.15, color: "#cfc8b8", noStroke: true, side: "N" });
  for (let i = 0; i < 6; i++) {
    b.push({
      x: 9.65 + (i % 3) * 0.55, y: 25.92, z: 1.68 + Math.floor(i / 3) * 0.55,
      w: 0.36, d: 0.04, h: 0.42, color: i % 2 ? "#8a7a63" : "#5c564c", noStroke: true, side: "N",
    });
  }

  /* ===== الواجهة الزجاجية والمدخل (x=18) ===== */
  for (let i = 0; i < 10; i++) {
    const y = 1.3 + i * 2.6;
    const isDoor = y > 2.6 && y < 6.8;
    b.push({ x: 18, y, z: 0, w: 0.09, d: 2.44, h: isDoor ? 2.45 : 3.15, color: C.glass, alpha: 0.18, noStroke: true, side: "E" });
    b.push({ x: 18, y: y - 1.28, z: 0, w: 0.16, d: 0.12, h: 3.25, color: C.black, side: "E" });
    b.push({ x: 18, y, z: 1.55, w: 0.12, d: 2.44, h: 0.09, color: C.black, noStroke: true, side: "E" });
  }
  b.push({ x: 18, y: 13, z: 3.18, w: 0.16, d: 26, h: 0.16, color: C.black, side: "E" });
  // أبواب المدخل الزجاجية بمقابض
  b.push({ x: 18, y: 4.7, z: 2.45, w: 0.14, d: 3.6, h: 0.12, color: C.black, side: "E" });
  b.push({ x: 17.9, y: 4.45, z: 0.85, w: 0.06, d: 0.07, h: 0.85, color: C.metal, noStroke: true });
  b.push({ x: 17.9, y: 4.95, z: 0.85, w: 0.06, d: 0.07, h: 0.85, color: C.metal, noStroke: true });

  // سجادة مدخل داكنة توضح مكان الدخول
  b.push({ x: 16.9, y: 4.7, z: 0.01, w: 1.9, d: 3.0, h: 0.03, color: "#211d19", noStroke: true });
  b.push({ x: 16.9, y: 4.7, z: 0.04, w: 1.7, d: 2.8, h: 0.01, color: "#2c2620", noStroke: true });

  /* ===== أعمدة بيضاء ===== */
  for (const y of [4.2, 9.8, 15.4, 21]) {
    b.push({ x: 8.4, y, z: 0, w: 0.68, d: 0.68, h: 3.3, color: C.column });
  }
  for (const y of [7.2, 13.2, 19.2]) {
    b.push({ x: 17.62, y, z: 0, w: 0.6, d: 0.6, h: 3.3, color: C.column });
  }
  // رف صغير على عمود بمزهرية حمراء ومعطرات
  b.push({ x: 8.4, y: 9.35, z: 1.62, w: 0.95, d: 0.3, h: 0.05, color: C.metalDark });
  b.push({ x: 8.15, y: 9.35, z: 1.67, w: 0.24, d: 0.24, h: 0.3, color: C.red, round: true });
  b.push({ x: 8.62, y: 9.35, z: 1.67, w: 0.14, d: 0.14, h: 0.24, color: C.black, round: true });

  /* ===== البار ومكان صنع القهوة ===== */
  litBagShelf(b, 12.6, 0.28, 4.6);
  litBagShelf(b, 16.3, 0.28, 2.2);
  // ثلاجات ستانلس
  for (const x of [7.6, 8.85]) {
    b.push({ x, y: 0.75, z: 0, w: 1.15, d: 1.1, h: 2.15, color: C.steel });
    b.push({ x: x + 0.42, y: 1.34, z: 0.8, w: 0.06, d: 0.06, h: 0.9, color: C.metalDark, noStroke: true });
  }
  // كاونتر خلفي (محطة التحضير)
  b.push({ x: 13.2, y: 0.95, z: 0, w: 8.6, d: 0.95, h: 1.02, color: "#333338", tileFront: true });
  b.push({ x: 13.2, y: 0.95, z: 1.02, w: 8.75, d: 1.08, h: 0.07, color: C.metalDark });
  // ماكينة إسبريسو
  b.push({ x: 14.3, y: 0.95, z: 1.09, w: 1.7, d: 0.72, h: 0.52, color: "#1e1e22" });
  b.push({ x: 14.3, y: 0.95, z: 1.61, w: 1.6, d: 0.62, h: 0.08, color: C.steel });
  for (const gx of [13.85, 14.3, 14.75]) {
    b.push({ x: gx, y: 1.34, z: 1.28, w: 0.2, d: 0.14, h: 0.16, color: C.steel });
    b.push({ x: gx, y: 1.42, z: 1.12, w: 0.13, d: 0.13, h: 0.12, color: C.white, round: true });
    b.push({ x: gx, y: 1.33, z: 1.52, w: 0.07, d: 0.03, h: 0.05, color: "#e33", glow: true, noStroke: true });
  }
  // مطاحن قهوة
  for (const gx of [11.7, 12.45]) {
    b.push({ x: gx, y: 0.9, z: 1.09, w: 0.42, d: 0.5, h: 0.55, color: "#242428" });
    b.push({ x: gx, y: 0.9, z: 1.64, w: 0.4, d: 0.4, h: 0.34, color: "#3a2c20", round: true });
  }
  // أكواب مكدسة وأكياس على الكاونتر الخلفي
  for (let i = 0; i < 3; i++) {
    b.push({ x: 16.1 + i * 0.34, y: 0.85, z: 1.09, w: 0.26, d: 0.26, h: 0.42, color: C.white, round: true });
  }
  b.push({ x: 10.3, y: 0.95, z: 1.09, w: 0.55, d: 0.4, h: 0.5, color: C.bag });
  // كاونتر أمامي مبلط (واجهة البار)
  b.push({ x: 13.2, y: 2.75, z: 0, w: 8.6, d: 1.0, h: 1.1, color: "#2e2e33", tileFront: true });
  b.push({ x: 13.2, y: 2.75, z: 1.1, w: 8.8, d: 1.18, h: 0.08, color: "#17171a" });
  // واجهة عرض الحلويات الزجاجية
  b.push({ x: 10.6, y: 2.75, z: 1.18, w: 1.9, d: 0.8, h: 0.5, color: C.glass, alpha: 0.182, noStroke: true });
  for (let i = 0; i < 4; i++) {
    b.push({ x: 10.0 + i * 0.42, y: 2.75, z: 1.2, w: 0.34, d: 0.5, h: 0.14, color: i % 2 ? "#c9a06a" : "#8a5a38", round: true });
  }
  // صينية حمراء بأكواب + أطباق بيضاء
  b.push({ x: 14.6, y: 2.8, z: 1.18, w: 1.15, d: 0.7, h: 0.04, color: C.red });
  for (let i = 0; i < 3; i++) {
    b.push({ x: 14.3 + i * 0.32, y: 2.8, z: 1.22, w: 0.2, d: 0.2, h: 0.16, color: C.black, round: true });
  }
  for (let i = 0; i < 3; i++) {
    b.push({ x: 15.9, y: 2.55 + i * 0.05, z: 1.18 + i * 0.07, w: 0.62, d: 0.62, h: 0.06, color: C.white, round: true });
  }
  // كاشير بشاشة + مزهرية صفراء على طرف الكاونتر
  b.push({ x: 16.95, y: 2.6, z: 1.18, w: 0.62, d: 0.45, h: 0.06, color: "#101014" });
  b.push({ x: 16.95, y: 2.6, z: 1.25, w: 0.54, d: 0.38, h: 0.02, color: "#bcd6e8", glow: true, noStroke: true });
  flowerVase(b, 17.35, 3.05, 1.18, "#8a8d90");
  // رف أكواب فوق محطة التحضير
  b.push({ x: 13.2, y: 0.4, z: 2.95, w: 6.4, d: 0.4, h: 0.06, color: C.metalDark });
  for (let i = 0; i < 8; i++) {
    b.push({ x: 10.6 + i * 0.72, y: 0.4, z: 3.01, w: 0.3, d: 0.3, h: 0.32, color: i % 2 ? C.black : C.white, round: true });
  }

  /* ===== أربع جلسات كنب داكن، كل جلسة ٥ مقاعد: كنب ثلاثي + كرسيا بيج ===== */
  const clusters: [string, number, number][] = [
    ["dark-sofa-1", 4.4, 3.7], ["dark-sofa-2", 9.2, 3.7],
    ["dark-sofa-3", 15.1, 3.3], ["dark-sofa-4", 18.4, 3.3],
  ];
  for (const [key, y, sofaLen] of clusters) {
    sofa(b, 1.15, y, sofaLen, 90, C.darkSofa, C.darkSofaTop, key, { pillows: 2, seats: 3 });
    metalTable(b, 3.0, y, 1.05, 1.85, key);
    beigeArmchair(b, 4.75, y - 1.05, 270, key);
    beigeArmchair(b, 4.75, y + 1.05, 270, key);
    lamp(b, 1.5, y + sofaLen / 2 + 0.3, 0.62);
    b.push({ x: 1.5, y: y + sofaLen / 2 + 0.3, z: 0, w: 0.55, d: 0.55, h: 0.62, color: C.black });
  }
  // وحدات سوداء مبلطة بمصباح ومزهرية بين الجلسات
  for (const y of [6.8, 12.2]) {
    b.push({ x: 6.9, y, z: 0, w: 1.15, d: 0.95, h: 1.02, color: "#232327", tileFront: true });
    lamp(b, 6.65, y - 0.18, 1.02);
    flowerVase(b, 7.2, y + 0.22, 1.02, "#7d7f82");
    b.push({ x: 6.9, y: y + 0.28, z: 1.02, w: 0.42, d: 0.3, h: 0.05, color: C.red });
  }

  /* ===== بار النافذة: ٥ كراسٍ معدنية ===== */
  b.push({ x: 17.42, y: 15.2, z: 1.0, w: 0.58, d: 10.6, h: 0.07, color: C.blackTop });
  b.push({ x: 17.62, y: 15.2, z: 0, w: 0.2, d: 10.6, h: 1.0, color: C.black });
  const windowY = [11.2, 13.2, 15.2, 17.2, 19.2];
  windowY.forEach((y, i) => {
    windowChair(b, 16.55, y, `window-${i + 1}`);
    if (i % 2 === 0) flowerVase(b, 17.42, y + 0.85, 1.07, "#7d7f82");
    else lamp(b, 17.42, y + 0.85, 1.07);
  });
  // كراسٍ سوداء مكدسة وصبار برميلي قرب المدخل
  b.push({ x: 16.9, y: 7.9, z: 0, w: 0.6, d: 0.55, h: 0.95, color: "#17171a" });
  b.push({ x: 16.9, y: 7.9, z: 0.95, w: 0.56, d: 0.5, h: 0.12, color: "#232327" });
  plant(b, 16.85, 6.9, "barrel");

  /* ===== البنش الأسود الطويل: ٦ وسائد + ٥ مقاعد + ٤ طاولات ===== */
  const benchSections: [string, number][] = [["bench-1", 11.4], ["bench-2", 15.0], ["bench-3", 18.6]];
  for (const [key, cy] of benchSections) {
    b.push({ x: 12.95, y: cy, z: 0.08, w: 1.1, d: 3.55, h: 0.42, color: C.black, spotKey: key });
    for (let i = 0; i < 2; i++) {
      const y = cy - 0.9 + i * 1.8;
      b.push({ x: 13.12, y, z: 0.5, w: 0.78, d: 1.68, h: 0.13, color: C.blackTop, spotKey: key });
      b.push({ x: 12.55, y, z: 0.08, w: 0.34, d: 1.68, h: 0.88, color: C.darkSofa, spotKey: key, round: true });
    }
  }
  const benchStools: [number, string][] = [[10.6, "bench-1"], [12.9, "bench-1"], [15.2, "bench-2"], [17.5, "bench-3"], [19.8, "bench-3"]];
  for (const [y, key] of benchStools) stool(b, 14.55, y, key);
  const benchTables: [number, string][] = [[11.75, "bench-1"], [14.05, "bench-2"], [16.35, "bench-2"], [18.65, "bench-3"]];
  for (const [y, key] of benchTables) metalTable(b, 14.55, y, 0.78, 0.78, key);

  /* ===== كراسٍ زيتونية منحنية ×٣ ===== */
  oliveChair(b, 7.7, 14.3, "olive-chairs");
  oliveChair(b, 8.9, 16.2, "olive-chairs");
  oliveChair(b, 7.7, 18.1, "olive-chairs");
  cubeTable(b, 8.35, 15.25, "olive-chairs");
  cubeTable(b, 8.35, 17.15, "olive-chairs");

  /* ===== الكنب الكريمي والشيزلونج ===== */
  sofa(b, 1.15, 22.6, 5.2, 90, C.cream, C.creamTop, "cream-sofa", { pillows: 2, pillowColor: C.black, seats: 4 });
  sofa(b, 4.7, 25.35, 4.8, 180, C.cream, C.creamTop, "cream-sofa", { pillows: 2, pillowColor: C.black, seats: 3 });
  metalTable(b, 3.1, 23.6, 1.0, 1.0, "cream-sofa");
  stool(b, 4.7, 23.6, "cream-sofa");
  sofa(b, 8.7, 25.3, 2.9, 180, C.gray, C.grayTop, "chaise", { pillows: 2, pillowColor: "#5c5c5e", seats: 2 });
  b.push({ x: 8.7, y: 23.75, z: 0.1, w: 1.85, d: 1.25, h: 0.42, color: C.gray, spotKey: "chaise" });
  b.push({ x: 8.7, y: 23.75, z: 0.52, w: 1.7, d: 1.1, h: 0.13, color: C.grayTop, spotKey: "chaise" });
  // كرسيا بيج أمام الكنب الكريمي
  beigeArmchair(b, 3.6, 20.9, 180, "beige-chairs");
  beigeArmchair(b, 5.9, 20.9, 180, "beige-chairs");
  cubeTable(b, 4.75, 20.9, "beige-chairs");

  /* ===== ركن الرفوف المضيء وطاولته ×٤ ===== */
  b.push({ x: 14.5, y: 25.55, z: 0.9, w: 4.6, d: 0.5, h: 1.7, color: "#232327", side: "N" });
  b.push({ x: 14.5, y: 25.42, z: 1.0, w: 4.3, d: 0.3, h: 1.5, color: "#f3e5c8", glow: true, noStroke: true, side: "N" });
  for (let row = 0; row < 3; row++) {
    const z = 1.12 + row * 0.5;
    b.push({ x: 14.5, y: 25.38, z: z - 0.04, w: 4.3, d: 0.34, h: 0.04, color: C.metalDark, side: "N" });
    for (let i = 0; i < 7; i++) {
      b.push({
        x: 12.75 + i * 0.58, y: 25.36, z, w: 0.34, d: 0.24, h: 0.4,
        color: i % 3 === 0 ? C.red : i % 3 === 1 ? C.bag : "#7a6a52", side: "N",
      });
    }
  }
  b.push({ x: 11.95, y: 25.5, z: 0.9, w: 0.55, d: 0.42, h: 1.7, color: C.curtain, side: "N" });
  b.push({ x: 17.05, y: 25.5, z: 0.9, w: 0.55, d: 0.42, h: 1.7, color: C.curtain, side: "N" });
  b.push({ x: 14.5, y: 25.55, z: 0, w: 4.6, d: 0.55, h: 0.9, color: C.black, tileFront: true, side: "N" });
  b.push({ x: 14.5, y: 23.1, z: 0.72, w: 2.5, d: 1.7, h: 0.09, color: C.blackTop, spotKey: "retail-table" });
  b.push({ x: 14.5, y: 23.1, z: 0, w: 2.25, d: 1.45, h: 0.72, color: C.black, spotKey: "retail-table" });
  for (const [cx, cy] of [[13.55, 21.95], [15.45, 21.95], [13.55, 24.25], [15.45, 24.25]] as const) {
    b.push({ x: cx, y: cy, z: 0.06, w: 0.72, d: 0.72, h: 0.42, color: C.cream, spotKey: "retail-table", round: true });
    b.push({ x: cx, y: cy + (cy < 23.1 ? -0.34 : 0.34), z: 0.06, w: 0.66, d: 0.2, h: 0.8, color: C.creamTop, spotKey: "retail-table", round: true });
  }


  flowerVase(b, 14.5, 23.1, 0.81);
  lamp(b, 13.8, 23.1, 0.81);

  /* ===== نباتات وصبار ===== */
  plant(b, 9.35, 9.8, "cactus");
  plant(b, 7.55, 12.4, "snake");
  plant(b, 0.85, 12.55, "leafy");
  plant(b, 10.9, 24.9, "leafy");
  plant(b, 6.3, 24.2, "leafy");
  plant(b, 11.6, 4.2, "snake");

  /* ===== الجلسات الخارجية: مفتوحة للجميع دون حجز ===== */
  for (const oy of [6, 11.5, 17]) {
    b.push({ x: 19.9, y: oy, z: 0.66, w: 1.05, d: 1.05, h: 0.06, color: C.metalDark, round: true });
    b.push({ x: 19.9, y: oy, z: 0, w: 0.14, d: 0.14, h: 0.66, color: C.black });
    for (const [cx, cy] of [[19.0, oy], [20.8, oy], [19.9, oy - 0.95], [19.9, oy + 0.95]] as const) {
      b.push({ x: cx, y: cy, z: 0.45, w: 0.52, d: 0.5, h: 0.06, color: C.black });
      b.push({ x: cx, y: cy, z: 0, w: 0.46, d: 0.44, h: 0.45, color: "#3c3c40" });
    }
  }
  plant(b, 20.9, 3.4, "barrel");
  plant(b, 20.9, 20.5, "leafy");
  plant(b, 19.0, 21.8, "snake");
  return b;
}

const SCENE = buildScene();

/** مواضع دبابيس الأماكن وسعتها الظاهرة */
const PIN_POS: Record<string, { x: number; y: number; z: number }> = {
  "window-1": { x: 16.55, y: 11.2, z: 1.35 },
  "window-2": { x: 16.55, y: 13.2, z: 1.35 },
  "window-3": { x: 16.55, y: 15.2, z: 1.35 },
  "window-4": { x: 16.55, y: 17.2, z: 1.35 },
  "window-5": { x: 16.55, y: 19.2, z: 1.35 },
  "bench-1": { x: 13.6, y: 11.4, z: 1.15 },
  "bench-2": { x: 13.6, y: 15.0, z: 1.15 },
  "bench-3": { x: 13.6, y: 18.6, z: 1.15 },
  "dark-sofa-1": { x: 3.1, y: 4.4, z: 1.3 },
  "dark-sofa-2": { x: 3.1, y: 9.2, z: 1.3 },
  "dark-sofa-3": { x: 3.1, y: 15.1, z: 1.3 },
  "dark-sofa-4": { x: 3.1, y: 18.4, z: 1.3 },
  "beige-chairs": { x: 4.75, y: 20.9, z: 1.2 },
  "olive-chairs": { x: 8.35, y: 16.2, z: 1.25 },
  "cream-sofa": { x: 2.6, y: 24.2, z: 1.3 },
  chaise: { x: 8.7, y: 24.4, z: 1.25 },
  "retail-table": { x: 14.5, y: 23.1, z: 1.35 },
};

const ZONE_LABELS: { x: number; y: number; z: number; ar: string; en: string }[] = [
  { x: 13.2, y: 1.9, z: 3.55, ar: "☕ البار", en: "☕ Bar" },
  { x: 18.1, y: 4.7, z: 2.9, ar: "➜ المدخل", en: "➜ Entrance" },
  { x: 0.6, y: 1.7, z: 2.75, ar: "🚻 دورات المياه", en: "🚻 Restrooms" },
  { x: 19.9, y: 8.2, z: 1.6, ar: "☀ خارجي دون حجز", en: "☀ Outdoor, no booking" },
];

/** ترميز لوني لأرضية كل منطقة جلوس حتى تُقرأ الخريطة من أول نظرة */
const ZONE_INLAYS: { x: number; y: number; w: number; d: number; color: string }[] = [
  { x: 9.2, y: 0.3, w: 8.5, d: 3.6, color: "rgba(217,164,65,0.10)" },   // البار
  { x: 0.3, y: 2.2, w: 6.2, d: 9.2, color: "rgba(214,196,160,0.07)" },  // جلستا الكنب الداكن
  { x: 15.7, y: 10.2, w: 2.1, d: 10.2, color: "rgba(190,205,200,0.08)" }, // بار النافذة
  { x: 12.1, y: 9.5, w: 3.2, d: 11.2, color: "rgba(214,196,160,0.06)" }, // البنش
  { x: 0.3, y: 13.3, w: 6.2, d: 6.9, color: "rgba(214,196,160,0.07)" },  // جلستا الكنب الداكن الوسطيتان
  { x: 6.9, y: 13.6, w: 3.1, d: 5.2, color: "rgba(180,190,150,0.07)" },  // الزيتونية
  { x: 0.3, y: 19.9, w: 10.2, d: 6.0, color: "rgba(230,205,160,0.08)" }, // الكريمي والشيزلونج
  { x: 12.2, y: 21.5, w: 5.3, d: 4.4, color: "rgba(214,196,160,0.06)" }, // ركن الرفوف
];

/** ظلال ناعمة تحت قطع الأثاث الكبيرة */
const SHADOWS: { x: number; y: number; rx: number; ry: number }[] = [
  { x: 13.2, y: 2.0, rx: 4.8, ry: 1.9 }, { x: 3.0, y: 4.4, rx: 2.6, ry: 2.4 },
  { x: 3.0, y: 9.2, rx: 2.6, ry: 2.4 }, { x: 13.7, y: 15.0, rx: 1.7, ry: 5.9 },
  { x: 16.7, y: 15.2, rx: 1.1, ry: 5.5 }, { x: 3.0, y: 15.1, rx: 2.6, ry: 2.1 },
  { x: 3.0, y: 18.4, rx: 2.6, ry: 2.1 },
  { x: 8.3, y: 16.2, rx: 1.5, ry: 2.5 }, { x: 3.4, y: 23.8, rx: 3.4, ry: 2.9 },
  { x: 8.7, y: 24.4, rx: 1.7, ry: 1.7 }, { x: 14.5, y: 23.1, rx: 2.0, ry: 1.8 },
  { x: 4.75, y: 20.9, rx: 2.0, ry: 1.0 },
];

const shadeCache = new Map<string, string>();
function shade(hex: string, f: number): string {
  const key = `${hex}|${f.toFixed(3)}`;
  const hit = shadeCache.get(key);
  if (hit) return hit;
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.max(0, Math.round(((n >> 16) & 255) * f)));
  const g = Math.min(255, Math.max(0, Math.round(((n >> 8) & 255) * f)));
  const bl = Math.min(255, Math.max(0, Math.round((n & 255) * f)));
  const out = `rgb(${r},${g},${bl})`;
  if (shadeCache.size < 4000) shadeCache.set(key, out);
  return out;
}

/** إزالة اللون للمكان الموقوف من الإدارة: يظهر رمادياً معتّماً لا مختفياً. */
const greyCache = new Map<string, string>();
function grey(hex: string): string {
  const hit = greyCache.get(hex);
  if (hit) return hit;
  const n = parseInt(hex.slice(1), 16);
  const lum = Math.round(0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255));
  const mix = (c: number) => Math.round(c * 0.15 + lum * 0.85);
  const out = `#${[mix((n >> 16) & 255), mix((n >> 8) & 255), mix(n & 255)]
    .map((c) => c.toString(16).padStart(2, "0"))
    .join("")}`;
  greyCache.set(hex, out);
  return out;
}

/** زوايا كل جسم محسوبة مرة واحدة (المشهد ثابت) */
const cornerCache = new WeakMap<Box, [number, number][]>();
function boxCorners(box: Box): [number, number][] {
  let corners = cornerCache.get(box);
  if (corners) return corners;
  const hw = box.w / 2, hd = box.d / 2;
  corners = box.round
    ? Array.from({ length: 14 }, (_, i) => {
        const a = (i / 14) * Math.PI * 2;
        return [box.x + Math.cos(a) * hw, box.y + Math.sin(a) * hd] as [number, number];
      })
    : [
        [box.x - hw, box.y - hd], [box.x + hw, box.y - hd],
        [box.x + hw, box.y + hd], [box.x - hw, box.y + hd],
      ];
  cornerCache.set(box, corners);
  return corners;
}

type Pt = { x: number; y: number; depth: number };
type ViewState = { yaw: number; pitch: number; zoom: number; tx: number; ty: number };

/* ===== حدود تحكم مريحة وواضحة =====
   الدوران الأفقي محصور حول الواجهة الأمامية (±٧٠° تقريباً حول الافتراضي)
   فلا يتحول النموذج أبداً لمعيّن مقلوب أو منظر مربك، والميلان بين
   ٢٨° و٥٥°، والتكبير والتحريك محدودان فلا يضيع السياق من الإطار. */
const YAW_CENTER = 0.3; // ~17°: الواجهة الأمامية الافتراضية
const YAW_RANGE = 1.22; // ~70°
const YAW_MIN = YAW_CENTER - YAW_RANGE;
const YAW_MAX = YAW_CENTER + YAW_RANGE;
const PITCH_MIN = 0.49; // ~28°
const PITCH_MAX = 0.96; // ~55°
const ZOOM_MIN = 0.92;
const ZOOM_MAX = 2.8;
const MODEL_CX = 10.8;
const MODEL_CY = 13;
const clampNum = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

const PRESETS: { key: string; ar: string; en: string; view: ViewState }[] = [
  { key: "all", ar: "الكل", en: "All", view: { yaw: YAW_CENTER, pitch: 0.84, zoom: 1, tx: MODEL_CX, ty: MODEL_CY } },
  { key: "bar", ar: "البار", en: "Bar", view: { yaw: 0.16, pitch: 0.72, zoom: 2.0, tx: 13.0, ty: 2.8 } },
  { key: "seats", ar: "الجلسات", en: "Seating", view: { yaw: 0.5, pitch: 0.8, zoom: 1.55, tx: 9.6, ty: 14.6 } },
];

/** تثبيت العرض داخل حدود آمنة: عند التكبير الكلي يبقى النموذج متمركزاً،
    وكلما قرّبت اتسع مدى التحريك حتى تصل أي مكان دون أن يفلت النموذج. */
function clampView(v: ViewState): ViewState {
  const zoom = clampNum(v.zoom, ZOOM_MIN, ZOOM_MAX);
  const t = clampNum((zoom - 0.92) / (1.35 - 0.92), 0, 1);
  const ease = t * t * (3 - 2 * t);
  const maxDx = 1.5 + (8.2 - 1.5) * ease;
  const maxDy = 1.8 + (10.8 - 1.8) * ease;
  return {
    yaw: clampNum(v.yaw, YAW_MIN, YAW_MAX),
    pitch: clampNum(v.pitch, PITCH_MIN, PITCH_MAX),
    zoom,
    tx: clampNum(v.tx, MODEL_CX - maxDx, MODEL_CX + maxDx),
    ty: clampNum(v.ty, MODEL_CY - maxDy, MODEL_CY + maxDy),
  };
}
/** مقاومة مطاطية عند الحد: تجاوز بصري صغير (~٨°) ثم رجوع ناعم عند الإفلات */
function rubber(raw: number, lo: number, hi: number): number {
  if (raw < lo) return lo - Math.min(0.14, (lo - raw) * 0.26);
  if (raw > hi) return hi + Math.min(0.14, (raw - hi) * 0.26);
  return raw;
}
const rubberYaw = (raw: number) => rubber(raw, YAW_MIN, YAW_MAX);
const rubberPitch = (raw: number) => rubber(raw, PITCH_MIN, PITCH_MAX);

/** إطار العرض: مقاس يلائم النموذج كاملاً داخل المنطقة الآمنة بين أزرار
    العرض فوق ودليل الألوان تحت، وإزاحة تضع مركز النموذج في منتصفها
    تماماً على الآيفون والآيباد مهما كانت الزاوية. */
const FRAME_CORNERS: [number, number, number][] = [
  [-0.8, -0.8, -0.55], [22.4, -0.8, -0.55], [22.4, 26.8, -0.55], [-0.8, 26.8, -0.55],
  [-0.8, -0.8, 3.3], [22.4, -0.8, 3.3], [22.4, 26.8, 3.3], [-0.8, 26.8, 3.3],
];
function viewFrame(v: ViewState, W: number, H: number) {
  const cosY = Math.cos(v.yaw), sinY = Math.sin(v.yaw);
  const cosP = Math.cos(v.pitch), sinP = Math.sin(v.pitch);
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const [x, y, z] of FRAME_CORNERS) {
    const dx = x - MODEL_CX, dy = y - MODEL_CY;
    const rx = dx * cosY - dy * sinY;
    const ry = dx * sinY + dy * cosY;
    const py = ry * sinP - z * cosP;
    if (rx < minX) minX = rx;
    if (rx > maxX) maxX = rx;
    if (py < minY) minY = py;
    if (py > maxY) maxY = py;
  }
  const top = 68;
  const bottom = W < 560 ? 88 : 56;
  const availW = Math.max(200, W - 20);
  const availH = Math.max(200, H - top - bottom);
  const fit = Math.min(availW / Math.max(maxX - minX, 1), availH / Math.max(maxY - minY, 1));
  const scale = fit * v.zoom;
  return {
    scale,
    offsetX: -((minX + maxX) / 2) * scale,
    offsetY: (top + (H - bottom)) / 2 - H / 2 - ((minY + maxY) / 2) * scale,
  };
}

export function FloorPlan({
  spots, selectedId, onSelect, lang,
}: {
  spots: PlanSpot[];
  selectedId: string | null;
  onSelect: (spot: PlanSpot) => void;
  lang: "ar" | "en";
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<ViewState>({ ...PRESETS[0]!.view });
  // الهدف الذي تنساب إليه الكاميرا بتخميد ناعم (damping) بدل القفز المباشر
  const targetRef = useRef<ViewState>({ ...PRESETS[0]!.view });
  const spotsRef = useRef(spots);
  spotsRef.current = spots;
  const selectedRef = useRef(selectedId);
  selectedRef.current = selectedId;
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const langRef = useRef(lang);
  langRef.current = lang;
  const hoverKeyRef = useRef<string | null>(null);
  const drawRef = useRef<() => void>(() => undefined);
  const animateRef = useRef<(view: ViewState) => void>(() => undefined);
  const [preset, setPreset] = useState("all");
  const draggingRef = useRef(false);
  const pendingFocusRef = useRef<string | null>(null);
  const clearPresetRef = useRef(() => undefined as void);
  clearPresetRef.current = () => setPreset((v) => (v === "" ? v : ""));
  const setPresetRef = useRef((_key: string) => undefined as void);
  setPresetRef.current = (key: string) => setPreset(key);
  /** تأطير لطيف للمكان المختار: يتمركز ويقرّب قليلاً إن لزم، دون قفزة */
  const focusSpotRef = useRef((_spotId: string) => undefined as void);
  focusSpotRef.current = (spotId: string) => {
    const spot = spotsRef.current.find((sp) => sp.id === spotId);
    const pos = spot ? PIN_POS[spot.key] : undefined;
    if (!pos) return;
    const tg = targetRef.current;
    animateRef.current({
      yaw: clampNum(tg.yaw, YAW_MIN, YAW_MAX),
      pitch: clampNum(tg.pitch, 0.62, 0.9),
      zoom: clampNum(Math.max(tg.zoom, 1.5), ZOOM_MIN, 2.2),
      tx: pos.x,
      ty: pos.y,
    });
  };
  // تلميح أول مرة فقط: يختفي مع أول تفاعل ولا يعود
  const [showHint, setShowHint] = useState(() => {
    try { return window.localStorage.getItem("welo-plan-hint-seen") !== "1"; }
    catch { return true; }
  });
  const dismissHintRef = useRef(() => undefined as void);
  dismissHintRef.current = () => {
    setShowHint((v) => {
      if (v) { try { window.localStorage.setItem("welo-plan-hint-seen", "1"); } catch { /* ignore */ } }
      return false;
    });
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let hitPolys: { spotKey: string; pts: { x: number; y: number }[] }[] = [];
    let pinHits: { spotKey: string; x: number; y: number }[] = [];

    const drawInner = () => {
      raf = 0;
      // حماية: أي حالة غير صالحة تعود لعرض المكان كاملاً بدل لوحة فارغة
      const st0 = stateRef.current;
      if (![st0.yaw, st0.pitch, st0.zoom, st0.tx, st0.ty].every(Number.isFinite) || st0.zoom <= 0) {
        stateRef.current = { ...PRESETS[0]!.view };
      }
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, rect.width > 760 ? 1.6 : 2);
      const W = Math.max(280, rect.width);
      const H = Math.max(320, rect.height);
      if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const st = stateRef.current;
      const cosY = Math.cos(st.yaw), sinY = Math.sin(st.yaw);
      const cosP = Math.cos(st.pitch), sinP = Math.sin(st.pitch);
      const frame = viewFrame(st, W, H);
      const scale = frame.scale;
      const project = (x: number, y: number, z: number): Pt => {
        const dx = x - st.tx, dy = y - st.ty;
        const rx = dx * cosY - dy * sinY;
        const ry = dx * sinY + dy * cosY;
        return {
          x: W / 2 + frame.offsetX + rx * scale,
          y: H / 2 + frame.offsetY + (ry * sinP - z * cosP) * scale,
          depth: ry * cosP + z * sinP,
        };
      };

      // خلفية استوديو ناعمة: ضوء دافئ من الأعلى يخفت للأطراف
      const grad = ctx.createRadialGradient(W / 2, H * 0.32, Math.min(W, H) * 0.2, W / 2, H * 0.55, Math.max(W, H) * 0.85);
      grad.addColorStop(0, "#453729");
      grad.addColorStop(0.55, "#2c2117");
      grad.addColorStop(1, "#17110c");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      const poly = (pts: { x: number; y: number }[]) => {
        ctx.beginPath();
        pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
        ctx.closePath();
      };

      /* قاعدة ماكيت معمارية: لوح حجري فاتح يرفع النموذج عن الخلفية
         ويؤطّره كمجسّم معروض، مع ظل أرضي ناعم تحته */
      const plinth: [number, number][] = [[-0.85, -0.85], [22.45, -0.85], [22.45, 26.85], [-0.85, 26.85]];
      const plinthTop = plinth.map(([x, y]) => project(x, y, -0.02));
      const plinthBot = plinth.map(([x, y]) => project(x, y, -0.62));
      ctx.save();
      poly(plinthBot.map((pt) => ({ x: pt.x, y: pt.y + 14 })));
      ctx.fillStyle = "rgba(0,0,0,0.45)";
      ctx.shadowColor = "rgba(0,0,0,0.55)";
      ctx.shadowBlur = 26;
      ctx.fill();
      ctx.restore();
      const sideOrder = [0, 1, 2, 3].sort((a, b2) =>
        (plinthTop[a]!.depth + plinthTop[(a + 1) % 4]!.depth) -
        (plinthTop[b2]!.depth + plinthTop[(b2 + 1) % 4]!.depth));
      for (const i of sideOrder) {
        const j = (i + 1) % 4;
        poly([plinthBot[i]!, plinthBot[j]!, plinthTop[j]!, plinthTop[i]!]);
        ctx.fillStyle = i % 2 ? "#8a7a63" : "#77664f";
        ctx.fill();
        ctx.strokeStyle = "rgba(30,22,14,0.5)";
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      poly(plinthTop);
      ctx.fillStyle = "#cdbfa6";
      ctx.fill();
      ctx.strokeStyle = "rgba(240,199,94,0.55)";
      ctx.lineWidth = 1.6;
      ctx.stroke();

      /* الأرضية: بلاط داكن مستطيل متعاقب كما في الصور */
      type FloorTile = { pts: Pt[]; fill: string; depth: number };
      const tiles: FloorTile[] = [];
      const tileW = 0.92, tileD = 0.46;
      for (let row = 0; row * tileD < 26; row++) {
        const y0 = row * tileD;
        const offset = row % 2 ? tileW / 2 : 0;
        for (let col = -1; col * tileW < 18; col++) {
          const x0 = col * tileW + offset;
          if (x0 + tileW < 0 || x0 > 18) continue;
          const cx0 = Math.max(0, x0), cx1 = Math.min(18, x0 + tileW);
          const pts = [
            project(cx0, y0, 0), project(cx1, y0, 0),
            project(cx1, Math.min(26, y0 + tileD), 0), project(cx0, Math.min(26, y0 + tileD), 0),
          ];
          const seed = Math.abs(Math.sin(row * 127.1 + col * 311.7)) * 10;
          tiles.push({
            pts,
            fill: FLOOR_TILES[Math.floor(seed) % FLOOR_TILES.length]!,
            depth: pts.reduce((s, p) => s + p.depth, 0) / 4,
          });
        }
      }
      // أرضية خارجية أفتح
      for (let row = 0; row * 0.92 < 26; row++) {
        for (let col = 0; col < 4; col++) {
          const x0 = 18 + col * 0.92, y0 = row * 0.92;
          const pts = [
            project(x0, y0, -0.01), project(x0 + 0.92, y0, -0.01),
            project(x0 + 0.92, Math.min(26, y0 + 0.92), -0.01), project(x0, Math.min(26, y0 + 0.92), -0.01),
          ];
          tiles.push({ pts, fill: (row + col) % 2 ? "#77684f" : "#7f7057", depth: pts.reduce((s, p) => s + p.depth, 0) / 4 });
        }
      }
      tiles.sort((a, b2) => a.depth - b2.depth);
      for (const tile of tiles) {
        poly(tile.pts);
        ctx.fillStyle = tile.fill;
        ctx.fill();
        ctx.strokeStyle = "rgba(10,7,5,0.3)";
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
      // حد الأرضية
      poly([project(0, 0, 0.01), project(18, 0, 0.01), project(18, 26, 0.01), project(0, 26, 0.01)]);
      ctx.strokeStyle = "rgba(240,199,94,0.35)";
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // حد متقطع واضح للجلسات الخارجية
      ctx.save();
      ctx.setLineDash([7, 6]);
      poly([project(18.05, 0.4, 0.02), project(21.55, 0.4, 0.02), project(21.55, 25.6, 0.02), project(18.05, 25.6, 0.02)]);
      ctx.strokeStyle = "rgba(190,242,100,0.55)";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();

      /* ظلال ناعمة */
      for (const sh of SHADOWS) {
        const pts: { x: number; y: number }[] = [];
        for (let i = 0; i < 20; i++) {
          const a = (i / 20) * Math.PI * 2;
          pts.push(project(sh.x + Math.cos(a) * sh.rx, sh.y + Math.sin(a) * sh.ry, 0.015));
        }
        poly(pts);
        ctx.fillStyle = "rgba(0,0,0,0.30)";
        ctx.fill();
        const c = project(sh.x, sh.y, 0.016);
        const inner = pts.map((pt) => ({
          x: c.x + (pt.x - c.x) * 0.72, y: c.y + (pt.y - c.y) * 0.72,
        }));
        poly(inner);
        ctx.fillStyle = "rgba(0,0,0,0.26)";
        ctx.fill();
      }

      /* ترميز لوني للمناطق + مسار المدخل */
      for (const zone of ZONE_INLAYS) {
        poly([
          project(zone.x, zone.y, 0.02), project(zone.x + zone.w, zone.y, 0.02),
          project(zone.x + zone.w, zone.y + zone.d, 0.02), project(zone.x, zone.y + zone.d, 0.02),
        ]);
        ctx.fillStyle = zone.color;
        ctx.fill();
        ctx.strokeStyle = zone.color.replace(/0\.\d+\)/, "0.34)");
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
      ctx.save();
      ctx.setLineDash([8, 7]);
      ctx.strokeStyle = "rgba(240,199,94,0.85)";
      ctx.lineWidth = 3;
      ctx.lineCap = "round";
      const pathPts = [project(18.4, 4.7, 0.03), project(16.2, 4.7, 0.03), project(14.6, 5.6, 0.03), project(13.4, 7.4, 0.03)];
      ctx.beginPath();
      pathPts.forEach((pt, i) => (i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
      ctx.stroke();
      ctx.setLineDash([]);
      const tip = pathPts[pathPts.length - 1]!, prev = pathPts[pathPts.length - 2]!;
      const ang = Math.atan2(tip.y - prev.y, tip.x - prev.x);
      ctx.fillStyle = "rgba(240,199,94,0.95)";
      ctx.beginPath();
      ctx.moveTo(tip.x, tip.y);
      ctx.lineTo(tip.x - Math.cos(ang - 0.45) * 15, tip.y - Math.sin(ang - 0.45) * 15);
      ctx.lineTo(tip.x - Math.cos(ang + 0.45) * 15, tip.y - Math.sin(ang + 0.45) * 15);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      /* الأجسام */
      type Face = {
        pts: Pt[]; fill: string; depth: number; spotKey?: string;
        alpha: number; tileFront?: boolean; glow?: boolean; noStroke?: boolean; top?: boolean;
        selected?: boolean; available?: boolean; hovered?: boolean;
      };
      const faces: Face[] = [];
      const spotByKey = new Map(spotsRef.current.map((s) => [s.key, s]));
      for (const box of SCENE) {
        const spot = box.spotKey ? spotByKey.get(box.spotKey) : undefined;
        // الموقوف من الإدارة يبقى مرسوماً رمادياً معتّماً، والمحجوز معتّماً بلونه
        const stopped = Boolean(spot && !spot.active);
        const baseColor = stopped ? grey(box.color) : box.color;
        const dim = stopped ? 0.45 : spot?.booked ? 0.3 : 1;
        const sel = Boolean(spot && spot.id === selectedRef.current);
        const lift = sel ? 0.06 : 0;
        // قصّ معماري: الجدار الواقع بين الكاميرا والداخل يُخفَّض ويُشفَّف
        let boxH = box.h;
        let boxAlpha = box.alpha ?? 1;
        if (box.side) {
          const outward = box.side === "S" ? [0, -1] : box.side === "N" ? [0, 1] : box.side === "W" ? [-1, 0] : [1, 0];
          const facingCamera = outward[0]! * sinY + outward[1]! * cosY;
          // قصّ تدريجي ناعم: كلما واجه الجدارُ الكاميرا انخفض وشفّ أكثر،
          // كأنك تتحرك داخل المكان لا تنظر إليه من خلف جدار
          const t = clampNum((facingCamera - 0.02) / 0.7, 0, 1);
          const cut = t * t * (3 - 2 * t);
          if (cut > 0.01) {
            if (box.z > 0.6) {
              boxAlpha *= 1 - cut;
              if (boxAlpha < 0.03) continue;
            } else {
              boxH = boxH + (Math.min(boxH, 0.42) - boxH) * cut;
              boxAlpha = boxAlpha + (Math.min(boxAlpha, 0.16) - boxAlpha) * cut;
            }
          }
        }
        const z0 = box.z + lift, z1 = box.z + boxH + lift;
        const corners2 = boxCorners(box);
        const top = corners2.map(([x, y]) => project(x, y, z1));
        const bot = corners2.map(([x, y]) => project(x, y, z0));
        const available = Boolean(spot && spot.active && !spot.booked);
        faces.push({
          pts: top, depth: top.reduce((s, p) => s + p.depth, 0) / top.length,
          spotKey: box.spotKey, alpha: boxAlpha, glow: box.glow, noStroke: box.noStroke, top: true,
          selected: sel, available, hovered: Boolean(spot && spot.key === hoverKeyRef.current),
          fill: box.glow && !stopped ? box.color : shade(baseColor, (sel ? 1.34 : 1.2) * dim),
        });
        for (let i = 0; i < corners2.length; i++) {
          const j = (i + 1) % corners2.length;
          const a = corners2[i]!, c = corners2[j]!;
          const mx = (a[0] + c[0]) / 2 - box.x, my = (a[1] + c[1]) / 2 - box.y;
          const facing = mx * -sinY + my * cosY;
          if (!box.round && facing <= 0.005 && boxAlpha >= 1) continue;
          if (box.round && facing <= -0.03) continue;
          const pts = [bot[i]!, bot[j]!, top[j]!, top[i]!];
          const light = box.glow ? 1 : 0.6 + Math.max(0, facing) * 0.5;
          faces.push({
            pts, depth: pts.reduce((s, p) => s + p.depth, 0) / 4,
            spotKey: box.spotKey, alpha: boxAlpha, tileFront: box.tileFront,
            glow: box.glow, noStroke: box.noStroke, selected: sel, available,
            fill: box.glow && !stopped ? box.color : shade(baseColor, light * dim * (sel ? 1.22 : 1)),
          });
        }
      }
      faces.sort((a, b2) => a.depth - b2.depth);
      hitPolys = [];
      for (const face of faces) {
        poly(face.pts);
        ctx.globalAlpha = face.alpha;
        if (face.glow) {
          ctx.shadowColor = "rgba(255,214,140,0.8)";
          ctx.shadowBlur = 8;
        }
        ctx.fillStyle = face.fill;
        ctx.fill();
        ctx.shadowBlur = 0;
        // لمعة دافئة خفيفة على أسطح الأماكن المتاحة تدعو للضغط دون إزعاج
        if (face.top && face.available && !face.selected) {
          ctx.fillStyle = face.hovered ? "rgba(240,199,94,0.20)" : "rgba(240,199,94,0.08)";
          ctx.fill();
        }
        if (face.selected) {
          ctx.globalAlpha = Math.min(1, face.alpha + 0.2);
          ctx.strokeStyle = "rgba(240,199,94,0.95)";
          ctx.lineWidth = face.top ? 1.9 : 1.3;
          ctx.stroke();
        } else if (!face.noStroke) {
          ctx.globalAlpha = Math.min(1, face.alpha + 0.2);
          ctx.strokeStyle = "rgba(5,3,2,0.45)";
          ctx.lineWidth = 0.9;
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
        if (face.tileFront && !face.top) {
          ctx.save();
          poly(face.pts);
          ctx.clip();
          ctx.strokeStyle = "rgba(190,195,200,0.4)";
          ctx.lineWidth = 1;
          const xs = face.pts.map((p) => p.x), ys = face.pts.map((p) => p.y);
          const minX = Math.min(...xs), maxX = Math.max(...xs);
          const minY = Math.min(...ys), maxY = Math.max(...ys);
          const step = Math.max(7, scale * 0.34);
          for (let gx = minX; gx < maxX; gx += step) {
            ctx.beginPath(); ctx.moveTo(gx, minY); ctx.lineTo(gx, maxY); ctx.stroke();
          }
          for (let gy = minY; gy < maxY; gy += step) {
            ctx.beginPath(); ctx.moveTo(minX, gy); ctx.lineTo(maxX, gy); ctx.stroke();
          }
          ctx.restore();
        }
        if (face.spotKey) hitPolys.push({ spotKey: face.spotKey, pts: face.pts });
      }

      /* انعكاسات على الواجهة الزجاجية */
      ctx.save();
      ctx.strokeStyle = "rgba(255,255,255,0.20)";
      ctx.lineWidth = 3;
      for (let i = 0; i < 7; i++) {
        const gy = 2.2 + i * 3.4;
        const a = project(17.96, gy, 2.9), bpt = project(17.96, gy + 1.5, 0.5);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(bpt.x, bpt.y); ctx.stroke();
      }
      ctx.strokeStyle = "rgba(255,240,210,0.10)";
      ctx.lineWidth = 9;
      for (let i = 0; i < 4; i++) {
        const gy = 3.6 + i * 6.2;
        const a = project(17.96, gy, 3.0), bpt = project(17.96, gy + 2.1, 0.4);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(bpt.x, bpt.y); ctx.stroke();
      }
      ctx.restore();

      /* تسميات المناطق */
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const placedLabels: { x: number; y: number; w: number }[] = [];
      // تسميات المناطق تختفي تدريجياً عند التقريب حتى لا تزاحم الدبابيس
      const zoneAlpha = clampNum(1 - Math.max(0, st.zoom - 1.4) / 0.5, 0, 1);
      for (const zone of zoneAlpha < 0.04 ? [] : ZONE_LABELS) {
        const p = project(zone.x, zone.y, zone.z);
        if (p.x < -60 || p.x > W + 60 || p.y < -20 || p.y > H + 20) continue;
        const label = langRef.current === "ar" ? zone.ar : zone.en;
        ctx.font = `bold ${W < 520 ? 12 : 14}px system-ui, sans-serif`;
        const tw = ctx.measureText(label).width + 24;
        const lx = Math.min(Math.max(p.x, tw / 2 + 4), W - tw / 2 - 4);
        let ly = Math.min(Math.max(p.y, 18), H - 48);
        // إزاحة التسميات المتداخلة عمودياً حتى لا تحجب بعضها
        for (let guard = 0; guard < 6; guard++) {
          const clash = placedLabels.find(
            (r) => Math.abs(r.y - ly) < 27 && Math.abs(r.x - lx) < (r.w + tw) / 2 + 4,
          );
          if (!clash) break;
          ly = clash.y + 28;
          if (ly > H - 48) { ly = Math.max(18, clash.y - 28); break; }
        }
        placedLabels.push({ x: lx, y: ly, w: tw });
        ctx.globalAlpha = zoneAlpha;
        ctx.shadowColor = "rgba(0,0,0,0.45)";
        ctx.shadowBlur = 8;
        ctx.fillStyle = "rgba(247,241,227,0.96)";
        ctx.beginPath();
        ctx.roundRect(lx - tw / 2, ly - 13, tw, 26, 13);
        ctx.fill();
        ctx.strokeStyle = "rgba(176,141,79,0.9)";
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.fillStyle = "#2a2118";
        ctx.fillText(label, lx, ly + 0.5);
        ctx.globalAlpha = 1;
      }

      /* دبابيس الأماكن: علامات أنيقة برقم المكان وشارة عدد المقاعد،
         المتاح يتوهج بلطف، والمحجوز/الموقوف مميزان فوراً بلون وشارة.
         هدف اللمس الفعلي ٥٤px على الأقل ولو بدا الدبوس أصغر. */
      pinHits = [];
      const nowMs = Date.now();
      // المختار يُرسم أخيراً فيبقى فوق كل الدبابيس
      const orderedSpots = [...spotsRef.current].sort((a, b2) =>
        Number(a.id === selectedRef.current) - Number(b2.id === selectedRef.current));
      for (const spot of orderedSpots) {
        const stopped = !spot.active;
        const pos = PIN_POS[spot.key];
        if (!pos) continue;
        const anchor = project(pos.x, pos.y, pos.z);
        const sel = spot.id === selectedRef.current;
        const available = spot.active && !spot.booked;
        const hovered = available && spot.key === hoverKeyRef.current;
        if (sel) {
          const pulse = reduced ? 1.4 : 1.4 + Math.sin(nowMs / 300) * 0.1;
          const ring: { x: number; y: number }[] = [];
          for (let i = 0; i < 28; i++) {
            const a = (i / 28) * Math.PI * 2;
            ring.push(project(pos.x + Math.cos(a) * pulse, pos.y + Math.sin(a) * pulse, 0.03));
          }
          poly(ring);
          ctx.fillStyle = "rgba(240,199,94,0.16)";
          ctx.fill();
          ctx.strokeStyle = "#f0c75e";
          ctx.lineWidth = 3.2;
          ctx.stroke();
        }
        // الدبوس مرتفع قليلاً عن نقطة ارتكازه بساق رفيعة حتى لا يحجب الأثاث
        const px = anchor.x;
        const py = anchor.y - (sel ? 16 : 12);
        pinHits.push({ spotKey: spot.key, x: px, y: py });
        ctx.beginPath();
        ctx.moveTo(px, py + (sel ? 15 : 12));
        ctx.lineTo(anchor.x, anchor.y + 2);
        ctx.strokeStyle = sel ? "rgba(240,199,94,0.95)" : "rgba(255,250,240,0.75)";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(anchor.x, anchor.y + 2, 3, 0, Math.PI * 2);
        ctx.fillStyle = sel ? "#f0c75e" : "rgba(255,250,240,0.9)";
        ctx.fill();
        const r = sel ? 19 : hovered ? 16.5 : 15;
        if (available && !sel) {
          const glowA = reduced ? 0.16 : 0.13 + (Math.sin(nowMs / 650) + 1) * 0.05;
          ctx.beginPath();
          ctx.arc(px, py, r + 6, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(163,230,53,${glowA.toFixed(3)})`;
          ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fillStyle = stopped ? "#6b7280" : spot.booked ? "#b91c1c" : sel ? "#d97706" : "#4d7c0f";
        ctx.shadowColor = "rgba(0,0,0,0.55)";
        ctx.shadowBlur = sel ? 12 : 6;
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.lineWidth = sel ? 3.4 : 2.6;
        ctx.strokeStyle = sel ? "#f0c75e" : "rgba(255,250,240,0.98)";
        ctx.stroke();
        ctx.fillStyle = "#fffaf0";
        ctx.font = `bold ${sel ? 12.5 : 10.5}px system-ui, sans-serif`;
        ctx.fillText(spotCode(spot.label), px, py + 0.5);
        // شارة عدد المقاعد أسفل الدبوس
        const badgeR = sel ? 9 : 8;
        const bx2 = px + r - 3, by2 = py + r - 4;
        ctx.beginPath();
        ctx.arc(bx2, by2, badgeR, 0, Math.PI * 2);
        ctx.fillStyle = stopped ? "#4b5563" : spot.booked ? "#7f1d1d" : "#fff6e0";
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = "rgba(42,33,24,0.65)";
        ctx.stroke();
        ctx.fillStyle = stopped || spot.booked ? "#fff" : "#2a2118";
        ctx.font = `bold ${sel ? 11 : 10}px system-ui, sans-serif`;
        ctx.fillText(String(spot.capacity), bx2, by2 + 0.5);
        if (stopped || spot.booked) {
          ctx.font = "bold 10.5px system-ui, sans-serif";
          const bl = stopped
            ? langRef.current === "ar" ? "✕ موقوف" : "✕ Unavailable"
            : langRef.current === "ar" ? "✕ محجوز" : "✕ Booked";
          const bw2 = ctx.measureText(bl).width + 14;
          const bx = Math.min(Math.max(px, bw2 / 2 + 4), W - bw2 / 2 - 4);
          const byTop = Math.max(64, py - r - 24);
          ctx.fillStyle = stopped ? "rgba(55,65,81,0.95)" : "rgba(127,29,29,0.95)";
          ctx.beginPath();
          ctx.roundRect(bx - bw2 / 2, byTop, bw2, 19, 9);
          ctx.fill();
          ctx.fillStyle = "#fff";
          ctx.fillText(bl, bx, byTop + 10);
        }
        if (!sel && available && hovered) {
          ctx.font = "bold 11.5px system-ui, sans-serif";
          const nl = `${spotCode(spot.label)} · ${seatsText(spot.capacity, langRef.current)}`;
          const nw = ctx.measureText(nl).width + 16;
          const nx = Math.min(Math.max(px, nw / 2 + 4), W - nw / 2 - 4);
          ctx.fillStyle = "rgba(10,8,6,0.9)";
          ctx.beginPath();
          ctx.roundRect(nx - nw / 2, py + r + 6, nw, 21, 10);
          ctx.fill();
          ctx.strokeStyle = "rgba(240,199,94,0.6)";
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.fillStyle = "#fff6e0";
          ctx.fillText(nl, nx, py + r + 17);
        }
        if (sel) {
          ctx.font = "bold 15px system-ui, sans-serif";
          const label = `✓ ${spotCode(spot.label)} · ${seatsText(spot.capacity, langRef.current)}`;
          const tw = ctx.measureText(label).width + 22;
          const lx = Math.min(Math.max(px, tw / 2 + 4), W - tw / 2 - 4);
          const lyTop = Math.max(64, py - r - 38);
          ctx.fillStyle = "rgba(20,16,13,0.95)";
          ctx.shadowColor = "rgba(0,0,0,0.5)";
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.roundRect(lx - tw / 2, lyTop, tw, 30, 15);
          ctx.fill();
          ctx.shadowBlur = 0;
          ctx.strokeStyle = "#f0c75e";
          ctx.lineWidth = 1.8;
          ctx.stroke();
          ctx.fillStyle = "#f0c75e";
          ctx.fillText(label, lx, lyTop + 15.5);
        }
      }
      // تظليل أطراف خفيف يكمل إحساس الاستوديو
      const vig = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.55, W / 2, H / 2, Math.max(W, H) * 0.78);
      vig.addColorStop(0, "rgba(0,0,0,0)");
      vig.addColorStop(1, "rgba(0,0,0,0.28)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, W, H);
    };
    const draw = () => {
      try {
        drawInner();
      } catch {
        stateRef.current = { ...PRESETS[0]!.view };
        try { drawInner(); } catch { /* اللوحة تبقى بخلفيتها وأزرار العروض تعمل */ }
      }
    };
    const ensure = () => { if (!raf) raf = requestAnimationFrame(draw); };
    drawRef.current = ensure;

    /* ===== محرك كاميرا ناعم: هدف + تخميد + قصور ذاتي =====
       كل إدخال يحرّك الهدف فقط، والكاميرا تنساب إليه بتخميد أُسّي
       مستقل عن معدل الإطارات، فلا قفز ولا اهتزاز على الآيفون/الآيباد. */
    let loopRaf = 0;
    let lastTickAt = 0;
    let velYaw = 0, velPitch = 0; // راديان/ثانية للقصور بعد الإفلات
    let dragging = false;

    const frameOf = (v: ViewState) => {
      const rect = canvas.getBoundingClientRect();
      return viewFrame(v, Math.max(280, rect.width), Math.max(320, rect.height));
    };

    const tick = (now: number) => {
      loopRaf = 0;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTickAt) / 1000 || 0.016));
      lastTickAt = now;
      if (reduced) {
        stateRef.current = clampView(targetRef.current);
        velYaw = 0; velPitch = 0;
        draw();
        return;
      }
      // قصور ذاتي لطيف على الهدف بعد إفلات الإصبع
      if (!dragging && (velYaw !== 0 || velPitch !== 0)) {
        const tg = targetRef.current;
        tg.yaw += velYaw * dt;
        tg.pitch += velPitch * dt;
        const clamped = clampView(tg);
        if (clamped.pitch !== tg.pitch) velPitch = 0;
        if (clamped.yaw !== tg.yaw) velYaw = 0;
        targetRef.current = clamped;
        const decay = Math.exp(-dt * 2.3);
        velYaw *= decay; velPitch *= decay;
        if (Math.abs(velYaw) < 0.02) velYaw = 0;
        if (Math.abs(velPitch) < 0.02) velPitch = 0;
      }
      const st = stateRef.current;
      const tg = targetRef.current;
      // أثناء السحب تخميد خفيف جداً فيتبع الإصبع ١:١ بلا تأخر، وبعده أنعم
      const k = 1 - Math.exp(-dt / (dragging ? 0.032 : 0.085));
      const yawDelta = tg.yaw - st.yaw;
      st.yaw += yawDelta * k;
      st.pitch += (tg.pitch - st.pitch) * k;
      st.zoom += (tg.zoom - st.zoom) * k;
      st.tx += (tg.tx - st.tx) * k;
      st.ty += (tg.ty - st.ty) * k;
      draw();
      const settled =
        Math.abs(yawDelta) < 0.0004 && Math.abs(tg.pitch - st.pitch) < 0.0004 &&
        Math.abs(tg.zoom - st.zoom) < 0.0006 && Math.abs(tg.tx - st.tx) < 0.004 &&
        Math.abs(tg.ty - st.ty) < 0.004;
      if (!settled || velYaw !== 0 || velPitch !== 0) {
        loopRaf = requestAnimationFrame(tick);
      } else {
        stateRef.current = { ...tg };
        draw();
      }
    };
    const kick = () => {
      if (!loopRaf) {
        lastTickAt = performance.now();
        loopRaf = requestAnimationFrame(tick);
      }
    };
    const animateTo = (view: ViewState) => {
      velYaw = 0; velPitch = 0;
      targetRef.current = clampView(view);
      kick();
    };
    animateRef.current = animateTo;

    /** تكبير حول نقطة على الشاشة (إصبعا القرص/المؤشر/النقر المزدوج)
        بحيث تبقى النقطة تحت الإصبع ثابتة كأنك تقترب داخل المكان. */
    const anchorZoom = (newZoom: number, px: number, py: number) => {
      const tg = targetRef.current;
      const zoom = clampNum(newZoom, ZOOM_MIN, ZOOM_MAX);
      const rect = canvas.getBoundingClientRect();
      const W = rect.width, H = rect.height;
      const frame0 = frameOf(tg);
      const cosY = Math.cos(tg.yaw), sinY = Math.sin(tg.yaw);
      const sinP = Math.max(0.3, Math.sin(tg.pitch));
      const worldUnder = (frame: { scale: number; offsetX: number; offsetY: number }, t: ViewState) => {
        const rx = (px - W / 2 - frame.offsetX) / frame.scale;
        const ry = (py - H / 2 - frame.offsetY) / frame.scale / sinP;
        return {
          x: t.tx + rx * cosY + ry * sinY,
          y: t.ty - rx * sinY + ry * cosY,
        };
      };
      const before = worldUnder(frame0, tg);
      tg.zoom = zoom;
      const frame1 = frameOf(tg);
      const rx1 = (px - W / 2 - frame1.offsetX) / frame1.scale;
      const ry1 = (py - H / 2 - frame1.offsetY) / frame1.scale / sinP;
      tg.tx = before.x - (rx1 * cosY + ry1 * sinY);
      tg.ty = before.y - (-rx1 * sinY + ry1 * cosY);
      targetRef.current = clampView(tg);
      kick();
    };
    const panBy = (dx: number, dy: number) => {
      const tg = targetRef.current;
      const scale = frameOf(tg).scale;
      const cosY = Math.cos(tg.yaw), sinY = Math.sin(tg.yaw);
      const sinP = Math.max(0.3, Math.sin(tg.pitch));
      const rx = -dx / scale;
      const ry = -dy / scale / sinP;
      tg.tx += rx * cosY + ry * sinY;
      tg.ty += -rx * sinY + ry * cosY;
      targetRef.current = clampView(tg);
      kick();
    };

    if (!reduced) {
      const target = { ...targetRef.current };
      stateRef.current = { ...target, yaw: target.yaw - 0.28, pitch: target.pitch - 0.05, zoom: 0.96 };
      kick();
    } else {
      ensure();
    }

    const ro = new ResizeObserver(ensure);
    ro.observe(canvas);
    // إعادة رسم عند دخول اللوحة الشاشة: تغيير الحجم أثناء التمرير قد يمسحها
    let visibleTimer = 0;
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((entry) => entry.isIntersecting);
        if (visible) {
          ensure();
          if (!visibleTimer) {
            visibleTimer = window.setInterval(() => {
              if (selectedRef.current && !reduced) ensure();
            }, 240);
          }
        } else if (visibleTimer) {
          window.clearInterval(visibleTimer);
          visibleTimer = 0;
        }
      },
      { threshold: 0.05 },
    );
    io.observe(canvas);

    const pointers = new Map<number, { x: number; y: number }>();
    let lastPinch = 0;
    let downAt = 0;
    let downPos = { x: 0, y: 0 };
    let maxDisp = 0;
    let lastMoveAt = 0;
    let dragRawPitch = targetRef.current.pitch;
    let dragRawYaw = targetRef.current.yaw;
    let lastMid: { x: number; y: number } | null = null;
    let lastTap = { at: 0, x: 0, y: 0 };

    const hitTest = (px: number, py: number): PlanSpot | undefined => {
      // أقرب دبوس يفوز دائماً (الدبابيس متقاربة عند عرض الكل)
      let nearest: { spotKey: string; dist: number } | null = null;
      for (const pin of pinHits) {
        const dist = Math.hypot(px - pin.x, py - pin.y);
        if (!nearest || dist < nearest.dist) nearest = { spotKey: pin.spotKey, dist };
      }
      if (nearest && nearest.dist <= 27) {
        const spot = spotsRef.current.find((sp) => sp.key === nearest!.spotKey);
        // الضغط على محجوز/موقوف لا يختار مكاناً خلفه بالخطأ
        return spot && spot.active && !spot.booked ? spot : undefined;
      }
      for (let i = hitPolys.length - 1; i >= 0; i--) {
        const polyHit = hitPolys[i]!;
        let inside = false;
        const pts = polyHit.pts;
        for (let a = 0, bIdx = pts.length - 1; a < pts.length; bIdx = a++) {
          const pa = pts[a]!, pb = pts[bIdx]!;
          if ((pa.y > py) !== (pb.y > py) && px < ((pb.x - pa.x) * (py - pa.y)) / (pb.y - pa.y) + pa.x) {
            inside = !inside;
          }
        }
        if (inside) {
          return spotsRef.current.find((sp) => sp.key === polyHit.spotKey && sp.active && !sp.booked);
        }
      }
      return undefined;
    };

    const onPointerDown = (e: PointerEvent) => {
      dismissHintRef.current();
      velYaw = 0; velPitch = 0;
      try { canvas.setPointerCapture(e.pointerId); } catch { /* ignore */ }
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      dragging = true;
      draggingRef.current = true;
      if (pointers.size === 1) {
        downAt = performance.now();
        downPos = { x: e.clientX, y: e.clientY };
        maxDisp = 0;
        dragRawPitch = targetRef.current.pitch;
        dragRawYaw = targetRef.current.yaw;
        lastMoveAt = performance.now();
      }
      if (pointers.size === 2) {
        const [a, b2] = [...pointers.values()];
        lastPinch = Math.hypot(a!.x - b2!.x, a!.y - b2!.y);
        lastMid = { x: (a!.x + b2!.x) / 2, y: (a!.y + b2!.y) / 2 };
        maxDisp = 999;
      }
    };
    const onPointerMove = (e: PointerEvent) => {
      const prev = pointers.get(e.pointerId);
      if (!prev) {
        if (e.pointerType === "mouse") {
          const rect = canvas.getBoundingClientRect();
          const spot = hitTest(e.clientX - rect.left, e.clientY - rect.top);
          canvas.style.cursor = spot ? "pointer" : "grab";
          const key = spot?.key ?? null;
          if (key !== hoverKeyRef.current) {
            hoverKeyRef.current = key;
            ensure();
          }
        }
        return;
      }
      const dx = e.clientX - prev.x, dy = e.clientY - prev.y;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 1) {
        maxDisp = Math.max(maxDisp, Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y));
      }
      const tg = targetRef.current;
      if (pointers.size === 2) {
        const [a, b2] = [...pointers.values()];
        const dist = Math.hypot(a!.x - b2!.x, a!.y - b2!.y);
        const rect = canvas.getBoundingClientRect();
        const midClient = { x: (a!.x + b2!.x) / 2, y: (a!.y + b2!.y) / 2 };
        const mid = { x: midClient.x - rect.left, y: midClient.y - rect.top };
        // تحريك بإصبعين + قرص حول نقطة المنتصف معاً
        if (lastMid) panBy(midClient.x - lastMid.x, midClient.y - lastMid.y);
        if (lastPinch > 0) anchorZoom(targetRef.current.zoom * (dist / lastPinch), mid.x, mid.y);
        lastPinch = dist;
        lastMid = midClient;
        clearPresetRef.current();
      } else if (e.shiftKey) {
        panBy(dx, dy);
      } else {
        // سحب طبيعي مع اليد وحساسية أهدأ: يمين = يدور يميناً،
        // والميلان بمقاومة مطاطية عند الحدين فلا ينقلب النموذج
        const dYaw = -dx * 0.0052;
        const dPitch = dy * 0.003;
        dragRawYaw += dYaw;
        tg.yaw = rubberYaw(dragRawYaw);
        dragRawPitch += dPitch;
        tg.pitch = rubberPitch(dragRawPitch);
        if (maxDisp > 12) clearPresetRef.current();
        const nowMs = performance.now();
        const dtSec = (nowMs - lastMoveAt) / 1000;
        if (dtSec > 0.004 && dtSec < 0.12) {
          const yawRoom = dragRawYaw < YAW_MIN || dragRawYaw > YAW_MAX ? 0 : 1;
          velYaw = clampNum(velYaw * 0.6 + (dYaw / dtSec) * 0.4, -2.0, 2.0) * yawRoom;
          velPitch = clampNum(velPitch * 0.6 + (dPitch / dtSec) * 0.4, -1.4, 1.4);
        }
        lastMoveAt = nowMs;
        kick();
      }
    };
    const onPointerUp = (e: PointerEvent) => {
      pointers.delete(e.pointerId);
      if (pointers.size < 2) { lastPinch = 0; lastMid = null; }
      if (pointers.size === 1) {
        // بقي إصبع بعد القرص: أكمل التدوير منه دون قفزة
        maxDisp = 999;
        const [rest] = [...pointers.values()];
        if (rest) downPos = { x: rest.x, y: rest.y };
        dragRawPitch = targetRef.current.pitch;
        dragRawYaw = targetRef.current.yaw;
        lastMoveAt = performance.now();
        velYaw = 0; velPitch = 0;
      }
      if (pointers.size === 0) {
        dragging = false;
        draggingRef.current = false;
        // رجوع ناعم من أي تجاوز مطاطي لحد الدوران/الميلان
        targetRef.current = clampView(targetRef.current);
        const flung = maxDisp >= 16 && performance.now() - lastMoveAt < 90;
        if (!flung || reduced) { velYaw = 0; velPitch = 0; }
        const quick = performance.now() - downAt < 600;
        // نقرة = إصبع شبه ثابت طوال اللمسة، لا مجموع اهتزازات صغيرة
        const still = maxDisp < 10 &&
          Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) < 10;
        let tappedSpot = false;
        if (quick && still && e.type === "pointerup") {
          const rect = canvas.getBoundingClientRect();
          const px = e.clientX - rect.left, py = e.clientY - rect.top;
          const spot = hitTest(px, py);
          if (spot) {
            tappedSpot = true;
            lastTap = { at: 0, x: 0, y: 0 };
            onSelectRef.current(spot);
          } else {
            // نقر مزدوج على فراغ: تقريب حول النقطة أو رجوع لعرض الكل
            const nowMs = performance.now();
            if (nowMs - lastTap.at < 350 && Math.hypot(px - lastTap.x, py - lastTap.y) < 52) {
              if (targetRef.current.zoom > 1.45) {
                setPresetRef.current("all");
                animateTo({ ...PRESETS[0]!.view });
              } else {
                anchorZoom(1.85, px, py);
                clearPresetRef.current();
              }
              lastTap = { at: 0, x: 0, y: 0 };
            } else {
              lastTap = { at: nowMs, x: px, y: py };
            }
          }
        }
        // تأطير مؤجل لاختيار خارجي وصل أثناء السحب
        if (!tappedSpot && pendingFocusRef.current) {
          const pending = pendingFocusRef.current;
          pendingFocusRef.current = null;
          focusSpotRef.current(pending);
        } else {
          pendingFocusRef.current = null;
        }
        kick();
      }
    };
    const onWheel = (e: WheelEvent) => {
      dismissHintRef.current();
      clearPresetRef.current();
      e.preventDefault();
      velYaw = 0; velPitch = 0;
      const rect = canvas.getBoundingClientRect();
      anchorZoom(
        targetRef.current.zoom * Math.exp(-e.deltaY * 0.0013),
        e.clientX - rect.left, e.clientY - rect.top,
      );
    };
    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("pointercancel", onPointerUp);
    canvas.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      if (raf) cancelAnimationFrame(raf);
      if (loopRaf) cancelAnimationFrame(loopRaf);
      ro.disconnect();
      io.disconnect();
      if (visibleTimer) window.clearInterval(visibleTimer);
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointercancel", onPointerUp);
      canvas.removeEventListener("wheel", onWheel);
    };
  }, []);

  useEffect(() => {
    drawRef.current();
  }, [spots, lang]);

  const prevSelectedRef = useRef<string | null>(null);
  const firstSelectionRunRef = useRef(true);
  useEffect(() => {
    drawRef.current();
    const changed = prevSelectedRef.current !== selectedId;
    prevSelectedRef.current = selectedId;
    if (firstSelectionRunRef.current) {
      firstSelectionRunRef.current = false;
      return; // اختيار موجود عند الفتح: لا تحريك مفاجئ للكاميرا
    }
    if (!changed || !selectedId) return;
    dismissHintRef.current();
    clearPresetRef.current();
    // لا نزاحم إصبع المستخدم أثناء السحب: نؤجل التأطير حتى يفلت
    if (draggingRef.current) pendingFocusRef.current = selectedId;
    else focusSpotRef.current(selectedId);
  }, [selectedId]);

  const zoomBy = (f: number) => {
    clearPresetRef.current();
    const tg = targetRef.current;
    animateRef.current({ ...tg, zoom: clampNum(tg.zoom * f, ZOOM_MIN, ZOOM_MAX) });
  };

  const selectedSpot = spots.find((spot) => spot.id === selectedId) ?? null;
  const ar = lang === "ar";

  return (
    <div>
      <div className="relative overflow-hidden rounded-[1.8rem] ring-1 ring-black/30">
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={ar
            ? "نموذج Welo: اسحب للتدوير واضغط مكانك، أو اختر من القائمة تحت"
            : "Welo model: drag to rotate, tap your spot, or pick from the list below"}
          className="block h-[480px] w-full cursor-grab touch-none active:cursor-grabbing sm:h-[620px]"
        />

        {/* أزرار العرض: كبيرة وواضحة دائماً */}
        <div className="absolute inset-x-3 top-3 flex flex-wrap gap-2">
          {PRESETS.map((item) => (
            <button
              key={item.key}
              type="button"
              aria-pressed={preset === item.key}
              onClick={() => {
                dismissHintRef.current();
                setPreset(item.key);
                animateRef.current({ ...item.view });
              }}
              className={`flex min-h-12 items-center rounded-full px-6 text-base font-bold backdrop-blur transition active:scale-95 ${
                preset === item.key
                  ? "bg-[#d97706] text-white shadow-lg"
                  : "bg-black/65 text-[#f7f1e3] hover:bg-black/80"
              }`}
            >
              {ar ? item.ar : item.en}
            </button>
          ))}
        </div>

        {/* التكبير وإعادة العرض: أهداف لمس كبيرة */}
        <div className="absolute end-3 top-[4.75rem] flex flex-col items-end gap-2">
          <button type="button" aria-label={ar ? "تكبير" : "Zoom in"}
            onClick={() => { dismissHintRef.current(); zoomBy(1.25); }}
            className="flex h-12 w-12 items-center justify-center rounded-full bg-black/65 text-2xl font-bold text-white backdrop-blur transition active:scale-90">+</button>
          <button type="button" aria-label={ar ? "تصغير" : "Zoom out"}
            onClick={() => { dismissHintRef.current(); zoomBy(0.8); }}
            className="flex h-12 w-12 items-center justify-center rounded-full bg-black/65 text-2xl font-bold text-white backdrop-blur transition active:scale-90">−</button>
          <button type="button"
            onClick={() => { dismissHintRef.current(); setPreset("all"); animateRef.current({ ...PRESETS[0]!.view }); }}
            className="flex min-h-12 items-center gap-1.5 rounded-full bg-black/65 px-4 text-sm font-bold text-white backdrop-blur transition active:scale-95">
            <span aria-hidden className="text-base">⌂</span>
            {ar ? "إعادة العرض" : "Reset view"}
          </button>
        </div>

        {/* تلميح أول مرة: يختفي مع أول تفاعل */}
        {showHint ? (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6">
            <div className="flex max-w-sm flex-col items-center gap-3 rounded-[1.6rem] bg-black/70 px-6 py-5 text-center shadow-2xl ring-1 ring-[#f0c75e]/50 backdrop-blur-md">
              <span aria-hidden className="flex items-center gap-4 text-[#f0c75e]">
                <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M8 12H3m0 0 3-3M3 12l3 3M16 12h5m0 0-3-3m3 3-3 3" />
                </svg>
                <svg width="30" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 11.5V5a1.5 1.5 0 0 1 3 0v5m0-6.5a1.5 1.5 0 0 1 3 0V10m0-4.5a1.5 1.5 0 0 1 3 0v7a7 7 0 0 1-7 7h-1.2a7 7 0 0 1-5.6-2.8L2.6 13a1.6 1.6 0 0 1 2.5-1.9L6 12V7a1.5 1.5 0 0 1 3 0" />
                </svg>
              </span>
              <p className="text-xl font-black leading-8 text-[#f0c75e]">
                {ar ? "اختر مكانك" : "Choose your spot"}
              </p>
              <p className="text-base font-bold leading-7 text-[#f7f1e3]">
                {ar ? "اسحب للتدوير · قرّب بإصبعين · اضغط مكانك" : "Drag to rotate · pinch to zoom · tap your spot"}
              </p>
              <p className="text-sm font-semibold text-[#f7f1e3]/75">
                {ar ? "W1…W17 · عدد المقاعد عند كل مكان" : "W1…W17 · seats shown on each"}
              </p>
            </div>
          </div>
        ) : null}

        {/* دليل الألوان */}
        <div className="pointer-events-none absolute bottom-3 start-3 flex flex-wrap gap-1.5 text-[13px] font-bold">
          <span className="flex items-center gap-1.5 rounded-full bg-black/65 px-3 py-1.5 text-[#f7f1e3] backdrop-blur">
            <span className="h-3 w-3 rounded-full bg-[#4d7c0f] ring-2 ring-white/90" />
            {ar ? "متاح" : "Available"}
          </span>
          <span className="flex items-center gap-1.5 rounded-full bg-black/65 px-3 py-1.5 text-[#f7f1e3] backdrop-blur">
            <span className="h-3 w-3 rounded-full bg-[#b91c1c] ring-2 ring-white/90" />
            {ar ? "محجوز" : "Booked"}
          </span>
          <span className="flex items-center gap-1.5 rounded-full bg-black/65 px-3 py-1.5 text-[#f7f1e3] backdrop-blur">
            <span className="h-3 w-3 rounded-full bg-[#6b7280] ring-2 ring-white/90" />
            {ar ? "موقوف" : "Unavailable"}
          </span>
          <span className="flex items-center gap-1.5 rounded-full bg-black/65 px-3 py-1.5 text-[#f7f1e3] backdrop-blur">
            <span className="h-3 w-3 rounded-full bg-[#d97706] ring-2 ring-[#f0c75e]" />
            {ar ? "مكانك المختار" : "Your spot"}
          </span>
          <span className="flex items-center gap-1.5 rounded-full bg-black/65 px-3 py-1.5 text-[#f7f1e3] backdrop-blur">
            <span className="h-3 w-4 rounded-sm border-2 border-dashed border-lime-300/80" />
            {ar ? "خارجي دون حجز" : "Outdoor, no booking"}
          </span>
        </div>
      </div>

      {/* شريط تأكيد الاختيار تحت النموذج */}
      {selectedSpot ? (
        <div
          key={selectedSpot.id}
          role="status"
          className="animate-pop mt-3 flex min-h-14 flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-full bg-[#4d7c0f] px-5 py-3 text-center text-base font-bold text-white shadow-lg"
        >
          <span>{ar ? "تم اختيار مكانك ✓" : "Your spot is chosen ✓"}</span>
          <span className="opacity-90">
            <span dir="ltr" className="text-xl font-black">{spotCode(selectedSpot.label)}</span> · {seatsText(selectedSpot.capacity, ar ? "ar" : "en")}
          </span>
        </div>
      ) : (
        <p className="mt-3 flex min-h-14 items-center justify-center rounded-full border-2 border-dashed border-[var(--border)] px-5 py-3 text-center text-base font-bold text-[var(--dim)]">
          {ar
            ? "اضغط مكانك في النموذج أو اختره من القائمة تحت"
            : "Tap your spot on the model, or pick it from the list below"}
        </p>
      )}
    </div>
  );
}
