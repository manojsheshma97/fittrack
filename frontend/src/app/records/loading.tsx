export default function Loading() {
  return (
    <div className="max-w-3xl space-y-4 animate-pulse">
      <div className="flex justify-between items-center">
        <div className="h-8 w-36 rounded-xl bg-white/5" />
        <div className="h-9 w-32 rounded-xl bg-white/5" />
      </div>
      {[...Array(5)].map((_, i) => (
        <div key={i} className="h-16 rounded-xl bg-white/[0.03] border border-white/5" />
      ))}
    </div>
  );
}
