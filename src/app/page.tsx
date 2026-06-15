import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function Home() {
  // If Supabase isn't configured yet, show a minimal landing so the deploy is verifiable.
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-3 px-6 text-center">
        <h1 className="text-3xl font-bold text-brand-700">FidVexa</h1>
        <p className="max-w-sm text-slate-500">
          Skeleton is running. Set Supabase, Stripe, Twilio, and Anthropic env
          vars to enable the app.
        </p>
        <a href="/api/health" className="text-sm text-brand-600 underline">
          View health check
        </a>
      </main>
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: owner } = await supabase
    .from("owners")
    .select("onboarding_completed")
    .eq("id", user.id)
    .maybeSingle();

  redirect(owner?.onboarding_completed ? "/today" : "/onboarding");
}
