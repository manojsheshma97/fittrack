export default function Loading() {
  return (
    <div className="space-y-6 max-w-6xl animate-pulse">
      <div className="h-8 w-40 rounded-xl bg-white/5" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-24 rounded-xl bg-white/[0.03] border border-white/5" />
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-56 rounded-xl bg-white/[0.03] border border-white/5" />
        ))}
      </div>
    </div>
  );
}
