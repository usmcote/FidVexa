import BottomNav from "@/components/BottomNav";

export const dynamic = "force-dynamic";

export default function CalendarPage() {
  return (
    <main className="mx-auto max-w-lg px-4 pb-24 pt-6">
      <h1 className="mb-4 text-2xl font-bold">Calendar</h1>
      <div className="rounded-2xl bg-white p-6 text-center shadow-sm ring-1 ring-slate-200">
        <p className="text-slate-500">
          Your week view and scheduling tools arrive with the booking milestone.
        </p>
      </div>
      <BottomNav />
    </main>
  );
}
