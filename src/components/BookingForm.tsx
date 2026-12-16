"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";

type Props = {
  offerId: string;
  maxGuests: number;
  priceCents: number;
  currency: string;
};

function formatMoney(cents: number, currency: string): string {
  return new Intl.NumberFormat("en-EU", {
    style: "currency",
    currency: currency.toUpperCase(),
  }).format(cents / 100);
}

export function BookingForm({ offerId, maxGuests, priceCents, currency }: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [guests, setGuests] = useState(1);
  const [minDate, setMinDate] = useState("");

  useEffect(() => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    setMinDate(tomorrow.toISOString().slice(0, 10));
  }, []);

  const totalLabel = useMemo(
    () => formatMoney(priceCents * guests, currency),
    [priceCents, guests, currency],
  );

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const form = new FormData(e.currentTarget);
    const payload = {
      offerId,
      customerName: String(form.get("customerName") || ""),
      customerEmail: String(form.get("customerEmail") || ""),
      date: String(form.get("date") || ""),
      guests: Number(form.get("guests") || 1),
    };

    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        throw new Error(data.error || "Checkout failed");
      }
      window.location.href = data.url;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <label className="block space-y-1 text-sm">
        <span className="font-medium text-slate-800">Full name</span>
        <input
          name="customerName"
          required
          className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-sky-600"
          placeholder="Jane Doe"
        />
      </label>
      <label className="block space-y-1 text-sm">
        <span className="font-medium text-slate-800">Email</span>
        <input
          name="customerEmail"
          type="email"
          required
          className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-sky-600"
          placeholder="jane@example.com"
        />
      </label>
      <label className="block space-y-1 text-sm">
        <span className="font-medium text-slate-800">Preferred date</span>
        <input
          name="date"
          type="date"
          required
          min={minDate}
          className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-sky-600"
        />
      </label>
      <label className="block space-y-1 text-sm">
        <span className="font-medium text-slate-800">Guests</span>
        <input
          name="guests"
          type="number"
          required
          min={1}
          max={maxGuests}
          value={guests}
          onChange={(e) => setGuests(Math.max(1, Number(e.target.value) || 1))}
          className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-sky-600"
        />
      </label>

      <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-sm">
        <span className="text-slate-600">
          {formatMoney(priceCents, currency)} × {guests} guest
          {guests === 1 ? "" : "s"}
        </span>
        <span className="font-semibold text-slate-900">Total {totalLabel}</span>
      </div>

      {error ? (
        <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
      ) : null}

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-xl bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-800 disabled:opacity-60"
      >
        {loading ? "Redirecting to Stripe…" : `Pay ${totalLabel}`}
      </button>
      <p className="text-center text-xs text-slate-500">
        You will be redirected to Stripe Checkout (test mode).
      </p>
    </form>
  );
}
