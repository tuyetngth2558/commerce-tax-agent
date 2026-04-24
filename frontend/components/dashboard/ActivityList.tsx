export default function ActivityList({
  items,
}: {
  items: string[];
}) {
  return (
    <section className="rounded-2xl bg-white p-8 shadow-sm">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h3 className="text-xl font-bold text-stone-900">Recent Activity</h3>
          <p className="text-sm text-stone-500">
            Latest events in the current filing flow.
          </p>
        </div>

        <button className="text-sm font-bold text-[#1A4335] hover:underline">
          View Full History
        </button>
      </div>

      <div className="space-y-3">
        {items.map((item) => (
          <div
            key={item}
            className="rounded-xl bg-stone-50 px-4 py-4 text-sm text-stone-800"
          >
            {item}
          </div>
        ))}
      </div>
    </section>
  );
}