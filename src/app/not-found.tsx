import Link from "next/link";
import { LogoMark } from "@/components/logo";
import { btn } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <LogoMark size={52} />
      <h1 className="mt-6 text-2xl font-extrabold">This page isn&apos;t in the khata</h1>
      <p className="mt-2 text-ink-500">It may have been archived, or the link is wrong.</p>
      <Link href="/dashboard" className={btn("primary", "md", "mt-6")}>Back to dashboard</Link>
    </div>
  );
}
