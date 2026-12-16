import { promises as fs } from "fs";
import path from "path";
import { getDataDir } from "@/lib/store-path";

export type BookingStatus =
  | "pending_payment"
  | "confirmed"
  | "payment_failed"
  | "refunded"
  | "cancelled";

export type Booking = {
  id: string;
  offerId: string;
  offerTitle: string;
  customerName: string;
  customerEmail: string;
  date: string;
  guests: number;
  amountCents: number;
  currency: string;
  status: BookingStatus;
  stripeSessionId?: string;
  stripePaymentIntentId?: string;
  createdAt: string;
  updatedAt: string;
};

function dataFile(): string {
  return path.join(getDataDir(), "bookings.json");
}

async function ensureStore(): Promise<void> {
  const dir = getDataDir();
  const file = dataFile();
  await fs.mkdir(dir, { recursive: true });
  try {
    await fs.access(file);
  } catch {
    await fs.writeFile(file, "[]", "utf8");
  }
}

export async function listBookings(): Promise<Booking[]> {
  await ensureStore();
  const raw = await fs.readFile(dataFile(), "utf8");
  return JSON.parse(raw) as Booking[];
}

async function saveBookings(bookings: Booking[]): Promise<void> {
  await ensureStore();
  await fs.writeFile(dataFile(), JSON.stringify(bookings, null, 2), "utf8");
}

export async function createBooking(
  input: Omit<Booking, "id" | "createdAt" | "updatedAt" | "status"> & {
    status?: BookingStatus;
  },
): Promise<Booking> {
  const bookings = await listBookings();
  const now = new Date().toISOString();
  const booking: Booking = {
    ...input,
    id: `bk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
    status: input.status ?? "pending_payment",
    createdAt: now,
    updatedAt: now,
  };
  bookings.unshift(booking);
  await saveBookings(bookings);
  return booking;
}

export async function getBooking(id: string): Promise<Booking | undefined> {
  const bookings = await listBookings();
  return bookings.find((b) => b.id === id);
}

export async function getBookingBySessionId(
  sessionId: string,
): Promise<Booking | undefined> {
  const bookings = await listBookings();
  return bookings.find((b) => b.stripeSessionId === sessionId);
}

export async function updateBooking(
  id: string,
  patch: Partial<Booking>,
): Promise<Booking | undefined> {
  const bookings = await listBookings();
  const idx = bookings.findIndex((b) => b.id === id);
  if (idx === -1) return undefined;
  bookings[idx] = {
    ...bookings[idx],
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  await saveBookings(bookings);
  return bookings[idx];
}

export async function updateBookingBySessionId(
  sessionId: string,
  patch: Partial<Booking>,
): Promise<Booking | undefined> {
  const bookings = await listBookings();
  const idx = bookings.findIndex((b) => b.stripeSessionId === sessionId);
  if (idx === -1) return undefined;
  bookings[idx] = {
    ...bookings[idx],
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  await saveBookings(bookings);
  return bookings[idx];
}
