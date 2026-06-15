export const metadata = { title: "Privacy Policy — FidVexa" };

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-10 prose prose-slate">
      <h1 className="text-2xl font-bold">Privacy Policy</h1>
      <p className="mt-2 text-sm text-slate-500">Last updated: June 2026</p>

      <p className="mt-6 text-slate-700">
        FidVexa helps tradespeople capture and manage customer inquiries. This
        page explains, in plain language, what we collect and how we use it.
      </p>

      <h2 className="mt-6 text-lg font-semibold">What we collect</h2>
      <ul className="list-disc pl-5 text-slate-700">
        <li>Your business profile and work settings.</li>
        <li>
          Calls and text messages routed through your FidVexa number, including
          photos and videos customers send.
        </li>
        <li>Booking, quote, and payment records you create.</li>
      </ul>

      <h2 className="mt-6 text-lg font-semibold">How we protect it</h2>
      <p className="text-slate-700">
        Customer media is stored privately and is only accessible to you through
        short-lived secure links. Your data is isolated from every other account.
      </p>

      <h2 className="mt-6 text-lg font-semibold">Messaging consent</h2>
      <p className="text-slate-700">
        FidVexa sends automated text messages on your behalf. Recipients can
        reply STOP to opt out at any time.
      </p>

      <p className="mt-6 text-sm text-slate-500">
        Questions? Contact your FidVexa administrator.
      </p>
    </main>
  );
}
