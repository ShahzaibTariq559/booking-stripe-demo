import { NextRequest, NextResponse } from "next/server";
import { getBooking, updateBooking } from "@/lib/bookings";
import { getAppUrl, getStripe } from "@/lib/stripe";
import { formatPrice, getOffer } from "@/lib/trips";

export async function GET(req: NextRequest) {
  const bookingId = req.nextUrl.searchParams.get("booking_id");
  if (!bookingId) {
    return NextResponse.redirect(new URL("/", getAppUrl()));
  }

  const booking = await getBooking(bookingId);
  if (!booking) {
    return NextResponse.redirect(new URL("/?retry=missing", getAppUrl()));
  }

  const offer = getOffer(booking.offerId);
  if (!offer) {
    return NextResponse.redirect(new URL("/", getAppUrl()));
  }

  try {
    const stripe = getStripe();
    const appUrl = getAppUrl();
    const amountCents = offer.priceCents * booking.guests;

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: booking.customerEmail,
      line_items: [
        {
          quantity: booking.guests,
          price_data: {
            currency: offer.currency,
            unit_amount: offer.priceCents,
            product_data: {
              name: offer.title,
              description: `${offer.duration} · ${formatPrice(offer.priceCents, offer.currency)} per guest · ${booking.date}`,
            },
          },
        },
      ],
      metadata: {
        bookingId: booking.id,
        offerId: offer.id,
        offerTitle: offer.title,
        customerName: booking.customerName,
        date: booking.date,
        guests: String(booking.guests),
      },
      success_url: `${appUrl}/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${appUrl}/cancel?booking_id=${booking.id}`,
    });

    await updateBooking(booking.id, {
      status: "pending_payment",
      stripeSessionId: session.id,
      amountCents,
      stripePaymentIntentId: undefined,
    });

    if (!session.url) {
      return NextResponse.redirect(new URL(`/book/${offer.id}?retry=error`, appUrl));
    }

    return NextResponse.redirect(session.url);
  } catch {
    return NextResponse.redirect(
      new URL(`/book/${booking.offerId}?retry=error`, getAppUrl()),
    );
  }
}
