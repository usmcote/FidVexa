import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function OnboardingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col px-6 py-10">
      <h1 className="text-2xl font-bold">Welcome to FidVexa</h1>
      <p className="mt-2 text-slate-500">
        Let&apos;s get you set up in under 10 minutes — business details, your
        FidVexa number, call forwarding, and work hours.
      </p>

      <div className="mt-6 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <p className="text-sm text-slate-600">
          The full onboarding flow (Google Places import, Twilio number
          provisioning, call-forwarding test) ships in the next milestone.
        </p>
      </div>

      <a
        href="/today"
        className="mt-auto rounded-lg bg-brand-600 py-3 text-center font-semibold text-white"
      >
        Skip to dashboard
      </a>
    </main>
  );
}
