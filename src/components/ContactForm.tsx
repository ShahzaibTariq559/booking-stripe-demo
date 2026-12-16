"use client";

import { FormEvent, useRef, useState } from "react";

export function ContactForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);

    const formEl = formRef.current;
    const form = new FormData(e.currentTarget);
    const payload = {
      name: String(form.get("name") || ""),
      email: String(form.get("email") || ""),
      phone: String(form.get("phone") || ""),
      message: String(form.get("message") || ""),
    };

    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Something went wrong. Please try again.");

      setResult(
        "Thank you — your message has been submitted. Our team will get back to you shortly.",
      );
      formEl?.reset();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "We couldn’t submit your message. Please try again in a moment.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      ref={formRef}
      onSubmit={onSubmit}
      className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <label className="block space-y-1 text-sm">
        <span className="font-medium text-slate-800">Name</span>
        <input
          name="name"
          required
          className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-sky-600"
        />
      </label>
      <label className="block space-y-1 text-sm">
        <span className="font-medium text-slate-800">Email</span>
        <input
          name="email"
          type="email"
          required
          className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-sky-600"
        />
      </label>
      <label className="block space-y-1 text-sm">
        <span className="font-medium text-slate-800">Phone (optional)</span>
        <input
          name="phone"
          className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-sky-600"
        />
      </label>
      <label className="block space-y-1 text-sm">
        <span className="font-medium text-slate-800">Message</span>
        <textarea
          name="message"
          required
          rows={4}
          className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-sky-600"
        />
      </label>

      {error ? (
        <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
      ) : null}
      {result ? (
        <p className="rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{result}</p>
      ) : null}

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-xl bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-800 disabled:opacity-60"
      >
        {loading ? "Submitting…" : "Submit"}
      </button>
    </form>
  );
}
