export const metadata = { title: "Terms of Service — FidVexa" };

export default function TermsPage() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-10 prose prose-slate">
      <h1 className="text-2xl font-bold">Terms of Service</h1>
      <p className="mt-2 text-sm text-slate-500">Last updated: June 2026</p>

      <p className="mt-6 text-slate-700">
        By using FidVexa you agree to these terms. FidVexa is a tool that helps
        you run your back office; you remain responsible for your business,
        pricing, and customer commitments.
      </p>

      <h2 className="mt-6 text-lg font-semibold">Subscription</h2>
      <p className="text-slate-700">
        FidVexa costs $39/month after a 14-day free trial. You can cancel at any
        time; access continues through the end of your billing period.
      </p>

      <h2 className="mt-6 text-lg font-semibold">Pricing you set</h2>
      <p className="text-slate-700">
        FidVexa never invents a price. Every dollar figure shown to a customer
        comes from your price book or your own input. With no price on file,
        FidVexa books an estimate visit instead.
      </p>

      <h2 className="mt-6 text-lg font-semibold">Messaging</h2>
      <p className="text-slate-700">
        You authorize FidVexa to send SMS/MMS on your behalf through your
        provisioned number, in compliance with applicable carrier rules.
      </p>
    </main>
  );
}
