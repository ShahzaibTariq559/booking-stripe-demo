import { promises as fs } from "fs";
import path from "path";
import { getDataDir } from "@/lib/store-path";
import { getStripe } from "@/lib/stripe";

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

type GlobalBookingStore = {
  __bookingDemoStore?: Map<string, Booking>;
};

function memory(): Map<string, Booking> {
  const g = globalThis as unknown as GlobalBookingStore;
  if (!g.__bookingDemoStore) g.__bookingDemoStore = new Map();
  return g.__bookingDemoStore;
}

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

async function readFileBookings(): Promise<Booking[]> {
  try {
    await ensureStore();
    const raw = await fs.readFile(dataFile(), "utf8");
    return JSON.parse(raw) as Booking[];
  } catch {
    return [];
  }
}

async function persistAll(bookings: Booking[]): Promise<void> {
  const store = memory();
  store.clear();
  for (const b of bookings) store.set(b.id, b);
  try {
    await ensureStore();
    await fs.writeFile(dataFile(), JSON.stringify(bookings, null, 2), "utf8");
  } catch {
    // /tmp can fail on some hosts; memory still holds the data for this isolate
  }
}

function upsertMemory(booking: Booking): void {
  memory().set(booking.id, booking);
}

const DEFAULT_SYNC_AFTER = 1797409850;

/** Pull paid Checkout Sessions from Stripe so Admin works across serverless isolates. */
async function syncFromStripe(): Promise<void> {
  try {
    const stripe = getStripe();
    const sessions = await stripe.checkout.sessions.list({ limit: 40 });
    const now = new Date().toISOString();
    // Never use a future cutoff (bad clocks emptied Admin for every new booking)
    const rawAfter = Number(
      process.env.BOOKING_SYNC_AFTER ?? DEFAULT_SYNC_AFTER,
    );
    const syncAfter = Math.min(rawAfter, Math.floor(Date.now() / 1000));

    // Rebuild from Stripe only — drop leftover /tmp junk from earlier tests
    const next = new Map<string, Booking>();

    for (const session of sessions.data) {
      if (syncAfter && session.created < syncAfter) continue;

      const bookingId = session.metadata?.bookingId;
      const customerName = (
        session.metadata?.customerName ||
        session.customer_details?.name ||
        ""
      ).trim();

      // Skip abandoned / incomplete checkouts — they look messy in Admin
      if (!bookingId || !customerName) continue;
      if (session.payment_status !== "paid") continue;

      const existing = memory().get(bookingId) ?? next.get(bookingId);
      const paymentIntentId =
        typeof session.payment_intent === "string"
          ? session.payment_intent
          : session.payment_intent?.id;

      let status: BookingStatus = "confirmed";
      if (existing?.status === "refunded") status = "refunded";

      const booking: Booking = {
        id: bookingId,
        offerId: session.metadata?.offerId || existing?.offerId || "unknown",
        offerTitle:
          session.metadata?.offerTitle ||
          existing?.offerTitle ||
          session.metadata?.offerId ||
          "Booking",
        customerName,
        customerEmail:
          existing?.customerEmail ||
          session.customer_details?.email ||
          session.customer_email ||
          "",
        date: session.metadata?.date || existing?.date || now.slice(0, 10),
        guests: Number(session.metadata?.guests || existing?.guests || 1),
        amountCents: session.amount_total ?? existing?.amountCents ?? 0,
        currency: session.currency || existing?.currency || "eur",
        status,
        stripeSessionId: session.id,
        stripePaymentIntentId: paymentIntentId || existing?.stripePaymentIntentId,
        createdAt:
          existing?.createdAt ||
          new Date(session.created * 1000).toISOString(),
        updatedAt: now,
      };

      next.set(bookingId, booking);
    }

    await persistAll(Array.from(next.values()));
  } catch {
    // Stripe sync is best-effort; local memory/file still used
  }
}

export async function listBookings(): Promise<Booking[]> {
  const fromFile = await readFileBookings();
  for (const b of fromFile) upsertMemory(b);
  await syncFromStripe();
  return Array.from(memory().values()).sort((a, b) =>
    a.createdAt < b.createdAt ? 1 : -1,
  );
}

export async function createBooking(
  input: Omit<Booking, "id" | "createdAt" | "updatedAt" | "status"> & {
    status?: BookingStatus;
  },
): Promise<Booking> {
  const fromFile = await readFileBookings();
  for (const b of fromFile) upsertMemory(b);

  const now = new Date().toISOString();
  const booking: Booking = {
    ...input,
    id: `bk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
    status: input.status ?? "pending_payment",
    createdAt: now,
    updatedAt: now,
  };
  upsertMemory(booking);
  await persistAll(Array.from(memory().values()));
  return booking;
}

export async function getBooking(id: string): Promise<Booking | undefined> {
  const fromFile = await readFileBookings();
  for (const b of fromFile) upsertMemory(b);
  await syncFromStripe();
  return memory().get(id);
}

export async function getBookingBySessionId(
  sessionId: string,
): Promise<Booking | undefined> {
  const fromFile = await readFileBookings();
  for (const b of fromFile) upsertMemory(b);
  for (const b of memory().values()) {
    if (b.stripeSessionId === sessionId) return b;
  }
  // Recover from Stripe if this isolate never saw the booking
  try {
    const stripe = getStripe();
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    const bookingId = session.metadata?.bookingId;
    if (!bookingId) return undefined;

    const paymentIntentId =
      typeof session.payment_intent === "string"
        ? session.payment_intent
        : session.payment_intent?.id;

    const booking: Booking = {
      id: bookingId,
      offerId: session.metadata?.offerId || "unknown",
      offerTitle: session.metadata?.offerTitle || session.metadata?.offerId || "Booking",
      customerName:
        session.metadata?.customerName ||
        session.customer_details?.name ||
        "Customer",
      customerEmail:
        session.customer_details?.email || session.customer_email || "",
      date: session.metadata?.date || new Date().toISOString().slice(0, 10),
      guests: Number(session.metadata?.guests || 1),
      amountCents: session.amount_total ?? 0,
      currency: session.currency || "eur",
      status: session.payment_status === "paid" ? "confirmed" : "pending_payment",
      stripeSessionId: session.id,
      stripePaymentIntentId: paymentIntentId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    upsertMemory(booking);
    await persistAll(Array.from(memory().values()));
    return booking;
  } catch {
    return undefined;
  }
}

export async function updateBooking(
  id: string,
  patch: Partial<Booking>,
): Promise<Booking | undefined> {
  const fromFile = await readFileBookings();
  for (const b of fromFile) upsertMemory(b);
  const current = memory().get(id);
  if (!current) return undefined;
  const updated: Booking = {
    ...current,
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  upsertMemory(updated);
  await persistAll(Array.from(memory().values()));
  return updated;
}

export async function updateBookingBySessionId(
  sessionId: string,
  patch: Partial<Booking>,
): Promise<Booking | undefined> {
  const booking = await getBookingBySessionId(sessionId);
  if (!booking) return undefined;
  return updateBooking(booking.id, patch);
}
