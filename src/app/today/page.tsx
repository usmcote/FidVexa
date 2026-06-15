import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import BottomNav from "@/components/BottomNav";
import BillingCard from "@/components/BillingCard";

export const dynamic = "force-dynamic";

export default async function TodayPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [{ data: owner }, { data: subscription }] = await Promise.all([
    supabase.from("owners").select("*").eq("id", user.id).maybeSingle(),
    supabase
      .from("subscriptions")
      .select("*")
      .eq("owner_id", user.id)
      .maybeSingle(),
  ]);

  return (
    <main className="mx-auto max-w-lg px-4 pb-24 pt-6">
      <header className="mb-6 flex items-center justify-between">
        <div>
          <p className="text-sm text-slate-500">Today</p>
          <h1 className="text-2xl font-bold">
            {owner?.business_name || owner?.full_name || "Welcome"}
          </h1>
        </div>
        <form action="/auth/signout" method="post">
          <button className="text-sm text-slate-400 hover:text-slate-600">
            Sign out
          </button>
        </form>
      </header>

      <BillingCard subscription={subscription} />

      {/* Metric cards (wired to live data in a later milestone). */}
      <section className="mb-6 grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
          <p className="text-xs font-medium text-slate-500">Booked this month</p>
          <p className="mt-1 text-2xl font-bold">$0</p>
        </div>
        <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
          <p className="text-xs font-medium text-slate-500">Calls caught</p>
          <p className="mt-1 text-2xl font-bold">0</p>
        </div>
      </section>

      <section className="mb-6 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
        <h2 className="mb-1 font-semibold">Pending approvals</h2>
        <p className="text-sm text-slate-500">
          New leads needing your tap will show up here.
        </p>
      </section>

      <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
        <h2 className="mb-1 font-semibold">Today&apos;s jobs</h2>
        <p className="text-sm text-slate-500">No jobs scheduled yet.</p>
      </section>

      <BottomNav />
    </main>
  );
}
