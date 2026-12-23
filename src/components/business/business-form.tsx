"use client";

import { startTransition, useActionState, useRef, useState } from "react";
import { ImagePlus, Store, Trash2 } from "lucide-react";
import { createBusinessAction, updateBusinessAction } from "@/app/actions/business";
import type { FormState } from "@/app/actions/auth";
import type { Business } from "@/lib/auth";
import { BUSINESS_CATEGORIES, CURRENCIES } from "@/lib/format";
import { Alert, Button, Field, Input, Optional, Select, Textarea, clsx } from "@/components/ui";
import { SubmitButton } from "@/components/ui/client";

async function fileToSmallDataUrl(file: File, max = 256): Promise<string> {
  const url = URL.createObjectURL(file);
  const img = new Image();
  await new Promise((res, rej) => ((img.onload = res), (img.onerror = rej), (img.src = url)));
  const scale = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * scale);
  c.height = Math.round(img.height * scale);
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  URL.revokeObjectURL(url);
  return c.toDataURL("image/png");
}

function LogoPicker({ initial, onRemove }: { initial?: string | null; onRemove?: () => void }) {
  const [logo, setLogo] = useState(initial ?? "");
  return (
    <div className="flex items-center gap-4">
      <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-md border border-ink-300 bg-ink-50">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {logo ? <img src={logo} alt="Logo preview" className="h-full w-full object-cover" /> : <Store className="h-6 w-6 text-ink-400" />}
      </div>
      <div className="flex flex-wrap gap-2">
        <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-ink-300 bg-white px-3 text-[15px] font-medium text-ink-800 hover:bg-ink-50">
          <ImagePlus className="h-4 w-4" /> {logo ? "Change logo" : "Upload logo"}
          <input type="file" accept="image/*" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setLogo(await fileToSmallDataUrl(f)); }} />
        </label>
        {logo && (
          <button type="button" onClick={() => { setLogo(""); onRemove?.(); }} className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-[15px] font-medium text-udhar-600 hover:bg-udhar-50">
            <Trash2 className="h-4 w-4" /> Remove
          </button>
        )}
      </div>
      <input type="hidden" name="logo" value={logo.startsWith("data:") ? logo : ""} />
    </div>
  );
}

function Fields({ b, f, step }: { b?: Partial<Business>; f: Record<string, string>; step: number | "all" }) {
  const show = (n: number) => step === "all" || step === n;
  const [removed, setRemoved] = useState(false);
  return (
    <>
      <div className={clsx("space-y-4", !show(1) && "hidden")}>
        <Field label="Shop or business name" error={f.name}><Input name="name" defaultValue={b?.name} placeholder="Laxmi Kirana Pasal" maxLength={80} required autoFocus={step !== "all"} /></Field>
        <Field label="What kind of business?" error={f.category}>
          <Select name="category" defaultValue={b?.category ?? "kirana"}>{BUSINESS_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}</Select>
        </Field>
        <Field label={<>Logo <Optional /></>} error={f.logo}><LogoPicker initial={b?.logo} onRemove={() => setRemoved(true)} /></Field>
        <input type="hidden" name="remove_logo" value={removed ? "1" : "0"} />
      </div>
      <div className={clsx("space-y-4", !show(2) && "hidden")}>
        <Field label={<>Address <Optional /></>}><Textarea name="address" defaultValue={b?.address ?? ""} placeholder="Ward 4, New Road, Pokhara" rows={2} maxLength={200} /></Field>
        <Field label={<>Tax number <span className="font-normal text-ink-500">(GSTIN / PAN / VAT, optional)</span></>} error={f.gstin}><Input name="gstin" defaultValue={b?.gstin ?? ""} placeholder="e.g. 601234567" maxLength={20} /></Field>
      </div>
      <div className={clsx("space-y-4", !show(3) && "hidden")}>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Currency" error={f.currency}>
            <Select name="currency" defaultValue={b?.currency ?? "NPR"}>{Object.entries(CURRENCIES).map(([k, c]) => <option key={k} value={k}>{c.label}</option>)}</Select>
          </Field>
          <Field label="Language">
            <Select name="language" defaultValue={b?.language ?? "en"}><option value="en">English</option><option value="ne">नेपाली</option></Select>
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Opens at" error={f.opens_at}><Input type="time" name="opens_at" defaultValue={b?.opens_at ?? "07:00"} /></Field>
          <Field label="Closes at" error={f.closes_at}><Input type="time" name="closes_at" defaultValue={b?.closes_at ?? "20:00"} /></Field>
        </div>
      </div>
    </>
  );
}

const STEPS = [
  { title: "Your shop", body: "The name your customers know you by." },
  { title: "Where you are", body: "Shown on statements and bills." },
  { title: "How you work", body: "You can change these any time." },
];

const FIELD_STEP: Record<string, number> = { name: 1, category: 1, logo: 1, address: 2, gstin: 2 };

export function OnboardingForm() {
  const [step, setStep] = useState(1);
  const [state, action, pending] = useActionState<FormState, FormData>(async (prev, fd) => {
    const res = await createBusinessAction(prev, fd);
    const bad = Object.keys(res?.fieldErrors ?? {});
    // Go back to the page of the form that holds the problem, so it can be seen.
    if (bad.length) setStep(Math.min(...bad.map((k) => FIELD_STEP[k] ?? 3)));
    return res;
  }, undefined);
  const form = useRef<HTMLFormElement>(null);
  function next() {
    if (step === 1 && !(form.current!.elements.namedItem("name") as HTMLInputElement).reportValidity()) return;
    setStep(step + 1);
  }
  const f = state?.fieldErrors ?? {};
  const S = STEPS[step - 1];
  return (
    <form
      ref={form}
      // Submitted by hand because React clears a form after its action, which would wipe the answers on an error.
      onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); startTransition(() => action(fd)); }}
      onKeyDown={(e) => { if (e.key === "Enter" && step < 3 && !e.nativeEvent.isComposing && e.target instanceof HTMLInputElement) { e.preventDefault(); next(); } }}
    >
      <div className="mb-5"><h2 className="text-[22px] leading-tight font-semibold">{S.title}</h2><p className="text-ink-600">{S.body}</p></div>
      {state?.error && <div className="mb-4"><Alert>{state.error}</Alert></div>}
      <Fields f={f} step={step} />
      <p className="mt-6 text-[15px] text-ink-600">Step {step} of 3</p>
      <div className="mt-2 flex items-center justify-between gap-3">
        {step > 1 ? <Button type="button" variant="ghost" onClick={() => setStep(step - 1)}>Back</Button> : <span />}
        {step < 3 ? (
          <Button type="button" onClick={next}>
            Continue
          </Button>
        ) : (
          <SubmitButton busy={pending} pendingText="Setting up…">Open my khata</SubmitButton>
        )}
      </div>
    </form>
  );
}

export function BusinessSettingsForm({ business }: { business: Business }) {
  const [state, action] = useActionState<FormState, FormData>(updateBusinessAction, undefined);
  return (
    <form action={action} className="space-y-4">
      {state?.error && <Alert>{state.error}</Alert>}
      {state?.ok && <Alert tone="jama">{state.ok}</Alert>}
      <Fields b={business} f={state?.fieldErrors ?? {}} step="all" />
      <div className="pt-2"><SubmitButton pendingText="Saving…">Save business profile</SubmitButton></div>
    </form>
  );
}
