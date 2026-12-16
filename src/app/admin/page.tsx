import { connection } from "next/server";
import { AdminBookings } from "@/components/AdminBookings";
import { listBookings } from "@/lib/bookings";
import { formatPrice } from "@/lib/trips";

export default async function AdminPage() {
  await connection();
  let bookings: Awaited<ReturnType<typeof listBookings>> = [];
  let loadError: string | null = null;
  try {
    bookings = await listBookings();
  } catch (err) {
    loadError = err instanceof Error ? err.message : "Could not load bookings";
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Admin — bookings</h1>
        <p className="mt-1 text-slate-600">
          Confirmed bookings can be refunded via Stripe (test mode). Failed / cancelled
          payments show as status updates.
        </p>
      </div>
      {loadError ? (
        <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{loadError}</p>
      ) : null}
      <AdminBookings
        initial={bookings.map((b) => ({
          ...b,
          priceLabel: formatPrice(b.amountCents, b.currency),
        }))}
      />
    </div>
  );
}
