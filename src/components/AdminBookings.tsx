"use client";

import { useState } from "react";
import type { Booking } from "@/lib/bookings";

type Row = Booking & { priceLabel: string };

export function AdminBookings({ initial }: { initial: Row[] }) {
  const [rows, setRows] = useState(initial);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function refund(bookingId: string) {
    setBusyId(bookingId);
    setMessage(null);
    try {
      const res = await fetch("/api/refund", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingId }),
      });
      const data = (await res.json()) as { error?: string; booking?: Booking };
      if (!res.ok) throw new Error(data.error || "Refund failed");
      const name =
        data.booking?.customerName ||
        rows.find((r) => r.id === bookingId)?.customerName ||
        "customer";
      setRows((prev) =>
        prev.map((r) => (r.id === bookingId && data.booking ? { ...r, ...data.booking } : r)),
      );
      setMessage(`Refund completed for ${name}.`);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Refund error");
    } finally {
      setBusyId(null);
    }
  }

  if (rows.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-slate-600">
        No bookings yet. Complete a checkout from the home page first.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {message ? (
        <p className="rounded-xl bg-slate-100 px-3 py-2 text-sm text-slate-800">{message}</p>
      ) : null}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
            <tr>
              <th className="px-4 py-3 font-medium">Customer</th>
              <th className="px-4 py-3 font-medium">Offer</th>
              <th className="px-4 py-3 font-medium">Date</th>
              <th className="px-4 py-3 font-medium">Amount</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Action</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((b) => (
              <tr key={b.id} className="border-b border-slate-100 last:border-0">
                <td className="px-4 py-3">
                  <div className="font-medium text-slate-900">{b.customerName}</div>
                  <div className="text-xs text-slate-500">{b.customerEmail}</div>
                </td>
                <td className="px-4 py-3 text-slate-800">{b.offerTitle}</td>
                <td className="px-4 py-3 text-slate-800">{b.date}</td>
                <td className="px-4 py-3 text-slate-800">{b.priceLabel}</td>
                <td className="px-4 py-3">
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium capitalize text-slate-800">
                    {b.status.replaceAll("_", " ")}
                  </span>
                </td>
                <td className="px-4 py-3">
                  {b.status === "confirmed" ? (
                    <button
                      type="button"
                      disabled={busyId === b.id}
                      onClick={() => refund(b.id)}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50"
                    >
                      {busyId === b.id ? "Refunding…" : "Refund"}
                    </button>
                  ) : (
                    <span className="text-xs text-slate-400">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
