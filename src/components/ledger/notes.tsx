"use client";

// Colours follow the real banknotes, so a shopkeeper can find the note without reading it.
const NOTES: Record<string, [number, string][]> = {
  NPR: [[10, "#a5673f"], [20, "#d2742c"], [50, "#4b6fa8"], [100, "#3d7d55"], [500, "#97692e"], [1000, "#5d6595"]],
  INR: [[10, "#9a5b3a"], [20, "#8a8a2c"], [50, "#2f8c9c"], [100, "#7d74ad"], [200, "#d97a1f"], [500, "#74776f"]],
};
const OTHER: [number, string][] = [[10, "#5f6b62"], [20, "#5f6b62"], [50, "#5f6b62"], [100, "#5f6b62"], [500, "#5f6b62"], [1000, "#5f6b62"]];

/** On a phone the notes come first; focusing the amount would cover them with the keyboard. */
export const hasKeyboard = () => typeof window !== "undefined" && matchMedia("(pointer: fine)").matches;

/** Tap notes to add them up, the way you count cash at the counter. */
export function NoteTapper({ currency, onAdd }: { currency: string; onAdd: (rupees: number) => void }) {
  return (
    <div className="grid grid-cols-6 gap-1.5" role="group" aria-label="Add notes to the amount">
      {(NOTES[currency] ?? OTHER).map(([v, c]) => (
        <button
          key={v} type="button" onClick={() => onAdd(v)} aria-label={`Add ${v}`}
          className="num relative h-11 overflow-hidden rounded-[3px] text-[17px] font-semibold text-white transition-transform duration-100 active:-translate-y-1.5 active:scale-105"
          style={{ background: c }}
        >
          <span aria-hidden className="absolute inset-[3px] rounded-[1px] border border-white/35" />
          <span aria-hidden className="absolute top-1/2 -right-3 h-9 w-9 -translate-y-1/2 rounded-full bg-white/12" />
          <span className="relative">{v}</span>
        </button>
      ))}
    </div>
  );
}
