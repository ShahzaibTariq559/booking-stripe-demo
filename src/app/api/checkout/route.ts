import { NextRequest, NextResponse } from "next/server";
import { createBooking } from "@/lib/bookings";
import { getAppUrl, getStripe } from "@/lib/stripe";
import { formatPrice, getOffer } from "@/lib/trips";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      offerId?: string;
      customerName?: string;
      customerEmail?: string;
      date?: string;
      guests?: number;
    };

    const offer = body.offerId ? getOffer(body.offerId) : undefined;
    if (!offer) {
      return NextResponse.json({ error: "Invalid offer" }, { status: 400 });
    }

    const customerName = body.customerName?.trim();
    const customerEmail = body.customerEmail?.trim();
    const date = body.date?.trim();
    const guests = Number(body.guests || 0);

    if (!customerName || !customerEmail || !date || guests < 1 || guests > offer.seats) {
      return NextResponse.json({ error: "Invalid booking details" }, { status: 400 });
    }

    const amountCents = offer.priceCents * guests;

    const booking = await createBooking({
      offerId: offer.id,
      offerTitle: offer.title,
      customerName,
      customerEmail,
      date,
      guests,
      amountCents,
      currency: offer.currency,
      status: "pending_payment",
    });

    const stripe = getStripe();
    const appUrl = getAppUrl();

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: customerEmail,
      line_items: [
        {
          quantity: guests,
          price_data: {
            currency: offer.currency,
            unit_amount: offer.priceCents,
            product_data: {
              name: offer.title,
              description: `${offer.duration} · ${formatPrice(offer.priceCents, offer.currency)} per guest · ${date}`,
            },
          },
        },
      ],
      metadata: {
        bookingId: booking.id,
        offerId: offer.id,
        offerTitle: offer.title,
        customerName,
        date,
        guests: String(guests),
      },
      success_url: `${appUrl}/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${appUrl}/cancel?booking_id=${booking.id}`,
    });

    const { updateBooking } = await import("@/lib/bookings");
    await updateBooking(booking.id, { stripeSessionId: session.id });

    if (!session.url) {
      return NextResponse.json({ error: "No Checkout URL returned" }, { status: 500 });
    }

    return NextResponse.json({ url: session.url, bookingId: booking.id });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Checkout error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
