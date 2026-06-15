import BottomNav from "@/components/BottomNav";

export const dynamic = "force-dynamic";

export default function LeadsPage() {
  return (
    <main className="mx-auto max-w-lg px-4 pb-24 pt-6">
      <h1 className="mb-4 text-2xl font-bold">Leads</h1>
      <div className="rounded-2xl bg-white p-6 text-center shadow-sm ring-1 ring-slate-200">
        <p className="text-slate-500">
          Incoming leads and conversation threads land here once call capture is
          live.
        </p>
      </div>
      <BottomNav />
    </main>
  );
}
