export default function Loading() {
  return (
    <div className="max-w-3xl space-y-4 animate-pulse">
      <div className="h-8 w-36 rounded-xl bg-white/5" />
      <div className="grid grid-cols-4 gap-3">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-24 rounded-xl bg-white/[0.03] border border-white/5" />
        ))}
      </div>
      {[...Array(4)].map((_, i) => (
        <div key={i} className="h-28 rounded-xl bg-white/[0.03] border border-white/5" />
      ))}
    </div>
  );
}
