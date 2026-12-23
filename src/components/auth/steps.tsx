/** Where you are in setting up: account, number, shop. */
export function Steps({ at }: { at: 1 | 2 | 3 }) {
  const steps = ["Account", "Number", "Shop"];
  return (
    <ol className="mb-7 grid grid-cols-3 gap-2 text-[15px]">
      {steps.map((s, i) => (
        <li key={s} aria-current={i + 1 === at ? "step" : undefined} className={`border-t-2 pt-1.5 ${i < at ? "border-cloth" : "border-ink-300"} ${i + 1 === at ? "font-medium text-ink-900" : "text-ink-500"}`}>{s}</li>
      ))}
    </ol>
  );
}
