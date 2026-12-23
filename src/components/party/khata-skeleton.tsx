/** Holds the khata's shape while it opens, so nothing jumps. */
export function KhataSkeleton() {
  return (
    <div className="flex h-dvh flex-col" aria-busy="true" aria-label="Opening khata">
      <div className="flex justify-between border-b border-ink-200 bg-white px-5 py-5"><div className="space-y-2"><div className="skeleton h-6 w-48" /><div className="skeleton h-4 w-28" /></div><div className="skeleton h-9 w-32" /></div>
      <div className="flex-1 bg-white px-5 pt-4">
        {Array.from({ length: 9 }, (_, i) => <div key={i} className="flex justify-between border-b border-rule py-4"><div className="skeleton h-4" style={{ width: `${30 + ((i * 17) % 25)}%` }} /><div className="skeleton h-4 w-16" /></div>)}
      </div>
    </div>
  );
}
