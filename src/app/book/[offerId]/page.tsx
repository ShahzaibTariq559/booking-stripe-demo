import Link from "next/link";
import { notFound } from "next/navigation";
import { BookingForm } from "@/components/BookingForm";
import { formatPrice, getOffer } from "@/lib/trips";

type Props = { params: Promise<{ offerId: string }> };

export default async function BookPage({ params }: Props) {
  const { offerId } = await params;
  const offer = getOffer(offerId);
  if (!offer) notFound();

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <Link href="/" className="text-sm text-sky-700 hover:underline">
        ← All offers
      </Link>
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">{offer.title}</h1>
        <p className="mt-1 text-slate-600">{offer.description}</p>
        <p className="mt-3 text-lg font-semibold text-slate-900">
          {formatPrice(offer.priceCents, offer.currency)}
          <span className="ml-2 text-sm font-normal text-slate-500">
            per guest · {offer.duration}
          </span>
        </p>
      </div>
      <BookingForm
        offerId={offer.id}
        maxGuests={offer.seats}
        priceCents={offer.priceCents}
        currency={offer.currency}
      />
    </div>
  );
}
