"use client";

import { useState } from "react";

type Subscription = {
  status: string;
  trial_ends_at: string | null;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
} | null;

function daysUntil(iso: string | null): number | null {
  if (!iso) return null;
  const ms = new Date(iso).getTime() - Date.now();
  return Math.max(0, Math.ceil(ms / 86_400_000));
}

export default function BillingCard({
  subscription,
}: {
  subscription: Subscription;
}) {
  const [busy, setBusy] = useState(false);

  async function startCheckout() {
    setBusy(true);
    try {
      const res = await fetch("/api/billing/checkout", { method: "POST" });
      const json = await res.json();
      if (json.url) {
        window.location.href = json.url;
      } else {
        alert(json.error || "Could not start checkout.");
        setBusy(false);
      }
    } catch {
      alert("Could not start checkout.");
      setBusy(false);
    }
  }

  const active =
    subscription &&
    ["trialing", "active"].includes(subscription.status);

  if (!active) {
    return (
      <section className="mb-6 rounded-2xl bg-brand-600 p-5 text-white shadow-sm">
        <h2 className="text-lg font-semibold">Start your 14-day free trial</h2>
        <p className="mt-1 text-sm text-brand-50">
          $39/month after the trial. Cancel anytime. No card charged today.
        </p>
        <button
          onClick={startCheckout}
          disabled={busy}
          className="mt-4 w-full rounded-lg bg-white py-3 font-semibold text-brand-700 transition hover:bg-brand-50 disabled:opacity-60"
        >
          {busy ? "Opening checkout…" : "Start free trial"}
        </button>
      </section>
    );
  }

  const trialDays = daysUntil(subscription!.trial_ends_at);

  return (
    <section className="mb-6 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
            Subscription
          </p>
          <p className="font-semibold capitalize">
            {subscription!.status === "trialing"
              ? `Free trial${trialDays !== null ? ` — ${trialDays} day${trialDays === 1 ? "" : "s"} left` : ""}`
              : "Active — $39/mo"}
          </p>
        </div>
        <span className="rounded-full bg-green-100 px-2.5 py-1 text-xs font-semibold text-green-700">
          Active
        </span>
      </div>
    </section>
  );
}
