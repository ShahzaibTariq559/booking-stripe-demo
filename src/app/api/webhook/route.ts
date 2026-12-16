import { NextRequest, NextResponse } from "next/server";
import type Stripe from "stripe";
import { updateBooking, updateBookingBySessionId } from "@/lib/bookings";
import { getStripe } from "@/lib/stripe";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const stripe = getStripe();
  const signature = req.headers.get("stripe-signature");
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  const rawBody = await req.text();

  let event: Stripe.Event;

  try {
    if (webhookSecret && signature) {
      event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
    } else {
      // Local fallback when Stripe CLI secret is not configured yet
      event = JSON.parse(rawBody) as Stripe.Event;
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : "Invalid webhook";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded": {
        const session = event.data.object as Stripe.Checkout.Session;
        if (session.payment_status !== "paid" && session.payment_status !== "no_payment_required") {
          break;
        }
        const bookingId = session.metadata?.bookingId;
        const paymentIntentId =
          typeof session.payment_intent === "string"
            ? session.payment_intent
            : session.payment_intent?.id;

        if (bookingId) {
          await updateBooking(bookingId, {
            status: "confirmed",
            stripeSessionId: session.id,
            stripePaymentIntentId: paymentIntentId,
          });
        } else {
          await updateBookingBySessionId(session.id, {
            status: "confirmed",
            stripePaymentIntentId: paymentIntentId,
          });
        }
        break;
      }
      case "checkout.session.async_payment_failed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const bookingId = session.metadata?.bookingId;
        if (bookingId) {
          await updateBooking(bookingId, { status: "payment_failed" });
        } else {
          await updateBookingBySessionId(session.id, { status: "payment_failed" });
        }
        break;
      }
      case "checkout.session.expired": {
        const session = event.data.object as Stripe.Checkout.Session;
        const bookingId = session.metadata?.bookingId;
        if (bookingId) {
          await updateBooking(bookingId, { status: "cancelled" });
        } else {
          await updateBookingBySessionId(session.id, { status: "cancelled" });
        }
        break;
      }
      default:
        break;
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : "Webhook handler error";
    return NextResponse.json({ error: message }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
