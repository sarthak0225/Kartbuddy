export default function AdminLoading() {
  return (
    <div className="animate-pulse">
      <div className="h-3 w-28 rounded-full bg-line/70" />
      <div className="mt-3 h-9 w-80 max-w-full rounded-2xl bg-line/50" />
      <div className="mt-3 h-3 w-96 max-w-full rounded-full bg-line/40" />
      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="h-28 rounded-3xl border border-line/50 bg-cream/70"
          />
        ))}
      </div>
      <div className="mt-5 h-72 rounded-3xl border border-line/50 bg-cream/70" />
    </div>
  );
}
