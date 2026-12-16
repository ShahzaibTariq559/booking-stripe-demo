import Link from "next/link";
import { getSession } from "@/lib/auth";
import { getBookingBySessionId, updateBooking } from "@/lib/bookings";
import { getStripe } from "@/lib/stripe";

type Props = { searchParams: Promise<{ session_id?: string }> };

export default async function SuccessPage({ searchParams }: Props) {
  const { session_id: sessionId } = await searchParams;
  const sessionUser = await getSession();

  let booking = sessionId ? await getBookingBySessionId(sessionId) : undefined;
  let paymentStatus = "unknown";

  if (sessionId) {
    try {
      const stripe = getStripe();
      const checkout = await stripe.checkout.sessions.retrieve(sessionId);
      paymentStatus = checkout.payment_status;

      if (checkout.payment_status === "paid" && booking && booking.status !== "confirmed") {
        const paymentIntentId =
          typeof checkout.payment_intent === "string"
            ? checkout.payment_intent
            : checkout.payment_intent?.id;
        booking = await updateBooking(booking.id, {
          status: "confirmed",
          stripePaymentIntentId: paymentIntentId,
        });
      }
    } catch {
      // keep page usable even if Stripe retrieve fails
    }
  }

  const adminHref = sessionUser ? "/admin" : "/login?next=%2Fadmin";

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
            <dd className="font-semibold capitalize text-emerald-700">
              {booking.status.replaceAll("_", " ")}
            </dd>
          </div>
        </dl>
      ) : (
        <p className="text-sm text-slate-500">
          Payment received. Booking details will show in Admin shortly.
        </p>
      )}
      <div className="flex flex-wrap gap-3 pt-2">
        <Link
          href={adminHref}
          className="rounded-xl bg-sky-700 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-800"
        >
          {sessionUser ? "View in Admin" : "Sign in to Admin"}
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
