export default function ShopLoading() {
  return (
    <div className="mx-auto max-w-6xl animate-pulse px-4 py-10 sm:px-6 sm:py-14">
      <div className="h-3 w-40 rounded-full bg-line/70" />
      <div className="mt-4 h-10 w-full max-w-xl rounded-2xl bg-line/50" />
      <div className="mt-3 h-3 w-full max-w-md rounded-full bg-line/40" />
      <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, index) => (
          <div
            key={index}
            className="h-44 rounded-3xl border border-line/50 bg-cream/70"
          />
        ))}
      </div>
    </div>
  );
}
