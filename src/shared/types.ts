export type Role = "manager" | "supervisor" | "employee";
export type OrderStatus =
  | "new" | "accepted" | "preparing" | "ready" | "completed" | "rejected" | "cancelled";
export type ReservationStatus =
  | "pending" | "confirmed" | "seated" | "completed" | "rejected" | "cancelled";
export type SpotKind = "sofa" | "table" | "chair" | "counter";

/** رمز المكان فقط: W + رقم (W1…W17)، دون أي وصف. */
export function spotCode(label: string): string {
  const m = label.match(/^W\d+/);
  return m ? m[0] : label;
}
export function spotDesc(label: string): string {
  const m = label.match(/^W\d+\s*·\s*(.+)$/);
  return m ? m[1]!.trim() : "";
}
export function seatsText(capacity: number, lang: "ar" | "en"): string {
  if (lang === "en") return capacity === 1 ? "seats 1 person" : `seats ${capacity} people`;
  return capacity === 1 ? "يسع شخصاً واحداً" : capacity === 2 ? "يسع شخصين" : `يسع ${capacity} أشخاص`;
}

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  category: string;
  priceHalalas: number | null;
  available: boolean;
  sortOrder: number;
}

export interface Spot {
  id: string;
  key: string;
  label: string;
  kind: SpotKind;
  capacity: number;
  x: number;
  y: number;
  w: number;
  h: number;
  rotation: number;
  active: boolean;
  booked: boolean;
  sortOrder: number;
}

export interface OrderItemLine {
  menuItemId?: string;
  itemName: string;
  unitPriceHalalas: number;
  quantity: number;
}

export interface Order {
  id: string;
  code: string;
  customerName: string;
  phone: string;
  fulfillment: "pickup" | "dine_in";
  /** محلي فقط: المكان المحجوز مع الطلب نفسه */
  spotId?: string | null;
  spotLabel?: string;
  dineInDate?: string;
  dineInTime?: string;
  guests?: number | null;
  reservationCode?: string;
  notes: string;
  totalHalalas: number;
  status: OrderStatus;
  prepMinutes: number | null;
  rejectReason: string;
  handledBy: string;
  createdAt: string;
  updatedAt: string;
  items: OrderItemLine[];
}

export interface Reservation {
  id: string;
  code: string;
  customerName: string;
  phone: string;
  date: string;
  time: string;
  guests: number;
  tableNo: number | null;
  spotId: string | null;
  spotLabel: string;
  section: "families" | "youth" | "any";
  notes: string;
  status: ReservationStatus;
  rejectReason: string;
  handledBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface EntityNote {
  id: string;
  entity: "order" | "reservation";
  entityId: string;
  actorName: string;
  text: string;
  createdAt: string;
}

export interface StaffMember {
  id: string;
  name: string;
  username: string | null;
  role: Role;
  active: boolean;
  createdAt: string;
}

export interface AuditEntry {
  id: string;
  actorName: string;
  actorRole: string;
  entity: string;
  entityCode: string;
  action: string;
  detail: string;
  createdAt: string;
}

export interface Dashboard {
  actor: { id: string; name: string; username: string | null; role: Role };
  orders: Order[];
  reservations: Reservation[];
  menu: MenuItem[];
  spots: Spot[];
  notes: EntityNote[];
  staff: StaffMember[];
  audit: AuditEntry[];
  stats: {
    todayOrders: number;
    todaySalesHalalas: number;
    todayAvgHalalas: number;
    newOrders: number;
    pendingReservations: number;
    topItems: { name: string; quantity: number }[];
    last7Days: { date: string; orders: number; salesHalalas: number }[];
  };
}
