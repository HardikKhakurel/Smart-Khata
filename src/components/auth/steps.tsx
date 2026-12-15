export function Steps({ at }: { at: 1 | 2 | 3 }) {
  const steps = ["Account", "Verify", "Your shop"];
  return (
    <ol className="mb-8 flex items-center gap-2 text-xs font-semibold">
      {steps.map((s, i) => (
        <li key={s} className="flex items-center gap-2">
          <span className={`flex h-6 w-6 items-center justify-center rounded-full ${i + 1 < at ? "bg-jama-500 text-white" : i + 1 === at ? "bg-ink-900 text-white" : "bg-ink-100 text-ink-500"}`}>{i + 1}</span>
          <span className={i + 1 === at ? "text-ink-900" : "text-ink-400"}>{s}</span>
          {i < steps.length - 1 && <span className="mx-1 h-px w-6 bg-ink-200" />}
        </li>
      ))}
    </ol>
  );
}
