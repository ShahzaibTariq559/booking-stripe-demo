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
    if (booking.status === "refunded") {
      return NextResponse.json({ ok: true, booking });
    }
    if (!booking.stripePaymentIntentId) {
      return NextResponse.json(
        { error: "No payment intent on booking — complete a paid checkout first" },
        { status: 400 },
      );
    }

    const stripe = getStripe();
    const pi = await stripe.paymentIntents.retrieve(
      booking.stripePaymentIntentId,
      { expand: ["latest_charge"] },
    );

    const charge =
      typeof pi.latest_charge === "object" && pi.latest_charge
        ? pi.latest_charge
        : null;
    const alreadyRefunded =
      charge?.refunded === true ||
      (typeof charge?.amount_refunded === "number" &&
        charge.amount_refunded >= (pi.amount_received || pi.amount || 0));

    if (alreadyRefunded) {
      const updated = await updateBooking(booking.id, { status: "refunded" });
      return NextResponse.json({ ok: true, booking: updated });
    }

    if (pi.status !== "succeeded") {
      return NextResponse.json(
        { error: `Cannot refund — Stripe payment status is ${pi.status}` },
        { status: 400 },
      );
    }

    try {
      await stripe.refunds.create({
        payment_intent: booking.stripePaymentIntentId,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Refund failed";
      // Idempotent: treat Stripe "already refunded" as success for the demo
      if (/already been refunded/i.test(message)) {
        const updated = await updateBooking(booking.id, { status: "refunded" });
        return NextResponse.json({ ok: true, booking: updated });
      }
      throw err;
    }

    const updated = await updateBooking(booking.id, { status: "refunded" });
    return NextResponse.json({ ok: true, booking: updated });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Refund failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
