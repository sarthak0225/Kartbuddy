export default function PlatformLoading() {
  return (
    <div className="animate-pulse">
      <div className="h-3 w-36 rounded-full bg-cream/20" />
      <div className="mt-3 h-9 w-80 max-w-full rounded-2xl bg-cream/15" />
      <div className="mt-3 h-3 w-96 max-w-full rounded-full bg-cream/10" />
      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="h-28 rounded-3xl border border-cream/10 bg-cream/5"
          />
        ))}
      </div>
      <div className="mt-5 h-72 rounded-3xl border border-cream/10 bg-cream/5" />
    </div>
  );
}
