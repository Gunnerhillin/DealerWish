export function LoadingSkeleton() {
  return (
    <div className="min-h-screen bg-slate-950 p-8 animate-pulse">
      <div className="bg-slate-900 rounded-lg h-20 mb-8" />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="bg-slate-900 rounded-lg h-32 border border-slate-800" />
        ))}
      </div>
      <div className="bg-slate-900 rounded-lg h-64 border border-slate-800 mb-6" />
      <div className="bg-slate-900 rounded-lg h-48 border border-slate-800" />
    </div>
  );
}
