import { connection } from "next/server";
import { AdminBookings } from "@/components/AdminBookings";
import { listBookings } from "@/lib/bookings";
import { formatPrice } from "@/lib/trips";

export default async function AdminPage() {
  await connection();
  const bookings = await listBookings();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Admin — bookings</h1>
        <p className="mt-1 text-slate-600">
          Confirmed bookings can be refunded via Stripe (test mode). Failed / cancelled
          payments show as status updates.
        </p>
      </div>
      <AdminBookings
        initial={bookings.map((b) => ({
          ...b,
          priceLabel: formatPrice(b.amountCents, b.currency),
        }))}
      />
    </div>
  );
}
