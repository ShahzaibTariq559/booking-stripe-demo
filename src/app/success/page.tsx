import Link from "next/link";
import { getBookingBySessionId, updateBooking } from "@/lib/bookings";
import { getStripe } from "@/lib/stripe";

type Props = { searchParams: Promise<{ session_id?: string }> };

export default async function SuccessPage({ searchParams }: Props) {
  const { session_id: sessionId } = await searchParams;

  let booking = sessionId ? await getBookingBySessionId(sessionId) : undefined;
  let paymentStatus = "unknown";

  if (sessionId) {
    try {
      const stripe = getStripe();
      const session = await stripe.checkout.sessions.retrieve(sessionId);
      paymentStatus = session.payment_status;

      // Sync if webhook has not run yet (common on local without Stripe CLI)
      if (session.payment_status === "paid" && booking && booking.status !== "confirmed") {
        const paymentIntentId =
          typeof session.payment_intent === "string"
            ? session.payment_intent
            : session.payment_intent?.id;
        booking = await updateBooking(booking.id, {
          status: "confirmed",
          stripePaymentIntentId: paymentIntentId,
        });
      }
    } catch {
      // keep page usable even if Stripe retrieve fails
    }
  }

  return (
    <div className="mx-auto max-w-lg space-y-4 rounded-2xl border border-emerald-200 bg-white p-6 shadow-sm">
      <p className="text-sm font-medium uppercase tracking-wide text-emerald-700">
        Payment success
      </p>
      <h1 className="text-2xl font-semibold text-slate-900">Booking confirmed</h1>
      <p className="text-slate-600">
        Stripe reported payment status:{" "}
        <strong className="text-slate-900">{paymentStatus}</strong>.
      </p>
      {booking ? (
        <dl className="space-y-2 rounded-xl bg-slate-50 p-4 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-slate-500">Booking ID</dt>
            <dd className="font-mono text-slate-900">{booking.id}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-slate-500">Offer</dt>
            <dd className="text-slate-900">{booking.offerTitle}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-slate-500">Customer</dt>
            <dd className="text-slate-900">{booking.customerName}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-slate-500">Date</dt>
            <dd className="text-slate-900">{booking.date}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-slate-500">Status</dt>
            <dd className="font-semibold capitalize text-emerald-700">{booking.status}</dd>
          </div>
        </dl>
      ) : (
        <p className="text-sm text-slate-500">
          Booking record will appear in Admin once synced.
        </p>
      )}
      <div className="flex gap-3 pt-2">
        <Link
          href="/admin"
          className="rounded-xl bg-sky-700 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-800"
        >
          View in Admin
        </Link>
        <Link
          href="/"
          className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Home
        </Link>
      </div>
    </div>
  );
}
