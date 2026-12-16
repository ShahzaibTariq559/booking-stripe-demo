export type Offer = {
  id: string;
  title: string;
  description: string;
  duration: string;
  seats: number;
  priceCents: number;
  currency: string;
};

/** Sample bookable offers for the demo (generic — not client-specific). */
export const OFFERS: Offer[] = [
  {
    id: "standard-session",
    title: "Standard Session",
    description: "Book a standard timed session. Confirmation sent after payment.",
    duration: "1 hour",
    seats: 12,
    priceCents: 4500,
    currency: "eur",
  },
  {
    id: "premium-package",
    title: "Premium Package",
    description: "Longer package with priority slot and extras included.",
    duration: "3 hours",
    seats: 8,
    priceCents: 8900,
    currency: "eur",
  },
  {
    id: "private-booking",
    title: "Private Booking",
    description: "Private slot for up to 6 guests. Flexible scheduling.",
    duration: "2 hours",
    seats: 6,
    priceCents: 24900,
    currency: "eur",
  },
];

export function getOffer(id: string): Offer | undefined {
  return OFFERS.find((o) => o.id === id);
}

export function formatPrice(cents: number, currency: string): string {
  return new Intl.NumberFormat("en-EU", {
    style: "currency",
    currency: currency.toUpperCase(),
  }).format(cents / 100);
}
