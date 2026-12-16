import Link from "next/link";
import { getBooking, updateBooking } from "@/lib/bookings";

type Props = { searchParams: Promise<{ booking_id?: string }> };

export default async function CancelPage({ searchParams }: Props) {
  const { booking_id: bookingId } = await searchParams;

  if (bookingId) {
    await updateBooking(bookingId, { status: "cancelled" });
  }

  const booking = bookingId ? await getBooking(bookingId) : undefined;
  const tryAgainHref = bookingId
    ? `/api/checkout/retry?booking_id=${encodeURIComponent(bookingId)}`
    : "/";
  const backHref = "/";

  return (
    <div className="mx-auto max-w-lg space-y-4 rounded-2xl border border-amber-200 bg-white p-6 shadow-sm">
      <p className="text-sm font-medium uppercase tracking-wide text-amber-700">
        Payment cancelled
      </p>
      <h1 className="text-2xl font-semibold text-slate-900">Checkout not completed</h1>
      <p className="text-slate-600">
        No charge was made. Your details are saved — try again to continue to payment
        without filling the form again.
      </p>
      {booking ? (
        <p className="rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-600">
          Saved for{" "}
          <span className="font-medium text-slate-900">{booking.customerName}</span>
          {" · "}
          {booking.offerTitle}
          {" · "}
          {booking.guests} guest{booking.guests === 1 ? "" : "s"}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-3 pt-2">
        <Link
          href={tryAgainHref}
          className="inline-flex rounded-xl bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-800"
        >
          Try again
        </Link>
        <Link
          href={backHref}
          className="inline-flex rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Back to offers
        </Link>
      </div>
    </div>
  );
}
