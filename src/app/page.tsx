import Link from "next/link";
import { OFFERS, formatPrice } from "@/lib/trips";

export default function HomePage() {
  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <p className="text-sm font-medium uppercase tracking-wide text-sky-700">
          Stripe test mode
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
          Book a session, pay with Stripe
        </h1>
        <p className="max-w-2xl text-slate-600">
          Demo of a booking flow with Stripe Checkout, payment webhooks
          (success / fail), confirmation status, and refunds. Use card{" "}
          <code className="rounded bg-slate-200 px-1.5 py-0.5 text-sm">
            4242 4242 4242 4242
          </code>{" "}
          — any future expiry, any CVC.
        </p>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {OFFERS.map((offer) => (
          <article
            key={offer.id}
            className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <h2 className="text-lg font-semibold text-slate-900">{offer.title}</h2>
            <p className="mt-2 flex-1 text-sm text-slate-600">{offer.description}</p>
            <dl className="mt-4 space-y-1 text-sm text-slate-500">
              <div className="flex justify-between">
                <dt>Duration</dt>
                <dd className="font-medium text-slate-800">{offer.duration}</dd>
              </div>
              <div className="flex justify-between">
                <dt>Capacity</dt>
                <dd className="font-medium text-slate-800">{offer.seats} guests</dd>
              </div>
              <div className="flex justify-between">
                <dt>Price</dt>
                <dd className="font-semibold text-slate-900">
                  {formatPrice(offer.priceCents, offer.currency)}
                  <span className="ml-1 text-xs font-normal text-slate-500">
                    / guest
                  </span>
                </dd>
              </div>
            </dl>
            <Link
              href={`/book/${offer.id}`}
              className="mt-5 inline-flex items-center justify-center rounded-xl bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-800"
            >
              Book now
            </Link>
          </article>
        ))}
      </section>

      <section className="rounded-2xl border border-dashed border-slate-300 bg-white p-5 text-sm text-slate-600">
        <p className="font-medium text-slate-900">Also in this demo</p>
        <ul className="mt-2 list-inside list-disc space-y-1">
          <li>
            <Link href="/contact" className="text-sky-700 hover:underline">
              Contact form → CRM lead
            </Link>{" "}
            (Bitrix24 / HubSpot webhook)
          </li>
          <li>
            <Link href="/admin" className="text-sky-700 hover:underline">
              Admin
            </Link>{" "}
            — view bookings, trigger refund
          </li>
        </ul>
      </section>
    </div>
  );
}
