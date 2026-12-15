"use client";

import { Select } from "@/components/ui";

export function AutoSubmitSelect({ name, defaultValue, options }: { name: string; defaultValue: string; options: [string, string][] }) {
  return (
    <Select name={name} defaultValue={defaultValue} onChange={(e) => e.currentTarget.form?.requestSubmit()} className="md:w-56" aria-label="Sort">
      {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </Select>
  );
}
