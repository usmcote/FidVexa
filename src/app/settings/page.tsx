import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import BottomNav from "@/components/BottomNav";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: owner } = await supabase
    .from("owners")
    .select("business_name, full_name, email, trade")
    .eq("id", user.id)
    .maybeSingle();

  return (
    <main className="mx-auto max-w-lg px-4 pb-24 pt-6">
      <h1 className="mb-4 text-2xl font-bold">Settings</h1>

      <section className="mb-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
        <h2 className="mb-2 font-semibold">Business profile</h2>
        <dl className="space-y-1 text-sm">
          <div className="flex justify-between">
            <dt className="text-slate-500">Business</dt>
            <dd>{owner?.business_name || "—"}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-slate-500">Owner</dt>
            <dd>{owner?.full_name || "—"}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-slate-500">Email</dt>
            <dd>{owner?.email || user.email}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-slate-500">Trade</dt>
            <dd>{owner?.trade || "—"}</dd>
          </div>
        </dl>
        <p className="mt-3 text-xs text-slate-400">
          Full editing — work parameters, price book, emergency settings, AI mode
          — arrives with onboarding.
        </p>
      </section>

      <form action="/auth/signout" method="post">
        <button className="w-full rounded-lg border border-slate-300 py-3 font-medium text-slate-700">
          Sign out
        </button>
      </form>

      <BottomNav />
    </main>
  );
}
