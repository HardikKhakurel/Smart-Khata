import Link from "next/link";
import { ChevronLeft } from "lucide-react";

export function BackLink({ href, label }: { href: string; label: string }) {
  return <Link href={href} transitionTypes={["go-back"]} className="-ml-1.5 inline-flex h-9 items-center gap-0.5 rounded-md pr-2 text-base font-medium text-ink-600 hover:text-ink-900"><ChevronLeft className="h-5 w-5" /> {label}</Link>;
}
