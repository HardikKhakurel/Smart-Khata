"use client";

import Link from "next/link";
import { useParams, useSearchParams, useSelectedLayoutSegment } from "next/navigation";
import { ViewTransition, useDeferredValue, useMemo, useRef, useState, type ReactNode } from "react";
import { Plus, Search, X } from "lucide-react";
import { useShop, type ShopParty } from "@/components/shell/shop";
import { balanceTone, balanceWord, btn, clsx, linkCls, plain } from "@/components/ui";
import { Amount } from "@/components/ui/client";
import { relativeDay } from "@/lib/format";

type Filter = "all" | "due" | "settled" | "advance" | "archived";
type Sort = "balance" | "recent" | "oldest" | "name";
const slide = { "go-forward": "go-forward", "go-back": "go-back", default: "none" } as const;

/** The list of names on the left, the open khata on the right. On a phone, one slides over the other. */
export function PartyFrame({ type, children }: { type: "customer" | "supplier"; children: ReactNode }) {
  const inside = useSelectedLayoutSegment() !== null;
  return (
    <ViewTransition default={slide}>
      <div className="lg:grid lg:h-dvh lg:grid-cols-[21.5rem_minmax(0,1fr)] print-flow">
        <div className={clsx("no-print min-w-0 lg:flex lg:h-dvh lg:flex-col lg:border-r lg:border-ink-200", inside ? "hidden" : "block")}><PartyList type={type} /></div>
        <div className={clsx("min-w-0 lg:block lg:h-dvh lg:overflow-y-auto print-flow", !inside && "hidden")}>{children}</div>
      </div>
    </ViewTransition>
  );
}

const last = (p: ShopParty) => p.last_txn_at ?? p.created_at;

function PartyList({ type }: { type: "customer" | "supplier" }) {
  const { parties, currency, today, t } = useShop();
  const sp = useSearchParams();
  const openId = Number(useParams<{ id?: string }>().id);
  const isC = type === "customer";
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>((sp.get("filter") as Filter) || "all");
  const [sort, setSort] = useState<Sort>((sp.get("sort") as Sort) || "balance");
  const dq = useDeferredValue(q);
  const listRef = useRef<HTMLUListElement>(null);

  const mine = useMemo(() => parties.filter((p) => p.type === type), [parties, type]);
  const current = useMemo(() => mine.filter((p) => !p.archived), [mine]);
  const total = current.reduce((a, p) => a + Math.max(0, p.balance), 0);
  const owing = current.filter((p) => p.balance > 0).length;
  const rows = useMemo(() => {
    const s = dq.trim().toLowerCase();
    const digits = s.replace(/\D/g, "");
    return mine
      .filter((p) => (filter === "archived" ? p.archived : !p.archived))
      .filter((p) => (filter === "due" ? p.balance > 0 : filter === "settled" ? p.balance === 0 : filter === "advance" ? p.balance < 0 : true))
      .filter((p) => !s || p.name.toLowerCase().includes(s) || p.code.toLowerCase().includes(s) || (digits.length > 1 && (p.phone ?? "").includes(digits)))
      .sort((a, b) => sort === "name" ? a.name.localeCompare(b.name) : sort === "recent" ? last(b).localeCompare(last(a)) : sort === "oldest" ? last(a).localeCompare(last(b)) : b.balance - a.balance || a.name.localeCompare(b.name));
  }, [mine, dq, filter, sort]);

  // Arrow keys walk down the names, from the search box or from the list.
  function onKey(e: React.KeyboardEvent) {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp" && !(e.key === "Enter" && e.target instanceof HTMLInputElement)) return;
    const links = [...(listRef.current?.querySelectorAll<HTMLAnchorElement>("a") ?? [])];
    if (e.key === "Enter") return links[0]?.click();
    if (e.target instanceof HTMLSelectElement) return;
    e.preventDefault();
    const i = links.indexOf(document.activeElement as HTMLAnchorElement);
    links[Math.max(0, Math.min(links.length - 1, i + (e.key === "ArrowDown" ? 1 : -1)))]?.focus();
  }

  const filters: [Filter, string][] = [["all", "All"], ["due", isC ? "Owe you" : "You owe"], ["advance", "Advance"], ["settled", "Settled"], ["archived", "Archived"]];
  return (
    <div onKeyDown={onKey} className="flex min-h-0 flex-1 flex-col">
      <div className="px-4 pt-5 pb-2 lg:pt-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-[26px] leading-tight font-semibold">{t(isC ? "Customers" : "Suppliers")}</h1>
            <p className="text-[15px] text-ink-600">{owing ? <><Amount value={total} currency={currency} className="font-semibold text-udhar-600" /> {isC ? `to receive from ${owing}` : `to pay to ${owing}`}</> : isC ? "Nobody owes you anything" : "You owe nobody"}</p>
          </div>
          <Link href={`/${type}s/new`} transitionTypes={["go-forward"]} className={btn("primary", "sm")}><Plus className="h-4 w-4" /> New</Link>
        </div>
        <div className="relative mt-3">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-[18px] w-[18px] -translate-y-1/2 text-ink-500" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, number or ID" aria-label={`Search ${type}s`} autoComplete="off" className="h-11 w-full rounded-lg border border-ink-300 bg-white pr-10 pl-10 text-[17px] outline-none placeholder:text-ink-500 focus:border-pen focus:ring-3 focus:ring-pen/15" />
          {q && <button onClick={() => setQ("")} aria-label="Clear search" className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-ink-500 hover:text-ink-900"><X className="h-4 w-4" /></button>}
        </div>
        <div className="no-bar -mx-4 mt-2 flex gap-0.5 overflow-x-auto px-4">
          {filters.map(([k, l]) => (
            <button key={k} aria-pressed={filter === k} onClick={() => setFilter(k)} className={clsx("h-8 shrink-0 rounded-md px-2 text-[15px] font-medium transition-colors", filter === k ? "bg-ink-900 text-white" : "text-ink-600 hover:bg-ink-900/6")}>{l}</button>
          ))}
        </div>
      </div>
      <div className="flex items-center justify-between px-4 pb-1.5 text-sm text-ink-500">
        <span>{rows.length} {rows.length === 1 ? type : `${type}s`}</span>
        <label className="flex items-center">Sort by
          <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="ml-1 rounded bg-transparent py-1 font-medium text-ink-800">
            <option value="balance">highest balance</option><option value="recent">latest entry</option><option value="oldest">longest quiet</option><option value="name">name</option>
          </select>
        </label>
      </div>
      <ul ref={listRef} className="min-h-0 flex-1 border-t border-ink-200 bg-white pb-20 lg:overflow-y-auto lg:pb-0">
        {rows.map((p) => {
          const on = p.id === openId;
          return (
            <li key={p.id} className="border-b border-rule">
              <Link href={`/${type}s/${p.id}`} transitionTypes={["go-forward"]} aria-current={on ? "page" : undefined} className={clsx("relative flex items-baseline justify-between gap-3 px-4 py-2.5 transition-colors duration-100 focus-visible:-outline-offset-2", on ? "bg-pen-soft" : "hover:bg-ink-50 active:bg-ink-100")}>
                {on && <span aria-hidden className="absolute inset-y-0 left-0 w-[3px] bg-pen" />}
                <span className="min-w-0">
                  <span className="block truncate text-lg leading-snug font-medium">{p.name}</span>
                  <span className="block text-sm text-ink-500">{p.last_txn_at ? relativeDay(p.last_txn_at, today) : "No entries yet"}</span>
                </span>
                <span className="shrink-0 text-right">
                  <Amount bare value={Math.abs(p.balance)} currency={currency} className={clsx("block text-lg leading-snug font-semibold", balanceTone(p.balance))} />
                  <span className="block text-sm text-ink-500">{balanceWord(p.balance, type)}</span>
                </span>
              </Link>
            </li>
          );
        })}
        {!rows.length && (
          <li className="px-4 py-8 text-ink-600">
            {q ? <>Nobody matches “{q}”. </> : filter === "all" ? (isC ? "Add the people who buy on udhar. Each one gets their own khata. " : "Add the wholesalers you buy stock from. ") : "Nobody here right now. "}
            {(q || filter === "all") && <Link href={`/${type}s/new`} className={linkCls}>Add a {type}</Link>}
          </li>
        )}
      </ul>
    </div>
  );
}

/** What sits on the right before a khata is opened: who has been quiet the longest. */
export function PartyWelcome({ type }: { type: "customer" | "supplier" }) {
  const { parties, currency, today } = useShop();
  const isC = type === "customer";
  const quiet = parties.filter((p) => p.type === type && !p.archived && p.balance > 0).sort((a, b) => last(a).localeCompare(last(b))).slice(0, 6);
  if (!quiet.length) return <div className="p-10"><h2 className="text-[22px] font-semibold">Nothing is due</h2><p className="mt-1 text-ink-600">Pick a name on the left to open their khata.</p></div>;
  return (
    <div className="mx-auto max-w-2xl px-8 pt-24">
      <h2 className="text-[22px] leading-tight font-semibold">{isC ? "Longest without a word" : "Longest unpaid"}</h2>
      <p className="mt-1 text-ink-600">{isC ? "They owe you and nothing has been written for a while. Open one to send a reminder." : "You owe them and nothing has been written for a while."}</p>
      <ul className="sheet mt-5">
        {quiet.map((p, i) => (
          <li key={p.id} className={clsx(i > 0 && "border-t border-rule")}>
            <Link href={`/${type}s/${p.id}`} className="flex items-baseline gap-4 px-5 py-3 hover:bg-ink-50">
              <span className="min-w-0 flex-1 truncate text-lg font-medium">{p.name}</span>
              <span className="text-[15px] text-ink-500">{relativeDay(last(p), today)}</span>
              <span className="num w-24 text-right text-lg font-semibold text-udhar-600">{plain(p.balance, currency)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
