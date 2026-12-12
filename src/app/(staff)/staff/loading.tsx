export default function StaffLoading() {
  return (
    <div className="animate-pulse">
      <div className="h-3 w-44 rounded-full bg-line/70" />
      <div className="mt-3 h-9 w-72 max-w-full rounded-2xl bg-line/50" />
      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="h-28 rounded-3xl border border-line/50 bg-cream/70"
          />
        ))}
      </div>
      <div className="mt-5 grid gap-4 lg:grid-cols-[1.35fr_0.65fr]">
        <div className="h-80 rounded-3xl border border-line/50 bg-cream/70" />
        <div className="h-80 rounded-3xl border border-line/50 bg-cream/70" />
      </div>
    </div>
  );
}
