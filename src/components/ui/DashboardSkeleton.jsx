export function DashboardSkeleton() {
  return (
    <div className="animate-pulse space-y-6">
      <div className="h-36 rounded-2xl border border-[var(--cq-border)] bg-[var(--cq-surface)] p-6" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((idx) => (
          <div
            key={idx}
            className="h-32 rounded-2xl border border-[var(--cq-border)] bg-[var(--cq-surface)] p-5"
          />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="h-80 rounded-2xl border border-[var(--cq-border)] bg-[var(--cq-surface)] xl:col-span-7" />
        <div className="h-80 rounded-2xl border border-[var(--cq-border)] bg-[var(--cq-surface)] xl:col-span-5" />
      </div>
    </div>
  );
}
