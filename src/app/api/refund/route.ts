import { NextRequest, NextResponse } from "next/server";
import { getBooking, updateBooking } from "@/lib/bookings";
import { getStripe } from "@/lib/stripe";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { bookingId?: string };
    if (!body.bookingId) {
      return NextResponse.json({ error: "bookingId required" }, { status: 400 });
    }

    const booking = await getBooking(body.bookingId);
    if (!booking) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }
    if (booking.status !== "confirmed") {
      return NextResponse.json(
        { error: `Cannot refund booking with status: ${booking.status}` },
        { status: 400 },
      );
    }
    if (!booking.stripePaymentIntentId) {
      return NextResponse.json(
        { error: "No payment intent on booking — complete a paid checkout first" },
        { status: 400 },
      );
    }

    const stripe = getStripe();
    await stripe.refunds.create({
      payment_intent: booking.stripePaymentIntentId,
    });

    const updated = await updateBooking(booking.id, { status: "refunded" });
    return NextResponse.json({ ok: true, booking: updated });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Refund failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
