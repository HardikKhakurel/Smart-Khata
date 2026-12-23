"use client";

import Link from "next/link";
import { useShop } from "@/components/shell/shop";
import { clsx, linkCls, plain } from "@/components/ui";
import { Amount } from "@/components/ui/client";

/** Who owes the shop and whom the shop owes, with the people behind each total. */
export function Standing() {
  return <div className="sheet"><Side type="customer" /><Side type="supplier" /></div>;
}

function Side({ type }: { type: "customer" | "supplier" }) {
  const { parties, currency, t } = useShop();
  const isC = type === "customer";
  const due = parties.filter((p) => p.type === type && !p.archived && p.balance > 0).sort((a, b) => b.balance - a.balance);
  const total = due.reduce((a, p) => a + p.balance, 0);
  const show = due.slice(0, isC ? 5 : 3);
  return (
    <section className={clsx("px-5 pt-4 pb-4", !isC && "border-t border-ink-200")}>
      <h2 className="text-[15px] text-ink-600">{t(isC ? "To receive" : "To pay")}</h2>
      <Amount value={total} currency={currency} className="block text-[32px] leading-tight font-semibold" />
      {show.length ? (
        <ul className="-mx-2 mt-2">
          {show.map((p) => (
            <li key={p.id}>
              <Link href={`/${type}s/${p.id}`} className="block rounded-md px-2 py-1.5 hover:bg-ink-50">
                <span className="flex items-baseline justify-between gap-3"><span className="truncate">{p.name}</span><span className="num font-semibold">{plain(p.balance, currency)}</span></span>
                <span aria-hidden className="mt-0.5 block h-[3px] rounded-full bg-ink-100"><span className={clsx("block h-full rounded-full transition-[width] duration-500 ease-[var(--ease-out-soft)]", isC ? "bg-udhar-500" : "bg-ink-500")} style={{ width: `${(p.balance / show[0].balance) * 100}%` }} /></span>
              </Link>
            </li>
          ))}
        </ul>
      ) : <p className="mt-1 text-ink-600">{isC ? "Nobody owes you anything." : "You owe nobody."}</p>}
      {due.length > show.length && <Link href={`/${type}s?filter=due`} className={clsx(linkCls, "mt-2 inline-block text-[15px]")}>All {due.length} {type}s</Link>}
    </section>
  );
}
